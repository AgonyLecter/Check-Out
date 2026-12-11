// CASA DI ZUCCHERO — testi
export const INTRO = (me, sib) => [
  { t: 'C’era una volta…', s: `Due fratelli persi nel bosco: ${me} e ${sib}.\nIl fumo dolce di un camino. Una casa fatta di biscotto, glassa e zucchero.` },
  { t: 'La casa di zucchero', s: `Una vecchina gentile vi ha fatto entrare. Vi ha dato da mangiare.\nPoi ha chiuso a chiave la porta.\n${sib} è in una gabbia in dispensa. La strega lo vuole ingrassare.` },
  { t: 'Scappa', s: '• Hai 5 giorni prima di finire nel forno.\n• Ci sono 4 vie di fuga: la porta, il camino, la finestra con tuo fratello, il tunnel della cantina.\n• Gli oggetti sono sparsi per casa. Puoi tenerne uno alla volta.\n• Quando senti il carillon, la strega è vicina: nasconditi.\n• Le caramelle per terra scricchiolano: passaci accovacciato.' },
];
export const ROUTES = {
  porta: { name: 'La porta di pan di zenzero', end: 'Tre chiavi di zucchero, tre lucchetti. La porta si apre sul bosco nero.\nCorri. Dietro di te, la casa urla.' },
  camino: { name: 'Il camino', end: 'Il forno sfrigola, spento. La corda di liquirizia regge.\nRisali tra la fuliggine dolce fino al cielo stellato.' },
  tunnel: { name: 'Il tunnel della cantina', end: 'Le ossa scricchiolano sotto le ginocchia. La terra ti entra in bocca.\nPoi l’aria fredda del bosco. Sei fuori, sporca di terra e di sangue.' },
  finestra: { name: 'La finestra della dispensa', end: 'Il lucchetto salta. La scaletta, la finestra di zucchero che si rompe.\nScappate insieme, mano nella mano.' },
};
export const DAYS = ['', 'Giorno 1', 'Giorno 2', 'Giorno 3', 'Giorno 4', 'Ultimo giorno'];
export const OVER = 'La strega apre il forno.\nIl profumo di biscotti riempie il bosco per giorni.';
