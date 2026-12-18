// "Only taught words" check for every lesson, A1 and A2.
//   node tools/vocab.mjs                       summary per lesson, in learning-path order
//   node tools/vocab.mjs <id> [...]            list the untaught words of these lessons, with the sentence they appear in
//   node tools/vocab.mjs --strict              exit 1 when a lesson uses an untaught word (used by check.mjs users and CI)
//   node tools/vocab.mjs --taught-before <id>  print prior lessons and all words taught before <id> (saves reading content files)
//
// A word counts as taught once a lesson at or before the current one (in PATH order) teaches it through:
//   - its vocabulary (v) and their opposites (OPP),
//   - its verb tables (cs) and the subject pronouns,
//   - its key phrases (g.key),
//   - the short cells of its other tables (tb): beau / belle, mon / ma / mes…
//   - word lists in its intro or rules (examples of 1–3 words without final punctuation: numbers, letters…),
//   - L.teach: an optional list of extra words the lesson introduces on purpose ([word, en, pt]).
// Stories and role-plays (content-stories.js, content-roles.js) are checked against everything taught up to the end of
// their stage, A2 included. Their questions and tasks are shown with a translation, so those are not checked.
// Always allowed: names (a capitalised word that is not the first of its sentence), numbers, letters
// spelled out (single letters), and the small set of grammar words below.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script\b[^>]*\bsrc="(content\/[^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({});
for(const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f});
const {LESSONS, OPP, WEX, SUBJ, PATH, PACKS, STORIES, ROLES, DRILLS, QUESTIONS, CANDO} = vm.runInContext('({LESSONS, OPP, WEX, SUBJ, PATH, PACKS: typeof PACKS === "undefined" ? null : PACKS, STORIES, ROLES, DRILLS, QUESTIONS, CANDO})', ctx);

// Grammar words a beginner meets from the first lesson; everything else must be taught.
const BASE = {
  fr: `le la les l un une des de d du à au aux et ou je j tu il elle on nous vous ils elles me m te t se s ce c ça
       ne n pas oui non très et qu que`.split(/\s+/),
  nl: `de het een en of ik jij je u hij zij ze wij we jullie niet ja nee 't`.split(/\s+/)
};
// Split a text into words. French elision is split off (j'habite → j + habite), hyphens split (dix-sept → dix + sept);
// aujourd'hui, Dutch 's and foto's stay whole.
const ELIDE = /^(j|l|d|n|m|t|s|c|qu|jusqu|lorsqu|puisqu)'(.+)$/;
const words = t => String(t).toLowerCase().replace(/één/g, 'een').replace(/[’`]/g, "'").replace(/…/g, ' ')
  .split(/[^\p{L}\p{N}'-]+/u).flatMap(w => w.split('-'))
  .flatMap(w => { const m = w.match(ELIDE); return m ? [m[1], m[2]] : [w]; })
  .map(w => w.replace(/^'+|'+$/g, '')).filter(w => w && !/^\d+$/.test(w));

function sentencesOf(L, lang){
  const out = [];
  const add = (where, t) => { if(typeof t === 'string' && t.trim()) out.push([where, t]); };
  const ex = (where, list, cols) => (list || []).forEach(e => {
    if(e[1] === false) return;                    // a wrong form, shown crossed out
    if(cols || Array.isArray(e[0])) add(where, e.map(c => typeof c === 'string' ? c : c[0]).join(' '));
    else add(where, e[0]);
  });
  if(L.g){
    ['when', 'how', 'watch'].forEach(k => (L.g[k] || []).forEach(p => ex(`g.${k}`, p[2], p[3])));
    (L.g.cmp || []).forEach(p => ex('g.cmp', p[1]));
  }
  (L.i || []).forEach(p => Array.isArray(p[2]) && ex('rule', p[2], p[3]));
  L.x.forEach(x => add('x', x[0])); L.b.forEach(b => add('b', b[0]));
  L.f.forEach(f => add('f', f[0].replace('___', f[1][0])));
  L.tf.forEach(t => t[1] && add('tf', t[0]));   // false statements are deliberately wrong
  (DRILLS[lang][L.id] || []).forEach(([task, cue, ans]) => { const t = task === 'gap' ? cue.replace(/___/, ans.split('|')[0]).replace(/\([^)]*\)/g, '') : (/^(say|cmp)$/.test(task) ? '' : cue + ' ') + ans.split('|')[0]; add('drill', t); });
  add('reading', L.r.t);                        // reading-test questions are instructions (always shown with a translation): not checked
  L.v.forEach(v => ((WEX[lang] || {})[v[0]] || []).forEach(e => add('word example', e[0])));
  return out;
}
// Names: any capitalised word that appears mid-sentence somewhere in the content counts as a name everywhere.
const NAMES = new Set();
for(const lang of ['fr', 'nl']) for(const L of LESSONS[lang]) for(const [, t] of sentencesOf(L, lang))
  t.split(/(?<=[.!?:«»'"])\s+/).forEach(part => part.split(/[^\p{L}'’-]+/u).filter(Boolean).forEach((r, k) => { if(k > 0 && /^\p{Lu}\p{Ll}/u.test(r)) NAMES.add(r.toLowerCase()); }));
// Plural and feminine forms of a taught word count as taught (the plural and gender rules are taught early).
const FORMS = {fr: w => [w.replace(/(s|x)$/, ''), w.replace(/es$/, ''), w.replace(/e$/, ''), w.replace(/aux$/, 'al'), w.replace(/eaux$/, 'eau'), w.replace(/ées?$/, 'é'), w.replace(/ives?$/, 'if'), w.replace(/euses?$/, 'eux'), w.replace(/ues?$/, '')],
               nl: w => [w.replace(/'?s$/, ''), w.replace(/en$/, ''), w.replace(/e$/, ''), w.replace(/([^aeiou])\1en$/, '$1'), w.replace(/([^aeiou])en$/, (m, c) => c)]};
// Dutch spelling: groot → grote, wit → witte, lief → lieve, grijs → grijze, straat → straten, week → weken.
const nlBase = w => { const m = w.match(/^(.*?)(en|e)$/); if(!m) return []; const b = m[1], z = b.replace(/v$/, 'f').replace(/z$/, 's');
  const long = x => x.replace(/([aeou])([^aeiou])$/, '$1$1$2'); return [b, z, b.replace(/([^aeiou])\1$/, '$1'), long(b), long(z)]; };
const VOCAB = {fr: new Set(BASE.fr), nl: new Set(BASE.nl)};
for(const lang of ['fr', 'nl']) for(const L of LESSONS[lang]){ L.v.forEach(v => words(v[0]).forEach(w => VOCAB[lang].add(w))); (L.g && L.g.key || []).forEach(k => k[2].forEach(p => words(p).forEach(w => VOCAB[lang].add(w)))); }
// Dutch writes numbers as one word (vijfentwintig, tweehonderd): known when it splits into taught parts and en / ën.
const splits = (w, known) => !w ? true : [...Array(w.length)].some((_, k) => { const head = w.slice(0, k+1); return (known.has(head) || head === 'en' || head === 'ën') && splits(w.slice(k+1), known); });
// Regular verb forms of a taught infinitive: racontons ← raconter, finis ← finir; vertelt ← vertellen, praat ← praten.
const VERB = {fr: w => { const m = w.match(/^(.+?)(e|es|ent|ons|ez|é|ée|és|ées|ais|ait|aient|ions|iez|ai|as|a|is|it|issons|issez|issent)$/); const ext = [w + 're', w.replace(/s$/, '') + 're', w.replace(/ue?s?$/, '') + 're', w.replace(/i(e|s|es)?$/, '') + 'ir', w.replace(/ie(s|nt)?$/, 'yer')]; if(!m) return ext; const st = [m[1], m[1].replace(/ge$/, 'g'), m[1].replace(/ç$/, 'c'), m[1].replace(/è([^aeiou])$/, 'e$1'), m[1].replace(/è([^aeiou])$/, 'é$1')]; return ext.concat(st.flatMap(x => [x + 'er', x + 'ir', x + 're'])); },
              nl: w => [w, w.replace(/t$/, '')].flatMap(st => { const last = st.slice(-1), v = st.match(/([aeiou])\1([^aeiou])$/), s1 = v ? st.replace(/([aeiou])\1([^aeiou])$/, '$1$2') : '', zv = x => x.replace(/s$/, 'z').replace(/f$/, 'v');
                return [st + 'n', st + 'en', st + last + 'en', zv(st) + 'en', v ? s1 + 'en' : '', v ? zv(s1) + 'en' : '']; })};
// Compounds of a taught verb: relit ← relire + lit, comprennent ← comprendre + prennent. Dutch participles: gewerkt ← werken.
const compound = (known, w, lang) => lang === 'fr' ? ['com', 'ap', 're', 'dé', 'de', 'd'].some(p => w.startsWith(p) && known.has(w.slice(p.length)) && [...known].some(k => k.startsWith(p) && /(re|ir)$/.test(k) && known.has(k.slice(p.length))))
  : /^ge/.test(w) && (known.has(w.slice(2)) || VERB.nl(w.slice(2)).some(f => f && known.has(f)) || known.has(w.slice(2).replace(/d$/, '') + 'en'));
const knows = (known, w, lang) => compound(known, w, lang) || VERB[lang](w).some(f => f && known.has(f)) || /^\p{L}'(en|s)$/u.test(w) || (lang === 'nl' && w.length > 6 && /(tig|tien|honderd|duizend)$/.test(w) && splits(w, known)) || known.has(w) || NAMES.has(w) || FORMS[lang](w).some(b => b !== w && known.has(b)) || (lang === 'nl' && nlBase(w).some(b => b !== w && known.has(b)));
const isList = e => !Array.isArray(e[0]) && e[1] !== false && !/[.?!]$/.test(e[0]) && e[0].split(' ').length <= 3;
function teaches(L, lang){
  const t = new Set();
  const addAll = s => words(s).forEach(w => t.add(w));
  L.v.forEach(v => { addAll(v[0]); const o = OPP[lang] && OPP[lang][v[0]]; if(o) addAll(o[0]); });
  (L.cs || []).forEach(tb => { addAll(tb.v); tb.f.forEach(f => addAll(f[0])); SUBJ[lang].forEach(s => addAll(s[0])); });
  (L.g && L.g.key || []).forEach(k => k[2].forEach(addAll));
  // form tables (beau / belle, mon / ma / mes): short cells teach their words
  (L.tb ? (Array.isArray(L.tb) ? L.tb : [L.tb]) : []).forEach(tb => tb.r.forEach(r => r.forEach(c => { if(Array.isArray(c) && c[0].split(/[ /]+/).length <= 4 && !/[.?!]$/.test(c[0])) addAll(c[0]); })));
  const lists = arr => (arr || []).forEach(p => Array.isArray(p[2]) && !p[3] && p[2].length >= 2 && p[2].every(isList) && p[2].forEach(e => addAll(e[0])));
  lists(L.i); if(L.g) ['when', 'how', 'watch'].forEach(k => lists(L.g[k]));
  (L.teach || []).forEach(w => addAll(Array.isArray(w) ? w[0] : w));
  return t;
}
function untaught(text, known, lang){
  const out = [];
  text = text.replace(/(^|[.!?…»]\s*)[\p{Lu}][\p{L}'’ -]{0,30}?\s?:\s*(?=«)/gu, '$1');   // speaker labels before a dialogue line
  // first word of each sentence may be capitalised without being a name
  const parts = text.split(/(?<=[.!?:«»'"])\s+/);
  for(const part of parts){
    const raw = part.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean);
    raw.forEach((r, k) => {
      const isName = /^\p{Lu}/u.test(r) && !/^\p{Lu}+$/u.test(r) && (k > 0 || !VOCAB[lang].has(r.toLowerCase().replace(/^\p{L}'/u, '')));
      if(isName || r.length === 1) return;                            // names, spelled-out letters
      words(r).forEach(w => { if(!knows(known, w, lang) && !(w.length === 1 && /^\p{L}$/u.test(w) && raw.length > 2 && raw.every(x => x.length <= 2))) out.push(w); });
    });
  }
  return out;
}

// For scripts: node tools/vocab.mjs --json → [{id, where, sentence, words}]
// For authoring: node tools/vocab.mjs --taught-before <lesson-id>
const args = process.argv.slice(2);
const tbIdx = args.indexOf('--taught-before');
if(tbIdx >= 0){
  const targetId = args[tbIdx + 1];
  if(!targetId){ console.error('Usage: node tools/vocab.mjs --taught-before <lesson-id>'); process.exit(1); }
  for(const lang of ['fr', 'nl']){
    const byId = Object.fromEntries(LESSONS[lang].map(L => [L.id, L]));
    const known = new Set(BASE[lang]);
    const priorLessons = [];
    for(const [stage, [title, , ids]] of PATH[lang].entries()){
      const enterPacks = (PACKS && PACKS[lang] || []).filter(p => p[3] === stage).flatMap(p => p[2]);
      const checkPacks = (PACKS && PACKS[lang] || []).filter(p => (p[4] ?? p[3]) === stage).flatMap(p => p[2]);
      enterPacks.forEach(id => { const L = byId[id]; if(L) teaches(L, lang).forEach(w => known.add(w)); });
      const seq = [...ids, ...checkPacks];
      for(let i = 0; i < seq.length; i++){
        const id = seq[i], L = byId[id]; if(!L) continue;
        if(id === targetId){
          const prev = priorLessons[priorLessons.length - 1];
          const nextId = seq[i + 1] || PATH[lang][stage + 1]?.[2]?.[0];
          const next = nextId && byId[nextId];
          console.log(`Target: ${id} (${L.t}) — ${lang.toUpperCase()} Stage ${stage + 1}: ${title}`);
          if(prev) console.log(`Previous: ${prev.id} (${prev.t})`);
          if(next) console.log(`Next:     ${next.id} (${next.t})`);
          console.log(`\nPrior lessons (${priorLessons.length}):`);
          console.log(priorLessons.map(x => `  ${x.id} — ${x.t}`).join('\n'));
          const sorted = [...known].sort();
          console.log(`\nWords already taught before ${id} (${sorted.length}):`);
          console.log(sorted.join(', '));
          process.exit(0);
        }
        teaches(L, lang).forEach(w => known.add(w));
        priorLessons.push({id, t: L.t});
      }
    }
  }
  console.error(`Lesson id not found in PATH/PACKS: ${targetId}`);
  process.exit(1);
}
const json = [];
const strict = args.includes('--strict'), only = new Set(args.filter(a => !a.startsWith('--')));
let failing = 0, report = [];
for(const lang of ['fr', 'nl']){
  const byId = Object.fromEntries(LESSONS[lang].map(L => [L.id, L]));
  const known = new Set(BASE[lang]);
  for(const [stage, [title, , ids]] of PATH[lang].entries()){
    const enterPacks = (PACKS && PACKS[lang] || []).filter(p => p[3] === stage).flatMap(p => p[2]);
    const checkPacks = (PACKS && PACKS[lang] || []).filter(p => (p[4] ?? p[3]) === stage).flatMap(p => p[2]);
    // Companion vocabulary packs enter known words at their start stage and are checked once their companion stages finish.
    enterPacks.forEach(id => { const L = byId[id]; if(L) teaches(L, lang).forEach(w => known.add(w)); });
    for(const id of [...ids, ...checkPacks]){
      const L = byId[id]; if(!L) continue;
      teaches(L, lang).forEach(w => known.add(w));
      const miss = new Map();
      for(const [where, s] of sentencesOf(L, lang)) for(const w of untaught(s, known, lang)){ if(!miss.has(w)) miss.set(w, [where, s]); }
      if(args.includes('--json')) for(const [where, s] of sentencesOf(L, lang)){ const u = untaught(s, known, lang); if(u.length) json.push({id, where, s, words: [...new Set(u)]}); }
      if(miss.size) failing++;
      if(only.size && !only.has(id)) continue;
      if(only.size){
        report.push(`\n${id} (${title}): ${miss.size} untaught word(s)`);
        for(const [w, [where, s]] of miss) report.push(`  ${w.padEnd(14)} ${where}: ${s}`);
      } else report.push(`${lang} ${id.padEnd(18)} ${String(miss.size).padStart(3)} untaught  ${[...miss.keys()].slice(0, 12).join(', ')}${miss.size > 12 ? '…' : ''}`);
    }
    const w0 = CANDO[title]?.write?.[lang]?.model[0];                             // quick answers and the writing model of the stage
    const qs = {id: `${lang} questions`, texts: [...QUESTIONS[lang].filter(q => q.st === stage).flatMap(q => [q.q[0], q.a[0]]), ...(w0 ? [w0] : [])]};
    for(const S of [...[...STORIES[lang], ...ROLES[lang]].filter(s => s.st === stage), qs]){
      const texts = S.texts ? S.texts : S.rows ? [...S.rows.map(r => r.t[0]), ...S.q.flatMap(q => q.o)] : S.turns.flatMap(t => [t.say[0], t.model[0]]);
      const miss = new Map();
      (S.w || []).forEach(w => words(w[0]).forEach(x => known.add(x)));          // new words shown before the story
      for(const s of texts) for(const w of untaught(s, known, lang)) if(!miss.has(w)) miss.set(w, s);
      if(miss.size) failing++;
      if(only.size && !only.has(S.id)) continue;
      report.push(`${lang} ${S.id.padEnd(18)} ${String(miss.size).padStart(3)} untaught  ${[...miss.keys()].join(', ')}`);
      if(only.size) for(const [w, s] of miss) report.push(`  ${w.padEnd(14)} ${s}`);
    }
  }
}
if(args.includes('--json')){ console.log(JSON.stringify(json)); process.exit(0); }
console.log(report.join('\n'));
console.log(`\n${failing} lesson(s), stories or role-plays use untaught words.`);
if(strict && failing) process.exit(1);
