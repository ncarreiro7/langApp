// Quick answers: questions people in Belgium really ask. The learner only hears them and answers at once.
// ask([stage fr, stage nl], rows): usable once the lessons of that stage are done. null: not for that language.
//   row: [question fr, question nl, en, pt,  model answer fr, model answer nl, en, pt,  needed fr, needed nl]
//   needed: as in the role-plays, "a b|c" = a and (b or c); "" = any answer (personal details can't be checked).
const QUESTIONS = {fr:[], nl:[]};
const ask = (st, rows) => ['fr','nl'].forEach((l, k) => { if(st[k] == null) return;
  rows.forEach(x => { if(x[k]) QUESTIONS[l].push({st:st[k], q:[x[k], each(x[2], k), each(x[3], k)], a:[x[4+k], each(x[6], k), each(x[7], k)], need:x[8+k] || ''}); }); });

ask([0,0],[
["Comment vous appelez-vous ?","Hoe heet u?","What's your name?","Como se chama?","Je m'appelle Ana.","Ik heet Ana.","My name is Ana.","Chamo-me Ana.","appelle|suis","heet|ben|naam"],
["Ça va ?","Hoe gaat het?","How are you?","Como está?","Bien, merci. Et vous ?","Goed, dank u. En u?","Fine, thanks. And you?","Bem, obrigado. E o senhor?","bien|va|merci","goed|dank|gaat"],
["Un café ?","Een koffie?","A coffee?","Um café?","Oui, s'il vous plaît.","Ja, alstublieft.","Yes, please.","Sim, por favor.","oui|non|merci|plait","ja|nee|graag|bedankt|alstublieft|dank"]]);

ask([1,1],[
["D'où venez-vous ?","Waar komt u vandaan?","Where are you from?","De onde é?","Je viens du Portugal.","Ik kom uit Portugal.","I'm from Portugal.","Sou de Portugal.","viens|suis","kom|ben|uit"],
["Vous habitez où ?","Waar woont u?","Where do you live?","Onde mora?","J'habite à Bruxelles.","Ik woon in Brussel.","I live in Brussels.","Moro em Bruxelas.","habite|a|en","woon|in"],
["Vous avez des enfants ?","Hebt u kinderen?","Do you have children?","Tem filhos?","Oui, j'ai une fille.","Ja, ik heb een dochter.","Yes, I have a daughter.","Sim, tenho uma filha.","oui|non|ai|pas","ja|nee|heb|geen"],
["Vous parlez anglais ?","Spreekt u Engels?","Do you speak English?","Fala inglês?","Oui, un peu.","Ja, een beetje.","Yes, a little.","Sim, um pouco.","oui|non|peu|parle","ja|nee|beetje|spreek"],
["Vous travaillez où ?","Waar werkt u?","Where do you work?","Onde trabalha?","Je travaille dans un magasin.","Ik werk in een winkel.","I work in a shop.","Trabalho numa loja.","travaille|dans|a|pas","werk|in|niet"],
["Vous avez faim ?","Hebt u honger?","Are you hungry?","Tem fome?","Oui, j'ai faim.","Ja, ik heb honger.","Yes, I'm hungry.","Sim, tenho fome.","oui|non|ai|peu","ja|nee|heb|beetje"],
["Avec du sucre ?","Met suiker?","With sugar?","Com açúcar?","Non, sans sucre.","Nee, zonder suiker.","No, without sugar.","Não, sem açúcar.","oui|non|sans|avec|merci","ja|nee|zonder|met|graag"],
["Vous avez quel âge ?","Hoe oud bent u?","How old are you?","Que idade tem?","J'ai trente-cinq ans.","Ik ben vijfendertig.","I'm thirty-five.","Tenho trinta e cinco anos.","ai|ans","ben|jaar"]]);

ask([2,2],[
["Vous comprenez ?","Begrijpt u het?","Do you understand?","Percebe?","Pas tout. Vous pouvez répéter ?","Niet alles. Kunt u dat herhalen?","Not everything. Can you repeat?","Nem tudo. Pode repetir?","oui|non|pas|repeter|comprends","ja|nee|niet|herhalen|begrijp"],
["Vous fumez ?","Rookt u?","Do you smoke?","Fuma?","Non, je ne fume pas.","Nee, ik rook niet.","No, I don't smoke.","Não, não fumo.","oui|non|fume|jamais","ja|nee|rook|nooit"],
["De l'eau plate ou pétillante ?","Plat of bruisend water?","Still or sparkling water?","Água sem gás ou com gás?","De l'eau plate, s'il vous plaît.","Plat water, alstublieft.","Still water, please.","Água sem gás, por favor.","plate|petillante","plat|bruisend"],
["Vous parlez français ?",null,"Do you speak French?","Fala francês?","Un peu. Parlez lentement, s'il vous plaît.",null,"A little. Speak slowly, please.","Um pouco. Fale devagar, por favor.","oui|non|peu|lentement|parle",""],
[null,"Spreekt u Nederlands?","Do you speak Dutch?","Fala neerlandês?",null,"Een beetje. Kunt u trager spreken?","A little. Can you speak more slowly?","Um pouco. Pode falar mais devagar?","","ja|nee|beetje|trager|spreek"]]);

ask([3,3],[
["Quel est votre numéro de GSM ?","Wat is uw gsm-nummer?","What's your mobile number?","Qual é o seu número de telemóvel?","C'est le 0470 12 34 56.","Het is 0470 12 34 56.","It's 0470 12 34 56.","É o 0470 12 34 56.","",""],
["Quelle taille ?","Welke maat?","What size?","Que tamanho?","Taille quarante, s'il vous plaît.","Maat veertig, alstublieft.","Size forty, please.","Tamanho quarenta, por favor.","",""],
["Vous avez un rendez-vous ?","Hebt u een afspraak?","Do you have an appointment?","Tem marcação?","Oui, à dix heures.","Ja, om tien uur.","Yes, at ten.","Sim, às dez.","oui|non|a|heure|heures|pas","ja|nee|om|uur|geen"],
["Vous désirez autre chose ?","Wenst u nog iets?","Anything else?","Deseja mais alguma coisa?","Non merci, c'est tout.","Nee, dank u, dat is alles.","No thanks, that's all.","Não, obrigado, é tudo.","oui|non|tout|merci","ja|nee|alles|graag"],
["Quels jours travaillez-vous ?","Welke dagen werkt u?","Which days do you work?","Em que dias trabalha?","Du lundi au vendredi.","Op maandag en dinsdag.",["From Monday to Friday.","On Monday and Tuesday."],["De segunda a sexta-feira.","À segunda e à terça-feira."],"lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|jours|pas","maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|elke|niet"],
["C'est votre sac ?","Is dat uw tas?","Is this your bag?","Esta mala é sua?","Oui, c'est mon sac.","Ja, dat is mijn tas.","Yes, it's my bag.","Sim, é a minha mala.","oui|non","ja|nee"]]);

ask([4,4],[
["Qu'est-ce que vous voulez boire ?","Wat wilt u drinken?","What would you like to drink?","O que quer beber?","Je voudrais une eau, s'il vous plaît.","Ik wil graag water, alstublieft.","I'd like some water, please.","Queria uma água, por favor.","voudrais|plait|eau|cafe|biere|the|vin","graag|water|koffie|thee|bier|wijn|alstublieft"],
["Vous payez comment ?","Hoe betaalt u?","How are you paying?","Como paga?","Par carte, s'il vous plaît.","Met de kaart, alstublieft.","By card, please.","Com cartão, por favor.","carte|argent|liquide","kaart|geld|cash"],
["Quand êtes-vous libre ?","Wanneer kunt u komen?",["When are you free?","When can you come?"],["Quando está livre?","Quando pode vir?"],"Demain matin.","Morgen om negen uur.",["Tomorrow morning.","Tomorrow at nine."],["Amanhã de manhã.","Amanhã às nove."],"",""],
["Vous avez votre carte d'identité ?","Hebt u uw identiteitskaart?","Do you have your identity card?","Tem o seu cartão de identidade?","Oui, voilà.","Ja, alstublieft.","Yes, here it is.","Sim, aqui está.","oui|non|voila","ja|nee|alstublieft|hier"],
["Vous avez mal où ?","Waar hebt u pijn?","Where does it hurt?","Onde lhe dói?","J'ai mal à la tête.","Ik heb hoofdpijn.","I have a headache.","Dói-me a cabeça.","mal|tete|ventre|dos|gorge|jambe|bras|pied|main|dent","pijn|hoofdpijn|keelpijn|rug|buik|hoofd|arm|been|voet|hand|tand"],
["À quelle heure commencez-vous ?","Hoe laat begint u?","What time do you start?","A que horas começa?","À huit heures.","Om acht uur.","At eight.","Às oito.","a|heure|heures|midi","om|uur"],
["Vous venez comment ?","Hoe komt u?","How do you get here?","Como vem?","Je viens en train.","Ik kom met de trein.","I come by train.","Venho de comboio.","train|bus|tram|velo|voiture|pied","trein|bus|tram|fiets|auto|voet"],
["Qu'est-ce que vous aimez faire le week-end ?","Wat doet u graag in het weekend?","What do you like doing at the weekend?","O que gosta de fazer ao fim de semana?","J'aime lire et marcher.","Ik wandel graag.",["I like reading and walking.","I like walking."],["Gosto de ler e de caminhar.","Gosto de passear."],"",""],
["Vous avez besoin d'un sac ?","Hebt u een zakje nodig?","Do you need a bag?","Precisa de um saco?","Non merci, j'ai un sac.","Nee, dank u.",["No thanks, I have a bag.","No, thank you."],["Não, obrigado, tenho um saco.","Não, obrigado."],"oui|non|merci","ja|nee|graag|dank"]]);

ask([5,5],[
["Vous habitez dans une maison ou un appartement ?","Woont u in een huis of een appartement?","Do you live in a house or a flat?","Mora numa casa ou num apartamento?","Dans un appartement, au deuxième étage.","In een appartement.",["In a flat, on the second floor.","In a flat."],["Num apartamento, no segundo andar.","Num apartamento."],"maison|appartement|kot|chambre","huis|appartement|kot|kamer"],
["Il y a combien de chambres ?","Hoeveel slaapkamers zijn er?","How many bedrooms are there?","Quantos quartos há?","Il y a deux chambres.","Er zijn twee slaapkamers.","There are two bedrooms.","Há dois quartos.","",""],
["La gare, c'est où, s'il vous plaît ?","Waar is het station, alstublieft?","Where is the station, please?","Onde é a estação, por favor?","Allez tout droit, ensuite à gauche.","Rechtdoor en dan links.","Straight on, then left.","Em frente, depois à esquerda.","droit|gauche|droite|sais|cote|loin|pres|face|la","rechtdoor|links|rechts|weet|linksaf|rechtsaf|naast|daar|ver"],
["Il fait quel temps aujourd'hui ?","Wat voor weer is het vandaag?","What's the weather like today?","Como está o tempo hoje?","Il pleut et il fait froid.","Het regent en het is koud.","It's raining and it's cold.","Está a chover e está frio.","fait|pleut|soleil|neige|vent|nuage","is|regent|zon|sneeuwt|waait|mooi|slecht|koud|warm"],
["Qu'est-ce que vous avez fait hier ?","Wat hebt u gisteren gedaan?","What did you do yesterday?","O que fez ontem?","Hier, j'ai travaillé.","Gisteren heb ik gewerkt.","Yesterday I worked.","Ontem trabalhei.","ai|suis|rien","heb|ben|niets"],
["Qu'est-ce que vous allez faire demain ?","Wat gaat u morgen doen?","What are you going to do tomorrow?","O que vai fazer amanhã?","Demain, je vais travailler.","Morgen ga ik werken.","Tomorrow I'm going to work.","Amanhã vou trabalhar.","vais|rien|allons","ga|niets|gaan|werk"]]);

ask([7,6],[
["Pourquoi apprenez-vous le français ?","Waarom leert u Nederlands?",["Why are you learning French?","Why are you learning Dutch?"],["Porque está a aprender francês?","Porque está a aprender neerlandês?"],"Je veux travailler ici.","Ik wil hier werken.","I want to work here.","Quero trabalhar aqui.","",""],
["Vous avez passé un bon week-end ?","Hebt u een goed weekend gehad?","Did you have a good weekend?","Teve um bom fim de semana?","Oui, je suis allé à Gand.","Ja, ik ben naar Gent gegaan.","Yes, I went to Ghent.","Sim, fui a Gante.","oui|non|ai|suis","ja|nee|heb|ben"],
["Vous savez conduire ?","Kunt u autorijden?","Can you drive?","Sabe conduzir?","Oui, mais je n'ai pas de voiture.","Ja, maar ik heb geen auto.","Yes, but I don't have a car.","Sim, mas não tenho carro.","oui|non|sais","ja|nee|kan"],
["Quelle est votre adresse, s'il vous plaît ?","Wat is uw adres, alstublieft?","What's your address, please?","Qual é a sua morada, por favor?","J'habite rue de la Gare, numéro douze.","Ik woon in de Kerkstraat, nummer twaalf.",["I live at number twelve, rue de la Gare.","I live at number twelve, Kerkstraat."],["Moro na rue de la Gare, número doze.","Moro na Kerkstraat, número doze."],"",""]]);

ask([9,7],[
["Vous êtes d'accord ?","Wat denkt u?",["Do you agree?","What do you think?"],["Está de acordo?","O que acha?"],"Oui, c'est une bonne idée.","Ik denk dat het goed is.",["Yes, it's a good idea.","I think it's good."],["Sim, é uma boa ideia.","Acho que está bem."],"",""]]);

ask([8,7],[
["Qu'est-ce que vous préférez, la ville ou la campagne ?","Wat vindt u leuker, de stad of de zee?",["Which do you prefer, the city or the countryside?","Which do you like better, the city or the sea?"],["O que prefere, a cidade ou o campo?","De que gosta mais, da cidade ou do mar?"],"Je préfère la ville : c'est plus intéressant.","De stad: dat is interessanter.",["I prefer the city: it's more interesting.","The city: it's more interesting."],["Prefiro a cidade: é mais interessante.","A cidade: é mais interessante."],"ville|campagne","stad|zee"],
["Avant, vous habitiez où ?","Waar woonde u vroeger?","Where did you live before?","Onde morava antes?","Avant, j'habitais à Porto.","Vroeger woonde ik in Porto.","I used to live in Porto.","Antes morava no Porto.","habitais|a|en","woonde|in"]]);

ask([9,8],[
["C'est pour quoi ?","Waarvoor komt u?","What have you come for?","O que deseja tratar?","Je voudrais m'inscrire à la commune.","Ik wil me inschrijven in de gemeente.","I'd like to register with the town hall.","Queria inscrever-me na câmara municipal.","inscrire|carte|document|rendez|attestation|adresse|papier|changer|demander","inschrijven|kaart|document|afspraak|attest|adres|veranderen|vragen"],
["Quelle est votre date de naissance ?","Wat is uw geboortedatum?","What's your date of birth?","Qual é a sua data de nascimento?","Le 12 mai 1990.","12 mei 1990.","12 May 1990.","12 de maio de 1990.","",""],
["Vous êtes marié ou célibataire ?","Bent u getrouwd of ongehuwd?","Are you married or single?","É casado ou solteiro?","Je suis marié.","Ik ben getrouwd.","I'm married.","Sou casado.","marie|mariee|celibataire","getrouwd|ongehuwd"],
["Quelle est votre nationalité ?","Wat is uw nationaliteit?","What's your nationality?","Qual é a sua nacionalidade?","Je suis portugais.","Ik ben Portugees.","I'm Portuguese.","Sou português.","",""],
["Vous avez une copie de votre contrat ?","Hebt u een kopie van uw contract?","Do you have a copy of your contract?","Tem uma cópia do seu contrato?","Oui, voilà la copie.","Ja, dit is de kopie.","Yes, here's the copy.","Sim, aqui está a cópia.","oui|non|voila","ja|nee|hier|dit"],
["Je peux prendre un message ?","Wilt u een bericht achterlaten?",["Can I take a message?","Would you like to leave a message?"],["Posso anotar uma mensagem?","Quer deixar uma mensagem?"],"Oui, je vais rappeler demain.","Ja, ik bel morgen terug.","Yes, I'll call back tomorrow.","Sim, volto a ligar amanhã.","oui|non|rappelle|rappeler","ja|nee|terug|terugbellen|bel"],
["Vous n'avez pas reçu le code ?","Hebt u de code niet gekregen?","Didn't you get the code?","Não recebeu o código?","Non, je n'ai rien reçu.","Nee, ik heb niets gekregen.","No, I didn't get anything.","Não, não recebi nada.","oui|non|si|recu","ja|nee|gekregen|niets"],
["Qu'est-ce qu'on a volé ?","Wat is er gestolen?","What was stolen?","O que foi roubado?","Mon sac et mon portefeuille.","Mijn tas en mijn portefeuille.","My bag and my wallet.","A minha mala e a minha carteira.","",""]]);

ask([10,9],[
["Quel est le problème, monsieur ?","Wat is het probleem, meneer?","What's the problem, sir?","Qual é o problema?","Il y a une fuite dans la salle de bain.","Er is een lek in de badkamer.","There's a leak in the bathroom.","Há uma fuga na casa de banho.","",""],
["Depuis quand êtes-vous malade ?","Sinds wanneer bent u ziek?","Since when have you been ill?","Desde quando está doente?","Depuis lundi.","Sinds maandag.","Since Monday.","Desde segunda-feira.","",""],
["Vous êtes allergique à quelque chose ?","Bent u ergens allergisch voor?","Are you allergic to anything?","É alérgico a alguma coisa?","Non, à rien.","Nee, nergens.","No, nothing.","Não, a nada.","oui|non|allergique|rien","ja|nee|allergisch|nergens"],
["Vous avez de l'expérience ?","Hebt u ervaring?","Do you have experience?","Tem experiência?","Oui, j'ai travaillé trois ans dans un magasin.","Ja, ik heb drie jaar in een winkel gewerkt.","Yes, I worked in a shop for three years.","Sim, trabalhei três anos numa loja.","oui|non|ai|travaille|ans","ja|nee|heb|gewerkt|jaar"],
["Quand pouvez-vous commencer ?","Wanneer kunt u beginnen?","When can you start?","Quando pode começar?","Je peux commencer lundi.","Ik kan maandag beginnen.","I can start on Monday.","Posso começar na segunda-feira.","",""],
["Pourquoi votre fils est-il absent ?","Waarom is uw zoon afwezig?","Why is your son absent?","Porque está ausente o seu filho?","Il est malade, il a de la fièvre.","Hij is ziek, hij heeft koorts.","He's ill, he has a fever.","Está doente, tem febre.","",""],
["Depuis combien de temps habitez-vous en Belgique ?","Hoelang woont u al in België?","How long have you lived in Belgium?","Há quanto tempo mora na Bélgica?","Depuis deux ans.","Al twee jaar.","For two years.","Há dois anos.","",""]]);

ask([11,10],[
["Un aller simple ou un aller-retour ?","Enkel of heen en terug?","One-way or return?","Só ida ou ida e volta?","Un aller-retour, s'il vous plaît.","Heen en terug, alstublieft.","A return, please.","Ida e volta, por favor.","simple|retour|aller","enkel|heen|terug"],
["Vous avez encore le ticket ?","Hebt u het ticket nog?","Do you still have the receipt?","Ainda tem o talão?","Oui, voilà.","Ja, dit is het ticket.","Yes, here it is.","Sim, aqui está.","oui|non|voila|perdu","ja|nee|hier|dit|kwijt"],
["Vous voulez échanger ou être remboursé ?","Wilt u ruilen of uw geld terug?","Would you like to exchange it or get your money back?","Quer trocar ou ser reembolsado?","Je voudrais être remboursé.","Ik wil graag mijn geld terug.","I'd like my money back.","Queria ser reembolsado.","echanger|rembourser|rembourse","ruilen|geld|terug"],
["Vous avez une réservation ?","Hebt u een reservatie?","Do you have a booking?","Tem reserva?","Oui, au nom de Silva.","Ja, voor twee personen.",["Yes, in the name of Silva.","Yes, for two people."],["Sim, em nome de Silva.","Sim, para duas pessoas."],"oui|non|nom|reservation","ja|nee|naam|reservatie|voor"],
["Vous mangez de tout ?","Eet u alles?","Do you eat everything?","Come de tudo?","Non, je suis végétarien.","Nee, ik eet vegetarisch.","No, I'm vegetarian.","Não, sou vegetariano.","oui|non","ja|nee"],
["Vous êtes déjà allé à Bruges ?","Bent u al eens in Brugge geweest?","Have you ever been to Bruges?","Já foi a Bruges?","Oui, une fois, l'été passé.","Ja, één keer.",["Yes, once, last summer.","Yes, once."],["Sim, uma vez, no verão passado.","Sim, uma vez."],"oui|non|jamais","ja|nee|nooit"]]);
