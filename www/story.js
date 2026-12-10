// CHECK-OUT — testi
export const INTRO = [
  { t: 'VILLA SERENA', s: 'Affitti brevi · 4,9 ★ · «Proprietaria molto presente»' },
  { t: 'Il lavoro', s: 'Sei l’addetto/a alle pulizie notturne. Ogni notte gli ospiti spariscono. Ogni mattina ne arrivano di nuovi.\nTu pulisci. Non fai domande.' },
  { t: 'La Signora', s: 'La proprietaria vive al piano di sopra. Di notte gira per casa canticchiando con il suo carillon.\nSe ti vede, sei il prossimo pasto.' },
  { t: 'Le regole', s: '• Pulisci il sangue e porta i resti nella caldaia.\n• Quando senti il carillon, lei è vicina: NASCONDITI.\n• Correre, strofinare e bruciare fa rumore.\n• Durante i tuoni non sente quasi niente.\n• Finito tutto, esci dalla porta di servizio prima dell’alba.' },
];
export const NIGHTS = [null,
  { title: 'Notte 1', guests: 'Luca e Sara · «Weekend romantico»', stains: 4, bodies: 1, rooms: ['cam1'], trail: ['corr'], start: 'caldaia', sig: 'tana', minutes: 9, tutorial: true,
    victims: [{ body: 'M', outfit: 'Male_Peasant', hair: 'Hair_SimpleParted', brows: 'Eyebrows_Regular', hairColor: 0x3a2412, room: 'cam1' }] },
  { title: 'Notte 2', guests: 'Davide · «Viaggio di lavoro» — e la sua collega', stains: 6, bodies: 2, rooms: ['cam2', 'bagno1'], trail: ['corr', 'atrio'], start: 'caldaia', sig: 'tana', minutes: 10,
    locked: { door: 'd_c2', key: 'cucina', keyName: 'chiave della Camera 2' },
    victims: [{ body: 'M', outfit: 'Male_Ranger', hair: 'Hair_Buzzed', brows: 'Eyebrows_Regular', hairColor: 0x1a1410, room: 'cam2' }, { body: 'F', outfit: 'Female_Ranger', hair: 'Hair_Buns', brows: 'Eyebrows_Female', hairColor: 0x8a5a2a, room: 'bagno1' }] },
  { title: 'Notte 3', guests: 'Marco, Ivo e il signor Franco · «Rimpatriata»', stains: 8, bodies: 3, rooms: ['salotto', 'pranzo', 'tana'], trail: ['atrio', 'corr', 'cucina'], start: 'caldaia', sig: 'cam3', minutes: 11,
    locked: { door: 'd_tana', key: 'cam1', keyName: 'chiave della camera della Signora' },
    victims: [{ body: 'M', outfit: 'Male_Peasant', hair: 'Hair_Beard', brows: 'Eyebrows_Regular', hairColor: 0x5a4a3a, room: 'salotto' }, { body: 'M', outfit: 'Male_Ranger', hair: 'Hair_SimpleParted', brows: 'Eyebrows_Regular', hairColor: 0x2a1a10, room: 'pranzo' }, { body: 'F', outfit: 'Female_Peasant', hair: 'Hair_Long', brows: 'Eyebrows_Female', hairColor: 0x3a2010, room: 'tana' }] },
];
export const TUTORIAL = [
  { id: 'cart', txt: 'Prendi il mocio e i sacchi dal carrello', hint: 'Avvicinati al carrello giallo e premi AZIONE' },
  { id: 'up', txt: 'Sali al primo piano: Camera 1', hint: 'Le scale sono nell’atrio' },
  { id: 'stain', txt: 'Pulisci una macchia di sangue', hint: 'Guarda la macchia e TIENI PREMUTO AZIONE' },
  { id: 'hide', txt: 'Il carillon! Nasconditi, presto', hint: 'Entra in un armadio o sotto il letto con AZIONE' },
  { id: 'wait', txt: 'Resta nascosto finché il carillon si allontana', hint: 'Se ti ha visto entrare, ti tirerà fuori' },
  { id: 'free', txt: '', hint: '' },
];
export const REPORT = [
  ['«Pulitissimo. Non abbiamo più visto mia moglie ma la casa era splendida.» ★★★★★', '«Il carillon di notte è un tocco vintage adorabile.» ★★★★☆'],
  ['«Ottima posizione. Il collega è partito presto, credo.» ★★★★★', '«Rumori strani dal piano di sopra. Comunque consigliato.» ★★★★☆'],
  ['«Una rimpatriata indimenticabile.» ★★★★★', '«La proprietaria ci ha fatto sentire parte della famiglia. Letteralmente.» ★★★★★'],
];
export const CAUGHT = ['Ti ha preso.', 'Ti risvegli nel ripostiglio. Un’ora è passata.', 'Le mani le sanno di candeggina.'];
export const ENDING = [
  { t: 'Alba', s: 'Tre notti. Tre recensioni a cinque stelle.' },
  { t: 'Marta, della Gestione', s: '«Sei stato bravissimo. La Signora vuole tenerti.\nDa domani dormi qui. Nella Camera 3.»' },
  { t: 'Check-in', s: 'Il letto è già rifatto.\nSul cuscino, un cioccolatino e un biglietto:\n«Benvenuto a casa. — S.»' },
];
