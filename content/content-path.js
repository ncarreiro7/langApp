// Learning path: the Course order (grammar, verbs and real-life situations), grouped into stages.
// Standalone word lessons (…-w-…) live in PACKS below so learners can study vocabulary packs alongside the Course
// without blocking core grammar. Every lesson appears in either PATH or PACKS exactly once (tools/check.mjs checks this).
const PATH = {
fr:[
 ["First words","Primeiras palavras",["fr-salutations","fr-nom","fr-merci","fr-etre","fr-alphabet","fr-nombres","fr-nombres2","fr-articles","fr-pardon"]],
 ["Simple sentences","Frases simples",["fr-er","fr-origine","fr-habiter","fr-voudrais","fr-avoir"]],
 ["Asking and answering","Perguntar e responder",["fr-questions","fr-negation","fr-parler"]],
 ["People and things","Pessoas e coisas",["fr-possessifs","fr-tuvous","fr-adjectifs","fr-pluriel","fr-decrire","fr-ce","fr-leun","fr-cest"]],
 ["Daily life","Dia a dia",["fr-aller","fr-faire","fr-heure","fr-pronominaux","fr-manger","fr-aimer","fr-prendre","fr-vouloir","fr-pouvoir","fr-devoir","fr-ilfaut","fr-besoin","fr-hier","fr-futur"]],
 ["Home and town","Casa e cidade",["fr-maison","fr-prepositions","fr-mettre","fr-imperatif","fr-directions","fr-meteo"]],
 ["More verbs","Mais verbos",["fr-ir","fr-re","fr-partir","fr-voir","fr-lire","fr-ecrire"]],
 ["Past and future","Passado e futuro",["fr-passe","fr-imparfait","fr-passe-imp","fr-venir","fr-savoir","fr-dire"]],
 ["Going further","Ir mais longe",["fr-comparaison","fr-pronoms","fr-toniques","fr-y","fr-en","fr-si"]],
 ["At the counter and on the phone","No balcão e ao telefone",["fr-depuis","fr-futur2"]],
 ["Home, work and health","Casa, trabalho e saúde",["fr-qui"]],
 ["Out and about","Lá fora",["fr-adverbes"]]
],
nl:[
 ["First words","Primeiras palavras",["nl-begroeten","nl-naam","nl-bedankt","nl-zijn","nl-alfabet","nl-getallen","nl-getallen2","nl-lidwoorden","nl-sorry"]],
 ["Simple sentences","Frases simples",["nl-regel","nl-afkomst","nl-wonen","nl-wilgraag","nl-hebben"]],
 ["Asking and answering","Perguntar e responder",["nl-vragen","nl-ontkenning","nl-spreken"]],
 ["People and things","Pessoas e coisas",["nl-bezit","nl-jiju","nl-adjectieven","nl-spelling","nl-meervoud","nl-beschrijven","nl-deze","nl-deeen","nl-inversie"]],
 ["Daily life","Dia a dia",["nl-gaan","nl-tijd","nl-doenmaken","nl-eten","nl-wederkerend","nl-graag","nl-willen","nl-kunnen","nl-moeten","nl-mogen","nl-nodig","nl-gisteren"]],
 ["Home and town","Casa e cidade",["nl-huis","nl-voorzetsels","nl-zetten","nl-staan","nl-imperatief","nl-weg","nl-weer"]],
 ["Past and future","Passado e futuro",["nl-perfectum","nl-scheidbaar","nl-komen","nl-weten","nl-zeggen"]],
 ["Going further","Ir mais longe",["nl-vergelijken","nl-pronomen","nl-bijzin","nl-volgorde","nl-diedat","nl-als","nl-imperfectum"]],
 ["At the counter and on the phone","No balcão e ao telefone",["nl-al","nl-zullen","nl-partikels"]],
 ["Home, work and health","Casa, trabalho e saúde",["nl-omte","nl-voorzetsel-v"]],
 ["Out and about","Lá fora",["nl-er","nl-worden","nl-verkleinwoorden"]]
]};

// Optional standalone Vocabulary packs, grouped by theme (shown in the Vocabulary packs tab on the home screen).
// Fourth item (optional): companion Course stage index where these words enter (used by tools/vocab.mjs).
const PACKS = {
fr:[
 ["A1 · Everyday basics","A1 · Bases do dia a dia",["fr-w-mots","fr-w-gens","fr-w-aliments","fr-w-ville","fr-w-verbes","fr-w-formes"],0,1],
 ["A1 · People & things","A1 · Pessoas e coisas",["fr-w-maison","fr-w-magasin","fr-w-couleurs","fr-w-jours"],3],
 ["A1 · Daily life & weather","A1 · Dia a dia e tempo",["fr-w-loisirs","fr-w-mois","fr-w-bureau","fr-w-sante","fr-w-meteo"],4],
 ["A2 · Counter, phone & money","A2 · Balcão, telefone e dinheiro",["fr-w-relier","fr-w-papiers","fr-w-telephone","fr-w-argent","fr-w-urgence","fr-w-quartier"],9],
 ["A2 · Home, work & health","A2 · Casa, trabalho e saúde",["fr-w-logement","fr-w-objets","fr-w-emploi","fr-w-docteur","fr-w-ecole","fr-w-emotions"],10],
 ["A2 · Out and about","A2 · Lá fora",["fr-w-transport","fr-w-achats","fr-w-repas","fr-w-voyage","fr-w-actions","fr-w-monde"],11]
],
nl:[
 ["A1 · Everyday basics","A1 · Bases do dia a dia",["nl-w-woordjes","nl-w-mensen","nl-w-eten","nl-w-stad","nl-w-werkwoorden","nl-w-vormen"],0,1],
 ["A1 · People & things","A1 · Pessoas e coisas",["nl-w-huis","nl-w-kleren","nl-w-kleuren","nl-w-dagen"],3],
 ["A1 · Daily life & weather","A1 · Dia a dia e tempo",["nl-w-vrijetijd","nl-w-maanden","nl-w-werk","nl-w-gezondheid","nl-w-weer"],4],
 ["A2 · Counter, phone & money","A2 · Balcão, telefone e dinheiro",["nl-w-relier","nl-w-papiers","nl-w-telephone","nl-w-argent","nl-w-urgence","nl-w-quartier"],8],
 ["A2 · Home, work & health","A2 · Casa, trabalho e saúde",["nl-w-logement","nl-w-objets","nl-w-emploi","nl-w-docteur","nl-w-ecole","nl-w-emotions"],9],
 ["A2 · Out and about","A2 · Lá fora",["nl-w-transport","nl-w-achats","nl-w-repas","nl-w-voyage","nl-w-actions","nl-w-monde"],10]
]};
