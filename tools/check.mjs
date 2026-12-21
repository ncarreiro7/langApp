// Content check for Samen lessons.   node tools/check.mjs [lesson-id ...]
// Exits with 1 when something is wrong. With ids, only those lessons are checked.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script\b[^>]*\bsrc="(content\/[^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({});
for(const f of files){                       // one script per file, like the browser: errors name the file
  try{ vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f}); }
  catch(e){ console.error(`${f} does not load: ${e.message}\n${(e.stack || '').split('\n').slice(0, 2).join('\n')}`); process.exit(1); }
}
const data = vm.runInContext('({LESSONS, OPP, WEX, SUBJ, STORIES, ROLES, DRILLS, QUESTIONS, SOUNDS, FORMS: typeof FORMS === "undefined" ? {fr:[],nl:[]} : FORMS, CANDO, NUMS, PATH: typeof PATH === "undefined" ? null : PATH, PACKS: typeof PACKS === "undefined" ? null : PACKS})', ctx);
const {LESSONS, OPP, SUBJ, PATH, PACKS, STORIES, ROLES, DRILLS, QUESTIONS, SOUNDS, FORMS, CANDO, NUMS} = data;
const only = new Set(process.argv.slice(2));

const isStr = x => typeof x === 'string' && x.trim() !== '';
const pair = x => Array.isArray(x) && x.length === 2 && x.every(isStr);
// English explanation text must not refer to Portuguese.
const EN_PT_RE = /portug|\b(ser|estar|tenho|não)\b/i;
const EN_PT = {test: t => EN_PT_RE.test(String(t).replace(/\*[^*]+\*/g, ''))};  // starred words are target language
// Brazilian forms and the gerund (pt-PT uses "estar a + infinitivo").
const BR = /\b(trem|ônibus|onibus|banheiro|celular|café da manhã|cardápio|bonde|geladeira|xícara|você está \w+ndo|estou \w+ndo|está \w+ndo|estamos \w+ndo|estão \w+ndo|tô)\b/i;

const problems = [];
const bad = (L, msg) => problems.push(`${L.id}: ${msg}`);

function checkExamples(L, where, ex, cols){
  if(ex === undefined) return;
  if(!Array.isArray(ex) || !ex.length) return bad(L, `${where}: examples must be a non-empty list`);
  ex.forEach((e, k) => {
    const at = `${where} example ${k+1}`;
    if(cols){
      if(!Array.isArray(e) || e.length !== cols.length) return bad(L, `${at}: needs ${cols.length} parts (one per column)`);
      e.forEach((c, j) => { if(!(isStr(c) || (Array.isArray(c) && c.length === 3 && c.every(isStr)))) bad(L, `${at} part ${j+1}: must be "text" or [text, en, pt]`); });
      const last = e[e.length-1], t = typeof last === 'string' ? last : last[0];
      if(!/[.?!]$/.test(t)) bad(L, `${at}: the last part should end with . ? or !`);
    } else if(e[1] === false){
      if(!(e.length === 2 && isStr(e[0]))) bad(L, `${at}: a wrong form is [sentence, false]`);
    } else if(!(Array.isArray(e) && e.length === 3 && e.every(isStr))){
      bad(L, `${at}: must be [sentence, en, pt] or [sentence, false]`);
    } else {
      if(BR.test(e[2])) bad(L, `${at}: Brazilian Portuguese? "${e[2]}"`);
    }
  });
}
function checkItems(L, where, arr, {min, max, ptOnly = false} = {}){
  if(!Array.isArray(arr)) return bad(L, `${where}: missing`);
  if(min && arr.length < min) bad(L, `${where}: at least ${min} items`);
  if(max && arr.length > max) bad(L, `${where}: at most ${max} items`);
  arr.forEach((p, k) => {
    const at = `${where} item ${k+1}`;
    if(ptOnly){
      if(!Array.isArray(p) || !isStr(p[0])) return bad(L, `${at}: must be [pt, examples]`);
      if(BR.test(p[0])) bad(L, `${at}: Brazilian Portuguese? "${p[0]}"`);
      return checkExamples(L, at, p[1]);
    }
    if(!Array.isArray(p) || !isStr(p[0]) || !isStr(p[1])) return bad(L, `${at}: must start with [en, pt, ...]`);
    if(EN_PT.test(p[0])) bad(L, `${at}: English text refers to Portuguese: "${p[0]}"`);
    if(BR.test(p[1])) bad(L, `${at}: Brazilian Portuguese? "${p[1]}"`);
    const cols = p[3];
    if(cols !== undefined && !(Array.isArray(cols) && cols.length >= 2 && cols.every(pair))) bad(L, `${at}: cols must be a list of [en, pt] headings`);
    checkExamples(L, at, p[2], Array.isArray(cols) ? cols : null);
  });
}

// Word lessons (content-words-*.js): words, one sentence per word that contains it, and a reading test.
function checkWords(L, lang){
  if(!Array.isArray(L.v) || L.v.length < 8 || L.v.length > 20) bad(L, 'a word lesson has 8 to 20 words');
  L.v.forEach((v, k) => { if(v.length !== 3 || !v.every(isStr)) bad(L, `word ${k+1}: must be [word, en, pt]`); });
  L.x.forEach((x, k) => { if(x.length !== 3 || !x.every(isStr)) bad(L, `sentence ${k+1} (${L.v[k][0]}): must be [sentence, en, pt]`); else if(BR.test(x[2])) bad(L, `Brazilian Portuguese? "${x[2]}"`); else if(EN_PT.test(x[1].replace(/\bPortug\w+/g, ''))) bad(L, `English text refers to Portuguese: "${x[1]}"`); });
  const seen = new Set(); L.v.forEach(v => { const k = v[0].toLowerCase(); if(seen.has(k)) bad(L, `"${v[0]}" is listed twice`); seen.add(k); });
  if(!(L.r && isStr(L.r.t) && isStr(L.r.en) && isStr(L.r.pt) && Array.isArray(L.r.q) && L.r.q.length >= 2 && L.r.q.every(q => (q.length === 4 || (q.length === 5 && isStr(q[4])))))) bad(L, 'reading needs t, en, pt and at least 2 questions of 4 or 5 fields');
}
for(const lang of ['fr', 'nl']){
  for(const L of LESSONS[lang]){
    if(only.size && !only.has(L.id)) continue;
    if(L.words){ checkWords(L, lang); continue; }
    // intro
    if(!L.g) bad(L, 'no intro (g)');
    else {
      if(!pair(L.g.what)) bad(L, 'g.what must be [en, pt]');
      else if(EN_PT.test(L.g.what[0])) bad(L, `g.what: English text refers to Portuguese`);
      if(L.g.key !== undefined){              // key phrases under "What it is": [[labelEn, labelPt, [phrase, ...]], ...]
        if(!Array.isArray(L.g.key) || L.g.key.length < 2 || L.g.key.length > 5) bad(L, 'g.key must list 2 to 5 groups');
        else L.g.key.forEach((k, n) => {
          if(!Array.isArray(k) || k.length !== 3 || !isStr(k[0]) || !isStr(k[1]) || !Array.isArray(k[2]) || !k[2].length || !k[2].every(isStr)) bad(L, `g.key group ${n+1}: must be [labelEn, labelPt, [phrase, ...]]`);
          else if(EN_PT.test(k[0])) bad(L, `g.key group ${n+1}: English label refers to Portuguese`);
        });
        if((L.g.what[0].match(/\*[^*]+\*/g) || []).length > 2) bad(L, 'g.what: with g.key, keep "what" a short definition and put the phrases in key');
      } else if((L.g.what[0].match(/\*[^*]+\*/g) || []).length > 4) bad(L, 'g.what lists many phrases: move them into g.key');
      if(L.g.when) checkItems(L, 'g.when', L.g.when, {min: 2, max: 4});
      if(L.g.how) checkItems(L, 'g.how', L.g.how, {min: 2, max: 3});
      checkItems(L, 'g.watch', L.g.watch, {min: 1, max: 4});
      checkItems(L, 'g.cmp', L.g.cmp, {min: 1, max: 3, ptOnly: true});
      (L.g.how || []).forEach((p, k) => { if(!p[3]) bad(L, `g.how item ${k+1}: give cols and split the examples into parts`); });
    }
    // rules
    if(L.g) checkItems(L, 'i', L.i, {min: 1});
    else if(!Array.isArray(L.i) || !L.i.every(pair)) bad(L, 'i must be a list of [en, pt]');
    // the classic checks
    const n = (k, test, msg) => { if(!test) bad(L, msg); };
    n('v', Array.isArray(L.v) && L.v.length >= 4, 'v needs at least 4 words');
    n('x', Array.isArray(L.x) && L.x.length >= 2, 'x needs at least 2 sentences');
    n('b', Array.isArray(L.b) && L.b.length === 2, 'b needs exactly 2 sentences');
    n('f', Array.isArray(L.f) && L.f.length === 3 && L.f.every(f => f[0].includes('___') && Array.isArray(f[1]) && f.length === 4), 'f needs exactly 3 items with ___');
    n('tf', Array.isArray(L.tf) && L.tf.length === 3 && L.tf.every(t => t.length === 4), 'tf needs exactly 3 items of 4 fields');
    n('r', L.r && isStr(L.r.t) && isStr(L.r.en) && isStr(L.r.pt) && Array.isArray(L.r.q) && L.r.q.every(q => q.length === 4 || (q.length === 5 && isStr(q[4]))), 'reading needs t, en, pt and questions of 4 or 5 fields');
    (L.cs || []).forEach(t => { if(t.f.length !== SUBJ[lang].length) bad(L, `verb table ${t.v}: ${t.f.length} forms, needs ${SUBJ[lang].length}`); });
    [...(L.x || []), ...(L.b || [])].forEach(x => { if(BR.test(x[2] || '')) bad(L, `Brazilian Portuguese? "${x[2]}"`); });
  }
  // learning path + vocabulary packs: every lesson in one of them exactly once, one level per stage/group (must match lvl() in app/core.js)
  if(PATH && PATH[lang]){
    const OLD_A2 = new Set(['fr-passe','nl-scheidbaar','nl-perfectum']);
    const lvl = L => L.lv || (OLD_A2.has(L.id) ? 'A2' : 'A1');
    const byId = new Map(LESSONS[lang].map(L => [L.id, L])), seen = new Set();
    const checkGroups = (label, groups) => (groups || []).forEach(([en, pt, ids]) => {
      ids.forEach(id => { if(!byId.has(id)) problems.push(`${label}.${lang} "${en}": no lesson ${id}`); if(seen.has(id)) problems.push(`${label}.${lang}: ${id} listed twice`); seen.add(id); });
      const lv = new Set(ids.filter(id => byId.has(id)).map(id => lvl(byId.get(id))));
      if(lv.size > 1) problems.push(`${label}.${lang} "${en}": mixes levels ${[...lv].join(' and ')}`);
    });
    checkGroups('PATH', PATH[lang]);
    checkGroups('PACKS', PACKS && PACKS[lang]);
    LESSONS[lang].forEach(L => { if(!seen.has(L.id)) problems.push(`PATH/PACKS.${lang}: ${L.id} is not in the learning path or vocabulary packs`); });
  }
  const words = new Set(LESSONS[lang].flatMap(L => L.v.map(v => v[0])));
  Object.keys(OPP[lang] || {}).forEach(k => { if(!words.has(k)) problems.push(`OPP.${lang}: "${k}" is not a vocabulary entry`); });
}

// Stories and role-plays (content-stories.js, content-roles.js)
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
for(const lang of ['fr', 'nl']){
  const ids = new Set();
  const three = (S, where, t) => { if(!(Array.isArray(t) && t.length === 3 && t.every(isStr))) return bad(S, `${where}: needs text, en and pt`);
    if(EN_PT.test(t[1].replace(/\bPortug\w+/g, ''))) bad(S, `${where}: English text refers to Portuguese: "${t[1]}"`); if(BR.test(t[2])) bad(S, `${where}: Brazilian Portuguese? "${t[2]}"`); };
  for(const S of [...STORIES[lang], ...ROLES[lang]]){
    if(only.size && !only.has(S.id)) continue;
    if(ids.has(S.id)) bad(S, 'id used twice'); ids.add(S.id);
    if(!(PATH[lang][S.st] && isStr(S.t) && pair(S.m))) bad(S, 'needs a title, its translations and a stage that exists in PATH');
    if(S.rows){
      S.rows.forEach((r, k) => three(S, `line ${k+1}`, r.t)); S.w.forEach((w, k) => three(S, `new word ${k+1}`, w));
      if(S.w.length > 5) bad(S, 'at most 5 new words');
      if(S.q.length < 4) bad(S, 'needs 3 listening questions and at least 1 reading question');
      S.q.forEach((q, k) => { three(S, `question ${k+1}`, q.q); if(q.o.length !== 3 || !q.o.every(isStr) || new Set(q.o).size !== 3) bad(S, `question ${k+1}: needs 3 different options`); if(!S.rows[q.at]) bad(S, `question ${k+1}: the line with the answer does not exist`); });
    } else S.turns.forEach((t, k) => {
      three(S, `turn ${k+1}`, t.say); three(S, `turn ${k+1} answer`, t.model); if(!pair(t.task)) bad(S, `turn ${k+1}: task must be [en, pt]`);
      const words = norm(t.model[0]).split(' ');
      if(!t.need.split(' ').every(g => g.split('|').some(x => words.includes(norm(x))))) bad(S, `turn ${k+1}: the model answer "${t.model[0]}" does not contain "${t.need}"`);
    });
  }
}

// Drills, quick answers, sound training, goals and writing tasks
const TASKS = ['neg','q','past','fut','pl','formal','inf','gap','pron','order','ans','cmp','small','say'];
const text3 = (who, t) => { if(!(Array.isArray(t) && t.length === 3 && t.every(isStr))) return bad({id:who}, `needs text, en and pt: ${JSON.stringify(t)}`);
  if(BR.test(t[2])) bad({id:who}, `Brazilian Portuguese? "${t[2]}"`); if(EN_PT.test(t[1].replace(/\bPortug\w+/g, ''))) bad({id:who}, `English text refers to Portuguese: "${t[1]}"`); };
for(const lang of ['fr', 'nl']){
  const ids = new Set(LESSONS[lang].map(L => L.id));
  for(const [id, rows] of Object.entries(DRILLS[lang])){
    if(!ids.has(id)) bad({id:'DRILLS'}, `no lesson ${id}`);
    if(rows.length < 5) bad({id}, 'drills: at least 5 rows');
    if(new Set(rows.map(r => r[0] + r[1])).size !== rows.length) bad({id}, 'drills: the same cue twice');
    rows.forEach(r => { text3(id + ' drill', [r[2], r[3], r[4]]); if(!TASKS.includes(r[0]) && !/^(start|join):./.test(r[0])) bad({id}, `unknown drill task "${r[0]}"`); const w = (r[0].match(/^(?:start|join):(.+)/) || [])[1]; if(w && !w.split(' … ').every(p => ` ${norm(r[2])} `.includes(p === 'si' ? ' s' : ` ${norm(p)} `))) bad({id}, `drill "${r[1]}": the answer does not use "${w}"`); if((r[0] === 'gap') !== r[1].includes('___')) bad({id}, `drill "${r[1]}": ___ goes with gap`); });
  }
  QUESTIONS[lang].forEach(q => { const who = `question "${q.q[0]}"`; text3(who, q.q); text3(who, q.a); if(!PATH[lang][q.st]) bad({id:who}, 'no such stage');
    if(q.need && !q.need.split(' ').every(g => g.split('|').some(x => norm(q.a[0]).split(' ').includes(norm(x))))) bad({id:who}, `the model answer "${q.a[0]}" does not contain "${q.need}"`); });
  SOUNDS[lang].forEach(S => { if(!PATH[lang][S.st] || S.pairs.length < 4 || S.say.length < 1) bad(S, 'needs a stage, 4+ pairs and something to say'); S.tips.forEach(t => t[3].forEach(w => text3(S.id, w))); S.pairs.flat().forEach(w => text3(S.id, w)); S.say.forEach(w => text3(S.id, w)); });
  (FORMS[lang] || []).forEach(F => {
    if(!PATH[lang][F.st] || !isStr(F.t) || !pair(F.m) || !pair(F.intro) || !F.card.length || !F.fields.length) bad(F, 'form needs stage, title, meaning, intro, card and fields');
    F.fields.forEach((f, k) => {
      if(!isStr(f.lab) || !isStr(f.en) || !isStr(f.pt) || !Array.isArray(f.acc) || !f.acc.length) bad(F, `field ${k+1}: invalid`);
      if(BR.test(f.pt)) bad(F, `field ${k+1}: Brazilian Portuguese? "${f.pt}"`);
      if(f.tip){ if(!pair(f.tip)) bad(F, `field ${k+1}: tip must be [en, pt]`); else { if(EN_PT.test(f.tip[0])) bad(F, `field ${k+1}: English tip refers to Portuguese`); if(BR.test(f.tip[1])) bad(F, `field ${k+1}: Brazilian Portuguese in tip`); } }
      if(f.kind === 'pick' && (!Array.isArray(f.opts) || f.opts.length < 2 || !f.acc.some(a => f.opts.includes(a)))) bad(F, `field ${k+1}: pick options must include an accepted answer`);
    });
  });
  PATH[lang].forEach(([en]) => { const c = CANDO[en]; if(!c) return bad({id:'CANDO'}, `nothing for stage "${en}"`); if(!c.can.every(pair)) bad({id:'CANDO'}, `${en}: [en, pt] needed`); if(c.write) text3(`writing "${en}"`, c.write[lang].model); });
  ['n20','n100','eur','time'].forEach(k => { if(!(NUMS[lang][k] || []).length) bad({id:'NUMS'}, `${lang}.${k} is empty`); });
}

// Dialogue voices (speech.js): every person who speaks must be found, or the narrator reads a name, or a man gets a woman's voice
vm.runInContext(fs.readFileSync(path.join(root, 'speech.js'), 'utf8'), ctx, {filename: 'speech.js'});
const SPEECH = vm.runInContext('SPEECH', ctx);
const voiceCheck = (S, parts) => parts.forEach(p => {
  if(p.who && p.who.startsWith('?')) bad(S, `no one found who says "${p.t.slice(0, 50)}": name the speaker before the line, or add the name to SPEAKERS in speech.js`);
  else if(p.who && !p.known && /^\p{Lu}[\p{Ll}-]+$/u.test(p.who.replace(/^./, c => c.toUpperCase())) && !/^(bediende|collega|collègue)$/.test(p.who)) bad(S, `"${p.who}" speaks, but speech.js does not know if it is a man or a woman: add it to NAMES there`);
  if(!p.who && /(^|[.!?»]\s*)\p{Lu}[\p{Ll}-]+\s?:$/u.test(p.t)) bad(S, `the narrator would read the name in "${p.t.slice(-40)}": add it to NAMES in speech.js`);
});
for(const lang of ['fr', 'nl']){
  for(const L of LESSONS[lang]) if((!only.size || only.has(L.id)) && L.r && L.r.t) voiceCheck(L, SPEECH.parts(L.r.t));
  for(const S of STORIES[lang]) if(!only.size || only.has(S.id)) voiceCheck(S, SPEECH.rows(S.rows).flat());
}

if(problems.length){ console.log(problems.join('\n')); console.log(`\n${problems.length} problem(s)`); process.exit(1); }
console.log('Content OK');
