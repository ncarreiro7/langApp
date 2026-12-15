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
const DAY = 864e5, GAPS = [0, DAY, 3*DAY, 7*DAY, 16*DAY, 35*DAY];
const ICON = d => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+d+'"/></svg>';
const BACK = ICON('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z');            // Material arrow_back
const CLOSE = ICON('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'); // Material close
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>';

let lang = store.get('samen3.lang','fr');
let trl = store.get('samen3.tr','pt');
let prog = store.get('samen3.prog',{fr:{},nl:{}});
let days = store.get('samen3.days',[]);
const save = () => { store.set('samen3.prog',prog); store.set('samen3.days',days); };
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
const OLD_A2 = new Set(['fr-passe','fr-futur','nl-scheidbaar','nl-perfectum']);
const UORD = ['First steps','Irregular verbs','Regular verbs','Building blocks','Everyday topics','Grammar','Dutch specials'];
const UPT = {'First steps':'Primeiros passos','Irregular verbs':'Verbos irregulares','Regular verbs':'Verbos regulares','Building blocks':'Bases da língua','Everyday topics':'Situações do dia a dia','Grammar':'Gramática','Dutch specials':'Particularidades do neerlandês'};
const lvl = L => L.lv || (OLD_A2.has(L.id) ? 'A2' : 'A1');
/* The learning path (content-path.js) sets the order and the stage headings. A lesson missing from it falls back to
   its unit and goes after the path. */
const PATHIX = {};
const pathOf = L => {
  if(typeof PATH==='undefined' || !PATH[lang]) return null;
  if(!PATHIX[lang]){ const m = PATHIX[lang] = {}; let n = 0; PATH[lang].forEach((st, si) => st[2].forEach(id => m[id] = {n: n++, si, st})); }
  return PATHIX[lang][L.id] || null;
};
const unitLabel = L => { const p = pathOf(L); return lvl(L) + ' · ' + (p ? (p.si+1) + '. ' + ui(p.st[0], p.st[1]) : ui(L.u, UPT[L.u]||L.u)); };
const SORTED = {};
const lessons = () => SORTED[lang] || (SORTED[lang] = LESSONS[lang].map((l,i)=>[l,i]).sort((a,b) => {
  const pa = pathOf(a[0]), pb = pathOf(b[0]);
  if(pa && pb) return pa.n - pb.n;
  if(pa || pb) return pa ? -1 : 1;
  return lvl(a[0]).localeCompare(lvl(b[0])) || UORD.indexOf(a[0].u)-UORD.indexOf(b[0].u) || a[1]-b[1];
}).map(x=>x[0]));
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
  return `<div class="vcap">${esc(t.v)} <small>· ${esc(trl==='pt'?t.pt:t.en)}</small></div>
  <table class="tbl"><thead><tr><th>${ui('Subject','Sujeito')}</th><th>${ui('Verb','Verbo')}</th></tr></thead>
  <tbody>${t.f.map((f,i) => `<tr><td>${cell(subjAt(i, f[0]))}</td><td><span class="vf">${esc(f[0])}</span>${tr(f)?`<small>${esc(tr(f))}</small>`:''}</td></tr>`).join('')}</tbody></table>${elisionNote(t)}`;
}
function genTable(t){
  // Same look as the other tables: target text emphasised, translation small and grey underneath, a speaker per row.
  const gcell = c => typeof c === 'string' ? `<span class="vf">${esc(c)}</span>` : `<span class="vf">${esc(c[0])}</span>${tr(c) ? `<small>${esc(tr(c))}</small>` : ''}`;
  const txt = c => typeof c === 'string' ? c : c[0];
  const say = r => { const s = r.map(txt).filter(x => x && x !== '—'); const sent = s.filter(x => /[.?!]$/.test(x)); return (sent.length ? sent : s).join(', '); };
  return `<div class="scroll" style="margin-top:14px"><table class="tbl gen"><thead><tr>${t.h.map(h=>`<th>${esc(pick(h))}</th>`).join('')}<th class="spc"></th></tr></thead>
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
const fullRulesHTML = L => L.g ? lessonHTML(L) : rulesHTML(L);
const LSECS = () => [['what', ui('What it is','O que é')], ['when', ui("When it's used",'Quando se usa')], ['how', ui("How it's used",'Como se usa')],
  ['rule', ui('The rule','A regra')], ['watch', ui('Exceptions and traps','Exceções e armadilhas')], ['cmp', 'Comparado com o português']];
function lessonHTML(L, withNav = false){
  const g = L.g, seen = new Set(), T = Object.fromEntries(LSECS());
  const sec = (id, body, cls = '') => body ? `<section class="lsec ${cls}" id="sec-${id}"><h3 class="ih">${T[id]}</h3>${body}</section>` : '';
  const parts = [
    `<section class="lsec" id="sec-what"><div class="keybox"><div class="kl">${T.what}</div><p>${md(pick(g.what))}</p>${keyHTML(L)}</div></section>`,
    sec('when', g.when && g.when.length ? introItems(g.when, pick, seen) : ''),
    sec('how', g.how && g.how.length ? introItems(g.how, pick, seen) : ''),
    sec('rule', introItems(L.i, pick, seen) + (L.cs||[]).map(verbTable).join('') + tables(L).map(genTable).join('')),
    g.watch && g.watch.length ? `<section class="lsec watch" id="sec-watch"><div class="kl">${T.watch}</div>${introItems(g.watch, pick, seen)}</section>` : '',
    trl==='pt' && g.cmp && g.cmp.length ? `<section class="lsec cmp" id="sec-cmp"><div class="kl">${T.cmp}</div>${introItems(g.cmp, p => p[0], seen)}</section>` : ''];
  const present = LSECS().filter(([id]) => id!=='what' && (id!=='cmp' || trl==='pt') && (id==='rule' || (g[id] && g[id].length)));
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
const clipFor = text => { const id = audioId(lang + '|' + audioKey(text)); return clipSet(lang).has(id) ? `audio/${lang}/${id}.mp3` : null; };
let player = null;
const stopSound = () => { try{ player && player.pause(); }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} };
function clipSay(src, rate){
  return new Promise(res => {
    try{
      stopSound();
      const a = player = new Audio(src);
      a.playbackRate = rate < .8 ? .75 : 1;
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
function deviceSay(text, rate, v){
  return new Promise(res => {
    try{
      stopSound(); const s = speechSynthesis;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang; u.rate = rate; u.onend = u.onerror = res; s.speak(u);
    }catch(e){ res(); }
  });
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
async function say(text, rate=.9){
  const clean = text.replace(/[«»]/g,'');
  let cv = currentVoice();
  if(cv && cv.kind === 'clip'){ const src = clipFor(clean); if(src && await clipSay(src, rate)) return; cv = otherVoice(); }
  if(cv && cv.kind === 'device') return deviceSay(clean, rate, cv.v);
  if(cv && cv.kind === 'claude'){ if(await claudeSay(clean, rate)) return; }
  if(clipSet(lang).size) return toast(ui(`This text has no recording yet, and this browser has no ${langName()} voice. Try Chrome or Safari.`,`Este texto ainda não tem gravação e este navegador não tem voz em ${langName()}. Experimenta o Chrome ou o Safari.`));
  toast(ui(`No ${langName()} voice is available here. Open the page in Chrome or Safari, or in the Claude desktop app.`,`Não há nenhuma voz em ${langName()} disponível aqui. Abre a página no Chrome ou no Safari, ou na app Claude para computador.`));
}
const hasAudio = () => !!currentVoice();
function markDay(){ const k = dayKey(new Date()); if(!days.includes(k)){ days.push(k); days = days.slice(-500); } save(); }
function inDays(t){ const n = Math.max(1, Math.round((t-Date.now())/DAY)); return n===1 ? ui('tomorrow','amanhã') : ui('in '+n+' days','daqui a '+n+' dias'); }
const bindSay = root => root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { document.querySelectorAll('.spk.playing').forEach(x => x.classList.remove('playing')); b.classList.add('playing'); Promise.resolve(say(b.dataset.say)).finally(() => b.classList.remove('playing')); });
const spkBtn = t => `<button class="spk" data-say="${esc(t)}" aria-label="Listen">${SPK}</button>`;
const topBar = (label, back) => `<div class="top"><button class="back" id="bk" aria-label="Back">${BACK}</button><span class="ltag">${label}</span></div>`;

/* ---------- HOME ---------- */
function home(){
  $('seg').classList.remove('hide');
  const ls = lessons();
  const due = ls.filter(l => isDue(l.id));
  const done = ls.filter(l => P(l.id)?.pass);
  const next = ls.find(l => !P(l.id)?.pass);
  const nextDue = done.map(l => P(l.id).due).sort((a,b)=>a-b)[0];
  const a1 = ls.filter(l=>lvl(l)==='A1'), a2 = ls.filter(l=>lvl(l)==='A2');
  let rev;
  if(due.length) rev = `<b>${due.length} ${ui(due.length>1?'lessons to review':'lesson to review', due.length>1?'lições para rever':'lição para rever')}</b><span>${ui('A short review now keeps the grammar from fading.','Uma revisão curta agora evita que a gramática se perca.')}</span><button class="pri" id="go-rev">${ui('Start review','Começar revisão')}</button>`;
  else if(done.length) rev = `<b>${ui('All reviews done','Revisões em dia')}</b><span>${ui('Next review','Próxima revisão')} ${inDays(nextDue)}.</span><button class="sec" id="go-rev">${ui('Practise anyway','Praticar na mesma')}</button>`;
  else rev = `<b>${ui('Reviews unlock after your first lesson','As revisões começam depois da primeira lição')}</b><span>${ui("Pass a lesson's reading test and it comes back for review on a schedule.",'Passa o teste de leitura de uma lição e ela volta para revisão de forma programada.')}</span>`;
  if(next) rev += `<button class="${due.length?'sec':'pri'}" id="go-next">${P(next.id)?ui('Retry','Repetir'):ui('Next lesson','Próxima lição')}: ${esc(next.t)}</button>`;
  const units = [...new Set(ls.map(unitLabel))];
  app.innerHTML = `
  <section class="hero"><div class="wrap">
    <h1>${lang==='fr'?'Français':'Nederlands'}</h1>
    <p>${lang==='fr'?ui('Belgian French: read, write and speak with confidence at A1–A2, ready to start B1.','Francês da Bélgica: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1.'):ui('Flemish Dutch: read, write and speak with confidence at A1–A2, ready to start B1.','Neerlandês da Flandres: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1.')}</p>
    <div class="stats">
      <div class="stat"><b>${a1.filter(l=>P(l.id)?.pass).length}/${a1.length}</b><span>${ui('A1 lessons mastered','lições A1 dominadas')}</span></div>
      <div class="stat"><b>${a2.filter(l=>P(l.id)?.pass).length}/${a2.length}</b><span>${ui('A2 lessons mastered','lições A2 dominadas')}</span></div>
      <div class="stat"><b>${due.length}</b><span>${ui('reviews due','revisões por fazer')}</span></div>
    </div>
    <div class="rev">${rev}</div>
    <div class="tools"><button id="go-ref"><b>${ui('Quick reference','Consulta rápida')}</b><span>${ui('All rules & tables','Todas as regras e tabelas')}</span></button><button id="go-voc"><b>${ui('Vocabulary','Vocabulário')}</b><span>${ui('Every word, searchable','Todas as palavras, com pesquisa')}</span></button></div>
  </div></section>
  <div class="wrap">
    ${units.map(u => `<div class="unit">${esc(u)}</div><div class="ls">${ls.filter(l=>unitLabel(l)===u).map(l => {
      const p = P(l.id), i = ls.indexOf(l)+1;
      const pill = isDue(l.id) ? `<span class="pill due">${ui('Review','Rever')}</span>` : p?.pass ? `<span class="pill ok">${p.best}/${l.r.q.length}</span>` : p ? `<span class="pill try">${ui('Retry','Repetir')}</span>` : `<span class="pill">${ui('New','Nova')}</span>`;
      return `<button class="lr" data-l="${l.id}"><span class="n">${i}</span><span class="t"><b>${esc(l.t)}</b><small>${esc(pick(l.m))} · ${esc(pick(l.s))}</small></span>${pill}</button>`;
    }).join('')}</div>`).join('')}
    <p class="foot">${ui('Progress is saved on this device. Switch FR / NL at the top anytime; each language keeps its own progress.','O progresso fica guardado neste dispositivo. Muda entre FR / NL no topo quando quiseres; cada língua tem o seu progresso.')}</p>
  </div>`;
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => notes(ls.find(l => l.id===b.dataset.l)));
  $('go-next') && ($('go-next').onclick = () => notes(next));
  $('go-rev') && ($('go-rev').onclick = () => startReview(due.length ? due : done));
  $('go-ref').onclick = () => reference();
  $('go-voc').onclick = () => vocabLib();
  window.scrollTo(0,0);
}

/* ---------- LESSON PAGES: intro → rules → vocabulary → examples → practice ---------- */
function notes(L, pg=0){
  $('seg').classList.add('hide');
  const labels = L.g ? [ui('Lesson','Lição'), ui('Words','Vocabulário')] : [ui('Intro','Introdução'), ui('Rules','Regras'), ui('Words','Vocabulário'), ui('Examples','Exemplos')], last = labels.length-1;
  const VOC = L.g ? 1 : 2;
  let body = '';
  if(pg===0 && L.g){
    body = lessonHTML(L, true);
  } else if(pg===VOC){
    body = `<p class="mean">${ui('Tap a word to see it in example sentences. Words with an opposite come in pairs.','Toca numa palavra para a veres em frases de exemplo. As palavras com contrário aparecem em pares.')}</p><div class="vcards">${vocabCards(L.v)}</div>`;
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
  app.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const t = $('sec-'+b.dataset.sec); t && t.scrollIntoView({behavior:'smooth', block:'start'}); });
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
    const ls = lessons().filter(L => !q || norm(L.t+' '+pick(L.m)+' '+L.i.map(pick).join(' ')+' '+(L.g ? [L.g.what, ...(L.g.watch||[])].map(pick).join(' ') : '')+' '+JSON.stringify(L.cs||'')+JSON.stringify(L.tb||'')).includes(q));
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
  ov.classList.remove('hide'); bindSay(ov);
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
      P.fill.push({k:'fill', id:`w${si}_${w}`, mk: () => ({k:'fill', it:[it[0].replace(re, (all, pre) => pre + '___'), [m[2], ...shuffle(others).slice(0,2)], it[1], it[2]]})});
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
function lessonSteps(L, scale=1){
  const P = pools(L), hasC = P.conj.length > 0;
  const short = P.sent.filter(s => s.it[0].split(' ').length <= 9 && s.it[1]);
  const mt = [], seenM = new Set();
  shuffle(P.vocab).forEach(v => { const m = trOr(v).toLowerCase(); if(mt.length < 5 && !seenM.has(m)){ seenM.add(m); mt.push(v); } });
  const steps = [{k:'match', v:mt}];
  steps.push(...choose(L, P.fill, hasC ? 2 : 3).map(x => x.mk ? x.mk() : ({...x})));
  if(hasC){ const c = choose(L, P.conj, 2); c[0] && steps.push({...c[0], k:'conj'}); c[1] && steps.push({...c[1], k:'conjw'}); }
  const mine = short.filter(x => x.own), ss = choose(L, short, 2), sw = choose(L, mine.filter(x => !ss.includes(x)), 2);
  ss[0] && steps.push({k:'build', it:ss[0].it});
  sw[0] && steps.push({k:'write', it:sw[0].it});
  ss[1] && hasAudio() && steps.push({k:'dict', it:ss[1].it});
  steps.push(...choose(L, P.tf, hasC ? 2 : 3).map(x => ({...x})));
  steps.push(vocabStep(L, P));
  const sp = sw[1] || shuffle(mine)[0]; sp && steps.push({k:'say', it:sp.it});
  steps.forEach(s => s.L = L);
  return steps;
}
function startLesson(L){
  const steps = lessonSteps(L);
  steps.push({k:'read', it:L.r, L});
  run = {mode:'lesson', L, steps, i:0, ok:0, n:0};
  step();
}
function startReview(ls){
  const sel = ls.slice().sort((a,b) => (P(a.id)?.due||0)-(P(b.id)?.due||0)).slice(0,3);
  let items = [];
  sel.forEach(L => { items.push(...lessonSteps(L).filter(s => s.k !== 'match')); });
  run = {mode:'review', ls:sel, steps:shuffle(items).slice(0,12), i:0, ok:0, n:0};
  step();
}
function step(){
  $('seg').classList.add('hide');
  const s = run.steps[run.i];
  const pct = Math.round(run.i/run.steps.length*100);
  app.innerHTML = `<div class="wrap">
    <div class="ptop"><button class="back" id="quit" aria-label="Close">${CLOSE}</button><div class="bar"><i style="width:${pct}%"></i></div><button class="rulebtn" id="rb">${ui('Rules','Regras')}</button></div>
    <div id="stage"></div><div id="fb"></div></div>`;
  $('quit').onclick = home;
  $('rb').onclick = () => ruleSheet(s.L);
  ({match:doMatch, fill:doFill, build:doBuild, write:doWrite, dict:doDict, say:doSay, tf:doTF, mean:doMean, rev:doRev, opp:doOpp, conj:doConj, conjw:doConjW, read:doRead})[s.k](s, $('stage'));
  window.scrollTo(0,0);
}
function feedback(ok, html, extraSay){
  run.n++; if(ok) run.ok++;
  sfx(ok ? 'ok' : 'bad');
  const s = run.steps[run.i], fb = $('fb');
  fb.className = 'fb ' + (ok?'good':'bad');
  fb.innerHTML = `<div class="msg">${ok?ui('Correct!','Certo!'):ui('Not quite','Não é bem assim')}</div>${html?`<div class="why">${html}</div>`:''}
    <div class="fbb">${ok?'':`<button id="fr">${ui('Review the rule','Rever a regra')}</button>`}<button class="pri" id="cont">${ui('Continue','Continuar')}</button></div>`;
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
      miss++; sfx('miss'); const a = sel; [a,b].forEach(x => x.classList.add('no'));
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
  const [target] = s.it, words = target.split(' ');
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
    const got = picked.map(i=>words[i]).join(' '), ok = got === target;
    $('chk').classList.add('hide');
    feedback(ok, ok ? fl(ui('Sentence','Frase'), sent(target, s.it)) : fl(ui('Your order','A tua ordem'), diffHTML(got, target)) + fl(ui('Correct','Correto'), sent(target, s.it)), target);
  };
}
const normW = s => s.toLowerCase().replace(/[’`]/g,"'").replace(/[.,!?;:«»"…]/g,' ').replace(/\s+/g,' ').trim();
const grade = (got, target) => normW(got)===normW(target) ? 2 : norm(got)===norm(target) ? 1 : 0;
function typed(el, s, kind, prompt, sub, extra){
  const target = s.it[0];
  el.innerHTML = `<div class="kind">${kind}</div><div class="prompt">${prompt}</div><div class="sub">${sub}</div>${extra||''}
   <form id="wf"><input class="winp" id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Type here','Escreve aqui')}">
   ${s.k==='write' ? `<div class="hintbox"><button type="button" id="hint">${ui('Show the words','Mostrar palavras')}</button><div id="hw" class="hw hide">${shuffle(target.split(' ').map(w => w.replace(/[.,!?;:]$/,'')).filter(Boolean)).map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>` : ''}
   <div style="margin-top:14px"><button class="pri" id="chk">${ui('Check','Verificar')}</button></div></form>`;
  $('hint') && ($('hint').onclick = () => { $('hw').classList.remove('hide'); $('hint').classList.add('hide'); });
  $('wf').onsubmit = e => {
    e.preventDefault(); if($('fb').innerHTML || !$('win').value.trim()) return;
    const got = $('win').value, g = grade(got, target); $('win').disabled = true; $('chk').classList.add('hide');
    const html = g===2 ? fl(ui('Sentence','Frase'), sent(target, s.it))
      : (g===1 ? `<div class="fl"><span>${ui('Almost','Quase')}</span>${ui('Only accents or apostrophes differ. Look closely:','Só diferem acentos ou apóstrofos. Repara:')}</div>` : fl(ui('You wrote','Escreveste'), diffHTML(got, target)))
        + fl(ui('Correct','Correto') + (g===0 ? ' · ' + ui('missing words in green','palavras em falta a verde') : ''), g===0 ? missedHTML(got, target, s.it) : sent(target, s.it));
    feedback(g>0, html, target);
  };
}
function doWrite(s, el){ typed(el, s, ui('Write it','Escreve'), esc(trOr(s.it)), ui('Write this sentence in ','Escreve esta frase em ')+langName()+'.'); }
function doDict(s, el){
  typed(el, s, ui('Listen and write','Ouve e escreve'), ui('Type what you hear','Escreve o que ouves'), ui('Tap play as often as you need.','Carrega no play as vezes que precisares.'),
    `<div class="row2"><button class="spk big" id="pl" aria-label="Play">${SPK}</button><button id="pls">${ui('Slower','Mais devagar')}</button></div>`);
  $('pl').onclick = () => say(s.it[0]); $('pls').onclick = () => say(s.it[0], .6);
}
/* Speech recognisers write numbers as digits ("70"); spell them out (Belgian French, Flemish) so they match the text. */
function numWords(n){
  if(lang === 'fr'){
    const u = ['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf'];
    const t = [,,'vingt','trente','quarante','cinquante','soixante','septante','quatre-vingt','nonante'];
    if(n < 20) return u[n];
    if(n < 100){ const a = Math.floor(n/10), b = n%10; return b ? t[a] + (b === 1 && a !== 8 ? '-et-un' : '-' + u[b]) : t[a] + (a === 8 ? 's' : ''); }
    if(n < 1000){ const h = Math.floor(n/100), r = n%100; return (h > 1 ? u[h] + ' cent' + (r ? '' : 's') : 'cent') + (r ? ' ' + numWords(r) : ''); }
    const k = Math.floor(n/1000), r = n%1000; return (k > 1 ? numWords(k) + ' ' : '') + 'mille' + (r ? ' ' + numWords(r) : '');
  }
  const u = ['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf','dertien','veertien','vijftien','zestien','zeventien','achttien','negentien'];
  const t = [,,'twintig','dertig','veertig','vijftig','zestig','zeventig','tachtig','negentig'];
  if(n < 20) return u[n];
  if(n < 100){ const a = Math.floor(n/10), b = n%10; return b ? u[b] + (/e$/.test(u[b]) ? 'ën' : 'en') + t[a] : t[a]; }
  if(n < 1000){ const h = Math.floor(n/100), r = n%100; return (h > 1 ? u[h] : '') + 'honderd' + (r ? numWords(r) : ''); }
  const k = Math.floor(n/1000), r = n%1000; return (k > 1 ? numWords(k) : '') + 'duizend' + (r ? ' ' + numWords(r) : '');
}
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
  $('skip').onclick = () => { if(!$('fb').innerHTML) next(); };
  $('chk').onclick = () => {
    if($('fb').innerHTML || !$('sv').value.trim()) return;
    /* A target word counts when all its parts were heard: "J'apprends" needs "j" and "apprends", "vingt-et-un" three parts. */
    const parts = x => norm(spellNums(x)).split(' ').filter(Boolean);
    const got = $('sv').value, pool = parts(got);
    let hits = 0, total = 0;
    const marked = target.split(' ').map(w => {
      const ps = parts(w); if(!ps.length) return esc(w);
      total++;
      const at = [];
      for(const p of ps){ const i = pool.findIndex((x, j) => x === p && !at.includes(j)); if(i < 0) return `<mark>${esc(w)}</mark>`; at.push(i); }
      at.sort((a, b) => b - a).forEach(i => pool.splice(i, 1)); hits++;
      return esc(w);
    }).join(' ');
    const ok = hits/total >= .8;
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
function dialogueHTML(t, lg){
  const re = /«\s*((?:[^«»]|«[^«»]*»)+?)\s*»|(^|[\s:(])'(?![st]\s)(\S[\s\S]*?[.?!,…])'(?=[\s.,;:!?)]|$)/g;
  const out = [];
  let who = '';
  // A script ("Pedro : « … » Léa : « … »", nothing else) shows the names in a column. In a story, "Pedro vraagt:"
  // stays part of the narration and the line follows on its own, with a dash and quotation marks.
  const LABEL = /[\p{Lu}][\p{L}'’ -]{0,30}?\s?:/gu;
  const script = t.replace(new RegExp(re.source, 'g'), ' ').replace(LABEL, ' ').trim() === '';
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
/* Reading-test answers: it's a reading test, not a spelling test. A keyword counts when it appears in the answer,
   numbers count as digits or words (45 = vijfenveertig), and a small typo still counts (one letter wrong in a word
   of 5+ letters, two in 10+): then the right spelling is shown. Returns null, or {fix: correct spelling or ''}. */
function lev(a, b){
  const d = Array.from({length: b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){ let p = d[0]; d[0] = i;
    for(let j = 1; j <= b.length; j++){ const t = d[j]; d[j] = Math.min(d[j] + 1, d[j-1] + 1, p + (a[i-1] === b[j-1] ? 0 : 1)); p = t; } }
  return d[b.length];
}
function answerMatch(raw, keys){
  const a = norm(spellNums(raw)); if(!a) return null;
  const forms = keys.flatMap(k => [k, spellNums(k)]).map(k => ({k, n: norm(k)})).filter(x => x.n);
  if(forms.some(x => a.includes(x.n))) return {fix: ''};
  const words = a.split(' ');
  for(const x of forms){
    const len = x.n.split(' ').length, tol = x.n.length >= 10 ? 2 : x.n.length >= 5 ? 1 : 0;
    if(!tol) continue;
    for(let i = 0; i + len <= words.length; i++){
      if(lev(words.slice(i, i + len).join(' '), x.n) <= tol) return {fix: /\d/.test(x.k) ? spellNums(x.k) : x.k};
    }
  }
  return null;
}
function doRead(s, el){
  const r = s.it;
  el.innerHTML = `<div class="kind">${ui('Final test · reading','Teste final · leitura')}</div><div class="prompt">${ui('Read, then answer in a word or two','Lê e responde com uma ou duas palavras')}</div>
   <div class="sub">${ui(`Get ${passMark(r.q.length)} of ${r.q.length} right to master this lesson.`,`Acerta ${passMark(r.q.length)} de ${r.q.length} para dominar esta lição.`)}</div>
   <div class="text"><div class="thd"><span>${ui('Text','Texto')}</span><button class="spk" id="rs" aria-label="Listen">${SPK}</button></div>${dialogueHTML(r.t, lang)}</div>
   ${trl!=='off' ? `<button class="trbtn" id="trb">${ui('Show translation','Mostrar tradução')}</button><div class="trtext text hide" id="trt">${dialogueHTML(trl==='pt'?r.pt:r.en, trl)}</div>` : ''}
   <form class="qs" id="qs">${r.q.map((q,i)=>`<div><label for="q${i}">${esc(q[0])}${trl!=='off'?`<small>${esc(trl==='pt'?q[2]:q[1])}</small>`:''}</label><input id="q${i}" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="r" id="r${i}"></div></div>`).join('')}
   <button class="pri" id="chk">${ui('Check answers','Verificar respostas')}</button></form>`;
  $('rs').onclick = () => say(r.t);
  $('trb') && ($('trb').onclick = () => { const t=$('trt'); t.classList.toggle('hide'); $('trb').textContent = t.classList.contains('hide') ? ui('Show translation','Mostrar tradução') : ui('Hide translation','Esconder tradução'); });
  $('qs').onsubmit = e => {
    e.preventDefault();
    if(run.final) return;
    let got = 0;
    r.q.forEach((q,i) => {
      const m = answerMatch($('q'+i).value, q[3]), ok = !!m;
      if(ok) got++;
      $('q'+i).disabled = true;
      const accepted = [...new Set(q[3])].join(' / ');
      $('r'+i).innerHTML = ok
        ? `<span style="color:var(--ok);font-weight:600">✓ ${ui('Correct','Certo')}</span>${m.fix ? ` <span class="spellfix">· ${ui('spelling','escreve-se')}: <b>${esc(m.fix)}</b></span>` : ''}`
        : `<span style="color:var(--red);font-weight:600">✗ ${ui('Expected','Resposta esperada')}: ${esc(accepted)}</span>`;
    });
    run.final = {got, n:r.q.length};
    $('chk').classList.add('hide');
    const pass = got >= passMark(r.q.length), fb = $('fb');
    sfx(pass ? 'ok' : 'bad');
    if(!pass && $('trt')){ $('trt').classList.remove('hide'); }
    fb.className = 'fb ' + (pass?'good':'bad');
    fb.innerHTML = `<div class="msg">${got}/${r.q.length} ${ui('on the reading test','no teste de leitura')}</div>${pass?'':`<div class="why">${ui('The translation is now shown under the text: compare it with each question to see where the answer was.','A tradução aparece agora por baixo do texto: compara-a com cada pergunta para ver onde estava a resposta.')}</div>`}<div class="fbb"><button class="pri" id="cont">${ui('See result','Ver resultado')}</button></div>`;
    $('cont').onclick = result;
  };
}

/* ---------- RESULT ---------- */
function result(){
  const now = Date.now();
  if(run.mode==='lesson'){
    const L = run.L, f = run.final, pass = f.got >= passMark(f.n);
    const p = prog[lang][L.id] || {box:0, best:0};
    p.best = Math.max(p.best||0, f.got);
    if(pass){ p.pass = true; p.box = Math.max(p.box||0, 1); p.due = now + GAPS[p.box]; }
    prog[lang][L.id] = p; markDay();
    if(pass) sfx('done');
    app.innerHTML = `<div class="wrap res"><div class="badge${pass?' won':''}">${pass?'✓':'↻'}</div>
     <h1>${pass?ui('Lesson mastered','Lição dominada'):ui('Almost there','Quase lá')}</h1>
     <div class="scores"><div><b>${run.ok}/${run.n}</b><span>${ui('exercises','exercícios')}</span></div><div><b>${f.got}/${f.n}</b><span>${ui('reading test','teste de leitura')}</span></div></div>
     <p>${pass ? ui(`This lesson comes back for a short review ${inDays(p.due)}. Each good review pushes the next one further away.`,`Esta lição volta para uma revisão curta ${inDays(p.due)}. Cada boa revisão afasta a seguinte.`) : ui(`You need ${passMark(f.n)} of ${f.n} on the reading test. Re-read the rules, then try again.`,`Precisas de ${passMark(f.n)} em ${f.n} no teste de leitura. Relê as regras e tenta outra vez.`)}</p>
     <div class="btns">${pass?'':`<button class="pri" id="again">${ui('Re-read the rules and retry','Reler as regras e repetir')}</button>`}<button class="talkbtn ${SMP?'':'hide'}" id="talk"><b>${ui('Now talk about it with Claude','Agora conversa sobre isto com o Claude')}</b><span>${ui('A short role-play with corrections','Uma pequena encenação com correções')}</span></button><button class="${pass?'pri':''}" id="hm">${ui('Back to lessons','Voltar às lições')}</button></div></div>`;
    $('again') && ($('again').onclick = () => notes(L, L.g ? 0 : 1));
    $('talk').onclick = () => talk(L);
  } else {
    const good = run.ok/run.n >= .75;
    run.ls.forEach(L => { const p = prog[lang][L.id]; if(!p) return;
      p.box = good ? Math.min(p.box+1, 5) : Math.max(1, p.box-1);
      p.due = now + GAPS[p.box]; });
    markDay();
    const soon = Math.min(...run.ls.map(L => prog[lang][L.id].due));
    if(good) sfx('done');
    app.innerHTML = `<div class="wrap res"><div class="badge${good?' won':''}">${good?'✓':'↻'}</div>
     <h1>${good?ui('Review done','Revisão feita'):ui('Keep at it','Continua')}</h1>
     <div class="scores"><div><b>${run.ok}/${run.n}</b><span>${ui('correct','certas')}</span></div><div><b>${run.ls.length}</b><span>${ui('lessons reviewed','lições revistas')}</span></div></div>
     <p>${good ? ui('Nice. Next review ','Muito bem. Próxima revisão ')+inDays(soon)+'.' : ui('These lessons come back ','Estas lições voltam ')+inDays(soon)+ui('. Re-reading their rules helps.','. Reler as regras ajuda.')}</p>
     <div class="btns"><button class="pri" id="hm">${ui('Back to lessons','Voltar às lições')}</button></div></div>`;
  }
  save();
  $('hm').onclick = home;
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
  if($('reset').dataset.c){ prog[lang] = {}; save(); delete $('reset').dataset.c; $('reset').textContent = ui('Progress reset','Progresso reposto'); return; }
  $('reset').dataset.c = 1; $('reset').textContent = ui('Tap again to confirm','Toca outra vez para confirmar');
};
/* ---------- answer fields: target language, no autocorrect, accent bar ---------- */
const ACCENTS = {fr:['é','è','ê','à','â','ç','ù','û','ô','î','ï','ë','œ'], nl:['ë','ï','é','è','ü','ö',"'"]};
function prepInputs(root){
  root.querySelectorAll('input.winp, textarea.winp, .qs input').forEach(el => {
    if(el.dataset.prepped) return; el.dataset.prepped = 1;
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
new MutationObserver(() => prepInputs(app)).observe(app, {childList:true, subtree:true});
try{ speechSynthesis.getVoices(); }catch(e){}
setLang(lang);
}
