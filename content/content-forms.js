// Interactive Belgian forms: read a short profile card and fill in an authentic French or Dutch form.
// form(id, {fr: stage, nl: stage}, [title fr, title nl, en, pt], [intro en, intro pt], card, fields)
//   card: [[label en, label pt, value (or [frVal, nlVal])], ...]
//   field: [label fr, label nl, meaning en, meaning pt, kind ('text'|'pick'),
//           opts ([frOpts, nlOpts] for 'pick', else null),
//           accept ([frAccepted[], nlAccepted[]]),
//           tip ([en, pt] or null)]
const FORMS = {fr:[], nl:[]};
const form = (id, at, t, intro, card, fields) => ['fr','nl'].forEach((l, k) => {
  if(at[l] == null) return;
  FORMS[l].push({
    id: `${l}-fm-${id}`, st: at[l], form: true, t: t[k], m: [t[2], t[3]], intro,
    card: card.map(c => [c[0], c[1], Array.isArray(c[2]) ? c[2][k] : c[2]]),
    fields: fields.map(f => ({
      lab: f[k], en: f[2], pt: f[3], kind: f[4],
      opts: f[5] ? f[5][k] : null,
      acc: f[6][k],
      tip: f[7] || null
    }))
  });
});

form('cours', {fr:6, nl:5},
 ["Formulaire d'inscription","Inschrijvingsformulier","Registration form","Formulário de inscrição"],
 ["You're signing up for a language course in Belgium. Read the profile card and fill in each field of the form.",
  "Vais inscrever-te num curso de línguas na Bélgica. Lê o cartão com os dados e preenche cada campo do formulário."],
 [
  ["First name","Nome próprio","Pedro"],
  ["Surname","Apelido","Costa"],
  ["Street & number","Rua e número",["Rue du Parc 18","Parkstraat 18"]],
  ["Postal code","Código postal",["1050","9000"]],
  ["City","Cidade",["Bruxelles","Gent"]],
  ["Mobile phone","Telemóvel","0472 34 56 78"],
  ["Level","Nível",["Beginner (A1)","Beginner (A1)"]]
 ],[
  ["Nom","Familienaam","surname (family name)","apelido","text",null,[["Costa"],["Costa"]],
   ["On Belgian forms, *Nom / Familienaam* is always your surname, never your first name.","Nos formulários belgas, *Nom / Familienaam* é sempre o apelido, nunca o nome próprio."]],
  ["Prénom","Voornaam","first name","nome próprio","text",null,[["Pedro"],["Pedro"]],null],
  ["Rue et numéro","Straat en nummer","street and house number","rua e número","text",null,[["Rue du Parc 18","Rue du Parc, 18"],["Parkstraat 18","Parkstraat, 18"]],null],
  ["Code postal","Postcode","postal code (4 digits in Belgium)","código postal (4 dígitos na Bélgica)","text",null,[["1050"],["9000"]],
   ["Belgian postal codes always have 4 digits (e.g. 1000–1299 Brussels, 9000 Ghent, 2000 Antwerp).","Os códigos postais na Bélgica têm sempre 4 dígitos (ex.: 1000–1299 Bruxelas, 9000 Gante, 2000 Antuérpia)."]],
  ["Ville","Stad","city / town","cidade","text",null,[["Bruxelles"],["Gent"]],null],
  ["Numéro de GSM","Gsm-nummer","mobile phone number","número de telemóvel","text",null,[["0472 34 56 78","0472345678"],["0472 34 56 78","0472345678"]],
   ["In Belgium, a mobile phone is *un GSM / een gsm*, and mobile numbers start with 04.","Na Bélgica, telemóvel diz-se *un GSM / een gsm*, e os números começam por 04."]],
  ["Niveau","Niveau","level","nível","pick",[["Débutant (A1)","Intermédiaire (B1)","Avancé (C1)"],["Beginner (A1)","Gevorderd (B1)","Hoog niveau (C1)"]],[["Débutant (A1)"],["Beginner (A1)"]],null]
 ]);

form('commune', {fr:9, nl:8},
 ["Inscription à la commune","Inschrijving bij de gemeente","Town hall registration form","Formulário de inscrição na câmara"],
 ["You just moved to Belgium and need to register at the town hall. Use the details on the card to complete the official form.",
  "Acabaste de mudar para a Bélgica e precisas de te inscrever na câmara municipal. Usa os dados do cartão para preencher o formulário oficial."],
 [
  ["First name","Nome próprio","Ana"],
  ["Surname","Apelido","Silva"],
  ["Date of birth","Data de nascimento","14/05/1992"],
  ["Place of birth","Local de nascimento","Porto"],
  ["Nationality","Nacionalidade",["Portuguese","Portugese"]],
  ["Marital status","Estado civil",["Married","Getrouwd"]],
  ["New address","Nova morada",["Rue de la Gare 12","Kerkstraat 12"]],
  ["Postal code & municipality","Código postal e município",["5000 Namur","9000 Gent"]],
  ["Reason for request","Motivo do pedido",["New address registration","Inschrijving nieuw adres"]]
 ],[
  ["Nom","Familienaam","surname (family name)","apelido","text",null,[["Silva"],["Silva"]],
   ["*Nom / Familienaam* = surname. It almost always comes before *Prénom / Voornaam*.","*Nom / Familienaam* = apelido. Vem quase sempre antes de *Prénom / Voornaam*."]],
  ["Prénom","Voornaam","first name","nome próprio","text",null,[["Ana"],["Ana"]],null],
  ["Date de naissance","Geboortedatum","date of birth (DD/MM/YYYY)","data de nascimento (DD/MM/AAAA)","text",null,[["14/05/1992","14-05-1992","14.05.1992","14 mai 1992"],["14/05/1992","14-05-1992","14.05.1992","14 mei 1992"]],null],
  ["Lieu de naissance","Geboorteplaats","place of birth (city)","local de nascimento (cidade)","text",null,[["Porto"],["Porto"]],null],
  ["Nationalité","Nationaliteit","nationality","nacionalidade","pick",[["Portugaise","Belge","Française"],["Portugese","Belgische","Nederlandse"]],[["Portugaise"],["Portugese"]],null],
  ["État civil","Burgerlijke staat","marital status","estado civil","pick",[["Célibataire","Marié(e)"],["Ongehuwd","Getrouwd"]],[["Marié(e)"],["Getrouwd"]],
   ["*État civil / Burgerlijke staat* asks whether you are single (*célibataire / ongehuwd*) or married (*marié / getrouwd*).","*État civil / Burgerlijke staat* pergunta se és solteiro (*célibataire / ongehuwd*) ou casado (*marié / getrouwd*)."]],
  ["Nouvelle adresse","Nieuw adres","new street address","nova morada (rua e número)","text",null,[["Rue de la Gare 12","Rue de la Gare, 12"],["Kerkstraat 12","Kerkstraat, 12"]],null],
  ["Code postal et commune","Postcode en gemeente","postal code and municipality","código postal e município","text",null,[["5000 Namur","5000, Namur"],["9000 Gent","9000, Gent"]],null],
  ["Motif de la demande","Reden van aanvraag","reason for the request","motivo do pedido","pick",[["Inscription nouvelle adresse","Perte de carte","Permis de conduire"],["Inschrijving nieuw adres","Verlies van kaart","Rijbewijs"]],[["Inscription nouvelle adresse"],["Inschrijving nieuw adres"]],null]
 ]);
