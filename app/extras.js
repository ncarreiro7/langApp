/* Stage extras: stories, role-plays, interactive Belgian forms, quick answers, sound training, and checkpoints. */
const EAR = ICON('M12 1a9 9 0 0 0-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2a7 7 0 0 1 14 0v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 0 0-9-9z');
const CHATI = ICON('M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z');
const FORMI = ICON('M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z');
const TARGET = ICON('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z');

// Optional activities of a stage, in this order: sound training, stories & documents, role-plays, forms, the checkpoint.
const EXTRA_CACHE = {};
function extrasIndex(){
  const ck = lang + '|' + trl;
  if(EXTRA_CACHE[ck]) return EXTRA_CACHE[ck];
  const all = [
    ...(typeof SOUNDS!=='undefined' && SOUNDS[lang] || []),
    ...(typeof STORIES!=='undefined' && STORIES[lang] || []),
    ...(typeof ROLES!=='undefined' && ROLES[lang] || []),
    ...(typeof FORMS!=='undefined' && FORMS[lang] || []),
    ...(typeof PATH!=='undefined' && PATH[lang] || []).map((_, i) => checkOf(i))
  ];
  const byStage = new Map(), byId = new Map();
  for(const x of all){
    byId.set(x.id, x);
    const list = byStage.get(x.st);
    if(list) list.push(x); else byStage.set(x.st, [x]);
  }
  return EXTRA_CACHE[ck] = {all, byStage, byId};
}
const allExtras = () => extrasIndex().all;
const extrasOf = si => extrasIndex().byStage.get(si) || [];
const extraById = id => extrasIndex().byId.get(id);
const extraKind = x => x.check ? ui('Test','Teste') : x.form ? ui('Form','Formulário') : x.pairs ? ui('Sounds','Sons') : isRole(x) ? ui('Role-play','Encenação') : x.doc ? ui('Document','Documento') : ui('Story','História');
const extraIcon = x => x.check ? TARGET : x.form ? FORMI : isRole(x) ? CHATI : EAR;
const isRole = x => !!x.turns;
const openExtra = x => x.check ? checkPage(x) : x.form ? formPage(x) : x.pairs ? soundPage(x) : isRole(x) ? roleIntro(x) : storyPage(x);
const stageOf = si => typeof PATH!=='undefined' && PATH[lang] ? PATH[lang][si] : null;
const stageDone = si => { const s = stageOf(si); return !!s && s[2].every(id => progOf(id)?.pass); };
const nextExtra = () => { const n = stageOf(0) ? PATH[lang].length : 0; for(let i=0;i<n;i++) if(stageDone(i)){ const x = extrasOf(i).find(x => !extra[lang][x.id]?.done); if(x) return x; } return null; };
const extraTag = x => `${extraKind(x)} · ${x.st+1}. ${ui(stageOf(x.st)[0], stageOf(x.st)[1])}`;
const earlyNote = x => stageDone(x.st) ? '' : `<div class="hint">${ui('This uses the words of the whole stage. It is easiest after its lessons.','Isto usa as palavras de toda a etapa. É mais fácil depois das lições dela.')}</div>`;
function setExtra(id, o){ extra[lang][id] = {...extra[lang][id], ...o}; markDay(); }

/* ---------- STORIES ---------- */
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

/* ---------- ROLE-PLAYS ---------- */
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
  stopPlay();
  const fast = round===2, rate = fast ? 1.1 : .9, unaided = new Set(R.turns.keys());
  app.innerHTML = `<div class="wrap notes">${topBar(`${esc(R.t)} · ${ui('round','ronda')} ${round}/2`)}<div class="chat" id="chat"></div><div id="turn"></div></div>`;
  $('bk').onclick = () => { stopPlay(); home(); };
  const chat = $('chat');
  const bub = (cls, html) => { const d = document.createElement('div'); d.className = 'bub '+cls; d.innerHTML = html; chat.appendChild(d); bindSay(d); return d; };
  function turn(i){
    clearMic();
    if(i >= R.turns.length) return end();
    const T = R.turns[i], model = T.model;
    const words = `<span>${esc(T.say[0])}</span>`, trs = tr(T.say) ? `<small>${esc(tr(T.say))}</small>` : '';
    const them = bub('them', fast ? `<div class="bt"><span class="dots">${ui('Listen…','Ouve…')}</span>${spkBtn(T.say[0])}</div><button class="trbtn show">${ui('Show the text','Mostrar o texto')}</button>` : `<div class="bt">${words}${spkBtn(T.say[0])}</div>${trs}`);
    const show = them.querySelector('.show');
    if(show) show.onclick = () => { unaided.delete(i); them.querySelector('.dots').outerHTML = words; show.remove(); them.insertAdjacentHTML('beforeend', trs); };
    say(T.say[0], rate);
    $('turn').innerHTML = `<div class="kind">${ui('Your turn','É a tua vez')}</div><div class="task">${esc(pick(T.task))}</div>
      <form id="rf"><input class="winp" id="ra" autocomplete="off" placeholder="${ui('Speak or type your answer','Fala ou escreve a resposta')}">
      <div class="row2" style="margin-top:12px">${micHTML()}<button type="button" class="micbtn plain" id="sm">${ui('Show an answer','Mostrar uma resposta')}</button></div>${i===0 && round===1 ? micNote() : ''}
      <button class="pri" id="chk" style="margin-top:12px">${ui('Answer','Responder')}</button></form><div id="rr"></div>`;
    bindMic($('ra'), $('mic'), model[0]);
    const go = label => { $('rr').insertAdjacentHTML('beforeend', `<div class="fbb"><button class="pri" id="cont">${label || (i+1 < R.turns.length ? ui('Continue','Continuar') : ui('Finish the round','Terminar a ronda'))}</button></div>`); $('cont').onclick = () => turn(i+1); $('cont').focus({preventScroll:true}); bindSay($('rr')); $('rr').scrollIntoView({block:'nearest', behavior:'smooth'}); };
    const lock = () => { $('rf').classList.add('hide'); clearMic(); };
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

/* ---------- QUICK ANSWERS (content-questions.js) ---------- */
const qaAll = () => typeof QUESTIONS !== 'undefined' && QUESTIONS[lang] || [];
const stageNow = () => { const n = courseLessons().find(l => !progOf(l.id)?.pass); return n ? pathOf(n)?.si ?? 0 : (PATH[lang] || []).length; };
const qaPool = () => { const now = stageNow(), done = qaAll().filter(q => q.st < now); return done.length ? done : qaAll().filter(q => q.st === 0); };
const qaMem = () => (extra[lang].qa = extra[lang].qa || {});
function qaPick(n, list = qaPool()){           // due first, then new ones, then the ones due soonest
  const m = qaMem(), now = Date.now(), rank = q => { const x = m[q.q[0]]; return !x ? 1 : x.d <= now ? 0 : 2; };
  return shuffle(list).sort((a, b) => rank(a) - rank(b) || (m[a.q[0]]?.d || 0) - (m[b.q[0]]?.d || 0)).slice(0, n).map(q => ({k:'qa', qa:q}));
}
function quickAnswers(){
  stopPlay();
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

/* ---------- SOUNDS (content-sounds.js) ---------- */
function soundPage(S){
  stopPlay();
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

/* ---------- CHECKPOINTS (content-cando.js) ---------- */
const cando = si => { const s = stageOf(si); return s && typeof CANDO !== 'undefined' ? CANDO[s[0]] : null; };
const stageLvl = si => lvl(lessonById(stageOf(si)[2][0]));
const levelEnd = si => { const n = stageOf(si + 1); return !n || stageLvl(si + 1) !== stageLvl(si); };
const checkOf = si => ({id:'ck' + si, st:si, check:true, t: levelEnd(si) ? ui(`${stageLvl(si)} final check`, `Prova final ${stageLvl(si)}`) : ui('Checkpoint', 'Ponto de controlo'), m:['show what you can do', 'mostra o que já sabes fazer']});
function checkSteps(si){
  const big = levelEnd(si), from = big ? (PATH[lang] || []).map((_, i) => i).filter(i => i <= si && stageLvl(i) === stageLvl(si)) : [si];
  const Ls = from.flatMap(i => stageOf(i)[2]).map(lessonById).filter(Boolean), x = big ? 2 : 1;
  const voc = shuffle(Ls.flatMap(L => L.v.filter(typeable).map(v => ({k:'wtype', it:v, L})))).slice(0, 3 * x);
  const sents = shuffle(Ls.flatMap(L => pools(L).sent.filter(y => y.own && y.it[1] && y.it[0].split(' ').length <= 9).map(y => ({it:y.it, L}))));
  const dr = shuffle(Ls.flatMap(drillsOf)), cj = shuffle(Ls.flatMap(L => pools(L).conj.map(c => ({...c, k:'conjw', L}))));
  const gram = [...dr.slice(0, 3 * x), ...cj.slice(0, dr.length ? x : 3 * x)];
  const kinds = [...(hasAudio() ? ['dict', 'dict'] : []), 'write', 'write'], mix = Array.from({length:x}, () => kinds).flat().map((k, i) => sents[i] && {...sents[i], k});
  const sp = sents[mix.length], num = si >= 1 && hasAudio() ? numStep(shuffle(si === 1 ? ['n20', 'n100'] : ['n100', 'eur', 'time'].slice(0, si >= 4 ? 3 : 2))[0]) : null;
  const qa = shuffle(qaAll().filter(q => from.includes(q.st))).slice(0, 3 * x).map(q => ({k:'qa', qa:q})), w = cando(si)?.write;
  return [...shuffle([...voc, ...gram, ...mix, num].filter(Boolean)), ...qa, sp && {...sp, k:'say'}, w && {k:'free', w0:w[lang]}].filter(Boolean);
}
function checkPage(C){
  stopPlay();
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
