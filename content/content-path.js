// Learning path: the order lessons are offered in, grouped into stages shown as headings in the lesson list.
// Each lesson comes after the lessons it relies on (for example tu / vous after être, the -er verbs and the possessives).
// Every lesson id must appear exactly once, and all lessons of a stage must have the same level (tools/check.mjs checks both).
// Stage: [title en, title pt, [lesson ids in order]].
// Lessons called …-w-… are word lessons (content-words-*.js): they teach the words the next grammar lessons use.
const PATH = {
fr:[
 ["First words","Primeiras palavras",["fr-salutations","fr-nom","fr-merci","fr-origine","fr-habiter","fr-alphabet","fr-nombres","fr-nombres2"]],
 ["Simple sentences","Frases simples",["fr-etre","fr-w-mots","fr-w-gens","fr-w-aliments","fr-w-ville","fr-voudrais","fr-avoir","fr-er","fr-w-verbes","fr-w-formes","fr-articles"]],
 ["Asking and answering","Perguntar e responder",["fr-negation","fr-questions","fr-parler"]],
 ["People and things","Pessoas e coisas",["fr-w-maison","fr-w-magasin","fr-w-couleurs","fr-possessifs","fr-tuvous","fr-adjectifs","fr-pluriel","fr-w-jours","fr-decrire","fr-ce","fr-leun","fr-cest"]],
 ["Daily life","Dia a dia",["fr-w-loisirs","fr-aller","fr-faire","fr-w-mois","fr-heure","fr-pronominaux","fr-manger","fr-hier","fr-aimer","fr-prendre","fr-vouloir","fr-pouvoir","fr-w-bureau","fr-devoir","fr-ilfaut","fr-w-sante","fr-besoin","fr-futur"]],
 ["Home and town","Casa e cidade",["fr-maison","fr-prepositions","fr-mettre","fr-imperatif","fr-directions","fr-w-meteo","fr-meteo"]],
 ["More verbs","Mais verbos",["fr-ir","fr-re","fr-partir","fr-voir","fr-lire","fr-ecrire"]],
 ["Past and future","Passado e futuro",["fr-passe","fr-venir","fr-savoir","fr-dire"]],
 ["Going further","Ir mais longe",["fr-comparaison","fr-pronoms","fr-toniques","fr-y","fr-en","fr-imparfait","fr-passe-imp","fr-si"]],
 ["At the counter and on the phone","No balcão e ao telefone",["fr-w-relier","fr-depuis","fr-w-papiers","fr-w-telephone","fr-futur2","fr-w-argent","fr-w-urgence","fr-w-quartier"]],
 ["Home, work and health","Casa, trabalho e saúde",["fr-w-logement","fr-qui","fr-w-objets","fr-w-emploi","fr-w-docteur","fr-w-ecole","fr-w-emotions"]],
 ["Out and about","Lá fora",["fr-w-transport","fr-w-achats","fr-adverbes","fr-w-repas","fr-w-voyage","fr-w-actions","fr-w-monde"]]
],
nl:[
 ["First words","Primeiras palavras",["nl-begroeten","nl-naam","nl-bedankt","nl-afkomst","nl-wonen","nl-alfabet","nl-getallen","nl-getallen2"]],
 ["Simple sentences","Frases simples",["nl-zijn","nl-w-woordjes","nl-lidwoorden","nl-w-mensen","nl-w-eten","nl-wilgraag","nl-hebben","nl-w-stad","nl-regel","nl-w-werkwoorden"]],
 ["Asking and answering","Perguntar e responder",["nl-w-vormen","nl-ontkenning","nl-vragen","nl-spreken"]],
 ["People and things","Pessoas e coisas",["nl-w-huis","nl-w-kleren","nl-w-kleuren","nl-bezit","nl-jiju","nl-adjectieven","nl-meervoud","nl-spelling","nl-w-dagen","nl-beschrijven","nl-deze","nl-deeen","nl-inversie"]],
 ["Daily life","Dia a dia",["nl-w-vrijetijd","nl-gaan","nl-w-maanden","nl-tijd","nl-doenmaken","nl-wederkerend","nl-eten","nl-gisteren","nl-graag","nl-willen","nl-kunnen","nl-w-werk","nl-moeten","nl-mogen","nl-w-gezondheid","nl-nodig"]],
 ["Home and town","Casa e cidade",["nl-huis","nl-voorzetsels","nl-zetten","nl-staan","nl-imperatief","nl-weg","nl-w-weer","nl-weer"]],
 ["Past and future","Passado e futuro",["nl-perfectum","nl-scheidbaar","nl-komen","nl-weten","nl-zeggen"]],
 ["Going further","Ir mais longe",["nl-vergelijken","nl-pronomen","nl-bijzin","nl-volgorde","nl-diedat","nl-als","nl-imperfectum"]],
 ["At the counter and on the phone","No balcão e ao telefone",["nl-w-relier","nl-al","nl-w-papiers","nl-zullen","nl-partikels","nl-w-telephone","nl-w-argent","nl-w-urgence","nl-w-quartier"]],
 ["Home, work and health","Casa, trabalho e saúde",["nl-w-logement","nl-omte","nl-voorzetsel-v","nl-w-objets","nl-w-emploi","nl-w-docteur","nl-w-ecole","nl-w-emotions"]],
 ["Out and about","Lá fora",["nl-w-transport","nl-w-achats","nl-er","nl-worden","nl-w-repas","nl-w-voyage","nl-verkleinwoorden","nl-w-actions","nl-w-monde"]]
]};
