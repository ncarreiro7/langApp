/* Answer grading, fair sentence matching, reading comprehension checks, role-play checks, and free-production matchers. */
const grade = (got, target) => normW(got)===normW(target) ? 2 : norm(got)===norm(target) ? 1 : 0;
/* Speech recognisers write numbers as digits ("70"); spell them out (Belgian French, Flemish) so they match the text. */
const numWords = n => numText(lang, n);      // content-numbers.js
const spellNums = s => String(s).replace(/\d+/g, d => +d < 1e6 ? numWords(+d) : d);

/* ---------- FAIR MARKING ----------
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
const CANON_RE = {
  fr: new RegExp(`(^| )(?<!(?:^| )(?:je|j|tu|il|elle|on|nous|vous|ils|elles|le|la|les|un|une) )(${TIMES.fr})(?= |$)`),
  nlFirst: new RegExp(`^ (${TIMES.nl}) (?=[a-z])`),
  nlInv: new RegExp(`^([a-z]+) (${NLSUBJ}) `),
  nlMid: new RegExp(`^ (${NLSUBJ} [a-z]+) (${TIMES.nl}) `)
};
function canon(text){
  let s = ' ' + norm(spellNums(text)).split(' ').map(w => (SYN[lang] || {})[w] || w).join(' ') + ' ';
  const times = [];
  if(lang === 'fr'){
    s = s.replace(/ est ce qu(?:e)? /, ' ');
    // questions: "Où habites-tu ?", "Tu habites où ?", "Où tu habites ?" → question word, subject, verb, rest
    if(/\?\s*$/.test(text)){
      const wh = s.match(/ (ou|comment|quand|combien|pourquoi|a quelle heure) /); let rest = s;
      if(wh) rest = s.replace(wh[0], ' ');
      rest = rest.replace(/^ ([a-z]+)(?: t)? (tu|vous|il|elle|on|nous|ils|elles) /, ' $2 $1 ');
      s = (wh ? ' ' + wh[1] : '') + rest;
    }
    const re = CANON_RE.fr;
    for(let m; times.length < 3 && (m = s.match(re));){ times.push(m[2]); s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); }
  } else {
    const first = s.match(CANON_RE.nlFirst);
    if(first){                                                                 // time first: verb second, then the subject
      const rest = s.slice(first[0].length), inv = rest.match(CANON_RE.nlInv);
      if(/^(ik|je|u|hij|ze|we|jullie) /.test(rest) || !inv) return s.trim();   // no inversion: not the same sentence
      times.push(first[1]); s = ` ${inv[2]} ${inv[1]} ` + rest.slice(inv[0].length);
    } else {
      const mid = s.match(CANON_RE.nlMid);
      if(mid){ times.push(mid[2]); s = ` ${mid[1]} ` + s.slice(mid[0].length); }
    }
  }
  return s.replace(/\s+/g, ' ').trim() + (times.length ? ' @' + times.sort().join('+') : '');
}
/* nous parlons → on parle, vous parlez → tu parles, u bent → je bent: built from every verb table of the language */
const FORMSWAP = {}, SWAP_RE = {};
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
  const re = SWAP_RE[from] || (SWAP_RE[from] = [new RegExp(`(^| )${from} ([a-z]+)`, 'g'), new RegExp(`(^| )([a-z]+) ${from}(?= |$)`, 'g')]);
  return s.replace(re[0], (all, sp, v) => map[v] ? `${sp}${to} ${map[v]}` : all).replace(re[1], (all, sp, v) => after[v] ? `${sp}${after[v]} ${to}` : all);
}
// "Hebt u je kaart?" mixes polite and informal
const mixed = s => lang === 'fr' ? /\bvous\b|\bvotre\b/i.test(s) && /\b(tu|ton|ta|tes)\b/i.test(s) : /\buw?\b/i.test(s) && /\b(je|jij|jou|jouw)\b/i.test(s);
const informal = s => lang === 'fr' ? swapForms(s, 'vous', 'tu').replace(/\bs il vous plait\b/, 's il te plait').replace(/\bvotre\b/g, 'ton').replace(/\bvos\b/g, 'tes').replace(/\bta\b/g, 'ton')
  : swapForms(s, 'u', 'je').replace(/\balstublieft\b/, 'alsjeblieft').replace(/\buw\b/g, 'je').replace(/\bdank u\b/, 'dank je');
const LEXI = {}, VFORMS = {};
const lexicon = () => LEXI[lang] || (LEXI[lang] = new Set([...corpus().flatMap(c => norm(c.t).split(' ')), ...LESSONS[lang].flatMap(L => [...L.v.map(v => v[0]), ...(L.cs || []).flatMap(t => t.f.map(f => f[0]))].flatMap(w => norm(w).split(' ')))]));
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
  const ngW = normW(got);
  for(const t of targets) if(ngW === normW(t)) return {g:2, how:'', t};
  const ng = norm(got);
  for(const t of targets) if(ng === norm(t)) return {g:1, how:'accent', t};
  if(!strict){
    const gotHasQ = /\?\s*$/.test(got);
    const cgPlain = canon(got), cgQ = gotHasQ ? cgPlain : canon(got + '?');
    const pairs = targets.map(t => ({t, ct: canon(t), cg: /\?\s*$/.test(t) ? cgQ : cgPlain}));
    for(const {t, ct, cg} of pairs) if(cg === ct) return {g:2, how:'order', t};
    if(lang === 'fr') for(const {t, ct, cg} of pairs) if(swapForms(cg, 'nous', 'on') === swapForms(ct, 'nous', 'on')) return {g:2, how:'nous', t};
    if(!mixed(got)) for(const {t, ct, cg} of pairs) if(!/\b(monsieur|madame|meneer|mevrouw)\b/i.test(t) && informal(cg) === informal(ct)) return {g:2, how:'formal', t};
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

/* ---------- EQUIVALENT WORDS & WORD GRADING ---------- */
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
const WEQ_NORM = {};
const weqGroups = () => WEQ_NORM[lang] || (WEQ_NORM[lang] = (WEQ[lang] || []).map(grp => grp.map(expandSyn)));
function isEquivWord(got, v){
  const g = expandSyn(got), w = expandSyn(v[0]);
  if(g === w) return true;
  const cue = trOr(v).toLowerCase(), polite = /\((polite|formal)\)/.test(cue), friends = /\((friends|amigos|a um amigo|informal)\)/.test(cue);
  if(polite && /\b(je|jij|tu|te|alsjeblieft|excuse moi)\b/.test(g)) return false;
  if(friends && /\b(u|uw|vous|alstublieft|excusez moi)\b/.test(g)) return false;
  return weqGroups().some(ns => ns.includes(w) && ns.includes(g));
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
const WORDIX = {};
function wordCandidates(got){
  if(!WORDIX[lang]){
    const m = WORDIX[lang] = new Map();
    const put = (k, x) => { if(!k) return; const l = m.get(k); if(l){ if(!l.includes(x)) l.push(x); } else m.set(k, [x]); };
    for(const x of itemIndex().values()){
      if(!x.v) continue;
      put(norm(bare(x.v[0])), x);
      put(norm(x.v[0]), x);
      put(expandSyn(x.v[0]), x);
    }
  }
  const m = WORDIX[lang], seen = new Set(), out = [];
  for(const k of [norm(bare(got)), norm(got), expandSyn(got)]){
    for(const x of (m.get(k) || [])){ if(!seen.has(x)){ seen.add(x); out.push(x); } }
  }
  return out;
}

/* ---------- READING TEST & ROLE-PLAY MATCHING ---------- */
function lev(a, b){
  const d = Array.from({length: b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){ let p = d[0]; d[0] = i;
    for(let j = 1; j <= b.length; j++){ const t = d[j]; d[j] = Math.min(d[j] + 1, d[j-1] + 1, p + (a[i-1] === b[j-1] ? 0 : 1)); p = t; } }
  return d[b.length];
}
const NEG_RE = /\b(niet|geen|niets|nooit|nee|pas|jamais|aucun|aucune|rien|non)\b/;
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
  const textNorm = ctx.text ? expandSyn(ctx.text) : '';
  if(words.length > Math.max(12, maxW + 10) || (textNorm.length > 50 && a.length >= textNorm.length * 0.55)) return {tooLong: true};
  const qNeg = !!(ctx.q && /\b(niet|geen|niets|nooit|ne|n'|pas|rien|jamais)\b/i.test(ctx.q));
  const keysNeg = forms.some(x => NEG_RE.test(x.n));
  const allowNeg = key => qNeg || keysNeg || (textNorm && negatedIn(textNorm, key));
  for(const x of forms){
    if(keyMatches(a, x.n) && (allowNeg(x.n) || !negatedIn(a, x.n))) return {fix: ''};
  }
  for(const x of forms){
    for(const ns of weqGroups()){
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
/* An answer passes when it contains the needed words: "poulet frites|frieten" = poulet and (frites or frieten). */
function roleCheck(got, need){
  const words = norm(spellNums(got)).split(' ');
  const has = k => { const n = norm(k); return words.some(w => w === n || (n.length >= 6 && lev(w, n) <= 1)); };
  return need.split(' ').filter(g => !g.split('|').some(has)).map(g => g.split('|')[0]);
}

/* ---------- FREE-PRODUCTION WORD MATCHING ("Your turn") ---------- */
const VTAB = {};
const REFL = /^(me|te|se|nous|vous|zich|mij|je|ons|jullie|m|t|s)$/;
const NL_PART = /^(op|aan|af|mee|uit|in|terug|weg|binnen|buiten|door|na|over|toe|voor|thuis)(?=[a-z]{4})/;
// infinitive → {all: every word of its forms, fixed: words in every row (nodig in "heb … nodig"), which are not the verb}
const verbTokens = () => VTAB[lang] || (VTAB[lang] = LESSONS[lang].reduce((m, L) => { (L.cs || []).forEach(t => {
  const k = norm(t.v.replace(/\(.*?\)/g, '')), e = m[k] || (m[k] = {all: new Set(), fixed: null});
  t.f.forEach(f => { const row = new Set(variants(f[0]).flatMap(x => norm(x).split(' ')).filter(w => (w.length > 1 || w === 'a') && !REFL.test(w)));
    row.forEach(w => e.all.add(w)); e.fixed = e.fixed ? new Set([...e.fixed].filter(w => row.has(w))) : row; });
}); return m; }, {}));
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
