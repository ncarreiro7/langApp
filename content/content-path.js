// Learning path: the order lessons are offered in, grouped into stages shown as headings in the lesson list.
// Each lesson comes after the lessons it relies on (for example tu / vous after être, the -er verbs and the possessives).
// Every lesson id must appear exactly once, and all lessons of a stage must have the same level (tools/check.mjs checks both).
// Stage: [title en, title pt, [lesson ids in order]].
const PATH = {
fr:[
 ["First words","Primeiras palavras",["fr-salutations","fr-nom","fr-merci","fr-origine","fr-habiter","fr-alphabet","fr-nombres","fr-nombres2"]],
 ["Simple sentences","Frases simples",["fr-etre","fr-articles","fr-voudrais","fr-avoir","fr-er","fr-negation","fr-questions","fr-parler"]],
 ["People and things","Pessoas e coisas",["fr-possessifs","fr-tuvous","fr-adjectifs","fr-pluriel","fr-decrire","fr-ce","fr-leun"]],
 ["Daily life","Dia a dia",["fr-aller","fr-faire","fr-heure","fr-pronominaux","fr-manger","fr-aimer","fr-prendre","fr-vouloir","fr-pouvoir","fr-devoir","fr-besoin"]],
 ["Home and town","Casa e cidade",["fr-maison","fr-prepositions","fr-mettre","fr-directions","fr-meteo"]],
 ["More verbs","Mais verbos",["fr-ir","fr-re","fr-partir","fr-voir","fr-lire","fr-ecrire"]],
 ["Past and future","Passado e futuro",["fr-futur","fr-passe","fr-venir","fr-savoir","fr-dire"]],
 ["Going further","Ir mais longe",["fr-comparaison","fr-pronoms","fr-imparfait","fr-si"]]
],
nl:[
 ["First words","Primeiras palavras",["nl-begroeten","nl-naam","nl-bedankt","nl-afkomst","nl-wonen","nl-alfabet","nl-getallen","nl-getallen2"]],
 ["Simple sentences","Frases simples",["nl-zijn","nl-lidwoorden","nl-wilgraag","nl-hebben","nl-regel","nl-ontkenning","nl-vragen","nl-spreken"]],
 ["People and things","Pessoas e coisas",["nl-bezit","nl-jiju","nl-adjectieven","nl-meervoud","nl-beschrijven","nl-deze","nl-deeen"]],
 ["Daily life","Dia a dia",["nl-gaan","nl-tijd","nl-inversie","nl-doenmaken","nl-wederkerend","nl-eten","nl-graag","nl-willen","nl-kunnen","nl-moeten","nl-mogen","nl-nodig"]],
 ["Home and town","Casa e cidade",["nl-huis","nl-voorzetsels","nl-zetten","nl-weg","nl-weer"]],
 ["Past and future","Passado e futuro",["nl-perfectum","nl-scheidbaar","nl-komen","nl-weten","nl-zeggen"]],
 ["Going further","Ir mais longe",["nl-vergelijken","nl-pronomen","nl-bijzin","nl-als","nl-imperfectum"]]
]};
