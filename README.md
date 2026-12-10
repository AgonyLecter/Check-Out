# CHECK-OUT

Horror in prima persona per telefono. Sei l'addetto alle pulizie notturne di Villa Serena, una casa vacanze a 5 stelle dove, ogni notte, la Signora mangia gli ospiti. Pulisci tutto prima dell'alba, senza farti sentire. Anche tu sei cibo.

**[⬇ Scarica l'APK per Android](https://github.com/AgonyLecter/Check-Out/releases/latest/download/CheckOut.apk)**

## Cosa c'è dentro (prima parte: notti 1–3)
- Villa Serena su tre piani: 19 stanze, scale, porte vere, finestre con pioggia e fulmini
- La Signora: volto da scansione 3D deformato, mascella che si spalanca, guanti di gomma gialli. Sente i rumori, segue le impronte di sangue, impara i tuoi nascondigli, canticchia una ninna nanna quando è tranquilla
- Fame dinamica: se gli ospiti scappano, la notte dopo lei è affamata e più veloce
- Faccende con rumore: sangue, resti da incenerire, vetri, mobili, letti, odori, impronte
- 11 nascondigli, fiato da trattenere, telecamere di sicurezza in visione notturna
- Regole della casa scritte da tre mani diverse (alcune mentono), segreteria di Marta, PC con recensioni a 5 stelle degli ospiti morti, fornitore di attrezzi, file segreto
- Su Android: schermo intero orizzontale, vibrazioni, funziona offline

## Struttura
- `www/`: il gioco (HTML5 + moduli JavaScript, Three.js)
- `android/`: app Android che lo avvolge e lo serve offline
- `.github/workflows/build-apk.yml`: a ogni push su `main` compila l'APK e lo pubblica nelle Release
- `.github/workflows/fetch-assets.yml`: scarica arredi e materiali CC0 da Poly Haven

Creato da AgonyApp

## Crediti
- Arredi e materiali: Poly Haven (CC0)
- Volto: scansione "Infinite" di Lee Perry-Smith, Infinite Realities (CC BY 3.0)
- Mani: WebXR Input Profiles "generic-hand" (W3C)
- Suoni: OpenGameArt, quasi tutti CC0 (elenco completo in `tools/sounds.txt`); Horror Sound Effects Library di Little Robot Sound Factory e Footsteps di congusbongus (CC-BY 3.0)
- Motore: Three.js (MIT) · Caratteri: IM Fell English, VT323 (OFL), Special Elite (Apache)
