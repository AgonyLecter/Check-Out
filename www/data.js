// CHECK-OUT — testi, notti, ospiti, regole. Creato da AgonyApp.

// ospiti: chi arriva il pomeriggio prima di ogni notte (la notte stessa vengono mangiati, salvo avvisi)
export const GUESTS = [
  { id:'luca_sara', nome:'Luca e Sara', tipo:'Coppia in luna di miele', stanza:'camera1', n:2,
    rec:'Posto da sogno, silenzio assoluto. La padrona di casa non l\'abbiamo mai vista ma ci ha lasciato i biscotti. Torneremo sicuramente!',
    oggetti:[ { k:'phone', t:'Telefono di Sara', d:'Ultimo messaggio inviato alle 00:07 a "Mamma":\n"c\'è qualcuno che canta in corridoio. Luca dice che è la radio dei vicini ma qui non ci sono vicini"' } ] },
  { id:'davide', nome:'Davide R.', tipo:'Influencer di viaggi', stanza:'camera2', n:1,
    rec:'Villa super instagrammabile!! Luce perfetta, arredi vintage originali. Unico neo: il wifi non arriva al primo piano. 5 stelle comunque!!',
    oggetti:[ { k:'camera', t:'Fotocamera di Davide', d:'Ultima foto: il corridoio del primo piano, buio. In fondo, una figura altissima con un grembiule. Data: oggi, 00:11.' } ] },
  { id:'marco_ivo', nome:'Marco e Ivo', tipo:'Amici in viaggio', stanza:'camera1', n:2,
    rec:'Ottimo rapporto qualità/prezzo. Letti comodi, pulizia impeccabile. Strano odore di candeggina ma meglio così.',
    oggetti:[ { k:'diary', t:'Taccuino di Ivo', d:'"Marco russa. Non riesco a dormire. Qualcuno sta lavando i piatti al piano di sotto, alle tre di notte. Sento l\'acqua scorrere e una voce di donna che canticchia."' } ] },
  { id:'franco', nome:'Franco B.', tipo:'Uomo d\'affari stanco', stanza:'camera2', n:1,
    rec:'Tranquillità totale, finalmente ho dormito. Consiglio a chi vuole sparire per un po\'.',
    oggetti:[ { k:'wallet', t:'Portafoglio di Franco', d:'Dentro: una foto di due bambini, un biglietto da visita di uno studio legale, e una ricevuta dell\'affitto: "Villa Serena — saldo anticipato, NON RIMBORSABILE".' } ] },
];

// regole della casa: ink 'nero' = La Gestione, 'blu' = addetti precedenti, 'rosso' = la Signora (lucida)
export const RULES = [
  [ // notte 1
    { ink:'nero', t:'Il turno va dalle 00:00 alle 06:00. Prima delle 00:15 la porta della stanza di servizio resta chiusa.' },
    { ink:'nero', t:'Pulire TUTTO prima dell\'alba. Gli ospiti arrivano alle 15:00.' },
    { ink:'nero', t:'I resti vanno nei sacchi. I sacchi vanno nell\'inceneritore in cantina.' },
    { ink:'nero', t:'Non aprire la porta in fondo al corridoio del primo piano.' },
    { ink:'blu',  t:'Se senti canticchiare, nasconditi. Non guardarla.' },
    { ink:'blu',  t:'Lei sente tutto. Cammina piano.' },
  ],
  [ // notte 2
    { ink:'nero', t:'Le impronte sono sporco. Lo sporco non è tollerato.' },
    { ink:'nero', t:'Le telecamere servono alla sicurezza degli ospiti.' },
    { ink:'blu',  t:'Se pesti il sangue lei ti segue. Il naso ce l\'ha meglio dei cani.' },
    { ink:'blu',  t:'Sotto i letti non guarda mai.' },
    { ink:'rosso',t:'guarda sotto i letti' },
    { ink:'blu',  t:'Chiudi le porte dietro di te. Le apre, ma ci mette un po\'.' },
  ],
  [ // notte 3
    { ink:'nero', t:'È vietato comunicare con gli ospiti in qualsiasi forma.' },
    { ink:'nero', t:'Ogni infrazione verrà trattenuta dalla paga.' },
    { ink:'blu',  t:'Se ha fame non si ferma. Se ha mangiato, dorme in piedi.' },
    { ink:'blu',  t:'Il rossetto nella camera 1 scrive anche sugli specchi.' },
    { ink:'rosso',t:'non nasconderti due volte nello stesso posto' },
    { ink:'rosso',t:'io ricordo' },
  ],
];

// messaggi in segreteria (Marta), uno prima di ogni notte
export const VOICEMAIL = [
  [ 'Ciao tesoro, sono Marta, quella di prima. Ti hanno dato il mio posto, sono contenta.',
    'Qualche consiglio da collega: cammina piano, usa il mocio, e quando senti la canzoncina... beh, lo capirai.',
    'Il PC qui sotto ti dice tutto quello che serve. Le regole sono sul frigo. Buon primo turno.' ],
  [ 'Ciao tesoro. La Gestione dice che sei stato bravo. Io lo sapevo.',
    'Stanotte stai attento al sangue sotto le scarpe. Lei ha un naso... non sai che naso.',
    'Ah, e non dare retta a tutto quello che c\'è scritto sul frigo. Non l\'ho scritto tutto io.' ],
  [ 'Tesoro... stanotte è importante.',
    'Se domani gli ospiti trovano qualcosa di strano e se ne vanno, lei avrà fame. Tanta fame.',
    'Non fare l\'eroe. Io l\'ho fatto una volta sola.' ],
];

// posta della Gestione (si accumula)
export const MAIL = [
  { da:'La Gestione', ogg:'Benvenuto a Villa Serena', n:0, t:'Gentile addetto,\n\nbenvenuto nel nostro staff notturno. Il suo compito è restituire la casa allo stato originale entro le 06:00.\n\nLa paga di 400 € a notte è al netto delle trattenute per eventuali mancanze. Gli attrezzi aggiuntivi si acquistano dal fornitore convenzionato su questo terminale.\n\nLe ricordiamo che il contratto ha durata di sette notti e non è recedibile.\n\nCordiali saluti,\nLa Gestione' },
  { da:'La Gestione', ogg:'Valutazione prima notte', n:1, t:'Gentile addetto,\n\nabbiamo ricevuto la sua prima valutazione. La invitiamo a non toccare gli effetti personali degli ospiti: verranno ritirati da noi.\n\nPer qualsiasi dubbio può lasciare un messaggio in segreteria. Qualcuno lo ascolterà.\n\nLa Gestione' },
  { da:'Soggiorni d\'Incanto', ogg:'Nuova recensione ★★★★★ per Villa Serena', n:1, t:'Congratulazioni! Villa Serena ha ricevuto una nuova recensione a 5 stelle. Il tuo punteggio medio è 5,0 su 312 recensioni.\n\nContinua così!' },
  { da:'La Gestione', ogg:'Telecamere', n:2, t:'Gentile addetto,\n\nle telecamere della villa sono state collegate al terminale per la sua sicurezza. La preghiamo di non coprirle.\n\nLe ricordiamo che anche le telecamere vedono lei.\n\nLa Gestione' },
  { da:'mittente sconosciuto', ogg:'(nessun oggetto)', n:2, t:'se leggi questo sei il numero 48.\nio ero il 46. il 47 è marta.\nla mamma non è cattiva. ha solo fame.\nquelli là fuori nella casetta sono peggio.\nil codice è la data sul quadro della sala da pranzo' },
  { da:'La Gestione', ogg:'Ultimo avviso', n:3, t:'Gentile addetto,\n\nci è stato segnalato un comportamento non conforme. La invitiamo a ricordare che la Signora ha bisogno di mangiare, e che lei è l\'unica altra persona in casa dopo il tramonto.\n\nLa Gestione' },
];

// recensioni vecchie (già presenti sul sito)
export const OLD_REVIEWS = [
  { nome:'Giulia M.', data:'marzo', t:'Casa bellissima, arredata con gusto. Ci siamo sentiti come in famiglia. Mia sorella è voluta restare un\'altra notte.' },
  { nome:'Thomas K.', data:'febbraio', t:'Wonderful villa, very quiet. The owner sings beautifully at night.' },
  { nome:'Alessio e Pietro', data:'gennaio', t:'Pulizia da 10 e lode. Sembrava che nessuno ci avesse mai dormito.' },
];

// oggetti di lore sparsi nella casa (ritrovabili). night = da quale notte compaiono
export const LORE = [
  { id:'foto1', night:0, room:'pranzo', t:'Quadro della sala da pranzo', d:'Un ritratto di famiglia: una donna altissima e magra con i capelli raccolti, tre bambini. Sulla cornice: "Famiglia Serena — 14 agosto 1974".' },
  { id:'diario46', night:0, room:'ripostiglio', t:'Diario dell\'addetto #46', d:'"Quarta notte. Ho capito perché pagano così tanto. Non è per pulire. È per stare qui mentre lei mangia, così non esce a cercare altro. Siamo la sua alternativa."' },
  { id:'lettera', night:1, room:'studio', t:'Lettera mai spedita', d:'"Figli miei, so cosa state facendo con la casa. Non dovete darmi da mangiare. Lasciatemi morire di fame. Vi prego. — Mamma"\n\nSotto, un\'altra calligrafia: "Non possiamo, mamma. Ti vogliamo bene."' },
  { id:'contratto', night:1, room:'studio', t:'Contratto di Marta', d:'Contratto di prestazione, 7 notti. In fondo, a penna: "PROMOSSA — segreteria e reclutamento". La firma della Gestione è di tre persone diverse.' },
  { id:'ricetta', night:2, room:'cucina', t:'Quaderno delle ricette', d:'Ricette di famiglia degli anni \'70. L\'ultima pagina è scritta in rosso, a fatica: "non riesco più a smettere di avere fame. ho assaggiato. dio mio ho assaggiato"' },
  { id:'targhetta', night:2, room:'servizio', t:'Targhette dei dipendenti', d:'Una scatola piena di targhette identiche: "ADDETTO PULIZIE — VILLA SERENA". Ognuna ha un numero, dall\'1 al 47. La 48 è la tua. Ce n\'è già una con scritto 49.' },
];

// attrezzi acquistabili dal fornitore
export const SHOP = [
  { id:'scarpe', nome:'Scarpe di gomma', prezzo:300, perm:true, d:'Passi più silenziosi del 50%. Si indossano sempre.' },
  { id:'micro', nome:'Straccio in microfibra', prezzo:350, perm:true, d:'Pulisci il sangue il 40% più in fretta.' },
  { id:'feltrini', nome:'Feltrini per mobili', prezzo:250, perm:true, d:'Rimettere a posto i mobili fa la metà del rumore.' },
  { id:'aspira', nome:'Aspirapolvere', prezzo:450, d:'Pulisce tutto in un attimo. Fa un rumore infernale.' },
  { id:'spray', nome:'Spray neutralizzante', prezzo:200, d:'Cancella odori e impronte intorno a te. 4 usi a notte.' },
  { id:'sonaglio', nome:'Sonaglio da lanciare', prezzo:150, d:'Lancialo lontano: lei va a vedere. 3 a notte.' },
  { id:'torcia', nome:'Torcia a luce rossa', prezzo:400, d:'Luce rossa: lei la nota molto meno.' },
];

// configurazione delle notti (v1: 3 notti, il contratto completo è di 7)
export const NIGHTS = [
  { n:1, eaten:2, minutes:12, tasks:{ blood:6, remains:2, glass:1, furniture:2, bed:1, smell:0 }, guests:['luca_sara'], intro:'Notte 1' },
  { n:2, eaten:1, minutes:12, tasks:{ blood:8, remains:2, glass:2, furniture:2, bed:1, smell:2 }, guests:['davide'], intro:'Notte 2' },
  { n:3, eaten:2, minutes:12, tasks:{ blood:9, remains:3, glass:2, furniture:3, bed:2, smell:2 }, guests:['marco_ivo'], intro:'Notte 3' },
];

export const ROOM_NAMES = {
  hall:'Atrio', salotto:'Salotto', pranzo:'Sala da pranzo', scaleT:'Scale', cucina:'Cucina', dispensa:'Dispensa', bagnoT:'Bagno di servizio',
  corr1:'Corridoio', camera1:'Camera 1', bagno1:'Bagno grande', camera2:'Camera 2', scale1:'Scale', signora:'???', studio:'Studio',
  corrC:'Cantina', servizio:'Stanza di servizio', lavanderia:'Lavanderia', caldaia:'Inceneritore', ripostiglio:'Ripostiglio'
};
