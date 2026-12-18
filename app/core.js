/* Core state, storage, text helpers, lesson catalog, corpus, and spaced-repetition memory. */
const $ = id => document.getElementById(id);
const app = $('app');
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s => esc(s).replace(/\*(.+?)\*/g,'<b>$1</b>').replace(/~(.+?)~/g,'<s class="wrong">$1</s>');   // *bold*, ~wrong form~
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const normW = s => s.toLowerCase().replace(/[’`]/g,"'").replace(/[.,!?;:«»"…—–]/g,' ').replace(/(^|\s)'(?![st]\s)|'(?=\s|$)/g,'$1').replace(/\s+/g,' ').trim();
const normA = s => String(s).toLowerCase().replace(/[’']/g,"' ").replace(/[^\p{L}\p{N}']+/gu,' ').trim();
const dayKey = d => d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const DAY = 864e5, GAPS = [0, 1, 3, 7, 16, 35, 90];                                   // days until the next review, per box
const dueIn = n => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return +d; };   // start of that day: "tomorrow" means any time tomorrow
const ICON = d => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+d+'"/></svg>';
const BACK = ICON('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z');            // Material arrow_back
const CLOSE = ICON('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'); // Material close
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>';
const ART = /^(le |la |les |l'|un |une |des |du |de la |de |het |een |zich )/i;
const PRON = {fr:['je','tu','il','elle','on','nous','vous','ils','elles'], nl:['ik','jij','je','u','hij','zij','ze','het','wij','we','jullie']};
const cap = x => x ? x[0].toUpperCase() + x.slice(1) : x;
const clean = t => t.replace(/[.,!?;:«»"]/g,'');
const variants = f => f.split(' / ').map(x => x.trim());
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const digitsOf = x => String(x).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
const artOf = w => (String(w).trim().replace(/[’]/g,"'").match(ART)||[''])[0].trim().toLowerCase();
const bare = w => String(w).trim().replace(/[’]/g,"'").replace(ART,'');
const meanings = v => trOr(v).toLowerCase().split(/[,;/]/).map(x => norm(x.replace(/\(.*?\)/g,''))).filter(Boolean);

let lang = store.get('samen3.lang','fr');
let trl = store.get('samen3.tr','pt');
let prog = store.get('samen3.prog',{fr:{},nl:{}});
let days = store.get('samen3.days',[]);
let items = store.get('samen3.items',{fr:{},nl:{}});       // what is remembered per word and verb: {b: box, d: due, n: asked, m: missed, f: {row: misses}}
let extra = store.get('samen3.extra',{fr:{},nl:{}});       // stories and role-plays: {id: {done, best}}
let homeTab = store.get('samen3.tab', 'course');
let run = null;

/* Batched localStorage persistence: coalesces multiple save() calls within a single tick and writes only dirty keys. */
const _dirty = new Set();
let _saving = false;
function flushSave(){
  if(!_dirty.size) return;
  const map = {prog, days, items, extra};
  _dirty.forEach(k => store.set('samen3.' + k, map[k]));
  _dirty.clear();
  _saving = false;
}
function save(...keys){
  (keys.length ? keys : ['prog', 'days', 'items', 'extra']).forEach(k => _dirty.add(k));
  if(_saving) return;
  _saving = true;
  queueMicrotask(flushSave);
}
addEventListener('pagehide', flushSave);

const tr = it => trl==='en' ? it[1] : trl==='pt' ? it[2] : '';
const trOr = it => tr(it) || it[1];
const pick = p => trl==='pt' ? p[1] : p[0];
const ui = (en, pt) => trl==='pt' ? pt : en;
const cell = c => typeof c==='string' ? esc(c) : esc(c[0]) + (tr(c) ? `<small>${esc(tr(c))}</small>` : '');
const passMark = n => Math.ceil(n*2/3);
const langName = () => lang==='fr' ? ui('French','francês') : ui('Dutch','neerlandês');

// One lesson per id: if a file is loaded twice or an old copy lingers, the last definition wins.
for(const l of Object.keys(LESSONS)){
  const m = new Map();
  LESSONS[l].forEach(L => m.set(L.id, L));
  LESSONS[l].splice(0, LESSONS[l].length, ...m.values());
}

const OLD_A2 = new Set(['fr-passe','nl-scheidbaar','nl-perfectum']);
const UORD = ['First steps','Irregular verbs','Regular verbs','Building blocks','Everyday topics','Grammar','Dutch specials'];
const UPT = {'First steps':'Primeiros passos','Irregular verbs':'Verbos irregulares','Regular verbs':'Verbos regulares','Building blocks':'Bases da língua','Everyday topics':'Situações do dia a dia','Grammar':'Gramática','Dutch specials':'Particularidades do neerlandês'};
const lvl = L => L.lv || (OLD_A2.has(L.id) ? 'A2' : 'A1');

/* The learning path (content-path.js) sets the order and the stage headings. A lesson missing from it falls back to
   its unit and goes after the path. */
const PATHIX = {}, PACKIX = {}, SORTED = {}, BYID = {};
const pathOf = L => {
  if(typeof PATH==='undefined' || !PATH[lang]) return null;
  if(!PATHIX[lang]){ const m = PATHIX[lang] = {}; let n = 0; PATH[lang].forEach((st, si) => st[2].forEach(id => m[id] = {n: n++, si, st})); }
  return PATHIX[lang][L.id] || null;
};
const packOf = L => {
  if(typeof PACKS==='undefined' || !PACKS[lang]) return null;
  if(!PACKIX[lang]){ const m = PACKIX[lang] = {}; let n = 0; PACKS[lang].forEach((st, si) => st[2].forEach(id => m[id] = {n: n++, si, st})); }
  return PACKIX[lang][L.id] || null;
};
const unitLabel = L => { const p = pathOf(L); if(p) return lvl(L) + ' · ' + (p.si+1) + '. ' + ui(p.st[0], p.st[1]); const pk = packOf(L); if(pk) return ui(pk.st[0], pk.st[1]); return lvl(L) + ' · ' + ui(L.u, UPT[L.u]||L.u); };
const lessons = () => SORTED[lang] || (SORTED[lang] = LESSONS[lang].map((l,i)=>[l,i]).sort((a,b) => {
  const pa = pathOf(a[0]), pb = pathOf(b[0]);
  if(pa && pb) return pa.n - pb.n;
  if(pa || pb) return pa ? -1 : 1;
  const ka = packOf(a[0]), kb = packOf(b[0]);
  if(ka && kb) return ka.n - kb.n;
  if(ka || kb) return ka ? -1 : 1;
  return lvl(a[0]).localeCompare(lvl(b[0])) || UORD.indexOf(a[0].u)-UORD.indexOf(b[0].u) || a[1]-b[1];
}).map(x=>x[0]));
const lessonById = id => (BYID[lang] || (BYID[lang] = new Map(LESSONS[lang].map(L => [L.id, L])))).get(id);
const courseLessons = () => lessons().filter(l => !!pathOf(l));
const packLessons = () => lessons().filter(l => !!packOf(l));
const progOf = id => prog[lang][id];
const isDue = id => { const p = progOf(id); return p && p.pass && p.due <= Date.now(); };
const oppOf = v => (typeof OPP!=='undefined' && OPP[lang] && OPP[lang][v[0]]) || null;
const oppHTML = v => { const o = oppOf(v); return o ? `<small class="opp">≠ <b>${esc(o[0])}</b>${tr(o)?` · ${esc(tr(o))}`:''}</small>` : ''; };
const tables = L => (L.tb ? (Array.isArray(L.tb) ? L.tb : [L.tb]) : []);

/* French "je / j'": show the form that really goes with this verb (je suis, j'ai), never both */
const elides = f => /^[aeiouyàâäéèêëîïôöûüœh]/i.test(String(f).split(' / ')[0].trim());
const subjAt = (i, form) => { const s = SUBJ[lang][i]; return lang==='fr' && i===0 && form!=null ? [elides(form) ? "j'" : 'je', s[1], s[2]] : s; };
const withSubj = (subj, form) => /'$/.test(subj) ? subj + form : subj + ' ' + form;
const elisionNote = t => lang==='fr' && t.f[0] && elides(t.f[0][0]) ? `<p class="tnote">${md(ui("*Je* becomes *j'* before a vowel or a silent *h*: *j'ai*, *j'habite*. Before a consonant it stays *je*: *je suis*, *je parle*.","*Je* passa a *j'* antes de vogal ou de *h* mudo: *j'ai*, *j'habite*. Antes de consoante fica *je*: *je suis*, *je parle*."))}</p>` : '';
const subjFor = (t, form) => t.f.map((f,i) => variants(f[0]).some(v => v.toLowerCase()===String(form).toLowerCase()) ? subjAt(i, f[0])[0] : null).filter(Boolean);

/* --- example-sentence corpus for word cards --- */
const CORPUS = {}, VERB_BY_NAME = {}, EX_CACHE = {}, EXTRA = {};
function corpus(){
  if(CORPUS[lang]) return CORPUS[lang];
  const out = [], seen = new Set();
  const add = (t, en, pt) => { const k = normA(t); if(!k || seen.has(k)) return; seen.add(k); out.push({t, en:en||'', pt:pt||'', k:' '+k+' '}); };
  LESSONS[lang].forEach(L => {
    L.x.forEach(x => add(...x)); L.b.forEach(b => add(...b));
    L.f.forEach(f => add(f[0].replace('___', f[1][0]), f[2], f[3]));
    tables(L).forEach(t => t.r.forEach(r => r.forEach(c => { if(Array.isArray(c) && /[.?!]$/.test(c[0]) && c[0].includes(' ')) add(...c); })));
  });
  return CORPUS[lang] = out;
}
function verbTablesFor(word){
  if(!VERB_BY_NAME[lang]){
    const m = VERB_BY_NAME[lang] = new Map();
    lessons().forEach(L => (L.cs||[]).forEach(t => { const k = norm(t.v); if(!m.has(k)) m.set(k, []); m.get(k).push(t); }));
  }
  return VERB_BY_NAME[lang].get(norm(word)) || null;
}
function examplesFor(word){
  const ck = lang + '|' + word;
  if(EX_CACHE[ck]) return EX_CACHE[ck];
  const keys = new Set();
  word.split('/').forEach(w => { const k = normA(w.replace(/…/g,' ').trim().replace(ART,'')); if(k) keys.add(k); });
  const vts = verbTablesFor(word);
  if(vts) vts.forEach(t => t.f.forEach(f => keys.add(normA(f[0].replace('…',' ')))));
  const keyArr = [...keys].map(k => ' ' + k + ' ');
  const own = ((typeof WEX!=='undefined' && WEX[lang] && WEX[lang][word]) || []).map(e => ({t:e[0], en:e[1], pt:e[2]}));
  const ownSet = new Set(own.map(o => o.t));
  const hits = keyArr.length ? corpus().filter(c => !ownSet.has(c.t) && keyArr.some(k => c.k.includes(k))) : [];
  return EX_CACHE[ck] = own.concat(hits.sort((a,b) => (b.en?1:0)-(a.en?1:0))).slice(0, 6);
}

/* ---------- MEMORY: every word and every verb has its own schedule ----------
   Keys: "w:<word>" and "c:<verb>". A right answer on or after the due day moves the item one box up (GAPS), a wrong one
   sends it back two boxes and makes it due tomorrow. Answers given before the due day never move it up.
   The box also decides how it is asked: choose → type → use in a sentence. */
const wKey = w => 'w:' + String(w).toLowerCase(), cKey = t => 'c:' + t.v.toLowerCase();
const usable = t => !t.f.some(f => f[0].includes('…')) && new Set(t.f.flatMap(f => variants(f[0]))).size > 1;
const LVOC = {}, ITEMIX = {}, BAREIX = {};
function lessonVocab(L){
  const key = lang + '|' + L.id;
  if(LVOC[key]) return LVOC[key];
  const seen = new Set(), out = [];
  const add = v => { const k = v[0].toLowerCase(); if(!seen.has(k)){ seen.add(k); out.push(v); } };
  L.v.forEach(v => { add(v); const o = oppOf(v); if(o) add(o); });
  return LVOC[key] = out;
}
function itemIndex(){
  if(ITEMIX[lang]) return ITEMIX[lang];
  const m = new Map();
  lessons().forEach(L => {
    lessonVocab(L).forEach(v => { const k = wKey(v[0]); if(!m.has(k)) m.set(k, {key:k, L, v}); });
    (L.cs||[]).filter(usable).forEach(t => { const k = cKey(t); if(!m.has(k)) m.set(k, {key:k, L, t}); });
  });
  return ITEMIX[lang] = m;
}
function bareIndex(){
  if(BAREIX[lang]) return BAREIX[lang];
  const m = new Map();
  for(const x of itemIndex().values()){
    if(!x.v) continue;
    const k = norm(bare(x.v[0]));
    const list = m.get(k);
    if(list) list.push(x); else m.set(k, [x]);
  }
  return BAREIX[lang] = m;
}
const lessonKeys = L => [...lessonVocab(L).map(v => wKey(v[0])), ...(L.cs||[]).filter(usable).map(cKey)];
/* Words of mastered lessons enter the schedule; progress saved before this existed continues from the lesson's own box. */
function seedItems(){
  const mem = items[lang] || (items[lang] = {}); let added = false;
  lessons().forEach(L => { const p = progOf(L.id); if(!p?.pass) return;
    lessonKeys(L).forEach(k => { if(!mem[k]){ mem[k] = {b: Math.max(1, Math.min(p.box||1, 3)), d: p.due || dueIn(1), n:0, m:0}; added = true; } }); });
  if(added) save('items');
}
function remember(key, ok, o = {}){           // o.soft: not a clear right or wrong (skipped, hint used) → same box, again tomorrow
  if(!key || !itemIndex().has(key) || (run && run.seen && run.seen.has(key))) return;
  run && run.seen && run.seen.add(key);       // only the first answer of a session counts
  const it = items[lang][key] || (items[lang][key] = {b:0, d:0, n:0, m:0});
  it.n++;
  if(o.row != null){ it.f = it.f || {}; if(ok) { if(it.f[o.row]) it.f[o.row]--; if(!it.f[o.row]) delete it.f[o.row]; } else it.f[o.row] = (it.f[o.row]||0) + 1; }
  if(o.soft){ if(it.d <= Date.now()) it.d = dueIn(1); }
  else if(!ok){ it.m++; it.b = Math.max(1, it.b-2); it.d = dueIn(1); }
  else if(it.d <= Date.now()){ it.b = Math.min(it.b+1, GAPS.length-1); it.d = dueIn(GAPS[it.b]); }
  save('items');
}
const dueItems = () => { const now = Date.now(), ix = itemIndex();
  return Object.entries(items[lang]||{}).filter(([k, it]) => it.d <= now && ix.has(k)).map(([k, it]) => ({...ix.get(k), m:it}))
    .sort((a,b) => (now-b.m.d)/GAPS[Math.max(1,b.m.b)] - (now-a.m.d)/GAPS[Math.max(1,a.m.b)]); };   // most overdue for its interval first
function markDay(){ const k = dayKey(new Date()); if(!days.includes(k)){ days.push(k); days = days.slice(-500); save('days'); } save('prog', 'extra'); }
function inDays(t){ const n = Math.max(1, Math.ceil((t-Date.now())/DAY)); return n===1 ? ui('tomorrow','amanhã') : ui('in '+n+' days','daqui a '+n+' dias'); }

/* ---------- answer fields: target language, no autocorrect, accent bar ---------- */
const ACCENTS = {fr:['é','è','ê','à','â','ç','ù','û','ô','î','ï','ë','œ'], nl:['ë','ï','é','è','ü','ö',"'"]};
function prepInputs(root){
  if(!root || root.nodeType !== 1) return;
  const targets = root.matches && root.matches('input.winp, textarea.winp, .qs input')
    ? [root]
    : root.querySelectorAll('input.winp, textarea.winp, .qs input');
  targets.forEach(el => {
    if(el.dataset.prepped || el.inputMode === 'decimal') return; el.dataset.prepped = 1;
    el.setAttribute('lang', lang==='fr' ? 'fr-BE' : 'nl-BE');
    el.setAttribute('autocorrect','off'); el.setAttribute('autocapitalize','off');
    el.setAttribute('autocomplete','off'); el.setAttribute('spellcheck','false');
    el.setAttribute('enterkeyhint','done'); el.setAttribute('data-gramm','false');
    const bar = document.createElement('div'); bar.className = 'accents';
    bar.innerHTML = ACCENTS[lang].map(c => `<button type="button" tabindex="-1">${esc(c)}</button>`).join('');
    bar.querySelectorAll('button').forEach(b => {
      b.onmousedown = e => e.preventDefault();
      b.onclick = () => { if(el.disabled) return; const st = el.selectionStart ?? el.value.length, en = el.selectionEnd ?? el.value.length;
        el.value = el.value.slice(0,st) + b.textContent + el.value.slice(en); el.focus(); el.setSelectionRange(st+1, st+1); };
    });
    el.after(bar);
  });
}
