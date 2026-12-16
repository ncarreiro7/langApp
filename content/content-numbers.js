// Numbers, prices and times to understand by ear. Belgian French: septante, nonante. NUMS[lang][kind] = [[what is said, digits], …]
const numText = (lang, n) => {
  if(lang === 'fr'){
    const u = ['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf'];
    const t = [,,'vingt','trente','quarante','cinquante','soixante','septante','quatre-vingt','nonante'];
    if(n < 20) return u[n];
    if(n < 100){ const a = Math.floor(n/10), b = n%10; return b ? t[a] + (b === 1 && a !== 8 ? '-et-un' : '-' + u[b]) : t[a] + (a === 8 ? 's' : ''); }
    if(n < 1000){ const h = Math.floor(n/100), r = n%100; return (h > 1 ? u[h] + ' cent' + (r ? '' : 's') : 'cent') + (r ? ' ' + numText(lang, r) : ''); }
    const k = Math.floor(n/1000), r = n%1000; return (k > 1 ? numText(lang, k) + ' ' : '') + 'mille' + (r ? ' ' + numText(lang, r) : '');
  }
  const u = ['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf','dertien','veertien','vijftien','zestien','zeventien','achttien','negentien'];
  const t = [,,'twintig','dertig','veertig','vijftig','zestig','zeventig','tachtig','negentig'];
  if(n < 20) return u[n];
  if(n < 100){ const a = Math.floor(n/10), b = n%10; return b ? u[b] + (/e$/.test(u[b]) ? 'ën' : 'en') + t[a] : t[a]; }
  if(n < 1000){ const h = Math.floor(n/100), r = n%100; return (h > 1 ? u[h] : '') + 'honderd' + (r ? numText(lang, r) : ''); }
  const k = Math.floor(n/1000), r = n%1000; return (k > 1 ? numText(lang, k) : '') + 'duizend' + (r ? ' ' + numText(lang, r) : '');
};
// The translation of a French and Dutch pair: one text for both, or [for the French, for the Dutch] when they say slightly different things.
const each = (x, k) => Array.isArray(x) ? x[k] : x;
const NUMS = {fr:{}, nl:{}};
for(const l of ['fr','nl']){
  const N = n => numText(l, n), range = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
  NUMS[l].n20 = range(1, 20).map(n => [N(n), String(n)]);
  NUMS[l].n100 = [...range(21, 99), 100, 110, 125, 150, 175, 200, 250, 318, 450, 500, 675, 780, 850, 999, 1000, 1200].map(n => [N(n), String(n)]);
  const euro = (n) => l === 'fr' ? (n > 1 ? 'euros' : 'euro') : 'euro';
  NUMS[l].eur = [[1,50],[2,20],[2,80],[3,50],[4,75],[6,90],[7,30],[8,40],[9,99],[12,50],[13,20],[14,60],[16,70],[19,95],[24,90],[35,50],[47,80],[59,90],[68,25],[72,40],[79,99],[85,60],[92,30],[95,75],[24,0],[70,0],[80,0],[90,0],[120,0],[750,0]]
    .map(([a, b]) => [`${N(a)} ${euro(a)}${b ? ' ' + N(b) : ''}`, b ? `${a},${String(b).padStart(2, '0')}` : `${a},00`]);
  const hr = h => l === 'fr' ? (h === 12 ? 'midi' : `${h === 1 ? 'une' : N(h)} heure${h > 1 ? 's' : ''}`) : `${N(h)} uur`, nx = h => N(h === 12 ? 1 : h + 1);
  NUMS[l].time = [1,2,3,4,5,6,7,8,9,10,11,12].flatMap(h => l === 'fr'
    ? [[hr(h), `${h}:00`], [`${hr(h)} et demi${h === 12 ? '' : 'e'}`, `${h}:30`], [`${hr(h)} et quart`, `${h}:15`]]
    : [[hr(h), `${h}:00`], [`half ${nx(h)}`, `${h}:30`], [`kwart over ${N(h)}`, `${h}:15`]]);
}
