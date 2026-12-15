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
const files = [...html.matchAll(/<script src="(content\/[^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m => m[1]);
const code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + '\n;({LESSONS, OPP, WEX});';
const {LESSONS, OPP, WEX} = vm.runInNewContext(code, {console});

// Must stay identical to audioKey() / audioId() in app.js.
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
  const texts = new Set(), add = t => { if(typeof t === 'string' && audioKey(t)) texts.add(audioKey(t)); };
  for(const L of LESSONS[lang]){
    L.v.forEach(v => { add(v[0]); const o = OPP[lang] && OPP[lang][v[0]]; if(o) add(o[0]); });   // word cards, library, opposites
    L.x.forEach(x => add(x[0])); L.b.forEach(b => add(b[0]));                                        // examples, build, write, dictation
    L.f.forEach(f => add(f[0].replace('___', f[1][0])));                                              // gap-fill answers
    tables(L).forEach(t => t.r.forEach(r => r.forEach(c => { if(Array.isArray(c) && /[.?!]$/.test(c[0]) && c[0].includes(' ')) add(c[0]); })));
    add(L.r.t);                                                                                       // reading text
    const introEx = list => (list || []).forEach(e => { if(Array.isArray(e[0]) || Array.isArray(e[1])) add(e.map(c => typeof c === 'string' ? c : c[0]).join(' ')); else if(e[1] !== false) add(e[0]); });   // intro examples (part tables joined; not wrong forms)
    if(L.g){ ['when', 'how', 'watch'].forEach(k => (L.g[k] || []).forEach(p => introEx(p[2]))); (L.g.cmp || []).forEach(p => introEx(p[1])); L.i.forEach(p => introEx(p[2])); }   // intro + rules examples
  }
  Object.values(WEX[lang] || {}).forEach(list => list.forEach(e => add(e[0])));                     // word-card examples
  add(lang === 'fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.');                // voice test
  const ids = new Map();
  for(const t of texts){
    const id = audioId(lang + '|' + t);
    if(ids.has(id)) throw new Error(`Hash collision: "${t}" and "${ids.get(id)}"`);
    ids.set(id, t);
    out.push({lang, id, text: t, say: spoken(t)});
  }
  console.log(`${lang}: ${texts.size} texts`);
}
fs.writeFileSync(path.join(root, 'tools', 'audio-texts.json'), JSON.stringify(out, null, 1));
if(process.argv.includes('--list')) process.exit(0);
const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(root, 'tools', 'make_audio.py')], {stdio: 'inherit'});
process.exit(r.status ?? 1);
