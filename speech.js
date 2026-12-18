/* Who reads what aloud in a reading text or a story. Shared by app.js and tools/audio.mjs, so the clips that are
   recorded are exactly the ones the app asks for.
   A text with dialogue is not read by one voice: the narration has the app's usual voice, each person who speaks has
   their own, and names in front of a line ("Pedro : « … »") are not read at all.
   Voices ("slots"), recorded by tools/make_audio.py:
     ''   the usual Belgian female voice (narration, and the first woman when there is no narration)
     'f2' second female voice (FR: Swiss Ariane; NL: Flemish Dena slightly higher)
     'f3' third female voice  (FR: French Yvette; NL: Flemish Dena slightly lower)
     'm'  the Belgian male voice
     'm2' second male voice   (FR: French Yves; NL: Flemish Arnaud slightly higher)
   The person is found from a label (Ana : « … »), from the sentence before the line (Rui demande : « … »,
   Elle répond : « … »), from the words after it (« … » demande Inge.), or else it is the other person of the
   conversation. Their gender comes from SPEAKERS below: add a name or a job there when a new one speaks. */
const SPEECH = (() => {
  const F = 'f', M = 'm', list = s => s.split(' ');
  const NAMES = {}, ROLES = {}, TITLES = {madame:F, mme:F, mevrouw:F, mevr:F, monsieur:M, meneer:M};
  list('Amélie An Ana Anne Carla Clara Els Emma Femke Inge Inès Inês Joana Julie Lara Lena Lien Lies Lotte Léa Maria Marie Marta Mia Paula Rita Sara Sarah Sofia Sofie Sónia').forEach(n => NAMES[n] = F);
  list('Bram Bruno Daniel Diogo Hugo Jan Jonas João Karim Luc Lucas Luís Marc Miguel Nuno Paul Paulo Pedro Pieter Rafael Ricardo Rui Tiago Tom Tomás').forEach(n => NAMES[n] = M);
  list('serveuse vendeuse pharmacienne employée femme dame cheffe voisine policière contrôleuse mère directrice institutrice fille sœur amie copine boulangère infirmière cliente secrétaire caissière ' +
       'verkoopster apothekeres secretaresse vrouw buurvrouw juf moeder zus vriendin verpleegster kassierster').forEach(w => ROLES[w] = F);
  list('serveur vendeur médecin pharmacien employé homme propriétaire chef voisin professeur policier agent contrôleur père mari directeur instituteur garçon frère ami copain boulanger infirmier client patron facteur plombier chauffeur docteur ' +
       'ober kelner verkoper dokter apotheker man baas bakker buurman politieagent huisbaas meester vader broer vriend treinbegeleider conducteur loodgieter postbode').forEach(w => ROLES[w] = M);
  list('collègue collega bediende').forEach(w => ROLES[w] = null);          // gender from the article (la collègue) or the name after it
  const NARR = new Set(list('tous monde iedereen'));                        // "Tous : « Joyeux anniversaire ! »", "Tout le monde dit :": the narrator's voice
  const READ = new Set(list('lettre mail affiche message sms brief briefje bericht'));   // a letter or a poster read out: the narrator's voice too
  const PRON = {il:M, elle:F, hij:M, ze:F, zij:F};
  const NOTPERSON = /^(y|faut|fait|pleut|neige|drache|est|était)$/i;     // il y a, il fait beau, il est huit heures
  const ART = /^(le|la|les|l|un|une|de|het|een|mme|m)$/i, ART_F = /^(la|une|sa|ma|ta|cette)$/i, ART_M = /^(le|un|son|mon|ton|ce|cet)$/i;
  const VOICES = {f:['', 'f2', 'f3'], fn:['f2', 'f3'], m:['m', 'm2']};    // fn: women's voices when a narrator is also speaking

  // Same patterns as dialogueHTML() in app.js: « … », or '…' in older Dutch texts.
  const QUOTE = /«\s*((?:[^«»]|«[^«»]*»)+?)\s*»|(^|[\s:(])'(?![st]\s)(\S[\s\S]*?[.?!,…])'(?=[\s.,;:!?)]|$)/g;
  const toks = s => s.split(/[\s,;:.!?'’()«»"…]+/).filter(Boolean);
  const lc = s => s.toLowerCase();

  // The people a sentence names, in order: {id, g} or {pron: g}
  function persons(s){
    const tk = toks(s), out = [];
    for(let i = 0; i < tk.length; i++){
      const w = tk[i], lw = lc(w);
      if(NARR.has(lw)){ out.push({narr: true}); continue; }
      if(lw in PRON){ if(!(lw === 'il' && NOTPERSON.test(tk[i+1] || ''))) out.push({pron: PRON[lw]}); continue; }
      if(lw in TITLES){
        const nx = tk[i+1];
        if(nx && /^\p{Lu}/u.test(nx) && !(lc(nx) in PRON)){ out.push({id: lw + ' ' + lc(nx), g: TITLES[lw]}); i++; }
        else out.push({id: lw, g: TITLES[lw]});
        continue;
      }
      if(NAMES[w]){ out.push({id: lc(w), g: NAMES[w]}); continue; }
      if(lw in ROLES){
        const pv = tk[i-1] || '';
        let g = ART_F.test(pv) ? F : ART_M.test(pv) && ROLES[lw] !== F ? M : ROLES[lw], id = lw;
        if(NAMES[tk[i+1]]){ id = lc(tk[i+1]); g = g || NAMES[tk[i+1]]; i++; }        // sa collègue Julie, une collègue, Amélie
        out.push({id, g});
      }
    }
    return out;
  }
  // "Paulo", "La vendeuse", "Mme Peeters": a name in front of a line, not a sentence like "Rui demande"
  const isLabel = s => { const tk = toks(s); return tk.length > 0 && tk.length <= 3 && tk.some(w => NAMES[w] || lc(w) in TITLES || lc(w) in ROLES || NARR.has(lc(w)) || READ.has(lc(w)))
    && tk.every((w, i) => NAMES[w] || lc(w) in TITLES || lc(w) in ROLES || NARR.has(lc(w)) || READ.has(lc(w)) || ART.test(w) || (i && lc(tk[i-1]) in TITLES)); };
  const labelRef = s => { if(toks(s).some(w => NARR.has(lc(w)) || READ.has(lc(w)))) return {narr: true}; return persons(s)[0] || {id: lc(s.trim()), g: null}; };

  const END_LABEL = /(?:^|(?<=[.!?…»]\s*))([\p{Lu}][\p{L}'’ -]{0,30}?)\s?:$/u;
  // A script: nothing but "Name : « line »" pairs, so the names go in a column (dialogueHTML) and are not read out
  const isScript = t => {
    const rest = t.replace(new RegExp(QUOTE.source, 'g'), (all, a, pre) => (pre || '') + '\u0000').split('\u0000').map(s => s.trim()).filter(Boolean);
    return rest.length > 0 && rest.every(s => { const m = s.match(/^([\p{Lu}][\p{L}'’ -]{0,30}?)\s?:$/u); return m && isLabel(m[1]); });
  };
  // A text → [{n: narration} | {q: line, who?: label, tag?: words after it}]
  function parse(t){
    const re = new RegExp(QUOTE.source, 'g'), raw = [];
    let last = 0, m;
    while((m = re.exec(t))){ const pre = m[2] || ''; raw.push({n: t.slice(last, m.index + pre.length)}); raw.push({q: (m[1] || m[3]).trim()}); last = re.lastIndex; }
    raw.push({n: t.slice(last)});
    raw.forEach((r, i) => {
      if(r.n === undefined) return;
      let s = r.n.trim();
      const q = raw[i+1], lm = q && s.match(END_LABEL);
      if(lm && isLabel(lm[1])){ q.who = lm[1].trim(); s = s.slice(0, lm.index).trim(); }
      const p = raw[i-1];                                                  // « … » demande Inge. / '…,' zegt hij.
      if(p && p.q !== undefined && (/^[,;]/.test(s) || /^\p{Ll}/u.test(s))) p.tag = s.replace(/^[,;]\s*/, '').split(/[.!?…]/)[0];
      r.n = s;
    });
    return raw;
  }

  // [{n} | {q, who, tag}, each with an optional row] → [{t, v, row}]
  function plan(items){
    const narrated = items.some(it => it.n), mentions = [], subjects = [], people = new Map(), used = {f: 0, m: 0}, said = [], out = [];
    // il / elle / hij / ze: the last person of that gender who did something (a subject), else the last one named
    const resolve = r => {
      if(!r || !r.pron) return r || null;
      for(const from of [subjects, mentions]) for(let k = from.length - 1; k >= 0; k--) if(from[k].g === r.pron) return from[k];
      for(let k = mentions.length - 1; k >= 0; k--) if(!mentions[k].g){ mentions[k].g = r.pron; return mentions[k]; }   // haar collega … Hij zegt
      return {id: '?' + r.pron, g: r.pron};
    };
    const note = refs => refs.forEach(r => { if(!r.pron && !r.narr) mentions.push(r); });
    let intro = null, lastSubj = null, gap = false;
    for(const it of items){
      if(it.n !== undefined){
        if(!it.n) continue;
        for(const s of it.n.split(/(?<=[.!?…])\s+/)){
          const refs = persons(s), subj = resolve(refs[0]);
          note(refs);
          if(subj && !subj.narr){ subjects.push(subj); lastSubj = subj; }
          intro = !/:\s*$/.test(s) ? null : toks(s).some(w => READ.has(lc(w))) ? {narr: true} : subj;
        }
        gap = true;
        out.push({t: it.n, v: '', row: it.row});
        continue;
      }
      let sp = it.who ? resolve(labelRef(it.who)) : intro || (it.tag && resolve(persons(it.tag)[0])) || (gap && lastSubj) || null;
      if(!sp){                                                             // two lines in a row: the other person answers
        const prev = said[said.length - 1], other = [...said].reverse().find(id => id !== prev) || [...mentions].reverse().find(x => x.id !== prev)?.id;
        sp = other ? people.has(other) ? {id: other} : mentions.findLast(x => x.id === other) : {id: '?' + said.length};
      }
      intro = null; gap = false;
      if(sp.narr){ out.push({t: it.q, v: '', row: it.row}); continue; }
      let p = people.get(sp.id);
      if(!p){
        const prevG = said.length ? people.get(said[said.length - 1]).g : F;
        const g = sp.g || (prevG === F ? M : F);
        const pool = g === F ? (narrated ? VOICES.fn : VOICES.f) : VOICES.m;
        p = {g, v: pool[used[g]++ % pool.length], known: !!sp.g};
        people.set(sp.id, p);
      }
      mentions.push({id: sp.id, g: p.g}); subjects.push({id: sp.id, g: p.g}); said.push(sp.id);
      out.push({t: it.q, v: p.v, row: it.row, who: sp.id, known: p.known});
    }
    return out;
  }

  return {
    isScript,
    // A reading text → [{t, v}]. A text without dialogue is one part in the usual voice.
    parts: t => /[«']/.test(t) ? plan(parse(t)) : [{t, v: ''}],
    // Story rows ({who, sp, t:[text, …]}) → one list of parts per row
    rows: rows => {
      const items = rows.flatMap((r, row) => r.who ? [{q: r.t[0], who: r.sp || r.who, row}] : parse(r.t[0]).map(x => ({...x, row})));
      const all = plan(items);
      return rows.map((_, i) => all.filter(p => p.row === i));
    }
  };
})();
