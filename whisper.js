/* On-device speech-to-text for browsers whose own recogniser doesn't work (Brave, Opera, Firefox...).
   Runs OpenAI's Whisper inside the page with transformers.js, in a Web Worker so the screen stays responsive.
   The model downloads once from Hugging Face and the browser caches it; audio never leaves the device.
   Same interface as webDictation() in app.js: onPartial / onFinal / onState, start({language, prompt?}), stop().
   Extra states for the Speak button: 'loading' (with pct while the model downloads), 'transcribing', 'nospeech'. */
const WHISPER_LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
/* small is clearly more accurate on short French and Dutch sentences; base is 3x lighter and faster for phones. */
const WHISPER_MODEL = matchMedia('(pointer: coarse)').matches
  ? {id:'onnx-community/whisper-base', mb:75} : {id:'onnx-community/whisper-small', mb:250};
const WHISPER_JUNK = /amara\.org|sous-titr|ondertitel|merci d'avoir regard|bedankt voor het kijken|abonneer|abonnez/i;

/* Several CPU cores (about 2x faster) need cross-origin isolation, which GitHub Pages can't switch on with headers.
   coi.js, a tiny service worker, adds them; the first visit reloads once to pick them up. Called by app.js only
   when the on-device recogniser is in use. */
function whisperIsolate(){
  if(window.crossOriginIsolated || !window.isSecureContext || !navigator.serviceWorker) return;
  navigator.serviceWorker.register('coi.js').then(() => {
    let once = false;
    try{ once = sessionStorage.getItem('samen.coi'); sessionStorage.setItem('samen.coi', '1'); }catch(e){ once = true; }
    if(once) return;                                // reload at most once per tab, so it can never loop
    if(navigator.serviceWorker.controller) location.reload();
    else navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {once:true});
  }).catch(() => {});
}

/* The speech engine. Runs in a Web Worker, or in the page when the browser won't start one (a page opened as a
   local file). post() sends a message back; the returned function handles one message. */
function whisperEngine(post){
  let asr = null;
  const seen = {};
  return async data => {
    try{
      if(data.type === 'load'){
        if(!asr){
          const {pipeline, env} = await import(data.lib);
          env.allowLocalModels = false;
          asr = await pipeline('automatic-speech-recognition', data.model, {
            dtype: 'q8', device: 'wasm',
            progress_callback: p => {
              if(p.status !== 'progress' || !p.total) return;
              seen[p.file] = [p.loaded, p.total];
              const v = Object.values(seen), done = v.reduce((a, x) => a + x[0], 0), all = v.reduce((a, x) => a + x[1], 0);
              post({type:'progress', pct: Math.min(99, Math.floor(done / all * 100))});
            }
          });
        }
        post({type:'ready'});
      } else if(data.type === 'run'){
        let text;
        if(data.prompt){
          /* Whisper's "previous text" prompt: <|startofprev|> context <|startoftranscript|> <|fr|> ... The words
             the learner is expected to use steer it towards them ("belge", not "belles"). The pipeline has no
             option for this, so generate directly and keep only the tokens after the prompt. */
          const tk = asr.tokenizer, id = t => tk.model.tokens_to_ids.get(t);
          const prev = tk.encode(' ' + data.prompt, {add_special_tokens: false}).slice(-180);
          const ids = [id('<|startofprev|>'), ...prev, id('<|startoftranscript|>'), id(`<|${data.code}|>`), id('<|transcribe|>'), id('<|notimestamps|>')];
          if(ids.some(x => x == null)) throw new Error('missing Whisper special tokens');
          const {input_features} = await asr.processor(data.audio);
          const out = await asr.model.generate({inputs: input_features, decoder_input_ids: ids, language: data.language, task: 'transcribe', max_new_tokens: 120});
          text = tk.decode(out.tolist()[0].slice(ids.length).map(Number), {skip_special_tokens: true});
        } else {
          const r = await asr(data.audio, {language: data.language, task: 'transcribe'});
          text = r && r.text || '';
        }
        post({type:'text', id: data.id, text: text.trim()});
      }
    }catch(e){ post({type:'error', id: data.id, message: String(e && e.message || e)}); }
  };
}
/* Same shape as a Worker, but runs the engine in the page (slower: the screen pauses while it transcribes). */
function whisperInPage(){
  const ls = new Set(), h = whisperEngine(m => setTimeout(() => ls.forEach(f => f({data: m}))));
  return {postMessage: d => { h(d); }, addEventListener: (t, f) => { if(t === 'message') ls.add(f); },
    removeEventListener: (t, f) => ls.delete(f), terminate(){}};
}

function whisperDictation(){
  const md = navigator.mediaDevices;
  if(!md || !md.getUserMedia || !window.MediaRecorder || !window.AudioContext) return null;
  const subs = {partial:new Set(), final:new Set(), state:new Set()};
  const emit = (k, v) => subs[k].forEach(f => { try{ f(v); }catch(e){} });
  const on = k => f => { subs[k].add(f); return () => subs[k].delete(f); };
  let worker = null, ready = null, pct = null, runs = 0, rec = null, starting = false, cancelled = false;

  /* Start the model download (or cache read) once; resolves when it can transcribe. */
  function boot(inWorker){
    return new Promise((resolve, reject) => {
      try{
        if(inWorker){
          const url = URL.createObjectURL(new Blob([`const h = (${whisperEngine})(m => self.postMessage(m)); self.onmessage = e => h(e.data);`], {type:'text/javascript'}));
          worker = new Worker(url, {type:'module'});
          URL.revokeObjectURL(url);
        } else {
          worker = whisperInPage();
        }
      }catch(e){ reject(e); return; }
      worker.addEventListener('message', ({data}) => {
        if(data.type === 'progress'){ pct = data.pct; if(!rec) emit('state', {state:'loading', pct}); }
        else if(data.type === 'ready'){ pct = null; resolve(); }
        else if(data.type === 'error' && data.id == null) reject(new Error(data.message));
      });
      worker.addEventListener('error', e => reject(new Error(e.message || 'the worker could not start')));
      worker.postMessage({type:'load', lib: WHISPER_LIB, model: WHISPER_MODEL.id});
    });
  }
  function load(){
    if(ready) return ready;
    ready = (window.Worker ? boot(true) : Promise.reject(new Error('no Worker'))).catch(e => {
      console.warn('Samen speech: worker failed, running in the page instead.', e);
      try{ worker && worker.terminate(); }catch(x){}
      return boot(false);
    });
    ready.catch(e => { console.warn('Samen speech: the model could not load.', e); ready = null; worker = null; });
    return ready;
  }

  function transcribe(audio, language, prompt){
    const id = ++runs;
    return new Promise((resolve, reject) => {
      const w = worker;
      const done = (fn, val) => {
        w.removeEventListener('message', h);
        w.removeEventListener('error', onErr);
        fn(val);
      };
      const h = ({data}) => {
        if(data.id !== id) return;
        data.type === 'text' ? done(resolve, data.text) : done(reject, new Error(data.message));
      };
      const onErr = e => done(reject, new Error(e && e.message || 'the speech worker stopped'));
      w.addEventListener('message', h);
      w.addEventListener('error', onErr);
      w.postMessage({type:'run', id, audio, language: language === 'fr' ? 'french' : 'dutch', code: language === 'fr' ? 'fr' : 'nl', prompt: prompt || ''}, [audio.buffer]);
    });
  }

  /* MediaRecorder output (webm/ogg/mp4) -> 16 kHz mono samples, which is what Whisper expects. */
  async function toSamples(blob){
    const ctx = new AudioContext({sampleRate: 16000});
    try{ return (await ctx.decodeAudioData(await blob.arrayBuffer())).getChannelData(0).slice(); }
    finally{ ctx.close().catch(()=>{}); }
  }

  return {
    kind: 'whisper', model: WHISPER_MODEL,
    onPartial: on('partial'), onFinal: on('final'), onState: on('state'),
    stop(){
      if(starting) cancelled = true;
      if(rec && rec.state === 'recording') rec.stop();
      return Promise.resolve();
    },
    /* prompt (optional): the sentence the learner is trying to say, given to Whisper as context. It tips unclear
       sounds towards the expected words; a clearly different sentence is still written as it was said. */
    start({language, prompt}){
      if(rec || starting) return Promise.resolve();
      starting = true; cancelled = false;
      emit('state', {state:'starting'});
      load().catch(() => {});                       // download the model while the learner speaks
      /* Created inside the tap, so the browser lets it run: it measures loudness to stop after a pause. */
      let meter = null;
      try{ meter = new AudioContext(); }catch(e){}
      return md.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}).then(stream => {
        starting = false;
        if(cancelled){
          stream.getTracks().forEach(t => t.stop());
          if(meter) meter.close().catch(()=>{});
          emit('state', {state:'idle'});
          return;
        }
        const chunks = [], r = rec = new MediaRecorder(stream);
        let heard = false, peak = 0, quietSince = 0, timer = null, metered = false;
        const levels = [];
        const t0 = Date.now();
        if(meter && meter.state === 'running'){
          const an = meter.createAnalyser(); an.fftSize = 1024;
          meter.createMediaStreamSource(stream).connect(an);
          const buf = new Float32Array(an.fftSize);
          timer = setInterval(() => {
            an.getFloatTimeDomainData(buf);
            const rms = Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length), now = Date.now();
            peak = Math.max(peak, rms); levels.push(rms); metered = true;
            if(rms > 0.02){ heard = true; quietSince = 0; }
            else if(heard && !quietSince) quietSince = now;
            if((heard && quietSince && now - quietSince > 1600) || now - t0 > 20000 || (!heard && now - t0 > 8000)) r.state === 'recording' && r.stop();
          }, 100);
        } else { heard = true; peak = 1; }           // no meter: rely on the Stop button, always transcribe
        r.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
        r.onstop = async () => {
          clearInterval(timer); stream.getTracks().forEach(t => t.stop());
          if(meter) meter.close().catch(()=>{});
          rec = null;
          if(peak < 0.01){ emit('state', {state:'nospeech'}); emit('state', {state:'idle'}); return; }
          try{
            const audio = await toSamples(new Blob(chunks, {type: r.mimeType}));
            if(pct !== null) emit('state', {state:'loading', pct});
            await load();
            emit('state', {state:'transcribing'});
            /* Given only background noise, a prompted Whisper writes the prompt itself, which would count as a
               perfect answer. Use the prompt only when the voice clearly rose above the background (speech
               measures about 10x or more, steady noise about 2x). */
            const floor = levels.slice().sort((a, b) => a - b)[Math.floor(levels.length * .1)] || 0;
            const voiced = !metered || (peak > 0.02 && peak > 4 * floor);
            const text = (await transcribe(audio, language, voiced ? prompt : '')).replace(/^[\s.…-]+|\s+$/g, '');
            if(!text || WHISPER_JUNK.test(text)) emit('state', {state:'nospeech'});
            else emit('final', {text: ' ' + text});
          }catch(e){ console.warn('Samen speech:', e); emit('state', {state:'failed', message: String(e && e.message || e)}); }
          emit('state', {state:'idle'});
        };
        r.start();
        emit('state', {state:'listening'});
      }, e => {
        starting = false;
        if(meter) meter.close().catch(()=>{});
        emit('state', {state:'idle'});
        console.warn('Samen speech: microphone', e);
        const n = e && e.name;
        throw {code: n === 'NotAllowedError' || n === 'SecurityError' ? 'mic_denied' : n === 'NotFoundError' || n === 'NotReadableError' || n === 'OverconstrainedError' ? 'no_mic' : 'unavailable'};
      });
    }
  };
}
