// Content check for Samen lessons.   node tools/check.mjs [lesson-id ...]
// Exits with 1 when something is wrong. With ids, only those lessons are checked.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(content\/[^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({});
for(const f of files){                       // one script per file, like the browser: errors name the file
  try{ vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f}); }
  catch(e){ console.error(`${f} does not load: ${e.message}\n${(e.stack || '').split('\n').slice(0, 2).join('\n')}`); process.exit(1); }
}
const data = vm.runInContext('({LESSONS, OPP, WEX, SUBJ, PATH: typeof PATH === "undefined" ? null : PATH})', ctx);
const {LESSONS, OPP, SUBJ, PATH} = data;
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

for(const lang of ['fr', 'nl']){
  for(const L of LESSONS[lang]){
    if(only.size && !only.has(L.id)) continue;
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
      checkItems(L, 'g.when', L.g.when, {min: 2, max: 4});
      checkItems(L, 'g.how', L.g.how, {min: 2, max: 3});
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
    n('r', L.r && isStr(L.r.t) && isStr(L.r.en) && isStr(L.r.pt) && Array.isArray(L.r.q) && L.r.q.every(q => q.length === 4), 'reading needs t, en, pt and questions of 4 fields');
    (L.cs || []).forEach(t => { if(t.f.length !== SUBJ[lang].length) bad(L, `verb table ${t.v}: ${t.f.length} forms, needs ${SUBJ[lang].length}`); });
    [...(L.x || []), ...(L.b || [])].forEach(x => { if(BR.test(x[2] || '')) bad(L, `Brazilian Portuguese? "${x[2]}"`); });
  }
  // learning path: every lesson exactly once, one level per stage (must match lvl() in app.js)
  if(PATH && PATH[lang]){
    const OLD_A2 = new Set(['fr-passe','fr-futur','nl-scheidbaar','nl-perfectum']);
    const lvl = L => L.lv || (OLD_A2.has(L.id) ? 'A2' : 'A1');
    const byId = new Map(LESSONS[lang].map(L => [L.id, L])), seen = new Set();
    PATH[lang].forEach(([en, pt, ids]) => {
      ids.forEach(id => { if(!byId.has(id)) problems.push(`PATH.${lang} "${en}": no lesson ${id}`); if(seen.has(id)) problems.push(`PATH.${lang}: ${id} listed twice`); seen.add(id); });
      const lv = new Set(ids.filter(id => byId.has(id)).map(id => lvl(byId.get(id))));
      if(lv.size > 1) problems.push(`PATH.${lang} "${en}": mixes levels ${[...lv].join(' and ')}`);
    });
    LESSONS[lang].forEach(L => { if(!seen.has(L.id)) problems.push(`PATH.${lang}: ${L.id} is not in the learning path`); });
  }
  const words = new Set(LESSONS[lang].flatMap(L => L.v.map(v => v[0])));
  Object.keys(OPP[lang] || {}).forEach(k => { if(!words.has(k)) problems.push(`OPP.${lang}: "${k}" is not a vocabulary entry`); });
}

if(problems.length){ console.log(problems.join('\n')); console.log(`\n${problems.length} problem(s)`); process.exit(1); }
console.log('Content OK');
