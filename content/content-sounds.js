// Sound training: hear a sound, repeat it, then tell two similar words apart ("which one do you hear?").
// sounds(lang, id, stage, title, [en, pt], tips, pairs, say)
//   tip: [label, en, pt, [[word, en, pt], …]]   pair: [[word, en, pt], [word, en, pt]]   say: [[sentence, en, pt], …]
// The words are only for the ear: they are shown with their meaning and need not be taught before.
const SOUNDS = {fr:[], nl:[]};
const sounds = (l, id, st, t, m, tips, pairs, say) => SOUNDS[l].push({id:`${l}-s-${id}`, st, t, m, tips, pairs, say});

/* ───── French ───── */
sounds('fr','u',0,"u, ou, eu",["three sounds that change the word","três sons que mudam a palavra"],[
 ["u","Say *ee* and round your lips as if to whistle.","Diz *i* e arredonda os lábios como para assobiar.",[["tu","you","tu"],["rue","street","rua"],["salut","hi","olá"]]],
 ["ou","Like *oo* in \"food\".","Como o *u* de «tudo».",[["vous","you","o senhor"],["où","where","onde"],["bonjour","hello","bom dia"]]],
 ["eu","Say *ay* as in \"day\" with rounded lips, without the *y* at the end.","Diz *ê* com os lábios arredondados.",[["deux","two","dois"],["monsieur","sir","senhor"],["peu","little","pouco"]]]],[
 [["tu","you","tu"],["tout","all","tudo"]],[["rue","street","rua"],["roue","wheel","roda"]],[["vu","seen","visto"],["vous","you","o senhor"]],[["dessus","on top","em cima"],["dessous","underneath","em baixo"]],[["pu","could","podido"],["peu","little","pouco"]],[["deux","two","dois"],["doux","soft","suave"]]],
 [["Salut ! Tu vas bien ?","Hi! Are you well?","Olá! Estás bem?"],["Vous habitez où ?","Where do you live?","Onde mora?"]]);

sounds('fr','nasal',1,"un, an, on, in",["sounds through the nose","sons pelo nariz"],[
 ["an, en","Open mouth, air through the nose. The *n* itself is not heard.","Boca aberta, ar pelo nariz, entre *ã* e *õ*. O *n* não se ouve.",[["cent","hundred","cem"],["enfant","child","criança"],["France","France","França"]]],
 ["on","Rounded lips, like *oh* through the nose.","Lábios arredondados, como *õ*.",[["bon","good","bom"],["maison","house","casa"],["nom","name","nome"]]],
 ["in, ain","Smile a little, like *a* in \"cat\" through the nose.","Sorri um pouco: entre *ẽ* e *ã*.",[["vin","wine","vinho"],["pain","bread","pão"],["matin","morning","manhã"]]]],[
 [["vent","wind","vento"],["vin","wine","vinho"]],[["bon","good","bom"],["banc","bench","banco"]],[["cent","hundred","cem"],["son","his, sound","dele, som"]],[["pain","bread","pão"],["pont","bridge","ponte"]],[["temps","time","tempo"],["ton","your","teu"]],[["main","hand","mão"],["mon","my","meu"]]],
 [["Un bon pain et du vin.","A good loaf and some wine.","Um bom pão e vinho."],["Mon enfant est à la maison.","My child is at home.","O meu filho está em casa."]]);

sounds('fr','muettes',2,"Les lettres muettes",["silent letters and linked words","letras mudas e palavras ligadas"],[
 ["… s, t, d, x","The last consonant is usually silent.","A última consoante quase nunca se lê.",[["petit","small","pequeno"],["grand","big","grande"],["prix","price","preço"]]],
 ["… e","A final *e* is silent, but the consonant before it is heard.","O *e* final não se lê, mas ouve-se a consoante antes dele.",[["petite","small (f.)","pequena"],["grande","big (f.)","grande"],["porte","door","porta"]]],
 ["les‿amis","Before a vowel, the silent *s* comes back and sounds like *z*.","Antes de vogal, o *s* mudo volta e soa como *z*.",[["les amis","the friends","os amigos"],["vous avez","you have","o senhor tem"],["deux heures","two o'clock","duas horas"]]]],[
 [["petit","small (m.)","pequeno"],["petite","small (f.)","pequena"]],[["grand","big (m.)","grande (m.)"],["grande","big (f.)","grande (f.)"]],[["vert","green (m.)","verde (m.)"],["verte","green (f.)","verde (f.)"]],[["ils ont","they have","eles têm"],["ils sont","they are","eles são"]],[["français","French (m.)","francês"],["française","French (f.)","francesa"]],[["deux ans","two years","dois anos"],["deux cents","two hundred","duzentos"]]],
 [["Les enfants ont deux ans.","The children are two.","As crianças têm dois anos."],["Vous avez un petit appartement ?","Do you have a small flat?","Tem um apartamento pequeno?"]]);

sounds('fr','e',3,"é, è, e",["three kinds of e, and the r","três tipos de e, e o r"],[
 ["é, er, ez","A closed sound: lips in a smile.","Um *ê* fechado: lábios em sorriso.",[["café","coffee","café"],["parler","to speak","falar"],["chez","at the home of","em casa de"]]],
 ["è, ê, ai","An open sound, like *e* in \"bed\".","Um *é* aberto.",[["mère","mother","mãe"],["lait","milk","leite"],["tête","head","cabeça"]]],
 ["e","Very short, with rounded lips. Often it disappears.","Muito curto, com os lábios arredondados. Muitas vezes desaparece.",[["le","the","o"],["demain","tomorrow","amanhã"],["petit","small","pequeno"]]],
 ["r","Made at the back of the throat, very softly.","Faz-se no fundo da garganta, muito suave, como o *rr* de Lisboa.",[["rue","street","rua"],["merci","thank you","obrigado"],["trois","three","três"]]]],[
 [["le","the (one)","o"],["les","the (several)","os"]],[["je","I","eu"],["j'ai","I have","tenho"]],[["ce","this","este"],["ces","these","estes"]],[["parlé","spoken","falado"],["parlait","was speaking","falava"]],[["pré","meadow","prado"],["prêt","ready","pronto"]],[["de","of","de"],["des","some","uns"]]],
 [["Je prends le café, merci.","I'll have the coffee, thanks.","Fico com o café, obrigado."],["Ma mère est très fatiguée.","My mother is very tired.","A minha mãe está muito cansada."]]);

/* ───── Dutch ───── */
sounds('nl','g',0,"g, ch, h",["the famous Flemish g","o famoso g da Flandres"],[
 ["g, ch","A soft breath at the back of the mouth. In Flanders it is gentle, never hard.","Um sopro suave no fundo da boca. Na Flandres é doce, nunca duro.",[["goed","good","bom"],["dag","day, hello","dia, olá"],["acht","eight","oito"]]],
 ["h","A real breath of air, as in \"house\".","Uma expiração a sério, como em inglês *house*. Nunca é mudo.",[["huis","house","casa"],["hallo","hello","olá"],["hoe","how","como"]]],
 ["sch","*S* followed by the soft *ch*.","*S* seguido do *ch* suave.",[["school","school","escola"],["schoen","shoe","sapato"],["schrijven","to write","escrever"]]]],[
 [["goed","good","bom"],["hoed","hat","chapéu"]],[["gaan","to go","ir"],["haan","rooster","galo"]],[["geel","yellow","amarelo"],["heel","very, whole","muito, inteiro"]],[["nacht","night","noite"],["nat","wet","molhado"]],[["licht","light","luz"],["lift","lift","elevador"]],[["hier","here","aqui"],["gier","vulture","abutre"]]],
 [["Goeiedag! Hoe gaat het?","Hello! How are you?","Bom dia! Como está?"],["Het huis is heel groot.","The house is very big.","A casa é muito grande."]]);

sounds('nl','klinkers',1,"uu, oe, eu, ui",["four sounds with round lips","quatro sons com os lábios redondos"],[
 ["uu, u","Say *ee* and round your lips as if to whistle.","Diz *i* e arredonda os lábios como para assobiar.",[["uur","hour","hora"],["nu","now","agora"],["buurt","neighbourhood","bairro"]]],
 ["oe","Like *oo* in \"food\".","Como o *u* de «tudo».",[["goed","good","bom"],["boek","book","livro"],["moe","tired","cansado"]]],
 ["eu","Say *ay* as in \"day\" with rounded lips, without the *y* at the end.","Diz *ê* com os lábios arredondados.",[["deur","door","porta"],["leuk","fun","divertido"],["keuken","kitchen","cozinha"]]],
 ["ui","Start with *a*, then close and round the lips.","Começa em *a* e fecha arredondando os lábios.",[["huis","house","casa"],["uit","out, from","de, fora"],["buiten","outside","lá fora"]]]],[
 [["huis","house","casa"],["hoes","cover","capa"]],[["buur","neighbour","vizinho"],["boer","farmer","agricultor"]],[["deur","door","porta"],["duur","expensive","caro"]],[["muis","mouse","rato"],["mus","sparrow","pardal"]],[["reus","giant","gigante"],["ruis","noise (of a radio)","ruído"]],[["vuur","fire","fogo"],["voer","animal feed","ração"]]],
 [["De deur van het huis is duur.","The door of the house is expensive.","A porta da casa é cara."],["Het boek is leuk.","The book is fun.","O livro é divertido."]]);

sounds('nl','lang',2,"man, maan",["long and short vowels","vogais longas e curtas"],[
 ["a, e, i, o, u","Short: one quick sound.","Curta: um som rápido.",[["man","man","homem"],["bed","bed","cama"],["bus","bus","autocarro"]]],
 ["aa, ee, oo, uu","Long: hold the sound twice as long.","Longa: segura o som o dobro do tempo.",[["naam","name","nome"],["twee","two","dois"],["brood","bread","pão"]]],
 ["ij, ei","These two sound the same: between *ay* and *eye*.","Estes dois soam igual: entre *éi* e *ái*.",[["mijn","my","meu"],["klein","small","pequeno"],["tijd","time","tempo"]]]],[
 [["man","man","homem"],["maan","moon","lua"]],[["bom","bomb","bomba"],["boom","tree","árvore"]],[["tak","branch","ramo"],["taak","task","tarefa"]],[["spel","game","jogo"],["speel","(I) play","(eu) brinco"]],[["mijn","my","meu"],["min","minus","menos"]],[["zon","sun","sol"],["zoon","son","filho"]]],
 [["Mijn zoon eet brood.","My son is eating bread.","O meu filho come pão."],["De man heeft geen tijd.","The man has no time.","O homem não tem tempo."]]);

sounds('nl','w',3,"w, v, f",["soft w, and swallowed endings","w suave e finais engolidos"],[
 ["w","In Flanders, *w* is made with both lips, almost like English *w*.","Na Flandres, o *w* faz-se com os dois lábios, quase como o *w* inglês.",[["water","water","água"],["wat","what","o quê"],["werken","to work","trabalhar"]]],
 ["v, f","*V* is almost as hard as *f*.","O *v* é quase tão duro como o *f*.",[["vader","father","pai"],["vier","four","quatro"],["fiets","bike","bicicleta"]]],
 ["… en","At the end, *‑en* sounds like a short *uh*: the *n* is often not heard.","No fim, *‑en* soa como um *e* mudo: o *n* muitas vezes não se ouve.",[["eten","to eat","comer"],["zeven","seven","sete"],["lopen","to run","correr"]]],
 ["… d, b","At the end of a word, *d* sounds like *t* and *b* like *p*.","No fim da palavra, *d* soa como *t* e *b* como *p*.",[["goed","good","bom"],["ik heb","I have","tenho"],["hond","dog","cão"]]]],[
 [["wijn","wine","vinho"],["fijn","nice","bom, agradável"]],[["wet","law","lei"],["vet","fat","gordura"]],[["weer","weather, again","tempo, outra vez"],["veer","feather","pena"]],[["wier","seaweed","alga"],["vier","four","quatro"]],[["waar","where","onde"],["vaar","sail","navego"]],[["wel","indeed","sim"],["vel","skin, sheet","pele, folha"]]],
 [["Waar werkt uw vader?","Where does your father work?","Onde trabalha o seu pai?"],["Wij willen water en wijn.","We want water and wine.","Queremos água e vinho."]]);
