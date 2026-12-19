/* Audio playback, sound effects, voice selection, speech-to-text, and Claude platform bridges. */
const hasTTS = 'speechSynthesis' in window;
/* Answer sounds: short tones made with Web Audio (no files, works offline). Off in Settings → samen3.sfx = false.
   The context is unlocked on the first tap, since iOS only allows audio that starts from a user gesture. */
let sfxOn = store.get('samen3.sfx', true), autoPlayOn = store.get('samen3.autoplay', true), actx = null;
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
function clearMic(){
  unsubs.forEach(u => { try{ typeof u === 'function' && u(); }catch(e){} });
  unsubs = [];
  try{ DICT && DICT.stop().catch(()=>{}); }catch(e){}
}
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
    stopSound(); document.querySelectorAll('.spk.playing').forEach(x => x.classList.remove('playing'));
    unsubs.forEach(u => { try{ typeof u==='function' && u(); }catch(e){} });
    base = ''; input.value = '';                  // a new attempt replaces the last one; pieces of this attempt still join up
    input.dispatchEvent(new Event('input', {bubbles: true}));
    unsubs = [
      DICT.onPartial(({text}) => { if(!input.isConnected) return; input.value = (base + text).replace(/^\s+/,''); input.dispatchEvent(new Event('input', {bubbles: true})); }),
      DICT.onFinal(({text}) => { if(!input.isConnected) return; base = (base + text).replace(/^\s+/,''); input.value = base; input.dispatchEvent(new Event('input', {bubbles: true})); }),
      DICT.onState(({state, pct}) => {
        if(!btn.isConnected) return;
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

/* ---------- VOICE: one fixed voice per language, female by default ---------- */
const FEMALE = /amélie|amelie|audrey|aurélie|aurelie|marie|virginie|julie|céline|celine|léa|lea|hortense|denise|sylvie|chantal|claire|ellen|fenna|colette|lotte|anna|sara|female|femme|vrouw|google français|google nederlands/i;
const MALE = /thomas|nicolas|xander|daniel|henri|paul|frank|male\b|homme/i;
let voicePref = store.get('samen3.voice', {});            // {fr: 'device:<name>' | 'claude', nl: ...}
let voiceCache = {};
const clearVoiceCache = () => { voiceCache = {}; };
function devVoices(){
  if(voiceCache[lang]) return voiceCache[lang];
  try{
    const want = lang==='fr' ? 'fr' : 'nl';
    const raw = speechSynthesis.getVoices();
    const list = raw.filter(v => { const l = v.lang.replace('_','-').toLowerCase(); return l.startsWith(want) && l !== 'fr-ca' && !/canad|québ|queb/i.test(v.name); });
    if(raw.length) voiceCache[lang] = list;
    return list;
  }catch(e){ return []; }
}
function bestDeviceVoice(){
  const ck = 'best:' + lang;
  if(ck in voiceCache) return voiceCache[ck];
  const vs = devVoices(); if(!vs.length) return null;
  const be = lang==='fr' ? 'fr-be' : 'nl-be';
  const score = v => (FEMALE.test(v.name) ? 4 : 0) + (MALE.test(v.name) ? -4 : 0) + (v.lang.toLowerCase().replace('_','-')===be ? 2 : 0) + (v.localService ? 1 : 0);
  return voiceCache[ck] = vs.slice().sort((a,b) => score(b)-score(a))[0];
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
let player = null, clipDone = null;
function stopSound(){
  try{
    if(player){ player.onended = player.onpause = player.onerror = null; player.pause(); }
    if(clipDone){ const fn = clipDone; clipDone = null; fn(true); }
  }catch(e){}
  try{ speechSynthesis.cancel(); }catch(e){}
}
function clipSay(src, rate){
  return new Promise(res => {
    try{
      stopSound();
      if(!player) player = new Audio();
      const a = player;
      const finish = ok => { if(clipDone === finish) clipDone = null; a.onended = a.onpause = a.onerror = null; res(ok); };
      clipDone = finish;
      a.src = src;
      a.playbackRate = rate < .8 ? .75 : rate > 1 ? 1.15 : 1;
      a.onended = a.onpause = () => finish(true);
      a.onerror = () => finish(false);
      a.play().catch(err => finish(!!(err && err.name === 'AbortError')));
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
try{ speechSynthesis.onvoiceschanged = () => { clearVoiceCache(); if(!$('ov').classList.contains('hide')) drawVoices(); }; speechSynthesis.getVoices(); }catch(e){}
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
  const ck = 'male:' + lang;
  const male = ck in voiceCache ? voiceCache[ck]
    : (voiceCache[ck] = devVoices().filter(x => MALE.test(x.name) && !FEMALE.test(x.name)).sort((a,b) => (b.lang.toLowerCase().replace('_','-').endsWith('be') ? 1 : 0) - (a.lang.toLowerCase().replace('_','-').endsWith('be') ? 1 : 0))[0] || null);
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
let PLAN = new Map(), sayTok = 0, playTok = 0;
async function say(text, rate=.9, auto=false){
  const parts = PLAN.get(text), tok = ++sayTok;
  if(!parts) return sayOne(text, rate, '', tok, auto);
  for(let i = 0; i < parts.length; i++){
    if(i){ await new Promise(r => setTimeout(r, 250)); if(tok !== sayTok) return; }
    await sayOne(parts[i].t, rate, parts[i].v, tok, auto);
    if(tok !== sayTok) return;
  }
}
async function sayOne(text, rate=.9, v='', tok=sayTok, auto=false){
  const clean = text.replace(/[«»]/g,'');
  let cv = currentVoice();
  if(cv && cv.kind === 'clip'){
    const src = clipFor(clean, v);
    if(src && await clipSay(src, rate)) return;
    if(tok !== sayTok || auto) return;
    cv = otherVoice();
  }
  if(tok !== sayTok) return;
  if(cv && cv.kind === 'device'){ const d = slotVoice(v, cv.v); return deviceSay(clean, rate, d.v, d.pitch); }
  if(cv && cv.kind === 'claude'){ if(await claudeSay(clean, rate)) return; if(tok !== sayTok) return; }
  if(auto) return;
  if(clipSet(lang).size) return toast(ui(`This text has no recording yet, and this browser has no ${langName()} voice. Try Chrome or Safari.`,`Este texto ainda não tem gravação e este navegador não tem voz em ${langName()}. Experimenta o Chrome ou o Safari.`));
  toast(ui(`No ${langName()} voice is available here. Open the page in Chrome or Safari, or in the Claude desktop app.`,`Não há nenhuma voz em ${langName()} disponível aqui. Abre a página no Chrome ou no Safari, ou na app Claude para computador.`));
}
const hasAudio = () => !!currentVoice();
const canAutoSay = text => !!(autoPlayOn && text && hasAudio() && clipFor(text));
const stopPlay = () => { playTok++; sayTok++; stopSound(); clearMic(); };
async function playLines(rows, rate, onLine){            // one clip after the other; resolves true when it reached the end
  const tok = ++playTok;
  for(let i = 0; i < rows.length; i++){
    onLine && onLine(i);
    await say(rows[i].t[0], rate);
    if(tok !== playTok) return false;
    await new Promise(r => setTimeout(r, 350));
    if(tok !== playTok) return false;
  }
  onLine && onLine(-1);
  return true;
}
function playBtn(b, text, rate=.9, auto=false){
  document.querySelectorAll('.spk.playing').forEach(x => x.classList.remove('playing'));
  b && b.classList.add('playing');
  const myTok = sayTok + 1;
  Promise.resolve(say(text, rate, auto)).finally(() => { if(sayTok === myTok && b) b.classList.remove('playing'); });
}
function autoSay(text, btn){
  if(!canAutoSay(text)) return false;
  playBtn(btn, text, .9, true);
  return true;
}
function triggerSayBtn(b){ playBtn(b, b.dataset.say); }
const bindSay = root => root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => triggerSayBtn(b));
const spkBtn = t => `<button type="button" class="spk" data-say="${esc(t)}" aria-label="Listen">${SPK}</button>`;
const topBar = label => `<div class="top"><button class="back" id="bk" aria-label="Back">${BACK}</button><span class="ltag">${label}</span></div>`;
