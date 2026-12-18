{
const $ = id => document.getElementById(id);
const app = $('app');
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s => esc(s).replace(/\*(.+?)\*/g,'<b>$1</b>').replace(/~(.+?)~/g,'<s class="wrong">$1</s>');   // *bold*, ~wrong form~
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a; };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const dayKey = d => d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const DAY = 864e5, GAPS = [0, 1, 3, 7, 16, 35, 90];                                   // days until the next review, per box
const dueIn = n => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return +d; };   // start of that day: "tomorrow" means any time tomorrow
const ICON = d => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+d+'"/></svg>';
const BACK = ICON('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z');            // Material arrow_back
const CLOSE = ICON('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'); // Material close
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>';

let lang = store.get('samen3.lang','fr');
let trl = store.get('samen3.tr','pt');
let prog = store.get('samen3.prog',{fr:{},nl:{}});
let days = store.get('samen3.days',[]);
let items = store.get('samen3.items',{fr:{},nl:{}});       // what is remembered per word and verb: {b: box, d: due, n: asked, m: missed, f: {row: misses}}
let extra = store.get('samen3.extra',{fr:{},nl:{}});       // stories and role-plays: {id: {done, best}}
const save = () => { store.set('samen3.prog',prog); store.set('samen3.days',days); store.set('samen3.items',items); store.set('samen3.extra',extra); };
const tr = it => trl==='en' ? it[1] : trl==='pt' ? it[2] : '';
const trOr = it => tr(it) || it[1];
const pick = p => trl==='pt' ? p[1] : p[0];
const ui = (en,pt) => trl==='pt' ? pt : en;
const cell = c => typeof c==='string' ? esc(c) : esc(c[0]) + (tr(c) ? `<small>${esc(tr(c))}</small>` : '');
const passMark = n => Math.ceil(n*2/3);
const hasTTS = 'speechSynthesis' in window;
/* Answer sounds: short tones made with Web Audio (no files, works offline). Off in Settings → samen3.sfx = false.
   The context is unlocked on the first tap, since iOS only allows audio that starts from a user gesture. */
let sfxOn = store.get('samen3.sfx', true), actx = null;
const audioCtx = () => { const C = window.AudioContext || window.webkitAudioContext; if(!C) return null; if(!actx) actx = new C(); if(actx.state==='suspended') actx.resume(); return actx; };
addEventListener('pointerdown', () => { if(sfxOn) audioCtx(); }, {once:true, capture:true});
function tone(c, f, t, dur, vol, type='sine', f2){
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if(f2) o.frequency.exponentialRampToValueAtTime(f2, t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+.012); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+.02);
}
const SFX = {
  ok:   [[784,0,.22,.13],[1175,.09,.32,.13],[2350,.09,.18,.025]],          // G5 → D6, bright and short
  bad:  [[330,0,.2,.12,'triangle',294],[247,.13,.3,.12,'triangle',220]],    // two soft low notes going down
  tap:  [[1320,0,.09,.06]],                                                  // a pair matched
  miss: [[220,0,.14,.08,'triangle',196]],                                    // a pair mismatched
  done: [[523,0,.3,.1],[659,.1,.3,.1],[784,.2,.3,.1],[1047,.3,.6,.12]]        // C E G C: lesson passed
};
function sfx(name){
  if(!sfxOn) return;
  try{ const c = audioCtx(); if(!c) return; const t = c.currentTime + .01; SFX[name].forEach(([f,d,dur,vol,type,f2]) => tone(c, f, t+d, dur, vol, type, f2)); }catch(e){}
}
let DICT = null, SMP = null, TTS = null;
const refreshTalk = () => document.querySelectorAll('.talkbtn').forEach(b => b.classList.toggle('hide', !SMP));
const refreshMic = () => document.querySelectorAll('.micbtn').forEach(b => b.classList.toggle('hide', !DICT));
/* Speech-to-text outside Claude: the browser's own recogniser (Chrome, Edge, Safari), wrapped in the same
   interface as Claude's dictation. Opera and Brave expose the API but it never works there, so they are skipped
   and get whisperDictation() (whisper.js, on-device) instead, as does any browser without the API. */
const onDevice = () => typeof whisperDictation === 'function' ? whisperDictation() : null;
function webDictation(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR || /\bOPR\/|Opera/.test(navigator.userAgent) || navigator.brave) return null;
  const subs = {partial:new Set(), final:new Set(), state:new Set()};
  const emit = (k, v) => subs[k].forEach(f => { try{ f(v); }catch(e){} });
  const on = k => f => { subs[k].add(f); return () => subs[k].delete(f); };
  let rec = null;
  return {
    onPartial: on('partial'), onFinal: on('final'), onState: on('state'),
    stop(){ try{ rec && rec.stop(); }catch(e){} return Promise.resolve(); },
    start({language}){
      return new Promise((resolve, reject) => {
        try{ rec && rec.abort(); }catch(e){}
        const r = rec = new SR(); let started = false;
        r.lang = language === 'fr' ? 'fr-BE' : 'nl-BE';
        r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
        r.onstart = () => { started = true; emit('state', {state:'listening'}); resolve(); };
        r.onresult = e => {
          let interim = '';
          for(let i = e.resultIndex; i < e.results.length; i++){
            const t = e.results[i][0].transcript.trim();
            if(e.results[i].isFinal) emit('final', {text:' ' + t}); else interim += ' ' + t;
          }
          if(interim) emit('partial', {text:interim});
        };
        r.onerror = e => {
          /* 'network': the browser has the API but no speech service behind it (e.g. Vivaldi). Switch to on-device. */
          const w = e.error === 'network' && onDevice();
          if(w){ DICT = w; refreshMic(); toast(ui('Switched to on-device speech recognition. Tap Speak again.','Mudámos para o reconhecimento de voz no dispositivo. Toca em Falar outra vez.')); if(!started) reject({code:'stopped'}); return; }
          const code = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'mic_denied' : e.error === 'no-speech' || e.error === 'aborted' ? null : 'unavailable';
          if(!started) reject({code: code || 'stopped'}); else if(code) toast(code === 'mic_denied' ? micDenied() : noRecog());
        };
        r.onend = () => { if(rec === r) rec = null; emit('state', {state:'idle'}); };
        emit('state', {state:'starting'});
        try{ r.start(); }catch(e){ reject({code:'unavailable'}); }
      });
    }
  };
}
const micDenied = () => ui('Allow the microphone for this page in your browser settings, then try again.','Permite o microfone para esta página nas definições do navegador e tenta outra vez.');
const noRecog = () => ui(`Speech recognition in ${langName()} isn't available here. Use the microphone on your phone's keyboard instead.`,`O reconhecimento de voz em ${langName()} não está disponível aqui. Usa o microfone do teclado do telemóvel.`);
try{ DICT = webDictation() || onDevice(); }catch(e){ DICT = null; }
if(DICT && DICT.kind === 'whisper' && !window.claude) whisperIsolate();
try{
  if(window.claude && typeof window.claude.use === 'function'){
    window.claude.use('dictation').then(d => { if(d){ DICT = d; refreshMic(); } }).catch(()=>{});
    window.claude.use('sample').then(f => { SMP = f; refreshTalk(); }).catch(()=>{});
    window.claude.use('tts').then(t => { TTS = t; if(!t) ttsState = 'none'; }).catch(() => { ttsState = 'none'; });
  }
}catch(e){}
let unsubs = [];
/* prompt (optional): the sentence the learner is trying to say. Only the on-device recogniser (whisper.js) uses it,
   as context, so it doesn't mishear a word it finds hard ("belge" as "belles"). */
function bindMic(input, btn, prompt){
  if(!btn) return;
  let on = false, base = '', busy = false;
  /* 'loading' and 'transcribing' only come from the on-device recogniser (whisper.js). */
  const label = (st, pct) => {
    btn.textContent = on ? ui('Stop','Parar') : st === 'loading' ? ui('Downloading','A transferir') + (pct != null ? ` ${pct}%` : '…') : st === 'transcribing' ? ui('Writing it down…','A transcrever…') : ui('Speak','Falar');
    btn.classList.toggle('live', on); btn.disabled = busy;
  };
  btn.onclick = () => {
    if(!DICT || busy) return;
    if(on){ DICT.stop().catch(()=>{}); return; }
    unsubs.forEach(u => { try{ typeof u==='function' && u(); }catch(e){} });
    base = ''; input.value = '';                  // a new attempt replaces the last one; pieces of this attempt still join up
    input.dispatchEvent(new Event('input', {bubbles: true}));
    unsubs = [
      DICT.onPartial(({text}) => { input.value = (base + text).replace(/^\s+/,''); }),
      DICT.onFinal(({text}) => { base = (base + text).replace(/^\s+/,''); input.value = base; }),
      DICT.onState(({state, pct}) => {
        on = state === 'listening' || state === 'starting'; busy = state === 'loading' || state === 'transcribing';
        if(state === 'transcribing' && DICT.model) store.set('samen3.asr', DICT.model.id);
        if(state === 'nospeech') toast(ui("I didn't catch anything. Tap Speak and talk a little louder.",'Não percebi nada. Toca em Falar e fala um pouco mais alto.'));
        if(state === 'failed') toast(ui('The speech model could not load. Check your internet connection and try again.','Não foi possível carregar o modelo de voz. Verifica a ligação à internet e tenta outra vez.'));
        label(state, pct);
      })
    ];
    DICT.start(DICT.kind === 'whisper' && prompt ? {language: lang, prompt} : {language: lang}).catch(e => {
      const c = (e && e.code) || String(e);
      if(c === 'not_granted'){ DICT = webDictation() || onDevice(); refreshMic(); }
      else if(c === 'mic_denied') toast(micDenied());
      else if(c === 'no_mic') toast(ui('No microphone found, or another app is using it.','Não foi encontrado nenhum microfone, ou outra aplicação está a usá-lo.'));
      else if(c === 'unavailable') toast(noRecog());
      else if(c === 'rate_limited') toast(ui('The microphone is busy. Try again in a moment.','O microfone está ocupado. Tenta outra vez daqui a pouco.'));
    });
  };
  label();
}
/* Under the Speak button: the keyboard-microphone tip when there is no recogniser, or a one-time note before the
   on-device model is first downloaded. */
const micNote = () => !DICT ? kbHint() : DICT.kind === 'whisper' && store.get('samen3.asr') !== DICT.model.id
  ? `<div class="hint">${ui(`Your speech is recognised on this device. The first time, a speech model (about ${DICT.model.mb} MB) downloads once; after that it works offline.`,`A tua fala é reconhecida neste dispositivo. Da primeira vez, é transferido um modelo de voz (cerca de ${DICT.model.mb} MB); depois funciona sem internet.`)}</div>` : '';
const micHTML = () => `<button type="button" class="micbtn ${DICT?'':'hide'}" id="mic">${ui('Speak','Falar')}</button>`;
const kbHint = () => `<div class="hint">${ui(`No microphone button here? Tap the microphone on your phone's keyboard and speak. Add a ${lang==='fr'?'French':'Dutch'} keyboard in your phone settings so it understands ${langName()}.`,`Não vês o botão do microfone? Toca no microfone do teclado do telemóvel e fala. Adiciona um teclado em ${langName()} nas definições do telemóvel para ele perceber ${langName()}.`)}</div>`;
const OLD_A2 = new Set(['fr-passe','nl-scheidbaar','nl-perfectum']);
const UORD = ['First steps','Irregular verbs','Regular verbs','Building blocks','Everyday topics','Grammar','Dutch specials'];
const UPT = {'First steps':'Primeiros passos','Irregular verbs':'Verbos irregulares','Regular verbs':'Verbos regulares','Building blocks':'Bases da língua','Everyday topics':'Situações do dia a dia','Grammar':'Gramática','Dutch specials':'Particularidades do neerlandês'};
const lvl = L => L.lv || (OLD_A2.has(L.id) ? 'A2' : 'A1');
/* The learning path (content-path.js) sets the order and the stage headings. A lesson missing from it falls back to
   its unit and goes after the path. */
const PATHIX = {}, PACKIX = {};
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
const SORTED = {};
const lessons = () => SORTED[lang] || (SORTED[lang] = LESSONS[lang].map((l,i)=>[l,i]).sort((a,b) => {
  const pa = pathOf(a[0]), pb = pathOf(b[0]);
  if(pa && pb) return pa.n - pb.n;
  if(pa || pb) return pa ? -1 : 1;
  const ka = packOf(a[0]), kb = packOf(b[0]);
  if(ka && kb) return ka.n - kb.n;
  if(ka || kb) return ka ? -1 : 1;
  return lvl(a[0]).localeCompare(lvl(b[0])) || UORD.indexOf(a[0].u)-UORD.indexOf(b[0].u) || a[1]-b[1];
}).map(x=>x[0]));
const courseLessons = () => lessons().filter(l => !!pathOf(l));
const packLessons = () => lessons().filter(l => !!packOf(l));
let homeTab = store.get('samen3.tab', 'course');
const langName = () => lang==='fr' ? ui('French','francês') : ui('Dutch','neerlandês');
const P = id => prog[lang][id];
const isDue = id => { const p = P(id); return p && p.pass && p.due <= Date.now(); };
const oppOf = v => (typeof OPP!=='undefined' && OPP[lang] && OPP[lang][v[0]]) || null;
const oppHTML = v => { const o = oppOf(v); return o ? `<small class="opp">≠ <b>${esc(o[0])}</b>${tr(o)?` · ${esc(tr(o))}`:''}</small>` : ''; };
/* --- example-sentence corpus for word cards --- */
const CORPUS = {};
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
const ART = /^(le |la |les |l'|un |une |des |du |de la |de |het |een |zich )/i;
const normA = s => String(s).toLowerCase().replace(/[’']/g,"' ").replace(/[^\p{L}\p{N}']+/gu,' ').trim();
function examplesFor(word){
  const L = lessons().find(l => (l.cs||[]).some(t => norm(t.v) === norm(word)));
  const keys = new Set();
  word.split('/').forEach(w => { const k = normA(w.replace(/…/g,' ').trim().replace(ART,'')); if(k) keys.add(k); });
  if(L) L.cs.forEach(t => { if(norm(t.v)===norm(word)) t.f.forEach(f => keys.add(normA(f[0].replace('…',' ')))); });
  const own = ((typeof WEX!=='undefined' && WEX[lang] && WEX[lang][word]) || []).map(e => ({t:e[0], en:e[1], pt:e[2]}));
  const hits = corpus().filter(c => [...keys].some(k => c.k.includes(' '+k+' ')) && !own.some(o => o.t===c.t));
  return own.concat(hits.sort((a,b) => (b.en?1:0)-(a.en?1:0))).slice(0,6);
}
const EXTRA = {};
const exRow = e => `<div class="exl"><div class="t"><b>${esc(e.t)}</b>${tr([e.t,e.en,e.pt])?`<small>${esc(tr([e.t,e.en,e.pt]))}</small>`:''}</div>${spkBtn(e.t)}</div>`;
function wordCard(v, extra=''){
  return `<div class="wcard" data-w="${esc(v[0])}"><div class="wtop"><button class="wopen" aria-expanded="false"><b>${esc(v[0])}</b><small>${esc(trOr(v))}</small>${extra}<span class="wmore">${ui('Examples','Exemplos')} ▾</span></button>${spkBtn(v[0])}</div><div class="wx hide"></div></div>`;
}
function bindCards(root){
  bindSay(root);
  root.querySelectorAll('.wcard').forEach(card => {
    const btn = card.querySelector('.wopen'), box = card.querySelector('.wx'), w = card.dataset.w;
    btn.onclick = () => {
      const open = box.classList.toggle('hide') === false;
      btn.setAttribute('aria-expanded', open);
      card.querySelector('.wmore').textContent = (open ? ui('Hide','Esconder')+' ▴' : ui('Examples','Exemplos')+' ▾');
      if(!open || box.dataset.done) return;
      box.dataset.done = 1;
      const ex = examplesFor(w).concat(EXTRA[lang+w]||[]);
      box.innerHTML = (ex.length ? ex.map(exRow).join('') : `<p class="mean">${ui('No example in the lessons yet.','Ainda não há exemplos nas lições.')}</p>`)
        + (SMP ? `<button class="morebtn">${ui('More examples from Claude','Mais exemplos do Claude')}</button>` : '');
      bindSay(box);
      const mb = box.querySelector('.morebtn');
      mb && (mb.onclick = async () => {
        mb.disabled = true; mb.textContent = ui('Writing examples…','A escrever exemplos…');
        const target = lang==='fr' ? 'Belgian French' : 'Flemish Dutch';
        const mine = trl==='en' ? 'English' : 'European Portuguese (pt-PT, never Brazilian)';
        try{
          const val = await SMP.json(`Write 3 short, natural example sentences in ${target} at CEFR A1-A2 level using the word or expression "${w}". Everyday situations in Belgium. Return only a JSON array of objects {"t": sentence, "tr": translation into ${mine}}.`, {modelTier:'quick'});
          const arr = (Array.isArray(val) ? val : []).filter(o => o && typeof o.t==='string').slice(0,3).map(o => ({t:o.t, en: trl==='en'?String(o.tr||''):'', pt: trl==='pt'?String(o.tr||''):''}));
          EXTRA[lang+w] = (EXTRA[lang+w]||[]).concat(arr);
          mb.insertAdjacentHTML('beforebegin', arr.map(exRow).join(''));
          bindSay(box);
          mb.disabled = false; mb.textContent = ui('Even more examples','Ainda mais exemplos');
        }catch(e){ mb.textContent = e && e.code==='rate_limited' ? ui('Too many requests, try later','Demasiados pedidos, tenta mais tarde') : ui('Could not get examples','Não foi possível obter exemplos'); }
      });
    };
  });
}
function vocabCards(list){
  const shown = new Set(), k = w => w.toLowerCase();
  return list.map(v => {
    if(shown.has(k(v[0]))) return '';
    shown.add(k(v[0]));
    let o = oppOf(v);
    if(o && shown.has(k(o[0]))) o = null;
    if(o){ shown.add(k(o[0])); const inList = list.find(x => k(x[0])===k(o[0])); if(inList) o = inList; }
    return o ? `<div class="vpair">${wordCard(v)}<div class="vs">≠ ${ui('opposite','contrário')}</div>${wordCard(o)}</div>` : wordCard(v);
  }).join('');
}
const tables = L => (L.tb ? (Array.isArray(L.tb) ? L.tb : [L.tb]) : []);

/* French "je / j'": show the form that really goes with this verb (je suis, j'ai), never both */
const elides = f => /^[aeiouyàâäéèêëîïôöûüœh]/i.test(String(f).split(' / ')[0].trim());
const subjAt = (i, form) => { const s = SUBJ[lang][i]; return lang==='fr' && i===0 && form!=null ? [elides(form) ? "j'" : 'je', s[1], s[2]] : s; };
const withSubj = (subj, form) => /'$/.test(subj) ? subj + form : subj + ' ' + form;
const elisionNote = t => lang==='fr' && t.f[0] && elides(t.f[0][0]) ? `<p class="tnote">${md(ui("*Je* becomes *j'* before a vowel or a silent *h*: *j'ai*, *j'habite*. Before a consonant it stays *je*: *je suis*, *je parle*.","*Je* passa a *j'* antes de vogal ou de *h* mudo: *j'ai*, *j'habite*. Antes de consoante fica *je*: *je suis*, *je parle*."))}</p>` : '';
function verbTable(t){
  return `<div class="vhero"><table class="tbl vtbl"><thead><tr><th>${esc(t.v)}</th><th>${esc(trl==='pt'?t.pt:t.en)}</th></tr></thead>
  <tbody>${t.f.map((f,i) => `<tr><td class="vsj">${cell(subjAt(i, f[0]))}</td><td><span class="vf">${esc(f[0])}</span>${tr(f)?`<small>${esc(tr(f))}</small>`:''}</td></tr>`).join('')}</tbody></table>${elisionNote(t)}</div>`;
}
function genTable(t){
  // Same look as the other tables: target text emphasised, translation small and grey underneath, a speaker per row.
  const gcell = c => typeof c === 'string' ? `<span class="vf">${esc(c)}</span>` : `<span class="vf">${esc(c[0])}</span>${tr(c) ? `<small>${esc(tr(c))}</small>` : ''}`;
  const txt = c => typeof c === 'string' ? c : c[0];
  const say = r => { const s = r.map(txt).filter(x => x && x !== '—'); const sent = s.filter(x => /[.?!]$/.test(x)); return (sent.length ? sent : s).join(', '); };
  return `<div class="scroll thero"><table class="tbl gen${t.h.length>=4?' wide':''}"><thead><tr>${t.h.map(h=>`<th>${esc(pick(h))}</th>`).join('')}<th class="spc"></th></tr></thead>
  <tbody>${t.r.map(r=>`<tr>${r.map(c=>`<td>${gcell(c)}</td>`).join('')}${say(r) ? exSpk(say(r)) : '<td class="spc"></td>'}</tr>`).join('')}</tbody></table></div>`;
}
// New-format lessons (with L.g) write rules as items like the intro: [en, pt, examples?, cols?]; old ones as paragraphs.
const rulesHTML = (L, from=0) => (L.g ? introItems(L.i) : L.i.slice(from).map(p => `<p>${md(pick(p))}</p>`).join('')) + (L.cs||[]).map(verbTable).join('') + tables(L).map(genTable).join('');
/* lesson intro (L.g): what it is, when to use it, how it works, watch out; Portuguese comparison only in pt mode */
// item = [en, pt, examples, cols?]; cmp item = [pt, examples].
// example = [sentence, en, pt] | [sentence, false] (a wrong form).
// With cols ([[en,pt], ...] column headings) each example is a row of parts: [[part, en, pt], ...], like the verb tables.
const exSpk = t => `<td class="spc"><button class="spk sm" data-say="${esc(t)}" aria-label="Listen">${SPK}</button></td>`;
const exTable = ex => `<table class="tbl itbl"><tbody>${ex.map(e => e[1] === false
  ? `<tr class="no"><td><s class="wrong">${esc(e[0])}</s><small>${ui('wrong','errado')}</small></td><td class="spc"></td></tr>`
  : `<tr><td><span class="vf">${esc(e[0])}</span>${tr(e) ? `<small>${esc(tr(e))}</small>` : ''}</td>${exSpk(e[0])}</tr>`).join('')}</tbody></table>`;
const partCell = c => typeof c === 'string' ? `<span class="vf">${esc(c)}</span>` : `<span class="vf">${esc(c[0])}</span>${tr(c) ? `<small>${esc(tr(c))}</small>` : ''}`;
// Every part column but the last is only as wide as its words; a short phrase there stays on one line (no word-by-word wrapping).
// Columns share the width in proportion to their longest text (target or translation), so no column is
// squeezed to one word while another takes the spare room. Short columns never wrap.
// One lesson per id: if a file is loaded twice or an old copy lingers, the last definition wins.
for(const l of Object.keys(LESSONS)){ const m = new Map(); LESSONS[l].forEach(L => m.set(L.id, L)); LESSONS[l].splice(0, LESSONS[l].length, ...m.values()); }
const partW = c => typeof c === 'string' ? c.length : Math.max(c[0].length, (c[1] || '').length * .8, (c[2] || '').length * .8);
const partsTable = (cols, rows) => {
  const n = cols.length;
  const w = cols.map((c, k) => Math.min(34, Math.max(6, pick(c).length, ...rows.map(r => partW(r[k])))));
  const sum = w.reduce((a, b) => a + b, 0);
  const cell = k => ` class="pc${n < 4 && w[k] <= 14 ? ' nw' : ''}" style="width:${(w[k] / sum * 100).toFixed(1)}%"`;
  return `<table class="tbl itbl parts${n >= 4 ? ' wide' : ''}"><thead><tr>${cols.map((c,k) => `<th${cell(k)}>${esc(pick(c))}</th>`).join('')}<th class="spc"></th></tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map((c,k) => `<td class="pc${n < 4 && w[k] <= 14 ? ' nw' : ''}">${partCell(c)}</td>`).join('')}${exSpk(partsText(r))}</tr>`).join('')}</tbody></table>`;
};
const partsText = r => r.map(c => typeof c === 'string' ? c : c[0]).join(' ');
// An item that starts with a short label ("Arriving: …") shows the label on its own line, then the explanation.
const itemText = t => { const m = t.match(/^([^:*~]{2,42}):\s+([\s\S]+)$/); return m ? `<div class="ilab">${md(m[1])}</div><div class="itx">${md(cap(m[2]))}</div>` : `<div class="itx">${md(t)}</div>`; };
// seen (optional Set): examples already shown higher up the same page are left out, so each example appears once.
const exKey = (e, cols) => norm(cols ? partsText(e) : e[0]);
const introItems = (arr, txt = pick, seen = null) => `<ul class="ilist">${(arr||[]).map(p => { const cmp = typeof p[1] !== 'string', cols = cmp ? null : p[3];
  let ex = (cmp ? p[1] : p[2]) || [];
  if(seen){ ex = ex.filter(e => !seen.has(exKey(e, cols))); ex.forEach(e => seen.add(exKey(e, cols))); }
  return `<li>${itemText(txt(p))}${ex.length ? (cols ? partsTable(cols, ex) : isWordList(ex) ? wordGrid(ex) : exTable(ex)) : ''}</li>`; }).join('')}</ul>`;
// A list of single words or short forms (numbers, letters…) shows as a compact grid instead of one tall row per entry.
const isWordList = ex => ex.length >= 3 && ex.every(e => e[1] !== false && !/[.?!]$/.test(e[0]) && e[0].split(' ').length <= 3);
const wordGrid = ex => `<div class="wgrid">${ex.map(e => `<div class="wg"><span class="vf">${esc(e[0])}</span><div class="wgb"><small>${esc(tr(e) || '')}</small><button class="spk sm" data-say="${esc(e[0])}" aria-label="Listen">${SPK}</button></div></div>`).join('')}</div>`;
const watchHTML = L => L.g && L.g.watch && L.g.watch.length ? `<div class="watch"><div class="kl">${ui('Watch out','Atenção')}</div>${introItems(L.g.watch)}</div>` : '';
const cmpHTML = L => trl==='pt' && L.g && L.g.cmp ? `<div class="cmp"><div class="kl">Comparado com o português</div>${introItems(L.g.cmp, p => p[0])}</div>` : '';
const keyHTML = L => L.g.key && L.g.key.length ? `<dl class="keyp">${L.g.key.map(k => `<div><dt>${esc(trl==='pt' ? k[1] : k[0])}</dt><dd>${k[2].map(x => `<i>${esc(x)}</i>`).join('')}</dd></div>`).join('')}</dl>` : '';
const introHTML = L => `<div class="keybox"><div class="kl">${ui('What it is','O que é')}</div><p>${md(pick(L.g.what))}</p>${keyHTML(L)}</div>
  <h3 class="ih">${ui('When to use it','Quando se usa')}</h3>${introItems(L.g.when)}
  <h3 class="ih">${ui('How it works','Como funciona')}</h3>${introItems(L.g.how)}
  ${watchHTML(L)}${cmpHTML(L)}`;
// Forms and small words a lesson also introduces (L.teach entries with a translation), under its cards.
const moreWords = L => { const t = (L.teach || []).filter(Array.isArray); return t.length ? `<h3>${ui('Also in this lesson','Também nesta lição')}</h3><div class="exs">${t.map(x => `<div class="ex"><div class="t"><b>${esc(x[0])}</b>${tr(x) ? `<small>${esc(tr(x))}</small>` : ''}</div>${spkBtn(x[0])}</div>`).join('')}</div>` : ''; };
const fullRulesHTML = L => L.words ? `<div class="vcards">${vocabCards(L.v)}</div>` : L.g ? lessonHTML(L) : rulesHTML(L);
const LSECS = L => [
  ['what', ui('What it is','O que é')],
  ['forms', L && L.cs && L.cs.length ? ui('Conjugation','Conjugação') : ui('Key forms','Formas')],
  ['when', ui("When it's used",'Quando se usa')],
  ['rule', ui('The rule','A regra')],
  ['watch', ui('Watch out','Atenção')],
  ['how', ui('Sentence patterns','Padrões de frase')],
  ['meet', ui('Examples to hear','Exemplos para ouvir')],
  ['cmp', 'Comparado com o português']
];
/* Audio examples (folded on the lesson page so the core table & rule stay front and centre). */
function meetBody(L){
  const ex = L.x.filter(x => x[0].split(' ').length <= 8 && x[1]).slice(0, 3); if(ex.length < 2) return '';
  return `<p>${ui('Listen and repeat out loud.','Ouve e repete em voz alta.')}</p>${exTable(ex)}`;
}
function lessonHTML(L, withNav = false){
  const g = L.g, seen = new Set(), T = Object.fromEntries(LSECS(L));
  const sec = (id, body, cls = '') => body ? `<section class="lsec ${cls}" id="sec-${id}"><h3 class="ih">${T[id]}</h3>${body}</section>` : '';
  const fold = (id, body, cls = '') => body ? `<details class="lsec more ${cls}" id="sec-${id}"><summary>${T[id]}</summary>${body}</details>` : '';
  const formsBody = (L.cs||[]).map(verbTable).join('') + tables(L).map(genTable).join('');
  const meet = withNav ? meetBody(L) : '';
  const parts = [
    `<section class="lsec" id="sec-what"><div class="keybox"><div class="kl">${T.what}</div><p>${md(pick(g.what))}</p>${keyHTML(L)}</div></section>`,
    formsBody ? `<section class="lsec" id="sec-forms">${formsBody}</section>` : '',
    sec('when', g.when && g.when.length ? introItems(g.when, pick, seen) : ''),
    sec('rule', introItems(L.i, pick, seen)),
    g.watch && g.watch.length ? `<section class="lsec watch" id="sec-watch"><div class="kl">${T.watch}</div>${introItems(g.watch, pick, seen)}</section>` : '',
    withNav ? fold('how', g.how && g.how.length ? introItems(g.how, pick, seen) : '') : sec('how', g.how && g.how.length ? introItems(g.how, pick, seen) : ''),
    meet ? fold('meet', meet) : '',
    trl==='pt' && g.cmp && g.cmp.length ? (withNav ? fold('cmp', introItems(g.cmp, p => p[0], seen)) : `<section class="lsec cmp" id="sec-cmp"><div class="kl">${T.cmp}</div>${introItems(g.cmp, p => p[0], seen)}</section>`) : ''];
  const has = {forms: !!formsBody, when: !!(g.when && g.when.length), rule: true, watch: !!(g.watch && g.watch.length), how: !!(g.how && g.how.length), meet: !!meet, cmp: trl==='pt' && !!(g.cmp && g.cmp.length)};
  const present = LSECS(L).filter(([id]) => id!=='what' && has[id]);
  const nav = withNav ? `<nav class="secnav" aria-label="${ui('On this page','Nesta página')}">${present.map(([id,t]) => `<button data-sec="${id}">${t}</button>`).join('')}</nav>` : '';
  return nav + parts.join('');
}

/* ---------- VOICE: one fixed voice per language, female by default ---------- */
const FEMALE = /amélie|amelie|audrey|aurélie|aurelie|marie|virginie|julie|céline|celine|léa|lea|hortense|denise|sylvie|chantal|claire|ellen|fenna|colette|lotte|anna|sara|female|femme|vrouw|google français|google nederlands/i;
const MALE = /thomas|nicolas|xander|daniel|henri|paul|frank|male\b|homme/i;
let voicePref = store.get('samen3.voice', {});            // {fr: 'device:<name>' | 'claude', nl: ...}
const devVoices = () => { try{ const want = lang==='fr' ? 'fr' : 'nl'; return speechSynthesis.getVoices().filter(v => { const l = v.lang.replace('_','-').toLowerCase(); return l.startsWith(want) && l !== 'fr-ca' && !/canad|québ|queb/i.test(v.name); }); }catch(e){ return []; } };
function bestDeviceVoice(){
  const vs = devVoices(); if(!vs.length) return null;
  const be = lang==='fr' ? 'fr-be' : 'nl-be';
  const score = v => (FEMALE.test(v.name) ? 4 : 0) + (MALE.test(v.name) ? -4 : 0) + (v.lang.toLowerCase().replace('_','-')===be ? 2 : 0) + (v.localService ? 1 : 0);
  return vs.slice().sort((a,b) => score(b)-score(a))[0];
}
/* pre-recorded Belgian clips: audio/<lang>/<id>.mp3, listed in audio/index.js, built by tools/audio.mjs */
const CLIP_VOICE = {fr:'Charline', nl:'Dena'};
const CLIPS = {};
const clipSet = l => CLIPS[l] || (CLIPS[l] = new Set(typeof AUDIO!=='undefined' && AUDIO[l] ? AUDIO[l].split(',') : []));
const audioKey = t => String(t).replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();   // same as tools/audio.mjs
function audioId(str){                                                                // cyrb53, same as tools/audio.mjs
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for(let i = 0; i < str.length; i++){ const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
// v: the voice of a person in a dialogue (speech.js); '' is the usual voice
const clipFor = (text, v = '') => { const id = audioId(lang + '|' + (v ? v + '|' : '') + audioKey(text)); return clipSet(lang).has(id) ? `audio/${lang}/${id}.mp3${v ? '?v=2' : ''}` : null; };
let player = null;
const stopSound = () => { try{ player && player.pause(); }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} };
function clipSay(src, rate){
  return new Promise(res => {
    try{
      stopSound();
      const a = player = new Audio(src);
      a.playbackRate = rate < .8 ? .75 : rate > 1 ? 1.15 : 1;
      a.onended = a.onpause = () => res(true);
      a.onerror = () => res(false);
      a.play().catch(err => res(err && err.name === 'AbortError'));
    }catch(e){ res(false); }
  });
}
function otherVoice(){
  const d = bestDeviceVoice();
  if(d) return {kind:'device', v:d};
  if(TTS) return {kind:'claude'};
  return null;
}
function currentVoice(){
  const pref = voicePref[lang];
  if(pref === 'claude' && TTS) return {kind:'claude'};
  if(pref && pref.startsWith('device:')){ const v = devVoices().find(x => x.name === pref.slice(7)); if(v) return {kind:'device', v}; }
  if(clipSet(lang).size) return {kind:'clip'};
  return otherVoice();
}
try{ speechSynthesis.onvoiceschanged = () => { if(!$('ov').classList.contains('hide')) drawVoices(); }; speechSynthesis.getVoices(); }catch(e){}
function deviceSay(text, rate, v, pitch = 1){
  return new Promise(res => {
    try{
      stopSound(); const s = speechSynthesis;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = pitch; u.onend = u.onerror = res; s.speak(u);
    }catch(e){ res(); }
  });
}
/* Without a recording, a person in a dialogue gets a male device voice if there is one, and a different pitch. */
function slotVoice(v, base){
  if(!v) return {v:base, pitch:1};
  if(v[0] === 'f') return {v:base, pitch: v === 'f2' ? 1.08 : .94};
  const male = devVoices().filter(x => MALE.test(x.name) && !FEMALE.test(x.name)).sort((a,b) => (b.lang.toLowerCase().replace('_','-').endsWith('be') ? 1 : 0) - (a.lang.toLowerCase().replace('_','-').endsWith('be') ? 1 : 0))[0];
  return male ? {v:male, pitch: v === 'm2' ? 1.08 : 1} : {v:base, pitch: v === 'm2' ? .82 : .75};
}
let ttsState = 'waiting';
function toast(msg){
  let t = document.getElementById('toast');
  if(!t){ t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 6000);
}
async function claudeSay(clean, rate){
  const base = {rate: rate < .8 ? .7 : .9, voice: 'airy'};
  for(const language of (lang==='fr' ? ['fr-FR','fr'] : ['nl-NL','nl'])){
    try{ await TTS.speak(clean, {...base, language}); return true; }
    catch(e){
      const code = (e && (e.code || e.message)) || String(e);
      if(code === 'busy'){ toast(ui('Stop the microphone first, then press the speaker again.','Para primeiro o microfone e depois carrega outra vez no altifalante.')); return true; }
      if(code === 'rate_limited'){ toast(ui('Too many sounds in a short time. Wait a moment.','Demasiados sons em pouco tempo. Espera um momento.')); return true; }
      if(code === 'not_granted'){ TTS = null; return false; }
      if(code === 'viewer_stopped' || code === 'stopped') return true;
    }
  }
  return false;
}
/* A text with dialogue is read by several voices. PLAN holds, for the reading text or story on screen, its parts:
   [{t, v}] from speech.js. Any button that says such a text plays all its parts, one after the other. */
let PLAN = new Map(), sayTok = 0;
async function say(text, rate=.9){
  const parts = PLAN.get(text), tok = ++sayTok;
  if(!parts) return sayOne(text, rate);
  for(let i = 0; i < parts.length; i++){
    if(i){ await new Promise(r => setTimeout(r, 250)); if(tok !== sayTok) return; }
    await sayOne(parts[i].t, rate, parts[i].v);
    if(tok !== sayTok) return;
  }
}
async function sayOne(text, rate=.9, v=''){
  const clean = text.replace(/[«»]/g,'');
  let cv = currentVoice();
  if(cv && cv.kind === 'clip'){ const src = clipFor(clean, v); if(src && await clipSay(src, rate)) return; cv = otherVoice(); }
  if(cv && cv.kind === 'device'){ const d = slotVoice(v, cv.v); return deviceSay(clean, rate, d.v, d.pitch); }
  if(cv && cv.kind === 'claude'){ if(await claudeSay(clean, rate)) return; }
  if(clipSet(lang).size) return toast(ui(`This text has no recording yet, and this browser has no ${langName()} voice. Try Chrome or Safari.`,`Este texto ainda não tem gravação e este navegador não tem voz em ${langName()}. Experimenta o Chrome ou o Safari.`));
  toast(ui(`No ${langName()} voice is available here. Open the page in Chrome or Safari, or in the Claude desktop app.`,`Não há nenhuma voz em ${langName()} disponível aqui. Abre a página no Chrome ou no Safari, ou na app Claude para computador.`));
}
const hasAudio = () => !!currentVoice();
function markDay(){ const k = dayKey(new Date()); if(!days.includes(k)){ days.push(k); days = days.slice(-500); } save(); }
function inDays(t){ const n = Math.max(1, Math.ceil((t-Date.now())/DAY)); return n===1 ? ui('tomorrow','amanhã') : ui('in '+n+' days','daqui a '+n+' dias'); }
const bindSay = root => root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { document.querySelectorAll('.spk.playing').forEach(x => x.classList.remove('playing')); b.classList.add('playing'); Promise.resolve(say(b.dataset.say)).finally(() => b.classList.remove('playing')); });
const spkBtn = t => `<button class="spk" data-say="${esc(t)}" aria-label="Listen">${SPK}</button>`;
const topBar = (label, back) => `<div class="top"><button class="back" id="bk" aria-label="Back">${BACK}</button><span class="ltag">${label}</span></div>`;

/* ---------- MEMORY: every word and every verb has its own schedule ----------
   Keys: "w:<word>" and "c:<verb>". A right answer on or after the due day moves the item one box up (GAPS), a wrong one
   sends it back two boxes and makes it due tomorrow. Answers given before the due day never move it up.
   The box also decides how it is asked: choose → type → use in a sentence. */
const wKey = w => 'w:' + String(w).toLowerCase(), cKey = t => 'c:' + t.v.toLowerCase();
const usable = t => !t.f.some(f => f[0].includes('…')) && new Set(t.f.flatMap(f => variants(f[0]))).size > 1;
const ITEMIX = {};
function itemIndex(){
  if(ITEMIX[lang]) return ITEMIX[lang];
  const m = new Map();
  lessons().forEach(L => {
    pools(L).vocab.forEach(v => { const k = wKey(v[0]); if(!m.has(k)) m.set(k, {key:k, L, v}); });
    (L.cs||[]).filter(usable).forEach(t => { const k = cKey(t); if(!m.has(k)) m.set(k, {key:k, L, t}); });
  });
  return ITEMIX[lang] = m;
}
const lessonKeys = L => [...pools(L).vocab.map(v => wKey(v[0])), ...(L.cs||[]).filter(usable).map(cKey)];
/* Words of mastered lessons enter the schedule; progress saved before this existed continues from the lesson's own box. */
function seedItems(){
  const mem = items[lang] || (items[lang] = {}); let added = false;
  lessons().forEach(L => { const p = P(L.id); if(!p?.pass) return;
    lessonKeys(L).forEach(k => { if(!mem[k]){ mem[k] = {b: Math.max(1, Math.min(p.box||1, 3)), d: p.due || dueIn(1), n:0, m:0}; added = true; } }); });
  if(added) save();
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
  save();
}
const dueItems = () => { const now = Date.now(), ix = itemIndex();
  return Object.entries(items[lang]||{}).filter(([k, it]) => it.d <= now && ix.has(k)).map(([k, it]) => ({...ix.get(k), m:it}))
    .sort((a,b) => (now-b.m.d)/GAPS[Math.max(1,b.m.b)] - (now-a.m.d)/GAPS[Math.max(1,a.m.b)]); };   // most overdue for its interval first

/* ---------- HOME ---------- */
function home(){
  $('seg').classList.remove('hide');
  seedItems();
  const ls = lessons(), cls = courseLessons(), pls = packLessons();
  const due = ls.filter(l => isDue(l.id)), dueW = dueItems(), nDue = due.length + dueW.length;
  const done = ls.filter(l => P(l.id)?.pass);
  const next = cls.find(l => !P(l.id)?.pass);
  const nextDue = [...done.map(l => P(l.id).due), ...Object.values(items[lang]).map(i => i.d)].sort((a,b)=>a-b)[0];
  const a1 = cls.filter(l=>lvl(l)==='A1'), a2 = cls.filter(l=>lvl(l)==='A2');
  let rev;
  const cnt = (n, a, b) => n + ' ' + (n===1 ? a : b);
  if(nDue) rev = `<b>${[dueW.length && cnt(dueW.length, ui('word or verb','palavra ou verbo'), ui('words and verbs','palavras e verbos')), due.length && cnt(due.length, ui('grammar topic','tema de gramática'), ui('grammar topics','temas de gramática'))].filter(Boolean).join(' · ')} ${ui('to review','para rever')}</b><span>${ui('Short rounds, starting with what you are closest to forgetting. What you miss comes back sooner.','Rondas curtas, a começar pelo que estás mais perto de esquecer. O que falhas volta mais cedo.')}</span><button class="pri" id="go-rev">${ui('Start review','Começar revisão')}</button>`;
  else if(done.length) rev = `<b>${ui('All reviews done','Revisões em dia')}</b><span>${ui('Next review','Próxima revisão')} ${inDays(nextDue)}.</span><button class="sec" id="go-rev">${ui('Practise anyway','Praticar na mesma')}</button>`;
  else rev = `<b>${ui('Reviews unlock after your first lesson','As revisões começam depois da primeira lição')}</b><span>${ui("Pass a lesson's reading test and it comes back for review on a schedule.",'Passa o teste de leitura de uma lição e ela volta para revisão de forma programada.')}</span>`;
  if(next) rev += `<button class="${nDue?'sec':'pri'}" id="go-next">${P(next.id)?ui('Retry','Repetir'):ui('Next lesson','Próxima lição')}: ${esc(next.t)}</button>`;
  const nx = nextExtra();
  if(nx) rev += `<button class="${nDue||next?'sec':'pri'}" id="go-x">${extraKind(nx)}: ${esc(nx.t)}</button>`;
  const shown = homeTab === 'packs' && pls.length ? pls : cls;
  const units = [...new Set(shown.map(unitLabel))];
  const tabs = pls.length ? `<div class="htabs" role="tablist" aria-label="${ui('Sections','Secções')}">
    <button role="tab" data-tab="course" aria-selected="${homeTab!=='packs'}">${ui('Course','Curso')} <span>${cls.length}</span></button>
    <button role="tab" data-tab="packs" aria-selected="${homeTab==='packs'}">${ui('Vocabulary packs','Vocabulário')} <span>${pls.length}</span></button>
  </div>${homeTab==='packs' ? `<p class="packnote">${ui('Optional word packs by theme. Study them alongside the course whenever you want; mastered words join your reviews.','Pacotes opcionais de vocabulário por tema. Estuda-os em paralelo com o curso quando quiseres; as palavras dominadas entram nas revisões.')}</p>` : ''}` : '';
  app.innerHTML = `
  <section class="hero"><div class="wrap">
    <h1>${lang==='fr'?'Français':'Nederlands'}</h1>
    <p>${lang==='fr'?ui('Belgian French: read, write and speak with confidence at A1–A2, ready to start B1.','Francês da Bélgica: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1.'):ui('Flemish Dutch: read, write and speak with confidence at A1–A2, ready to start B1.','Neerlandês da Flandres: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1.')}</p>
    <div class="stats">
      <div class="stat"><b>${a1.filter(l=>P(l.id)?.pass).length}/${a1.length}</b><span>${ui('A1 lessons mastered','lições A1 dominadas')}</span></div>
      <div class="stat"><b>${a2.filter(l=>P(l.id)?.pass).length}/${a2.length}</b><span>${ui('A2 lessons mastered','lições A2 dominadas')}</span></div>
      <div class="stat"><b>${nDue}</b><span>${ui('reviews due','revisões por fazer')}</span></div>
    </div>
    <div class="rev">${rev}</div>
    <div class="tools"><button id="go-ref"><b>${ui('Quick reference','Consulta rápida')}</b><span>${ui('All rules & tables','Todas as regras e tabelas')}</span></button><button id="go-voc"><b>${ui('Vocabulary','Vocabulário')}</b><span>${ui('Every word, searchable','Todas as palavras, com pesquisa')}</span></button><button id="go-qa" class="wide"><b>${ui('Quick answers','Respostas rápidas')}</b><span>${ui('Hear a question, answer it at once','Ouve uma pergunta e responde logo')}</span></button></div>
  </div></section>
  <div class="wrap">
    ${tabs}
    ${units.map(u => `<div class="unit">${esc(u)}</div><div class="ls">${shown.filter(l=>unitLabel(l)===u).map(l => {
      const p = P(l.id), i = shown.indexOf(l)+1;
      const pill = isDue(l.id) ? `<span class="pill due">${ui('Review','Rever')}</span>` : p?.pass ? `<span class="pill ok">${p.best}/${l.r.q.length}</span>` : p ? `<span class="pill try">${ui('Retry','Repetir')}</span>` : `<span class="pill">${ui('New','Nova')}</span>`;
      return `<button class="lr${l.words?' wl':''}" data-l="${l.id}"><span class="n">${i}</span><span class="t"><b>${esc(l.t)}</b><small>${l.words ? esc(pick(l.m)) : esc(pick(l.m))+' · '+esc(pick(l.s))}</small></span>${pill}</button>`;
    }).join('')}${homeTab==='packs' ? '' : extrasOf(pathOf(shown.find(l=>unitLabel(l)===u))?.si).map(x => { const d = extra[lang][x.id]?.done, best = extra[lang][x.id]?.best;
      return `<button class="lr" data-x="${x.id}"><span class="n ic">${extraIcon(x)}</span><span class="t"><b>${esc(x.t)}</b><small>${extraKind(x)} · ${esc(pick(x.m))}</small></span>${d?`<span class="pill ok">${x.check ? best+'%' : best+'/'+(x.form ? x.fields.length : x.pairs ? extra[lang][x.id].n||8 : (x.turns||x.q).length)}</span>`:`<span class="pill">${ui('New','Nova')}</span>`}</button>`; }).join('')}</div>`).join('')}
    <p class="foot">${ui('Progress is saved on this device. Switch FR / NL at the top anytime; each language keeps its own progress.','O progresso fica guardado neste dispositivo. Muda entre FR / NL no topo quando quiseres; cada língua tem o seu progresso.')}</p>
  </div>`;
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { homeTab = b.dataset.tab; store.set('samen3.tab', homeTab); home(); });
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => notes(ls.find(l => l.id===b.dataset.l)));
  app.querySelectorAll('[data-x]').forEach(b => b.onclick = () => openExtra(allExtras().find(x => x.id===b.dataset.x)));
  $('go-x') && ($('go-x').onclick = () => openExtra(nx));
  $('go-next') && ($('go-next').onclick = () => notes(next));
  $('go-rev') && ($('go-rev').onclick = () => startReview());
  $('go-ref').onclick = () => reference();
  $('go-voc').onclick = () => vocabLib();
  $('go-qa').onclick = () => quickAnswers();
  window.scrollTo(0,0);
}

/* ---------- LESSON PAGES: intro → rules → vocabulary → examples → practice ---------- */
function notes(L, pg=0){
  $('seg').classList.add('hide');
  const labels = L.words ? [ui('Words','Vocabulário')] : L.g ? [ui('Words','Vocabulário'), ui('Lesson','Lição')] : [ui('Intro','Introdução'), ui('Rules','Regras'), ui('Words','Vocabulário'), ui('Examples','Exemplos')], last = labels.length-1;
  const VOC = L.words || L.g ? 0 : 2;
  let body = '';
  if(pg===1 && L.g){
    body = lessonHTML(L, true);
  } else if(pg===VOC){
    body = `<p class="mean">${L.words ? ui('Listen to each word and tap it to see it in a sentence. Say the sentence out loud.','Ouve cada palavra e toca nela para a veres numa frase. Diz a frase em voz alta.') : ui('Tap a word to see it in example sentences. Words with an opposite come in pairs.','Toca numa palavra para a veres em frases de exemplo. As palavras com contrário aparecem em pares.')}</p><div class="vcards">${vocabCards(L.v)}</div>${moreWords(L)}`;
  } else if(pg===0){
    body = `<div class="keybox"><div class="kl">${ui('Key idea','Ideia principal')}</div><p>${md(pick(L.i[0]))}</p></div>
    <h3>${ui('In this lesson you will','Nesta lição vais')}</h3>
    <ul class="goals">
      <li>${ui('Understand the rules of','Perceber as regras de')} <b>${esc(L.t)}</b> (${esc(pick(L.m))})</li>
      <li>${ui(`Learn ${L.v.length} useful words for`,`Aprender ${L.v.length} palavras úteis para`)} ${esc(pick(L.s).toLowerCase())}</li>
      <li>${ui('Practise reading, writing, listening and speaking','Praticar leitura, escrita, audição e fala')}</li>
      <li>${ui('Finish with a short reading test','Terminar com um pequeno teste de leitura')}</li>
    </ul>`;
  } else if(pg===1){
    body = rulesHTML(L, L.g || L.i.length<2 ? 0 : 1);
  } else {
    body = `<div class="exs">${L.x.map(x => `<div class="ex"><div class="t"><b>${esc(x[0])}</b>${tr(x)?`<small>${esc(tr(x))}</small>`:''}</div>${spkBtn(x[0])}</div>`).join('')}</div>`;
  }
  app.innerHTML = `<div class="wrap notes">
    ${topBar(esc(unitLabel(L))+' · '+esc(pick(L.s)))}
    <h1>${esc(L.t)}</h1>
    <div class="mean">${esc(pick(L.m))}</div>
    <div class="steps">${labels.map((l,i)=>`<button data-pg="${i}" aria-current="${i===pg}"><span>${i+1}</span>${l}</button>`).join('')}<button id="jump"><span>${labels.length+1}</span>${ui('Practice','Prática')}</button></div>
    <div class="pg">${body}</div>
    <button class="talkbtn ${SMP?'':'hide'}" id="talk"><b>${ui('Conversation with Claude','Conversa com o Claude')}</b><span>${ui('Practise this topic in a short role-play, by voice or text','Pratica este tema numa pequena encenação, por voz ou texto')}</span></button>
    <div class="dock two">${pg>0?`<button id="prev">${ui('Back','Anterior')}</button>`:''}<button class="pri" id="nxt">${pg<last?ui('Next','Seguinte')+': '+labels[pg+1]:(P(L.id)?.pass?ui('Practise again','Praticar outra vez'):ui('Start practice','Começar a prática'))}</button></div>
  </div>`;
  $('bk').onclick = home;
  app.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => notes(L, +b.dataset.pg));
  $('jump').onclick = () => startLesson(L);
  app.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const t = $('sec-'+b.dataset.sec); if(t && t.tagName==='DETAILS') t.open = true; t && t.scrollIntoView({behavior:'smooth', block:'start'}); });
  $('talk').onclick = () => talk(L);
  $('prev') && ($('prev').onclick = () => notes(L, pg-1));
  $('nxt').onclick = () => pg<last ? notes(L, pg+1) : startLesson(L);
  bindCards(app);
  window.scrollTo(0,0);
}

/* ---------- QUICK REFERENCE ---------- */
function reference(){
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Quick reference','Consulta rápida'))}
    <h1>${ui('Grammar at a glance','Gramática num relance')}</h1>
    <input class="search" id="rq" type="search" placeholder="${ui('Search a topic, verb or rule','Procura um tema, verbo ou regra')}" aria-label="Search">
    <div id="rl"></div></div>`;
  $('bk').onclick = home;
  const draw = () => {
    const q = norm($('rq').value);
    const ls = lessons().filter(L => !L.words && (!q || norm(L.t+' '+pick(L.m)+' '+L.i.map(pick).join(' ')+' '+(L.g ? [L.g.what, ...(L.g.watch||[])].map(pick).join(' ') : '')+' '+JSON.stringify(L.cs||'')+JSON.stringify(L.tb||'')).includes(q)));
    const units = [...new Set(ls.map(unitLabel))];
    $('rl').innerHTML = units.map(u => `<div class="unit">${esc(u)}</div>${ls.filter(L=>unitLabel(L)===u).map(L => `
      <details class="ref"><summary><b>${esc(L.t)}</b><small>${esc(pick(L.m))}</small></summary>
      <div class="refb">${fullRulesHTML(L)}<button class="sec2" data-open="${L.id}">${ui('Open the lesson','Abrir a lição')}</button></div></details>`).join('')}`).join('') || `<p>${ui('Nothing found.','Nada encontrado.')}</p>`;
    bindSay($('rl'));
    $('rl').querySelectorAll('[data-open]').forEach(b => b.onclick = () => notes(lessons().find(L => L.id===b.dataset.open)));
  };
  $('rq').oninput = draw; draw();
  window.scrollTo(0,0);
}

/* ---------- VOCABULARY LIBRARY ---------- */
function vocabLib(){
  $('seg').classList.add('hide');
  const seen = new Set(), words = [];
  lessons().forEach(L => L.v.forEach(v => { const k = v[0].toLowerCase(); if(!seen.has(k)){ seen.add(k); words.push({v, L}); } }));
  lessons().forEach(L => L.v.forEach(v => { const o = oppOf(v); if(o && !seen.has(o[0].toLowerCase())){ seen.add(o[0].toLowerCase()); words.push({v:o, L, of:v}); } }));
  const key = w => norm(w.replace(/^(le |la |les |l'|un |une |des |de |het |een |the )/i,''));
  words.sort((a,b) => key(a.v[0]).localeCompare(key(b.v[0])));
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Vocabulary','Vocabulário'))}
    <h1>${ui('Vocabulary library','Biblioteca de vocabulário')}</h1>
    <p class="mean">${words.length} ${ui('words from all lessons','palavras de todas as lições')}</p>
    <input class="search" id="vq" type="search" placeholder="${ui('Search in ','Procura em ')+langName()+ui(' or your language',' ou na tua língua')}" aria-label="Search">
    <div class="vlist" id="vl"></div></div>`;
  $('bk').onclick = home;
  const draw = () => {
    const q = norm($('vq').value);
    const list = words.filter(w => !q || norm(w.v.join(' ')).includes(q));
    let last = '';
    $('vl').innerHTML = list.map(w => {
      const L0 = key(w.v[0])[0]?.toUpperCase() || '';
      const head = !q && L0 !== last ? `<div class="letter">${esc(last = L0)}</div>` : '';
      return head + wordCard(w.v, `<small class="lsrc">${esc(w.L.t)}</small>`);
    }).join('') || `<p>${ui('No words found.','Nenhuma palavra encontrada.')}</p>`;
    bindCards($('vl'));
  };
  $('vq').oninput = draw; draw();
  window.scrollTo(0,0);
}

/* ---------- RULE SHEET (opened from feedback) ---------- */
function ruleSheet(L){
  const ov = $('rs-ov');
  ov.innerHTML = `<div class="sheet tall notes" role="dialog" aria-label="Rules"><div class="sh-top"><h2>${esc(L.t)}</h2><button class="back" id="rs-x" aria-label="Close">${CLOSE}</button></div>
    <div class="mean">${esc(pick(L.m))}</div>${fullRulesHTML(L)}</div>`;
  ov.classList.remove('hide'); bindCards(ov);
  $('rs-x').onclick = () => ov.classList.add('hide');
  ov.onclick = e => { if(e.target===ov) ov.classList.add('hide'); };
}

/* ---------- PLAYER ---------- */
let run = null;
/* ---------- EXERCISE POOLS (generated from lesson content, varied between runs) ---------- */
const PRON = {fr:['je','tu','il','elle','on','nous','vous','ils','elles'], nl:['ik','jij','je','u','hij','zij','ze','het','wij','we','jullie']};
const cap = x => x ? x[0].toUpperCase()+x.slice(1) : x;
const clean = t => t.replace(/[.,!?;:«»"]/g,'');
const variants = f => f.split(' / ').map(x => x.trim());
const subjFor = (t, form) => t.f.map((f,i) => variants(f[0]).some(v => v.toLowerCase()===String(form).toLowerCase()) ? subjAt(i, f[0])[0] : null).filter(Boolean);
const POOLS = {};
function pools(L){
  const key = lang+L.id; if(POOLS[key]) return POOLS[key];
  const P = {fill:[], conj:[], tf:[], sent:[], vocab:[]};
  L.f.forEach((it,i) => P.fill.push({k:'fill', it, id:'f'+i}));
  L.tf.forEach((it,i) => P.tf.push({k:'tf', it, id:'t'+i}));
  const seenS = new Set();
  const own = new Set([...L.b, ...L.x].map(it => it[0]));
  [...L.b, ...L.x, ...L.v.flatMap(v => (typeof WEX!=='undefined' && WEX[lang] && WEX[lang][v[0]]) || [])].forEach(it => { if(!seenS.has(it[0])){ seenS.add(it[0]); P.sent.push({it, own: own.has(it[0]), id:'s'+norm(it[0]).slice(0,40)}); } });
  const seenV = new Set(), addV = v => { const k = v[0].toLowerCase(); if(!seenV.has(k)){ seenV.add(k); P.vocab.push(v); } };
  L.v.forEach(v => { addV(v); const o = oppOf(v); if(o) addV(o); });
  const pr = PRON[lang];
  (L.cs||[]).forEach((t, ti) => {
    if(t.f.some(f => f[0].includes('…'))) return;
    const forms = [...new Set(t.f.flatMap(f => variants(f[0])))];
    t.f.forEach((f, i) => {
      const mine = variants(f[0]), others = forms.filter(x => !mine.includes(x));
      if(others.length) P.conj.push({k:'conj', t, i, mine, others, id:`c${ti}_${i}`});
    });
    P.sent.forEach(({it}, si) => {
      const toks = it[0].split(' ');
      toks.forEach((tok, k) => {
        const c = clean(tok), row = t.f.findIndex(f => variants(f[0]).some(v => v.toLowerCase() === c.toLowerCase()));
        if(row < 0 || c.includes("'")) return;
        const nb = [toks[k-1], toks[k+1]].map(x => x ? clean(x).toLowerCase() : '');
        if(!nb.some(x => pr.includes(x))) return;
        if(lang==='nl' && ['je','jij'].includes(nb[1])) return;   // inversion: -t drops, explained in the lesson itself
        const isCap = c[0] !== c[0].toLowerCase(), fx = x => isCap ? cap(x) : x;
        const okSet = new Set(t.f.filter(f => variants(f[0]).some(v => v.toLowerCase()===c.toLowerCase())).flatMap(f => variants(f[0])).map(x => x.toLowerCase()));
        const wrongs = shuffle(forms.filter(x => !okSet.has(x.toLowerCase())));
        if(!wrongs.length) return;
        const blanked = toks.map((x,j) => j===k ? x.replace(c,'___') : x).join(' ');
        P.fill.push({k:'fill', it:[blanked, [fx(c), ...wrongs.slice(0,2).map(fx)], it[1], it[2]], id:`g${si}_${k}_${ti}`});
        const w = wrongs[0], bad = toks.map((x,j) => j===k ? x.replace(c, fx(w)) : x).join(' ');
        const ws = subjFor(t, w).join(', ');
        P.tf.push({k:'tf', it:[bad, false, `«${fx(w)}» is the form for ${ws}. Correct: ${it[0]}`, `«${fx(w)}» é a forma de ${ws}. Correto: ${it[0]}`], id:`x${si}_${k}_${ti}`, tr:it});
        P.tf.push({k:'tf', it:[it[0], true, `«${c}» is the right form here.`, `«${c}» é a forma certa aqui.`], id:`y${si}_${k}_${ti}`, tr:it});
      });
    });
  });
  // vocabulary gaps: blank a lesson word inside any example sentence; distractors are drawn fresh each time
  const words = [...new Set(P.vocab.map(v => v[0]).filter(w => !/[\/…]/.test(w)))];
  P.sent.forEach(({it}, si) => {
    words.forEach(w => {
      const re = new RegExp('(^|[\\s«(])(' + w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')(?=[\\s.,!?;:»)]|$)', 'i');
      const m = it[0].match(re); if(!m) return;
      const opp = (P.vocab.find(v => v[0]===w) && oppOf(P.vocab.find(v => v[0]===w))) || Object.entries((typeof OPP!=='undefined' && OPP[lang]) || {}).find(([k,v]) => v[0]===w)?.map(x => Array.isArray(x)?x:[x]);
      const bad = new Set([w.toLowerCase(), ...(opp ? [String(opp[0]).toLowerCase()] : [])]);
      const others = words.filter(x => !bad.has(x.toLowerCase()) && !it[0].toLowerCase().includes(x.toLowerCase()));
      if(others.length < 2) return;
      P.fill.push({k:'fill', id:`w${si}_${w}`, mk: () => ({k:'fill', it:[it[0].replace(re, (all, pre) => pre + '___'), [m[2], ...shuffle(others).slice(0,2).map(x => m[2][0] !== w[0] ? cap(x) : x)], it[1], it[2]], w})});
    });
  });
  return POOLS[key] = P;
}
function choose(L, arr, n){ return shuffle(arr).slice(0, n); }
function vocabStep(L, P){
  const w = P.vocab[Math.floor(Math.random()*P.vocab.length)];
  const o = oppOf(w) || (OPP && OPP[lang] && Object.entries(OPP[lang]).find(([k,v]) => v[0]===w[0]) ? null : null);
  const kinds = ['mean','rev']; if(oppOf(w)) kinds.push('opp','opp');
  return {k: kinds[Math.floor(Math.random()*kinds.length)], it:w, pool:P.vocab};
}
/* One exercise from an earlier, mastered lesson, so old and new rules are told apart (interleaving). Its "Review the rule" opens that lesson. */
function mixStep(L){
  const i = lessons().indexOf(L), old = lessons().slice(0, i).filter(l => P(l.id)?.pass && !l.words).slice(-12);
  for(const l of shuffle(old)){
    const dr = drillsOf(l), cj = pools(l).conj, x = dr.length && (!cj.length || Math.random() < .6) ? shuffle(dr)[0] : cj.length ? {...shuffle(cj)[0], k:'conjw'} : null;
    if(x) return {...x, L:l, mix:true};
  }
  return null;
}
/* Word lessons: recognise every word first, then recall some of them, then use them in sentences. */
const singleSent = s => !/\s[—–]\s/.test(s);
function wordSteps(L){
  const P0 = pools(L), all = shuffle(L.v), short = shuffle(P0.sent.filter(x => x.own && singleSent(x.it[0]) && x.it[0].split(' ').length <= 9)), half = Math.min(6, Math.ceil(all.length/2));
  const typ = all.filter(typeable), word = (k, v) => v && {k, it:v, pool:P0.vocab}, sn = (k, x) => x && {k, it:x.it};
  const fills = choose(L, P0.fill, 3).map(x => x.mk ? x.mk() : {...x});
  const endStep = SMP ? ownStep(L) : sn('build', short[4] || short[3]);
  return [{k:'match', v:all.slice(0, half)}, {k:'match', v:all.slice(half, half*2)}, hasAudio() && word('hear', all[half*2] || all[0]), fills[0], word('wtype', typ[0]), sn('build', short[0]),
    fills[1], word('wtype', typ[2]), hasAudio() && word('hear', all[3]), sn('write', short[1]), fills[2], word('wtype', typ[4]), hasAudio() && sn('dict', short[2]), mixStep(L), sn('say', short[3]), endStep].filter(Boolean).map(s => ({L, ...s}));
}
function lessonSteps(L, scale=1){
  if(L.words) return wordSteps(L);
  const P = pools(L), hasC = P.conj.length > 0, dr = choose(L, drillsOf(L), hasC ? 2 : 4), nums = hasAudio() ? NUMFOR[L.id] || [] : [];
  const short = P.sent.filter(s => singleSent(s.it[0]) && s.it[0].split(' ').length <= 9 && s.it[1]);
  const mt = [], seenM = new Set();
  shuffle(P.vocab).forEach(v => { const m = trOr(v).toLowerCase(); if(mt.length < 5 && !seenM.has(m)){ seenM.add(m); mt.push(v); } });
  const steps = [{k:'match', v:mt}];
  steps.push(...choose(L, P.fill, hasC ? 2 : 3).map(x => x.mk ? x.mk() : ({...x})));
  if(hasC){ const c = choose(L, P.conj, 2); c[0] && steps.push({...c[0], k:'conj'}); c[1] && steps.push({...c[1], k:'conjw'}); }
  const mine = short.filter(x => x.own), ss = choose(L, short, 2), sw = choose(L, mine.filter(x => !ss.includes(x)), 2);
  ss[0] && steps.push({k:'build', it:ss[0].it});
  sw[0] && steps.push({k:'write', it:sw[0].it});
  const typ = shuffle(mt.filter(typeable)).slice(0, 2);                       // words matched at the start, now from memory
  typ[0] && steps.push({k:'wtype', it:typ[0], pool:P.vocab});
  ss[1] && hasAudio() && steps.push({k:'dict', it:ss[1].it});
  nums.length && steps.push(...[0,1,2].map(i => numStep(nums[i % nums.length], L)));
  dr[0] && steps.push(dr[0]); dr[1] && steps.push(dr[1]);
  steps.push(...choose(L, P.tf, hasC || dr.length ? 1 : 2).map(x => ({...x})));
  steps.push(vocabStep(L, P));
  steps.push(...dr.slice(2));
  typ[1] && steps.push({k:'wtype', it:typ[1], pool:P.vocab});
  const mix = mixStep(L); mix && steps.push(mix);
  const sp = sw[1] || shuffle(mine)[0]; sp && steps.push({k:'say', it:sp.it});
  const b2 = shuffle(mine.filter(x => x !== ss[0] && x.it[0].split(' ').length >= 3))[0] || shuffle(short.filter(x => x !== ss[0]))[0];
  const endStep = SMP ? ownStep(L) : b2 && {k:'build', it:b2.it};
  endStep && steps.push(endStep);
  steps.forEach(s => { if(!s.mix) s.L = L; });
  return steps;
}
function startLesson(L){
  const steps = lessonSteps(L);
  steps.push({k:'read', it:L.r, L});
  run = {mode:'lesson', L, steps, i:0, ok:0, n:0, seen:new Set(), wrong:[]};
  step();
}
/* A review asks what is due: each word or verb in the form that fits how well it is known, plus a few grammar
   exercises for lessons that are due. With nothing due it practises the weakest items. */
const typeable = v => !/[\/…(]/.test(v[0]) && norm(v[0]).length > 1;
function itemStep({L, v, t, m}){
  if(t){
    const rows = pools(L).conj.filter(c => c.t === t), missed = rows.filter(c => m.f && m.f[c.i]);
    const c = shuffle(missed.length ? missed : rows)[0];
    return c && {...c, k: m.b >= 2 ? 'conjw' : 'conj', L};
  }
  const P0 = pools(L), base = {it:v, pool:P0.vocab, L};
  if(m.b <= 1 || !typeable(v)) return {...base, k: shuffle(hasAudio() ? ['mean','rev','hear'] : ['mean','rev'])[0]};
  if(m.b >= 3 && Math.random() < .6){
    const w = ' ' + norm(v[0].replace(ART,'')) + ' ';
    const hit = shuffle(P0.sent.filter(x => x.own && x.it[0].split(' ').length <= 9 && (' '+norm(x.it[0])+' ').includes(w)))[0];
    if(hit) return {k: DICT && Math.random() < .5 ? 'say' : 'write', it:hit.it, w:v[0], L};
  }
  return {...base, k:'wtype'};
}
function grammarSteps(L){
  const P0 = pools(L), gr = P0.fill.filter(x => !x.w && !x.mk), short = P0.sent.filter(x => x.own && x.it[0].split(' ').length <= 9);
  const dr = drillsOf(L);
  const out = [...choose(L, gr.length ? gr : P0.fill, 1).map(x => x.mk ? x.mk() : {...x}), ...choose(L, dr.length ? dr : P0.tf, 1).map(x => ({...x})), ...choose(L, short, 1).map(x => ({k: Math.random() < .5 ? 'build' : 'write', it:x.it}))];
  out.forEach(x => { x.L = L; x.gl = L.id; });
  return out;
}
function startReview(){
  const ls = lessons(), done = ls.filter(l => P(l.id)?.pass), mem = items[lang];
  let gl = ls.filter(l => isDue(l.id)).sort((a,b) => P(a.id).due - P(b.id).due).slice(0,2), its = dueItems();
  if(!gl.length && !its.length){
    gl = shuffle(done).slice(0,1);
    const rate = m => (m.m+1)/(m.n+2) - m.b/20;
    its = shuffle([...itemIndex().values()].filter(x => mem[x.key]).map(x => ({...x, m:mem[x.key]}))).sort((a,b) => rate(b.m)-rate(a.m));
  }
  const steps = shuffle([...gl.flatMap(grammarSteps), ...its.slice(0, 16 - gl.length*3).map(itemStep).filter(Boolean)]);
  if(!steps.length) return home();
  if(hasAudio() && P(lang==='fr' ? 'fr-nombres2' : 'nl-getallen2')?.pass) steps.push(numStep(shuffle(P(lang==='fr' ? 'fr-heure' : 'nl-tijd')?.pass ? ['n100','eur','time'] : ['n100','eur'])[0]));
  if(stageNow() > 0) steps.push(...qaPick(2));                     // every review also trains answering a question you only hear
  run = {mode:'review', ls:gl, steps, i:0, ok:0, n:0, seen:new Set(), gr:{}, missed:[], wrong:[]};
  step();
}
function step(){
  $('seg').classList.add('hide');
  PLAN = new Map(); sayTok++;
  const s = run.steps[run.i];
  const pct = Math.round(run.i/run.steps.length*100);
  app.innerHTML = `<div class="wrap">
    <div class="ptop"><button class="back" id="quit" aria-label="Close">${CLOSE}</button><div class="bar"><i style="width:${pct}%"></i></div><button class="rulebtn" id="rb">${ui('Rules','Regras')}</button></div>
    <div id="stage"></div><div id="fb"></div></div>`;
  $('quit').onclick = home;
  s.L ? $('rb').onclick = () => ruleSheet(s.L) : $('rb').classList.add('hide');
  ({drill:doDrill, num:doNum, own:doOwn, free:doFree, qa:doQA, pair:doPair, match:doMatch, fill:doFill, build:doBuild, write:doWrite, dict:doDict, say:doSay, tf:doTF, mean:doMean, hear:doHear, wtype:doWtype, rev:doRev, opp:doOpp, conj:doConj, conjw:doConjW, read:doRead})[s.k](s, $('stage'));
  if(s.mix && !s.again) $('stage').querySelector('.kind')?.insertAdjacentHTML('beforeend', ` · <b>${esc(s.L.t)}</b>`);
  if(s.again){ const kd = $('stage').querySelector('.kind'); kd && kd.insertAdjacentHTML('beforeend', ` · <b>${ui('once more','outra vez')}</b>`); }
  window.scrollTo(0,0);
}
const stepKey = s => s.k==='conj' || s.k==='conjw' ? cKey(s.t) : s.w ? wKey(s.w) : ['mean','hear','rev','wtype'].includes(s.k) ? wKey(s.it[0]) : null;
/* A missed exercise is asked again a few steps later, until it is right (at most twice). Repeats don't change the score. */
function askAgain(s){
  if(s.k==='match' || s.k==='say' || (s.again||0) >= 2) return;
  const n = {...s, from:s, again:(s.again||0)+1}; delete n.keyOk; delete n.soft;
  const c = s.k==='tf' && s.tr ? {k:'build', it:s.tr, L:s.L, again:n.again} : n;
  const tail = run.steps.findIndex((x, i) => i > run.i && ['own','read','free'].includes(x.k)), end = tail < 0 ? run.steps.length : tail;
  run.steps.splice(Math.min(run.i+4, Math.max(end, run.i+1)), 0, c);
}
function feedback(ok, html, extraSay){
  const s = run.steps[run.i], fb = $('fb');
  if(!s.again){
    run.n++; if(ok) run.ok++; else run.wrong && s.k!=='match' && s.k!=='say' && run.wrong.push(s);
    if(s.gl){ const g = run.gr[s.gl] || (run.gr[s.gl] = {ok:0, n:0}); g.n++; if(ok) g.ok++; }
    const key = stepKey(s), right = s.keyOk ?? ok;
    remember(key, right, {row: s.i, soft: s.soft || (s.k==='say' && !ok)});
    if(!right && key && run.missed && s.k!=='say') run.missed.push(key);
  }
  if(!ok) askAgain(s);
  sfx(ok ? 'ok' : 'bad');
  fb.className = 'fb ' + (ok?'good':'bad');
  fb.innerHTML = `<div class="msg">${ok?ui('Correct!','Certo!'):ui('Not quite','Não é bem assim')}</div>${html?`<div class="why">${html}</div>`:''}
    <div class="fbb">${ok || !s.L?'':`<button id="fr">${s.L.words ? ui('See the words','Ver as palavras') : ui('Review the rule','Rever a regra')}</button>`}<button class="pri" id="cont">${ui('Continue','Continuar')}</button></div>`;
  bindSay(fb);
  $('fr') && ($('fr').onclick = () => ruleSheet(s.L));
  $('cont').onclick = next;
  $('cont').focus({preventScroll:true});
}
function next(){ run.i++; run.i < run.steps.length ? step() : result(); }

// feedback building blocks
const fl = (label, content) => `<div class="fl"><span>${label}</span>${content}</div>`;
const sent = (t, it) => `<span class="sline"><span><b>${esc(t)}</b>${it && tr(it) ? `<i> · ${esc(tr(it))}</i>` : ''}</span><button class="spk sm" data-say="${esc(t)}" aria-label="Listen">${SPK}</button></span>`;
function formInfo(L, form){
  const out = [];
  (L.cs||[]).forEach(t => t.f.forEach((f,i) => { if(f[0].toLowerCase()===String(form).toLowerCase()){ const sj = subjAt(i, f[0]); out.push(sj[0] + (tr(sj) ? ` (${tr(sj)})` : '')); } }));
  return [...new Set(out)];
}
function align(a, b){                       // word-level LCS: which words of a and b match, in order
  const A = a.map(x => norm(x)), B = b.map(x => norm(x)), n = A.length, m = B.length;
  const d = Array.from({length:n+1}, () => new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) d[i][j] = A[i] && A[i]===B[j] ? d[i+1][j+1]+1 : Math.max(d[i+1][j], d[i][j+1]);
  const ma = new Set(), mb = new Set(); let i=0, j=0;
  while(i<n && j<m){ if(A[i] && A[i]===B[j]){ ma.add(i); mb.add(j); i++; j++; } else if(d[i+1][j] >= d[i][j+1]) i++; else j++; }
  return {ma, mb};
}
function diffHTML(got, target){
  const a = got.trim().split(/\s+/), b = target.split(' '), {ma} = align(a, b);
  return a.map((w,i) => ma.has(i) ? esc(w) : `<mark>${esc(w)}</mark>`).join(' ');
}
function missedHTML(got, target, it){
  const a = got.trim().split(/\s+/), b = target.split(' '), {mb} = align(a, b);
  const html = b.map((w,i) => mb.has(i) ? esc(w) : `<ins>${esc(w)}</ins>`).join(' ');
  return `<span class="sline"><span><b>${html}</b>${it && tr(it) ? `<i> · ${esc(tr(it))}</i>` : ''}</span><button class="spk sm" data-say="${esc(target)}" aria-label="Listen">${SPK}</button></span>`;
}

function doMatch(s, el){
  const v = s.v, right = shuffle(v.map((x,i)=>i));
  let sel = null, left = v.length, miss = 0;
  el.innerHTML = `<div class="kind">${ui('Match the pairs','Faz os pares')}</div><div class="prompt">${ui('Tap a word, then its meaning','Toca numa palavra e depois no significado')}</div><div class="sub"></div>
   <div class="mt"><div>${v.map((x,i)=>`<button data-s="a" data-i="${i}">${esc(x[0])}</button>`).join('')}</div><div>${right.map(i=>`<button data-s="b" data-i="${i}">${esc(trOr(v[i]))}</button>`).join('')}</div></div>`;
  el.querySelectorAll('.mt button').forEach(b => b.onclick = () => {
    if(b.classList.contains('done')) return;
    if(!sel || sel.dataset.s === b.dataset.s){ sel && sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
    if(sel.dataset.i === b.dataset.i){
      [sel,b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); setTimeout(()=>{x.classList.remove('ok');x.classList.add('done')},350); });
      left--; sel = null;
      if(left) sfx('tap');
      if(!left) setTimeout(() => feedback(miss<=1, (miss ? `${miss} ${ui('mismatch(es). The pairs:','erro(s). Os pares:')}` : ui('All pairs matched. The pairs:','Todos os pares certos:')) + `<div class="pairs">${v.map(x=>`<span><b>${esc(x[0])}</b> = ${esc(trOr(x))}</span>`).join('')}</div>`), 400);
    } else {
      miss++; sfx('miss'); const a = sel, w = v[+(a.dataset.s==='a' ? a : b).dataset.i];
      if(!s.bad) s.bad = new Set(); if(!s.bad.has(w)){ s.bad.add(w); remember(wKey(w[0]), false); if(s.bad.size <= 2) run.steps.splice(Math.min(run.i+2+s.bad.size, run.steps.length-1), 0, {k:'rev', it:w, pool:pools(s.L).vocab, L:s.L, again:1}); }
      [a,b].forEach(x => x.classList.add('no'));
      setTimeout(()=>[a,b].forEach(x=>x.classList.remove('no','sel')),450); sel = null;
    }
  });
}
function doFill(s, el){
  const [sent0, opts, en, pt] = s.it, ans = opts[0], full = sent0.replace('___', ans), item = [full, en, pt];
  el.innerHTML = `<div class="kind">${ui('Complete the sentence','Completa a frase')}</div><div class="prompt">${esc(sent0).replace('___','<span class="blank" id="bl">___</span>')}</div><div class="sub">${esc(tr(item))}</div>
   <div class="opts">${shuffle(opts).map(o=>`<button>${esc(o)}</button>`).join('')}</div>`;
  el.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    if($('fb').innerHTML) return;
    const got = b.textContent, ok = got === ans;
    el.querySelectorAll('.opts button').forEach(x => { if(x.textContent===ans) x.classList.add('ok'); });
    if(!ok) b.classList.add('no');
    $('bl').textContent = ok ? ans + ' ✓' : got + ' ✗';
    $('bl').classList.add(ok ? 'okb' : 'nob');
    if(!ok) $('bl').insertAdjacentHTML('afterend', ` <span class="blank okb">${esc(ans)} ✓</span>`);
    let html = fl(ui('Sentence','Frase'), sent(full, item));
    if(!ok){
      html = fl(ui('You chose','Escolheste'), `<b>${esc(got)}</b>`) + fl(ui('Right answer','Resposta certa'), `<b>${esc(ans)}</b>`) + html;
      const gi = formInfo(s.L, got), ai = formInfo(s.L, ans);
      if(gi.length) html += fl(ui('Why','Porquê'), `<b>${esc(got)}</b> ${ui('is the form for','é a forma de')} ${esc(gi.join(', '))}` + (ai.length ? `; <b>${esc(ans)}</b> ${ui('is the form for','é a forma de')} ${esc(ai.join(', '))}.` : '.'));
    }
    feedback(ok, html, full);
  });
}
function doBuild(s, el){
  const [target] = s.it, words = target.split(' ').filter(w => w && !/^[—–-]+$/.test(w));
  let order = shuffle(words.map((w,i)=>i)); if(words.length>2 && order.every((x,i)=>x===i)) order.reverse();
  const picked = [];
  el.innerHTML = `<div class="kind">${ui('Build the sentence','Constrói a frase')}</div><div class="prompt">${esc(trOr(s.it))}</div><div class="sub">${ui('Tap the words in the right order','Toca nas palavras pela ordem certa')}</div>
   <div class="ans" id="ans"></div><div class="tiles" id="tiles"></div><div style="margin-top:16px"><button class="pri" id="chk" disabled>${ui('Check','Verificar')}</button></div>`;
  const draw = () => {
    $('ans').innerHTML = picked.map((i,k)=>`<button data-k="${k}">${esc(words[i])}</button>`).join('');
    $('tiles').innerHTML = order.map(i => `<button data-i="${i}" ${picked.includes(i)?'style="visibility:hidden"':''}>${esc(words[i])}</button>`).join('');
    $('chk').disabled = picked.length !== words.length;
    $('ans').querySelectorAll('button').forEach(b => b.onclick = () => { if(!$('fb').innerHTML){ picked.splice(+b.dataset.k,1); draw(); } });
    $('tiles').querySelectorAll('button').forEach(b => b.onclick = () => { if(!$('fb').innerHTML){ picked.push(+b.dataset.i); draw(); } });
  };
  draw();
  $('chk').onclick = () => {
    const got = picked.map(i=>words[i]).join(' '), ok = got === target || judge(got, [target]).g === 2;      // another right order counts: « Demain, je travaille » = « Je travaille demain »
    $('chk').classList.add('hide');
    feedback(ok, ok ? fl(ui('Sentence','Frase'), sent(target, s.it)) : fl(ui('Your order','A tua ordem'), diffHTML(got, target)) + fl(ui('Correct','Correto'), sent(target, s.it)), target);
  };
}
const normW = s => s.toLowerCase().replace(/[’`]/g,"'").replace(/[.,!?;:«»"…—–]/g,' ').replace(/(^|\s)'(?![st]\s)|'(?=\s|$)/g,'$1').replace(/\s+/g,' ').trim();
const grade = (got, target) => normW(got)===normW(target) ? 2 : norm(got)===norm(target) ? 1 : 0;
function typed(el, s, kind, prompt, sub, extra){
  const target = s.it[0];
  el.innerHTML = `<div class="kind">${kind}</div><div class="prompt">${prompt}</div><div class="sub">${sub}</div>${extra||''}
   <form id="wf"><input class="winp" id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Type here','Escreve aqui')}">
   ${s.k==='write' || s.k==='drill' ? `<div class="hintbox"><button type="button" id="hint">${ui('Show the words','Mostrar palavras')}</button><div id="hw" class="hw hide">${shuffle(target.split(' ').map(w => w.replace(/[.,!?;:]$/,'')).filter(Boolean)).map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>` : ''}
   <div style="margin-top:14px"><button class="pri" id="chk">${ui('Check','Verificar')}</button></div></form>`;
  $('hint') && ($('hint').onclick = () => { $('hw').classList.remove('hide'); $('hint').classList.add('hide'); });
  $('wf').onsubmit = e => {
    e.preventDefault(); if($('fb').innerHTML || !$('win').value.trim()) return;
    const got = $('win').value, J = s.cue && norm(got) === norm(s.cue) && !(s.d[0] === 'q' && /\?\s*$/.test(got)) ? {g:0, how:''} : judge(got, s.alts || [target], s.k==='dict' || s.exact), g = J.g, note = judgeNote(J.how); $('win').disabled = true; $('chk').classList.add('hide');
    if(s.w) s.keyOk = g > 0 || (' '+norm(got)+' ').includes(' '+norm(s.w.replace(ART,''))+' ');
    const html = g===2 ? (note ? `<div class="fl">${md(note)}</div>` : '') + fl(ui('Sentence','Frase'), sent(target, s.it))
      : (g===1 ? `<div class="fl"><span>${ui('Almost','Quase')}</span>${note}</div>` : fl(ui('You wrote','Escreveste'), diffHTML(got, target)))
        + fl(ui('Correct','Correto') + (g===0 ? ' · ' + ui('missing words in green','palavras em falta a verde') : ''), g===0 ? missedHTML(got, target, s.it) : sent(target, s.it));
    feedback(g>0, html, target);
    if(!g && s.k !== 'dict') appealButton(s);
  };
}
function doWrite(s, el){ typed(el, s, ui('Write it','Escreve'), esc(trOr(s.it)), ui('Write this sentence in ','Escreve esta frase em ')+langName()+'.'); }
function doDict(s, el){
  typed(el, s, ui('Listen and write','Ouve e escreve'), ui('Type what you hear','Escreve o que ouves'), ui('Tap play as often as you need.','Carrega no play as vezes que precisares.'),
    `<div class="row2"><button class="spk big" id="pl" aria-label="Play">${SPK}</button><button id="pls">${ui('Slower','Mais devagar')}</button></div>`);
  $('pl').onclick = () => say(s.it[0]); $('pls').onclick = () => say(s.it[0], .6);
}
/* Speech recognisers write numbers as digits ("70"); spell them out (Belgian French, Flemish) so they match the text. */
const numWords = n => numText(lang, n);      // content-numbers.js
const spellNums = s => String(s).replace(/\d+/g, d => +d < 1e6 ? numWords(+d) : d);
function doSay(s, el){
  const target = s.it[0];
  el.innerHTML = `<div class="kind">${ui('Speak','Fala')}</div><div class="prompt">${esc(trOr(s.it))}</div>
   <div class="sub">${ui('Say this sentence out loud in ','Diz esta frase em voz alta em ')+langName()}.</div>
   <textarea class="winp" id="sv" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('What you say appears here','O que disseres aparece aqui')}"></textarea>
   <div class="hintbox"><button type="button" id="hint">${ui('Show the words','Mostrar palavras')}</button><div id="hw" class="hw hide">${shuffle(target.split(' ').map(w => w.replace(/[.,!?;:]$/,'')).filter(Boolean)).map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>
   <div class="row2" style="margin-top:10px">${micHTML()}<button type="button" id="hear">${ui('Hear a model first','Ouvir um modelo primeiro')}</button></div>
   ${micNote()}
   <div style="margin-top:14px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Check my speaking','Verificar a minha fala')}</button><button id="skip">${ui("I can't speak right now",'Agora não posso falar')}</button></div>`;
  bindMic($('sv'), $('mic'), target);
  $('hint').onclick = () => { $('hw').classList.remove('hide'); $('hint').classList.add('hide'); };
  $('hear').onclick = () => say(target);
  $('skip').onclick = () => { if(!$('fb').innerHTML){ remember(stepKey(s), true, {soft:true}); next(); } };
  $('chk').onclick = () => {
    if($('fb').innerHTML || !$('sv').value.trim()) return;
    /* A target word counts when all its parts were heard: "J'apprends" needs "j" and "apprends", "dankjewel" expands to "dank je wel". */
    const parts = x => expandSyn(x).split(' ').filter(Boolean);
    const got = $('sv').value, pool = parts(got);
    const exactOk = judge(got, [target]).g >= 1;
    let hits = 0, total = 0;
    const marked = target.split(' ').map(w => {
      const ps = parts(w); if(!ps.length) return esc(w);
      total++;
      if(exactOk){ hits++; return esc(w); }
      const at = [];
      for(const p of ps){ const i = pool.findIndex((x, j) => x === p && !at.includes(j)); if(i < 0) return `<mark>${esc(w)}</mark>`; at.push(i); }
      at.sort((a, b) => b - a).forEach(i => pool.splice(i, 1)); hits++;
      return esc(w);
    }).join(' ');
    const ok = exactOk || hits/total >= .8;
    $('sv').disabled = true; $('chk').classList.add('hide'); $('skip').classList.add('hide');
    feedback(ok, fl(ui('Words recognised','Palavras reconhecidas'), `<b>${hits}/${total}</b>`) + fl(ui('Target (missed words marked)','Objetivo (palavras em falta marcadas)'), marked + (tr(s.it)?`<i> · ${esc(tr(s.it))}</i>`:'')) + fl(ui('We heard','Ouvimos'), esc(got)) + (ok ? '' : `<div class="fl">${ui('Listen to the model, then try saying it again slowly.','Ouve o modelo e volta a dizer devagar.')}</div>`), target);
    if(!ok){                                     // speaking is practice: another go replaces this attempt in the score
      const again = document.createElement('button'); again.id = 'again'; again.textContent = ui('Try again','Tentar outra vez');
      $('cont').before(again);
      again.onclick = () => {
        run.n--;
        const fb = $('fb'); fb.className = ''; fb.innerHTML = '';
        $('sv').disabled = false; $('sv').value = ''; $('chk').classList.remove('hide'); $('skip').classList.remove('hide');
        $('mic') ? $('mic').focus() : $('sv').focus();
      };
    }
  };
}

/* ---------- CONVERSATION WITH CLAUDE ---------- */
function talk(L){
  if(!SMP) return;
  $('seg').classList.add('hide');
  const target = lang==='fr' ? 'Belgian French (as spoken in Brussels and Wallonia)' : 'Flemish Dutch (as spoken in Flanders)';
  const mine = trl==='en' ? 'English' : 'European Portuguese (pt-PT; never Brazilian Portuguese, never the gerund)';
  const brief = `You are a friendly conversation partner helping a learner whose native language is Portuguese practise ${target} at CEFR level ${lvl(L)}.
Scenario: ${L.s[0]}, in Belgium. Lesson topic: ${L.t} (${L.m[0]}). Useful words: ${L.v.map(v=>v[0]).join(', ')}.
Play a realistic role in this scenario (for example a shop assistant, a colleague, a clerk or a neighbour). Use simple ${lvl(L)} language, at most two short sentences per turn, and use the lesson's grammar naturally. Ask the learner a question each turn so the conversation keeps going.
Always answer in exactly this format, with nothing else:
REPLY: <your next line, in ${target}>
FEEDBACK: <in ${mine}: if the learner's last message had a mistake, give the corrected sentence and a one-line reason; if it was correct, say so in a few words; on your first turn write ->
TRANSLATION: <your REPLY translated into ${mine}>
Begin now: greet the learner and set the scene.`;
  const msgs = [{role:'user', content:brief}];
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Conversation','Conversa')+' · '+esc(L.t))}
    <h1>${esc(pick(L.s))}</h1>
    <p class="mean">${ui(`Claude plays a role in ${langName()}. Answer by speaking or typing. After each message you get a short correction.`,`O Claude faz um papel em ${langName()}. Responde a falar ou a escrever. Depois de cada mensagem recebes uma pequena correção.`)}</p>
    <div class="chat" id="chat"></div>
    <form class="cform" id="cf"><textarea class="winp" id="ci" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Your answer in ','A tua resposta em ')+langName()}"></textarea>
    <div class="row2" style="margin-top:8px">${micHTML()}<button class="pri" id="send" style="flex:1">${ui('Send','Enviar')}</button></div>${DICT?'':kbHint()}</form></div>`;
  $('bk').onclick = () => notes(L);
  bindMic($('ci'), $('mic'));
  const chat = $('chat');
  const bubble = (cls, html) => { const d = document.createElement('div'); d.className = 'bub '+cls; d.innerHTML = html; chat.appendChild(d); d.scrollIntoView({block:'end', behavior:'smooth'}); return d; };
  const parse = t => { const g = k => (t.match(new RegExp(k+':\\s*([\\s\\S]*?)(?=\\n(?:REPLY|FEEDBACK|TRANSLATION):|$)'))||[])[1]?.trim() || ''; return {reply: g('REPLY') || t.trim(), fb: g('FEEDBACK'), tr: g('TRANSLATION')}; };
  let busy = false, lastUser = null;
  async function turn(){
    busy = true; $('send').disabled = true;
    const wait = bubble('them typing', ui('Claude is typing…','O Claude está a escrever…'));
    try{
      const res = await SMP(msgs, {modelTier:'quick', cache:false});
      wait.remove();
      msgs.push({role:'assistant', content:res.text});
      const p = parse(res.text);
      if(lastUser && p.fb && p.fb !== '-'){ const n = document.createElement('div'); n.className = 'fbnote'; n.textContent = p.fb; lastUser.after(n); }
      bubble('them', `<div class="bt"><span>${esc(p.reply)}</span>${spkBtn(p.reply)}</div>${p.tr && trl!=='off' ? `<small>${esc(p.tr)}</small>` : ''}`);
      bindSay(chat);
    }catch(e){
      wait.remove();
      const code = e && e.code;
      bubble('sys', code==='rate_limited' ? ui('Too many messages for now. Wait a minute and try again.','Demasiadas mensagens por agora. Espera um minuto e tenta outra vez.') : code==='not_granted' ? ui('Conversation practice needs your permission to ask Claude.','A conversa precisa da tua autorização para usar o Claude.') : ui('Something went wrong. Try sending again.','Algo correu mal. Tenta enviar outra vez.'));
      if(code==='not_granted'){ SMP = null; }
    }
    busy = false; $('send').disabled = false;
  }
  $('cf').onsubmit = e => {
    e.preventDefault();
    const t = $('ci').value.trim(); if(!t || busy) return;
    try{ DICT && DICT.stop().catch(()=>{}); }catch(err){}
    lastUser = bubble('me', esc(t));
    msgs.push({role:'user', content:t});
    $('ci').value = '';
    turn();
  };
  turn();
  window.scrollTo(0,0);
}
function doTF(s, el){
  const [st, a, wen, wpt] = s.it, why = trl==='pt' ? wpt : wen;
  el.innerHTML = `<div class="kind">${ui('Correct or not?','Correta ou errada?')}</div><div class="prompt">${esc(st)}</div><div class="sub">${ui('Is this sentence correct?','Esta frase está correta?')}</div>
   <div class="tfb"><button data-v="1">${ui('Correct','Correta')}</button><button data-v="0">${ui('Incorrect','Errada')}</button></div>`;
  el.querySelectorAll('.tfb button').forEach(b => b.onclick = () => {
    if($('fb').innerHTML) return;
    const ok = (b.dataset.v==='1') === a;
    el.querySelectorAll('.tfb button').forEach(x => x.classList.add((x.dataset.v==='1')===a ? 'ok' : (x===b ? 'no' : 'off')));
    let html = fl(ui('Answer','Resposta'), `<b>${a ? ui('This sentence is correct.','Esta frase está correta.') : ui('This sentence has a mistake.','Esta frase tem um erro.')}</b>`) + fl(ui('Why','Porquê'), esc(why));
    if(s.tr) html += fl(ui('Correct sentence','Frase correta'), sent(s.tr[0], s.tr));
    if(!ok) html = fl(ui('You said','Disseste'), b.dataset.v==='1' ? ui('correct','correta') : ui('incorrect','errada')) + html;
    feedback(ok, html);
  });
}
function choiceStep(el, s, kind, prompt, sub, correct, opts, label, fbWrong, fbAll, sayIt){
  el.innerHTML = `<div class="kind">${kind}</div><div class="prompt">${prompt}</div><div class="sub">${sub||''}</div>
   <div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${esc(label(o))}</button>`).join('')}</div>`;
  el.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    if($('fb').innerHTML) return;
    const ch = opts[+b.dataset.i], ok = ch === correct;
    el.querySelectorAll('.opts button').forEach(x => { if(opts[+x.dataset.i]===correct) x.classList.add('ok'); });
    if(!ok) b.classList.add('no');
    feedback(ok, (ok ? '' : fbWrong(ch)) + fbAll, sayIt);
  });
}
function doMean(s, el){
  const pool = shuffle((s.pool || s.L.v).filter(v => v !== s.it && trOr(v) !== trOr(s.it))).slice(0,3), opts = shuffle([s.it, ...pool]);
  choiceStep(el, s, ui('Vocabulary','Vocabulário')+' · '+esc(s.L.t), `${ui('What does','O que significa')} “${esc(s.it[0])}” ${ui('mean?','?')}`, '', s.it, opts, o => trOr(o),
    ch => fl(ui('You chose','Escolheste'), `${esc(trOr(ch))} = <b>${esc(ch[0])}</b>`), fl(esc(s.it[0]), esc(trOr(s.it))), s.it[0]);
}
function doHear(s, el){
  const pool = shuffle((s.pool || s.L.v).filter(v => v[0] !== s.it[0] && trOr(v) !== trOr(s.it))).slice(0,3), opts = shuffle([s.it, ...pool]);
  choiceStep(el, s, ui('Listen','Ouve'), ui('What do you hear?','O que ouves?'), `<button class="spk big" id="pl" aria-label="Play">${SPK}</button>`, s.it, opts, o => trOr(o),
    ch => fl(ui('You chose','Escolheste'), `${esc(trOr(ch))} = <b>${esc(ch[0])}</b>`), fl(ui('You heard','Ouviste'), sent(s.it[0], s.it)), s.it[0]);
  $('pl').onclick = () => say(s.it[0]);
}
/* Type a word from its translation. A missing article is accepted with a reminder, a wrong one is not (it carries the gender).
   Another taught word with the same meaning is accepted too. */
const artOf = w => (String(w).trim().replace(/[’]/g,"'").match(ART)||[''])[0].trim().toLowerCase();
const bare = w => String(w).trim().replace(/[’]/g,"'").replace(ART,'');
const meanings = v => trOr(v).toLowerCase().split(/[,;/]/).map(x => norm(x.replace(/\(.*?\)/g,''))).filter(Boolean);
const WEQ = {
  nl: [
    ['dank u wel','dank je wel','dank u','dank je','dankjewel','dankuwel','bedankt','merci'],
    ['alstublieft','alsjeblieft'],
    ['goeiedag','goedendag','hallo','dag'],
    ['sorry','excuseer','pardon'],
    ['geen probleem','maakt niet uit'],
    ['tot ziens','dag']
  ],
  fr: [
    ['merci','merci beaucoup'],
    ["s'il vous plaît","s'il te plaît"],
    ['pardon','excusez-moi','excuse-moi'],
    ['de rien','avec plaisir'],
    ["ce n'est pas grave",'pas de problème'],
    ['bonjour','salut']
  ]
};
function isEquivWord(got, v){
  const g = expandSyn(got), w = expandSyn(v[0]);
  if(g === w) return true;
  const cue = trOr(v).toLowerCase(), polite = /\((polite|formal)\)/.test(cue), friends = /\((friends|amigos|a um amigo|informal)\)/.test(cue);
  if(polite && /\b(je|jij|tu|te|alsjeblieft|excuse moi)\b/.test(g)) return false;
  if(friends && /\b(u|uw|vous|alstublieft|excusez moi)\b/.test(g)) return false;
  return (WEQ[lang] || []).some(grp => { const ns = grp.map(expandSyn); return ns.includes(w) && ns.includes(g); });
}
function gradeWord(got, v){
  const g = grade(got, v[0]); if(g) return {ok:true, g};
  if(expandSyn(got) === expandSyn(v[0])) return {ok:true, g:2};
  if(norm(bare(got)) !== norm(bare(v[0]))) return {ok:false};
  const a = artOf(got), b = artOf(v[0]);
  if(!a && b) return {ok:true, g:2, noArt:true};
  const exactGender = {un:['le'], une:['la'], des:['les'], le:['un'], la:['une'], les:['des']};
  if((exactGender[a]||[]).includes(b)) return {ok:true, g:2};
  const softSame = {un:["l'"], une:["l'"], een:['de','het']};
  return (softSame[a]||[]).includes(b) ? {ok:true, g:2, noArt:true, typedArt:a} : {ok:false, art:a};
}
function doWtype(s, el){
  const v = s.it, w = v[0];
  el.innerHTML = `<div class="kind">${ui('From memory','De memória')}</div><div class="prompt">${esc(trOr(v))}</div><div class="sub">${ui('Write it in ','Escreve em ')+langName()}${artOf(w) ? ui(', with its article',', com o artigo') : ''}.</div>
   <form id="wf"><input class="winp" id="win" placeholder="${ui('Type here','Escreve aqui')}">
   <div class="hintbox"><button type="button" id="hint">${ui('Show the first letters','Mostrar as primeiras letras')}</button><div id="hw" class="hw hide"><span>${esc((artOf(w) ? w.slice(0, w.length - bare(w).length) : '') + bare(w).slice(0, bare(w).length > 4 ? 2 : 1))}…</span></div></div>
   <div style="margin-top:14px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Check','Verificar')}</button><button type="button" id="dunno">${ui("I don't remember",'Não me lembro')}</button></div></form>`;
  $('hint').onclick = () => { $('hw').classList.remove('hide'); $('hint').classList.add('hide'); s.soft = true; };
  const done = got => {
    if($('fb').innerHTML) return;
    $('win').disabled = true; $('chk').classList.add('hide'); $('dunno').classList.add('hide');
    const r = got ? gradeWord(got, v) : {ok:false};
    let html = '';
    const syn = !r.ok && got && !r.art && (isEquivWord(got, v) || !![...itemIndex().values()].find(x => x.v && x.v[0] !== w && gradeWord(got, x.v).ok && meanings(x.v).some(m => meanings(v).includes(m))));
    if(syn){ html = `<div class="fl"><span>${ui('Also right','Também está certo')}</span>${ui('That is a valid way to say it. This card also teaches:','Essa também é uma forma certa de dizer. Este cartão também ensina:')}</div>`; }
    else if(r.ok && r.noArt){ s.soft = true; html = `<div class="fl"><span>${ui('Remember the article','Lembra-te do artigo')}</span>${r.typedArt==='een' ? md(ui(`*Een* doesn't show whether it is *de* or *het*: learn it with *${artOf(w)}*. This word comes back tomorrow.`,`*Een* não mostra se é *de* ou *het*: aprende-a com *${artOf(w)}*. Esta palavra volta amanhã.`)) : md(ui(`Learn the noun together with *${artOf(w)}*. This word comes back tomorrow.`,`Aprende o nome juntamente com *${artOf(w)}*. Esta palavra volta amanhã.`))}</div>`; }
    else if(r.ok && r.g===1) html = `<div class="fl"><span>${ui('Almost','Quase')}</span>${ui('Only accents or apostrophes differ. Look closely:','Só diferem acentos ou apóstrofos. Repara:')}</div>`;
    else if(!r.ok && got){
      html = fl(ui('You wrote','Escreveste'), `<b>${esc(got)}</b>`);
      const other = !r.art && [...itemIndex().values()].find(x => x.v && gradeWord(got, x.v).ok);
      if(r.art) html += fl(ui('Why','Porquê'), ui(`The word is right, but its article is <b>${esc(artOf(w))}</b>, not <b>${esc(r.art)}</b>.`,`A palavra está certa, mas o artigo é <b>${esc(artOf(w))}</b>, não <b>${esc(r.art)}</b>.`));
      else if(other) html += fl(ui('Why','Porquê'), `<b>${esc(other.v[0])}</b> = ${esc(trOr(other.v))}`);
      else if(lev(norm(bare(got)), norm(bare(w))) <= 2) html += fl(ui('Why','Porquê'), ui('Very close: compare the spelling letter by letter.','Muito perto: compara a ortografia letra a letra.'));
    }
    const ex = !r.ok && !syn && examplesFor(w)[0];
    feedback(r.ok || !!syn, html + fl(ui('Answer','Resposta'), sent(w, v)) + (ex ? fl(ui('In a sentence','Numa frase'), sent(ex.t, [ex.t, ex.en, ex.pt])) : ''), w);
  };
  $('wf').onsubmit = e => { e.preventDefault(); const got = $('win').value.trim(); if(got) done(got); };
  $('dunno').onclick = () => done('');
}
function doRev(s, el){
  const pool = shuffle((s.pool || s.L.v).filter(v => v !== s.it && v[0] !== s.it[0])).slice(0,3), opts = shuffle([s.it, ...pool]);
  choiceStep(el, s, ui('Vocabulary','Vocabulário')+' · '+esc(s.L.t), `${ui('How do you say','Como se diz')} “${esc(trOr(s.it))}” ${ui('in ','em ')+langName()}?`, '', s.it, opts, o => o[0],
    ch => fl(ui('You chose','Escolheste'), `<b>${esc(ch[0])}</b> = ${esc(trOr(ch))}`), fl(ui('Answer','Resposta'), sent(s.it[0], s.it)), s.it[0]);
}
function doOpp(s, el){
  const o = oppOf(s.it);
  const pool = shuffle((s.pool || s.L.v).filter(v => v[0] !== o[0] && v[0] !== s.it[0])).slice(0,3), opts = shuffle([o, ...pool]);
  choiceStep(el, s, ui('Opposites','Contrários'), `${ui('What is the opposite of','Qual é o contrário de')} “${esc(s.it[0])}”?`, esc(trOr(s.it)), o, opts, x => x[0],
    ch => fl(ui('You chose','Escolheste'), `<b>${esc(ch[0])}</b> = ${esc(trOr(ch))}`), fl(ui('Pair','Par'), `<b>${esc(s.it[0])}</b> (${esc(trOr(s.it))}) ≠ <b>${esc(o[0])}</b> (${esc(trOr(o))})`), o[0]);
}
function tableHL(t, i){
  return `<table class="tbl mini"><tbody>${t.f.map((f,j) => `<tr class="${j===i?'hl':''}"><td>${cell(subjAt(j, f[0]))}</td><td><span class="vf">${esc(f[0])}</span></td></tr>`).join('')}</tbody></table>${elisionNote(t)}`;
}
function conjHead(s){
  const t = s.t, f = t.f[s.i], sj = subjAt(s.i, f[0]);
  return {kind: ui('Conjugate','Conjuga'), prompt: `${esc(sj[0])} <span class="blank" id="bl">___</span>`,
    sub: `<b>${esc(t.v)}</b> · ${esc(trl==='pt'?t.pt:t.en)}${tr(sj)&&tr(f) ? ` — ${esc(tr(sj))} ${esc(tr(f))}` : ''}`};
}
function doConj(s, el){
  const h = conjHead(s), right = s.mine[Math.floor(Math.random()*s.mine.length)], opts = shuffle([right, ...shuffle(s.others).slice(0,2)]);
  choiceStep(el, s, h.kind, h.prompt, h.sub, right, opts, x => x,
    ch => fl(ui('Why','Porquê'), `<b>${esc(ch)}</b> ${ui('is the form for','é a forma de')} ${esc(subjFor(s.t, ch).join(', '))}.`),
    fl(ui('Answer','Resposta'), `<b>${esc(withSubj(subjAt(s.i, s.t.f[s.i][0])[0], s.t.f[s.i][0]))}</b>`) + tableHL(s.t, s.i), right);
  el.querySelectorAll('.opts button').forEach(b => b.addEventListener('click', () => { const ch = opts[+b.dataset.i]; $('bl').textContent = ch===right ? right+' ✓' : ch+' ✗'; $('bl').classList.add(ch===right?'okb':'nob'); }));
}
function doConjW(s, el){
  const h = conjHead(s), right = s.t.f[s.i][0];
  el.innerHTML = `<div class="kind">${h.kind} · ${ui('write it','escreve')}</div><div class="prompt">${h.prompt}</div><div class="sub">${h.sub}</div>
   <form id="wf"><input class="winp" id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Type the verb form','Escreve a forma do verbo')}">
   <div style="margin-top:14px"><button class="pri" id="chk">${ui('Check','Verificar')}</button></div></form>`;
  $('wf').onsubmit = e => {
    e.preventDefault(); if($('fb').innerHTML || !$('win').value.trim()) return;
    const got = $('win').value.trim(), g = Math.max(...s.mine.map(v => grade(got, v)));
    $('win').disabled = true; $('chk').classList.add('hide');
    $('bl').textContent = g ? right+' ✓' : got+' ✗'; $('bl').classList.add(g?'okb':'nob');
    const info = subjFor(s.t, got);
    feedback(g>0, (g===1 ? `<div class="fl"><span>${ui('Almost','Quase')}</span>${ui('Check the accents.','Verifica os acentos.')}</div>` : '')
      + (g===0 ? fl(ui('You wrote','Escreveste'), `<b>${esc(got)}</b>${info.length ? ' — '+ui('that is the form for ','essa é a forma de ')+esc(info.join(', ')) : ''}`) : '')
      + fl(ui('Answer','Resposta'), `<b>${esc(withSubj(subjAt(s.i, right)[0], right))}</b>`) + tableHL(s.t, s.i), right);
  };
}
/* Reading texts written as one paragraph (« » in French and Portuguese, '…' in Dutch and English) are shown with
   dialogue layout: narration stays a paragraph, each spoken line gets its own line with a dash, and a short speaker
   tag right after the quote (« … » demande Inge / 'Ik ook!' zegt Lotte / «…», pergunta a Inge / 'Yes!' Paulo answers)
   stays on that line. Only the display changes: audio still uses the original text. */
function dialogueHTML(t, lg, script = SPEECH.isScript(t)){          // a translation passes the script flag of its original
  const re = /«\s*((?:[^«»]|«[^«»]*»)+?)\s*»|(^|[\s:(])'(?![st]\s)(\S[\s\S]*?[.?!,…])'(?=[\s.,;:!?)]|$)/g;
  const out = [];
  let who = '';
  // A script ("Pedro : « … » Léa : « … »", nothing else) shows the names in a column. In a story, "Pedro vraagt:"
  // stays part of the narration and the line follows on its own, with a dash and quotation marks.
  const narr = txt => {
    txt = txt.trim(); if(!txt) return;
    // a speaker label before a line: "Pedro :" / "Mevrouw Peeters:"
    const sp = script && txt.match(/^(.*?)\s*(?:^|(?<=[.!?…»]\s*))([\p{Lu}][\p{L}'’ -]{0,30}?)\s?:$/u);
    if(sp && sp[2].split(' ').length <= 3){ who = sp[2]; txt = sp[1].trim(); if(!txt) return; }
    const prev = out[out.length-1];
    if(prev && prev.d){
      const k = txt.search(/[.!?…](\s|$)/), head = k < 0 ? txt : txt.slice(0, k+1);
      if(/^[,;]/.test(head) || /^\p{Ll}/u.test(head) || /^(\S+\s){1,2}(says|asks|answers|replies|adds)[.!?]$/.test(head)){
        prev.tag = head.replace(/^[,;]\s*/, ''); txt = txt.slice(head.length).trim();
        if(!txt) return;
      }
    }
    out.push({d:false, s:txt});
  };
  let last = 0, m;
  while((m = re.exec(t))){ const pre = m[2] || ''; narr(t.slice(last, m.index + pre.length)); out.push({d:true, s:(m[1] || m[3]).trim(), who}); who = ''; last = re.lastIndex; }
  narr(t.slice(last));
  if(!out.some(o => o.d)) return `<p>${esc(t)}</p>`;
  const dash = lg === 'pt' ? '—' : '–';
  // French puts a space before ? ! : ; and inside « »: make it non-breaking so the mark never starts a line.
  const nb = x => lg === 'fr' ? esc(x).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : esc(x);
  const [q0, q1] = lg === 'fr' ? ['«\u00a0', '\u00a0»'] : lg === 'pt' ? ['«', '»'] : ['‘', '’'];
  return out.map(o => o.d ? (o.who ? `<p class="dl sp"><b class="who">${esc(o.who)}</b><span>${nb(o.s)}</span></p>` : `<p class="dl">${dash}\u00a0${q0}${nb(o.s)}${q1}${o.tag ? ', ' + nb(o.tag) : ''}</p>`) : `<p>${nb(o.s)}</p>`).join('');
}
/* Reading-test answers: the learner answers in a short target-language sentence (subject + finite verb).
   A keyword counts when it appears in the answer (numbers as digits or words, small typos tolerated and shown),
   and obvious pronoun–verb conjugation errors are caught using the course's verb tables. */
function lev(a, b){
  const d = Array.from({length: b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){ let p = d[0]; d[0] = i;
    for(let j = 1; j <= b.length; j++){ const t = d[j]; d[j] = Math.min(d[j] + 1, d[j-1] + 1, p + (a[i-1] === b[j-1] ? 0 : 1)); p = t; } }
  return d[b.length];
}
const NEG_RE = /\b(niet|geen|niets|nooit|nee|pas|jamais|aucun|aucune|rien|non)\b/;
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function negatedIn(text, key){
  if(/^(ja|oui)$/.test(key) && /\b(nee|non|niet|geen|pas)\b/.test(text)) return true;
  return new RegExp(`(^| )(niet|geen|niets|nooit|nee|pas|jamais|aucun|aucune|non)( (?:de|d|een|un|une|le|la|les|l|het|du|des|te|erg|heel|tres|du tout)){0,3} ${escRe(key)}`).test(text);
}
function keyMatches(a, key){
  if((' ' + a + ' ').includes(' ' + key + ' ')) return true;
  if(key.length >= 4 && !/^\d+$/.test(key)){
    if((' ' + a).includes(' ' + key)) return true;
    if(lang === 'nl' && key.length >= 5 && (a + ' ').includes(key + ' ')) return true;
  }
  return false;
}
const V_CLITICS = {
  nl: new Set(['ik','jij','je','u','hij','zij','ze','het','wij','we','jullie','zich','me','mij','jou','hem','haar','ons','hen','hun','er','niet','geen']),
  fr: new Set(['je','j','tu','il','elle','on','nous','vous','ils','elles','me','m','te','t','se','s','ne','n','y','en','le','la','les','l','lui','leur','pas','plus','jamais','rien'])
};
const V_EXTRA = {
  nl: 'ben bent is zijn was waren heb hebt heeft hebben had hadden ga gaat gaan ging gingen doe doet doen deed deden wil wilt willen wilde wilden wou kan kunt kunnen kon konden moet moeten moest moesten mag mogen mocht mochten kom komt komen kwam kwamen zie ziet zien zag zagen zeg zegt zeggen zei zeiden weet weten wist wisten neem neemt nemen nam namen geef geeft geven gaf gaven eet eten at aten drink drinkt drinken dronk dronken spreek spreekt spreken sprak spraken lees leest lezen las lazen schrijf schrijft schrijven schreef schreven blijf blijft blijven bleef bleven vind vindt vinden vond vonden houd houdt houden hield hielden kijk kijkt kijken keek keken loop loopt lopen liep liepen slaap slaapt slapen sliep sliepen rijd rijdt rijden reed reden krijg krijgt krijgen kreeg kregen help helpt helpen hielp hielpen breng brengt brengen bracht brachten denk denkt denken dacht dachten koop koopt kopen kocht kochten zoek zoekt zoeken zocht zochten vraag vraagt vragen vroeg vroegen word wordt worden werd werden zal zult zullen zou zouden sta staat staan stond stonden zit zitten zat zaten lig ligt liggen lag lagen laat laten liet lieten begrijp begrijpt begrijpen begreep begrepen versta verstaat verstaan verstond verstonden vergeet vergeten vergat vergaten verlies verliest verliezen verloor verloren kies kiest kiezen koos kozen sla slaat slaan sloeg sloegen heet heten kost kosten duurt duren klopt spijt regent sneeuwt schijnt lijkt betekent antwoordt antwoorden smelt werkt wonen woont spellen spelt betaalt betalen kookt koken belt bellen stuurt sturen vertrekt vertrekken begint beginnen sluit sluiten opent openen eindigt eindigen valt vallen draagt dragen reist reizen volgt volgen gebruikt gebruiken probeert proberen leert leren studeert studeren vertelt vertellen herhaalt herhalen bezoekt bezoeken vult vullen wacht wachten hoopt hopen praat praten luistert luisteren wast wassen mist missen past passen'.split(' '),
  fr: 'suis es est sommes etes sont etais etait etions etiez etaient serai seras sera serons serez seront serais serait serions seriez seraient ai as a avons avez ont avais avait avions aviez avaient aurai auras aura auront aurais aurait aurions auriez auraient vais vas va allons allez vont allais allait irai iras ira irons irez iront irais irait irions iriez iraient fais fait faisons faites font faisais faisait ferai fera feront ferais ferait veux veut voulons voulez veulent voulais voulait voudrai voudra voudrais voudrait peux peut pouvons pouvez peuvent pouvais pouvait pourrai pourra pourrais pourrait dois doit devons devez doivent devais devait devrai devra devrais devrait faut fallait faudra faudrait pleut neige vaut prends prend prenons prenez prennent prenais prenait prendrais prendrait mets met mettons mettez mettent mettrais mettrait pars part partons partez partent sors sort sortons sortez sortent dors dort dormons dormez dorment vois voit voyons voyez voient voyais voyait verrai verra verrais verrait revois revoit revoyons revoyez revoient lis lit lisons lisez lisent ecris ecrit ecrivons ecrivez ecrivent viens vient venons venez viennent venais venait viendrai viendra viendrais viendrait sais sait savons savez savent savais savait saurai saura saurais saurait connais connait connaissons connaissez connaissent dis dit disons dites disent dirais dirait bois boit buvons buvez boivent ouvre ouvres ouvrons ouvrez ouvrent offre offres offrons offrent suit suivons suivent recois recoit recevons recoivent crois croit croyons croient plait plaisent tiens tient tenons tiennent deviens devient reviens revient cours court meurs meurt nait vit habite habites habitent travaille travailles travaillent demande demandes demandent repond reponds repondent achete achetes achetent coute coutent parle parles parlent cherche cherches cherchent mange manges mangent paie paies paient paye payes payent donne donnes donnent aide aides aident appelle appelles appellent envoie envoies envoient commence commencent finit finissent reste restent arrive arrivent entre entrent porte portent aime aimes aiment prefere preferes preferent deteste detestes detestent pense penses pensent joue jouent regarde regardent ecoute ecoutent attend attendent vend vendent entend entendent comprend comprennent apprend apprennent descend descendent perd perdent rend rendent dure durent ferme ferment trouve trouvent passe passent montre montrent visite visitent raconte racontent repete repetent explique expliquent'.split(' ')
};
const S_DET = {
  nl: new Set(['de','het','een','mijn','jouw','je','uw','zijn','haar','ons','onze','jullie','hun','dit','dat','deze','die','geen','elk','elke','veel','alle']),
  fr: new Set(['le','la','les','l','un','une','des','du','de','d','au','aux','mon','ma','mes','ton','ta','tes','son','sa','ses','notre','nos','votre','vos','leur','leurs','ce','cet','cette','ces'])
};
const S_PREP = {
  nl: new Set(['met','in','van','op','voor','bij','naar','aan','uit','door','over','zonder','tegen','onder','tussen','achter','naast','tot','om','te','per']),
  fr: new Set(['a','de','d','dans','sur','sous','avec','sans','chez','pour','par','vers','entre','contre','devant','derriere','avant','apres'])
};
const S_CLITIC_LEAD = {
  nl: new Set(['zich','niet','geen']),
  fr: new Set(['ne','n','me','m','te','t','se','s','y','en','lui','leur'])
};
const NL_IMPERS = new Set(['is','was','wordt','werd','zal','zou','kan','kon','moet','moest','mag','mocht','heeft','had','gaat','ging','doet','deed','kost','duurt','klopt','spijt','regent','sneeuwt','schijnt','lijkt','betekent','werkt','begint','eindigt','blijft','komt','kwam','heet','staat','stond','ligt','lag','zit','zat','valt','viel','hangt','hing','helpt','hielp','maakt','maakte','geeft','gaf','neemt','nam','smaakt','voelt','klinkt','hoort','ziet','bleef']);
const FR_CE_VERBS = new Set(['est','etait','sera','serait','sont','etaient','seront','va','fait','faut','coute','coutent','depend','marche','suffit','vaut','commence','finit','dure','passe','arrive','reste','semble','parait','veut','peut','doit','a','avait','aura']);
const VERB_CACHE = {}, AGREE_CACHE = {};
function verbSet(lg = lang){
  if(VERB_CACHE[lg]) return VERB_CACHE[lg];
  const S = new Set(V_EXTRA[lg]);
  const addNL = inf => {
    if(!inf.endsWith('en') || inf.length < 4) return;
    S.add(inf);
    let st = inf.slice(0, -2);
    if(/(bb|dd|ff|gg|kk|ll|mm|nn|pp|rr|ss|tt|zz)$/.test(st)) st = st.slice(0, -1);
    else if(!/(el|en|er|ig)$/.test(st) && /(^|[^aeiou])([aeou])([bcdfghjklmnpqrstvwxz])$/.test(st)) st = st.replace(/([aeou])([bcdfghjklmnpqrstvwxz])$/, '$1$1$2');
    st = st.replace(/v$/, 'f').replace(/z$/, 's');
    if(st.length >= 2){ S.add(st); S.add(st.endsWith('t') ? st : st + 't'); S.add(st + 'te'); S.add(st + 'ten'); S.add(st + 'de'); S.add(st + 'den'); }
  };
  const addFR = inf => {
    if(inf.length < 4) return;
    if(inf.endsWith('er')){
      const st = inf.slice(0, -2);
      ['e','es','ons','ez','ent','ais','ait','ions','iez','aient','erai','eras','era','erons','erez','eront','erais','erait'].forEach(e => S.add(st + e));
      if(st.endsWith('y')){ const s2 = st.slice(0, -1) + 'i'; ['e','es','ent'].forEach(e => S.add(s2 + e)); }
      if(st.endsWith('g')) S.add(st + 'eons');
      if(st.endsWith('el') || st.endsWith('et')){ const s2 = st + st.slice(-1); ['e','es','ent'].forEach(e => S.add(s2 + e)); }
    } else if(inf.endsWith('ir')){
      const st = inf.slice(0, -2);
      ['is','it','issons','issez','issent','s','t','ons','ez','ent','issais','issait','issaient','ais','ait','aient','irai','ira','iront'].forEach(e => S.add(st + e));
    } else if(inf.endsWith('re')){
      const st = inf.slice(0, -2);
      if(st.endsWith('d')) S.add(st);
      ['s','t','ons','ez','ent','ais','ait','aient','rai','ra','ront'].forEach(e => S.add(st + e));
    }
  };
  const cl = V_CLITICS[lg];
  for(const L of (LESSONS[lg] || [])){
    for(const c of (L.cs || [])){
      for(const f of (c.f || [])) for(const part of String(f[0]).split('/')){
        const ws = norm(part).split(' ').filter(w => w && !cl.has(w));
        if(ws[0]) S.add(ws[0]);
      }
      if(c.v){ const inf = norm(c.v).replace(/^(zich|se|s)\s+/, '').split(' ')[0]; if(lg === 'nl') addNL(inf); else addFR(inf); }
    }
    for(const v of (L.v || [])){
      if(!/^to\s+/i.test(v[1])) continue;
      const inf = norm(v[0]).replace(/^(zich|se|s)\s+/, '').split(' ')[0];
      if(lg === 'nl'){ addNL(inf); const sep = inf.match(/^(aan|af|bij|binnen|door|in|mee|na|neer|om|op|over|terug|toe|uit|vast|voor|weg)(.{4,})$/); if(sep && sep[2].endsWith('en')) addNL(sep[2]); }
      else addFR(inf);
    }
  }
  for(const w of [...S]) if(w.length === 1 && !(lg === 'fr' && w === 'a')) S.delete(w);
  for(const b of (lg === 'nl' ? ['een','het','dat','dit','met','van','voor','naar','door','over','aan','uit','bij','tot','op','in','de','te','en','of','er','al','nu','ook','nog','wel','niet','geen','ja','nee','om','als','dan','maar','want','dus','hier','daar','waar','wat','wie','hoe'] : ['un','une','le','la','les','de','du','des','au','aux','en','et','ou','ne','ni','ce','ca','se','me','te','je','tu','il','on','si','que','qui','quoi','oui','non','pas','plus','tres','bien','mal','peu','trop','ici','la','avec','pour','sans','dans','sur','sous','chez','par','vers'])) S.delete(b);
  return (VERB_CACHE[lg] = S);
}
function looksLikeSentence(raw, lg = lang){
  const a = norm(raw);
  if(!a) return false;
  if(lg === 'nl' && /\bmaakt niet uit\b/.test(a)) return true;
  if(lg === 'fr' && (/\bce n est pas grave\b/.test(a) || /\bc est\b/.test(a))) return true;
  const rawToks = String(raw).toLowerCase().replace(/[^a-z0-9àâäçéèêëîïôöùûüœæ]+/g, ' ').trim().split(' ').filter(Boolean);
  const words = a.split(' ');
  const lead = lg === 'nl' ? /^(ja|nee|maar|en|want|omdat|dus)$/ : /^(oui|non|mais|et|car|parce|donc)$/;
  const start = lead.test(words[0]) ? 1 : 0;
  const body = words.slice(start), rawBody = rawToks.slice(start);
  if(body.length < 2) return false;
  const V = verbSet(lg), D = S_DET[lg], P = S_PREP[lg], CL = S_CLITIC_LEAD[lg];
  for(let i = 1; i < body.length; i++){
    const w = body[i], prev = body[i - 1];
    if(!V.has(w) || P.has(prev)) continue;
    if(CL.has(prev) && i < 2) continue;
    if(D.has(prev)){
      if(lg === 'nl' && (prev === 'het' || prev === 'dat' || prev === 'dit' || prev === 'je' || prev === 'jullie') && (NL_IMPERS.has(w) || prev === 'je' || prev === 'jullie')) return true;
      if(lg === 'fr' && (prev === 'ce' || prev === 'c' || prev === 'ca') && FR_CE_VERBS.has(w)) return true;
      continue;
    }
    if(lg === 'fr' && w === 'a' && (rawBody[i] === 'à' || (V.has(prev) && prev !== 'y'))) continue;
    return true;
  }
  return false;
}
function agreeTable(lg = lang){
  if(AGREE_CACHE[lg]) return AGREE_CACHE[lg];
  const byForm = new Map();
  for(const L of (LESSONS[lg] || [])){
    for(const c of (L.cs || [])){
      if(!c.f || c.f.length !== SUBJ[lg].length) continue;
      const rowForms = c.f.map(f => String(f[0]).split('/').map(p => norm(p)).filter(Boolean));
      if(rowForms.some(rf => rf.every(x => x.includes(' ')))) continue;
      const local = new Map();
      rowForms.forEach((rf, ri) => rf.forEach(form => { if(form.includes(' ')) return; if(!local.has(form)) local.set(form, new Set()); local.get(form).add(ri); }));
      for(const [form, rows] of local){ if(!byForm.has(form)) byForm.set(form, []); byForm.get(form).push({rows, rowForms}); }
    }
  }
  return (AGREE_CACHE[lg] = byForm);
}
const PRON_ROW = {
  nl: {ik:0, hij:3, het:3, wij:4, we:4, jullie:5},
  fr: {je:0, j:0, tu:1, il:2, elle:2, on:2, nous:3, vous:4, ils:5, elles:5}
};
const CLAUSE_BRK = {
  nl: new Set(['ja','nee','maar','want','omdat','dus','dat']),
  fr: new Set(['oui','non','mais','car','donc','que','qu'])
};
const NL_CORE_V = new Set(['ben','bent','zijn','heb','hebt','hebben','ga','gaan','doe','doen','wil','wilt','willen','kan','kunt','kunnen','moeten','mogen','kom','komen','zie','zien','zeg','zeggen','weet','weten','neem','nemen','geef','geven']);
function verbAgreeErr(raw, lg = lang){
  const words = norm(raw).split(' ').filter(Boolean);
  const tbl = agreeTable(lg), PR = PRON_ROW[lg], CB = CLAUSE_BRK[lg];
  for(let i = 0; i + 1 < words.length; i++){
    const p = words[i], v = words[i + 1];
    if(!(p in PR) || (i > 0 && !CB.has(words[i - 1]))) continue;
    const entries = tbl.get(v);
    if(!entries || !entries.length) continue;
    const row = PR[p];
    if(entries.some(e => e.rows.has(row))) continue;
    if(lg === 'nl' && p === 'het' && !NL_IMPERS.has(v) && !NL_CORE_V.has(v)) continue;
    const rightForm = entries[0].rowForms[row][0];
    if(!rightForm || rightForm === v) continue;
    const subj = lg === 'fr' && row === 0 ? (elides(rightForm) ? "j'" : 'je') : p;
    return {subj, got: v, right: rightForm};
  }
  return null;
}
function answerMatch(raw, keys, ctx = {}){
  const a = expandSyn(raw); if(!a) return null;
  const forms = [];
  for(const k of keys){
    for(const v of [k, spellNums(k)]){
      const n = expandSyn(v);
      if(n && !forms.some(f => f.n === n)) forms.push({k, n});
    }
  }
  const words = a.split(' '), maxW = Math.max(1, ...forms.map(f => f.n.split(' ').length));
  const refLen = ctx.text ? expandSyn(ctx.text).length : 0;
  if(words.length > Math.max(15, maxW + 12) || (words.length >= 10 && refLen > 60 && a.length >= refLen * 0.65)) return {tooLong: true};
  const qNeg = !!(ctx.q && /\b(niet|geen|niets|nooit|ne|n'|pas|rien|jamais)\b/i.test(ctx.q));
  const keysPosYN = forms.some(x => /^(ja|oui)$/.test(x.n));
  const keysNegYN = forms.some(x => /^(nee|non)$/.test(x.n));
  if(keysPosYN && NEG_RE.test(a)) return null;
  if(keysNegYN && /\b(ja|oui)\b/.test(a)) return null;
  const keysNeg = forms.some(x => NEG_RE.test(x.n));
  const textNorm = ctx.text ? expandSyn(ctx.text) : '';
  const allowNeg = key => qNeg || keysNeg || (textNorm && negatedIn(textNorm, key));
  for(const x of forms){
    if(keyMatches(a, x.n) && (allowNeg(x.n) || !negatedIn(a, x.n))) return {fix: ''};
  }
  for(const x of forms){
    for(const grp of (WEQ[lang] || [])){
      const ns = grp.map(expandSyn);
      if(!ns.includes(x.n)) continue;
      for(const alt of ns){
        if((' ' + a + ' ').includes(' ' + alt + ' ') && (allowNeg(x.n) || !negatedIn(a, alt))) return {fix: ''};
      }
    }
  }
  for(const x of forms){
    const len = x.n.split(' ').length, tol = x.n.length >= 10 ? 2 : x.n.length >= 5 ? 1 : 0;
    if(!tol) continue;
    for(let i = 0; i + len <= words.length; i++){
      const slice = words.slice(i, i + len).join(' ');
      if(lev(slice, x.n) <= tol){
        if(!allowNeg(x.n) && negatedIn(a, slice)) continue;
        return {fix: /\d/.test(x.k) ? spellNums(x.k) : x.k};
      }
    }
  }
  return null;
}
function doRead(s, el){
  const r = s.it, ear = hasAudio() && (pathOf(s.L)?.si ?? 0) > 0;
  el.innerHTML = `<div class="kind">${ui('Final test · listening and reading','Teste final · ouvir e ler')}</div><div class="prompt">${ear ? ui(`Listen, read, then answer in a short ${langName()} sentence`,`Ouve, lê e responde numa frase curta em ${langName()}`) : ui(`Read, then answer in a short ${langName()} sentence`,`Lê e responde numa frase curta em ${langName()}`)}</div>
   <div class="sub">${ui(`Use a subject and a verb. Get ${passMark(r.q.length)} of ${r.q.length} right to master this lesson.`,`Usa sujeito e verbo. Acerta ${passMark(r.q.length)} de ${r.q.length} para dominar esta lição.`)}</div>
   <div class="text"><div class="thd"><span>${ui('Text','Texto')}</span><button class="spk" id="rs" aria-label="Listen">${SPK}</button></div>${ear ? `<div id="lf"><p>${ui('Listen first, without reading. What is it about?','Ouve primeiro, sem ler. De que se trata?')}</p><button type="button" id="showt">${ui('Show the text','Mostrar o texto')}</button></div>` : ''}<div id="rt" class="${ear?'hide':''}">${dialogueHTML(r.t, lang)}</div></div>
   ${trl!=='off' ? `<button class="trbtn hide" id="trb">${ui('Show translation','Mostrar tradução')}</button><div class="trtext text hide" id="trt">${dialogueHTML(trl==='pt'?r.pt:r.en, trl, SPEECH.isScript(r.t))}</div>` : ''}
   <form class="qs" id="qs">${r.q.map((q,i)=>`<div><label for="q${i}">${esc(q[0])}${trl!=='off'?`<small>${esc(trl==='pt'?q[2]:q[1])}</small>`:''}</label><input id="q${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Write a short sentence in ','Escreve uma frase curta em ')+langName()}"><div class="r" id="r${i}"></div></div>`).join('')}
   <button class="pri" id="chk" disabled>${ui('Check answers','Verificar respostas')}</button></form>`;
  PLAN = new Map([[r.t, SPEECH.parts(r.t)]]);                      // a dialogue is read by its people, not by one voice
  $('rs').onclick = () => say(r.t);
  $('showt') && ($('showt').onclick = () => { $('lf').remove(); $('rt').classList.remove('hide'); });
  $('trb') && ($('trb').onclick = () => { const t=$('trt'); t.classList.toggle('hide'); $('trb').textContent = t.classList.contains('hide') ? ui('Show translation','Mostrar tradução') : ui('Hide translation','Esconder tradução'); });
  const inputs = r.q.map((_, i) => $('q'+i));
  const syncChk = () => { $('chk').disabled = inputs.some(x => !x.value.trim()); };
  let nudged = false;
  inputs.forEach((inp, i) => {
    inp.addEventListener('input', () => { syncChk(); if(!run.final) $('r'+i).innerHTML = ''; });
    inp.addEventListener('keydown', e => {
      if(e.key !== 'Enter') return;
      const nxt = inputs.slice(i + 1).find(x => !x.value.trim()) || inputs.find(x => !x.value.trim());
      if(nxt && nxt !== inp){ e.preventDefault(); nxt.focus(); }
      else if(inputs.some(x => !x.value.trim())){ e.preventDefault(); }
    });
  });
  const renderFinal = (playSfx) => {
    const got = run.final.got, pass = got >= passMark(r.q.length), fb = $('fb');
    if(playSfx) sfx(pass ? 'ok' : 'bad');
    if($('trb')){ $('trb').classList.toggle('hide', !pass); if(!pass) $('trt').classList.remove('hide'); }
    fb.className = 'fb ' + (pass?'good':'bad');
    fb.innerHTML = `<div class="msg">${got}/${r.q.length} ${ui('on the reading test','no teste de leitura')}</div>${pass?'':`<div class="why">${ui('The translation is now shown under the text: compare it with each question to see where the answer was.','A tradução aparece agora por baixo do texto: compara-a com cada pergunta para ver onde estava a resposta.')}</div>`}<div class="fbb"><button class="pri" id="cont">${ui('See result','Ver resultado')}</button></div>`;
    $('cont').onclick = result;
  };
  $('qs').onsubmit = e => {
    e.preventDefault();
    if(run.final) return;
    const empty = inputs.find(x => !x.value.trim());
    if(empty){ empty.focus(); toast(ui('Answer every question first.','Responde primeiro a todas as perguntas.')); return; }
    if(!nudged){
      let firstFrag = null;
      r.q.forEach((q, i) => {
        const val = inputs[i].value, m = answerMatch(val, q[3], {q: q[0], text: r.t});
        if(!(m && m.tooLong) && !looksLikeSentence(val)){
          if(!firstFrag) firstFrag = inputs[i];
          $('r'+i).innerHTML = `<span style="color:var(--primary);font-weight:500">${ui('Write a short sentence (subject + verb), not just a word.','Escreve uma frase curta (sujeito + verbo), não só uma palavra.')}</span>`;
        } else {
          $('r'+i).innerHTML = '';
        }
      });
      if(firstFrag){
        nudged = true;
        firstFrag.focus();
        toast(ui('Answer in a short sentence (subject + verb), then check again.','Responde numa frase curta (sujeito + verbo) e volta a verificar.'));
        return;
      }
    }
    let got = 0;
    r.q.forEach((q,i) => {
      const val = $('q'+i).value, m = answerMatch(val, q[3], {q: q[0], text: r.t});
      const sentOk = looksLikeSentence(val), agree = sentOk ? verbAgreeErr(val) : null;
      const ok = !!(m && !m.tooLong && sentOk && !agree);
      if(ok) got++;
      $('q'+i).disabled = true;
      const accepted = [...new Set(q[3])].join(' / ');
      const canAppeal = norm(val).split(' ').filter(Boolean).length >= 2;
      const appealBtn = canAppeal ? `<button type="button" class="trbtn" data-ap="${i}">${ui('My answer means the same','A minha resposta diz o mesmo')}</button>` : '';
      $('r'+i).innerHTML = ok
        ? `<span style="color:var(--ok);font-weight:600">✓ ${ui('Correct','Certo')}</span>${m.fix ? ` <span class="spellfix">· ${ui('spelling','escreve-se')}: <b>${esc(m.fix)}</b></span>` : ''}`
        : m && m.tooLong
          ? `<span style="color:var(--red);font-weight:600">✗ ${ui('Keep it to one short sentence.','Escreve apenas uma frase curta.')}</span>`
          : !sentOk
            ? `<span style="color:var(--red);font-weight:600">✗ ${m ? ui('Right idea, but write a short sentence (subject + verb).','A ideia está certa, mas escreve uma frase curta (sujeito + verbo).') : `${ui('Write a short sentence with','Escreve uma frase curta com')}: ${esc(accepted)}`}</span>${appealBtn}`
            : m && agree
              ? `<span style="color:var(--red);font-weight:600">✗ ${ui(`Check the verb: with ${agree.subj}, use ${agree.right} (not ${agree.got}).`,`Verifica o verbo: com ${agree.subj}, usa ${agree.right} (não ${agree.got}).`)}</span>${appealBtn}`
              : `<span style="color:var(--red);font-weight:600">✗ ${ui('Expected a sentence with','Esperava-se uma frase com')}: ${esc(accepted)}</span>${appealBtn}`;
    });
    $('showt') && $('showt').onclick();
    run.final = {got, n:r.q.length};
    $('chk').classList.add('hide');
    $('qs').querySelectorAll('button[data-ap]').forEach(b => b.onclick = () => {
      const i = +b.dataset.ap;
      $('r'+i).innerHTML = `<span style="color:var(--ok);font-weight:600">✓ ${ui('Accepted','Aceite')}</span>`;
      run.final.got++;
      renderFinal(true);
    });
    renderFinal(true);
  };
}

/* ---------- RESULT ---------- */
function result(){
  if(run.mode!=='lesson' && run.mode!=='review') return resultMore();
  const now = Date.now();
  if(run.mode==='lesson'){
    /* Mastered = the reading test passed and at least 60 % of the exercises right the first time. */
    const L = run.L, f = run.final, readOk = f.got >= passMark(f.n), exOk = !run.n || run.ok/run.n >= .6, pass = readOk && exOk;
    const p = prog[lang][L.id] || {box:0, best:0};
    p.best = Math.max(p.best||0, f.got);
    if(pass){
      if(!p.pass){ p.pass = true; p.box = Math.max(p.box||0, 1); p.due = dueIn(GAPS[p.box]); }
      else if(p.due <= now){ p.box = Math.min(p.box+1, 5); p.due = dueIn(GAPS[p.box]); }     // repeating it early doesn't delay the review
    }
    p.fails = pass ? 0 : (p.fails||0) + 1;
    const wrong = run.wrong || [], li = lessons().indexOf(L), before = !pass && p.fails >= 2 && li > 0 ? lessons()[li-1] : null;
    prog[lang][L.id] = p; markDay();
    if(pass){ seedItems(); sfx('done'); }
    app.innerHTML = `<div class="wrap res"><div class="badge${pass?' won':''}">${pass?'✓':'↻'}</div>
     <h1>${pass?ui('Lesson mastered','Lição dominada'):ui('Almost there','Quase lá')}</h1>
     <div class="scores"><div><b>${run.ok}/${run.n}</b><span>${ui('exercises','exercícios')}</span></div><div><b>${f.got}/${f.n}</b><span>${ui('reading test','teste de leitura')}</span></div></div>
     <p>${pass ? ui(`Its words, verbs and rules now come back in your reviews, starting ${inDays(p.due)}. What you know well comes back less and less often.`,`As palavras, os verbos e as regras voltam agora nas tuas revisões, a começar ${inDays(p.due)}. O que sabes bem volta cada vez menos.`) : !exOk ? ui('You need at least 60% of the exercises right the first time, so the lesson is really yours. Look at the rules again, then try once more.','Precisas de pelo menos 60% dos exercícios certos à primeira, para a lição ficar mesmo sabida. Volta a ver as regras e tenta outra vez.') : ui(`You need ${passMark(f.n)} of ${f.n} on the reading test. Re-read the rules, then try again.`,`Precisas de ${passMark(f.n)} em ${f.n} no teste de leitura. Relê as regras e tenta outra vez.`)}</p>
     <div class="btns">${pass?'':`${wrong.length ? `<button class="pri" id="miss">${ui('Practise only what I missed','Praticar só o que falhei')} (${wrong.length})</button>` : ''}<button class="${wrong.length?'':'pri'}" id="again">${L.words ? ui('See the words again','Rever as palavras') : ui('Read the lesson again','Reler a lição')}</button>${before ? `<button id="prevl">${ui('Go back one step','Voltar um passo atrás')}: ${esc(before.t)}</button>` : ''}`}<button class="talkbtn ${SMP?'':'hide'}" id="talk"><b>${ui('Now talk about it with Claude','Agora conversa sobre isto com o Claude')}</b><span>${ui('A short role-play with corrections','Uma pequena encenação com correções')}</span></button><button class="${pass?'pri':''}" id="hm">${ui('Back to lessons','Voltar às lições')}</button></div></div>`;
    $('again') && ($('again').onclick = () => notes(L, L.words ? 0 : 1));
    $('miss') && ($('miss').onclick = () => practiseMissed(L, wrong));
    $('prevl') && ($('prevl').onclick = () => notes(before));
    $('talk').onclick = () => talk(L);
  } else {
    const good = run.ok/run.n >= .75;
    run.ls.forEach(L => { const p = prog[lang][L.id], g = run.gr[L.id]; if(!p || !g || p.due > now) return;      // each lesson by its own answers
      p.box = g.ok/g.n >= .6 ? Math.min(p.box+1, 5) : Math.max(1, p.box-1);
      p.due = dueIn(GAPS[p.box]); });
    markDay();
    const left = dueItems().length + lessons().filter(l => isDue(l.id)).length;
    const missed = [...new Set(run.missed)].map(k => itemIndex().get(k)).filter(Boolean);
    if(good) sfx('done');
    app.innerHTML = `<div class="wrap res"><div class="badge${good?' won':''}">${good?'✓':'↻'}</div>
     <h1>${good?ui('Review done','Revisão feita'):ui('Keep at it','Continua')}</h1>
     <div class="scores"><div><b>${run.ok}/${run.n}</b><span>${ui('right first time','certas à primeira')}</span></div><div><b>${left}</b><span>${ui('still to review','ainda por rever')}</span></div></div>
     ${missed.length ? `<p>${ui('These come back tomorrow:','Estas voltam amanhã:')}</p><div class="pairs">${missed.map(x => x.v ? `<span><b>${esc(x.v[0])}</b> = ${esc(trOr(x.v))}</span>` : `<span><b>${esc(x.t.v)}</b> = ${esc(trl==='pt'?x.t.pt:x.t.en)}</span>`).join('')}</div>` : `<p>${ui('Nothing missed. These come back later, less and less often.','Não falhaste nada. Voltam mais tarde, cada vez menos vezes.')}</p>`}
     <div class="btns">${left ? `<button class="pri" id="more">${ui('Another round','Mais uma ronda')}</button>` : ''}<button class="${left?'':'pri'}" id="hm">${ui('Back to lessons','Voltar às lições')}</button></div></div>`;
    $('more') && ($('more').onclick = startReview);
  }
  save();
  $('hm').onclick = home;
  window.scrollTo(0,0);
}

/* ---------- STORIES AND ROLE-PLAYS (content-stories.js, content-roles.js) ----------
   Each stage of the learning path ends with them. They never block the path and don't change the memory of words.
   Story: listen with the text hidden → questions → read line by line → two more questions.
   Role-play: the app says one part, the learner answers aloud or by typing; a second round is faster and without text.
   The sound starts with the button that says so (Play, Start, Continue), never by itself. */
const EAR = ICON('M12 1a9 9 0 0 0-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2a7 7 0 0 1 14 0v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 0 0-9-9z');
const CHATI = ICON('M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z');
const FORMI = ICON('M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z');
const TARGET = ICON('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z');
// Optional activities of a stage, in this order: sound training, stories & documents, role-plays, forms, the checkpoint.
const allExtras = () => [...(typeof SOUNDS!=='undefined' && SOUNDS[lang] || []), ...(typeof STORIES!=='undefined' && STORIES[lang] || []), ...(typeof ROLES!=='undefined' && ROLES[lang] || []), ...(typeof FORMS!=='undefined' && FORMS[lang] || []), ...(typeof PATH!=='undefined' && PATH[lang] || []).map((_, i) => checkOf(i))];
const extrasOf = si => allExtras().filter(x => x.st === si);
const extraKind = x => x.check ? ui('Test','Teste') : x.form ? ui('Form','Formulário') : x.pairs ? ui('Sounds','Sons') : isRole(x) ? ui('Role-play','Encenação') : x.doc ? ui('Document','Documento') : ui('Story','História');
const extraIcon = x => x.check ? TARGET : x.form ? FORMI : isRole(x) ? CHATI : EAR;
const isRole = x => !!x.turns;
const openExtra = x => x.check ? checkPage(x) : x.form ? formPage(x) : x.pairs ? soundPage(x) : isRole(x) ? roleIntro(x) : storyPage(x);
const stageOf = si => typeof PATH!=='undefined' && PATH[lang] ? PATH[lang][si] : null;
const stageDone = si => { const s = stageOf(si); return !!s && s[2].every(id => P(id)?.pass); };
const nextExtra = () => { const n = stageOf(0) ? PATH[lang].length : 0; for(let i=0;i<n;i++) if(stageDone(i)){ const x = extrasOf(i).find(x => !extra[lang][x.id]?.done); if(x) return x; } return null; };
const extraTag = x => `${extraKind(x)} · ${x.st+1}. ${ui(stageOf(x.st)[0], stageOf(x.st)[1])}`;
const earlyNote = x => stageDone(x.st) ? '' : `<div class="hint">${ui('This uses the words of the whole stage. It is easiest after its lessons.','Isto usa as palavras de toda a etapa. É mais fácil depois das lições dela.')}</div>`;
function setExtra(id, o){ extra[lang][id] = {...extra[lang][id], ...o}; markDay(); }

let playTok = 0;
const stopPlay = () => { playTok++; sayTok++; stopSound(); };
async function playLines(rows, rate, onLine){            // one clip after the other; resolves true when it reached the end
  const tok = ++playTok;
  for(let i=0;i<rows.length;i++){
    onLine && onLine(i);
    await say(rows[i].t[0], rate);
    if(tok !== playTok) return false;
    await new Promise(r => setTimeout(r, 350));
    if(tok !== playTok) return false;
  }
  onLine && onLine(-1);
  return true;
}
const optionsCard = (q, k) => `<div class="qcard" data-q="${k}"><div class="qq"><b>${esc(q.q[0])}</b>${tr(q.q)?`<small>${esc(tr(q.q))}</small>`:''}</div>
  <div class="opts">${shuffle(q.o.map((o, i) => [o, i])).map(([o, i]) => `<button data-o="${i}">${esc(o)}</button>`).join('')}</div><div class="qr"></div></div>`;

// The story line by line: who speaks, the line, its translation under it (hidden until the line is tapped)
const storyLines = (S, hidden) => `<div class="lines${hidden ? ' hide' : ''}" id="sl">${S.rows.map((r, i) => `<div class="ln" data-i="${i}"><button class="lnt" aria-expanded="false">${r.who ? `<span class="who">${esc(r.who)}</span>` : ''}<span class="lx">${esc(r.t[0])}</span><small class="hide">${esc(trOr(r.t))}</small></button><button class="spk sm" data-say="${esc(r.t[0])}" aria-label="Listen">${SPK}</button></div>`).join('')}</div>`;
// Text and translation stay hidden while listening, but one button opens both at any time
const storyHelp = hidden => {
  const label = hidden
    ? (trl !== 'off' ? ui('Show text and translation','Mostrar texto e tradução') : ui('Show the text','Mostrar o texto'))
    : (trl !== 'off' ? ui('Show translation','Mostrar tradução') : '');
  return label ? `<div class="shelp"><button class="trbtn" id="stt" aria-expanded="false">${label}</button></div>` : '';
};
function storyPage(S, phase = 0, got = 0){
  stopPlay();
  $('seg').classList.add('hide');
  const parts = S.parts || (S.parts = SPEECH.rows(S.rows));                // each person in the story has their own voice
  PLAN = new Map(S.rows.map((r, i) => [r.t[0], parts[i]]));
  const labels = [ui('Listen','Ouvir'), ui('Questions','Perguntas'), ui('Read','Ler')], gist = S.q.slice(0,3), detail = S.q.slice(3);
  const playLab = S.doc ? ui('Play the text','Ouvir o texto') : ui('Play the story','Ouvir a história');
  const player = `<div class="splay"><button class="spk big" id="pl" aria-label="${playLab}">${SPK}</button><div><b id="pls">${playLab}</b><label class="slow"><input type="checkbox" id="slow"> ${ui('More slowly','Mais devagar')}</label></div></div>`;
  let body;
  if(phase===0) body = `${earlyNote(S)}
    ${S.w.length ? `<h3>${S.doc ? ui('New words in this document','Palavras novas neste documento') : ui('New words in this story','Palavras novas nesta história')}</h3><div class="exs">${S.w.map(w => `<div class="ex"><div class="t"><b>${esc(w[0])}</b>${tr(w)?`<small>${md(tr(w))}</small>`:''}</div>${spkBtn(w[0].replace(/…/g,''))}</div>`).join('')}</div>` : ''}
    <h3>${ui('First, just listen','Primeiro, só ouvir')}</h3>
    <p>${S.doc ? ui("Listen once or twice. Catch the key facts: what is it about, when, and what do you have to do?",'Ouve uma ou duas vezes. Apanha os dados principais: do que trata, quando, e o que tens de fazer?') : ui("Listen two or three times. You don't need to catch every word: who is it about, where are they, what happens?",'Ouve duas ou três vezes. Não precisas de perceber todas as palavras: de quem se fala, onde estão, o que acontece?')}</p>${player}
    <p class="sub">${trl !== 'off' ? ui('Lost? Show the text and translation, then listen again without them.','Perdeste-te? Mostra o texto e a tradução e depois ouve outra vez sem eles.') : ui('Lost? Show the text, then listen again without it.','Perdeste-te? Mostra o texto e depois ouve outra vez sem ele.')}</p>${storyHelp(true)}${storyLines(S, true)}`;
  else if(phase===1) body = `<p>${ui('Answer from what you heard. You can listen again.','Responde pelo que ouviste. Podes ouvir outra vez.')}</p>${player}${storyHelp(true)}${storyLines(S, true)}<div class="qcards">${gist.map(optionsCard).join('')}</div>`;
  else body = `<p>${ui('Now read along. Tap a line to see what it means.','Agora lê o texto. Toca numa linha para ver o que significa.')}</p>${player}${storyHelp(false)}${storyLines(S, false)}
    <h3>${ui('Two more questions','Mais duas perguntas')}</h3><div class="qcards">${detail.map(optionsCard).join('')}</div>`;
  app.innerHTML = `<div class="wrap notes">${topBar(esc(extraTag(S)))}
    <h1>${esc(S.t)}</h1><div class="mean">${esc(pick(S.m))}</div>
    <div class="steps">${labels.map((l, i) => `<button data-ph="${i}" aria-current="${i===phase}" ${i>phase?'disabled':''}><span>${i+1}</span>${l}</button>`).join('')}</div>
    <div class="pg">${body}</div>
    <div class="dock"><button class="pri" id="nxt">${phase===0 ? ui('Go to the questions','Passar às perguntas') : phase===1 ? (S.doc ? ui('Read the document','Ler o documento') : ui('Read the story','Ler a história')) : ui('Finish','Terminar')}</button></div></div>`;
  const qs = phase===1 ? gist : phase===2 ? detail : [];
  let right = 0, answered = 0;
  const ready = () => { $('nxt').disabled = answered < qs.length; };
  ready();
  app.querySelectorAll('.qcard').forEach(c => { const q = qs[+c.dataset.q];
    c.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
      if(c.dataset.done) return; c.dataset.done = 1; answered++;
      const ok = +b.dataset.o === 0; if(ok) right++;
      c.querySelector('[data-o="0"]').classList.add('ok'); if(!ok) b.classList.add('no');
      sfx(ok ? 'ok' : 'bad');
      const r = S.rows[q.at];
      c.querySelector('.qr').innerHTML = fl(ok ? ui('You heard it here','Ouviste-o aqui') : ui('The answer is in this sentence','A resposta está nesta frase'), sent(r.t[0], r.t));
      bindSay(c); ready();
    }); });
  app.querySelectorAll('.lnt').forEach(b => b.onclick = () => { const h = b.querySelector('small').classList.toggle('hide'); b.setAttribute('aria-expanded', !h); });
  let helpOn = false;
  $('stt') && ($('stt').onclick = () => {
    helpOn = !helpOn;
    const hidden = phase < 2, withTr = trl !== 'off';
    if(hidden) $('sl').classList.toggle('hide', !helpOn);
    if(withTr || !helpOn) app.querySelectorAll('#sl .lnt').forEach(b => { b.querySelector('small').classList.toggle('hide', !helpOn || !withTr); b.setAttribute('aria-expanded', helpOn && withTr); });
    $('stt').setAttribute('aria-expanded', helpOn);
    $('stt').textContent = hidden
      ? (withTr ? (helpOn ? ui('Hide text and translation','Esconder texto e tradução') : ui('Show text and translation','Mostrar texto e tradução'))
                : (helpOn ? ui('Hide the text','Esconder o texto') : ui('Show the text','Mostrar o texto')))
      : (helpOn ? ui('Hide translation','Esconder tradução') : ui('Show translation','Mostrar tradução'));
  });
  let playing = false;
  $('pl').onclick = async () => {
    if(playing){ playing = false; stopPlay(); }
    else {
      playing = true; $('pl').classList.add('playing');
      const lines = app.querySelectorAll('.ln');
      await playLines(S.rows, $('slow').checked ? .7 : .9, i => { const el = $('pls'); if(!el || !el.isConnected) return;
        el.textContent = i < 0 ? ui('Play again','Ouvir outra vez') : ui('Stop','Parar') + ` · ${i+1}/${S.rows.length}`;
        lines.forEach((l, k) => l.classList.toggle('on', k===i)); });
      playing = false;
    }
    if($('pl')){ $('pl').classList.remove('playing'); $('pls').textContent = ui('Play again','Ouvir outra vez'); app.querySelectorAll('.ln.on').forEach(l => l.classList.remove('on')); }
  };
  app.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => +b.dataset.ph < phase && storyPage(S, +b.dataset.ph));
  $('bk').onclick = () => { stopPlay(); home(); };
  $('nxt').onclick = () => {
    if(phase<2) return storyPage(S, phase+1, got + right);
    stopPlay();
    const n = got + right, p = extra[lang][S.id];
    setExtra(S.id, {done:1, best:Math.max(p?.best||0, n)}); sfx('done');
    extraDone(S, `${n}/${S.q.length}`, ui('right answers','respostas certas'), ui('Listen to it once more tomorrow without the text: you will catch more each time.','Ouve-a outra vez amanhã sem o texto: de cada vez vais perceber mais.'));
  };
  bindSay(app);
  window.scrollTo(0,0);
}
function extraDone(x, big, small, note){
  const nx = extrasOf(x.st).find(y => !extra[lang][y.id]?.done);
  const h = x.form ? ui('Form completed','Formulário preenchido') : isRole(x) ? ui('Conversation done','Conversa feita') : x.doc ? ui('Document done','Documento lido') : ui('Story done','História feita');
  app.innerHTML = `<div class="wrap res"><div class="badge won">✓</div><h1>${h}</h1>
    <div class="scores one"><div><b>${big}</b><span>${small}</span></div></div><p>${note}</p>
    <div class="btns">${nx ? `<button class="pri" id="nx">${ui('Next','Seguinte')}: ${esc(nx.t)}</button>` : ''}<button id="rp">${ui('Do it again','Fazer outra vez')}</button><button class="${nx?'':'pri'}" id="hm">${ui('Back to lessons','Voltar às lições')}</button></div></div>`;
  nx && ($('nx').onclick = () => openExtra(nx));
  $('rp').onclick = () => openExtra(x);
  $('hm').onclick = home;
  window.scrollTo(0,0);
}

/* ---------- INTERACTIVE BELGIAN FORMS (content-forms.js) ---------- */
function formPage(F){
  stopPlay();
  $('seg').classList.add('hide');
  const picked = {};
  app.innerHTML = `<div class="wrap notes">${topBar(esc(extraTag(F)))}
    <h1>${esc(F.t)}</h1><div class="mean">${esc(pick(F.m))}</div>
    ${earlyNote(F)}
    <p>${esc(pick(F.intro))}</p>
    <div class="fcard"><div class="kl">${ui('Profile card','Cartão de dados')}</div>
      <dl>${F.card.map(([en, pt, val]) => `<div><dt>${esc(ui(en, pt))}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
    </div>
    <form class="fform" id="ff">${F.fields.map((f, i) => `
      <div class="frow" id="fr${i}">
        <div class="flab"><label for="fi${i}"><b>${esc(f.lab)}</b></label>${spkBtn(f.lab)}</div>
        ${f.kind === 'pick'
          ? `<div class="fpick" data-i="${i}">${f.opts.map(o => `<button type="button" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
          : `<input class="winp" id="fi${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Fill in here','Preenche aqui')}">`}
        <div class="fres" id="fe${i}"></div>
      </div>`).join('')}
      <div class="dock"><button class="pri" id="chk">${ui('Check form','Verificar formulário')}</button></div>
    </form>
    <div id="fsum"></div></div>`;
  $('bk').onclick = home;
  bindSay(app);
  app.querySelectorAll('.fpick button').forEach(b => b.onclick = () => {
    const box = b.closest('.fpick'), i = +box.dataset.i;
    if(box.dataset.done) return;
    picked[i] = b.dataset.v;
    box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  const matchField = (got, acc) => {
    const ng = norm(got), dg = digitsOf(got);
    return acc.some(a => norm(a) === ng || (dg.length >= 4 && dg === digitsOf(a)));
  };
  $('ff').onsubmit = e => {
    e.preventDefault();
    if($('fsum').innerHTML) return;
    let right = 0;
    F.fields.forEach((f, i) => {
      const got = f.kind === 'pick' ? (picked[i] || '') : $('fi'+i).value.trim();
      const ok = !!got && matchField(got, f.acc);
      if(ok) right++;
      if(f.kind === 'pick'){
        const box = app.querySelector(`.fpick[data-i="${i}"]`);
        box.dataset.done = 1;
        box.querySelectorAll('button').forEach(b => {
          if(f.acc.includes(b.dataset.v)) b.classList.add('ok');
          else if(b.dataset.v === got && !ok) b.classList.add('no');
        });
      } else {
        $('fi'+i).disabled = true;
      }
      const mean = trl === 'off' ? '' : ` · <i>${esc(ui(f.en, f.pt))}</i>`;
      const tip = f.tip ? `<div class="ftip">${md(pick(f.tip))}</div>` : '';
      $('fe'+i).innerHTML = (ok
        ? `<span class="fok">✓ ${ui('Correct','Certo')}</span>${mean}`
        : `<span class="fno">✗ ${ui('Expected','Esperado')}: <b>${esc(f.acc[0])}</b></span>${mean}`) + tip;
    });
    const all = F.fields.length, p = extra[lang][F.id];
    setExtra(F.id, {done: 1, best: Math.max(p?.best || 0, right)});
    sfx(right >= passMark(all) ? 'done' : 'bad');
    $('chk').classList.add('hide');
    $('fsum').innerHTML = `<div class="fb ${right >= passMark(all) ? 'good' : 'bad'}">
      <div class="msg">${right}/${all} ${ui('fields right','campos certos')}</div>
      <div class="why">${right === all ? ui('Every field is right — you can fill in this Belgian form without help.','Todos os campos certos — já consegues preencher este formulário belga sem ajuda.') : ui('Check the meanings and tips under each field, then try once more.','Vê os significados e as dicas por baixo de cada campo e tenta outra vez.')}</div>
      <div class="fbb"><button id="frp">${ui('Do it again','Fazer outra vez')}</button><button class="pri" id="fhm">${ui('Back to lessons','Voltar às lições')}</button></div>
    </div>`;
    $('frp').onclick = () => formPage(F);
    $('fhm').onclick = home;
    $('fsum').scrollIntoView({block:'nearest', behavior:'smooth'});
  };
  window.scrollTo(0,0);
}

/* An answer passes when it contains the needed words: "poulet frites|frieten" = poulet and (frites or frieten). */
function roleCheck(got, need){
  const words = norm(spellNums(got)).split(' ');
  const has = k => { const n = norm(k); return words.some(w => w === n || (n.length >= 6 && lev(w, n) <= 1)); };
  return need.split(' ').filter(g => !g.split('|').some(has)).map(g => g.split('|')[0]);
}
function roleIntro(R){
  stopPlay();
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(esc(extraTag(R)))}<h1>${esc(R.t)}</h1><div class="mean">${esc(pick(R.m))}</div>
    ${earlyNote(R)}<div class="keybox" style="margin-top:12px"><div class="kl">${ui('The situation','A situação')}</div><p>${esc(pick(R.scene))}</p></div>
    <h3>${ui('How it works','Como funciona')}</h3>
    <ul class="goals"><li>${ui('You hear the other person. Answer out loud, or type.','Ouves a outra pessoa. Responde em voz alta ou escreve.')}</li>
    <li>${ui('Use your own words: only the important ones are checked.','Usa as tuas palavras: só as importantes são verificadas.')}</li>
    <li>${ui('Then do it again: faster and without the text.','Depois repete: mais depressa e sem o texto.')}</li></ul>
    <div class="dock"><button class="pri" id="go">${ui('Start','Começar')}</button></div></div>`;
  $('bk').onclick = home;
  $('go').onclick = () => rolePlay(R, 1);
  window.scrollTo(0,0);
}
function rolePlay(R, round){
  const fast = round===2, rate = fast ? 1.1 : .9, unaided = new Set(R.turns.keys());
  app.innerHTML = `<div class="wrap notes">${topBar(`${esc(R.t)} · ${ui('round','ronda')} ${round}/2`)}<div class="chat" id="chat"></div><div id="turn"></div></div>`;
  $('bk').onclick = () => { stopPlay(); home(); };
  const chat = $('chat');
  const bub = (cls, html) => { const d = document.createElement('div'); d.className = 'bub '+cls; d.innerHTML = html; chat.appendChild(d); bindSay(d); return d; };
  function turn(i){
    if(i >= R.turns.length) return end();
    const T = R.turns[i], model = T.model;
    const words = `<span>${esc(T.say[0])}</span>`, trs = tr(T.say) ? `<small>${esc(tr(T.say))}</small>` : '';
    const them = bub('them', fast ? `<div class="bt"><span class="dots">${ui('Listen…','Ouve…')}</span>${spkBtn(T.say[0])}</div><button class="trbtn show">${ui('Show the text','Mostrar o texto')}</button>` : `<div class="bt">${words}${spkBtn(T.say[0])}</div>${trs}`);
    const show = them.querySelector('.show');
    if(show) show.onclick = () => { unaided.delete(i); them.querySelector('.dots').outerHTML = words; show.remove(); them.insertAdjacentHTML('beforeend', trs); };
    say(T.say[0], rate);
    $('turn').innerHTML = `<div class="kind">${ui('Your turn','É a tua vez')}</div><div class="task">${esc(pick(T.task))}</div>
      <form id="rf"><input class="winp" id="ra" autocomplete="off" placeholder="${ui('Speak or type your answer','Fala ou escreve a resposta')}">
      <div class="row2" style="margin-top:10px">${micHTML()}<button type="button" class="micbtn plain" id="sm">${ui('Show an answer','Mostrar uma resposta')}</button></div>${i===0 && round===1 ? micNote() : ''}
      <button class="pri" id="chk" style="margin-top:10px">${ui('Answer','Responder')}</button></form><div id="rr"></div>`;
    bindMic($('ra'), $('mic'), model[0]);
    const go = label => { $('rr').insertAdjacentHTML('beforeend', `<div class="fbb"><button class="pri" id="cont">${label || (i+1 < R.turns.length ? ui('Continue','Continuar') : ui('Finish the round','Terminar a ronda'))}</button></div>`); $('cont').onclick = () => turn(i+1); $('cont').focus({preventScroll:true}); bindSay($('rr')); $('rr').scrollIntoView({block:'nearest', behavior:'smooth'}); };
    const lock = () => { $('rf').classList.add('hide'); try{ DICT && DICT.stop().catch(()=>{}); }catch(e){} };
    $('sm').onclick = () => { unaided.delete(i); $('rr').className = 'rr'; $('rr').innerHTML = fl(ui('One good answer. Say it out loud, then answer.','Uma boa resposta. Diz em voz alta e depois responde.'), sent(model[0], model)); bindSay($('rr')); };
    $('rf').onsubmit = e => {
      e.preventDefault();
      const got = $('ra').value.trim(); if(!got) return;
      const miss = roleCheck(got, T.need), rr = $('rr');
      sfx(miss.length ? 'bad' : 'ok');
      if(!miss.length){
        lock(); bub('me', esc(got)); rr.className = 'rr good';
        rr.innerHTML = `<div class="msg">✓ ${ui('They understood you','A outra pessoa percebeu-te')}</div>` + (normW(got)===normW(model[0]) ? '' : fl(ui('You can also say','Também podes dizer'), sent(model[0], model)));
        return go();
      }
      unaided.delete(i);
      rr.className = 'rr bad';
      rr.innerHTML = `<div class="msg">✗ ${ui('Something is missing','Falta alguma coisa')}</div>` + fl(ui('You said','Disseste'), esc(got)) + fl(ui('Say it with','Usa'), miss.map(m => `<b>${esc(m)}</b>`).join(', ')) + fl(ui('One good answer','Uma boa resposta'), sent(model[0], model)) + `<div class="fl">${ui('Try again above, or continue.','Tenta outra vez em cima, ou continua.')}</div>`;
      go();
    };
    (i ? $('turn') : chat).scrollIntoView({block: i ? 'nearest' : 'start', behavior:'smooth'});
  }
  function end(){
    const n = unaided.size, all = R.turns.length;
    if(round===1){
      setExtra(R.id, {r1:1});
      $('turn').innerHTML = `<div class="rr"><div class="msg">${ui('Round 1 done','Ronda 1 feita')}</div><p>${ui('Once more: a little faster, and only with the sound. Try without the model answers.','Mais uma vez: um pouco mais depressa e só com o som. Tenta sem as respostas de exemplo.')}</p><button class="pri" id="r2">${ui('Start round 2','Começar a ronda 2')}</button></div>`;
      $('r2').onclick = () => rolePlay(R, 2); $('r2').scrollIntoView({block:'nearest', behavior:'smooth'});
      return;
    }
    setExtra(R.id, {done:1, best:Math.max(extra[lang][R.id]?.best||0, n)}); sfx('done');
    extraDone(R, `${n}/${all}`, ui('answers without help','respostas sem ajuda'), n < all ? ui('Do it again another day until you need no help at all.','Repete noutro dia até não precisares de ajuda nenhuma.') : ui('You can do this in real life now.','Já consegues fazer isto na vida real.'));
  }
  turn(0);
  window.scrollTo(0,0);
}

/* ---------- CHROME ---------- */
function setLang(l){
  lang = l; store.set('samen3.lang', l);
  $('l-fr').setAttribute('aria-pressed', l==='fr'); $('l-nl').setAttribute('aria-pressed', l==='nl');
  home();
}
$('l-fr').onclick = () => setLang('fr');
$('l-nl').onclick = () => setLang('nl');
$('home-btn').onclick = home;
const drawTr = () => $('tr-choice').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tr===trl));
const drawSfx = () => $('sfx-choice').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.sfx==='1')===sfxOn));
function drawVoices(){
  const box = $('voice-choice'); if(!box) return;
  const cur = currentVoice(), opts = (clipSet(lang).size ? [{id:'clip', label: CLIP_VOICE[lang] + ' (' + ui('Belgian, recorded','belga, gravada') + ')', on: cur && cur.kind==='clip'}] : []).concat(devVoices().map(v => ({id:'device:'+v.name, label:v.name.replace(/^(Microsoft|Google) /,'')+' ('+v.lang+')', on: cur && cur.kind==='device' && cur.v.name===v.name})));
  if(TTS) opts.push({id:'claude', label: ui('Claude voice','Voz do Claude'), on: cur && cur.kind==='claude'});
  $('voice-h').textContent = ui('Voice for ','Voz para ') + langName();
  box.innerHTML = opts.length ? opts.map(o => `<button data-v="${esc(o.id)}" aria-pressed="${!!o.on}">${esc(o.label)}</button>`).join('') + `<button id="vtest" class="vtest">${ui('Test','Testar')}</button>` : `<p>${ui('No voice available here.','Nenhuma voz disponível aqui.')}</p>`;
  box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { voicePref[lang] = b.dataset.v; store.set('samen3.voice', voicePref); drawVoices(); say(lang==='fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.'); });
  $('vtest') && ($('vtest').onclick = () => say(lang==='fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.'));
}
$('gear').onclick = () => { drawTr(); drawSfx(); drawVoices(); $('reset').textContent = ui('Reset progress for this language','Repor o progresso desta língua'); $('ov').classList.remove('hide'); };
$('tr-choice').onclick = e => { const b = e.target.closest('button'); if(!b) return; trl = b.dataset.tr; store.set('samen3.tr', trl); drawTr(); };
$('sfx-choice').onclick = e => { const b = e.target.closest('button'); if(!b) return; sfxOn = b.dataset.sfx==='1'; store.set('samen3.sfx', sfxOn); drawSfx(); sfx('ok'); };
$('close-ov').onclick = () => { $('ov').classList.add('hide'); if(!app.querySelector('#stage')) home(); };
$('ov').onclick = e => { if(e.target.id==='ov') $('close-ov').onclick(); };
$('reset').onclick = () => {
  if($('reset').dataset.c){ prog[lang] = {}; items[lang] = {}; extra[lang] = {}; save(); delete $('reset').dataset.c; $('reset').textContent = ui('Progress reset','Progresso reposto'); return; }
  $('reset').dataset.c = 1; $('reset').textContent = ui('Tap again to confirm','Toca outra vez para confirmar');
};
/* ---------- answer fields: target language, no autocorrect, accent bar ---------- */
const ACCENTS = {fr:['é','è','ê','à','â','ç','ù','û','ô','î','ï','ë','œ'], nl:['ë','ï','é','è','ü','ö',"'"]};
function prepInputs(root){
  root.querySelectorAll('input.winp, textarea.winp, .qs input').forEach(el => {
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
/* ══════════ PRACTICE: fair marking, drills, numbers, free production, quick answers, sounds, checkpoints ══════════ */

/* ---------- 1 FAIR MARKING ----------
   judge(got, [accepted…]) → {g: 2 right | 1 almost | 0 wrong, how, t: the accepted sentence it was compared with}
   A sentence can be right in more than one way: a time phrase may move, tu / vous and nous / on may be swapped when the
   translation does not tell them apart, je = jij, and French has three ways to ask. */
const SYN = {
  nl: {jij:'je', jou:'je', jouw:'je', wij:'we', zij:'ze', mij:'me', morgens:'ochtends', goedemorgen:'goeiemorgen', goedendag:'goeiedag', goedenavond:'goeieavond', goeienavond:'goeieavond', mijnheer:'meneer', dankuwel:'dank u wel', dankjewel:'dank je wel', danku:'dank u', dankje:'dank je', alstublief:'alstublieft', alsjeblief:'alsjeblieft'},
  fr: {portable:'gsm', cinema:'cinema'}
};
const expandSyn = s => norm(spellNums(s)).split(' ').map(w => (SYN[lang] || {})[w] || w).join(' ').replace(/\s+/g, ' ').trim();
const WDAYS = {fr:'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche', nl:'maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag'};
const TIMES = {
  fr: `demain(?: matin| soir| midi)?|hier(?: matin| soir)?|aujourd hui|maintenant|ce (?:soir|matin|week end)|cet(?:te)? (?:apres midi|ete|annee|semaine)|la semaine (?:prochaine|passee)|le (?:${WDAYS.fr}|week end|matin|soir|dimanche)|(?:${WDAYS.fr})(?: matin| soir)?|a (?:midi|minuit)|a [a-z]+ heures?(?: et quart| et demie)?|tous les jours`,
  nl: `morgen(?:ochtend|avond|middag)?|gisteren(?:avond)?|vandaag|vanavond|vanochtend|vanmiddag|nu|(?:volgende|vorige|deze) week|op (?:${WDAYS.nl})|(?:${WDAYS.nl})|in het weekend|om (?:half |kwart over |kwart voor )?[a-z]+(?: uur)?|s (?:ochtends|middags|avonds|nachts)|elke dag`
};
const NLSUBJ = '(?:ik|je|u|hij|ze|we|jullie|het|iedereen|(?:mijn|onze|ons|haar|zijn|hun|de|een|deze|die) [a-z]+|[a-z]+)';
function canon(text){
  let s = ' ' + norm(spellNums(text)).split(' ').map(w => (SYN[lang] || {})[w] || w).join(' ') + ' ';
  const T = TIMES[lang], times = [];
  if(lang === 'fr'){
    s = s.replace(/ est ce qu(?:e)? /, ' ');
    // questions: "Où habites-tu ?", "Tu habites où ?", "Où tu habites ?" → question word, subject, verb, rest
    if(/\?\s*$/.test(text)){
      const wh = s.match(/ (ou|comment|quand|combien|pourquoi|a quelle heure) /); let rest = s;
      if(wh) rest = s.replace(wh[0], ' ');
      rest = rest.replace(/^ ([a-z]+)(?: t)? (tu|vous|il|elle|on|nous|ils|elles) /, ' $2 $1 ');
      s = (wh ? ' ' + wh[1] : '') + rest;
    }
    const re = new RegExp(`(^| )(?<!(?:^| )(?:je|j|tu|il|elle|on|nous|vous|ils|elles|le|la|les|un|une) )(${T})(?= |$)`);
    for(let m; times.length < 3 && (m = s.match(re));){ times.push(m[2]); s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); }
  } else {
    const first = s.match(new RegExp(`^ (${T}) (?=[a-z])`));
    if(first){                                                                 // time first: verb second, then the subject
      const rest = s.slice(first[0].length), inv = rest.match(new RegExp(`^([a-z]+) (${NLSUBJ}) `));
      if(/^(ik|je|u|hij|ze|we|jullie) /.test(rest) || !inv) return s.trim();   // no inversion: not the same sentence
      times.push(first[1]); s = ` ${inv[2]} ${inv[1]} ` + rest.slice(inv[0].length);
    } else {
      const mid = s.match(new RegExp(`^ (${NLSUBJ} [a-z]+) (${T}) `));
      if(mid){ times.push(mid[2]); s = ` ${mid[1]} ` + s.slice(mid[0].length); }
    }
  }
  return s.replace(/\s+/g, ' ').trim() + (times.length ? ' @' + times.sort().join('+') : '');
}
/* nous parlons → on parle, vous parlez → tu parles, u bent → je bent: built from every verb table of the language */
const FORMSWAP = {};
function formMap(from, to){
  const key = lang + from + to;
  if(!FORMSWAP[key]){
    const at = p => SUBJ[lang].findIndex(x => norm(x[0]).split(' ').includes(p)), a = at(from), b = at(to), m = FORMSWAP[key] = {};
    if(a >= 0 && b >= 0) LESSONS[lang].forEach(L => (L.cs || []).forEach(t => t.f[a] && t.f[b] && variants(t.f[a][0]).forEach(v => { m[norm(v)] = norm(variants(t.f[b][0])[0]); })));
  }
  return FORMSWAP[key];
}
function swapForms(s, from, to){
  const map = formMap(from, to), after = lang === 'nl' && to === 'je' ? formMap(from, 'ik') : map;      // woont u → woon je: after the verb, je takes the ik form
  return s.replace(new RegExp(`(^| )${from} ([a-z]+)`, 'g'), (all, sp, v) => map[v] ? `${sp}${to} ${map[v]}` : all).replace(new RegExp(`(^| )([a-z]+) ${from}(?= |$)`, 'g'), (all, sp, v) => after[v] ? `${sp}${after[v]} ${to}` : all);
}
// "Hebt u je kaart?" mixes polite and informal
const mixed = s => lang === 'fr' ? /\bvous\b|\bvotre\b/i.test(s) && /\b(tu|ton|ta|tes)\b/i.test(s) : /\buw?\b/i.test(s) && /\b(je|jij|jou|jouw)\b/i.test(s);
const informal = s => lang === 'fr' ? swapForms(s, 'vous', 'tu').replace(/\bs il vous plait\b/, 's il te plait').replace(/\bvotre\b/g, 'ton').replace(/\bvos\b/g, 'tes').replace(/\bta\b/g, 'ton')
  : swapForms(s, 'u', 'je').replace(/\balstublieft\b/, 'alsjeblieft').replace(/\buw\b/g, 'je').replace(/\bdank u\b/, 'dank je');
const LEXI = {};
const lexicon = () => LEXI[lang] || (LEXI[lang] = new Set([...corpus().flatMap(c => norm(c.t).split(' ')), ...LESSONS[lang].flatMap(L => [...L.v.map(v => v[0]), ...(L.cs || []).flatMap(t => t.f.map(f => f[0]))].flatMap(w => norm(w).split(' ')))]));
const VFORMS = {};
const verbForms = () => VFORMS[lang] || (VFORMS[lang] = new Set(LESSONS[lang].flatMap(L => (L.cs || []).flatMap(t => t.f.flatMap(f => variants(f[0]).map(norm))))));
function oneTypo(got, target){
  const a = norm(got).split(' '), b = norm(target).split(' '); if(a.length !== b.length) return false;
  const d = a.map((w, i) => i).filter(i => a[i] !== b[i]);
  if(d.length !== 1) return false;
  const x = a[d[0]], y = b[d[0]], undouble = w => w.replace(/([a-z])\1/g, '$1');
  // An ending (last three letters) or a doubled letter is grammar, not a slip: boient / boivent, katen / katten.
  return y.length >= 6 && !verbForms().has(y) && x.slice(-3) === y.slice(-3) && undouble(x) !== undouble(y) && !lexicon().has(x) && lev(x, y) === 1;
}
function judge(got, targets, strict = false){
  for(const t of targets) if(normW(got) === normW(t)) return {g:2, how:'', t};
  for(const t of targets) if(norm(got) === norm(t)) return {g:1, how:'accent', t};
  if(!strict){
    const q = t => /\?\s*$/.test(t) && !/\?\s*$/.test(got) ? got + '?' : got;      // a missing question mark is not a mistake
    for(const t of targets) if(canon(q(t)) === canon(t)) return {g:2, how:'order', t};
    for(const t of targets) if(lang === 'fr' && swapForms(canon(q(t)), 'nous', 'on') === swapForms(canon(t), 'nous', 'on')) return {g:2, how:'nous', t};
    for(const t of targets) if(!/\b(monsieur|madame|meneer|mevrouw)\b/i.test(t) && !mixed(got) && informal(canon(q(t))) === informal(canon(t))) return {g:2, how:'formal', t};
  }
  for(const t of targets) if(oneTypo(got, t)) return {g:1, how:'typo', t};
  return {g:0, how:'', t:targets[0]};
}
const judgeNote = how => ({
  accent: ui('Only accents or apostrophes differ. Look closely:', 'Só diferem acentos ou apóstrofos. Repara:'),
  typo: ui('One letter is different. Look closely:', 'Há uma letra diferente. Repara:'),
  order: ui('That is right too. Another way to say it:', 'Também está certo. Outra forma de dizer:'),
  nous: ui('That is right too: *nous* and *on* both mean "we".', 'Também está certo: *nous* e *on* querem dizer "nós".'),
  formal: lang === 'fr' ? ui('Right. Mind who you talk to: *tu* for friends, *vous* to be polite.', 'Certo. Atenção a quem falas: *tu* para amigos, *vous* para ser formal.') : ui('Right. Mind who you talk to: *je* for friends, *u* to be polite.', 'Certo. Atenção a quem falas: *je* para amigos, *u* para ser formal.')
})[how] || '';
/* "My answer means the same": the app can't know every right answer, so the learner may take a typed sentence out of the score. */
function appealButton(s){
  const c = $('cont'); if(!c) return;
  const b = document.createElement('button'); b.id = 'appeal'; b.textContent = ui('My answer means the same', 'A minha resposta diz o mesmo');
  c.before(b);
  b.onclick = () => { if(!s.again){ run.n--; run.wrong && run.wrong.pop(); } const k = run.steps.findIndex((x, i) => i > run.i && x.from === s); if(k > 0) run.steps.splice(k, 1); next(); };
}

/* ---------- 2 DRILLS: change a sentence (content-drills.js) ---------- */
const DTASK = {
  neg: ['Make it negative', 'Põe na negativa'], q: ['Turn it into a question', 'Transforma numa pergunta'],
  past: ['Say it in the past', 'Diz no passado'], fut: ['Say it about the future', 'Diz no futuro'],
  pl: ['Say it about more than one', 'Diz no plural'], formal: ['Say it politely', 'Diz de forma formal'], inf: ['Say it to a friend', 'Diz a um amigo'],
  gap: ['Complete the sentence', 'Completa a frase'], pron: ['Replace the words in brackets with a short word', 'Substitui as palavras entre parênteses por uma palavra curta'],
  order: ['Tell the person to do it', 'Diz à pessoa para o fazer'], ans: ['Answer with a full sentence', 'Responde com uma frase completa'],
  cmp: ['Compare', 'Compara'], small: ['Make it small', 'Põe no diminutivo'], say: ['Say it', 'Diz']
};
const drillTask = t => { const [k, w] = t.split(':'); return k === 'start' ? ui(`Start with “${w}”`, `Começa por “${w}”`) : k === 'join' ? ui(`Join the two with “${w}”`, `Junta as duas com “${w}”`) : pick(DTASK[k]); };
const drillsOf = L => (typeof DRILLS !== 'undefined' && DRILLS[lang] && DRILLS[lang][L.id] || []).map(d => ({k:'drill', d, L, id:'d' + norm(d[1]).slice(0, 40)}));
function doDrill(s, el){
  const [task, cue, ans, en, pt] = s.d, gap = task === 'gap', alts = ans.split('|');
  const full = gap ? cue.replace(/___(?:\s*\([^)]*\))?/, alts[0]) : alts[0];
  s.it = [full, en, pt];
  s.cue = gap ? '' : cue; s.exact = /^(formal|inf|start|order)/.test(task);      // copying the sentence is not an answer; here the form or the order is the point
  s.alts = gap ? alts.flatMap(a => [cue.replace(/___(?:\s*\([^)]*\))?/, a), a]) : alts;
  typed(el, s, ui('Change it', 'Transforma'), esc(drillTask(task)), esc(tr(s.it)), `<div class="cue"><b>${esc(cue)}</b>${gap ? '' : spkBtn(cue.replace(/[()]/g, ''))}</div>`);
  bindSay(el);
}

/* ---------- 3 NUMBERS BY EAR: prices, times and numbers (content-numbers.js) ---------- */
const NUMFOR = {'fr-nombres':['n20'], 'nl-getallen':['n20'], 'fr-nombres2':['n100','eur'], 'nl-getallen2':['n100','eur'], 'fr-heure':['time'], 'nl-tijd':['time']};
const numStep = (kind, L) => { const list = NUMS[lang][kind]; return {k:'num', num:list[Math.floor(Math.random() * list.length)], kind, L}; };
const digitsOf = x => String(x).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
function doNum(s, el){
  const [text, want] = s.num, time = s.kind === 'time', eur = s.kind === 'eur';
  el.innerHTML = `<div class="kind">${ui('Numbers by ear', 'Números de ouvido')}</div><div class="prompt">${time ? ui('What time do you hear?', 'Que horas ouves?') : eur ? ui('What price do you hear?', 'Que preço ouves?') : ui('What number do you hear?', 'Que número ouves?')}</div>
    <div class="sub">${ui('Type it in digits', 'Escreve em algarismos')}${time ? ': 8:30' : eur ? ': 12,50' : ''}.</div>
    <div class="row2"><button class="spk big" id="pl" aria-label="Play">${SPK}</button><button id="pls">${ui('Slower', 'Mais devagar')}</button></div>
    <form id="wf"><input class="winp" id="win" inputmode="decimal" placeholder="${ui('Digits', 'Algarismos')}"><div style="margin-top:14px"><button class="pri" id="chk">${ui('Check', 'Verificar')}</button></div></form>`;
  $('pl').onclick = () => say(text); $('pls').onclick = () => say(text, .6);
  $('wf').onsubmit = e => {
    e.preventDefault(); const got = $('win').value.trim(); if($('fb').innerHTML || !got) return;
    $('win').disabled = true; $('chk').classList.add('hide');
    const g = digitsOf(got), w = digitsOf(want), ok = g === w || (eur && /00$/.test(w) && g === w.slice(0, -2)) || (time && /00$/.test(w) && g === w.slice(0, -2));
    feedback(ok, (ok ? '' : fl(ui('You wrote', 'Escreveste'), esc(got))) + fl(ui('You heard', 'Ouviste'), sent(text, [text, want, want])), text);
  };
}

/* ---------- 4 YOUR OWN SENTENCE · FREE WRITING ----------
   Free production is not marked: the learner compares it with a model (inside Claude it can also be corrected). */
function claudeFix(box, text, task){
  if(!SMP || !box) return;
  const b = document.createElement('button'); b.className = 'morebtn'; b.textContent = ui('Ask Claude to correct it', 'Pedir ao Claude para corrigir');
  box.appendChild(b);
  b.onclick = async () => {
    b.disabled = true; b.textContent = ui('Reading…', 'A ler…');
    try{
      const v = await SMP.json(`A beginner (CEFR A1-A2) wrote this in ${lang === 'fr' ? 'Belgian French' : 'Flemish Dutch'}: ${JSON.stringify(text)}. Task: ${task}. Return only JSON {"fixed": the corrected text with as few changes as possible, "note": one short, kind explanation of the most important mistake, or praise when there is none, in ${trl === 'pt' ? 'European Portuguese (pt-PT)' : 'English'}}.`, {modelTier:'quick'});
      b.outerHTML = fl(ui('Corrected', 'Corrigido'), `<b>${esc(v.fixed || '')}</b>`) + fl(ui('Note', 'Nota'), esc(v.note || ''));
    }catch(e){ b.disabled = false; b.textContent = ui('Could not correct it. Try again', 'Não foi possível corrigir. Tentar outra vez'); }
  };
}
function plainDone(html){
  const fb = $('fb'); fb.className = 'fb plain';
  fb.innerHTML = `<div class="msg">${ui('Compare', 'Compara')}</div><div class="why">${html}</div><div class="fbb"><button class="pri" id="cont">${ui('Continue', 'Continuar')}</button></div>`;
  bindSay(fb); $('cont').onclick = next; $('cont').focus({preventScroll:true});
}
/* "Your turn": the sentence must use one of the words offered, in any form: le pain → des pains, travailler → je travaille,
   aller → je vais (from the verb tables), slapen → ik slaap, opstaan → ik sta op. A slipped letter still counts. */
const VTAB = {};
// infinitive → {all: every word of its forms, fixed: words in every row (nodig in "heb … nodig"), which are not the verb}
const verbTokens = () => VTAB[lang] || (VTAB[lang] = LESSONS[lang].reduce((m, L) => { (L.cs || []).forEach(t => {
  const k = norm(t.v.replace(/\(.*?\)/g, '')), e = m[k] || (m[k] = {all: new Set(), fixed: null});
  t.f.forEach(f => { const row = new Set(variants(f[0]).flatMap(x => norm(x).split(' ')).filter(w => (w.length > 1 || w === 'a') && !REFL.test(w)));
    row.forEach(w => e.all.add(w)); e.fixed = e.fixed ? new Set([...e.fixed].filter(w => row.has(w))) : row; });
}); return m; }, {}));
const REFL = /^(me|te|se|nous|vous|zich|mij|je|ons|jullie|m|t|s)$/;
const NL_PART = /^(op|aan|af|mee|uit|in|terug|weg|binnen|buiten|door|na|over|toe|voor|thuis)(?=[a-z]{4})/;
function tokenMatcher(k, table){                       // one word: its own forms, the verb table, the stem, or one slipped letter
  const forms = new Set([k, ...table]), stems = [];
  const stemOf = w => {
    if(lang === 'fr'){
      if(w.length < 5) return w;
      if(!/(er|ir|re)$/.test(w)) return w.slice(0, -1);
      const st = w.slice(0, -2);
      return [st, st.replace(/([ou])y$/, '$1i'), st.replace(/en$/, 'ien')];                                // envoyer → envoie, venir → viens
    }
    if(/[aeiou]n$/.test(w) && !/[^aeiou]en$/.test(w)) return w.slice(0, -1).replace(/aa$/, 'a');            // staan → sta, doen → doe
    if(w.length >= 5 && /en$/.test(w)){
      const st = w.slice(0, -2), out = [st, st.replace(/(.)\1$/, '$1'), st.replace(/v$/, 'f').replace(/z$/, 's')];   // zitten → zit, blijven → blijf
      if(/[^aeiou][aeiou][^aeiou]$/.test(st)) out.push(st.replace(/([aeiou])([^aeiou])$/, '$1$1$2').replace(/v$/, 'f').replace(/z$/, 's'));   // slapen → slaap, geven → geef
      return out;
    }
    return [w.length >= 5 ? w.slice(0, -1) : w, w.replace(/([aeiou])\1([^aeiou])$/, '$1$2')];               // de minuut → minuten, de taal → talen
  };
  [k, ...(lang === 'nl' && NL_PART.test(k) ? [k.replace(NL_PART, '')] : [])].forEach(w => stems.push(...[stemOf(w)].flat()));
  return tok => forms.has(tok) || stems.some(st => st.length >= 3 && tok.startsWith(st)) || (k.length >= 5 && lev(tok, k) <= 1 && !lexicon().has(tok));   // pome, not homme
}
// A word or phrase is used when each of its main words is there in some form (avoir faim → j'ai faim, nodig hebben → ik heb … nodig)
function wordMatcher(word){
  const full = norm(word.replace(/…/g, ' ').replace(/\(.*?\)/g, '').replace(ART, '')).replace(/^(je|tu|il|elle|on|nous|vous|ils|elles|ik|jij|hij|zij|ze|we|wij|jullie|u) (?=\S)/, '');
  const base = full.replace(/^(se|s|zich) /, '');
  const tks = base.split(' ').filter(x => x.length >= 3);
  if(!tks.length){ const all = base.split(' '); return {uses: toks => (' ' + toks.join(' ') + ' ').includes(' ' + base + ' '), mark: tok => all.includes(tok)}; }   // il y a, en
  const own = k => verbTokens()[k] ? [...verbTokens()[k].all] : null, T = verbTokens()[full] || verbTokens()[base];
  // houden van: the table is under the whole phrase; only the verb (houden, not van) takes its forms
  const ms = tks.map(k => tokenMatcher(k, own(k) || (T && (tks.length === 1 || (T.all.has(k) && !T.fixed.has(k))) ? [...T.all].filter(f => f === k || !T.fixed.has(f)) : [])));
  return {uses: toks => ms.every(m => toks.some(m)), mark: tok => ms.some(m => m(tok))};
}
const usesWord = (got, v) => wordMatcher(v[0]).uses(norm(got).split(' '));
const ownStep = L => { const v = shuffle(pools(L).vocab.filter(v => !/[…/]/.test(v[0]))).slice(0, 4); return v.length ? {k:'own', words:v, L} : null; };
function doOwn(s, el){
  const mine = shuffle(pools(s.L).sent.filter(x => x.own && x.it[1])).slice(0, 2);
  el.innerHTML = `<div class="kind">${ui('Your turn', 'É a tua vez')}</div><div class="prompt">${ui('Say something true about your life', 'Diz uma coisa verdadeira sobre a tua vida')}</div>
    <div class="sub">${ui('One short sentence with one of these words. It is not marked.', 'Uma frase curta com uma destas palavras. Não conta para a nota.')}</div>
    <div class="hw">${s.words.map(v => `<span>${esc(v[0])}${tr(v) ? ` <small>${esc(tr(v))}</small>` : ''}</span>`).join('')}</div>
    <textarea class="winp" id="sv" rows="2" placeholder="${ui('Speak or type', 'Fala ou escreve')}"></textarea>
    <div class="row2" style="margin-top:10px">${micHTML()}</div>${micNote()}
    <div style="margin-top:14px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Done', 'Já está')}</button><button id="skip">${ui('Skip', 'Saltar')}</button></div>`;
  bindMic($('sv'), $('mic'));
  $('skip').onclick = next;
  $('chk').onclick = () => {
    const got = $('sv').value.trim(); if(!got || $('fb').innerHTML) return;
    // Not marked, but it must be a sentence with one of the words: otherwise say what is missing and let them try again
    const used = s.words.find(v => usesWord(got, v)), m = used && wordMatcher(used[0]).mark;
    const rest = used ? norm(got).split(' ').filter(w => !m(w) && !/^(le|la|les|l|un|une|des|du|de|het|een)$/.test(w)) : [];
    const eg = lang === 'fr' ? '*travailler* → *je travaille*' : '*werken* → *ik werk*';
    const why = !used ? ui(`Your sentence needs one of the words above. Its ending may change: ${eg}.`, `A tua frase precisa de uma das palavras acima. O fim da palavra pode mudar: ${eg}.`)
      : !rest.length ? ui(`Good word. Now make a short sentence with *${used[0]}*, not only the word.`, `Boa palavra. Agora faz uma frase curta com *${used[0]}*, não só a palavra.`) : '';
    if(why){
      let h = $('ownh'); if(!h){ h = document.createElement('div'); h.id = 'ownh'; h.className = 'hint'; h.setAttribute('role', 'status'); $('sv').after(h); }
      h.innerHTML = md(why); $('sv').focus(); return;
    }
    $('ownh') && $('ownh').remove();
    $('sv').disabled = true; $('chk').classList.add('hide'); $('skip').classList.add('hide');
    const marked = got.split(/(\s+)/).map(w => norm(w).split(' ').some(x => x && m(x)) ? `<b>${esc(w)}</b>` : esc(w)).join('');
    plainDone(fl(ui('Your sentence', 'A tua frase'), marked) + fl(ui('Sentences from this lesson', 'Frases desta lição'), mine.map(x => sent(x.it[0], x.it)).join('')) + `<div class="fl">${ui('Check the verb form, the article and the word order. Then say your sentence out loud once more.', 'Verifica a forma do verbo, o artigo e a ordem das palavras. Depois diz a tua frase em voz alta mais uma vez.')}</div><div id="cf"></div>`);
    claudeFix($('cf'), got, `one true sentence about their own life, using "${used[0]}"`);
  };
}
function doFree(s, el){
  const w = s.w0;
  el.innerHTML = `<div class="kind">${ui('Write a message', 'Escreve uma mensagem')}</div><div class="prompt">${esc(pick(w.task))}</div>
    <ul class="goals">${w.points.map(p => `<li>${esc(pick(p))}</li>`).join('')}</ul>
    <textarea class="winp" id="sv" rows="5" placeholder="${ui('Type here', 'Escreve aqui')}"></textarea>
    <div style="margin-top:14px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Compare with a model', 'Comparar com um modelo')}</button><button id="skip">${ui('Skip', 'Saltar')}</button></div>`;
  $('skip').onclick = next;
  $('chk').onclick = () => {
    const got = $('sv').value.trim(); if(!got || $('fb').innerHTML) return;
    $('sv').disabled = true; $('chk').classList.add('hide'); $('skip').classList.add('hide');
    plainDone(fl(ui('One good message', 'Uma boa mensagem'), sent(w.model[0], w.model)) + `<div class="fl"><span>${ui('Does yours say all this?', 'A tua diz tudo isto?')}</span>${w.points.map(p => `<label class="slow"><input type="checkbox"> ${esc(pick(p))}</label>`).join('<br>')}</div><div id="cf"></div>`);
    claudeFix($('cf'), got, w.task[0]);
  };
}

/* ---------- 5 QUICK ANSWERS: hear a question, answer it at once (content-questions.js) ---------- */
const qaAll = () => typeof QUESTIONS !== 'undefined' && QUESTIONS[lang] || [];
const stageNow = () => { const n = courseLessons().find(l => !P(l.id)?.pass); return n ? pathOf(n)?.si ?? 0 : (PATH[lang] || []).length; };
const qaPool = () => { const now = stageNow(), done = qaAll().filter(q => q.st < now); return done.length ? done : qaAll().filter(q => q.st === 0); };
const qaMem = () => (extra[lang].qa = extra[lang].qa || {});
function qaPick(n, list = qaPool()){           // due first, then new ones, then the ones due soonest
  const m = qaMem(), now = Date.now(), rank = q => { const x = m[q.q[0]]; return !x ? 1 : x.d <= now ? 0 : 2; };
  return shuffle(list).sort((a, b) => rank(a) - rank(b) || (m[a.q[0]]?.d || 0) - (m[b.q[0]]?.d || 0)).slice(0, n).map(q => ({k:'qa', qa:q}));
}
function doQA(s, el){
  const {q, a, need} = s.qa; let helped = false;
  el.innerHTML = `<div class="kind">${ui('Quick answer', 'Resposta rápida')}</div><div class="prompt">${ui('Listen and answer', 'Ouve e responde')}</div>
    <div class="sub">${ui('A short answer is fine. Use your own details.', 'Uma resposta curta chega. Usa os teus dados.')}</div>
    <div class="row2"><button class="spk big" id="pl" aria-label="Play">${SPK}</button><button id="pls">${ui('Slower', 'Mais devagar')}</button><button id="qt">${ui('Show the text', 'Mostrar o texto')}</button></div>
    <div class="cue hide" id="qx"><b>${esc(q[0])}</b>${tr(q) ? `<small>${esc(tr(q))}</small>` : ''}</div>
    <form id="wf"><input class="winp" id="win" placeholder="${ui('Speak or type your answer', 'Fala ou escreve a resposta')}">
    <div class="row2" style="margin-top:10px">${micHTML()}</div>${run.i === 0 ? micNote() : ''}
    <div style="margin-top:14px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Answer', 'Responder')}</button><button type="button" id="dunno">${ui("I don't know what to say", 'Não sei o que dizer')}</button></div></form>`;
  bindMic($('win'), $('mic'), a[0]);
  $('pl').onclick = () => say(q[0]); $('pls').onclick = () => say(q[0], .7);
  $('qt').onclick = () => { helped = true; $('qx').classList.remove('hide'); $('qt').classList.add('hide'); };
  const done = got => {
    if($('fb').innerHTML) return;
    $('win').disabled = true; $('chk').classList.add('hide'); $('dunno').classList.add('hide');
    const miss = !got ? [''] : need ? roleCheck(got, need) : [], ok = !miss.length;
    const m = qaMem(), x = m[q[0]] || (m[q[0]] = {b:0, d:0});
    if(!s.again && x.d <= Date.now()){ x.b = ok && !helped ? Math.min(x.b + 1, GAPS.length - 1) : Math.max(1, x.b - 1); x.d = dueIn(GAPS[x.b]); save(); }
    feedback(ok, fl(ui('The question', 'A pergunta'), sent(q[0], q)) + (got ? fl(ui('You said', 'Disseste'), esc(got)) : '') + (got && miss.length ? fl(ui('Use', 'Usa'), miss.map(w => `<b>${esc(w)}</b>`).join(', ')) : '') + fl(ok ? ui('You can also say', 'Também podes dizer') : ui('One good answer', 'Uma boa resposta'), sent(a[0], a)), q[0]);
    if(got && miss.length) appealButton(s);
  };
  $('wf').onsubmit = e => { e.preventDefault(); const got = $('win').value.trim(); if(got) done(got); };
  $('dunno').onclick = () => done('');
}
function quickAnswers(){
  const steps = qaPick(8); if(!steps.length) return;
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Speaking', 'Falar'))}<h1>${ui('Quick answers', 'Respostas rápidas')}</h1>
    <div class="mean">${ui('People in Belgium will ask you these questions', 'Na Bélgica vão fazer-te estas perguntas')}</div>
    <ul class="goals" style="margin-top:12px"><li>${ui('Eight short questions, only with sound.', 'Oito perguntas curtas, só com som.')}</li><li>${ui('Answer out loud within a few seconds, or type.', 'Responde em voz alta em poucos segundos, ou escreve.')}</li><li>${ui('What you miss comes back tomorrow.', 'O que falhares volta amanhã.')}</li></ul>
    <div class="dock"><button class="pri" id="go">${ui('Start', 'Começar')}</button></div></div>`;
  $('bk').onclick = home;
  $('go').onclick = () => { run = {mode:'qa', steps, i:0, ok:0, n:0, wrong:[]}; step(); };
  window.scrollTo(0, 0);
}

/* ---------- 6 SOUNDS (content-sounds.js): tips, words to hear, then "which word do you hear?" ---------- */
function soundPage(S){
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(esc(extraTag(S)))}<h1>${esc(S.t)}</h1><div class="mean">${esc(pick(S.m))}</div>
    ${S.tips.map(([lab, en, pt, words]) => `<section class="lsec"><h3 class="ih">${esc(lab)}</h3><p>${md(ui(en, pt))}</p><div class="wgrid">${words.map(w => `<div class="wg"><span class="vf">${esc(w[0])}</span><div class="wgb"><small>${esc(tr(w))}</small><button class="spk sm" data-say="${esc(w[0])}" aria-label="Listen">${SPK}</button></div></div>`).join('')}</div></section>`).join('')}
    <p>${ui('Say each word out loud right after you hear it.', 'Diz cada palavra em voz alta logo depois de a ouvires.')}</p>
    <div class="dock"><button class="pri" id="go">${ui('Train your ear', 'Treinar o ouvido')}</button></div></div>`;
  $('bk').onclick = home; bindSay(app);
  $('go').onclick = () => {
    const pairs = shuffle([...S.pairs, ...S.pairs]).slice(0, 8).map(p => ({k:'pair', p, right:Math.floor(Math.random() * 2)}));
    run = {mode:'sound', S, steps:[...pairs, ...S.say.map(it => ({k:'say', it}))], i:0, ok:0, n:0, wrong:[]}; step();
  };
  window.scrollTo(0, 0);
}
function doPair(s, el){
  const [a, b] = s.p, w = s.p[s.right];
  choiceStep(el, s, ui('Listen', 'Ouve'), ui('Which one do you hear?', 'Qual é que ouves?'), `<button class="spk big" id="pl" aria-label="Play">${SPK}</button>`, w, [a, b], x => x[0],
    ch => fl(ui('You chose', 'Escolheste'), sent(ch[0], ch)), fl(ui('You heard', 'Ouviste'), sent(w[0], w)), w[0]);
  $('pl').onclick = () => say(w[0]);
}

/* ---------- 7 CHECKPOINTS: one at the end of each stage, built from its lessons (goals and writing: content-cando.js) ---------- */
const cando = si => { const s = stageOf(si); return s && typeof CANDO !== 'undefined' ? CANDO[s[0]] : null; };
const levelEnd = si => { const n = stageOf(si + 1), l = i => lvl(LESSONS[lang].find(L => L.id === stageOf(i)[2][0])); return !n || l(si + 1) !== l(si); };
const stageLvl = si => lvl(LESSONS[lang].find(L => L.id === stageOf(si)[2][0]));
const checkOf = si => ({id:'ck' + si, st:si, check:true, t: levelEnd(si) ? ui(`${stageLvl(si)} final check`, `Prova final ${stageLvl(si)}`) : ui('Checkpoint', 'Ponto de controlo'), m:['show what you can do', 'mostra o que já sabes fazer']});
function checkSteps(si){
  const big = levelEnd(si), from = big ? (PATH[lang] || []).map((_, i) => i).filter(i => i <= si && stageLvl(i) === stageLvl(si)) : [si];
  const Ls = from.flatMap(i => stageOf(i)[2]).map(id => LESSONS[lang].find(L => L.id === id)).filter(Boolean), x = big ? 2 : 1;
  const voc = shuffle(Ls.flatMap(L => L.v.filter(typeable).map(v => ({k:'wtype', it:v, L})))).slice(0, 3 * x);
  const sents = shuffle(Ls.flatMap(L => pools(L).sent.filter(y => y.own && y.it[1] && y.it[0].split(' ').length <= 9).map(y => ({it:y.it, L}))));
  const dr = shuffle(Ls.flatMap(drillsOf)), cj = shuffle(Ls.flatMap(L => pools(L).conj.map(c => ({...c, k:'conjw', L}))));
  const gram = [...dr.slice(0, 3 * x), ...cj.slice(0, dr.length ? x : 3 * x)];
  const kinds = [...(hasAudio() ? ['dict', 'dict'] : []), 'write', 'write'], mix = Array.from({length:x}, () => kinds).flat().map((k, i) => sents[i] && {...sents[i], k});
  const sp = sents[mix.length], num = si >= 0 && hasAudio() ? numStep(shuffle(si ? ['n100', 'eur', 'time'].slice(0, si >= 4 ? 3 : 2) : ['n20', 'n100'])[0]) : null;
  const qa = shuffle(qaAll().filter(q => from.includes(q.st))).slice(0, 3 * x).map(q => ({k:'qa', qa:q})), w = cando(si)?.write;
  return [...shuffle([...voc, ...gram, ...mix, num].filter(Boolean)), ...qa, sp && {...sp, k:'say'}, w && {k:'free', w0:w[lang]}].filter(Boolean);
}
function checkPage(C){
  const c = cando(C.st), best = extra[lang][C.id]?.best;
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(esc(extraTag(C)))}<h1>${esc(C.t)}</h1><div class="mean">${esc(pick(C.m))}</div>${earlyNote(C)}
    ${c ? `<div class="keybox" style="margin-top:12px"><div class="kl">${ui('After this stage you can', 'Depois desta etapa consegues')}</div><ul class="goals">${c.can.map(p => `<li>${esc(pick(p))}</li>`).join('')}</ul></div>` : ''}
    <p>${ui('Listening, writing, answering and speaking, all mixed and without choices to pick from. You pass with 75%.', 'Ouvir, escrever, responder e falar, tudo misturado e sem opções para escolher. Passas com 75%.')}${best != null ? ` ${ui('Your best', 'O teu melhor')}: ${best}%.` : ''}</p>
    <div class="dock"><button class="pri" id="go">${ui('Start', 'Começar')}</button></div></div>`;
  $('bk').onclick = home;
  $('go').onclick = () => { run = {mode:'check', C, steps:checkSteps(C.st), i:0, ok:0, n:0, seen:new Set(), missed:[], wrong:[]}; step(); };
  window.scrollTo(0, 0);
}

/* ---------- 8 RESULTS ---------- */
const againSteps = wrong => wrong.map(s => { const n = {...s, again:0}; ['keyOk', 'soft', 'bad', 'from'].forEach(k => delete n[k]); return n; });
/* After a failed lesson: the missed exercises again, then the lesson's practice once more. */
function practiseMissed(L, wrong){ run = {mode:'fix', L, steps:againSteps(wrong), i:0, ok:0, n:0, seen:new Set(), wrong:[]}; step(); }
function resultMore(){
  const {mode, ok, n, wrong} = run, pct = n ? Math.round(ok / n * 100) : 100, good = pct >= 75;
  markDay();
  const page = (title, text, btns, extraHTML = '') => {
    if(good) sfx('done');
    app.innerHTML = `<div class="wrap res"><div class="badge${good ? ' won' : ''}">${good ? '✓' : '↻'}</div><h1>${title}</h1>
      <div class="scores one"><div><b>${ok}/${n}</b><span>${ui('right first time', 'certas à primeira')}</span></div></div><p>${text}</p>${extraHTML}
      <div class="btns">${btns.map(([id, label, pri]) => `<button id="${id}" class="${pri ? 'pri' : ''}">${label}</button>`).join('')}<button id="hm" class="${btns.some(b => b[2]) ? '' : 'pri'}">${ui('Back to lessons', 'Voltar às lições')}</button></div></div>`;
    $('hm').onclick = home; window.scrollTo(0, 0);
  };
  if(mode === 'qa'){
    page(good ? ui('Well answered', 'Boas respostas') : ui('Good practice', 'Boa prática'), wrong.length ? ui('The ones you missed come back tomorrow. Do the same round again now: the second time is always easier.', 'As que falhaste voltam amanhã. Faz a mesma ronda outra vez agora: a segunda é sempre mais fácil.') : ui('You answered all of them. Once more, faster?', 'Respondeste a todas. Mais uma vez, mais depressa?'), [['rp', ui('Same questions again', 'As mesmas perguntas outra vez'), true], ['nw', ui('New questions', 'Perguntas novas')]]);
    const same = [...new Map(run.steps.map(s => [s.qa.q[0], {k:'qa', qa:s.qa}])).values()];
    $('rp').onclick = () => { run = {mode:'qa', steps:shuffle(same), i:0, ok:0, n:0, wrong:[]}; step(); };
    $('nw').onclick = quickAnswers;
  } else if(mode === 'sound'){
    const S = run.S; setExtra(S.id, {done: good || extra[lang][S.id]?.done ? 1 : 0, best:Math.max(extra[lang][S.id]?.best || 0, ok), n}); save();
    page(good ? ui('Good ear', 'Bom ouvido') : ui('Listen a little more', 'Ouve um pouco mais'), good ? ui('Come back in a few days: the ear needs repetition.', 'Volta daqui a uns dias: o ouvido precisa de repetição.') : ui('Read the tips again, repeat each word out loud, then try once more.', 'Relê as dicas, repete cada palavra em voz alta e tenta outra vez.'), [['rp', ui('Do it again', 'Fazer outra vez'), !good]]);
    $('rp').onclick = () => soundPage(S);
  } else if(mode === 'check'){
    const C = run.C, was = extra[lang][C.id], c = cando(C.st); setExtra(C.id, {done: good || was?.done ? 1 : 0, best:Math.max(was?.best || 0, pct)}); save();
    const weak = [...new Map(wrong.filter(s => s.L).map(s => [s.L.id, s.L])).values()].slice(0, 4);
    page(good ? ui('Stage confirmed', 'Etapa confirmada') : ui('Not yet', 'Ainda não'), good ? ui('You can do this without help:', 'Consegues fazer isto sem ajuda:') : ui('You need 75%. These lessons are worth another look:', 'Precisas de 75%. Vale a pena rever estas lições:'), good ? [] : [['rp', ui('Practise what I missed', 'Praticar o que falhei'), true]],
      good ? (c ? `<ul class="goals">${c.can.map(p => `<li>${esc(pick(p))}</li>`).join('')}</ul>` : '') : `<div class="btns">${weak.map(L => `<button data-w="${L.id}">${esc(L.t)}</button>`).join('')}</div>`);
    app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => notes(weak.find(L => L.id === b.dataset.w)));
    $('rp') && ($('rp').onclick = () => { run = {mode:'fix', C, steps:againSteps(wrong), i:0, ok:0, n:0, seen:new Set(), wrong:[]}; step(); });
  } else {                                                                     // 'fix': after the missed exercises
    const {L, C} = run;
    page(good ? ui('That is better', 'Assim está melhor') : ui('Nearly', 'Quase'), L ? ui('Now do the lesson practice again.', 'Agora repete a prática da lição.') : ui('Now try the checkpoint again.', 'Agora tenta outra vez o ponto de controlo.'), [['rp', ui('Try again', 'Tentar outra vez'), true], ...(L && !good ? [['rl', ui('Read the lesson again', 'Reler a lição')]] : [])]);
    $('rp').onclick = () => L ? startLesson(L) : checkPage(C);
    $('rl') && ($('rl').onclick = () => notes(L));
  }
}

new MutationObserver(() => prepInputs(app)).observe(app, {childList:true, subtree:true});
try{ speechSynthesis.getVoices(); }catch(e){}
setLang(lang);
}
