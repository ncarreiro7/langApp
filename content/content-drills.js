// Drills: change a sentence from memory (make it negative, ask it, put it in the past…). Grammar lessons draw from them
// in practice, in reviews and in the checkpoints. Only words taught up to their lesson (tools/vocab.mjs checks this).
// drill([lesson fr, lesson nl], rows)   null as a lesson or a cue: that language has none
//   row: [task, cue fr, answer fr, cue nl, answer nl, en, pt]   en / pt translate the answer
//   task: a key of DTASK in practice.js (neg, q, past, fut, pl, formal, inf, gap, pron, order, ans, cmp, small, say),
//         or "start:<word>" / "join:<word>". Give "fr|nl" tasks as ['task fr', 'task nl'].
//   When the two sentences differ, en and pt are [for fr, for nl].
//   answer: "one|another": every good answer. With gap, the cue has ___ and the answer is only the missing part.
const DRILLS = {fr:{}, nl:{}};
const one = (x, k) => Array.isArray(x) ? x[k] : x;
const drill = (ids, rows) => ['fr','nl'].forEach((l, k) => { if(!ids[k]) return;
  DRILLS[l][ids[k]] = (DRILLS[l][ids[k]] || []).concat(rows.filter(r => r[1+k*2]).map(r => [Array.isArray(r[0]) ? r[0][k] : r[0], r[1+k*2], r[2+k*2], one(r[5], k), one(r[6], k)])); });

/* ───── Stage 2–3 ───── */
drill(['fr-articles','nl-lidwoorden'],[
["gap","Je mange ___ pain.","du",null,null,"I'm eating bread.","Como pão."],
["gap","Elle mange ___ viande.","de la",null,null,"She's eating meat.","Ela come carne."],
["gap","Je voudrais ___ eau.","de l'|de l’|une",null,null,"I'd like some water.","Queria água."],
["gap","Nous mangeons ___ frites.","des",null,null,"We're eating chips.","Comemos batatas fritas."],
["gap","J'habite dans ___ maison.","une",null,null,"I live in a house.","Moro numa casa."],
["gap","C'est ___ voiture de Marie.","la",null,null,"It's Marie's car.","É o carro da Marie."],
["gap","Je mange avec ___ homme.","un",null,null,"I'm eating with a man.","Estou a comer com um homem."],
["gap","Je voudrais ___ lait.","du",null,null,"I'd like some milk.","Queria leite."],
["gap",null,null,"___ huis is groot.","Het","The house is big.","A casa é grande."],
["gap",null,null,"___ vrouw is moe.","De","The woman is tired.","A mulher está cansada."],
["gap",null,null,"___ meisje is blij.","Het","The girl is happy.","A menina está contente."],
["gap",null,null,"Ik ben ___ man.","een","I'm a man.","Sou um homem."],
["gap",null,null,"___ kind is ziek.","Het","The child is ill.","A criança está doente."],
["gap",null,null,"___ straat is klein.","De","The street is small.","A rua é pequena."],
["gap",null,null,"Een koffie met ___ broodje, alstublieft.","een","A coffee with a small bread (sandwich), please.","Um café com um pãozinho, por favor."],
["gap",null,null,"___ stad is groot.","De","The city is big.","A cidade é grande."]]);

drill(['fr-voudrais','nl-wilgraag'],[
["formal","Je veux un café.","Je voudrais un café.|Je voudrais un café, s'il vous plaît.","Ik wil een koffie.","Ik wil graag een koffie.|Ik had graag een koffie.|Ik wil graag een koffie, alstublieft.|Ik zou graag een koffie willen.","I'd like a coffee.","Queria um café."],
["formal","Je veux l'addition.","Je voudrais l'addition.|Je voudrais l'addition, s'il vous plaît.","Ik wil de rekening.","Ik wil graag de rekening.|Ik had graag de rekening.|Ik wil graag de rekening, alstublieft.|Ik zou graag de rekening willen.","I'd like the bill.","Queria a conta."],
["gap","J'ai besoin ___ aide.","d'|d’","Ik heb hulp ___.","nodig","I need help.","Preciso de ajuda."],
["gap","Je ___ payer, s'il vous plaît.","voudrais","Ik ___ graag betalen.","wil","I'd like to pay.","Queria pagar."],
["formal","Je veux une table.","Je voudrais une table.|Je voudrais une table, s'il vous plaît.","Ik wil een tafel.","Ik wil graag een tafel.|Ik had graag een tafel.|Ik wil graag een tafel, alstublieft.|Ik zou graag een tafel willen.","I'd like a table.","Queria uma mesa."],
["gap","Je voudrais ___ une table.","réserver","Ik wil graag een tafel ___.","reserveren","I'd like to book a table.","Queria reservar uma mesa."],
["formal","Je veux réserver.","Je voudrais réserver.|Je voudrais réserver, s'il vous plaît.","Ik wil reserveren.","Ik wil graag reserveren.|Ik wil graag reserveren, alstublieft.","I'd like to make a booking.","Queria reservar."],
["formal","Je veux une bière.","Je voudrais une bière.|Je voudrais une bière, s'il vous plaît.","Ik wil een bier.","Ik wil graag een bier.|Ik had graag een bier.|Ik wil graag een bier, alstublieft.|Ik zou graag een bier willen.","I'd like a beer.","Queria uma cerveja."]]);

drill(['fr-negation','nl-ontkenning'],[
["neg","Je suis fatigué.","Je ne suis pas fatigué.","Ik ben moe.","Ik ben niet moe.","I'm not tired.","Não estou cansado."],
["neg","J'ai une voiture.","Je n'ai pas de voiture.","Ik heb een auto.","Ik heb geen auto.","I don't have a car.","Não tenho carro."],
["neg","Elle travaille aujourd'hui.","Elle ne travaille pas aujourd'hui.","Ze werkt vandaag.","Ze werkt vandaag niet.|Ze werkt niet vandaag.","She isn't working today.","Ela não trabalha hoje."],
["neg","Il mange de la viande.","Il ne mange pas de viande.","Hij eet vlees.","Hij eet geen vlees.","He doesn't eat meat.","Ele não come carne."],
["neg","Nous avons faim.","Nous n'avons pas faim.","Wij hebben honger.","Wij hebben geen honger.","We aren't hungry.","Não temos fome."],
["neg","J'habite ici.","Je n'habite pas ici.","Ik woon hier.","Ik woon hier niet.|Ik woon niet hier.","I don't live here.","Não moro aqui."],
["neg","Vous parlez anglais.","Vous ne parlez pas anglais.",null,null,"You don't speak English.","Não fala inglês."],
["neg",null,null,"Ik drink koffie.","Ik drink geen koffie.","I don't drink coffee.","Não bebo café."],
["gap","Je ne fume ___ : zéro !","jamais|pas","Ik rook ___: nul!","nooit|niet","I never smoke.","Nunca fumo."],
["neg","Je comprends.","Je ne comprends pas.","Ik begrijp het.","Ik begrijp het niet.","I don't understand.","Não percebo."]]);

drill(['fr-questions','nl-vragen'],[
["q","Tu habites ici.","Tu habites ici ?|Est-ce que tu habites ici ?|Habites-tu ici ?","Je woont hier.","Woon je hier?|Woon jij hier?","Do you live here?","Moras aqui?"],
["q","Vous êtes belge.","Vous êtes belge ?|Êtes-vous belge ?|Est-ce que vous êtes belge ?","U bent Belg.","Bent u Belg?","Are you Belgian?","É belga?"],
["q","Vous avez une carte.","Vous avez une carte ?|Est-ce que vous avez une carte ?|Avez-vous une carte ?","U hebt een kaart.","Hebt u een kaart?","Do you have a card?","Tem um cartão?"],
["gap","___ habitez-vous ?","Où","___ woont u?","Waar","Where do you live?","Onde mora?"],
["gap","Ça coûte ___ ?","combien","___ kost het?","Hoeveel","How much does it cost?","Quanto custa?"],
["gap","___ vous appelez-vous ?","Comment","___ heet u?","Hoe","What's your name?","Como se chama?"],
["q","Tu parles anglais.","Tu parles anglais ?|Est-ce que tu parles anglais ?|Parles-tu anglais ?","Je werkt vandaag.","Werk je vandaag?|Werk jij vandaag?",["Do you speak English?","Are you working today?"],["Falas inglês?","Trabalhas hoje?"]],
["q","Elle travaille aujourd'hui.","Elle travaille aujourd'hui ?|Est-ce qu'elle travaille aujourd'hui ?|Travaille-t-elle aujourd'hui ?","Ze werkt vandaag.","Werkt ze vandaag?|Werkt zij vandaag?","Is she working today?","Ela trabalha hoje?"],
["q","Vous avez du pain.","Vous avez du pain ?|Est-ce que vous avez du pain ?|Avez-vous du pain ?","U hebt brood.","Hebt u brood?","Do you have bread?","Tem pão?"]]);

/* ───── Stage 4 ───── */
drill(['fr-possessifs','nl-bezit'],[
["gap","C'est ___ (je) mère.","ma","Dat is ___ (ik) moeder.","mijn","It's my mother.","É a minha mãe."],
["gap","C'est ___ (tu) frère ?","ton","Is dat ___ (jij) broer?","je|jouw","Is that your brother?","É o teu irmão?"],
["gap","Il cherche ___ (il) clé.","sa","Hij zoekt ___ (hij) sleutel.","zijn","He's looking for his key.","Ele procura a chave dele."],
["gap","Elle est avec ___ (elle) mari.","son","Ze is met ___ (zij) man.","haar","She's with her husband.","Ela está com o marido."],
["gap","___ (nous) enfants sont à l'école.","Nos","___ (wij) kinderen zijn op school.","Onze","Our children are at school.","Os nossos filhos estão na escola."],
["gap","___ (nous) maison est petite.","Notre","___ (wij) huis is klein.","Ons","Our house is small.","A nossa casa é pequena."],
["gap","Quel est ___ (vous) nom ?","votre","Wat is ___ (u) naam?","uw","What is your name?","Qual é o seu nome?"],
["gap","Ce sont ___ (ils) parents.","leurs",null,null,"They're their parents.","São os pais deles."],
["gap","___ (je) amie s'appelle Sofia.","Mon",null,null,"My friend's name is Sofia.","A minha amiga chama-se Sofia."],
["gap",null,null,"Dat is ___ (zij, meer mensen) auto.","hun","That's their car.","É o carro deles."]]);

drill(['fr-tuvous','nl-jiju'],[
["formal","Tu habites où ?","Vous habitez où ?|Où habitez-vous ?|Où est-ce que vous habitez ?","Waar woon je?","Waar woont u?","Where do you live?","Onde mora?"],
["formal","Tu peux répéter ?","Vous pouvez répéter ?|Pouvez-vous répéter ?|Est-ce que vous pouvez répéter ?","Kun je dat herhalen?","Kunt u dat herhalen?","Can you repeat that?","Pode repetir?"],
["inf","Comment allez-vous ?","Comment vas-tu ?|Comment tu vas ?|Tu vas bien ?|Comment ça va ?|Ça va ?",null,null,"How are you?","Como estás?"],
["inf","Excusez-moi !","Excuse-moi !","Dank u wel!","Dank je wel!",["Excuse me!","Thank you!"],["Desculpa!","Obrigado!"]],
["formal","Quel est ton nom ?","Quel est votre nom ?","Wat is je naam?","Wat is uw naam?","What is your name?","Qual é o seu nome?"],
["inf","Vous avez une voiture ?","Tu as une voiture ?|As-tu une voiture ?","Hebt u een auto?","Heb je een auto?|Heb jij een auto?","Do you have a car?","Tens carro?"],
["formal","S'il te plaît !","S'il vous plaît !","Alsjeblieft!","Alstublieft!","Please!","Por favor!"],
["inf","Vous travaillez ici ?","Tu travailles ici ?|Travailles-tu ici ?","Werkt u hier?","Werk je hier?|Werk jij hier?","Do you work here?","Trabalhas aqui?"],
["formal",null,null,"Ben je ziek?","Bent u ziek?","Are you ill?","Está doente?"]]);

drill(['fr-adjectifs','nl-adjectieven'],[
["gap","une ___ (petit) maison","petite","een ___ (klein) huis","klein","a small house","uma casa pequena"],
["gap","la voiture ___ (blanc)","blanche","de ___ (wit) auto","witte","the white car","o carro branco"],
["gap","une ___ (beau) ville","belle","een ___ (mooi) stad","mooie","a beautiful city","uma cidade bonita"],
["gap","Elle est ___ (fatigué).","fatiguée",null,null,"She's tired.","Ela está cansada."],
["gap","une ___ (nouveau) chemise","nouvelle","een ___ (nieuw) hemd","nieuw","a new shirt","uma camisa nova"],
["gap","des chaussures ___ (noir)","noires","de ___ (zwart) schoenen","zwarte",["black shoes","the black shoes"],["sapatos pretos","os sapatos pretos"]],
["gap","une ___ (bon) soupe","bonne","de ___ (lekker) soep","lekkere",["a good soup","the good soup"],["uma boa sopa","a boa sopa"]],
["gap","une ___ (vieux) dame","vieille","een ___ (oud) vrouw","oude","an old lady","uma senhora idosa"],
["gap","Le pantalon est ___ (gris).","gris","De broek is ___ (grijs).","grijs","The trousers are grey.","As calças são cinzentas."],
["gap",null,null,"het ___ (groot) huis","grote","the big house","a casa grande"],
["gap",null,null,"een ___ (rood) jas","rode","a red coat","um casaco vermelho"]]);

drill(['fr-pluriel','nl-meervoud'],[
["gap","deux ___ (livre)","livres","twee ___ (boek)","boeken","two books","dois livros"],
["gap","trois ___ (enfant)","enfants","drie ___ (kind)","kinderen","three children","três crianças"],
["gap","deux ___ (gâteau)","gâteaux","twee ___ (taart)","taarten","two cakes","dois bolos"],
["gap","deux ___ (journal)","journaux","twee ___ (krant)","kranten","two newspapers","dois jornais"],
["gap","deux ___ (bus)","bus","twee ___ (auto)","auto's",["two buses","two cars"],["dois autocarros","dois carros"]],
["pl","La pomme est rouge.","Les pommes sont rouges.","De appel is rood.","De appels zijn rood.","The apples are red.","As maçãs são vermelhas."],
["pl","L'enfant est malade.","Les enfants sont malades.","Het kind is ziek.","De kinderen zijn ziek.","The children are ill.","As crianças estão doentes."],
["pl","Le magasin est petit.","Les magasins sont petits.","De winkel is klein.","De winkels zijn klein.","The shops are small.","As lojas são pequenas."],
["gap","les ___ (œil) bleus","yeux","twee ___ (huis)","huizen",["blue eyes","two houses"],["olhos azuis","duas casas"]],
["gap",null,null,"drie ___ (man)","mannen","three men","três homens"]]);

drill(['fr-decrire','nl-beschrijven'],[
["gap","Elle ___ les cheveux blonds.","a","Ze ___ blond haar.","heeft","She has blond hair.","Ela tem o cabelo louro."],
["gap","Il ___ des lunettes.","porte|a","Hij ___ een bril.","draagt|heeft","He wears glasses.","Ele usa óculos."],
["gap","Elle est très ___ (gentil).","gentille","Ze is heel ___ (kind, nice).","vriendelijk|lief|sympathiek|aardig","She's very kind.","Ela é muito simpática."],
["gap","Tu ressembles ___ ta mère.","à","Je lijkt ___ je moeder.","op","You look like your mother.","És parecido com a tua mãe."],
["neg","Il est grand.","Il n'est pas grand.","Hij is groot.","Hij is niet groot.","He isn't tall.","Ele não é alto."],
["neg","Elle a les cheveux longs.","Elle n'a pas les cheveux longs.","Ze heeft lang haar.","Ze heeft geen lang haar.","She doesn't have long hair.","Ela não tem o cabelo comprido."],
["q","Il est sérieux.","Il est sérieux ?|Est-ce qu'il est sérieux ?|Est-il sérieux ?","Hij is serieus.","Is hij serieus?","Is he serious?","Ele é sério?"],
["gap","C'est la femme ___ porte une robe.","qui",null,null,"It's the woman who is wearing a dress.","É a mulher que usa um vestido."]]);

drill(['fr-ce','nl-deze'],[
["gap","___ livre est intéressant.","Ce","___ boek hier is interessant.","Dit","This book is interesting.","Este livro é interessante."],
["gap","___ maison est grande.","Cette","___ straat hier is lang.","Deze",["This house is big.","This street is long."],["Esta casa é grande.","Esta rua é comprida."]],
["gap","___ hôtel est cher.","Cet","___ hotel daar is duur.","Dat",["This hotel is expensive.","That hotel is expensive."],["Este hotel é caro.","Aquele hotel é caro."]],
["gap","___ chaussures sont petites.","Ces","___ schoenen hier zijn klein.","Deze","These shoes are small.","Estes sapatos são pequenos."],
["gap","Je voudrais ___ pull, s'il vous plaît.","ce","Ik wil graag ___ trui daar.","die",["I'd like this jumper, please.","I'd like that jumper."],["Queria esta camisola, por favor.","Queria essa camisola."]],
["pl","Ce pantalon est cher.","Ces pantalons sont chers.","Deze broek is duur.","Deze broeken zijn duur.","These trousers are expensive.","Estas calças são caras."],
["gap","___ ville est jolie.","Cette","___ huis daar is mooi.","Dat",["This city is pretty.","That house is beautiful."],["Esta cidade é bonita.","Aquela casa é bonita."]],
["gap","___ enfant est gentil.","Cet","___ man daar is mijn buurman.","Die",["This child is kind.","That man is my neighbour."],["Esta criança é simpática.","Aquele homem é meu vizinho."]]]);

drill(['fr-cest','nl-deze'],[
["gap","Il y a ___ café dans ma rue.","un","Er is ___ café in mijn straat.","een","There's a café in my street.","Há um café na minha rua."],
["gap","___ café de ma rue est petit.","Le","___ café in mijn straat is klein.","Het","The café in my street is small.","O café da minha rua é pequeno."],
["gap","J'aime ___ chocolat.","le",null,null,"I like chocolate.","Gosto de chocolate."],
["gap","Je cherche ___ appartement.","un","Ik zoek ___ appartement.","een","I'm looking for a flat.","Procuro um apartamento."],
["gap","Où est ___ gare ?","la","Waar is ___ station?","het","Where is the station?","Onde é a estação?"],
["gap","Tu peux fermer ___ porte ?","la","Kun je ___ deur sluiten?","de","Can you close the door?","Podes fechar a porta?"],
["gap","C'est ___ bon restaurant.","un","Dat is ___ goed restaurant.","een","It's a good restaurant.","É um bom restaurante."],
["gap","Je déteste ___ bière.","la",null,null,"I hate beer.","Detesto cerveja."]]);

/* ───── Stage 5: daily life ───── */
drill(['fr-heure','nl-tijd'],[
["say","8:30","Il est huit heures et demie.|huit heures et demie|Il est huit heures trente.|huit heures trente","8:30","Het is half negen.|half negen","It's half past eight.","São oito e meia."],
["say","10:15","Il est dix heures et quart.|dix heures et quart|Il est dix heures quinze.|dix heures quinze","10:15","Het is kwart over tien.|kwart over tien","It's a quarter past ten.","São dez e um quarto."],
["say","6:45","Il est sept heures moins le quart.|sept heures moins le quart|Il est sept heures moins quart.|sept heures moins quart|Il est six heures quarante-cinq.|six heures quarante-cinq","6:45","Het is kwart voor zeven.|kwart voor zeven","It's a quarter to seven.","São sete menos um quarto."],
["say","3:00","Il est trois heures.|trois heures","3:00","Het is drie uur.|drie uur","It's three o'clock.","São três horas."],
["say","12:00","Il est midi.|midi|Il est douze heures.|douze heures","12:00","Het is twaalf uur.|twaalf uur","It's noon.","É meio-dia."],
["say","5:30","Il est cinq heures et demie.|cinq heures et demie|Il est cinq heures trente.|cinq heures trente","5:30","Het is half zes.|half zes","It's half past five.","São cinco e meia."],
["gap","Le cours commence ___ neuf heures.","à","Ik begin ___ negen uur.","om",["The lesson starts at nine.","I start at nine."],["A aula começa às nove.","Começo às nove."]],
["say","1:30","Il est une heure et demie.|une heure et demie|Il est une heure trente.|une heure trente","1:30","Het is half twee.|half twee","It's half past one.","É uma e meia."]]);

drill([null,'nl-inversie'],[
["start:Morgen",null,null,"Ik werk morgen.","Morgen werk ik.","I'm working tomorrow.","Amanhã trabalho."],
["start:Vandaag",null,null,"We eten vandaag vis.","Vandaag eten we vis.","Today we're having fish.","Hoje comemos peixe."],
["start:Op maandag",null,null,"Ik ga op maandag naar Gent.","Op maandag ga ik naar Gent.","On Monday I go to Ghent.","À segunda vou a Gante."],
["start:Nu",null,null,"Ze woont nu in Brussel.","Nu woont ze in Brussel.","Now she lives in Brussels.","Agora ela mora em Bruxelas."],
["start:Daarna",null,null,"Ik ga daarna naar huis.","Daarna ga ik naar huis.","After that I go home.","Depois vou para casa."],
["start:Vanavond",null,null,"Je kookt vanavond.","Vanavond kook je.","Tonight you're cooking.","Hoje à noite cozinhas tu."],
["start:Soms",null,null,"Hij drinkt soms thee.","Soms drinkt hij thee.","Sometimes he drinks tea.","Às vezes ele bebe chá."],
["start:Vandaag",null,null,"Mijn broer is vandaag ziek.","Vandaag is mijn broer ziek.","Today my brother is ill.","Hoje o meu irmão está doente."],
["start:In België",null,null,"We spreken in België Nederlands.","In België spreken we Nederlands.","In Belgium we speak Dutch.","Na Bélgica falamos holandês."]]);

drill(['fr-besoin','nl-nodig'],[
["gap","J'ai besoin ___ argent.","d'|d’","Ik heb geld ___.","nodig","I need money.","Preciso de dinheiro."],
["gap","Nous avons besoin ___ voiture.","de la|d'une","We ___ de auto nodig.","hebben","We need the car.","Precisamos do carro."],
["neg","J'ai besoin d'un sac.","Je n'ai pas besoin d'un sac.|Je n'ai pas besoin de sac.","Ik heb een zakje nodig.","Ik heb geen zakje nodig.","I don't need a bag.","Não preciso de um saco."],
["q","Vous avez besoin d'aide.","Vous avez besoin d'aide ?|Avez-vous besoin d'aide ?|Est-ce que vous avez besoin d'aide ?","U hebt hulp nodig.","Hebt u hulp nodig?","Do you need help?","Precisa de ajuda?"],
["gap","Elle ___ besoin de dormir.","a","Ze ___ tijd nodig.","heeft",["She needs to sleep.","She needs time."],["Ela precisa de dormir.","Ela precisa de tempo."]],
["neg","Ils ont besoin d'argent.","Ils n'ont pas besoin d'argent.","Ze hebben geld nodig.","Ze hebben geen geld nodig.","They don't need money.","Eles não precisam de dinheiro."],
["q","Tu as besoin d'un médecin.","Tu as besoin d'un médecin ?|As-tu besoin d'un médecin ?|Est-ce que tu as besoin d'un médecin ?","Je hebt een dokter nodig.","Heb je een dokter nodig?|Heb jij een dokter nodig?","Do you need a doctor?","Precisas de um médico?"]]);

/* ───── Stage 6: home and town ───── */
drill(['fr-maison','nl-huis'],[
["neg","Il y a un ascenseur.","Il n'y a pas d'ascenseur.","Er is een lift.","Er is geen lift.","There's no lift.","Não há elevador."],
["neg","Il y a une cave.","Il n'y a pas de cave.","Er is een tuin.","Er is geen tuin.",["There's no cellar.","There's no garden."],["Não há cave.","Não há jardim."]],
["q","Il y a un balcon.","Il y a un balcon ?|Est-ce qu'il y a un balcon ?|Y a-t-il un balcon ?","Er is een balkon.","Is er een balkon?","Is there a balcony?","Há varanda?"],
["gap","Il y a deux ___ (chambre).","chambres","Er ___ twee slaapkamers.","zijn","There are two bedrooms.","Há dois quartos."],
["neg","Il y a des chaises.","Il n'y a pas de chaises.","Er zijn stoelen.","Er zijn geen stoelen.","There are no chairs.","Não há cadeiras."],
["q","Il y a une salle de bain.","Il y a une salle de bain ?|Est-ce qu'il y a une salle de bain ?|Y a-t-il une salle de bain ?","Er is een badkamer.","Is er een badkamer?","Is there a bathroom?","Há casa de banho?"],
["gap","Mon appartement est ___ deuxième étage.","au","Er is een keuken ___ het gelijkvloers.","op",["My flat is on the second floor.","There's a kitchen on the ground floor."],["O meu apartamento é no segundo andar.","Há uma cozinha no rés do chão."]]]);

drill(['fr-prepositions','nl-voorzetsels'],[
["gap","La clé est ___ la table. (↓)","sous","De sleutel is ___ de tafel. (↓)","onder","The key is under the table.","A chave está debaixo da mesa."],
["gap","Le lait est ___ le frigo.","dans","De melk staat ___ de koelkast.","in","The milk is in the fridge.","O leite está no frigorífico."],
["gap","La banque est en face ___ gare.","de la","De bank is ___ het station. (↔)","tegenover","The bank is opposite the station.","O banco fica em frente à estação."],
["gap","J'habite à côté ___ parc.","du","Ik woon ___ het park. (✕|)","naast","I live next to the park.","Moro ao lado do parque."],
["gap","Le livre est ___ la table. (↑)","sur","Het boek ligt ___ de tafel. (↑)","op","The book is on the table.","O livro está em cima da mesa."],
["gap","Je suis ___ le médecin.","chez","Ik ben ___ de dokter.","bij","I'm at the doctor's.","Estou no médico."],
["gap","L'école est loin ___ centre.","du",null,null,"The school is far from the centre.","A escola fica longe do centro."],
["gap",null,null,"De apotheek is ___ de bank en de bakker.","tussen","The pharmacy is between the bank and the baker's.","A farmácia fica entre o banco e a padaria."]]);

drill(['fr-imperatif','nl-imperatief'],[
["order","Vous attendez ici.","Attendez ici !|Attendez ici.","Je wacht hier.","Wacht hier!|Wacht hier.",["Wait here!","Wait here!"],["Espere aqui!","Espera aqui!"]],
["order","Tu écoutes.","Écoute !|Écoute.","Je luistert.","Luister!|Luister.","Listen!","Ouve!"],
["order","Tu viens ici.","Viens ici !|Viens ici.","Je komt hier.","Kom hier!|Kom hier.","Come here!","Anda cá!"],
["order","Vous regardez.","Regardez !|Regardez.","Je kijkt.","Kijk!|Kijk.",["Look!","Look!"],["Olhe!","Olha!"]],
["order","Tu fermes la porte.","Ferme la porte !|Ferme la porte.","Je sluit de deur.","Sluit de deur!|Sluit de deur.","Close the door!","Fecha a porta!"],
["neg","Parle !","Ne parle pas !|Ne parle pas.",null,null,"Don't talk!","Não fales!"],
["order","Nous allons au parc.","Allons au parc !|Allons au parc.","Je drinkt water.","Drink water!|Drink water.",["Let's go to the park!","Drink water!"],["Vamos ao parque!","Bebe água!"]],
["neg","Fumez ici.","Ne fumez pas ici !|Ne fumez pas ici.","Rook hier.","Rook hier niet!|Rook hier niet.|Rook niet hier.",["Don't smoke here!","Don't smoke here!"],["Não fume aqui!","Não fumes aqui!"]]]);

drill(['fr-directions','nl-weg'],[
["gap","Tournez ___ droite.","à","Sla ___ (→).","rechtsaf","Turn right.","Vire à direita."],
["gap","Allez tout ___.","droit","Ga ___.","rechtdoor","Go straight on.","Siga em frente."],
["gap","La gare est ___ gauche.","à","Het station is ___ (←).","links","The station is on the left.","A estação fica à esquerda."],
["gap","Tournez à gauche ___ feu.","au","Sla linksaf ___ de verkeerslichten.","aan|bij","Turn left at the traffic lights.","Vire à esquerda no semáforo."],
["q","C'est loin.","C'est loin ?|Est-ce que c'est loin ?|Est-ce loin ?","Het is ver.","Is het ver?","Is it far?","É longe?"],
["order","Vous tournez à droite.","Tournez à droite !|Tournez à droite.","Je slaat linksaf.","Sla linksaf!|Sla linksaf.",["Turn right!","Turn left!"],["Vire à direita!","Vira à esquerda!"]],
["gap","___ est la pharmacie, s'il vous plaît ?","Où","___ is de apotheek, alstublieft?","Waar","Where is the pharmacy, please?","Onde é a farmácia, por favor?"]]);

drill(['fr-meteo','nl-weer'],[
["neg","Il fait froid.","Il ne fait pas froid.","Het regent.","Het regent niet.",["It isn't cold.","It isn't raining."],["Não está frio.","Não está a chover."]],
["q","Il fait beau.","Il fait beau ?|Est-ce qu'il fait beau ?|Fait-il beau ?","Het is mooi weer.","Is het mooi weer?","Is the weather nice?","Está bom tempo?"],
["gap","Il ___ mauvais aujourd'hui.","fait","Het ___ slecht weer vandaag.","is","The weather is bad today.","Hoje está mau tempo."],
["gap","Il y a du ___ aujourd'hui. (☀)","soleil","De zon ___ vandaag.","schijnt",["It's sunny today.","The sun is shining today."],["Hoje há sol.","Hoje o sol brilha."]],
["neg","Il neige en été.","Il ne neige pas en été.","Het sneeuwt in de zomer.","Het sneeuwt niet in de zomer.|Het sneeuwt in de zomer niet.","It doesn't snow in summer.","Não neva no verão."],
["q","Il neige.","Il neige ?|Est-ce qu'il neige ?|Neige-t-il ?","Het sneeuwt.","Sneeuwt het?","Is it snowing?","Está a nevar?"]]);

/* ───── Past and future ───── */
drill(['fr-futur','nl-gaan'],[
["fut","Je travaille demain.","Je vais travailler demain.","Ik werk morgen.","Ik ga morgen werken.","I'm going to work tomorrow.","Amanhã vou trabalhar."],
["fut","Nous mangeons à midi.","Nous allons manger à midi.","We eten vanavond.","We gaan vanavond eten.",["We're going to eat at noon.","We're going to eat tonight."],["Vamos comer ao meio-dia.","Hoje à noite vamos comer."]],
["fut","Elle achète une voiture.","Elle va acheter une voiture.","Ze koopt een auto.","Ze gaat een auto kopen.","She's going to buy a car.","Ela vai comprar um carro."],
["fut","Ils visitent Bruges.","Ils vont visiter Bruges.",null,null,"They're going to visit Bruges.","Eles vão visitar Bruges."],
["neg","Je vais sortir ce soir.","Je ne vais pas sortir ce soir.","Ik ga vandaag werken.","Ik ga vandaag niet werken.",["I'm not going out tonight.","I'm not going to work today."],["Não vou sair hoje à noite.","Hoje não vou trabalhar."]],
["fut","Tu prends le train.","Tu vas prendre le train.","Je neemt de trein.","Je gaat de trein nemen.","You're going to take the train.","Vais apanhar o comboio."],
["q","Vous allez payer par carte.","Vous allez payer par carte ?|Allez-vous payer par carte ?|Est-ce que vous allez payer par carte ?","Je gaat koken.","Ga je koken?|Ga jij koken?",["Are you going to pay by card?","Are you going to cook?"],["Vai pagar com cartão?","Vais cozinhar?"]],
["fut","Il fait beau demain.","Il va faire beau demain.",null,null,"The weather will be nice tomorrow.","Amanhã vai estar bom tempo."]]);

drill(['fr-hier','nl-gisteren'],[
["past","Je travaille.","J'ai travaillé.","Ik werk.","Ik heb gewerkt.","I worked.","Trabalhei."],
["past","Je mange une pomme.","J'ai mangé une pomme.","Ik eet een appel.","Ik heb een appel gegeten.","I ate an apple.","Comi uma maçã."],
["past","J'achète du pain.","J'ai acheté du pain.","Ik koop brood.","Ik heb brood gekocht.","I bought bread.","Comprei pão."],
["past","Je regarde un film.","J'ai regardé un film.","Ik kijk naar een film.","Ik heb naar een film gekeken.","I watched a film.","Vi um filme."],
["past","Je fais les courses.","J'ai fait les courses.","Ik doe de boodschappen.","Ik heb de boodschappen gedaan.","I did the shopping.","Fiz as compras."],
["gap","Hier, j'___ téléphoné à ma mère.","ai","Gisteren ___ ik mijn moeder gebeld.","heb","Yesterday I phoned my mother.","Ontem telefonei à minha mãe."],
["start:Hier","J'ai travaillé.","Hier, j'ai travaillé.",null,null,"Yesterday I worked.","Ontem trabalhei."],
["start:Gisteren",null,null,"Ik heb gewerkt.","Gisteren heb ik gewerkt.","Yesterday I worked.","Ontem trabalhei."]]);

drill(['fr-passe','nl-perfectum'],[
["past","Je prends le train.","J'ai pris le train.","Ik neem de trein.","Ik heb de trein genomen.","I took the train.","Apanhei o comboio."],
["past","Nous mangeons des frites.","Nous avons mangé des frites.","We eten frietjes.","We hebben frietjes gegeten.","We ate chips.","Comemos batatas fritas."],
["past","Elle va à la banque.","Elle est allée à la banque.","Ze gaat naar de bank.","Ze is naar de bank gegaan.","She went to the bank.","Ela foi ao banco."],
["neg","J'ai mangé.","Je n'ai pas mangé.","Ik heb gewerkt.","Ik heb niet gewerkt.",["I haven't eaten.","I didn't work."],["Não comi.","Não trabalhei."]],
["past","Il fait les courses.","Il a fait les courses.","Hij doet de boodschappen.","Hij heeft de boodschappen gedaan.","He did the shopping.","Ele fez as compras."],
["q","Tu as fini.","Tu as fini ?|As-tu fini ?|Est-ce que tu as fini ?","Je hebt gegeten.","Heb je gegeten?|Heb jij gegeten?",["Have you finished?","Have you eaten?"],["Já acabaste?","Já comeste?"]],
["past","Je suis malade.","J'ai été malade.|J'étais malade.","Ik ben ziek.","Ik ben ziek geweest.","I was ill.","Estive doente."],
["gap","Nous ___ rentrés tard.","sommes","We ___ naar Gent gegaan.","zijn",["We got home late.","We went to Ghent."],["Chegámos tarde a casa.","Fomos a Gante."]],
["start:Gisteren",null,null,"Ik ben naar Brugge gegaan.","Gisteren ben ik naar Brugge gegaan.","Yesterday I went to Bruges.","Ontem fui a Bruges."]]);

drill([null,'nl-scheidbaar'],[
["gap",null,null,"Ik ___ je vanavond op. (opbellen)","bel","I'll phone you tonight.","Telefono-te hoje à noite."],
["gap",null,null,"We nemen de paraplu ___. (meenemen)","mee","We're taking the umbrella.","Levamos o guarda-chuva."],
["gap",null,null,"Ik ___ om zeven uur op. (opstaan)","sta","I get up at seven.","Levanto-me às sete."],
["say",null,null,"ik / de laptop / meenemen","Ik neem de laptop mee.","I'm taking the laptop.","Levo o portátil."],
["say",null,null,"hij / vroeg / opstaan","Hij staat vroeg op.","He gets up early.","Ele levanta-se cedo."],
["start:Morgen",null,null,"Ik sta morgen laat op.","Morgen sta ik laat op.","Tomorrow I'm getting up late.","Amanhã levanto-me tarde."],
["gap",null,null,"Ik moet vroeg ___. (opstaan)","opstaan","I have to get up early.","Tenho de me levantar cedo."],
["q",null,null,"Je neemt de paraplu mee.","Neem je de paraplu mee?|Neem jij de paraplu mee?","Are you taking the umbrella?","Levas o guarda-chuva?"],
["q",null,null,"Je belt de klant op.","Bel je de klant op?|Bel jij de klant op?","Are you calling the client?","Ligas ao cliente?"],
["gap",null,null,"Wanneer komt de trein ___? (aankomen)","aan","When does the train arrive?","Quando chega o comboio?"]]);

/* ───── A2 ───── */
drill(['fr-comparaison','nl-vergelijken'],[
["cmp","le train / le bus / rapide (+)","Le train est plus rapide que le bus.","de trein / de bus / snel (+)","De trein is sneller dan de bus.","The train is faster than the bus.","O comboio é mais rápido do que o autocarro."],
["cmp","Paulo / Tom / grand (=)","Paulo est aussi grand que Tom.","Paulo / Tom / groot (=)","Paulo is even groot als Tom.|Paulo is net zo groot als Tom.|Paulo is zo groot als Tom.","Paulo is as tall as Tom.","O Paulo é tão alto como o Tom."],
["gap","Ce café est ___ (bon +) que le thé.","meilleur","Deze koffie is ___ (goed +) dan de thee.","beter","This coffee is better than the tea.","Este café é melhor do que o chá."],
["cmp","la bière / le vin / cher (−)","La bière est moins chère que le vin.",null,null,"Beer is less expensive than wine.","A cerveja é menos cara do que o vinho."],
["gap","C'est la ville ___ belle de Belgique.","la plus","Dat is de ___ (mooi ++) stad van België.","mooiste","It's the most beautiful city in Belgium.","É a cidade mais bonita da Bélgica."],
["cmp",null,null,"de auto / de fiets / duur (+)","De auto is duurder dan de fiets.","The car is more expensive than the bike.","O carro é mais caro do que a bicicleta."],
["gap","Elle parle ___ (bien +) que moi.","mieux","Ik drink ___ thee dan koffie. (graag +)","liever",["She speaks better than me.","I prefer tea to coffee."],["Ela fala melhor do que eu.","Prefiro chá a café."]]]);

drill(['fr-pronoms','nl-pronomen'],[
["pron","Je vois (le voisin).","Je le vois.","Ik zie (de buurman).","Ik zie hem.","I see him.","Vejo-o."],
["pron","Je connais (Marie).","Je la connais.","Ik ken (Marie).","Ik ken haar.","I know her.","Conheço-a."],
["pron","Nous achetons (les pommes).","Nous les achetons.","We kopen (de appels).","We kopen ze.","We're buying them.","Compramo-las."],
["pron","Je téléphone (à ma mère).","Je lui téléphone.","Ik bel (mijn moeder).","Ik bel haar.","I'm phoning her.","Telefono-lhe."],
["neg","Je le vois.","Je ne le vois pas.","Ik zie hem.","Ik zie hem niet.","I don't see him.","Não o vejo."],
["pron","Je donne le livre (aux enfants).","Je leur donne le livre.","Ik geef het boek (aan de kinderen).","Ik geef hun het boek.|Ik geef het boek aan hen.|Ik geef ze het boek.|Ik geef hen het boek.","I give them the book.","Dou-lhes o livro."],
["pron","Tu prends (le bus) ?","Tu le prends ?|Le prends-tu ?","Ik neem (de bus).","Ik neem hem.",["Are you taking it?","I'm taking it."],["Apanha-lo?","Apanho-o."]],
["pron","Je veux acheter (la robe).","Je veux l'acheter.","Ik wil (het boek) lezen.","Ik wil het lezen.",["I want to buy it.","I want to read it."],["Quero comprá-lo.","Quero lê-lo."]]]);

drill(['fr-y',null],[
["pron","Je vais (à la gare).","J'y vais.",null,null,"I'm going there.","Vou lá."],
["pron","Nous habitons (à Liège).","Nous y habitons.",null,null,"We live there.","Moramos lá."],
["pron","Elle travaille (au bureau).","Elle y travaille.",null,null,"She works there.","Ela trabalha lá."],
["neg","J'y vais demain.","Je n'y vais pas demain.",null,null,"I'm not going there tomorrow.","Não vou lá amanhã."],
["pron","Je veux aller (au cinéma).","Je veux y aller.",null,null,"I want to go there.","Quero ir lá."],
["pron","Ils restent (chez Ana).","Ils y restent.",null,null,"They're staying there.","Eles ficam lá."]]);

drill(['fr-en',null],[
["pron","Je mange (du pain).","J'en mange.",null,null,"I eat some.","Como (disso)."],
["pron","J'ai deux (enfants).","J'en ai deux.",null,null,"I have two.","Tenho dois."],
["pron","Nous avons besoin (de temps).","Nous en avons besoin.",null,null,"We need it.","Precisamos disso."],
["neg","J'en veux.","Je n'en veux pas.",null,null,"I don't want any.","Não quero (disso)."],
["pron","Il y a beaucoup (de gens).","Il y en a beaucoup.",null,null,"There are a lot.","Há muitas."],
["pron","Je voudrais un kilo (de pommes).","J'en voudrais un kilo.",null,null,"I'd like a kilo of them.","Queria um quilo."]]);

drill(['fr-imparfait','nl-imperfectum'],[
["past","Je suis fatigué.","J'étais fatigué.","Ik ben moe.","Ik was moe.","I was tired.","Estava cansado."],
["past","Nous habitons à Porto.","Nous habitions à Porto.","We wonen in Porto.","We woonden in Porto.","We lived in Porto.","Morávamos no Porto."],
["past","Il fait beau.","Il faisait beau.",null,null,"The weather was nice.","Estava bom tempo."],
["past","Elle a un chien.","Elle avait un chien.","Ze heeft een hond.","Ze had een hond.","She had a dog.","Ela tinha um cão."],
["past","Ils sont contents.","Ils étaient contents.","Ze zijn blij.","Ze waren blij.","They were happy.","Estavam contentes."],
["past","Il y a du soleil.","Il y avait du soleil.","Er is veel werk.","Er was veel werk.",["It was sunny.","There was a lot of work."],["Havia sol.","Havia muito trabalho."]],
["gap","Quand j'___ petit, je jouais au foot.","étais","Toen ik klein ___, speelde ik voetbal.","was","When I was little, I played football.","Quando era pequeno, jogava futebol."]]);

drill([null,'nl-bijzin'],[
["join:omdat",null,null,"Ik blijf thuis. Ik ben ziek.","Ik blijf thuis omdat ik ziek ben.","I'm staying at home because I'm ill.","Fico em casa porque estou doente."],
["join:omdat",null,null,"Ze is blij. Ze heeft een job.","Ze is blij omdat ze een job heeft.","She's happy because she has a job.","Ela está contente porque tem trabalho."],
["join:dat",null,null,"Ik denk. Hij komt morgen.","Ik denk dat hij morgen komt.","I think he's coming tomorrow.","Acho que ele vem amanhã."],
["join:omdat",null,null,"Ik neem de bus. Het regent.","Ik neem de bus omdat het regent.","I'm taking the bus because it's raining.","Apanho o autocarro porque está a chover."],
["join:dat",null,null,"Ik denk. Het is te duur.","Ik denk dat het te duur is.","I think it's too expensive.","Acho que é caro demais."],
["join:terwijl",null,null,"Ik kook. Jij werkt.","Ik kook terwijl jij werkt.|Ik kook terwijl je werkt.","I cook while you work.","Eu cozinho enquanto tu trabalhas."],
["join:omdat",null,null,"Hij is moe. Hij moet veel werken.","Hij is moe omdat hij veel moet werken.|Hij is moe omdat hij veel werken moet.","He's tired because he has to work a lot.","Está cansado porque tem de trabalhar muito."]]);

drill([null,'nl-diedat'],[
["gap",null,null,"de man ___ hier woont","die","the man who lives here","o homem que mora aqui"],
["gap",null,null,"het huis ___ te koop is","dat","the house that is for sale","a casa que está à venda"],
["gap",null,null,"de mensen ___ ik ken","die","the people I know","as pessoas que conheço"],
["gap",null,null,"het boek ___ ik lees","dat","the book I'm reading","o livro que estou a ler"],
["gap",null,null,"de brief ___ ik schrijf","die","the letter I'm writing","a carta que estou a escrever"],
["join:die",null,null,"Dat is de vrouw. Ze werkt in de bank.","Dat is de vrouw die in de bank werkt.","That's the woman who works at the bank.","É a mulher que trabalha no banco."],
["join:dat",null,null,"Dat is het kind. Het speelt in de tuin.","Dat is het kind dat in de tuin speelt.","That's the child who is playing in the garden.","É a criança que brinca no jardim."]]);

drill(['fr-si','nl-als'],[
[["join:si","join:als"],"Je reste à la maison. Il pleut.","Je reste à la maison s'il pleut.","Ik blijf thuis. Het regent.","Ik blijf thuis als het regent.","I'm staying at home if it rains.","Fico em casa se chover."],
["gap","___ tu as le temps, viens !","Si","___ je tijd hebt, kom dan!","Als","If you have time, come!","Se tiveres tempo, vem!"],
["gap","S'il fait beau, nous ___ au parc. (aller)","allons|irons","Als het mooi weer is, ___ we naar het park. (gaan)","gaan","If the weather is nice, we'll go to the park.","Se estiver bom tempo, vamos ao parque."],
["formal","Je veux voyager.","Je voudrais voyager.|J'aimerais voyager.","Ik wil reizen.","Ik zou graag reizen.|Ik zou willen reizen.|Ik wil graag reizen.","I'd like to travel.","Gostava de viajar."],
["gap","Si j'étais riche, j'___ une maison. (acheter)","achèterais","Als ik rijk was, ___ ik een huis kopen.","zou","If I were rich, I'd buy a house.","Se fosse rico, comprava uma casa."],
[["join:si","join:als"],"Tu peux venir. Tu veux.","Tu peux venir si tu veux.","Je mag komen. Je wilt.","Je mag komen als je wilt.|Je mag komen als je wil.","You can come if you want.","Podes vir se quiseres."]]);

/* ───── New grammar (content-grammar-a2.js) ───── */
drill(['fr-qui',null],[
["gap","C'est un ami ___ habite à Namur.","qui",null,null,"He's a friend who lives in Namur.","É um amigo que mora em Namur."],
["gap","Le film ___ je regarde est drôle.","que",null,null,"The film I'm watching is funny.","O filme que estou a ver é engraçado."],
["gap","La dame ___ travaille ici est gentille.","qui",null,null,"The lady who works here is kind.","A senhora que trabalha aqui é simpática."],
["gap","Voilà le document ___ vous cherchez.","que",null,null,"Here's the document you're looking for.","Aqui está o documento que procura."],
["join:qui","J'ai un voisin. Il a trois chiens.","J'ai un voisin qui a trois chiens.",null,null,"I have a neighbour who has three dogs.","Tenho um vizinho que tem três cães."],
["join:que","C'est un livre. Je lis ce livre.","C'est un livre que je lis.",null,null,"It's a book I'm reading.","É um livro que estou a ler."],
["gap","Le train ___ part à midi va à Gand.","qui",null,null,"The train that leaves at noon goes to Ghent.","O comboio que parte ao meio-dia vai para Gante."]]);

drill(['fr-depuis','nl-al'],[
["gap","J'habite ici ___ deux ans. (encore maintenant)","depuis","Ik woon hier ___ twee jaar. (nu nog)","al","I've lived here for two years.","Moro aqui há dois anos."],
["gap","Il est arrivé ___ trois jours. (c'est fini)","il y a","Hij is drie dagen ___ gekomen.","geleden","He arrived three days ago.","Ele chegou há três dias."],
["gap","J'ai attendu ___ une heure. (c'est fini)","pendant",null,null,"I waited for an hour.","Esperei uma hora."],
["gap",null,null,"Ik werk hier ___ maandag.","sinds","I've worked here since Monday.","Trabalho aqui desde segunda-feira."],
["gap","Je suis malade ___ lundi.","depuis",null,null,"I've been ill since Monday.","Estou doente desde segunda-feira."],
["ans","Vous habitez ici depuis combien de temps ? (un an)","J'habite ici depuis un an.|Depuis un an.|Nous habitons ici depuis un an.","Hoelang woont u hier al? (een jaar)","Ik woon hier al een jaar.|Al een jaar.|We wonen hier al een jaar.","I've lived here for a year.","Moro aqui há um ano."],
["ans","Tu as téléphoné quand ? (cinq minutes)","J'ai téléphoné il y a cinq minutes.|Il y a cinq minutes.","Wanneer heb je gebeld? (vijf minuten)","Ik heb vijf minuten geleden gebeld.|Vijf minuten geleden.","I phoned five minutes ago.","Telefonei há cinco minutos."]]);

drill(['fr-futur2','nl-zullen'],[
["gap","Je ___ demain. (travailler)","travaillerai","Ik ___ morgen bellen. (belofte)","zal",["I'll work tomorrow.","I'll phone tomorrow."],["Amanhã trabalharei.","Amanhã telefonarei."]],
["gap","Nous ___ à huit heures. (manger)","mangerons","___ we samen eten? (voorstel)","Zullen",["We'll eat at eight.","Shall we eat together?"],["Comeremos às oito.","Vamos comer juntos?"]],
["gap","Il ___ beau demain. (faire)","fera","Het ___ morgen regenen.","zal",["The weather will be nice tomorrow.","It will rain tomorrow."],["Amanhã estará bom tempo.","Amanhã vai chover."]],
["gap","Vous ___ votre carte lundi. (recevoir)","recevrez|aurez","U ___ uw kaart maandag krijgen.","zult|zal","You'll get your card on Monday.","Vai receber o cartão na segunda."],
["fut","Je téléphone demain.","Je téléphonerai demain.|Je vais téléphoner demain.","Ik bel morgen.","Ik zal morgen bellen.|Ik ga morgen bellen.","I'll phone tomorrow.","Telefono amanhã."],
["fut","Elle est là à midi.","Elle sera là à midi.|Elle va être là à midi.","Ze is er morgen.","Ze zal er morgen zijn.",["She'll be there at noon.","She'll be there tomorrow."],["Ela estará lá ao meio-dia.","Ela estará lá amanhã."]],
["q",null,null,"We zullen een taxi nemen.","Zullen we een taxi nemen?","Shall we take a taxi?","Vamos apanhar um táxi?"],
["neg","Je viendrai demain.","Je ne viendrai pas demain.|Je ne vais pas venir demain.","Ik zal het vergeten.","Ik zal het niet vergeten.",["I won't come tomorrow.","I won't forget it."],["Não virei amanhã.","Não me vou esquecer."]]]);

drill(['fr-adverbes','nl-omte'],[
["gap","Il parle ___. (lent)","lentement",null,null,"He speaks slowly.","Ele fala devagar."],
["gap","Elle parle ___ français. (bon)","bien",null,null,"She speaks French well.","Ela fala bem francês."],
["gap","Vous pouvez parler plus ___ ? (lent)","lentement",null,null,"Can you speak more slowly?","Pode falar mais devagar?"],
["gap","Nous mangeons ___ au restaurant. (rare)","rarement",null,null,"We rarely eat out.","Raramente comemos fora."],
["gap","C'est ___ important. (vrai)","vraiment",null,null,"It's really important.","É mesmo importante."],
["gap","Je cherche ___ un appartement. (actuel)","actuellement",null,null,"I'm looking for a flat at the moment.","Neste momento procuro apartamento."],
["join:om … te",null,null,"Ik ga naar de winkel. Ik koop brood.","Ik ga naar de winkel om brood te kopen.","I'm going to the shop to buy bread.","Vou à loja comprar pão."],
["join:om … te",null,null,"Ze belt. Ze maakt een afspraak.","Ze belt om een afspraak te maken.","She's phoning to make an appointment.","Ela telefona para marcar uma consulta."],
["join:om … te",null,null,"Ik spaar. Ik koop een auto.","Ik spaar om een auto te kopen.","I'm saving to buy a car.","Estou a poupar para comprar um carro."],
["gap",null,null,"Ik heb geen tijd om ___ koken.","te","I don't have time to cook.","Não tenho tempo para cozinhar."],
["gap",null,null,"Ik probeer Nederlands ___ spreken.","te","I'm trying to speak Dutch.","Estou a tentar falar holandês."],
["gap",null,null,"We gaan naar de zee ___ te zwemmen.","om","We're going to the sea to swim.","Vamos à praia para nadar."]]);

drill([null,'nl-verkleinwoorden'],[
["small",null,null,"het huis","het huisje|huisje","the little house","a casinha"],
["small",null,null,"de tafel","het tafeltje|tafeltje","the little table","a mesinha"],
["small",null,null,"de boom","het boompje|boompje","the little tree","a arvorezinha"],
["small",null,null,"de koffie","het koffietje|koffietje|een koffietje","a (nice) coffee","um cafezinho"],
["small",null,null,"de man","het mannetje|mannetje","the little man","o homenzinho"],
["small",null,null,"de kat","het katje|katje","the little cat","o gatinho"],
["gap",null,null,"___ kaartje kost tien euro.","Het","The ticket costs ten euros.","O bilhete custa dez euros."],
["small",null,null,"de vriend","het vriendje|vriendje","the little friend, the boyfriend","o amiguinho, o namorado"]]);

drill([null,'nl-er'],[
["gap",null,null,"Ben je in Gent? Ja, ik ben ___.","er","Are you in Ghent? Yes, I'm there.","Estás em Gante? Sim, estou cá."],
["gap",null,null,"Hoeveel kinderen hebt u? Ik heb ___ twee.","er","I have two.","Tenho dois."],
["gap",null,null,"___ staat een man aan de deur.","Er","There's a man at the door.","Está um homem à porta."],
["pron",null,null,"Ik woon (in Brugge).","Ik woon er.","I live there.","Moro lá."],
["pron",null,null,"Ze werkt (in de bank).","Ze werkt er.","She works there.","Ela trabalha lá."],
["pron",null,null,"Ik heb drie (kinderen).","Ik heb er drie.","I have three.","Tenho três."],
["pron",null,null,"Ik denk (aan mijn werk).","Ik denk eraan.|Ik denk er aan.","I'm thinking about it.","Penso nisso."]]);


/* ───── Extra grammar lessons (content-grammar-plus.js) ───── */
drill(['fr-cest', null],[
["gap","___ un bon médecin.","C'est",null,null,"He's a good doctor.","É um bom médico."],
["gap","Ma voisine ? ___ médecin.","Elle est",null,null,"My neighbour? She's a doctor.","A minha vizinha? É médica."],
["gap","___ mes collègues de Bruxelles.","Ce sont",null,null,"They're my colleagues from Brussels.","São os meus colegas de Bruxelas."],
["gap","Le français, ___ facile !","c'est",null,null,"French is easy!","O francês é fácil!"],
["gap","Mon frère ? ___ grand et gentil.","Il est",null,null,"My brother? He's tall and kind.","O meu irmão? É alto e simpático."],
["pl","C'est mon ami.","Ce sont mes amis.",null,null,"They're my friends.","São os meus amigos."],
["neg","C'est un petit magasin.","Ce n'est pas un petit magasin.",null,null,"It's not a small shop.","Não é uma loja pequena."]]);

drill(['fr-ilfaut', null],[
["gap","___ attendre dix minutes.","Il faut",null,null,"You have to wait ten minutes.","É preciso esperar dez minutos."],
["neg","Il faut fumer ici.","Il ne faut pas fumer ici.",null,null,"You mustn't smoke here.","Não se pode fumar aqui."],
["neg","Il faut un rendez-vous.","Il ne faut pas de rendez-vous.",null,null,"You don't need an appointment.","Não é preciso marcação."],
["gap","Pour la commune, il faut ___ carte d'identité.","une|votre|la",null,null,"For the town hall you need an ID card.","Para a câmara municipal é preciso um cartão de identidade."],
["start:Il faut","Je dois payer par carte.","Il faut payer par carte.",null,null,"You have to pay by card.","É preciso pagar com cartão."],
["start:Il faut","Nous devons partir tôt.","Il faut partir tôt.",null,null,"We have to leave early.","É preciso sair cedo."]]);

drill(['fr-toniques', null],[
["gap","Tu viens avec ___ ? (je)","moi",null,null,"Are you coming with me?","Vens comigo?"],
["gap","Ce café est pour ___. (tu)","toi",null,null,"This coffee is for you.","Este café é para ti."],
["gap","Nous mangeons chez ___. (ils)","eux",null,null,"We're eating at their place.","Comemos em casa deles."],
["gap","Je travaille avec ___. (il)","lui",null,null,"I work with him.","Trabalho com ele."],
["pron","Je vais au cinéma avec (mes amis).","Je vais au cinéma avec eux.",null,null,"I'm going to the cinema with them.","Vou ao cinema com eles."],
["pron","Ce document est pour (mon frère).","Ce document est pour lui.",null,null,"This document is for him.","Este documento é para ele."],
["start:Moi,","J'habite à Liège.","Moi, j'habite à Liège.",null,null,"Me, I live in Liège.","Eu moro em Liège."]]);

drill(['fr-passe-imp', null],[
["gap","Il ___ quand je suis sorti. (pleuvoir)","pleuvait",null,null,"It was raining when I went out.","Estava a chover quando saí."],
["gap","Je dormais quand le téléphone ___. (sonner)","a sonné",null,null,"I was sleeping when the phone rang.","Estava a dormir quando o telefone tocou."],
["gap","Hier, il ___ froid, alors j'ai pris le bus. (faire)","faisait",null,null,"Yesterday it was cold, so I took the bus.","Ontem estava frio, por isso apanhei o autocarro."],
["gap","Avant, j'___ à Porto. (habiter)","habitais",null,null,"Before, I lived in Porto.","Antes morava no Porto."],
["gap","J'attendais le bus quand j'___ Marc. (voir)","ai vu",null,null,"I was waiting for the bus when I saw Marc.","Estava à espera do autocarro quando vi o Marc."],
["join:quand","Je travaillais. Tu as téléphoné.","Je travaillais quand tu as téléphoné.",null,null,"I was working when you phoned.","Estava a trabalhar quando telefonaste."]]);

drill([null, 'nl-spelling'],[
["pl",null,null,"de straat","de straten|straten","the streets","as ruas"],
["pl",null,null,"de man","de mannen|mannen","the men","os homens"],
["pl",null,null,"de boom","de bomen|bomen","the trees","as árvores"],
["pl",null,null,"het huis","de huizen|huizen","the houses","as casas"],
["pl",null,null,"de brief","de brieven|brieven","the letters","as cartas"],
["gap",null,null,"Ik heb een ___ jas. (wit)","witte","I have a white coat.","Tenho um casaco branco."],
["gap",null,null,"We wonen in een ___ huis. (groot)","groot|grote","We live in a big house.","Moramos numa casa grande."],
["gap",null,null,"Ik ___ graag met de trein. (reizen)","reis","I like travelling by train.","Gosto de viajar de comboio."]]);

drill([null, 'nl-staan'],[
["gap",null,null,"De auto ___ voor het huis.","staat","The car is in front of the house.","O carro está em frente à casa."],
["gap",null,null,"Het boek ___ op de tafel.","ligt","The book is on the table.","O livro está em cima da mesa."],
["gap",null,null,"Mijn sleutels ___ in mijn tas.","zitten","My keys are in my bag.","As minhas chaves estão na mala."],
["gap",null,null,"Het adres ___ op de kaart.","staat","The address is on the card.","A morada está no cartão."],
["gap",null,null,"Mijn jas ___ in de kast.","hangt","My coat is hanging in the cupboard.","O meu casaco está pendurado no armário."],
["gap",null,null,"Gent ___ in België.","ligt","Ghent is in Belgium.","Gante fica na Bélgica."]]);

drill([null, 'nl-volgorde'],[
["neg",null,null,"Hij gaat vandaag naar het werk.","Hij gaat vandaag niet naar het werk.","He isn't going to work today.","Hoje ele não vai trabalhar."],
["neg",null,null,"Ik kan morgen komen.","Ik kan morgen niet komen.","I can't come tomorrow.","Amanhã não posso vir."],
["start:Morgen",null,null,"Ik ga met de trein naar Gent.","Morgen ga ik met de trein naar Gent.","Tomorrow I'm going to Ghent by train.","Amanhã vou de comboio para Gante."],
["join:omdat",null,null,"Ik blijf thuis. Ik moet werken.","Ik blijf thuis omdat ik moet werken.|Ik blijf thuis, omdat ik moet werken.","I'm staying home because I have to work.","Fico em casa porque tenho de trabalhar."],
["join:dat",null,null,"Ze zegt het. Ze kan morgen niet komen.","Ze zegt dat ze morgen niet kan komen.","She says she can't come tomorrow.","Ela diz que amanhã não pode vir."],
["gap",null,null,"Ik ga ___ naar Brussel. (morgen / met de bus)","morgen met de bus","I'm going to Brussels by bus tomorrow.","Amanhã vou de autocarro para Bruxelas."]]);

drill([null, 'nl-partikels'],[
["gap",null,null,"Kom ___ binnen!","maar","Come right in!","Entra à vontade!"],
["gap",null,null,"Kan ik u ___ iets vragen?","even","Can I quickly ask you something?","Posso perguntar-lhe só uma coisa?"],
["gap",null,null,"Kijk ___ naar deze foto!","eens","Have a look at this photo!","Olha lá para esta foto!"],
["gap",null,null,"Ik heb geen koffie, maar ik heb ___ thee.","wel","I don't have coffee, but I do have tea.","Não tenho café, mas tenho chá."],
["gap",null,null,"Je komt morgen ___?","toch","You're coming tomorrow, right?","Vens amanhã, não vens?"],
["say",null,null,"Ga zitten! (+ maar)","Ga maar zitten!|Ga maar zitten.","Please, have a seat!","Senta-te à vontade!"],
["say",null,null,"Wacht! (+ even)","Wacht even!|Wacht even.","Wait a moment!","Espera um instante!"]]);

drill([null, 'nl-voorzetsel-v'],[
["gap",null,null,"Ik wacht ___ de bus.","op","I'm waiting for the bus.","Estou à espera do autocarro."],
["gap",null,null,"Hij denkt vaak ___ zijn familie.","aan","He often thinks of his family.","Ele pensa muitas vezes na família."],
["gap",null,null,"We kijken ___ een film.","naar","We're watching a film.","Estamos a ver um filme."],
["gap",null,null,"Ze praten ___ hun nieuwe job.","over","They're talking about their new job.","Estão a falar do novo emprego."],
["gap",null,null,"Mijn dochter is bang ___ grote honden.","voor","My daughter is afraid of big dogs.","A minha filha tem medo de cães grandes."],
["pron",null,null,"Ik wacht (op de trein).","Ik wacht erop.|Ik wacht er op.","I'm waiting for it.","Estou à espera dele."],
["pron",null,null,"We praten (over het probleem).","We praten erover.|We praten er over.","We're talking about it.","Estamos a falar sobre isso."]]);

drill([null, 'nl-worden'],[
["gap",null,null,"Uw kaart ___ morgen opgestuurd.","wordt","Your card is being sent tomorrow.","O seu cartão é enviado amanhã."],
["gap",null,null,"De brieven ___ vandaag bezorgd.","worden","The letters are delivered today.","As cartas são entregues hoje."],
["gap",null,null,"Mijn fiets ___ gisteren gestolen.","is","My bike was stolen yesterday.","A minha bicicleta foi roubada ontem."],
["gap",null,null,"Het dossier ___ nu behandeld.","wordt","The file is being processed now.","O processo está a ser tratado agora."],
["neg",null,null,"De trein wordt afgeschaft.","De trein wordt niet afgeschaft.","The train is not cancelled.","O comboio não foi cancelado."],
["q",null,null,"De factuur wordt per mail gestuurd.","Wordt de factuur per mail gestuurd?","Is the bill sent by email?","A fatura é enviada por e-mail?"]]);


drill(['fr-pardon', 'nl-sorry'],[
["gap","___, madame !","Excusez-moi|Pardon","___, mevrouw!","Excuseer|Pardon|Sorry","Excuse me, madam!","Com licença, minha senhora!"],
["gap","Je suis ___, je suis en retard.","désolé|désolée","___, ik ben te laat.","Sorry|Excuseer","I'm sorry, I'm late.","Desculpe, estou atrasado."],
["gap","Ce n'est pas ___ !","grave","___ niet uit!","Maakt","It doesn't matter!","Não tem mal!"],
["gap","Pas de ___ !","problème","___ probleem!","Geen","No problem!","Sem problema!"],
["formal","Excuse-moi !","Excusez-moi !|Excusez-moi.","Sorry!","Excuseer!|Excuseer.|Het spijt me!|Het spijt me.",["Excuse me! (polite)","Excuse me! (polite)"],["Desculpe! (formal)","Com licença! (formal)"]],
["ans","Je suis désolé, je suis en retard.","Ce n'est pas grave !|Ce n'est pas grave.|Pas de problème !|Pas de problème.","Sorry, ik ben te laat.","Geen probleem!|Geen probleem.|Maakt niet uit!|Maakt niet uit.","No problem! / It doesn't matter!","Sem problema! / Não tem mal!"]]);
