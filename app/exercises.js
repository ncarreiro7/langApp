/* Exercise pool generation, lesson/review runner, grading UI, feedback, and results. */
const POOLS = {}, OPP_REV = {};
function oppRevMap(){
  if(OPP_REV[lang]) return OPP_REV[lang];
  const m = OPP_REV[lang] = new Map();
  if(typeof OPP !== 'undefined' && OPP[lang]){
    for(const [k, v] of Object.entries(OPP[lang])) if(v && v[0]) m.set(v[0], k);
  }
  return m;
}
function pools(L){
  const key = lang + L.id; if(POOLS[key]) return POOLS[key];
  const P = {fill:[], conj:[], tf:[], sent:[], vocab:lessonVocab(L)};
  L.f.forEach((it, i) => P.fill.push({k:'fill', it, id:'f'+i}));
  L.tf.forEach((it, i) => P.tf.push({k:'tf', it, id:'t'+i}));
  const seenS = new Set();
  const own = new Set([...L.b, ...L.x].map(it => it[0]));
  [...L.b, ...L.x, ...L.v.flatMap(v => (typeof WEX!=='undefined' && WEX[lang] && WEX[lang][v[0]]) || [])].forEach(it => {
    if(!seenS.has(it[0])){ seenS.add(it[0]); P.sent.push({it, own: own.has(it[0]), id:'s'+norm(it[0]).slice(0,40)}); }
  });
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
        const ambigZij = lang==='nl' && nb.some(x => x==='zij' || x==='ze');
        const zijOk = ambigZij ? new Set(t.f.filter((_, fi) => fi===3 || fi>=4).flatMap(f => variants(f[0])).map(x => x.toLowerCase())) : okSet;
        const wrongs = shuffle(forms.filter(x => !okSet.has(x.toLowerCase())));
        if(!wrongs.length) return;
        const blanked = toks.map((x,j) => j===k ? x.replace(c,'___') : x).join(' ');
        P.fill.push({k:'fill', it:[blanked, [fx(c), ...wrongs.slice(0,2).map(fx)], it[1], it[2]], id:`g${si}_${k}_${ti}`});
        const tfWrongs = ambigZij ? wrongs.filter(x => !zijOk.has(x.toLowerCase())) : wrongs;
        if(tfWrongs.length){
          const w = tfWrongs[0], bad = toks.map((x,j) => j===k ? x.replace(c, fx(w)) : x).join(' ');
          const ws = subjFor(t, w).join(', ');
          P.tf.push({k:'tf', it:[bad, false, `«${fx(w)}» is the form for ${ws}. Correct: ${it[0]}`, `«${fx(w)}» é a forma de ${ws}. Correto: ${it[0]}`], id:`x${si}_${k}_${ti}`, tr:it});
        }
        P.tf.push({k:'tf', it:[it[0], true, `«${c}» is the right form here.`, `«${c}» é a forma certa aqui.`], id:`y${si}_${k}_${ti}`, tr:it});
      });
    });
  });
  // vocabulary gaps: blank a lesson word inside any example sentence; distractors are drawn fresh each time
  const vocabByW = new Map(P.vocab.map(v => [v[0], v]));
  const revOpp = oppRevMap();
  const wordSpecs = [...new Set(P.vocab.map(v => v[0]).filter(w => !/[\/…]/.test(w)))].map(w => {
    const v = vocabByW.get(w), o = v && oppOf(v);
    const oppW = o ? o[0] : revOpp.get(w);
    const bad = new Set([w.toLowerCase(), ...(oppW ? [String(oppW).toLowerCase()] : [])]);
    return {w, wl: w.toLowerCase(), bad, re: new RegExp('(^|[\\s«(])(' + escRe(w) + ')(?=[\\s.,!?;:»)]|$)', 'i')};
  });
  P.sent.forEach(({it}, si) => {
    const sentLo = it[0].toLowerCase();
    wordSpecs.forEach(({w, bad, re}) => {
      const m = it[0].match(re); if(!m) return;
      const others = wordSpecs.filter(x => !bad.has(x.wl) && !sentLo.includes(x.wl)).map(x => x.w);
      if(others.length < 2) return;
      P.fill.push({k:'fill', id:`w${si}_${w}`, mk: () => ({k:'fill', it:[it[0].replace(re, (all, pre) => pre + '___'), [m[2], ...shuffle(others).slice(0,2).map(x => m[2][0] !== w[0] ? cap(x) : x)], it[1], it[2]], w})});
    });
  });
  return POOLS[key] = P;
}

function choose(L, arr, n){ return shuffle(arr).slice(0, n); }
function vocabStep(L, P){
  const w = P.vocab[Math.floor(Math.random()*P.vocab.length)];
  const kinds = ['mean','rev']; if(oppOf(w)) kinds.push('opp','opp');
  return {k: kinds[Math.floor(Math.random()*kinds.length)], it:w, pool:P.vocab};
}
/* One exercise from an earlier, mastered lesson, so old and new rules are told apart (interleaving). Its "Review the rule" opens that lesson. */
function mixStep(L){
  const i = lessons().indexOf(L), old = lessons().slice(0, i).filter(l => progOf(l.id)?.pass && !l.words).slice(-12);
  for(const l of shuffle(old)){
    const dr = drillsOf(l), cj = pools(l).conj, x = dr.length && (!cj.length || Math.random() < .6) ? shuffle(dr)[0] : cj.length ? {...shuffle(cj)[0], k:'conjw'} : null;
    if(x) return {...x, L:l, mix:true};
  }
  return null;
}
/* Word lessons: recognise every word first, then recall some of them, then use them in sentences. */
const singleSent = s => !/\s[—–]\s/.test(s);
const typeable = v => !/[\/…(]/.test(v[0]) && norm(v[0]).length > 1;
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
  const ls = lessons(), done = ls.filter(l => progOf(l.id)?.pass), mem = items[lang];
  let gl = ls.filter(l => isDue(l.id)).sort((a,b) => progOf(a.id).due - progOf(b.id).due).slice(0,2), its = dueItems();
  if(!gl.length && !its.length){
    gl = shuffle(done).slice(0,1);
    const rate = m => (m.m+1)/(m.n+2) - m.b/20;
    its = shuffle([...itemIndex().values()].filter(x => mem[x.key]).map(x => ({...x, m:mem[x.key]}))).sort((a,b) => rate(b.m)-rate(a.m));
  }
  const steps = shuffle([...gl.flatMap(grammarSteps), ...its.slice(0, 16 - gl.length*3).map(itemStep).filter(Boolean)]);
  if(!steps.length) return home();
  if(hasAudio() && progOf(lang==='fr' ? 'fr-nombres2' : 'nl-getallen2')?.pass) steps.push(numStep(shuffle(progOf(lang==='fr' ? 'fr-heure' : 'nl-tijd')?.pass ? ['n100','eur','time'] : ['n100','eur'])[0]));
  if(stageNow() > 0) steps.push(...qaPick(2));                     // every review also trains answering a question you only hear
  run = {mode:'review', ls:gl, steps, i:0, ok:0, n:0, seen:new Set(), gr:{}, missed:[], wrong:[]};
  step();
}

function step(){
  $('seg').classList.add('hide');
  PLAN = new Map(); stopPlay();
  const s = run.steps[run.i];
  const ratio = run.steps.length ? (run.i/run.steps.length).toFixed(4) : 0;
  app.innerHTML = `<div class="wrap">
    <div class="ptop"><button class="back" id="quit" aria-label="Close">${CLOSE}</button><div class="bar"><i style="transform:scaleX(${ratio})"></i></div><button class="rulebtn" id="rb">${ui('Rules','Regras')}</button></div>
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
  if(!fb) return;
  if(!s.again){
    run.n++; if(ok) run.ok++; else run.wrong && s.k!=='match' && s.k!=='say' && run.wrong.push(s);
    if(s.gl){ const g = run.gr[s.gl] || (run.gr[s.gl] = {ok:0, n:0}); g.n++; if(ok) g.ok++; }
    const key = stepKey(s), right = s.keyOk ?? ok;
    remember(key, right, {row: s.i, soft: s.soft || (s.k==='say' && !ok)});
    if(!right && key && run.missed && s.k!=='say') run.missed.push(key);
  }
  if(!ok) askAgain(s);
  const spoken = ok && canAutoSay(extraSay);
  if(!spoken) sfx(ok ? 'ok' : 'bad');
  fb.className = 'fb ' + (ok?'good':'bad');
  fb.innerHTML = `<div class="msg">${ok?ui('Correct','Certo'):ui('Not quite','Não é bem assim')}</div>${html?`<div class="why">${html}</div>`:''}
    <div class="fbb">${ok || !s.L?'':`<button id="fr">${s.L.words ? ui('See the words','Ver as palavras') : ui('Review the rule','Rever a regra')}</button>`}<button class="pri" id="cont">${ui('Continue','Continuar')}</button></div>`;
  bindSay(fb);
  if(spoken){
    const btn = [...fb.querySelectorAll('[data-say]')].find(b => b.dataset.say === extraSay) || fb.querySelector('[data-say]');
    autoSay(extraSay, btn);
  }
  $('fr') && ($('fr').onclick = () => ruleSheet(s.L));
  $('cont').onclick = next;
  $('cont').focus({preventScroll:true});
}
function next(){ run.i++; run.i < run.steps.length ? step() : result(); }

// feedback building blocks
const fl = (label, content) => `<div class="fl"><span>${label}</span>${content}</div>`;
const sent = (t, it) => `<span class="sline"><span><b>${esc(t)}</b>${it && tr(it) ? `<i> · ${esc(tr(it))}</i>` : ''}</span><button type="button" class="spk sm" data-say="${esc(t)}" aria-label="Listen">${SPK}</button></span>`;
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
  return `<span class="sline"><span><b>${html}</b>${it && tr(it) ? `<i> · ${esc(tr(it))}</i>` : ''}</span><button type="button" class="spk sm" data-say="${esc(target)}" aria-label="Listen">${SPK}</button></span>`;
}
/* "My answer means the same": the app can't know every right answer, so the learner may take a typed sentence out of the score. */
function appealButton(s){
  const c = $('cont'); if(!c) return;
  const b = document.createElement('button'); b.id = 'appeal'; b.textContent = ui('My answer means the same', 'A minha resposta diz o mesmo');
  c.before(b);
  b.onclick = () => { if(!s.again){ run.n--; run.wrong && run.wrong.pop(); } const k = run.steps.findIndex((x, i) => i > run.i && x.from === s); if(k > 0) run.steps.splice(k, 1); next(); };
}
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

/* ---------- INDIVIDUAL EXERCISES ---------- */
function doMatch(s, el){
  const v = s.v, right = shuffle(v.map((x,i)=>i));
  let sel = null, left = v.length, miss = 0;
  el.innerHTML = `<div class="kind">${ui('Match the pairs','Faz os pares')}</div><div class="prompt">${ui('Tap a word, then its meaning','Toca numa palavra e depois no significado')}</div><div class="sub"></div>
   <div class="mt"><div>${v.map((x,i)=>`<button data-s="a" data-i="${i}">${esc(x[0])}</button>`).join('')}</div><div>${right.map(i=>`<button data-s="b" data-i="${i}">${esc(trOr(v[i]))}</button>`).join('')}</div></div>`;
  el.querySelectorAll('.mt button').forEach(b => b.onclick = () => {
    if(b.classList.contains('done')) return;
    if(!sel || sel.dataset.s === b.dataset.s){ sel && sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
    if(sel.dataset.i === b.dataset.i){
      [sel,b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); setTimeout(()=>{ x.classList.remove('ok'); x.classList.add('done'); }, 350); });
      left--; sel = null;
      if(left) sfx('tap');
      if(!left) setTimeout(() => { if(!el.isConnected) return; feedback(miss<=1, (miss ? `${miss} ${ui('mismatch(es). The pairs:','erro(s). Os pares:')}` : ui('All pairs matched. The pairs:','Todos os pares certos:')) + `<div class="pairs">${v.map(x=>`<span><b>${esc(x[0])}</b> = ${esc(trOr(x))}</span>`).join('')}</div>`); }, 400);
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
function typed(el, s, kind, prompt, sub, extra){
  const target = s.it[0];
  el.innerHTML = `<div class="kind">${kind}</div><div class="prompt">${prompt}</div><div class="sub">${sub}</div>${extra||''}
   <form id="wf"><input class="winp" id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Type here','Escreve aqui')}">
   ${s.k==='write' || s.k==='drill' ? `<div class="hintbox"><button type="button" id="hint">${ui('Show the words','Mostrar palavras')}</button><div id="hw" class="hw hide">${shuffle(target.split(' ').map(w => w.replace(/[.,!?;:]$/,'')).filter(Boolean)).map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>` : ''}
   <div style="margin-top:16px"><button class="pri" id="chk">${ui('Check','Verificar')}</button></div></form>`;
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
function doWrite(s, el){ typed(el, s, ui('Write it','Escreve'), esc(trOr(s.it)), ui('Write this sentence in ','Escreve esta frase em ')+langName()); }
function doDict(s, el){
  typed(el, s, ui('Listen and write','Ouve e escreve'), ui('Type what you hear','Escreve o que ouves'), ui('Tap play as often as you need','Carrega no play as vezes que precisares'),
    `<div class="row2"><button type="button" class="spk big" id="pl" aria-label="Play">${SPK}</button><button type="button" id="pls">${ui('Slower','Mais devagar')}</button></div>`);
  $('pl').onclick = () => playBtn($('pl'), s.it[0]); $('pls').onclick = () => say(s.it[0], .6);
  autoSay(s.it[0], $('pl'));
}
function doSay(s, el){
  const target = s.it[0];
  el.innerHTML = `<div class="kind">${ui('Speak','Fala')}</div><div class="prompt">${esc(trOr(s.it))}</div>
   <div class="sub">${ui('Say this sentence out loud in ','Diz esta frase em voz alta em ')+langName()}</div>
   <textarea class="winp" id="sv" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('What you say appears here','O que disseres aparece aqui')}"></textarea>
   <div class="hintbox"><button type="button" id="hint">${ui('Show the words','Mostrar palavras')}</button><div id="hw" class="hw hide">${shuffle(target.split(' ').map(w => w.replace(/[.,!?;:]$/,'')).filter(Boolean)).map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>
   <div class="row2" style="margin-top:12px">${micHTML()}<button type="button" id="hear">${ui('Hear a model first','Ouvir um modelo primeiro')}</button></div>
   ${micNote()}
   <div style="margin-top:16px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Check my speaking','Verificar a minha fala')}</button><button id="skip">${ui("I can't speak right now",'Agora não posso falar')}</button></div>`;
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
    feedback(ok, fl(ui('Words recognised','Palavras reconhecidas'), `<b>${hits}/${total}</b>`) + fl(ui('Target (missed words marked)','Objetivo (palavras em falta marcadas)'), `<span class="sline"><span>${marked}${tr(s.it)?`<i> · ${esc(tr(s.it))}</i>`:''}</span><button type="button" class="spk sm" data-say="${esc(target)}" aria-label="Listen">${SPK}</button></span>`) + fl(ui('We heard','Ouvimos'), esc(got)) + (ok ? '' : `<div class="fl">${ui('Listen to the model, then try saying it again slowly.','Ouve o modelo e volta a dizer devagar.')}</div>`), target);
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
function doTF(s, el){
  const [st, a, wen, wpt] = s.it, why = trl==='pt' ? wpt : wen;
  const sub = s.tr && trl !== 'off' && tr(s.tr) ? `${esc(tr(s.tr))} · ${ui('Is this sentence correct?','Esta frase está correta?')}` : ui('Is this sentence correct?','Esta frase está correta?');
  el.innerHTML = `<div class="kind">${ui('Correct or not?','Correta ou errada?')}</div><div class="prompt">${esc(st)}</div><div class="sub">${sub}</div>
   <div class="tfb"><button data-v="1">${ui('Correct','Correta')}</button><button data-v="0">${ui('Incorrect','Errada')}</button></div>`;
  el.querySelectorAll('.tfb button').forEach(b => b.onclick = () => {
    if($('fb').innerHTML) return;
    const ok = (b.dataset.v==='1') === a;
    el.querySelectorAll('.tfb button').forEach(x => x.classList.add((x.dataset.v==='1')===a ? 'ok' : (x===b ? 'no' : 'off')));
    let html = fl(ui('Answer','Resposta'), `<b>${a ? ui('This sentence is correct.','Esta frase está correta.') : ui('This sentence has a mistake.','Esta frase tem um erro.')}</b>`) + fl(ui('Why','Porquê'), esc(why));
    const sayText = s.tr ? s.tr[0] : (a && clipFor(st) ? st : null);
    if(s.tr) html += fl(ui('Correct sentence','Frase correta'), sent(s.tr[0], s.tr));
    else if(sayText) html += fl(ui('Sentence','Frase'), sent(sayText));
    if(!ok) html = fl(ui('You said','Disseste'), b.dataset.v==='1' ? ui('correct','correta') : ui('incorrect','errada')) + html;
    feedback(ok, html, sayText);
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
    ch => fl(ui('You chose','Escolheste'), `${esc(trOr(ch))} = <b>${esc(ch[0])}</b>`), fl(ui('Answer','Resposta'), sent(s.it[0], s.it)), s.it[0]);
}
function doHear(s, el){
  const pool = shuffle((s.pool || s.L.v).filter(v => v[0] !== s.it[0] && trOr(v) !== trOr(s.it))).slice(0,3), opts = shuffle([s.it, ...pool]);
  choiceStep(el, s, ui('Listen','Ouve'), ui('What do you hear?','O que ouves?'), `<button type="button" class="spk big" id="pl" aria-label="Play">${SPK}</button>`, s.it, opts, o => trOr(o),
    ch => fl(ui('You chose','Escolheste'), `${esc(trOr(ch))} = <b>${esc(ch[0])}</b>`), fl(ui('You heard','Ouviste'), sent(s.it[0], s.it)), s.it[0]);
  $('pl').onclick = () => playBtn($('pl'), s.it[0]);
  autoSay(s.it[0], $('pl'));
}
function doWtype(s, el){
  const v = s.it, w = v[0];
  el.innerHTML = `<div class="kind">${ui('From memory','De memória')}</div><div class="prompt">${esc(trOr(v))}</div><div class="sub">${ui('Write it in ','Escreve em ')+langName()}${artOf(w) ? ui(', with its article',', com o artigo') : ''}</div>
   <form id="wf"><input class="winp" id="win" placeholder="${ui('Type here','Escreve aqui')}">
   <div class="hintbox"><button type="button" id="hint">${ui('Show the first letters','Mostrar as primeiras letras')}</button><div id="hw" class="hw hide"><span>${esc((artOf(w) ? w.slice(0, w.length - bare(w).length) : '') + bare(w).slice(0, bare(w).length > 4 ? 2 : 1))}…</span></div></div>
   <div style="margin-top:16px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Check','Verificar')}</button><button type="button" id="dunno">${ui("I don't remember",'Não me lembro')}</button></div></form>`;
  $('hint').onclick = () => { $('hw').classList.remove('hide'); $('hint').classList.add('hide'); s.soft = true; };
  const done = got => {
    if($('fb').innerHTML) return;
    const r = got ? gradeWord(got, v) : {ok:false};
    let html = '';
    const cands = !r.ok && got && !r.art ? wordCandidates(got) : [];
    const vMean = cands.length ? new Set(meanings(v)) : null;
    const syn = !r.ok && got && !r.art && (isEquivWord(got, v) || cands.some(x => x.v[0] !== w && gradeWord(got, x.v).ok && meanings(x.v).some(m => vMean.has(m))));
    if(syn){ html = `<div class="fl"><span>${ui('Also right','Também está certo')}</span>${ui('That is a valid way to say it. This card also teaches:','Essa também é uma forma certa de dizer. Este cartão também ensina:')}</div>`; }
    else if(r.ok && r.noArt){ s.soft = true; html = `<div class="fl"><span>${ui('Remember the article','Lembra-te do artigo')}</span>${r.typedArt==='een' ? md(ui(`*Een* doesn't show whether it is *de* or *het*: learn it with *${artOf(w)}*. This word comes back tomorrow.`,`*Een* não mostra se é *de* ou *het*: aprende-a com *${artOf(w)}*. Esta palavra volta amanhã.`)) : md(ui(`Learn the noun together with *${artOf(w)}*. This word comes back tomorrow.`,`Aprende o nome juntamente com *${artOf(w)}*. Esta palavra volta amanhã.`))}</div>`; }
    else if(r.ok && r.g===1) html = `<div class="fl"><span>${ui('Almost','Quase')}</span>${ui('Only accents or apostrophes differ. Look closely:','Só diferem acentos ou apóstrofos. Repara:')}</div>`;
    else if(!r.ok && got){
      html = fl(ui('You wrote','Escreveste'), `<b>${esc(got)}</b>`);
      const other = !r.art && cands.find(x => gradeWord(got, x.v).ok);
      if(r.art) html += fl(ui('Why','Porquê'), ui(`The word is right, but its article is <b>${esc(artOf(w))}</b>, not <b>${esc(r.art)}</b>.`,`A palavra está certa, mas o artigo é <b>${esc(artOf(w))}</b>, não <b>${esc(r.art)}</b>.`));
      else if(other) html += fl(ui('Why','Porquê'), `<b>${esc(other.v[0])}</b> = ${esc(trOr(other.v))}`);
      else if(lev(norm(bare(got)), norm(bare(w))) <= 2) html += fl(ui('Why','Porquê'), ui('Very close: compare the spelling letter by letter.','Muito perto: compara a ortografia letra a letra.'));
    }
    const ex = !r.ok && !syn && examplesFor(w)[0];
    $('win').disabled = true; $('chk').classList.add('hide'); $('dunno').classList.add('hide');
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
    ch => fl(ui('You chose','Escolheste'), `<b>${esc(ch[0])}</b> = ${esc(trOr(ch))}`), fl(ui('Pair','Par'), `<span class="sline"><span><b>${esc(s.it[0])}</b> (${esc(trOr(s.it))}) ≠ <b>${esc(o[0])}</b> (${esc(trOr(o))})</span><button type="button" class="spk sm" data-say="${esc(o[0])}" aria-label="Listen">${SPK}</button></span>`), o[0]);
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
    fl(ui('Answer','Resposta'), `<b>${esc(withSubj(subjAt(s.i, s.t.f[s.i][0])[0], s.t.f[s.i][0]))}</b>`) + tableHL(s.t, s.i));
  el.querySelectorAll('.opts button').forEach(b => b.addEventListener('click', () => { const ch = opts[+b.dataset.i]; $('bl').textContent = ch===right ? right+' ✓' : ch+' ✗'; $('bl').classList.add(ch===right?'okb':'nob'); }));
}
function doConjW(s, el){
  const h = conjHead(s), right = s.t.f[s.i][0];
  el.innerHTML = `<div class="kind">${h.kind} · ${ui('write it','escreve')}</div><div class="prompt">${h.prompt}</div><div class="sub">${h.sub}</div>
   <form id="wf"><input class="winp" id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Type the verb form','Escreve a forma do verbo')}">
   <div style="margin-top:16px"><button class="pri" id="chk">${ui('Check','Verificar')}</button></div></form>`;
  $('wf').onsubmit = e => {
    e.preventDefault(); if($('fb').innerHTML || !$('win').value.trim()) return;
    const got = $('win').value.trim(), g = Math.max(...s.mine.map(v => grade(got, v)));
    $('win').disabled = true; $('chk').classList.add('hide');
    $('bl').textContent = g ? right+' ✓' : got+' ✗'; $('bl').classList.add(g?'okb':'nob');
    const info = subjFor(s.t, got);
    feedback(g>0, (g===1 ? `<div class="fl"><span>${ui('Almost','Quase')}</span>${ui('Check the accents.','Verifica os acentos.')}</div>` : '')
      + (g===0 ? fl(ui('You wrote','Escreveste'), `<b>${esc(got)}</b>${info.length ? ' — '+ui('that is the form for ','essa é a forma de ')+esc(info.join(', ')) : ''}`) : '')
      + fl(ui('Answer','Resposta'), `<b>${esc(withSubj(subjAt(s.i, right)[0], right))}</b>`) + tableHL(s.t, s.i));
  };
}
function doRead(s, el){
  const r = s.it, ear = hasAudio() && (pathOf(s.L)?.si ?? 0) > 0;
  el.innerHTML = `<div class="kind">${ui('Final test · listening and reading','Teste final · ouvir e ler')}</div><div class="prompt">${ear ? ui(`Listen, read, then answer in ${langName()} with a short sentence`,`Ouve, lê e responde em ${langName()} com uma frase curta`) : ui(`Read, then answer in ${langName()} with a short sentence`,`Lê e responde em ${langName()} com uma frase curta`)}</div>
   <div class="sub">${ui(`Get ${passMark(r.q.length)} of ${r.q.length} right to master this lesson`,`Acerta ${passMark(r.q.length)} de ${r.q.length} para dominar esta lição`)}</div>
   <div class="text"><div class="thd"><span>${ui('Text','Texto')}</span><button class="spk" id="rs" aria-label="Listen">${SPK}</button></div>${ear ? `<div id="lf"><p>${ui('Listen first, without reading. What is it about?','Ouve primeiro, sem ler. De que se trata?')}</p><button type="button" id="showt">${ui('Show the text','Mostrar o texto')}</button></div>` : ''}<div id="rt" class="${ear?'hide':''}">${dialogueHTML(r.t, lang)}</div></div>
   ${trl!=='off' ? `<button class="trbtn" id="trb">${ui('Show translation','Mostrar tradução')}</button><div class="trtext text hide" id="trt">${dialogueHTML(trl==='pt'?r.pt:r.en, trl, SPEECH.isScript(r.t))}</div>` : ''}
   <form class="qs" id="qs">${r.q.map((q,i)=>`<div><label for="q${i}">${esc(q[0])}${trl!=='off'?`<small>${esc(trl==='pt'?q[2]:q[1])}</small>`:''}</label><input id="q${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ui('Answer in ','Responde em ')+langName()}"><div class="r" id="r${i}"></div></div>`).join('')}
   <button class="pri" id="chk" disabled>${ui('Check answers','Verificar respostas')}</button></form>`;
  PLAN = new Map([[r.t, SPEECH.parts(r.t)]]);                      // a dialogue is read by its people, not by one voice
  $('rs').onclick = () => say(r.t);
  $('showt') && ($('showt').onclick = () => { $('lf').remove(); $('rt').classList.remove('hide'); });
  $('trb') && ($('trb').onclick = () => { const t=$('trt'); t.classList.toggle('hide'); $('trb').textContent = t.classList.contains('hide') ? ui('Show translation','Mostrar tradução') : ui('Hide translation','Esconder tradução'); });
  const inputs = r.q.map((_, i) => $('q'+i));
  const syncChk = () => { $('chk').disabled = inputs.some(x => !x.value.trim()); };
  inputs.forEach((inp, i) => {
    inp.addEventListener('input', syncChk);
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
    if($('trb')){ $('trb').classList.remove('hide'); if(!pass) $('trt').classList.remove('hide'); }
    fb.className = 'fb ' + (pass?'good':'bad');
    fb.innerHTML = `<div class="msg">${got}/${r.q.length} ${ui('on the reading test','no teste de leitura')}</div>${pass?'':`<div class="why">${ui('The translation is now shown under the text: compare it with each question to see where the answer was.','A tradução aparece agora por baixo do texto: compara-a com cada pergunta para ver onde estava a resposta.')}</div>`}<div class="fbb"><button class="pri" id="cont">${ui('See result','Ver resultado')}</button></div>`;
    $('cont').onclick = result;
  };
  $('qs').onsubmit = e => {
    e.preventDefault();
    if(run.final) return;
    const empty = inputs.find(x => !x.value.trim());
    if(empty){ empty.focus(); toast(ui('Answer every question first.','Responde primeiro a todas as perguntas.')); return; }
    let got = 0;
    r.q.forEach((q,i) => {
      const m = answerMatch($('q'+i).value, q[3], {q: q[0], text: r.t}), ok = !!(m && !m.tooLong);
      if(ok) got++;
      $('q'+i).disabled = true;
      const accepted = [...new Set(q[3])].join(' / ');
      const sample = q[4] || accepted;
      const sug = sample ? ` <span class="spellfix">· ${ui('Suggested','Sugestão')}: <b>${esc(sample)}</b></span>` : '';
      $('r'+i).innerHTML = ok
        ? `<span class="fok">✓ ${ui('Correct','Certo')}</span>${m.fix ? ` <span class="spellfix">· ${ui('spelling','escreve-se')}: <b>${esc(m.fix)}</b></span>` : ''}${sug}`
        : m && m.tooLong
          ? `<span class="fno">✗ ${ui('Keep it short — one short sentence','Responde de forma curta — uma frase curta')}</span>${sug}`
          : `<span class="fno">✗ ${ui('Suggested','Sugestão')}: ${esc(sample)}</span><button type="button" class="trbtn" data-ap="${i}">${ui('My answer means the same','A minha resposta diz o mesmo')}</button>`;
    });
    $('showt') && $('showt').onclick();
    run.final = {got, n:r.q.length};
    $('chk').classList.add('hide');
    $('qs').querySelectorAll('button[data-ap]').forEach(b => b.onclick = () => {
      const i = +b.dataset.ap;
      const q = r.q[i], sample = q[4] || [...new Set(q[3])].join(' / ');
      const sug = sample ? ` <span class="spellfix">· ${ui('Suggested','Sugestão')}: <b>${esc(sample)}</b></span>` : '';
      $('r'+i).innerHTML = `<span class="fok">✓ ${ui('Accepted','Aceite')}</span>${sug}`;
      run.final.got++;
      renderFinal(true);
    });
    renderFinal(true);
  };
}

/* ---------- DRILLS, NUMBERS, FREE PRODUCTION, QUICK ANSWERS, PAIRS ---------- */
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
const NUMFOR = {'fr-nombres':['n20'], 'nl-getallen':['n20'], 'fr-nombres2':['n100','eur'], 'nl-getallen2':['n100','eur'], 'fr-heure':['time'], 'nl-tijd':['time']};
const numStep = (kind, L) => { const list = NUMS[lang][kind]; return {k:'num', num:list[Math.floor(Math.random() * list.length)], kind, L}; };
function doNum(s, el){
  const [text, want] = s.num, time = s.kind === 'time', eur = s.kind === 'eur';
  el.innerHTML = `<div class="kind">${ui('Numbers by ear', 'Números de ouvido')}</div><div class="prompt">${time ? ui('What time do you hear?', 'Que horas ouves?') : eur ? ui('What price do you hear?', 'Que preço ouves?') : ui('What number do you hear?', 'Que número ouves?')}</div>
    <div class="sub">${ui('Type digits only, not words', 'Escreve só algarismos, não por extenso')}${time ? ' (e.g. 8:30)' : eur ? ' (e.g. 12,50)' : ' (e.g. 42)'}</div>
    <div class="row2"><button type="button" class="spk big" id="pl" aria-label="Play">${SPK}</button><button type="button" id="pls">${ui('Slower', 'Mais devagar')}</button></div>
    <form id="wf"><input class="winp" id="win" inputmode="decimal" placeholder="${time ? '8:30' : eur ? '12,50' : ui('e.g. 42', 'ex.: 42')}"><div style="margin-top:16px"><button class="pri" id="chk">${ui('Check', 'Verificar')}</button></div></form>`;
  $('pl').onclick = () => playBtn($('pl'), text); $('pls').onclick = () => say(text, .6);
  autoSay(text, $('pl'));
  $('wf').onsubmit = e => {
    e.preventDefault(); const got = $('win').value.trim(); if($('fb').innerHTML || !got) return;
    $('win').disabled = true; $('chk').classList.add('hide');
    const g = digitsOf(got), w = digitsOf(want), ok = g === w || (eur && /00$/.test(w) && g === w.slice(0, -2)) || (time && /00$/.test(w) && g === w.slice(0, -2));
    feedback(ok, (ok ? '' : fl(ui('You wrote', 'Escreveste'), esc(got))) + fl(ui('You heard', 'Ouviste'), sent(text, [text, want, want])), text);
  };
}
const ownStep = L => { const v = shuffle(lessonVocab(L).filter(v => !/[…/]/.test(v[0]))).slice(0, 4); return v.length ? {k:'own', words:v, L} : null; };
function doOwn(s, el){
  const mine = shuffle(pools(s.L).sent.filter(x => x.own && x.it[1])).slice(0, 2);
  el.innerHTML = `<div class="kind">${ui('Your turn', 'É a tua vez')}</div><div class="prompt">${ui('Say something true about your life', 'Diz uma coisa verdadeira sobre a tua vida')}</div>
    <div class="sub">${ui('One short sentence with one of these words. It is not marked.', 'Uma frase curta com uma destas palavras. Não conta para a nota.')}</div>
    <div class="hw">${s.words.map(v => `<span>${esc(v[0])}${tr(v) ? ` <small>${esc(tr(v))}</small>` : ''}</span>`).join('')}</div>
    <textarea class="winp" id="sv" rows="2" placeholder="${ui('Speak or type', 'Fala ou escreve')}"></textarea>
    <div class="row2" style="margin-top:12px">${micHTML()}</div>${micNote()}
    <div style="margin-top:16px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Done', 'Já está')}</button><button id="skip">${ui('Skip', 'Saltar')}</button></div>`;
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
    <div style="margin-top:16px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Compare with a model', 'Comparar com um modelo')}</button><button id="skip">${ui('Skip', 'Saltar')}</button></div>`;
  $('skip').onclick = next;
  $('chk').onclick = () => {
    const got = $('sv').value.trim(); if(!got || $('fb').innerHTML) return;
    $('sv').disabled = true; $('chk').classList.add('hide'); $('skip').classList.add('hide');
    plainDone(fl(ui('One good message', 'Uma boa mensagem'), sent(w.model[0], w.model)) + `<div class="fl"><span>${ui('Does yours say all this?', 'A tua diz tudo isto?')}</span>${w.points.map(p => `<label class="slow"><input type="checkbox"> ${esc(pick(p))}</label>`).join('<br>')}</div><div id="cf"></div>`);
    claudeFix($('cf'), got, w.task[0]);
  };
}
function doQA(s, el){
  const {q, a, need} = s.qa; let helped = false;
  el.innerHTML = `<div class="kind">${ui('Quick answer', 'Resposta rápida')}</div><div class="prompt">${ui('Listen and answer', 'Ouve e responde')}</div>
    <div class="sub">${ui('A short answer is fine. Use your own details.', 'Uma resposta curta chega. Usa os teus dados.')}</div>
    <div class="row2"><button type="button" class="spk big" id="pl" aria-label="Play">${SPK}</button><button type="button" id="pls">${ui('Slower', 'Mais devagar')}</button><button type="button" id="qt">${ui('Show the text', 'Mostrar o texto')}</button></div>
    <div class="cue hide" id="qx"><b>${esc(q[0])}</b>${tr(q) ? `<small>${esc(tr(q))}</small>` : ''}</div>
    <form id="wf"><input class="winp" id="win" placeholder="${ui('Speak or type your answer', 'Fala ou escreve a resposta')}">
    <div class="row2" style="margin-top:12px">${micHTML()}</div>${run.i === 0 ? micNote() : ''}
    <div style="margin-top:16px;display:grid;gap:8px"><button class="pri" id="chk">${ui('Answer', 'Responder')}</button><button type="button" id="dunno">${ui("I don't know what to say", 'Não sei o que dizer')}</button></div></form>`;
  bindMic($('win'), $('mic'), a[0]);
  $('pl').onclick = () => playBtn($('pl'), q[0]); $('pls').onclick = () => say(q[0], .7);
  autoSay(q[0], $('pl'));
  $('qt').onclick = () => { helped = true; $('qx').classList.remove('hide'); $('qt').classList.add('hide'); };
  const done = got => {
    if($('fb').innerHTML) return;
    $('win').disabled = true; $('chk').classList.add('hide'); $('dunno').classList.add('hide');
    const miss = !got ? [''] : need ? roleCheck(got, need) : [], ok = !miss.length;
    const m = qaMem(), x = m[q[0]] || (m[q[0]] = {b:0, d:0});
    if(!s.again && x.d <= Date.now()){ x.b = ok && !helped ? Math.min(x.b + 1, GAPS.length - 1) : Math.max(1, x.b - 1); x.d = dueIn(GAPS[x.b]); save('extra'); }
    feedback(ok, fl(ui('The question', 'A pergunta'), sent(q[0], q)) + (got ? fl(ui('You said', 'Disseste'), esc(got)) : '') + (got && miss.length ? fl(ui('Use', 'Usa'), miss.map(w => `<b>${esc(w)}</b>`).join(', ')) : '') + fl(ok ? ui('You can also say', 'Também podes dizer') : ui('One good answer', 'Uma boa resposta'), sent(a[0], a)), a[0]);
    if(got && miss.length) appealButton(s);
  };
  $('wf').onsubmit = e => { e.preventDefault(); const got = $('win').value.trim(); if(got) done(got); };
  $('dunno').onclick = () => done('');
}
function doPair(s, el){
  const [a, b] = s.p, w = s.p[s.right];
  choiceStep(el, s, ui('Listen', 'Ouve'), ui('Which one do you hear?', 'Qual é que ouves?'), `<button type="button" class="spk big" id="pl" aria-label="Play">${SPK}</button>`, w, [a, b], x => x[0],
    ch => fl(ui('You chose', 'Escolheste'), sent(ch[0], ch)), fl(ui('You heard', 'Ouviste'), sent(w[0], w)), w[0]);
  $('pl').onclick = () => playBtn($('pl'), w[0]);
  autoSay(w[0], $('pl'));
}

/* ---------- RESULTS ---------- */
const againSteps = wrong => wrong.map(s => { const n = {...s, again:0}; ['keyOk', 'soft', 'bad', 'from'].forEach(k => delete n[k]); return n; });
function practiseMissed(L, wrong){ run = {mode:'fix', L, steps:againSteps(wrong), i:0, ok:0, n:0, seen:new Set(), wrong:[]}; step(); }
function result(){
  if(run.mode!=='lesson' && run.mode!=='review') return resultMore();
  clearMic();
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
    $('again') && ($('again').onclick = () => notes(L, L.words || L.g ? 0 : 1));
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
  $('hm').onclick = home;
  window.scrollTo(0,0);
}
function resultMore(){
  clearMic();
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
    const S = run.S; setExtra(S.id, {done: good || extra[lang][S.id]?.done ? 1 : 0, best:Math.max(extra[lang][S.id]?.best || 0, ok), n});
    page(good ? ui('Good ear', 'Bom ouvido') : ui('Listen a little more', 'Ouve um pouco mais'), good ? ui('Come back in a few days: the ear needs repetition.', 'Volta daqui a uns dias: o ouvido precisa de repetição.') : ui('Read the tips again, repeat each word out loud, then try once more.', 'Relê as dicas, repete cada palavra em voz alta e tenta outra vez.'), [['rp', ui('Do it again', 'Fazer outra vez'), !good]]);
    $('rp').onclick = () => soundPage(S);
  } else if(mode === 'check'){
    const C = run.C, was = extra[lang][C.id], c = cando(C.st); setExtra(C.id, {done: good || was?.done ? 1 : 0, best:Math.max(was?.best || 0, pct)});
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
