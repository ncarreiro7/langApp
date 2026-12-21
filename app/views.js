/* Screens (home, lesson notes, quick reference, vocabulary library, rule sheet, Claude conversation),
   lesson HTML renderers, dialogue layout, settings chrome, and startup boot. */

/* ---------- WORD CARDS & LESSON RENDERERS ---------- */
const exRow = e => `<div class="exl"><div class="t"><b>${esc(e.t)}</b>${tr([e.t,e.en,e.pt])?`<small>${esc(tr([e.t,e.en,e.pt]))}</small>`:''}</div>${spkBtn(e.t)}</div>`;
function wordCard(v, extra=''){
  return `<div class="wcard" data-w="${esc(v[0])}"><div class="wtop"><button class="wopen" aria-expanded="false"><b>${esc(v[0])}</b><small>${esc(trOr(v))}</small>${extra}<span class="wmore">${ui('Examples','Exemplos')}${CHEV}</span></button>${spkBtn(v[0])}</div><div class="wx hide"></div></div>`;
}
function toggleWordCard(card){
  const btn = card.querySelector('.wopen'), box = card.querySelector('.wx'), w = card.dataset.w;
  const open = box.classList.toggle('hide') === false;
  btn.setAttribute('aria-expanded', open);
  card.querySelector('.wmore').innerHTML = (open ? ui('Hide','Esconder') : ui('Examples','Exemplos')) + CHEV;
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
}
function bindCards(root){
  bindSay(root);
  root.querySelectorAll('.wcard').forEach(card => {
    card.querySelector('.wopen').onclick = () => toggleWordCard(card);
  });
}
function vocabCards(list){
  const shown = new Set(), k = w => w.toLowerCase();
  const byKey = new Map(list.map(x => [k(x[0]), x]));
  return list.map(v => {
    if(shown.has(k(v[0]))) return '';
    shown.add(k(v[0]));
    let o = oppOf(v);
    if(o && shown.has(k(o[0]))) o = null;
    if(o){ shown.add(k(o[0])); const inList = byKey.get(k(o[0])); if(inList) o = inList; }
    return o ? `<div class="vpair">${wordCard(v)}<div class="vs">≠ ${ui('opposite','contrário')}</div>${wordCard(o)}</div>` : wordCard(v);
  }).join('');
}

function verbTable(t){
  const mean = trl==='pt' ? t.pt : t.en;
  return `<div class="vhero"><table class="tbl vtbl"><thead><tr><th>${ui('Subject','Sujeito')}</th><th>${esc(t.v)}${mean ? `<small>${esc(mean)}</small>` : ''}</th></tr></thead>
  <tbody>${t.f.map((f,i) => `<tr><td class="vsj">${cell(subjAt(i, f[0]))}</td><td><span class="vf">${esc(f[0])}</span>${tr(f)?`<small>${esc(tr(f))}</small>`:''}</td></tr>`).join('')}</tbody></table>${elisionNote(t)}</div>`;
}
function genTable(t){
  // Same look as the other tables: target text emphasised, translation small and grey underneath, a speaker per row.
  const gcell = c => typeof c === 'string' ? `<span class="vf">${esc(c)}</span>` : `<span class="vf">${esc(c[0])}</span>${tr(c) ? `<small>${esc(tr(c))}</small>` : ''}`;
  const txt = c => typeof c === 'string' ? c : c[0];
  const sayRow = r => { const s = r.map(txt).filter(x => x && x !== '—'); const sent = s.filter(x => /[.?!]$/.test(x)); return (sent.length ? sent : s).join(', '); };
  return `<div class="scroll thero"><table class="tbl gen${t.h.length>=4?' wide':''}"><thead><tr>${t.h.map(h=>`<th>${esc(pick(h))}</th>`).join('')}<th class="spc"></th></tr></thead>
  <tbody>${t.r.map(r=>`<tr>${r.map(c=>`<td>${gcell(c)}</td>`).join('')}${sayRow(r) ? exSpk(sayRow(r)) : '<td class="spc"></td>'}</tr>`).join('')}</tbody></table></div>`;
}
// New-format lessons (with L.g) write rules as items like the intro: [en, pt, examples?, cols?]; old ones as paragraphs.
const rulesHTML = (L, from=0) => (L.g ? introItems(L.i) : L.i.slice(from).map(p => `<p>${md(pick(p))}</p>`).join('')) + (L.cs||[]).map(verbTable).join('') + tables(L).map(genTable).join('');
const exSpk = t => `<td class="spc"><button class="spk sm" data-say="${esc(t)}" aria-label="Listen">${SPK}</button></td>`;
const exTable = ex => `<table class="tbl itbl"><tbody>${ex.map(e => e[1] === false
  ? `<tr class="no"><td><s class="wrong">${esc(e[0])}</s><small>${ui('wrong','errado')}</small></td><td class="spc"></td></tr>`
  : `<tr><td><span class="vf">${esc(e[0])}</span>${tr(e) ? `<small>${esc(tr(e))}</small>` : ''}</td>${exSpk(e[0])}</tr>`).join('')}</tbody></table>`;
const partCell = c => typeof c === 'string' ? `<span class="vf">${esc(c)}</span>` : `<span class="vf">${esc(c[0])}</span>${tr(c) ? `<small>${esc(tr(c))}</small>` : ''}`;
const partW = c => typeof c === 'string' ? c.length : Math.max(c[0].length, (c[1] || '').length * .8, (c[2] || '').length * .8);
const partsText = r => r.map(c => typeof c === 'string' ? c : c[0]).join(' ');
const partsTable = (cols, rows) => {
  const n = cols.length;
  const w = cols.map((c, k) => Math.min(34, Math.max(6, pick(c).length, ...rows.map(r => partW(r[k])))));
  const sum = w.reduce((a, b) => a + b, 0);
  const colStyle = k => ` class="pc${n < 4 && w[k] <= 14 ? ' nw' : ''}" style="width:${(w[k] / sum * 100).toFixed(1)}%"`;
  return `<table class="tbl itbl parts${n >= 4 ? ' wide' : ''}"><thead><tr>${cols.map((c,k) => `<th${colStyle(k)}>${esc(pick(c))}</th>`).join('')}<th class="spc"></th></tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map((c,k) => `<td class="pc${n < 4 && w[k] <= 14 ? ' nw' : ''}">${partCell(c)}</td>`).join('')}${exSpk(partsText(r))}</tr>`).join('')}</tbody></table>`;
};
// An item that starts with a short label ("Arriving: …") shows the label on its own line, then the explanation.
const itemText = t => { const m = t.match(/^([^:*~]{2,42}):\s+([\s\S]+)$/); return m ? `<div class="ilab">${md(m[1])}</div><div class="itx">${md(cap(m[2]))}</div>` : `<div class="itx">${md(t)}</div>`; };
const exKey = (e, cols) => norm(cols ? partsText(e) : e[0]);
const isWordList = ex => ex.length >= 3 && ex.every(e => e[1] !== false && !/[.?!]$/.test(e[0]) && e[0].split(' ').length <= 3);
const wordGrid = ex => `<div class="wgrid">${ex.map(e => `<div class="wg"><span class="vf">${esc(e[0])}</span><div class="wgb"><small>${esc(tr(e) || '')}</small><button class="spk sm" data-say="${esc(e[0])}" aria-label="Listen">${SPK}</button></div></div>`).join('')}</div>`;
const introItems = (arr, txt = pick, seen = null) => `<ul class="ilist">${(arr||[]).map(p => { const cmp = typeof p[1] !== 'string', cols = cmp ? null : p[3];
  let ex = (cmp ? p[1] : p[2]) || [];
  if(seen){ ex = ex.filter(e => !seen.has(exKey(e, cols))); ex.forEach(e => seen.add(exKey(e, cols))); }
  return `<li>${itemText(txt(p))}${ex.length ? (cols ? partsTable(cols, ex) : isWordList(ex) ? wordGrid(ex) : exTable(ex)) : ''}</li>`; }).join('')}</ul>`;
const keyHTML = L => L.g.key && L.g.key.length ? `<dl class="keyp">${L.g.key.map(k => `<div><dt>${esc(trl==='pt' ? k[1] : k[0])}</dt><dd>${k[2].map(x => `<i>${esc(x)}</i>`).join('')}</dd></div>`).join('')}</dl>` : '';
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
function meetBody(L){
  const ex = L.x.filter(x => x[0].split(' ').length <= 8 && x[1]).slice(0, 3); if(ex.length < 2) return '';
  return `<p>${ui('Listen and repeat out loud.','Ouve e repete em voz alta.')}</p>${exTable(ex)}`;
}
const LESSON_ART = {
  'fr-salutations':{src:'images/greetings.jpg',b:[['Bonjour !','left:11%;top:14%','br'],['Au revoir !','right:11%;top:15%','bl']]},
  'nl-begroeten':{src:'images/greetings.jpg',b:[['Goeiedag!','left:11%;top:14%','br'],['Tot ziens!','right:11%;top:15%','bl']]},
  'fr-nom':{src:'images/name.jpg',b:[["Je m'appelle…",'left:4%;top:6%','br'],['Enchantée !','right:4%;top:6%','bl']]},
  'nl-naam':{src:'images/name.jpg',b:[['Ik heet…','left:5%;top:6%','br'],['Aangenaam!','right:5%;top:6%','bl']]},
  'fr-merci':{src:'images/thanks.jpg',b:[['Voilà !','left:8%;top:6%','br'],['Merci !','right:8%;top:6%','bl']]},
  'nl-bedankt':{src:'images/thanks.jpg',b:[['Alstublieft!','left:6%;top:6%','br'],['Dank u!','right:7%;top:6%','bl']]},
  'fr-origine':{src:'images/origin.jpg',b:[['Je viens du Portugal !','left:5%;top:8%','br'],['Moi, de Belgique.','right:6%;top:10%','bl']]},
  'nl-afkomst':{src:'images/origin.jpg',b:[['Ik kom uit Portugal!','left:5%;top:8%','br'],['Ik uit België.','right:6%;top:10%','bl']]},
  'fr-pardon':{src:'images/pardon.jpg',b:[['Excusez-moi !','left:6%;top:7%','br'],['Pas de problème !','right:5%;top:7%','bl']]},
  'nl-sorry':{src:'images/pardon.jpg',b:[['Excuseer!','left:8%;top:7%','br'],['Geen probleem!','right:6%;top:7%','bl']]},
  'fr-nombres':{src:'images/numbers.jpg',b:[['Deux cafés !','left:6%;top:10%','br'],['Deux euros !','right:6%;top:11%','bl']]},
  'nl-getallen':{src:'images/numbers.jpg',b:[['Twee koffies!','left:6%;top:10%','br'],['Twee euro!','right:6%;top:11%','bl']]}
};
function lessonArtHTML(id){
  const a = LESSON_ART[id]; if(!a) return '';
  const bubbles = (a.b||[]).map(([txt,pos,tail]) => `<span class="lbbl lbbl-${tail}" style="${pos}">${esc(txt)}</span>`).join('');
  return `<figure class="lart"><img src="${a.src}?v=20261220a" alt="" loading="lazy" decoding="async">${bubbles}</figure>`;
}
function lessonHTML(L, withNav = false){
  const g = L.g, seen = new Set(), T = Object.fromEntries(LSECS(L));
  const sec = (id, body, cls = '') => body ? `<section class="lsec ${cls}" id="sec-${id}"><h3 class="ih">${T[id]}</h3>${body}</section>` : '';
  const fold = (id, body, cls = '') => body ? `<details class="lsec more ${cls}" id="sec-${id}"><summary><span>${T[id]}</span>${CHEV}</summary>${body}</details>` : '';
  const formsBody = (L.cs||[]).map(verbTable).join('') + tables(L).map(genTable).join('');
  const meet = withNav ? meetBody(L) : '';
  const art = withNav ? lessonArtHTML(L.id) : '';
  const parts = [
    art,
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

/* Reading texts written as one paragraph (« » in French and Portuguese, '…' in Dutch and English) are shown with
   dialogue layout: narration stays a paragraph, each spoken line gets its own line with a dash, and a short speaker
   tag right after the quote stays on that line. Only the display changes: audio still uses the original text. */
function dialogueHTML(t, lg, script = SPEECH.isScript(t)){          // a translation passes the script flag of its original
  const re = /«\s*((?:[^«»]|«[^«»]*»)+?)\s*»|(^|[\s:(])'(?![st]\s)(\S[\s\S]*?[.?!,…])'(?=[\s.,;:!?)]|$)/g;
  const out = [];
  let who = '';
  const narr = txt => {
    txt = txt.trim(); if(!txt) return;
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
  const nb = x => lg === 'fr' ? esc(x).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : esc(x);
  const [q0, q1] = lg === 'fr' ? ['«\u00a0', '\u00a0»'] : lg === 'pt' ? ['«', '»'] : ['‘', '’'];
  return out.map(o => o.d ? (o.who ? `<p class="dl sp"><b class="who">${esc(o.who)}</b><span>${nb(o.s)}</span></p>` : `<p class="dl">${dash}\u00a0${q0}${nb(o.s)}${q1}${o.tag ? ', ' + nb(o.tag) : ''}</p>`) : `<p>${nb(o.s)}</p>`).join('');
}

/* ---------- HOME ---------- */
function home(){
  stopPlay();
  $('seg').classList.remove('hide');
  seedItems();
  const ls = lessons(), cls = courseLessons(), pls = packLessons();
  const due = ls.filter(l => isDue(l.id)), dueW = dueItems(), nDue = due.length + dueW.length;
  const done = ls.filter(l => progOf(l.id)?.pass);
  const next = cls.find(l => !progOf(l.id)?.pass);
  const nextDue = [...done.map(l => progOf(l.id).due), ...Object.values(items[lang]).map(i => i.d)].sort((a,b)=>a-b)[0];
  const a1 = cls.filter(l=>lvl(l)==='A1'), a2 = cls.filter(l=>lvl(l)==='A2');
  let rev;
  const cnt = (n, a, b) => n + ' ' + (n===1 ? a : b);
  if(nDue) rev = `<b>${[dueW.length && cnt(dueW.length, ui('word or verb','palavra ou verbo'), ui('words and verbs','palavras e verbos')), due.length && cnt(due.length, ui('grammar topic','tema de gramática'), ui('grammar topics','temas de gramática'))].filter(Boolean).join(' · ')} ${ui('to review','para rever')}</b><span>${ui('Short rounds, starting with what you are closest to forgetting. What you miss comes back sooner.','Rondas curtas, a começar pelo que estás mais perto de esquecer. O que falhas volta mais cedo.')}</span><button class="pri" id="go-rev">${ui('Start review','Começar revisão')}</button>`;
  else if(done.length) rev = `<b>${ui('All reviews done','Revisões em dia')}</b><span>${ui('Next review','Próxima revisão')} ${inDays(nextDue)}</span><button class="sec" id="go-rev">${ui('Practise anyway','Praticar na mesma')}</button>`;
  else rev = `<b>${ui('Reviews unlock after your first lesson','As revisões começam depois da primeira lição')}</b><span>${ui("Pass a lesson's reading test and it comes back for review on a schedule.",'Passa o teste de leitura de uma lição e ela volta para revisão de forma programada.')}</span>`;
  if(next) rev += `<button class="${nDue?'sec':'pri'}" id="go-next">${progOf(next.id)?ui('Retry','Repetir'):ui('Next lesson','Próxima lição')}: ${esc(next.t)}</button>`;
  const nx = nextExtra();
  if(nx) rev += `<button class="${nDue||next?'sec':'pri'}" id="go-x">${extraKind(nx)}: ${esc(nx.t)}</button>`;
  const shown = homeTab === 'packs' && pls.length ? pls : cls;
  // Single-pass grouping by unitLabel
  const groups = new Map();
  shown.forEach((l, idx) => {
    const u = unitLabel(l);
    let g = groups.get(u);
    if(!g){ g = {u, si: pathOf(l)?.si, items: []}; groups.set(u, g); }
    g.items.push({l, num: idx + 1});
  });
  const tabs = pls.length ? `<div class="htabs" role="tablist" aria-label="${ui('Sections','Secções')}">
    <button role="tab" data-tab="course" aria-selected="${homeTab!=='packs'}">${ui('Course','Curso')} <span>${cls.length}</span></button>
    <button role="tab" data-tab="packs" aria-selected="${homeTab==='packs'}">${ui('Vocabulary packs','Vocabulário')} <span>${pls.length}</span></button>
  </div>${homeTab==='packs' ? `<p class="packnote">${ui('Optional word packs by theme. Study any pack anytime to grow your vocabulary alongside the course.','Conjuntos de vocabulário opcionais por tema. Podes estudar qualquer um em qualquer altura para alargar o teu vocabulário.')}</p>` : ''}` : '';
  app.innerHTML = `
  <section class="hero"><div class="wrap">
    <h1>${lang==='fr'?'Français':'Nederlands'}</h1>
    <p>${lang==='fr'?ui('Belgian French: read, write and speak with confidence at A1–A2, ready to start B1','Francês da Bélgica: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1'):ui('Flemish Dutch: read, write and speak with confidence at A1–A2, ready to start B1','Holandês da Flandres: ler, escrever e falar com confiança no nível A1–A2, pronto para começar o B1')}</p>
    <div class="stats">
      <div class="stat"><b>${a1.filter(l=>progOf(l.id)?.pass).length}/${a1.length}</b><span>${ui('A1 lessons mastered','lições A1 dominadas')}</span></div>
      <div class="stat"><b>${a2.filter(l=>progOf(l.id)?.pass).length}/${a2.length}</b><span>${ui('A2 lessons mastered','lições A2 dominadas')}</span></div>
      <div class="stat"><b>${nDue}</b><span>${ui('reviews due','revisões por fazer')}</span></div>
    </div>
    <div class="rev">${rev}</div>
    <div class="tools"><button id="go-ref"><b>${ui('Quick reference','Consulta rápida')}</b><span>${ui('All rules & tables','Todas as regras e tabelas')}</span></button><button id="go-voc"><b>${ui('Vocabulary','Vocabulário')}</b><span>${ui('Every word, searchable','Todas as palavras, com pesquisa')}</span></button><button id="go-qa" class="wide"><b>${ui('Quick answers','Respostas rápidas')}</b><span>${ui('Hear a question, answer it at once','Ouve uma pergunta e responde logo')}</span></button></div>
  </div></section>
  <div class="wrap">
    ${tabs}
    ${[...groups.values()].map(g => `<div class="unit">${esc(g.u)}</div><div class="ls">${g.items.map(({l, num}) => {
      const p = progOf(l.id);
      const pill = isDue(l.id) ? `<span class="pill due">${ui('Review','Rever')}</span>` : p?.pass ? `<span class="pill ok">${p.best}/${l.r.q.length}</span>` : p ? `<span class="pill try">${ui('Retry','Repetir')}</span>` : '';
      return `<button class="lr${l.words?' wl':''}" data-l="${l.id}"><span class="n">${num}</span><span class="t"><b>${esc(l.t)}</b><small>${l.words ? esc(pick(l.m)) : esc(pick(l.m))+' · '+esc(pick(l.s))}</small></span>${pill}</button>`;
    }).join('')}${homeTab==='packs' ? '' : extrasOf(g.si).map(x => { const d = extra[lang][x.id]?.done, best = extra[lang][x.id]?.best;
      return `<button class="lr" data-x="${x.id}"><span class="n ic">${extraIcon(x)}</span><span class="t"><b>${esc(x.t)}</b><small>${extraKind(x)} · ${esc(pick(x.m))}</small></span>${d?`<span class="pill ok">${x.check ? best+'%' : best+'/'+(x.form ? x.fields.length : x.pairs ? extra[lang][x.id].n||8 : (x.turns||x.q).length)}</span>`:''}</button>`; }).join('')}</div>`).join('')}
    <p class="foot">${ui('Progress is saved on this device. Switch FR / NL at the top anytime; each language keeps its own progress.','O progresso fica guardado neste dispositivo. Muda entre FR / NL no topo quando quiseres; cada língua tem o seu progresso.')}</p>
  </div>`;
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { homeTab = b.dataset.tab; store.set('samen3.tab', homeTab); home(); });
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => notes(lessonById(b.dataset.l)));
  app.querySelectorAll('[data-x]').forEach(b => b.onclick = () => openExtra(extraById(b.dataset.x)));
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
  stopPlay();
  $('seg').classList.add('hide');
  const labels = L.words ? [ui('Words','Vocabulário')] : L.g ? [ui('Lesson','Lição'), ui('Words','Vocabulário')] : [ui('Intro','Introdução'), ui('Rules','Regras'), ui('Words','Vocabulário'), ui('Examples','Exemplos')], last = labels.length-1;
  const VOC = L.words ? 0 : L.g ? 1 : 2;
  let body = '';
  if(pg===0 && L.g){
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
    ${(()=>{const sid={'fr-alphabet':'fr-s-u','nl-alfabet':'nl-s-g'}[L.id]; const s=sid && typeof SOUNDS!=='undefined' && (SOUNDS[lang]||[]).find(x=>x.id===sid); return s && pg===0 ? `<button class="talkbtn" id="gosnd"><b>${esc(s.t)} · ${ui('Sound training','Treino de sons')}</b><span>${esc(pick(s.m))}</span></button>` : '';})()}
    <button class="talkbtn ${SMP?'':'hide'}" id="talk"><b>${ui('Conversation with Claude','Conversa com o Claude')}</b><span>${ui('Practise this topic in a short role-play, by voice or text','Pratica este tema numa pequena encenação, por voz ou texto')}</span></button>
    <div class="dock two">${pg>0?`<button id="prev">${ui('Back','Anterior')}</button>`:''}<button class="pri" id="nxt">${pg<last?ui('Next','Seguinte')+': '+labels[pg+1]:(progOf(L.id)?.pass?ui('Practise again','Praticar outra vez'):ui('Start practice','Começar a prática'))}</button></div>
  </div>`;
  $('bk').onclick = home;
  app.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => notes(L, +b.dataset.pg));
  $('jump').onclick = () => startLesson(L);
  app.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const t = $('sec-'+b.dataset.sec); if(t && t.tagName==='DETAILS') t.open = true; t && t.scrollIntoView({behavior:'smooth', block:'start'}); });
  $('talk').onclick = () => talk(L);
  if($('gosnd')) $('gosnd').onclick = () => { const sid={'fr-alphabet':'fr-s-u','nl-alfabet':'nl-s-g'}[L.id]; const s=(SOUNDS[lang]||[]).find(x=>x.id===sid); if(s) soundPage(s); };
  $('prev') && ($('prev').onclick = () => notes(L, pg-1));
  $('nxt').onclick = () => pg<last ? notes(L, pg+1) : startLesson(L);
  bindCards(app);
  window.scrollTo(0,0);
}

/* ---------- QUICK REFERENCE (precomputed search + lazy details body) ---------- */
const REF_IX = {};
function refIndex(){
  const ck = lang + '|' + trl;
  if(REF_IX[ck]) return REF_IX[ck];
  return REF_IX[ck] = lessons().filter(L => !L.words).map(L => ({
    L,
    u: unitLabel(L),
    hay: norm(L.t + ' ' + pick(L.m) + ' ' + L.i.map(pick).join(' ') + ' ' + (L.g ? [L.g.what, ...(L.g.watch||[])].map(pick).join(' ') : '') + ' ' + JSON.stringify(L.cs||'') + JSON.stringify(L.tb||''))
  }));
}
function reference(){
  stopPlay();
  $('seg').classList.add('hide');
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Quick reference','Consulta rápida'))}
    <h1>${ui('Grammar at a glance','Gramática num relance')}</h1>
    <input class="search" id="rq" type="search" placeholder="${ui('Search a topic, verb or rule','Procura um tema, verbo ou regra')}" aria-label="Search">
    <div id="rl"></div></div>`;
  $('bk').onclick = home;
  const all = refIndex(), rl = $('rl');
  rl.addEventListener('toggle', e => {
    const d = e.target;
    if(!d.open || !d.classList.contains('ref') || d.dataset.built) return;
    d.dataset.built = '1';
    const L = lessonById(d.dataset.id);
    if(!L) return;
    const body = d.querySelector('.refb');
    body.innerHTML = `${fullRulesHTML(L)}<button class="sec2" data-open="${L.id}">${ui('Open the lesson','Abrir a lição')}</button>`;
    bindSay(body);
    body.querySelector('[data-open]').onclick = () => notes(L);
  }, true);
  const draw = () => {
    const q = norm($('rq').value);
    const groups = new Map();
    for(const item of all){
      if(q && !item.hay.includes(q)) continue;
      const list = groups.get(item.u);
      if(list) list.push(item.L); else groups.set(item.u, [item.L]);
    }
    rl.innerHTML = [...groups.entries()].map(([u, list]) => `<div class="unit">${esc(u)}</div>${list.map(L => `
      <details class="ref" data-id="${L.id}"><summary><span class="reft"><b>${esc(L.t)}</b><small>${esc(pick(L.m))}</small></span>${CHEV}</summary>
      <div class="refb"></div></details>`).join('')}`).join('') || `<p>${ui('Nothing found.','Nada encontrado.')}</p>`;
  };
  let timer = null;
  $('rq').oninput = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };
  draw();
  window.scrollTo(0,0);
}

/* ---------- VOCABULARY LIBRARY (precomputed keys + debounce + chunked render + delegation) ---------- */
const VOC_IX = {};
const VOC_SORT_ART = /^(le |la |les |l'|un |une |des |de |het |een |the )/i;
function vocabIndex(){
  if(VOC_IX[lang]) return VOC_IX[lang];
  const seen = new Set(), words = [];
  const sk = w => norm(w.replace(VOC_SORT_ART, ''));
  lessons().forEach(L => L.v.forEach(v => { const k = v[0].toLowerCase(); if(!seen.has(k)){ seen.add(k); words.push({v, L, sk: sk(v[0]), qk: norm(v.join(' '))}); } }));
  lessons().forEach(L => L.v.forEach(v => { const o = oppOf(v); if(o && !seen.has(o[0].toLowerCase())){ seen.add(o[0].toLowerCase()); words.push({v:o, L, of:v, sk: sk(o[0]), qk: norm(o.join(' '))}); } }));
  words.sort((a,b) => a.sk.localeCompare(b.sk));
  return VOC_IX[lang] = words;
}
function vocabLib(){
  stopPlay();
  $('seg').classList.add('hide');
  const words = vocabIndex(), PAGE = 80;
  app.innerHTML = `<div class="wrap notes">${topBar(ui('Vocabulary','Vocabulário'))}
    <h1>${ui('Vocabulary library','Biblioteca de vocabulário')}</h1>
    <p class="mean">${words.length} ${ui('words from all lessons','palavras de todas as lições')}</p>
    <input class="search" id="vq" type="search" placeholder="${ui('Search in ','Procura em ')+langName()+ui(' or your language',' ou na tua língua')}" aria-label="Search">
    <div class="vlist" id="vl"></div></div>`;
  $('bk').onclick = home;
  const vl = $('vl');
  let curList = words, shown = 0, lastLetter = '', curQ = '';
  const renderBatch = () => {
    const more = $('vmore'); if(more) more.remove();
    if(!curList.length){ vl.innerHTML = `<p>${ui('No words found.','Nenhuma palavra encontrada.')}</p>`; return; }
    const slice = curList.slice(shown, shown + PAGE);
    const html = slice.map(w => {
      const L0 = w.sk[0]?.toUpperCase() || '';
      const head = !curQ && L0 !== lastLetter ? `<div class="letter">${esc(lastLetter = L0)}</div>` : '';
      return head + wordCard(w.v, `<small class="lsrc">${esc(w.L.t)}</small>`);
    }).join('');
    if(shown === 0) vl.innerHTML = html;
    else vl.insertAdjacentHTML('beforeend', html);
    shown += slice.length;
    if(shown < curList.length){
      const left = curList.length - shown;
      vl.insertAdjacentHTML('beforeend', `<button class="morebtn" id="vmore" style="margin-top:8px">${ui(`Show more (${left} left)`,`Mostrar mais (faltam ${left})`)}</button>`);
      $('vmore').onclick = renderBatch;
    }
  };
  vl.onclick = e => {
    const sayBtn = e.target.closest('[data-say]');
    if(sayBtn){ if(!sayBtn.onclick) triggerSayBtn(sayBtn); return; }
    const openBtn = e.target.closest('.wopen');
    if(openBtn){ toggleWordCard(openBtn.closest('.wcard')); }
  };
  const draw = () => {
    curQ = norm($('vq').value);
    curList = curQ ? words.filter(w => w.qk.includes(curQ)) : words;
    shown = 0; lastLetter = '';
    renderBatch();
  };
  let timer = null;
  $('vq').oninput = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };
  draw();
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

/* ---------- CONVERSATION WITH CLAUDE ---------- */
function talk(L){
  if(!SMP) return;
  stopPlay();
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

/* ---------- CHROME & BOOT ---------- */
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
const drawAuto = () => $('auto-choice').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.auto==='1')===autoPlayOn));
function drawVoices(){
  const box = $('voice-choice'); if(!box) return;
  const cur = currentVoice(), opts = (clipSet(lang).size ? [{id:'clip', label: CLIP_VOICE[lang] + ' (' + ui('Belgian, recorded','belga, gravada') + ')', on: cur && cur.kind==='clip'}] : []).concat(devVoices().map(v => ({id:'device:'+v.name, label:v.name.replace(/^(Microsoft|Google) /,'')+' ('+v.lang+')', on: cur && cur.kind==='device' && cur.v.name===v.name})));
  if(TTS) opts.push({id:'claude', label: ui('Claude voice','Voz do Claude'), on: cur && cur.kind==='claude'});
  $('voice-h').textContent = ui('Voice for ','Voz para ') + langName();
  box.innerHTML = opts.length ? opts.map(o => `<button data-v="${esc(o.id)}" aria-pressed="${!!o.on}">${esc(o.label)}</button>`).join('') + `<button id="vtest" class="vtest">${ui('Test','Testar')}</button>` : `<p>${ui('No voice available here.','Nenhuma voz disponível aqui.')}</p>`;
  box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { voicePref[lang] = b.dataset.v; store.set('samen3.voice', voicePref); drawVoices(); say(lang==='fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.'); });
  $('vtest') && ($('vtest').onclick = () => say(lang==='fr' ? 'Bonjour, je suis votre voix.' : 'Goeiedag, ik ben je stem.'));
}
$('gear').onclick = () => { drawTr(); drawSfx(); drawAuto(); drawVoices(); $('reset').textContent = ui('Reset progress for this language','Repor o progresso desta língua'); $('ov').classList.remove('hide'); };
$('tr-choice').onclick = e => { const b = e.target.closest('button'); if(!b) return; trl = b.dataset.tr; store.set('samen3.tr', trl); drawTr(); };
$('sfx-choice').onclick = e => { const b = e.target.closest('button'); if(!b) return; sfxOn = b.dataset.sfx==='1'; store.set('samen3.sfx', sfxOn); drawSfx(); sfx('ok'); };
$('auto-choice').onclick = e => { const b = e.target.closest('button'); if(!b) return; autoPlayOn = b.dataset.auto==='1'; store.set('samen3.autoplay', autoPlayOn); drawAuto(); };
$('close-ov').onclick = () => { $('ov').classList.add('hide'); if(!app.querySelector('#stage')) home(); };
$('ov').onclick = e => { if(e.target.id==='ov') $('close-ov').onclick(); };
$('reset').onclick = () => {
  if($('reset').dataset.c){ prog[lang] = {}; items[lang] = {}; extra[lang] = {}; save('prog', 'items', 'extra'); delete $('reset').dataset.c; $('reset').textContent = ui('Progress reset','Progresso reposto'); return; }
  $('reset').dataset.c = 1; $('reset').textContent = ui('Tap again to confirm','Toca outra vez para confirmar');
};

new MutationObserver(muts => {
  for(const m of muts){
    for(const n of m.addedNodes){
      if(n.nodeType === 1 && !n.classList.contains('accents')) prepInputs(n);
    }
  }
}).observe(app, {childList:true, subtree:true});

try{ speechSynthesis.getVoices(); }catch(e){}
setLang(lang);
