// Builds the pre-recorded audio for Samen.
//   node tools/audio.mjs          collect every spoken text, then record what is missing
//   node tools/audio.mjs --list   only write tools/audio-texts.json (no recording)
// Needs Python with edge-tts (pip install edge-tts). Re-run it after changing lesson content:
// existing clips are kept, new texts are recorded, clips no longer used are removed.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script\b[^>]*\bsrc="(content\/[^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/g)].map(m => m[1]);
const code = [...files, 'speech.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + '\n;({LESSONS, OPP, WEX, STORIES, ROLES, DRILLS, QUESTIONS, SOUNDS, FORMS: typeof FORMS === "undefined" ? {fr:[],nl:[]} : FORMS, NUMS, CANDO, SPEECH});';
const {LESSONS, OPP, WEX, STORIES, ROLES, DRILLS, QUESTIONS, SOUNDS, FORMS, NUMS, CANDO, SPEECH} = vm.runInNewContext(code, {console});

// Must stay identical to audioKey() / audioId() / clipFor() in app/audio.js. A voice other than the usual one ('m', 'f2'…, see speech.js)
// is part of the id: the same line said by two people is two clips.
const audioKey = t => String(t).replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();
function audioId(str){                       // cyrb53, base 36
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for(let i = 0; i < str.length; i++){ const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
// What the voice actually reads: "je / j'" → "je, j'", no ellipsis.
const spoken = t => t.replace(/\s*\/\s*/g, ', ').replace(/…/g, ' ').replace(/\s+/g, ' ').trim();

const tables = L => (L.tb ? (Array.isArray(L.tb) ? L.tb : [L.tb]) : []);
const out = [];
for(const lang of ['fr', 'nl']){
  const texts = new Map(), add = (t, v = '') => { if(typeof t === 'string' && audioKey(t)) texts.set((v ? v + '|' : '') + audioKey(t), {t: audioKey(t), v}); };
  for(const L of LESSONS[lang]){
    L.v.forEach(v => { add(v[0]); const o = OPP[lang] && OPP[lang][v[0]]; if(o) add(o[0]); });   // word cards, library, opposites
    L.x.forEach(x => add(x[0])); L.b.forEach(b => add(b[0]));                                        // examples, build, write, dictation
    L.f.forEach(f => add(f[0].replace('___', f[1][0])));                                              // gap-fill answers
    tables(L).forEach(t => t.r.forEach(r => {
      const s = r.map(c => typeof c === 'string' ? c : c[0]).filter(x => x && x !== '—');
      const sent = s.filter(x => /[.?!]$/.test(x));
      const row = (sent.length ? sent : s).join(', ');
      if(row) add(row);
      r.forEach(c => { if(Array.isArray(c) && /[.?!]$/.test(c[0]) && c[0].includes(' ')) add(c[0]); });
    }));
    SPEECH.parts(L.r.t).forEach(p => add(p.t, p.v));                                                // reading text: narration and each speaker's lines
    const introEx = list => (list || []).forEach(e => { if(Array.isArray(e[0]) || Array.isArray(e[1])) add(e.map(c => typeof c === 'string' ? c : c[0]).join(' ')); else if(e[1] !== false) add(e[0]); });   // intro examples (part tables joined; not wrong forms)
    if(L.g){ ['when', 'how', 'watch'].forEach(k => (L.g[k] || []).forEach(p => introEx(p[2]))); (L.g.cmp || []).forEach(p => introEx(p[1])); L.i.forEach(p => introEx(p[2])); }   // intro + rules examples
  }
  Object.values(WEX[lang] || {}).forEach(list => list.forEach(e => add(e[0])));                     // word-card examples
  STORIES[lang].forEach(S => { SPEECH.rows(S.rows).flat().forEach(p => add(p.t, p.v)); S.w.forEach(w => add(w[0].replace(/…/g, ''))); });      // stories: line by line in each speaker's voice, new words
  ROLES[lang].forEach(R => R.turns.forEach(t => { add(t.say[0]); add(t.model[0]); }));                // role-plays
  LESSONS[lang].forEach(L => (L.teach || []).forEach(t => Array.isArray(t) && add(t[0])));               // "Also in this lesson"
  Object.values(DRILLS[lang]).flat().forEach(([task, cue, ans]) => {                                     // drills: the sentence shown and the answer
    const first = ans.split('|')[0], gap = /___(?:\s*\([^)]*\))?/;
    if(task === 'gap') add(cue.replace(gap, first)); else { add(cue.replace(/[()]/g, '')); add(first); } });
  QUESTIONS[lang].forEach(q => { add(q.q[0]); add(q.a[0]); });                                          // quick answers
  SOUNDS[lang].forEach(S => { S.tips.forEach(t => t[3].forEach(w => add(w[0]))); S.pairs.flat().forEach(w => add(w[0])); S.say.forEach(w => add(w[0])); });
  (FORMS[lang] || []).forEach(F => F.fields.forEach(f => add(f.lab)));                                    // form field labels
  Object.values(NUMS[lang]).flat().forEach(n => add(n[0]));                                             // numbers, prices, times
  Object.values(CANDO).forEach(c => c.write && c.write[lang].model[0] && add(c.write[lang].model[0]));  // model messages
  add(lang === 'fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.');                // voice test
  const ids = new Map();
  for(const [key, {t, v}] of texts){
    const id = audioId(lang + '|' + key);
    if(ids.has(id)) throw new Error(`Hash collision: "${key}" and "${ids.get(id)}"`);
    ids.set(id, key);
    out.push({lang, id, text: t, say: spoken(t), voice: v});
  }
  console.log(`${lang}: ${texts.size} texts`);
}
fs.writeFileSync(path.join(root, 'tools', 'audio-texts.json'), JSON.stringify(out, null, 1));
if(process.argv.includes('--list')) process.exit(0);
const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(root, 'tools', 'make_audio.py')], {stdio: 'inherit'});
process.exit(r.status ?? 1);
