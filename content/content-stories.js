// Stories: short texts to listen to first and read afterwards. They use only words taught up to the end of their stage
// (tools/vocab.mjs checks this). The French and the Dutch version tell the same story, so they share the translations.
// story(id, {fr: stage, nl: stage}, [title fr, title nl, en, pt], rows, questions, words)
//   stage: position of the stage in PATH (0 = first). Leave a language out and write null for its texts.
//   row: [speaker or '', fr, nl, en, pt]
//   question: [fr, nl, en, pt, [[right fr, right nl], [wrong, wrong], [wrong, wrong]], row number of the answer (0 = first)]
//   words (optional, last): [fr, nl, en, pt] at most 5 new words per language, shown before listening. null where not needed.
//   The first three questions are asked after listening, the others after reading.
//   speaker: a name, or a French role ("Le serveur"); the Dutch story shows WHO_NL instead. speech.js gives each a voice.
const STORIES = {fr:[], nl:[]};
const WHO_NL = {"Le serveur":"De ober", "Le père":"De vader", "La mère":"De moeder", "La dame":"De mevrouw", "L'homme":"De man", "La femme":"De vrouw",
  "Mme Peeters":"Mevrouw Peeters", "Mme Leroy":"Mevrouw Leroy", "Tous":"Iedereen", "Le médecin":"De dokter", "La lettre":"De brief", "Le mail":"De mail",
  "Le chef":"De baas", "L'employé":"De bediende", "L'employée":"De bediende", "Le policier":"De politieagent", "Le contrôleur":"De treinbegeleider"};
const story = (id, at, t, rows, qs, w = []) => ['fr','nl'].forEach((l, k) => { if(at[l] == null) return;
  STORIES[l].push({id: l+'-s-'+id, st: at[l], t: t[k], m: [t[2], t[3]], w: w.filter(x => x[k]).map(x => [x[k], x[2], x[3]]),
    rows: rows.map(r => ({who: k && WHO_NL[r[0]] || r[0], sp: r[0], t: [r[1+k], each(r[3], k), each(r[4], k)]})),
    q: qs.map(q => ({q: [q[k], each(q[2], k), each(q[3], k)], o: q[4].map(o => Array.isArray(o) ? o[k] : o), at: q[5]}))}); });

/* ───── Stage 1 · First words ───── */
story('cafe',{fr:1,nl:1},["Un café, s'il vous plaît","Een koffie, alstublieft","A coffee, please","Um café, por favor"],[
["Ana","Bonjour, monsieur ! Un café, s'il vous plaît.","Goeiedag, meneer! Een koffie, alstublieft.","Hello, sir! A coffee, please.","Bom dia, senhor! Um café, por favor."],
["Marc","Voilà, madame. Ça fait trois euros.","Alstublieft, mevrouw. Dat is drie euro.","Here you are, madam. That's three euros.","Aqui está, minha senhora. São três euros."],
["Ana","Trois euros, voilà. Merci beaucoup.","Drie euro, alstublieft. Dank u wel.","Three euros, here you are. Thank you very much.","Três euros, aqui tem. Muito obrigada."],
["Marc","De rien ! Je m'appelle Marc. Et vous ?","Graag gedaan! Ik heet Marc. En u?","You're welcome! My name is Marc. And you?","De nada! Chamo-me Marc. E a senhora?"],
["Ana","Moi, je m'appelle Ana. Enchantée !","Ik heet Ana. Aangenaam!","My name is Ana. Nice to meet you!","Eu chamo-me Ana. Muito prazer!"],
["Marc","Enchanté, Ana. Au revoir, à demain !","Aangenaam, Ana. Tot ziens, tot morgen!","Nice to meet you, Ana. Goodbye, see you tomorrow!","Muito prazer, Ana. Adeus, até amanhã!"]],[
["Qu'est-ce qu'Ana demande ?","Wat vraagt Ana?","What does Ana ask for?","O que pede a Ana?",[["un café","een koffie"],["un thé","een thee"],["deux cafés","twee koffies"]],0],
["Combien ça fait ?","Hoeveel kost het?","How much is it?","Quanto é?",[["trois euros","drie euro"],["deux euros","twee euro"],["dix euros","tien euro"]],1],
["Comment s'appelle le monsieur ?","Hoe heet de meneer?","What is the man's name?","Como se chama o senhor?",["Marc","Paulo","Tom"],3],
["Combien de cafés ?","Hoeveel koffies?","How many coffees?","Quantos cafés?",[["un","een"],["deux","twee"],["trois","drie"]],0]]);

story('dou',{fr:1,nl:1},["Je viens du Portugal","Ik kom uit Portugal","I'm from Portugal","Sou de Portugal"],[
["Julie","Bonsoir ! Je m'appelle Julie. Et toi ?","Goeieavond! Ik heet Julie. En jij?","Good evening! My name is Julie. And you?","Boa noite! Chamo-me Julie. E tu?"],
["Paulo","Moi, je m'appelle Paulo. Enchanté.","Ik heet Paulo. Aangenaam.","My name is Paulo. Nice to meet you.","Eu chamo-me Paulo. Muito prazer."],
["Julie","Enchantée, Paulo. Je suis belge. Et toi ?","Aangenaam, Paulo. Ik ben Belg. En jij?","Nice to meet you, Paulo. I'm Belgian. And you?","Muito prazer, Paulo. Eu sou belga. E tu?"],
["Paulo","Moi, je suis portugais. Je viens de Porto.","Ik ben Portugees. Ik kom uit Porto.","I'm Portuguese. I'm from Porto.","Eu sou português. Sou do Porto."],
["Julie","J'habite ici, à Bruxelles. Et toi ?","Ik woon hier, in Brussel. En jij?","I live here, in Brussels. And you?","Eu moro aqui, em Bruxelas. E tu?"],
["Paulo","J'habite à Gand. Un thé, Julie ?","Ik woon in Gent. Een thee, Julie?","I live in Ghent. A tea, Julie?","Moro em Gante. Um chá, Julie?"],
["Julie","Avec plaisir. Merci, Paulo !","Graag, dank je wel, Paulo!","With pleasure. Thank you, Paulo!","Com muito gosto. Obrigada, Paulo!"]],[
["D'où vient Paulo ?","Waar komt Paulo vandaan?","Where is Paulo from?","De onde é o Paulo?",["Porto","Lisboa",["Bruxelles","Brussel"]],3],
["Où habite Julie ?","Waar woont Julie?","Where does Julie live?","Onde mora a Julie?",[["à Bruxelles","in Brussel"],["à Gand","in Gent"],["à Porto","in Porto"]],4],
["Qu'est-ce que Paulo propose ?","Wat stelt Paulo voor?","What does Paulo offer?","O que oferece o Paulo?",[["un thé","een thee"],["un café","een koffie"],["deux cafés","twee koffies"]],5],
["Où habite Paulo ?","Waar woont Paulo?","Where does Paulo live?","Onde mora o Paulo?",[["à Gand","in Gent"],["à Porto","in Porto"],["à Bruxelles","in Brussel"]],5]]);

story('nom',{fr:1,nl:1},["Comment ?","Hoe?","Pardon?","Como?"],[
["Rita","Bonjour, madame.","Goeiemorgen, mevrouw.","Good morning, madam.","Bom dia, minha senhora."],
["Sofie","Bonjour ! Le nom, s'il vous plaît ?","Goeiemorgen! De achternaam, alstublieft?","Good morning! Your surname, please?","Bom dia! O apelido, por favor?"],
["Rita","Je m'appelle Rita Costa.","Ik heet Rita Costa.","My name is Rita Costa.","Chamo-me Rita Costa."],
["Sofie","Pardon, comment ? Épeler, s'il vous plaît.","Pardon, hoe? Spellen, alstublieft.","Sorry, what? Spell it, please.","Desculpe, como? Soletre, por favor."],
["Rita","C, O, S, T, A.","C, O, S, T, A.","C, O, S, T, A.","C, O, S, T, A."],
["Sofie","Merci. Vous habitez où ?","Dank u wel. Waar woont u?","Thank you. Where do you live?","Obrigada. Onde mora?"],
["Rita","J'habite à Bruxelles, numéro vingt.","Ik woon in Brussel, nummer twintig.","I live in Brussels, number twenty.","Moro em Bruxelas, número vinte."],
["Sofie","Voilà. Merci, madame, et bonne journée !","Alstublieft. Dank u wel, mevrouw, en fijne dag!","Here you are. Thank you, madam, and have a nice day!","Aqui tem. Obrigada, minha senhora, e um bom dia!"]],[
["Quel est le nom de Rita ?","Wat is de achternaam van Rita?","What is Rita's surname?","Qual é o apelido da Rita?",["Costa","Silva","Sofie"],2],
["Où habite Rita ?","Waar woont Rita?","Where does Rita live?","Onde mora a Rita?",[["à Bruxelles","in Brussel"],["à Gand","in Gent"],["au Portugal","in Portugal"]],6],
["Quel est le numéro ?","Wat is het nummer?","What is the number?","Qual é o número?",[["vingt","twintig"],["deux","twee"],["douze","twaalf"]],6],
["Est-ce le matin ou le soir ?","Is het ochtend of avond?","Is it day or evening?","É de dia ou de noite?",[["la journée","overdag"],["le soir","'s avonds"],["la nuit","'s nachts"]],7]]);

/* ───── Stage 2 · Simple sentences ───── */
story('chien',{fr:1,nl:1},["Le chien du voisin","De hond van de buurman","The neighbour's dog","O cão do vizinho"],[
["","Ana habite dans un appartement à Bruxelles.","Ana woont in een appartement in Brussel.","Ana lives in a flat in Brussels.","A Ana mora num apartamento em Bruxelas."],
["","Le voisin s'appelle Marc. Il a un chien.","De buurman heet Marc. Hij heeft een hond.","The neighbour is called Marc. He has a dog.","O vizinho chama-se Marc. Tem um cão."],
["","Aujourd'hui, Ana est dans le parc. Elle mange du pain avec du fromage.","Vandaag is Ana in het park. Zij eet brood met kaas.","Today Ana is in the park. She's eating bread with cheese.","Hoje a Ana está no parque. Come pão com queijo."],
["","Le chien de Marc est aussi dans le parc, et il a faim.","De hond van Marc is ook in het park, en hij heeft honger.","Marc's dog is in the park too, and he's hungry.","O cão do Marc também está no parque, e tem fome."],
["","Le chien regarde Ana. Il regarde le fromage.","De hond kijkt naar Ana. Hij kijkt naar de kaas.","The dog looks at Ana. He looks at the cheese.","O cão olha para a Ana. Olha para o queijo."],
["Marc","Pardon, madame ! Où est le chien ?","Pardon, mevrouw! Waar is de hond?","Excuse me, madam! Where is the dog?","Desculpe, minha senhora! Onde está o cão?"],
["Ana","Il est ici, avec moi.","Hij is hier, bij mij.","He's here, with me.","Está aqui, comigo."],
["","Maintenant, Ana cherche le fromage.","Nu zoekt Ana de kaas.","Now Ana is looking for the cheese.","Agora a Ana procura o queijo."],
["Ana","Monsieur ! Le fromage est dans le chien !","Meneer! De kaas zit in de hond!","Sir! The cheese is inside the dog!","Senhor! O queijo está dentro do cão!"],
["Marc","Pardon ! Je voudrais payer un café pour vous.","Pardon! Ik wil graag een koffie voor u betalen.","I'm sorry! I'd like to buy you a coffee.","Desculpe! Queria pagar-lhe um café."],
["Ana","Avec plaisir. Et un peu de fromage, s'il vous plaît !","Graag. En een beetje kaas, alstublieft!","With pleasure. And a little cheese, please!","Com muito gosto. E um pouco de queijo, por favor!"]],[
["Où est Ana aujourd'hui ?","Waar is Ana vandaag?","Where is Ana today?","Onde está a Ana hoje?",[["dans le parc","in het park"],["à l'école","op school"],["à la gare","in het station"]],2],
["Qu'est-ce qu'Ana mange ?","Wat eet Ana?","What is Ana eating?","O que come a Ana?",[["du pain avec du fromage","brood met kaas"],["de la soupe","soep"],["du poulet","kip"]],2],
["Où est le fromage à la fin ?","Waar is de kaas op het einde?","Where is the cheese in the end?","Onde está o queijo no fim?",[["dans le chien","in de hond"],["chez Marc","bij Marc"],["sur la table","op de tafel"]],8],
["Qui est Marc ?","Wie is Marc?","Who is Marc?","Quem é o Marc?",[["le voisin","de buurman"],["le serveur","de ober"],["le professeur","de leraar"]],1],
["Qu'est-ce que Marc paie ?","Wat betaalt Marc?","What does Marc pay for?","O que paga o Marc?",[["un café","een koffie"],["une bière","een bier"],["un thé","een thee"]],9]]);

story('famille',{fr:1,nl:1},["La famille a faim","De familie heeft honger","The family is hungry","A família tem fome"],[
["","La famille de Rita est au restaurant.","De familie van Rita is in een restaurant.","Rita's family is at a restaurant.","A família da Rita está num restaurante."],
["Le serveur","Bonsoir ! Voilà la carte.","Goeieavond! De kaart, alstublieft.","Good evening! Here's the menu.","Boa noite! Aqui está a ementa."],
["Le père","Merci. Je voudrais du poulet avec des frites.","Dank u wel. Ik wil graag kip met frietjes.","Thank you. I'd like chicken with fries.","Obrigado. Queria frango com batatas fritas."],
["La mère","Moi, je voudrais une salade et de l'eau.","Ik wil graag een salade en water.","I'd like a salad and water.","Eu queria uma salada e água."],
["Rita","Et pour moi, de la soupe et du pain, s'il vous plaît.","En voor mij soep en brood, alstublieft.","And for me, soup and bread, please.","E para mim, sopa e pão, por favor."],
["","La famille mange. C'est très bon.","De familie eet. Het is heel lekker.","The family eats. It's very good.","A família come. É muito bom."],
["Rita","J'ai encore faim. Une gaufre au chocolat, s'il vous plaît !","Ik heb nog honger. Een wafel met chocolade, alstublieft!","I'm still hungry. A chocolate waffle, please!","Ainda tenho fome. Um waffle de chocolate, por favor!"],
["La mère","Encore une gaufre ? Aujourd'hui, ça fait deux !","Nog een wafel? Vandaag al twee!","Another waffle? That's two today!","Mais um waffle? Hoje já são dois!"],
["Le père","Alors, quatre gaufres, s'il vous plaît. Une pour Rita et trois pour moi.","Dus vier wafels, alstublieft. Een voor Rita en drie voor mij.","So, four waffles, please. One for Rita and three for me.","Então, quatro waffles, por favor. Um para a Rita e três para mim."],
["Le père","L'addition, s'il vous plaît !","De rekening, alstublieft!","The bill, please!","A conta, por favor!"],
["Le serveur","Voilà, monsieur. Ça fait septante-deux euros.","Alstublieft, meneer. Dat is tweeënzeventig euro.","Here you are, sir. That's seventy-two euros.","Aqui está, senhor. São setenta e dois euros."]],[
["Où est la famille ?","Waar is de familie?","Where is the family?","Onde está a família?",[["au restaurant","in een restaurant"],["à la maison","thuis"],["au supermarché","in de supermarkt"]],0],
["Qu'est-ce que le père mange ?","Wat eet de vader?","What does the father eat?","O que come o pai?",[["du poulet avec des frites","kip met frietjes"],["une salade","een salade"],["de la soupe","soep"]],2],
["Combien de gaufres est-ce que le père demande ?","Hoeveel wafels vraagt de vader?","How many waffles does the father ask for?","Quantos waffles pede o pai?",[["quatre","vier"],["deux","twee"],["trois","drie"]],8],
["Pour qui sont trois gaufres ?","Voor wie zijn drie wafels?","Who are three waffles for?","Para quem são três waffles?",[["pour le père","voor de vader"],["pour Rita","voor Rita"],["pour la mère","voor de moeder"]],8],
["Combien ça fait ?","Hoeveel kost het?","How much is it?","Quanto é?",[["72 euros","72 euro"],["62 euros","62 euro"],["27 euros","27 euro"]],10]]);

story('train',{fr:1,nl:1},["Le train pour Bruges","De trein naar Brugge","The train to Bruges","O comboio para Bruges"],[
["","Paulo et Ana sont à la gare de Bruxelles.","Paulo en Ana zijn in het station van Brussel.","Paulo and Ana are at the station in Brussels.","O Paulo e a Ana estão na estação de Bruxelas."],
["","Ils cherchent le train pour Bruges.","Ze zoeken de trein naar Brugge.","They're looking for the train to Bruges.","Procuram o comboio para Bruges."],
["Ana","Le train est ici !","De trein is hier!","The train is here!","O comboio está aqui!"],
["","Dans le train, Paulo boit un café et Ana regarde un bébé.","In de trein drinkt Paulo koffie en kijkt Ana naar een baby.","On the train Paulo drinks a coffee and Ana watches a baby.","No comboio o Paulo bebe um café e a Ana observa um bebé."],
["Paulo","Pardon, madame. Vous allez aussi à Bruges ?","Pardon, mevrouw. Gaat u ook naar Brugge?","Excuse me, madam. Are you going to Bruges too?","Desculpe, minha senhora. Também vai para Bruges?"],
["La dame","À Bruges ? Non, monsieur. Je vais à Liège.","Naar Brugge? Nee, meneer. Ik ga naar Luik.","To Bruges? No, sir. I'm going to Liège.","Para Bruges? Não, senhor. Vou para Liège."],
["Ana","À Liège ? Et le train ?","Naar Luik? En de trein?","To Liège? And the train?","Para Liège? E o comboio?"],
["La dame","Le train va aussi à Liège, madame !","De trein gaat ook naar Luik, mevrouw!","The train is going to Liège too, madam!","O comboio também vai para Liège, minha senhora!"],
["","Paulo regarde Ana. Ana regarde Paulo.","Paulo kijkt naar Ana. Ana kijkt naar Paulo.","Paulo looks at Ana. Ana looks at Paulo.","O Paulo olha para a Ana. A Ana olha para o Paulo."],
["Paulo","Alors, aujourd'hui, c'est Liège !","Dus vandaag is het Luik!","Well then, today it's Liège!","Então, hoje é Liège!"],
["","À Liège, ils mangent des gaufres. Elles sont très bonnes.","In Luik eten ze wafels. Ze zijn heel lekker.","In Liège they eat waffles. They're very good.","Em Liège comem waffles. São muito bons."]],[
["Où sont Paulo et Ana au début ?","Waar zijn Paulo en Ana in het begin?","Where are Paulo and Ana at the start?","Onde estão o Paulo e a Ana no início?",[["à la gare de Bruxelles","in het station van Brussel"],["à Bruges","in Brugge"],["à l'hôtel","in het hotel"]],0],
["Où va le train ?","Waar gaat de trein naartoe?","Where is the train going?","Para onde vai o comboio?",[["à Liège","naar Luik"],["à Bruges","naar Brugge"],["à Gand","naar Gent"]],7],
["Qu'est-ce qu'ils mangent ?","Wat eten ze?","What do they eat?","O que comem?",[["des gaufres","wafels"],["des frites","frietjes"],["du chocolat","chocolade"]],10],
["Qu'est-ce que Paulo boit dans le train ?","Wat drinkt Paulo in de trein?","What does Paulo drink on the train?","O que bebe o Paulo no comboio?",[["un café","koffie"],["de l'eau","water"],["une bière","bier"]],3],
["Qui va à Liège ?","Wie gaat naar Luik?","Who is going to Liège?","Quem vai para Liège?",[["la dame","de mevrouw"],["le serveur","de ober"],["le voisin","de buurman"]],5]], [["je vais à…","ik ga naar…","I'm going to…","vou para…"],["il va à…","hij gaat naar…","he / it is going to…","ele vai para…"]]);

/* ───── Stage 3 · Asking and answering ───── */
story('banque',{fr:2,nl:2},["Plus lentement, s'il vous plaît","Trager, alstublieft","More slowly, please","Mais devagar, por favor"],[
["","Paulo est à la banque. Il ne parle pas encore bien français.","Paulo is in de bank. Hij spreekt nog niet goed Nederlands.","Paulo is at the bank. He doesn't speak the language well yet.","O Paulo está no banco. Ainda não fala bem a língua."],
["L'homme","Bonjour, monsieur. Vous avez un numéro ?","Goeiedag, meneer. Hebt u een nummer?","Hello, sir. Do you have a number?","Bom dia, senhor. Tem senha?"],
["Paulo","Pardon ? Je ne comprends pas.","Pardon? Ik begrijp het niet.","Sorry? I don't understand.","Desculpe? Não percebo."],
["L'homme","Un numéro ! Vous avez un numéro ?","Een nummer! Hebt u een nummer?","A number! Do you have a number?","Uma senha! Tem uma senha?"],
["Paulo","Vous pouvez répéter lentement, s'il vous plaît ?","Kunt u dat trager herhalen, alstublieft?","Can you repeat that slowly, please?","Pode repetir devagar, por favor?"],
["L'homme","Un… numéro.","Een… nummer.","A… number.","Uma… senha."],
["Paulo","Oui ! J'habite au numéro douze.","Ja! Ik woon op nummer twaalf.","Yes! I live at number twelve.","Sim! Moro no número doze."],
["","L'homme regarde Paulo. Il ne dit rien.","De man kijkt naar Paulo. Hij zegt niets.","The man looks at Paulo. He says nothing.","O homem olha para o Paulo. Não diz nada."],
["","Une dame a un numéro pour Paulo : c'est le numéro sept.","Een vrouw heeft een nummer voor Paulo: het is nummer zeven.","A lady has a number for Paulo: it's number seven.","Uma senhora tem uma senha para o Paulo: é o número sete."],
["Paulo","Ah ! Merci, madame. Je comprends maintenant.","Ah! Dank u wel, mevrouw. Nu begrijp ik het.","Ah! Thank you, madam. I understand now.","Ah! Obrigado, minha senhora. Agora percebo."],
["L'homme","Le numéro sept, s'il vous plaît !","Nummer zeven, alstublieft!","Number seven, please!","Número sete, por favor!"]],[
["Où est Paulo ?","Waar is Paulo?","Where is Paulo?","Onde está o Paulo?",[["à la banque","in de bank"],["à l'hôtel","in het hotel"],["à l'école","op school"]],0],
["Qu'est-ce que l'homme demande ?","Wat vraagt de man?","What does the man ask for?","O que pede o homem?",[["un numéro","een nummer"],["un café","een koffie"],["la carte","de kaart"]],1],
["Quel numéro a Paulo à la fin ?","Welk nummer heeft Paulo op het einde?","Which number does Paulo have in the end?","Que número tem o Paulo no fim?",[["sept","zeven"],["douze","twaalf"],["deux","twee"]],8],
["À quel numéro habite Paulo ?","Op welk nummer woont Paulo?","At which number does Paulo live?","Em que número mora o Paulo?",[["douze","twaalf"],["sept","zeven"],["vingt","twintig"]],6],
["Qui aide Paulo ?","Wie helpt Paulo?","Who helps Paulo?","Quem ajuda o Paulo?",[["une dame","een vrouw"],["un copain","een vriend"],["personne","niemand"]],8]]);

story('chef',{fr:2,nl:2},["Où est le chef ?","Waar is de baas?","Where is the boss?","Onde está o chefe?"],[
["","Rita est nouvelle au bureau.","Rita is nieuw op kantoor.","Rita is new at the office.","A Rita é nova no escritório."],
["","Elle cherche le chef, mais il n'y a personne.","Zij zoekt de baas, maar er is niemand.","She's looking for the boss, but there's nobody there.","Procura o chefe, mas não há ninguém."],
["","Dans la rue, un homme porte deux cafés.","In de straat staat een man met twee koffies.","In the street there's a man with two coffees.","Na rua está um homem com dois cafés."],
["Rita","Bonjour ! Vous êtes le serveur ? Un thé, s'il vous plaît.","Goeiedag! Bent u de ober? Een thee, alstublieft.","Hello! Are you the waiter? A tea, please.","Bom dia! É o empregado? Um chá, por favor."],
["L'homme","Un thé ? Avec du sucre ?","Een thee? Met suiker?","A tea? With sugar?","Um chá? Com açúcar?"],
["Rita","Non, merci. Jamais de sucre.","Nee, dank u. Nooit suiker.","No, thank you. Never sugar.","Não, obrigada. Nunca com açúcar."],
["","L'homme rentre au bureau avec un thé.","De man gaat naar kantoor met een thee.","The man goes back to the office with a tea.","O homem volta ao escritório com um chá."],
["Rita","Merci ! Combien ça coûte ?","Dank u wel! Hoeveel kost het?","Thank you! How much is it?","Obrigada! Quanto custa?"],
["L'homme","Ça ne coûte rien. Je m'appelle Marc. Je ne suis pas serveur.","Het kost niets. Ik heet Marc. Ik ben geen ober.","It doesn't cost anything. My name is Marc. I'm not a waiter.","Não custa nada. Chamo-me Marc. Não sou empregado de café."],
["Rita","Non ? Alors, vous êtes qui ?","Nee? Wie bent u?","No? Then who are you?","Não? Então, quem é o senhor?"],
["Marc","Je suis le chef !","Ik ben de baas!","I'm the boss!","Eu sou o chefe!"]],[
["Qui est-ce que Rita cherche ?","Wie zoekt Rita?","Who is Rita looking for?","Quem procura a Rita?",[["le chef","de baas"],["le serveur","de ober"],["un collègue","een collega"]],1],
["Qu'est-ce que Rita demande à l'homme ?","Wat vraagt Rita aan de man?","What does Rita ask the man for?","O que pede a Rita ao homem?",[["un thé","een thee"],["un café","een koffie"],["de l'eau","water"]],3],
["Qui est l'homme ?","Wie is de man?","Who is the man?","Quem é o homem?",[["le chef","de baas"],["le serveur","de ober"],["le voisin","de buurman"]],10],
["Combien coûte le thé ?","Hoeveel kost de thee?","How much is the tea?","Quanto custa o chá?",[["rien","niets"],["deux euros","twee euro"],["trois euros","drie euro"]],8],
["Est-ce que Rita boit du thé avec du sucre ?","Drinkt Rita thee met suiker?","Does Rita take sugar in her tea?","A Rita bebe chá com açúcar?",[["non, jamais","nee, nooit"],["oui, toujours","ja, altijd"],["oui, un peu","ja, een beetje"]],5]], [["nouveau, nouvelle","nieuw","new","novo, nova"]]);

story('personne',{fr:2,nl:2},["Il n'y a personne","Er is niemand","There's nobody there","Não há ninguém"],[
["","Paulo rentre à la maison. Il a faim et il est fatigué.","Paulo komt thuis. Hij heeft honger en hij is moe.","Paulo comes home. He's hungry and tired.","O Paulo volta para casa. Tem fome e está cansado."],
["Paulo","Bonsoir ! Ana ? Rita ?","Goeieavond! Ana? Rita?","Good evening! Ana? Rita?","Boa noite! Ana? Rita?"],
["","Il n'y a personne dans l'appartement.","Er is niemand in het appartement.","There's nobody in the flat.","Não há ninguém no apartamento."],
["","Sur la table, il n'y a rien. Pas de soupe, pas de pain.","Op de tafel staat niets. Geen soep, geen brood.","There's nothing on the table. No soup, no bread.","Em cima da mesa não há nada. Nem sopa, nem pão."],
["","Paulo téléphone à Ana, mais elle ne répond pas.","Paulo belt naar Ana, maar zij antwoordt niet.","Paulo calls Ana, but she doesn't answer.","O Paulo telefona à Ana, mas ela não atende."],
["Paulo","Je ne comprends pas. Elle répond toujours !","Ik begrijp het niet. Zij antwoordt altijd!","I don't understand. She always answers!","Não percebo. Ela atende sempre!"],
["","Alors, Paulo va chez le voisin.","Dus gaat Paulo naar de buurman.","So Paulo goes to the neighbour's.","Então, o Paulo vai a casa do vizinho."],
["Paulo","Bonsoir, Marc. Où sont Ana et Rita ?","Goeieavond, Marc. Waar zijn Ana en Rita?","Good evening, Marc. Where are Ana and Rita?","Boa noite, Marc. Onde estão a Ana e a Rita?"],
["Marc","Elles sont ici ! Nous mangeons du poulet. Tu manges aussi ?","Ze zijn hier! Wij eten kip. Eet jij ook?","They're here! We're eating chicken. Are you eating too?","Estão aqui! Estamos a comer frango. Também comes?"],
["Ana","Paulo ! Tu es en retard !","Paulo! Jij bent te laat!","Paulo! You're late!","Paulo! Estás atrasado!"]],[
["Comment est Paulo ?","Hoe is Paulo?","How is Paulo?","Como está o Paulo?",[["fatigué","moe"],["malade","ziek"],["content","blij"]],0],
["Qu'est-ce qu'il y a sur la table ?","Wat staat er op de tafel?","What is on the table?","O que há em cima da mesa?",[["rien","niets"],["du pain","brood"],["de la soupe","soep"]],3],
["Où sont Ana et Rita ?","Waar zijn Ana en Rita?","Where are Ana and Rita?","Onde estão a Ana e a Rita?",[["chez le voisin","bij de buurman"],["au restaurant","in een restaurant"],["à la gare","in het station"]],8],
["Est-ce qu'Ana répond au téléphone ?","Antwoordt Ana aan de telefoon?","Does Ana answer the phone?","A Ana atende o telefone?",[["non","nee"],["oui","ja"],["toujours","altijd"]],4],
["Qu'est-ce qu'ils mangent chez Marc ?","Wat eten ze bij Marc?","What are they eating at Marc's?","O que comem em casa do Marc?",[["du poulet","kip"],["des gaufres","wafels"],["une salade","een salade"]],8]]);

/* ───── Stage 4 · People and things ───── */
story('manteau',{fr:3,nl:3},["Le manteau rouge","De rode jas","The red coat","O casaco vermelho"],[
["","Vendredi soir, Rita est dans un restaurant avec ses collègues.","Het is vrijdag. Rita is in een restaurant met haar collega's.","It's Friday. Rita is in a restaurant with her colleagues.","É sexta-feira. A Rita está num restaurante com os colegas."],
["","Elle porte son nouveau manteau rouge. Il est cher, mais très beau.","Zij draagt haar nieuwe rode jas. De jas is duur, maar heel mooi.","She's wearing her new red coat. It's expensive, but very beautiful.","Traz o seu casaco vermelho novo. É caro, mas muito bonito."],
["","À minuit, Rita prend le manteau et rentre à la maison.","In de avond neemt Rita de jas en zij gaat naar huis.","Late in the evening Rita takes the coat and goes home.","Ao fim da noite a Rita pega no casaco e vai para casa."],
["","À la porte, elle cherche sa clé dans le manteau.","Aan de deur zoekt zij haar sleutel in de jas.","At the door she looks for her key in the coat.","À porta de casa procura a chave no casaco."],
["Rita","Ce n'est pas ma clé ! Et ce gsm n'est pas mon gsm !","Dat is niet mijn sleutel! En dat is niet mijn gsm!","This isn't my key! And this isn't my mobile!","Esta não é a minha chave! E este não é o meu telemóvel!"],
["","Rita répond au gsm. C'est une femme.","Rita neemt de gsm. Het is een vrouw.","Rita answers the mobile. It's a woman.","A Rita atende o telemóvel. É uma mulher."],
["La femme","Bonsoir. Vous avez mon gsm. Et moi, j'ai votre manteau !","Goeieavond. U hebt mijn gsm. En ik heb uw jas!","Good evening. You have my mobile. And I have your coat!","Boa noite. A senhora tem o meu telemóvel. E eu tenho o seu casaco!"],
["Rita","Votre manteau est aussi rouge ?","Is uw jas ook rood?","Is your coat red too?","O seu casaco também é vermelho?"],
["La femme","Oui, rouge et nouveau. Où habitez-vous ?","Ja, rood en nieuw. Waar woont u?","Yes, red and new. Where do you live?","Sim, vermelho e novo. Onde mora?"],
["Rita","J'habite dans la rue Haute, au numéro dix.","Ik woon in de Hoogstraat, op nummer tien.","I live in Rue Haute, at number ten.","Moro na rue Haute, no número dez."],
["La femme","Moi aussi ! Je suis votre nouvelle voisine !","Ik ook! Ik ben uw nieuwe buurvrouw!","So do I! I'm your new neighbour!","Eu também! Sou a sua nova vizinha!"]],[
["De quelle couleur est le manteau de Rita ?","Welke kleur heeft de jas van Rita?","What colour is Rita's coat?","De que cor é o casaco da Rita?",[["rouge","rood"],["bleu","blauw"],["noir","zwart"]],1],
["Qu'est-ce que Rita cherche à la porte ?","Wat zoekt Rita aan de deur?","What is Rita looking for at the door?","O que procura a Rita à porta?",[["sa clé","haar sleutel"],["son sac","haar tas"],["son chien","haar hond"]],3],
["Qui est la femme ?","Wie is de vrouw?","Who is the woman?","Quem é a mulher?",[["la nouvelle voisine","de nieuwe buurvrouw"],["une collègue","een collega"],["la vendeuse","de verkoopster"]],10],
["Quel jour est-ce ?","Welke dag is het?","What day is it?","Que dia é?",[["vendredi","vrijdag"],["samedi","zaterdag"],["lundi","maandag"]],0],
["À quel numéro habite Rita ?","Op welk nummer woont Rita?","At which number does Rita live?","Em que número mora a Rita?",[["dix","tien"],["deux","twee"],["douze","twaalf"]],9]]);

story('appart',{fr:3,nl:3},["Un appartement pour Paulo","Een appartement voor Paulo","A flat for Paulo","Um apartamento para o Paulo"],[
["","Paulo cherche un appartement. Mardi, il visite un appartement avec madame Peeters.","Paulo zoekt een appartement. Dinsdag kijkt hij naar een appartement met mevrouw Peeters.","Paulo is looking for a flat. On Tuesday he looks at a flat with Mrs Peeters.","O Paulo procura um apartamento. Na terça-feira vê um apartamento com a senhora Peeters."],
["Mme Peeters","Voilà la cuisine. Elle est petite, mais moderne.","Dat is de keuken. De keuken is klein, maar mooi.","This is the kitchen. It's small, but nice.","Esta é a cozinha. É pequena, mas boa."],
["","Paulo regarde la cuisine. Les murs sont verts et les chaises sont jaunes.","Paulo kijkt naar de keuken. De muren zijn groen en de stoelen zijn geel.","Paulo looks at the kitchen. The walls are green and the chairs are yellow.","O Paulo olha para a cozinha. As paredes são verdes e as cadeiras são amarelas."],
["Mme Peeters","Et voilà le jardin. C'est très calme ici.","En dat is de tuin. Het is hier heel rustig.","And this is the garden. It's very quiet here.","E este é o jardim. Aqui é muito calmo."],
["","Dans le jardin, il y a deux chiens et un bébé.","In de tuin zijn er twee honden en een baby.","In the garden there are two dogs and a baby.","No jardim há dois cães e um bebé."],
["Paulo","À qui sont ces chiens ?","Van wie zijn die honden?","Whose dogs are those?","De quem são aqueles cães?"],
["Mme Peeters","Ce sont les chiens du voisin. Ils sont gentils !","Dat zijn de honden van de buurman. Ze zijn heel lief!","They're the neighbour's dogs. They're very sweet!","São os cães do vizinho. São muito meigos!"],
["","Les chiens regardent Paulo. Le bébé regarde aussi Paulo.","De honden kijken naar Paulo. De baby kijkt ook naar Paulo.","The dogs look at Paulo. The baby looks at Paulo too.","Os cães olham para o Paulo. O bebé também olha para o Paulo."],
["Paulo","Quel est le prix ?","Wat is de prijs?","What is the price?","Qual é o preço?"],
["Mme Peeters","Six cents euros par mois. Ce n'est pas cher !","Zeshonderd euro voor een maand. Dat is niet duur!","Six hundred euros for a month. That's not expensive!","Seiscentos euros por mês. Não é caro!"],
["Paulo","L'appartement est beau, et les chiens aussi. Je le prends !","Het appartement is mooi, en de honden ook. Ik neem het!","The flat is beautiful, and so are the dogs. I'll take it!","O apartamento é bonito, e os cães também. Fico com ele!"]],[
["Qu'est-ce que Paulo cherche ?","Wat zoekt Paulo?","What is Paulo looking for?","O que procura o Paulo?",[["un appartement","een appartement"],["un chien","een hond"],["une clé","een sleutel"]],0],
["Qu'est-ce qu'il y a dans le jardin ?","Wat is er in de tuin?","What is in the garden?","O que há no jardim?",[["des chiens et un bébé","honden en een baby"],["des chats","katten"],["des vélos","fietsen"]],4],
["Quel est le prix ?","Wat is de prijs?","What is the price?","Qual é o preço?",[["600 euros","600 euro"],["700 euros","700 euro"],["1000 euros","1000 euro"]],9],
["De quelle couleur sont les murs de la cuisine ?","Welke kleur hebben de muren van de keuken?","What colour are the kitchen walls?","De que cor são as paredes da cozinha?",[["verts","groen"],["jaunes","geel"],["blancs","wit"]],2],
["À qui sont les chiens ?","Van wie zijn de honden?","Whose are the dogs?","De quem são os cães?",[["au voisin","van de buurman"],["à Mme Peeters","van mevrouw Peeters"],["à Paulo","van Paulo"]],6]]);

story('photo',{fr:3,nl:3},["La photo sur le bureau","De foto op kantoor","The photo at the office","A fotografia no escritório"],[
["","Sur la table de Marc, au bureau, il y a une photo.","Op de tafel van Marc, op kantoor, staat een foto.","On Marc's table at the office there's a photo.","Na mesa do Marc, no escritório, há uma fotografia."],
["Ana","C'est ta famille, Marc ?","Is dat jouw familie, Marc?","Is that your family, Marc?","É a tua família, Marc?"],
["Marc","Oui. Voilà ma mère : elle a les cheveux gris et elle porte des lunettes.","Ja. Dat is mijn moeder: zij heeft grijs haar en zij draagt een bril.","Yes. That's my mother: she has grey hair and she wears glasses.","Sim. Esta é a minha mãe: tem o cabelo grisalho e usa óculos."],
["Ana","Et l'homme avec la barbe ?","En de man met de baard?","And the man with the beard?","E o homem com barba?"],
["Marc","C'est mon frère Tom. Il a l'air sérieux, mais il est très drôle.","Dat is mijn broer Tom. Hij ziet er serieus uit, maar hij is heel grappig.","That's my brother Tom. He looks serious, but he's very funny.","É o meu irmão Tom. Parece sério, mas é muito engraçado."],
["Ana","Et qui est ce petit garçon ? Il est très mince et il a un grand pantalon !","En wie is die kleine jongen? Hij is heel slank en hij heeft een grote broek!","And who is that little boy? He's very thin and he has big trousers!","E quem é aquele rapaz pequeno? É muito magro e tem umas calças grandes!"],
["","Marc ne répond pas. Il est un peu rouge.","Marc antwoordt niet. Hij is een beetje rood.","Marc doesn't answer. He's a little red.","O Marc não responde. Está um pouco corado."],
["Ana","C'est ton fils ?","Is dat jouw zoon?","Is that your son?","É o teu filho?"],
["Marc","Non… C'est une vieille photo.","Nee… Dat is een oude foto.","No… It's an old photo.","Não… É uma fotografia antiga."],
["Ana","Marc ! C'est toi ?","Marc! Ben jij dat?","Marc! Is that you?","Marc! És tu?"],
["Marc","Oui, c'est moi, avec le pantalon de mon frère.","Ja, dat ben ik, met de broek van mijn broer.","Yes, that's me, in my brother's trousers.","Sim, sou eu, com as calças do meu irmão."]],[
["Qui a les cheveux gris ?","Wie heeft grijs haar?","Who has grey hair?","Quem tem o cabelo grisalho?",[["la mère","de moeder"],["le frère","de broer"],["Ana","Ana"]],2],
["Comment est Tom ?","Hoe is Tom?","What is Tom like?","Como é o Tom?",[["drôle","grappig"],["malade","ziek"],["fatigué","moe"]],4],
["Qui est le petit garçon ?","Wie is de kleine jongen?","Who is the little boy?","Quem é o rapaz pequeno?",["Marc","Tom",["le fils de Marc","de zoon van Marc"]],10],
["Qu'est-ce que la mère porte ?","Wat draagt de moeder?","What does the mother wear?","O que usa a mãe?",[["des lunettes","een bril"],["un manteau","een jas"],["une robe","een jurk"]],2],
["À qui est le pantalon ?","Van wie is de broek?","Whose trousers are they?","De quem são as calças?",[["au frère de Marc","van de broer van Marc"],["à Marc","van Marc"],["à Ana","van Ana"]],10]], [["la photo","de foto","the photo","a fotografia"]]);

/* ───── Stage 5 · Daily life ───── */
story('dimanche',{fr:4,nl:4},["En retard !","Te laat!","Late!","Atrasado!"],[
["","Paulo est encore au lit. Il est neuf heures et quart !","Paulo ligt nog in bed. Het is kwart over negen!","Paulo is still in bed. It's quarter past nine!","O Paulo ainda está na cama. São nove e um quarto!"],
["Paulo","Je suis en retard ! Le travail commence à neuf heures !","Ik ben te laat! Het werk begint om negen uur!","I'm late! Work starts at nine!","Estou atrasado! O trabalho começa às nove!"],
["","Il se lève, il se lave et il s'habille très vite.","Hij staat op, hij wast zich en hij kleedt zich heel snel aan.","He gets up, washes and gets dressed very quickly.","Levanta-se, lava-se e veste-se muito depressa."],
["","Il ne prend pas de petit-déjeuner. Il boit un verre d'eau.","Hij neemt geen ontbijt. Hij drinkt een glas water.","He doesn't have breakfast. He drinks a glass of water.","Não toma o pequeno-almoço. Bebe um copo de água."],
["","À la gare, il n'y a personne. Dans le train non plus.","In het station is er niemand. In de trein zit ook niemand.","There's nobody at the station. There's nobody on the train either.","Na estação não há ninguém. No comboio também não."],
["","Il arrive au bureau à dix heures. La porte est fermée.","Om tien uur is hij op kantoor. De deur is dicht.","He's at the office at ten. The door is closed.","Às dez está no escritório. A porta está fechada."],
["","Il téléphone à Rita.","Hij belt naar Rita.","He calls Rita.","Telefona à Rita."],
["Paulo","Rita, où es-tu ? Je suis devant le bureau !","Rita, waar ben jij? Ik sta voor het kantoor!","Rita, where are you? I'm in front of the office!","Rita, onde estás? Estou em frente do escritório!"],
["Rita","Moi, je suis dans mon lit, Paulo.","Ik lig in mijn bed, Paulo.","I'm in my bed, Paulo.","Eu estou na minha cama, Paulo."],
["Paulo","Dans ton lit ? Et le travail ?","In jouw bed? En het werk?","In your bed? And work?","Na tua cama? E o trabalho?"],
["Rita","Paulo… Aujourd'hui, c'est dimanche !","Paulo… Vandaag is het zondag!","Paulo… Today is Sunday!","Paulo… Hoje é domingo!"]],[
["À quelle heure commence le travail ?","Hoe laat begint het werk?","What time does work start?","A que horas começa o trabalho?",[["à neuf heures","om negen uur"],["à dix heures","om tien uur"],["à huit heures","om acht uur"]],1],
["Où est Rita ?","Waar is Rita?","Where is Rita?","Onde está a Rita?",[["dans son lit","in haar bed"],["au bureau","op kantoor"],["à la gare","in het station"]],8],
["Quel jour est-ce ?","Welke dag is het?","What day is it?","Que dia é?",[["dimanche","zondag"],["lundi","maandag"],["samedi","zaterdag"]],10],
["Qu'est-ce que Paulo boit ?","Wat drinkt Paulo?","What does Paulo drink?","O que bebe o Paulo?",[["de l'eau","water"],["du café","koffie"],["du lait","melk"]],3],
["À quelle heure est-il au bureau ?","Hoe laat is hij op kantoor?","What time is he at the office?","A que horas está no escritório?",[["à dix heures","om tien uur"],["à neuf heures et quart","om kwart over negen"],["à midi","om twaalf uur"]],5]]);

story('fete',{fr:4,nl:4},["L'anniversaire d'Ana","De verjaardag van Ana","Ana's birthday","O aniversário da Ana"],[
["","C'est l'anniversaire d'Ana, mais personne ne dit rien.","Het is de verjaardag van Ana, maar niemand zegt iets.","It's Ana's birthday, but nobody says anything.","É o aniversário da Ana, mas ninguém diz nada."],
["","Le matin, Paulo boit son café et il lit un livre.","In de ochtend drinkt Paulo zijn koffie en leest hij een boek.","In the morning Paulo drinks his coffee and reads a book.","De manhã o Paulo bebe o café e lê um livro."],
["Ana","Paulo, tu sais quel jour nous sommes ?","Paulo, weet jij welke dag het is?","Paulo, do you know what day it is?","Paulo, sabes que dia é hoje?"],
["Paulo","Oui, c'est jeudi. Je dois aller au travail. À ce soir !","Ja, het is donderdag. Ik moet naar het werk. Tot vanavond!","Yes, it's Thursday. I have to go to work. See you tonight!","Sim, é quinta-feira. Tenho de ir trabalhar. Até logo à noite!"],
["","Au bureau, les collègues ne disent rien non plus.","Op kantoor zeggen de collega's ook niets.","At the office her colleagues don't say anything either.","No escritório os colegas também não dizem nada."],
["","Ana n'est pas contente. Le soir, elle rentre à pied.","Ana is niet blij. In de avond gaat zij te voet naar huis.","Ana isn't happy. In the evening she walks home.","A Ana não está contente. À noite vai a pé para casa."],
["","À la maison, il n'y a pas de lampe. Elle cherche sa clé.","Thuis is er geen lamp aan. Zij zoekt haar sleutel.","At home there's no light on. She looks for her key.","Em casa não há luz. Procura a chave."],
["Tous","Bon anniversaire, Ana !","Gelukkige verjaardag, Ana!","Happy birthday, Ana!","Parabéns, Ana!"],
["","Paulo, Rita, Marc et tous les collègues sont dans le salon, avec un grand gâteau.","Paulo, Rita, Marc en alle collega's staan in de living, met een grote taart.","Paulo, Rita, Marc and all the colleagues are in the living room, with a big cake.","O Paulo, a Rita, o Marc e todos os colegas estão na sala, com um bolo grande."],
["Ana","Alors, tu sais quel jour nous sommes !","Dus jij weet welke dag het is!","So you do know what day it is!","Afinal, sabes que dia é hoje!"],
["Paulo","Oui ! C'est jeudi !","Ja! Het is donderdag!","Yes! It's Thursday!","Sim! É quinta-feira!"]],[
["Quel jour est-ce ?","Welke dag is het?","What day is it?","Que dia é?",[["jeudi","donderdag"],["vendredi","vrijdag"],["dimanche","zondag"]],3],
["Comment est Ana au bureau ?","Hoe is Ana op kantoor?","How does Ana feel at the office?","Como está a Ana no escritório?",[["pas contente","niet blij"],["malade","ziek"],["très contente","heel blij"]],5],
["Qui est dans le salon ?","Wie is er in de living?","Who is in the living room?","Quem está na sala?",[["Paulo et les collègues","Paulo en de collega's"],["personne","niemand"],["les voisins","de buren"]],8],
["Comment est-ce qu'Ana rentre ?","Hoe gaat Ana naar huis?","How does Ana go home?","Como vai a Ana para casa?",[["à pied","te voet"],["en train","met de trein"],["à vélo","met de fiets"]],5],
["Qu'est-ce qu'ils ont ?","Wat hebben ze?","What do they have?","O que têm?",[["un gâteau","een taart"],["un chien","een hond"],["des gaufres","wafels"]],8]]);

story('medecin',{fr:4,nl:4},["Paulo a mal au ventre","Paulo heeft pijn aan zijn buik","Paulo has a stomach ache","Dói a barriga ao Paulo"],[
["","Lundi matin, Paulo ne va pas au travail. Il a mal au ventre.","Maandag gaat Paulo niet naar het werk. Hij heeft pijn aan zijn buik.","On Monday Paulo doesn't go to work. He has a stomach ache.","Na segunda-feira o Paulo não vai trabalhar. Dói-lhe a barriga."],
["","Il prend rendez-vous chez le médecin.","Hij maakt een afspraak bij de dokter.","He makes an appointment at the doctor's.","Marca uma consulta no médico."],
["Le médecin","Bonjour, monsieur. Où avez-vous mal ?","Goeiedag, meneer. Waar hebt u pijn?","Hello, sir. Where does it hurt?","Bom dia, senhor. Onde lhe dói?"],
["Paulo","J'ai mal au ventre depuis trois jours.","Ik heb al drie dagen pijn aan mijn buik.","My stomach has hurt for three days.","Dói-me a barriga há três dias."],
["Le médecin","Vous avez de la fièvre ?","Hebt u koorts?","Do you have a fever?","Tem febre?"],
["Paulo","Non, je n'ai pas de fièvre.","Nee, ik heb geen koorts.","No, I don't have a fever.","Não, não tenho febre."],
["Le médecin","Qu'est-ce que vous mangez le week-end ?","Wat eet u in het weekend?","What do you eat at the weekend?","O que come ao fim de semana?"],
["Paulo","Le samedi, je mange une gaufre. Le dimanche, je mange… sept gaufres.","Op zaterdag eet ik een wafel. Op zondag eet ik… zeven wafels.","On Saturdays I eat a waffle. On Sundays I eat… seven waffles.","Ao sábado como um waffle. Ao domingo como… sete waffles."],
["Le médecin","Sept ! Monsieur, vous n'avez pas besoin de médicament.","Zeven! Meneer, u hebt geen medicijn nodig.","Seven! Sir, you don't need any medicine.","Sete! O senhor não precisa de medicamento."],
["Paulo","Non ? Qu'est-ce que je dois faire ?","Nee? Wat moet ik doen?","No? What should I do?","Não? O que devo fazer?"],
["Le médecin","Vous devez manger des légumes. Et pas de gaufre jusqu'à dimanche !","U moet groenten eten. En geen wafels tot zondag!","You must eat vegetables. And no waffles until Sunday!","Tem de comer legumes. E nada de waffles até domingo!"]],[
["Où est-ce que Paulo a mal ?","Waar heeft Paulo pijn?","Where does it hurt?","O que dói ao Paulo?",[["au ventre","aan zijn buik"],["à la tête","aan zijn hoofd"],["au dos","aan zijn rug"]],0],
["Combien de gaufres mange-t-il le dimanche ?","Hoeveel wafels eet hij op zondag?","How many waffles does he eat on Sundays?","Quantos waffles come ao domingo?",[["sept","zeven"],["une","een"],["deux","twee"]],7],
["Qu'est-ce qu'il doit manger ?","Wat moet hij eten?","What must he eat?","O que tem de comer?",[["des légumes","groenten"],["du poisson","vis"],["des gaufres","wafels"]],10],
["Est-ce que Paulo a de la fièvre ?","Heeft Paulo koorts?","Does Paulo have a fever?","O Paulo tem febre?",[["non","nee"],["oui","ja"],["un peu","een beetje"]],5],
["Depuis combien de jours a-t-il mal ?","Hoeveel dagen heeft hij al pijn?","How many days has it hurt?","Há quantos dias lhe dói?",[["trois jours","drie dagen"],["deux jours","twee dagen"],["une semaine","een week"]],3]]);

/* ───── Stage 6 · Home and town ───── */
story('chemin',{fr:5,nl:5},["Où est l'hôtel ?","Waar is het hotel?","Where is the hotel?","Onde fica o hotel?"],[
["","Rita et Paulo sont à la mer pour le week-end. Il pleut et ils cherchent l'hôtel.","Rita en Paulo zijn aan zee voor het weekend. Het regent en ze zoeken het hotel.","Rita and Paulo are at the seaside for the weekend. It's raining and they're looking for the hotel.","A Rita e o Paulo estão à beira-mar no fim de semana. Chove e procuram o hotel."],
["Rita","Pardon, monsieur, où est l'hôtel de la Plage ?","Pardon, meneer, waar is hotel De Zee?","Excuse me, sir, where is the Beach Hotel?","Desculpe, senhor, onde fica o hotel da Praia?"],
["L'homme","Allez tout droit jusqu'au feu. Après, tournez à gauche.","Ga rechtdoor tot aan de verkeerslichten. Sla daar linksaf.","Go straight on to the traffic lights. Then turn left.","Siga em frente até ao semáforo. Depois, vire à esquerda."],
["L'homme","L'hôtel est en face de l'église, à côté d'une boulangerie.","Het hotel is tegenover de kerk, naast een bakker.","The hotel is opposite the church, next to a bakery.","O hotel fica em frente à igreja, ao lado de uma padaria."],
["","Ils marchent jusqu'au feu et ils tournent à droite.","Ze wandelen tot aan de verkeerslichten en ze gaan naar rechts.","They walk to the traffic lights and turn right.","Andam até ao semáforo e viram à direita."],
["","Après vingt minutes, il n'y a pas d'église. Voilà la mer !","Na twintig minuten is er geen kerk. Daar is de zee!","After twenty minutes there's no church. There's the sea!","Passados vinte minutos, não há igreja. Ali está o mar!"],
["Paulo","L'homme dit « à gauche », Rita. Pas à droite !","De man zegt 'links', Rita. Niet rechts!","The man says 'left', Rita. Not right!","O homem diz «à esquerda», Rita. Não à direita!"],
["","Ils rentrent dans un petit café. Il fait chaud et il y a de la soupe.","Ze gaan in een klein café zitten. Het is er warm en er is soep.","They go into a little café. It's warm and there's soup.","Entram num pequeno café. Está calor e há sopa."],
["Rita","Pardon, madame. Où est l'hôtel de la Plage ?","Pardon, mevrouw. Waar is hotel De Zee?","Excuse me, madam. Where is the Beach Hotel?","Desculpe, minha senhora. Onde fica o hotel da Praia?"],
["La dame","L'hôtel de la Plage ? Vous êtes dans l'hôtel, madame !","Hotel De Zee? U bent in het hotel, mevrouw!","The Beach Hotel? You're in the hotel, madam!","O hotel da Praia? Está no hotel, minha senhora!"],
["La dame","Il y a deux portes : une près de l'église et une près de la mer.","Er zijn twee deuren: een bij de kerk en een bij de zee.","There are two doors: one near the church and one near the sea.","Há duas portas: uma perto da igreja e outra perto do mar."]],[
["Quel temps fait-il ?","Welk weer is het?","What's the weather like?","Que tempo faz?",[["il pleut","het regent"],["il neige","het sneeuwt"],["il fait beau","het is mooi weer"]],0],
["L'hôtel est à côté de quoi ?","Waar is het hotel naast?","What is the hotel next to?","Ao lado de que fica o hotel?",[["d'une boulangerie","een bakker"],["d'une banque","een bank"],["de la gare","het station"]],3],
["Où est le petit café ?","Waar is het kleine café?","Where is the little café?","Onde fica o pequeno café?",[["dans l'hôtel","in het hotel"],["dans l'église","in de kerk"],["à la gare","in het station"]],9],
["Dans quelle direction est-ce qu'ils tournent ?","Waar gaan ze naartoe bij de verkeerslichten?","Which way do they turn?","Para que lado viram?",[["à droite","naar rechts"],["à gauche","naar links"],["tout droit","rechtdoor"]],4],
["Combien de portes a l'hôtel ?","Hoeveel deuren heeft het hotel?","How many doors does the hotel have?","Quantas portas tem o hotel?",[["deux","twee"],["une","een"],["trois","drie"]],10]]);

story('gsm',{fr:5,nl:5},["Où est mon gsm ?","Waar is mijn gsm?","Where's my mobile?","Onde está o meu telemóvel?"],[
["Ana","Paulo, où est mon gsm ? Je ne le trouve pas !","Paulo, waar is mijn gsm? Ik zoek mijn gsm!","Paulo, where's my mobile? I can't find it!","Paulo, onde está o meu telemóvel? Não o encontro!"],
["Paulo","Il n'est pas sur la table de la cuisine ?","Ligt hij niet op de tafel in de keuken?","Isn't it on the kitchen table?","Não está na mesa da cozinha?"],
["","Ana regarde dans la cuisine. Il n'y a rien sur la table.","Ana kijkt in de keuken. Er ligt niets op de tafel.","Ana looks in the kitchen. There's nothing on the table.","A Ana procura na cozinha. Não há nada em cima da mesa."],
["","Elle regarde sous le canapé, derrière l'armoire et à côté du lit.","Zij kijkt onder de zetel, achter de kast en naast het bed.","She looks under the sofa, behind the wardrobe and next to the bed.","Procura debaixo do sofá, atrás do armário e ao lado da cama."],
["Ana","Rien ! Il n'est pas dans mon sac et il n'est pas dans mon manteau.","Niets! Hij zit niet in mijn tas en hij zit niet in mijn jas.","Nothing! It isn't in my bag and it isn't in my coat.","Nada! Não está na minha mala nem no meu casaco."],
["","Paulo téléphone à Ana avec son gsm.","Paulo belt naar Ana met zijn gsm.","Paulo calls Ana with his mobile.","O Paulo telefona à Ana com o telemóvel dele."],
["","Ils écoutent. La musique est dans la cuisine !","Ze luisteren. De muziek is in de keuken!","They listen. The music is in the kitchen!","Escutam. A música está na cozinha!"],
["","Paulo regarde sous les chaises. Rien. Il regarde dans l'armoire. Rien.","Paulo kijkt onder de stoelen. Niets. Hij kijkt in de kast. Niets.","Paulo looks under the chairs. Nothing. He looks in the cupboard. Nothing.","O Paulo procura debaixo das cadeiras. Nada. Procura no armário. Nada."],
["Ana","C'est dans le frigo !","Het is in de koelkast!","It's in the fridge!","É no frigorífico!"],
["","Le gsm est dans le frigo, entre le lait et le beurre.","De gsm ligt in de koelkast, tussen de melk en de boter.","The mobile is in the fridge, between the milk and the butter.","O telemóvel está no frigorífico, entre o leite e a manteiga."],
["Paulo","Et où est le fromage ?","En waar is de kaas?","And where's the cheese?","E onde está o queijo?"],
["Ana","Oh non… Le fromage est dans mon sac !","O nee… De kaas zit in mijn tas!","Oh no… The cheese is in my bag!","Oh não… O queijo está na minha mala!"]],[
["Qu'est-ce qu'Ana cherche ?","Wat zoekt Ana?","What is Ana looking for?","O que procura a Ana?",[["son gsm","haar gsm"],["sa clé","haar sleutel"],["son manteau","haar jas"]],0],
["Où est la musique ?","Waar is de muziek?","Where is the music?","Onde está a música?",[["dans la cuisine","in de keuken"],["dans le salon","in de living"],["dans le jardin","in de tuin"]],6],
["Où est le gsm ?","Waar is de gsm?","Where is the mobile?","Onde está o telemóvel?",[["dans le frigo","in de koelkast"],["sous le lit","onder het bed"],["dans le sac","in de tas"]],9],
["Comment est-ce que Paulo aide Ana ?","Hoe helpt Paulo Ana?","How does Paulo help Ana?","Como é que o Paulo ajuda a Ana?",[["il téléphone","hij belt"],["il cuisine","hij kookt"],["il achète un gsm","hij koopt een gsm"]],5],
["Où est le fromage ?","Waar is de kaas?","Where is the cheese?","Onde está o queijo?",[["dans le sac d'Ana","in de tas van Ana"],["dans le frigo","in de koelkast"],["sur la table","op de tafel"]],11]]);

story('mer',{fr:5,nl:5},["Un dimanche à la mer","Een zondag aan zee","A Sunday at the seaside","Um domingo à beira-mar"],[
["","C'est l'été. Dimanche matin, Marc regarde la météo.","Het is zomer. Op zondag kijkt Marc naar het weerbericht.","It's summer. On Sunday Marc looks at the weather forecast.","É verão. No domingo o Marc vê a meteorologia."],
["Marc","Il fait beau à la mer aujourd'hui ! Vous venez avec moi ?","Het is mooi weer aan zee vandaag! Gaan jullie mee?","The weather is nice at the seaside today! Are you coming along?","Hoje está bom tempo na praia! Vêm comigo?"],
["","Ana, Rita et Paulo mettent des fruits, du pain et de l'eau dans un sac.","Ana, Rita en Paulo doen fruit, brood en water in een tas.","Ana, Rita and Paulo put fruit, bread and water in a bag.","A Ana, a Rita e o Paulo põem fruta, pão e água num saco."],
["","Dans le train, il y a beaucoup de gens. Il fait très chaud.","In de trein zitten er veel mensen. Het is er heel warm.","There are a lot of people on the train. It's very hot.","No comboio há muita gente. Está muito calor."],
["","À midi, ils sont sur la plage. Le ciel est bleu et il y a du soleil.","Om twaalf uur zijn ze aan zee. De lucht is blauw en de zon schijnt.","At noon they're at the seaside. The sky is blue and the sun is shining.","Ao meio-dia estão na praia. O céu está azul e há sol."],
["Rita","C'est comme au Portugal !","Dat is zoals in Portugal!","It's like in Portugal!","É como em Portugal!"],
["Paulo","Attends, Rita. Je vois un nuage… un grand nuage noir.","Wacht, Rita. Ik zie een wolk… een grote zwarte wolk.","Wait, Rita. I can see a cloud… a big black cloud.","Espera, Rita. Vejo uma nuvem… uma nuvem grande e preta."],
["","Cinq minutes après, c'est la drache ! Et il y a beaucoup de vent.","Na vijf minuten giet het! En het waait hard.","Five minutes later it's pouring! And it's very windy.","Cinco minutos depois chove a cântaros! E há muito vento."],
["","Ils mangent le pain sous un petit parapluie. Le pain est dans l'eau.","Ze eten het brood onder een kleine paraplu. Het brood ligt in het water.","They eat the bread under a small umbrella. The bread is soaking.","Comem o pão debaixo de um guarda-chuva pequeno. O pão está encharcado."],
["Marc","Et maintenant, Rita ? C'est encore comme au Portugal ?","En nu, Rita? Is het nog zoals in Portugal?","And now, Rita? Is it still like Portugal?","E agora, Rita? Ainda é como em Portugal?"],
["Rita","Non. Maintenant, c'est la Belgique !","Nee. Nu is het België!","No. Now it's Belgium!","Não. Agora é a Bélgica!"]],[
["Où vont-ils ?","Waar gaan ze naartoe?","Where are they going?","Onde vão?",[["à la mer","naar zee"],["au musée","naar het museum"],["à la piscine","naar het zwembad"]],1],
["Quel temps fait-il à midi ?","Welk weer is het om twaalf uur?","What's the weather like at noon?","Que tempo faz ao meio-dia?",[["il y a du soleil","de zon schijnt"],["il pleut","het regent"],["il neige","het sneeuwt"]],4],
["Qu'est-ce que Paulo voit ?","Wat ziet Paulo?","What does Paulo see?","O que vê o Paulo?",[["un nuage noir","een zwarte wolk"],["un chien","een hond"],["un collègue","een collega"]],6],
["Comment vont-ils à la mer ?","Hoe gaan ze naar zee?","How do they get to the seaside?","Como vão para a praia?",[["en train","met de trein"],["à vélo","met de fiets"],["en voiture","met de auto"]],3],
["Qu'est-ce qu'ils mangent ?","Wat eten ze?","What do they eat?","O que comem?",[["du pain","brood"],["des frites","frietjes"],["de la soupe","soep"]],8]], [["comme","zoals","like","como"]]);

/* ───── French only · More verbs ───── */
story('examen',{fr:6},["L'examen de français",null,"The French exam","O exame de francês"],[
["","Inès apprend le français depuis un an. Samedi, elle a un examen.",null,"Inès has been learning French for a year. On Saturday she has an exam.","A Inès aprende francês há um ano. No sábado tem um exame."],
["","Cette semaine, elle dort mal. Elle relit ses cours et elle écrit des pages et des pages.",null,"This week she sleeps badly. She rereads her lessons and writes pages and pages.","Esta semana dorme mal. Relê as lições e escreve páginas e páginas."],
["Rita","Tu vas réussir ! Tu parles très bien.",null,"You're going to pass! You speak very well.","Vais passar! Falas muito bem."],
["","Samedi, Inès part tôt. Elle attend le bus, elle monte et elle relit un article.",null,"On Saturday Inès leaves early. She waits for the bus, gets on and rereads an article.","No sábado a Inès sai cedo. Espera pelo autocarro, sobe e relê um artigo."],
["","Elle ne voit pas l'arrêt de l'école. Elle descend trop tard !",null,"She doesn't see the stop for the school. She gets off too late!","Não vê a paragem da escola. Sai demasiado tarde!"],
["Inès","Pardon, monsieur ! Je suis perdue. Où est l'école ? J'ai un examen à neuf heures !",null,"Excuse me, sir! I'm lost. Where is the school? I have an exam at nine!","Desculpe, senhor! Estou perdida. Onde fica a escola? Tenho um exame às nove!"],
["L'homme","Je vais aussi à l'école, madame. Venez avec moi. Vous venez d'où ?",null,"I'm going to the school too, madam. Come with me. Where are you from?","Também vou para a escola, minha senhora. Venha comigo. De onde é?"],
["","Ils marchent ensemble. Inès parle de sa famille, de son travail et de la Belgique.",null,"They walk together. Inès talks about her family, her work and Belgium.","Caminham juntos. A Inès fala da família, do trabalho e da Bélgica."],
["","À l'école, Inès entre et elle attend. Un homme entre : c'est l'homme de la rue !",null,"At the school Inès goes in and waits. A man comes in: it's the man from the street!","Na escola a Inès entra e espera. Entra um homem: é o homem da rua!"],
["L'homme","Bonjour, madame. Je suis le professeur. Vous pouvez rentrer chez vous.",null,"Hello, madam. I'm the teacher. You can go home.","Bom dia, minha senhora. Sou o professor. Pode ir para casa."],
["Inès","Et l'examen ?",null,"And the exam?","E o exame?"],
["L'homme","L'examen est fini ! Vous parlez très bien. C'est réussi !",null,"The exam is over! You speak very well. You've passed!","O exame acabou! Fala muito bem. Passou!"]],[
["Quel jour est l'examen ?",null,"On which day is the exam?","Em que dia é o exame?",[["samedi"],["vendredi"],["lundi"]],0],
["Quel est le problème dans le bus ?",null,"What goes wrong on the bus?","Qual é o problema no autocarro?",[["elle descend trop tard"],["elle perd son sac"],["elle n'a pas de ticket"]],4],
["Qui est l'homme ?",null,"Who is the man?","Quem é o homem?",[["le professeur"],["un voisin"],["un médecin"]],9],
["Comment dort Inès cette semaine ?",null,"How does Inès sleep that week?","Como dorme a Inès nessa semana?",[["mal"],["bien"],["beaucoup"]],1],
["Est-ce qu'Inès réussit l'examen ?",null,"Does Inès pass the exam?","A Inès passa no exame?",[["oui"],["non"],["elle n'a pas d'examen"]],11]]);

story('lettre',{fr:6},["La lettre de la voisine",null,"The neighbour's letter","A carta da vizinha"],[
["","Lundi, Paulo voit une lettre sous sa porte. Il lit :",null,"On Monday Paulo sees a letter under his door. He reads:","Na segunda-feira o Paulo vê uma carta debaixo da porta. Lê:"],
["La lettre","« Monsieur, je dors mal. Votre musique est trop forte. Madame Leroy, deuxième étage. »",null,"'Sir, I'm sleeping badly. Your music is too loud. Mrs Leroy, second floor.'","«Senhor, durmo mal. A sua música está demasiado alta. Senhora Leroy, segundo andar.»"],
["","Paulo réfléchit. Il n'écoute jamais de musique !",null,"Paulo thinks. He never listens to music!","O Paulo pensa. Nunca ouve música!"],
["","Il prend un bic et il répond : « Madame, ce n'est pas moi. »",null,"He takes a pen and answers: 'Madam, it isn't me.'","Pega numa caneta e responde: «Minha senhora, não sou eu.»"],
["","Mardi, il y a une nouvelle lettre. Mercredi aussi. Madame Leroy écrit tous les jours.",null,"On Tuesday there's a new letter. On Wednesday too. Mrs Leroy writes every day.","Na terça-feira há outra carta. Na quarta também. A senhora Leroy escreve todos os dias."],
["","Jeudi soir, Paulo monte au deuxième étage avec un gâteau.",null,"On Thursday evening Paulo goes up to the second floor with a cake.","Na quinta-feira à noite o Paulo sobe ao segundo andar com um bolo."],
["Paulo","Bonsoir, madame. Écoutez… Vous entendez la musique ?",null,"Good evening, madam. Listen… Can you hear the music?","Boa noite, minha senhora. Oiça… Está a ouvir a música?"],
["Mme Leroy","Oui, j'entends la musique ! Et vous êtes ici !",null,"Yes, I can hear the music! And you're here!","Sim, oiço a música! E o senhor está aqui!"],
["","La musique est dans la chambre de madame Leroy. Paulo entre et il regarde sous le lit.",null,"The music is in Mrs Leroy's bedroom. Paulo goes in and looks under the bed.","A música está no quarto da senhora Leroy. O Paulo entra e procura debaixo da cama."],
["Paulo","Madame, il y a une petite radio sous votre lit !",null,"Madam, there's a little radio under your bed!","Minha senhora, há um pequeno rádio debaixo da sua cama!"],
["Mme Leroy","Ma radio ! Je la cherche depuis une semaine ! Vous voulez un café ?",null,"My radio! I've been looking for it for a week! Would you like a coffee?","O meu rádio! Ando à procura dele há uma semana! Quer um café?"]],[
["Où est la lettre ?",null,"Where is the letter?","Onde está a carta?",[["sous la porte"],["sur la table"],["dans le sac"]],0],
["Quel est le problème de madame Leroy ?",null,"What is Mrs Leroy's problem?","Qual é o problema da senhora Leroy?",[["elle dort mal"],["elle a faim"],["elle perd sa clé"]],1],
["Où est la radio ?",null,"Where is the radio?","Onde está o rádio?",[["sous le lit"],["chez Paulo"],["dans la cuisine"]],9],
["À quel étage habite madame Leroy ?",null,"On which floor does Mrs Leroy live?","Em que andar mora a senhora Leroy?",[["au deuxième"],["au premier"],["au rez-de-chaussée"]],1],
["Qu'est-ce que Paulo prend avec lui ?",null,"What does Paulo take with him?","O que leva o Paulo?",[["un gâteau"],["du pain"],["un café"]],5]], [["fort, forte",null,"loud, strong","alto, forte"],["la radio",null,"the radio","o rádio"],["la lettre",null,"the letter","a carta"]]);

/* ───── Past and future ───── */
story('weekend',{fr:7,nl:6},["Un week-end à Bruges","Een weekend in Brugge","A weekend in Bruges","Um fim de semana em Bruges"],[
["","Lundi matin, au bureau, Rita parle de son week-end.","Het is maandag. Op kantoor praat Rita over haar weekend.","It's Monday. At the office Rita is talking about her weekend.","É segunda-feira. No escritório a Rita fala do fim de semana."],
["Marc","Tu as passé un bon week-end ?","Heb je een leuk weekend gehad?","Did you have a nice weekend?","Tiveste um bom fim de semana?"],
["Rita","Oui et non. Samedi, je suis allée à Bruges avec Paulo.","Ja en nee. Zaterdag ben ik met Paulo naar Brugge gegaan.","Yes and no. On Saturday I went to Bruges with Paulo.","Sim e não. No sábado fui a Bruges com o Paulo."],
["Rita","Nous avons visité la ville à vélo et nous avons mangé des gaufres.","Wij hebben in de stad gefietst en wij hebben wafels gegeten.","We cycled around the city and ate waffles.","Andámos de bicicleta pela cidade e comemos waffles."],
["Marc","C'est bien, non ?","Dat is leuk, nee?","That's nice, isn't it?","Que bom, não?"],
["Rita","Oui, mais le soir, nous avons perdu les vélos !","Ja, maar in de avond hebben wij de fietsen niet gezien!","Yes, but in the evening we couldn't find the bikes!","Sim, mas à noite não encontrámos as bicicletas!"],
["","Ils ont cherché les vélos dans toutes les rues, sous la pluie.","Ze hebben de fietsen gezocht in alle straten, in de regen.","They looked for the bikes in all the streets, in the rain.","Procuraram as bicicletas em todas as ruas, à chuva."],
["","À minuit, ils ont pris un taxi et ils sont rentrés à l'hôtel.","Daarna hebben ze een taxi genomen naar het hotel.","Then they took a taxi to the hotel.","Depois apanharam um táxi para o hotel."],
["Marc","Et les vélos ?","En de fietsen?","And the bikes?","E as bicicletas?"],
["Rita","Dimanche matin, nous avons vu les vélos : devant l'hôtel !","Zondag hebben wij de fietsen gezien: voor het hotel!","On Sunday we saw the bikes: in front of the hotel!","No domingo vimos as bicicletas: em frente do hotel!"],
["Marc","Alors, le week-end prochain, vous allez rester à la maison ?","Dus volgend weekend blijven jullie thuis?","So next weekend you're staying at home?","Então, no próximo fim de semana ficam em casa?"],
["Rita","Non ! Nous allons visiter Gand. À pied !","Nee! Wij gaan naar Gent. Te voet!","No! We're going to Ghent. On foot!","Não! Vamos visitar Gante. A pé!"]],[
["Où est allée Rita samedi ?","Waar is Rita zaterdag naartoe gegaan?","Where did Rita go on Saturday?","Onde foi a Rita no sábado?",[["à Bruges","naar Brugge"],["à Gand","naar Gent"],["à la mer","naar zee"]],2],
["Qu'est-ce qu'ils ont cherché ?","Wat hebben ze gezocht?","What did they look for?","O que procuraram?",[["les vélos","de fietsen"],["les clés","de sleutels"],["l'hôtel","het hotel"]],6],
["Où étaient les vélos ?","Waar stonden de fietsen?","Where were the bikes?","Onde estavam as bicicletas?",[["devant l'hôtel","voor het hotel"],["à la gare","in het station"],["dans le parc","in het park"]],9],
["Qu'est-ce qu'ils ont mangé ?","Wat hebben ze gegeten?","What did they eat?","O que comeram?",[["des gaufres","wafels"],["des frites","frietjes"],["du poisson","vis"]],3],
["Comment vont-ils visiter Gand ?","Hoe gaan ze naar Gent?","How are they going to Ghent?","Como vão visitar Gante?",[["à pied","te voet"],["à vélo","met de fiets"],["en train","met de trein"]],11]], [["le taxi","de taxi","the taxi","o táxi"],[null,"gezocht","looked for (from *zoeken*)","procurado (de *zoeken*)"],[null,"volgend weekend","next weekend","no próximo fim de semana"]]);

story('mail',{fr:7,nl:6},["Le mail au chef","De mail naar de baas","The email to the boss","O e-mail ao chefe"],[
["","Hier, Paulo a écrit un mail à Ana.","Gisteren heeft Paulo een mail geschreven naar Ana.","Yesterday Paulo wrote an email to Ana.","Ontem o Paulo escreveu um e-mail à Ana."],
["Le mail","« Je suis fatigué. La réunion avec le chef est trop longue. Je vais dormir ! »","'Ik ben moe. De vergadering met de baas is te lang. Ik ga slapen!'","'I'm tired. The meeting with the boss is too long. I'm going to sleep!'","«Estou cansado. A reunião com o chefe é demasiado longa. Vou dormir!»"],
["","Mais Paulo a envoyé le mail au chef !","Maar Paulo heeft de mail naar de baas gestuurd!","But Paulo sent the email to the boss!","Mas o Paulo enviou o e-mail ao chefe!"],
["","Aujourd'hui, il arrive au bureau et il ne parle à personne.","Vandaag komt hij op kantoor en hij praat met niemand.","Today he arrives at the office and doesn't talk to anybody.","Hoje chega ao escritório e não fala com ninguém."],
["Ana","Paulo, le chef te cherche.","Paulo, de baas zoekt jou.","Paulo, the boss is looking for you.","Paulo, o chefe anda à tua procura."],
["Paulo","Oh non. Il a lu le mail. Qu'est-ce que je vais dire ?","O nee. Hij heeft de mail gelezen. Wat ga ik zeggen?","Oh no. He's read the email. What am I going to say?","Oh não. Ele leu o e-mail. O que vou dizer?"],
["","Paulo entre dans le bureau du chef.","Paulo gaat naar de baas.","Paulo goes to the boss.","O Paulo vai falar com o chefe."],
["Le chef","Paulo, j'ai lu ton mail. J'ai réfléchi.","Paulo, ik heb jouw mail gelezen. Ik moet iets zeggen.","Paulo, I've read your email. I have to say something.","Paulo, li o teu e-mail. Tenho de te dizer uma coisa."],
["Paulo","Pardon, chef. Je…","Sorry, baas. Ik…","Sorry, boss. I…","Desculpe, chefe. Eu…"],
["Le chef","Moi aussi, je suis fatigué. Les réunions sont trop longues !","Ik ben ook moe. De vergaderingen zijn te lang!","I'm tired too. The meetings are too long!","Eu também estou cansado. As reuniões são demasiado longas!"],
["Le chef","Demain, la réunion va être courte : dix minutes. Et après, nous allons boire un café.","Morgen is de vergadering kort: tien minuten. En daarna gaan wij koffie drinken.","Tomorrow the meeting will be short: ten minutes. And afterwards we're going for a coffee.","Amanhã a reunião vai ser curta: dez minutos. E depois vamos beber um café."]],[
["À qui est-ce que Paulo a envoyé le mail ?","Naar wie heeft Paulo de mail gestuurd?","Who did Paulo send the email to?","A quem enviou o Paulo o e-mail?",[["au chef","naar de baas"],["à Ana","naar Ana"],["à personne","naar niemand"]],2],
["Comment sont les réunions ?","Hoe zijn de vergaderingen?","What are the meetings like?","Como são as reuniões?",[["trop longues","te lang"],["intéressantes","interessant"],["trop petites","te klein"]],9],
["Qu'est-ce qu'ils vont boire demain ?","Wat gaan ze morgen drinken?","What are they going to drink tomorrow?","O que vão beber amanhã?",[["un café","koffie"],["une bière","bier"],["un thé","thee"]],10],
["Quand est-ce que Paulo a écrit le mail ?","Wanneer heeft Paulo de mail geschreven?","When did Paulo write the email?","Quando escreveu o Paulo o e-mail?",[["hier","gisteren"],["aujourd'hui","vandaag"],["la semaine passée","vorige week"]],0],
["Combien de minutes va durer la réunion ?","Hoeveel minuten is de vergadering morgen?","How many minutes will the meeting last?","Quantos minutos vai durar a reunião?",[["dix","tien"],["vingt","twintig"],["cinq","vijf"]],10]], [["il a envoyé",null,"he sent","enviou"],[null,"hij heeft geschreven","he wrote (from *schrijven*)","escreveu (de *schrijven*)"],[null,"hij heeft gestuurd","he sent","enviou"],["court, courte",null,"short","curto, curta"]]);

story('demenager',{fr:7,nl:6},["Le nouveau kot","Het nieuwe kot","The new student room","O quarto de estudante novo"],[
["","Lundi, Lara va commencer l'école à Louvain. Elle va habiter dans un kot.","Maandag gaat Lara naar school in Leuven. Zij gaat op kot.","On Monday Lara is starting school in Leuven. She's going to live in a student room.","Na segunda-feira a Lara começa a escola em Lovaina. Vai viver num quarto de estudante."],
["","Samedi, son père et sa mère ont aidé Lara. Ils sont arrivés tôt.","Zaterdag hebben haar vader en haar moeder geholpen. Ze zijn vroeg aangekomen.","On Saturday her father and mother helped. They arrived early.","No sábado o pai e a mãe ajudaram. Chegaram cedo."],
["Le père","La chambre est petite ! Où vas-tu mettre tes livres ?","De kamer is klein! Waar ga jij jouw boeken zetten?","The room is small! Where are you going to put your books?","O quarto é pequeno! Onde vais pôr os livros?"],
["Lara","Sous le lit. C'est facile.","Onder het bed. Dat is makkelijk.","Under the bed. It's easy.","Debaixo da cama. É fácil."],
["","La mère a mis de la soupe, du pain et du fromage dans le frigo.","De moeder heeft soep, brood en kaas in de koelkast gezet.","Her mother put soup, bread and cheese in the fridge.","A mãe pôs sopa, pão e queijo no frigorífico."],
["La mère","Tu vas téléphoner tous les jours ?","Ga jij elke dag bellen?","Are you going to call every day?","Vais telefonar todos os dias?"],
["Lara","Maman ! Je vais rentrer vendredi !","Mama! Ik kom vrijdag naar huis!","Mum! I'm coming home on Friday!","Mãe! Volto para casa na sexta-feira!"],
["","À six heures, les parents sont partis. Maintenant, la chambre est très calme.","Om zes uur zijn haar ouders vertrokken. Nu is de kamer heel rustig.","At six her parents left. Now the room is very quiet.","Às seis os pais foram-se embora. Agora o quarto está muito calmo."],
["","Lara a mangé sa soupe. Elle a regardé son gsm.","Lara heeft haar soep gegeten. Zij heeft naar haar gsm gekeken.","Lara ate her soup. She looked at her mobile.","A Lara comeu a sopa. Olhou para o telemóvel."],
["","Après, elle a téléphoné à sa mère.","Daarna heeft zij naar haar moeder gebeld.","Then she called her mother.","Depois telefonou à mãe."],
["Lara","Maman ? Tu peux venir demain ? Il n'y a plus de soupe !","Mama? Kun jij morgen komen? Er is geen soep meer!","Mum? Can you come tomorrow? There's no more soup!","Mãe? Podes vir amanhã? Já não há sopa!"]],[
["Où va habiter Lara ?","Waar gaat Lara wonen?","Where is Lara going to live?","Onde vai morar a Lara?",[["dans un kot","op kot"],["chez ses parents","bij haar ouders"],["à l'hôtel","in een hotel"]],0],
["Où est-ce qu'elle va mettre ses livres ?","Waar gaat zij haar boeken zetten?","Where is she going to put her books?","Onde vai pôr os livros?",[["sous le lit","onder het bed"],["sur la table","op de tafel"],["dans le frigo","in de koelkast"]],3],
["À qui est-ce que Lara téléphone ?","Naar wie belt Lara?","Who does Lara call?","A quem telefona a Lara?",[["à sa mère","naar haar moeder"],["à son père","naar haar vader"],["à un ami","naar een vriend"]],9],
["Quand va-t-elle rentrer ?","Wanneer komt zij terug?","When is she coming back?","Quando volta?",[["vendredi","vrijdag"],["samedi","zaterdag"],["demain","morgen"]],6],
["Qu'est-ce qu'elle a mangé ?","Wat heeft zij gegeten?","What did she eat?","O que comeu?",[["de la soupe","soep"],["du fromage","kaas"],["une gaufre","een wafel"]],8]], [[null,"ze hebben geholpen","they helped (from *helpen*)","ajudaram (de *helpen*)"],[null,"ze zijn vertrokken","they left (from *vertrekken*)","partiram (de *vertrekken*)"],[null,"zij heeft gekeken","she looked (from *kijken*)","olhou (de *kijken*)"],[null,"zij heeft gebeld","she called (from *bellen*)","telefonou (de *bellen*)"],["maman","mama","Mum","mãe"]]);

/* ───── Going further ───── */
story('petit',{fr:8,nl:7},["Quand j'étais petit","Toen ik klein was","When I was little","Quando eu era pequeno"],[
["","Dimanche, Paulo et Lara marchent sur la plage. Paulo parle du Portugal.","Op zondag wandelen Paulo en Lara aan zee. Paulo praat over Portugal.","On Sunday Paulo and Lara are walking by the sea. Paulo talks about Portugal.","No domingo o Paulo e a Lara passeiam à beira-mar. O Paulo fala de Portugal."],
["Paulo","Quand j'étais petit, j'habitais près de la mer.","Toen ik klein was, woonde ik aan zee.","When I was little, I lived by the sea.","Quando eu era pequeno, morava perto do mar."],
["Lara","Tu allais souvent à la plage ?","Was je vaak op het strand?","Were you often on the beach?","Ias muitas vezes à praia?"],
["Paulo","Tous les jours, après l'école. Je jouais au foot avec mon frère.","Elke dag, na school. Ik speelde voetbal met mijn broer.","Every day, after school. I played football with my brother.","Todos os dias, depois da escola. Jogava futebol com o meu irmão."],
["Paulo","Nous n'avions pas de télé, mais nous étions très contents.","Wij hadden geen tv, maar wij waren heel blij.","We had no TV, but we were very happy.","Não tínhamos televisão, mas éramos muito felizes."],
["Lara","Pas de télé ? Et pas de gsm ?","Geen tv? En geen gsm?","No TV? And no mobile?","Sem televisão? E sem telemóvel?"],
["Paulo","Non ! Ma mère était à la fenêtre.","Nee! Mijn moeder stond aan het raam.","No! My mother stood at the window.","Não! A minha mãe ficava à janela."],
["Lara","Et alors ?","En dan?","And then?","E depois?"],
["Paulo","Elle disait notre nom. Et toute la rue répondait !","Zij zei onze naam. En elke buurman antwoordde!","She called our names. And every neighbour answered!","Dizia os nossos nomes. E todos os vizinhos respondiam!"],
["","Lara regarde son gsm. Elle le met dans son sac.","Lara kijkt naar haar gsm. Zij stopt haar gsm in haar tas.","Lara looks at her mobile. She puts it in her bag.","A Lara olha para o telemóvel. Guarda-o na mala."],
["Lara","Papa, on joue au foot maintenant ?","Papa, spelen wij nu voetbal?","Dad, shall we play football now?","Pai, jogamos futebol agora?"]],[
["Où habitait Paulo ?","Waar woonde Paulo?","Where did Paulo live?","Onde morava o Paulo?",[["près de la mer","aan zee"],["à Bruxelles","in Brussel"],["près d'une gare","bij een station"]],1],
["Avec qui est-ce qu'il jouait ?","Met wie speelde hij?","Who did he play with?","Com quem jogava?",[["avec son frère","met zijn broer"],["avec sa sœur","met zijn zus"],["avec le voisin","met de buurman"]],3],
["Qu'est-ce qu'ils n'avaient pas ?","Wat hadden ze niet?","What didn't they have?","O que não tinham?",[["une télé","een tv"],["une maison","een huis"],["une école","een school"]],4],
["Quand allait-il à la plage ?","Wanneer ging hij naar het strand?","When did he go to the beach?","Quando ia à praia?",[["après l'école","na school"],["le dimanche","op zondag"],["en hiver","in de winter"]],3],
["Où est-ce que Lara met son gsm ?","Waar stopt Lara haar gsm?","Where does Lara put her mobile?","Onde guarda a Lara o telemóvel?",[["dans son sac","in haar tas"],["sur la plage","op het strand"],["chez elle","thuis"]],9]], [["papa","papa","Dad","pai"],["nous avions",null,"we had","tínhamos"],["elle disait",null,"she said, she used to say","dizia"],[null,"hij speelde","he played","jogava, brincava"],[null,"zij stond","she stood","estava de pé"],[null,"zij zei","she said","dizia, disse"],[null,"hij antwoordde","he answered","respondia, respondeu"]]);

story('deux',{fr:8,nl:7},["Grand ou petit ?","Groot of klein?","Big or small?","Grande ou pequeno?"],[
["","Ana et Marc cherchent un appartement ensemble. Ils ont visité deux appartements.","Ana en Marc zoeken samen een appartement. Ze hebben twee appartementen gezien.","Ana and Marc are looking for a flat together. They've seen two flats.","A Ana e o Marc procuram juntos um apartamento. Já viram dois."],
["Ana","Le premier est plus grand que le deuxième, et il a un jardin.","Het eerste is groter dan het tweede, en het heeft een tuin.","The first one is bigger than the second, and it has a garden.","O primeiro é maior do que o segundo, e tem jardim."],
["Marc","Oui, mais le loyer est plus cher. Le deuxième est moins cher et plus calme.","Ja, maar de huur is duurder. Het tweede is goedkoper en rustiger.","Yes, but the rent is higher. The second is cheaper and quieter.","Sim, mas a renda é mais cara. O segundo é mais barato e mais calmo."],
["Ana","Si nous prenons le deuxième, où va dormir mon chien ?","Als wij het tweede nemen, waar gaat mijn hond slapen?","If we take the second one, where will my dog sleep?","Se ficarmos com o segundo, onde vai dormir o meu cão?"],
["Marc","Dans la cuisine ! Elle est aussi grande que la chambre.","In de keuken! De keuken is zo groot als de slaapkamer.","In the kitchen! The kitchen is as big as the bedroom.","Na cozinha! É tão grande como o quarto."],
["Ana","Et si ma mère vient ?","En als mijn moeder komt?","And if my mother comes?","E se a minha mãe vier?"],
["","Marc réfléchit. La mère d'Ana vient souvent, et elle reste deux semaines.","Marc denkt. De moeder van Ana komt vaak, en zij blijft twee weken.","Marc thinks. Ana's mother comes often, and she stays for two weeks.","O Marc pensa. A mãe da Ana vem muitas vezes, e fica duas semanas."],
["Marc","Si ta mère vient, elle peut dormir à l'hôtel.","Als jouw moeder komt, kan zij in een hotel slapen.","If your mother comes, she can sleep at a hotel.","Se a tua mãe vier, pode dormir num hotel."],
["","Ana ne dit rien. Elle regarde Marc. Le chien regarde aussi Marc.","Ana zegt niets. Zij kijkt naar Marc. De hond kijkt ook naar Marc.","Ana says nothing. She looks at Marc. The dog looks at Marc too.","A Ana não diz nada. Olha para o Marc. O cão também olha para o Marc."],
["Marc","Bon… Nous prenons le premier !","Goed… Wij nemen het eerste!","All right… We'll take the first one!","Está bem… Ficamos com o primeiro!"]],[
["Combien d'appartements ont-ils visités ?","Hoeveel appartementen hebben ze gezien?","How many flats have they seen?","Quantos apartamentos viram?",[["deux","twee"],["trois","drie"],["un","een"]],0],
["Comment est le deuxième appartement ?","Hoe is het tweede appartement?","What is the second flat like?","Como é o segundo apartamento?",[["moins cher","goedkoper"],["plus grand","groter"],["plus cher","duurder"]],2],
["Quel appartement est-ce qu'ils prennent ?","Welk appartement nemen ze?","Which flat do they take?","Com que apartamento ficam?",[["le premier","het eerste"],["le deuxième","het tweede"],["l'hôtel","het hotel"]],9],
["Qui vient souvent ?","Wie komt er vaak?","Who often comes?","Quem vem muitas vezes?",[["la mère d'Ana","de moeder van Ana"],["le frère de Marc","de broer van Marc"],["la voisine","de buurvrouw"]],6],
["Qu'est-ce que le premier appartement a ?","Wat heeft het eerste appartement?","What does the first flat have?","O que tem o primeiro apartamento?",[["un jardin","een tuin"],["une piscine","een zwembad"],["un balcon","een balkon"]],1]]);

story('loterie',{fr:8,nl:7},["Si j'étais riche","Als ik rijk was","If I were rich","Se eu fosse rico"],[
["","Le midi, Rita, Paulo et Marc mangent ensemble au bureau.","Om twaalf uur eten Rita, Paulo en Marc samen op kantoor.","At twelve Rita, Paulo and Marc eat together at the office.","Ao meio-dia a Rita, o Paulo e o Marc comem juntos no escritório."],
["Rita","J'ai acheté un billet de loto. Si je gagne, je vais avoir un million !","Ik heb een lotje gekocht. Als ik win, heb ik een miljoen!","I've bought a lottery ticket. If I win, I'll have a million!","Comprei um bilhete da lotaria. Se ganhar, fico com um milhão!"],
["Marc","Qu'est-ce que tu vas faire avec un million ?","Wat ga jij doen met een miljoen?","What are you going to do with a million?","O que vais fazer com um milhão?"],
["Rita","Je voudrais acheter une maison près de la mer. Elle va être plus grande que le bureau !","Ik zou een huis kopen aan zee. Groter dan het kantoor!","I'd buy a house by the sea. Bigger than the office!","Comprava uma casa perto do mar. Maior do que o escritório!"],
["Paulo","Et moi ? Je suis ton ami !","En ik? Ik ben jouw vriend!","And me? I'm your friend!","E eu? Sou teu amigo!"],
["Rita","Toi, je te donne un vélo. Ton vieux vélo est trop petit.","Jou geef ik een fiets. Jouw oude fiets is te klein.","I'll give you a bike. Your old bike is too small.","A ti dou-te uma bicicleta. A tua bicicleta velha é demasiado pequena."],
["Marc","Et tu vas encore travailler ici ?","En ga jij hier nog werken?","And will you still work here?","E ainda vais trabalhar aqui?"],
["Rita","Oui, parce que j'aime bien mes collègues. Mais je vais arriver à midi !","Ja, omdat ik mijn collega's leuk vind. Maar ik kom om twaalf uur!","Yes, because I like my colleagues. But I'll come at twelve!","Sim, porque gosto dos meus colegas. Mas chego ao meio-dia!"],
["","Le soir, Rita regarde les numéros à la télé. Elle a un numéro… deux numéros… trois !","In de avond kijkt Rita naar de nummers op tv. Zij heeft een nummer… twee nummers… drie!","In the evening Rita looks at the numbers on TV. She has one number… two numbers… three!","À noite a Rita vê os números na televisão. Tem um número… dois números… três!"],
["","Jeudi, elle arrive au bureau avec trois cafés.","Donderdag komt zij op kantoor met drie koffies.","On Thursday she comes to the office with three coffees.","Na quinta-feira chega ao escritório com três cafés."],
["Rita","J'ai gagné dix euros ! Les cafés sont pour vous.","Ik heb tien euro! De koffies zijn voor jullie.","I've got ten euros! The coffees are for you.","Ganhei dez euros! Os cafés são para vocês."]],[
["Qu'est-ce que Rita a acheté ?","Wat heeft Rita gekocht?","What has Rita bought?","O que comprou a Rita?",[["un billet de loto","een lotje"],["une maison","een huis"],["un vélo","een fiets"]],1],
["Où est la maison de ses rêves ?","Waar is het huis dat zij wil?","Where is the house she wants?","Onde fica a casa que ela quer?",[["près de la mer","aan zee"],["à Bruxelles","in Brussel"],["près du bureau","bij het kantoor"]],3],
["Combien a-t-elle gagné ?","Hoeveel heeft zij gewonnen?","How much did she win?","Quanto ganhou?",[["dix euros","tien euro"],["un million","een miljoen"],["cent euros","honderd euro"]],10],
["Qu'est-ce que Paulo va recevoir ?","Wat krijgt Paulo?","What will Paulo get?","O que vai receber o Paulo?",[["un vélo","een fiets"],["une voiture","een auto"],["un café","een koffie"]],5],
["À quelle heure veut-elle arriver au travail ?","Hoe laat wil zij op het werk komen?","What time does she want to come to work?","A que horas quer chegar ao trabalho?",[["à midi","om twaalf uur"],["à neuf heures","om negen uur"],["à six heures","om zes uur"]],7]], [["riche","rijk","rich","rico"],["gagner","winnen (ik win)","to win","ganhar"],["un billet de loto","een lotje","a lottery ticket","um bilhete da lotaria"],["un million","een miljoen","a million","um milhão"],[null,"ik heb gekocht","I bought (from *kopen*)","comprei (de *kopen*)"]]);
