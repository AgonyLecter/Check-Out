// CASA DI ZUCCHERO — gioco: bambino contro strega, 4 vie di fuga, 5 giorni.
// v3: mani vere in prima persona, mobili da frugare, cassaforte col codice, grata e assi, ferite permanenti,
// filmati (intro, ogni fuga, finale), post-processing, risoluzione adattiva, giroscopio, vibrazione.
import * as THREE from 'three';
import * as HS from './house.js';
import { HATCH, H, LV_Y, WALL_H, levelOf, inStair, stairY, collide, roomAt, openDoor, updDoors, WIN, WINDOWS } from './house.js';
import { cellarGore, furnish, goreDress, PROP_IDS, OBJ, scatterItems, resetEscapes, spawnItem, removeItem, viewMesh, ITEM_DEF, noteTex, armTrap } from './layout.js';
import * as GORE from './gore.js';
import { loadChars, makeChar, CLIPS } from './chars.js';
import { M, monsterInit, monsterPlace, updMonster, monsterForget, MEM, CB, learnHide, learnRoom, memSave, DIR, DIFF, D, dirAdjust, dirSave, skill } from './monster.js';
import * as SA from './searchfx.js';
import * as SND from './sound.js';
import * as HN from './hands.js';
import { FX, fxInit, fxResize, fxRender, bloodSplash } from './fx.js';
import { EXT, buildExterior, extShow, updExterior } from './exterior.js';
import { CINE, playCine, updCine } from './cine.js';
import { INTRO, ROUTES, OVER } from './story.js';
const maxDays = () => D().days;
const dayName = n => n >= maxDays() ? 'Ultimo giorno' : 'Giorno ' + n;

const $ = id => document.getElementById(id);
const PI = Math.PI;
const SAVE = 'casadizucchero_v1';
const save = Object.assign({ q: 1, sens: 1, ends: [], gyro: false, vib: true, vol: .9, seenIntro: false }, JSON.parse(localStorage.getItem(SAVE) || '{}'));
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { } };
SND.setVolume(save.vol);
const vib = p => { if (save.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };

// ---------- RENDER ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
fxInit(renderer);
const QUAL = [{ n: 'bassa', pr: .55, max: .8 }, { n: 'media', pr: .75, max: 1 }, { n: 'alta', pr: 1, max: 1 }];
function resize() {
  const q = QUAL[save.q] || QUAL[1];
  FX.maxS = q.max; FX.scale = Math.min(FX.scale, q.max);
  fxResize(innerWidth, innerHeight, Math.min(window.devicePixelRatio || 1, 2) * q.pr);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); HN.vmResize(cam.aspect);
  $('rotate').classList.toggle('need', innerHeight > innerWidth);
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020203);
const FOG_IN = new THREE.Color(0x050307), FOG_OUT = new THREE.Color(0x141c2c);
scene.fog = new THREE.FogExp2(0x0a0610, .06);
const cam = new THREE.PerspectiveCamera(72, 1, .05, 260);
scene.add(cam);
// luci: numero FISSO (niente ricompilazioni); quelle dell'esterno restano a intensità zero dentro
const hemi = new THREE.HemisphereLight(0x8a80a0, 0x3a2418, .95); scene.add(hemi);
const amb = new THREE.AmbientLight(0x4a3a38, .75); scene.add(amb);
const torch = new THREE.SpotLight(0xffd8a0, 0, 16, .72, .55, 1.3); torch.position.set(-.15, -.1, 0); cam.add(torch); torch.target.position.set(0, -.3, -3); cam.add(torch.target);
const fill = new THREE.PointLight(0xffd8a8, .35, 4, 2); cam.add(fill);
const lampL = [new THREE.PointLight(0xffb060, 0, 7.5, 1.6), new THREE.PointLight(0xffb060, 0, 7.5, 1.6)]; lampL.forEach(l => scene.add(l));
const moonL = new THREE.DirectionalLight(0x8094c8, 0); moonL.position.set(-30, 55, 70); scene.add(moonL); scene.add(moonL.target); moonL.target.position.set(12, 0, 8);
const cineL = new THREE.PointLight(0xffa050, 0, 9, 1.5); scene.add(cineL);
const porchL = new THREE.PointLight(0xffa860, 0, 14, 1.3); scene.add(porchL);
const outFill = new THREE.PointLight(0x9aa8d8, 0, 16, 1.2); scene.add(outFill); // luna "di regia": fa leggere le sagome fuori
addEventListener('resize', resize);
function env(out) {
  scene.fog.color.copy(out ? FOG_OUT : FOG_IN); scene.fog.density = out ? .018 : .085;
  moonL.intensity = out ? 2.4 : 0; hemi.intensity = out ? 1.1 : HEMI; amb.intensity = out ? .5 : .26;
  extShow(out); SND.outdoors(out);
}

// ---------- STATO ----------
const P = { x: 4.5, z: 3, y: LV_Y[1], lv: 1, yaw: 0, pitch: 0, crouch: false, run: false, torch: false, moving: false, hide: null, hideT: 0, stamina: 1, item: null, full: false, dead: false, stepT: 0, bob: 0, eye: 1.15, bleed: 0, limp: 0 };
const G = { phase: 'load', day: 1, strikes: 0, paused: false, thunderT: 20, act: null, hold: 0, toastT: 0, flash: 0, tickT: 0, dripT: 3, lampT: 0, me: 'Gretel', sib: 'Hansel', sibChar: null, meChar: null, freed: false, hintT: 0, sibT: 8, code: false, distT: 25, shakeT: 0 };

// ---------- INPUT ----------
const IN = { mx: 0, mz: 0, act: false, actTap: false, keys: {}, breath: false };
const stick = $('stick'), knob = $('knob');
let stickId = null, lookId = null, lx = 0, ly = 0, sc = { x: 0, y: 0 }, lastTap = 0;
function stickHome() { stick.style.left = ''; stick.style.bottom = ''; stick.style.top = ''; stick.classList.remove('act'); }
function stickSet(t) {
  let dx = t.clientX - sc.x, dy = t.clientY - sc.y; const d = Math.hypot(dx, dy), m = 65;
  if (d > m) { // il joystick insegue il dito: niente "fine corsa"
    const k = (d - m) / d; sc.x += dx * k; sc.y += dy * k; dx *= m / d; dy *= m / d;
    stick.style.left = (sc.x - 65) + 'px'; stick.style.top = (sc.y - 65) + 'px';
  }
  IN.mx = dx / m; IN.mz = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
addEventListener('touchstart', e => {
  if (G.phase !== 'play') return;
  for (const t of e.changedTouches) {
    if (t.target.closest && (t.target.closest('.btn') || t.target.closest('#obj'))) continue;
    if (t.clientX < innerWidth * .42 && stickId === null) {
      stickId = t.identifier; sc.x = t.clientX; sc.y = t.clientY; // joystick flottante: nasce sotto il pollice
      stick.style.left = (sc.x - 65) + 'px'; stick.style.top = (sc.y - 65) + 'px'; stick.style.bottom = 'auto'; stick.classList.add('act'); stickSet(t);
    } else if (lookId === null) {
      lookId = t.identifier; lx = t.clientX; ly = t.clientY;
      const now = performance.now(); if (now - lastTap < 280) { toggleCrouch(); } lastTap = now; // doppio tocco: accovacciati
    }
  }
}, { passive: false });
addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === stickId) stickSet(t);
    else if (t.identifier === lookId) { const dx = t.clientX - lx, dy = t.clientY - ly; look(curve(dx) * .0052, curve(dy) * .0052); lx = t.clientX; ly = t.clientY; }
  }
}, { passive: false });
const curve = d => d * (1 + Math.min(1.2, Math.abs(d) * .03)); // accelerazione: movimenti lenti precisi, scatti veloci
const tend = e => { for (const t of e.changedTouches) { if (t.identifier === stickId) { stickId = null; IN.mx = IN.mz = 0; knob.style.transform = ''; stickHome(); } if (t.identifier === lookId) lookId = null; } };
addEventListener('touchend', tend); addEventListener('touchcancel', tend);
function look(dx, dy) {
  if (G.phase !== 'play') return;
  const s = save.sens || 1;
  P.yaw -= dx * s; P.pitch = Math.max(-1.3, Math.min(1.15, P.pitch - dy * s));
  if (P.hide) { const lim = (HS.HK[P.hide.kind] || HS.HK.armadio).lim; let d = P.yaw - P.hide.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; P.yaw = P.hide.yaw + Math.max(-lim, Math.min(lim, d)); P.pitch = Math.max(-.4, Math.min(.35, P.pitch)); }
}
// giroscopio: mira muovendo il telefono (si somma al dito)
let gyroOn = false;
function gyroHandler(e) {
  if (!save.gyro || G.phase !== 'play' || !e.rotationRate) return;
  const r = e.rotationRate, ang = (screen.orientation && screen.orientation.angle) || window.orientation || 90, sg = ang === 270 || ang === -90 ? -1 : 1;
  const dt = (e.interval || 16) > 1 ? (e.interval || 16) / 1000 : e.interval;
  look(-(r.beta || 0) * sg * dt * .0175 * 1.6 / .0052 * .0052, -(r.gamma || 0) * sg * dt * .0175 * 1.6);
}
async function gyroEnable(on) {
  if (on && typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { try { if (await DeviceMotionEvent.requestPermission() !== 'granted') on = false; } catch (e) { on = false; } }
  save.gyro = on; persist(); if (on && !gyroOn) { addEventListener('devicemotion', gyroHandler); gyroOn = true; }
  $('pGyro').textContent = 'Giroscopio: ' + (save.gyro ? 'sì' : 'no');
}
// tastiera/mouse (prove da PC)
addEventListener('keydown', e => {
  IN.keys[e.code] = true;
  if (e.code === 'KeyE') { if (!IN.act) IN.actTap = true; IN.act = true; }
  if (e.code === 'KeyF') toggleTorch(); if (e.code === 'KeyC') toggleCrouch(); if (e.code === 'Space') IN.breath = true; if (e.code === 'KeyQ') IN.drop = true;
  if (e.code === 'Escape') { if (CINE.on) { import('./cine.js').then(m => m.skip()); } else pauseGame(!G.paused); }
});
addEventListener('keyup', e => { IN.keys[e.code] = false; if (e.code === 'KeyE') IN.act = false; if (e.code === 'Space') IN.breath = false; });
canvas.addEventListener('click', () => { if (G.phase === 'play' && !('ontouchstart' in window)) canvas.requestPointerLock && canvas.requestPointerLock(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) look(e.movementX * .0025, e.movementY * .0025); });
function btn(id, down, up) {
  const b = $(id);
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); b.classList.add('on'); }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); up && up(); if (id !== 'bCro' && id !== 'bTor') b.classList.remove('on'); }, { passive: false });
  b.addEventListener('mousedown', e => { e.stopPropagation(); down(); }); b.addEventListener('mouseup', () => up && up());
}
btn('bAct', () => { IN.act = true; IN.actTap = true; vib(8); }, () => IN.act = false);
btn('bRun', () => P.run = true, () => P.run = false);
btn('bCro', () => toggleCrouch());
btn('bTor', () => toggleTorch());
btn('bDrop', () => { IN.drop = true; });
btn('bBreath', () => { IN.breath = true; vib(15); }, () => { IN.breath = false; });
btn('bPause', () => pauseGame(true));
$('obj').addEventListener('click', () => $('obj').classList.toggle('min'));
function toggleTorch() { P.torch = !P.torch; $('bTor').classList.toggle('on', P.torch); SND.sfx(P.torch ? 'metal_open' : 'metal_close', { vol: .25, rate: 2 }); }
function toggleCrouch() { P.crouch = !P.crouch; $('bCro').classList.toggle('on', P.crouch); }

// ---------- UI ----------
function toast(t, sec = 2.5) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; G.toastT = sec; }
function hint(t, sec = 5) { $('hint').textContent = t || ''; G.hintT = sec; }
function show(id, on) { $(id).classList.toggle('show', on); }
function cards(list, done) {
  let i = 0; const next = () => {
    if (i >= list.length) { show('card', false); done && done(); return; }
    $('cardT').textContent = list[i].t; $('cardS').textContent = list[i].s; $('cardB').textContent = i === list.length - 1 ? 'Continua' : 'Avanti'; i++; show('card', true);
  };
  $('cardB').onclick = () => { SND.ui('tap'); next(); }; next();
}
function fade(on, cb, ms = 600) { $('black').style.opacity = on ? 1 : 0; if (cb) setTimeout(cb, ms); }
const HEMI = .42;

// ---------- OBIETTIVI ----------
let objCache = '';
function drawHUD(dt) {
  const keys = OBJ.locks.filter(l => l.done).length, o = OBJ.oven, c = OBJ.cage, w = OBJ.win;
  const ck = (v, t) => v ? `<span class="d">✓ ${t}</span>` : `· ${t}`;
  let html = `<b>${dayName(G.day)} — vie di fuga</b>`;
  html += `<div>Porta: lucchetti ${keys}/3</div>`;
  html += `<div>Camino: ${ck(!o.on, 'spegni il forno')} ${ck(!o.grated, 'grata')} ${ck(o.rope, 'corda')}</div>`;
  html += `<div>Finestra: ${ck(c.open, 'gabbia')} ${ck(!w.boarded, 'assi')} ${ck(w.placed, 'scaletta')}</div>`;
  if (!HATCH.locked || G.cellarHint) html += `<div>Tunnel: ${ck(!HATCH.locked, 'botola')} ${ck(OBJ.cellar.dug, 'macerie')} ${ck(OBJ.cellar.gateOpen, 'cancello')}</div>`;
  if (G.code) html += `<div style="color:#e07060">Codice cassaforte: ${OBJ.code}</div>`;
  html += `<div class="hand">In mano: ${P.item ? ITEM_DEF[P.item].name + (P.item === 'bucket' ? (P.full ? ' (pieno)' : ' (vuoto)') : '') : '—'}</div>`;
  if (html !== objCache) { $('obj').innerHTML = html; objCache = html; }
  $('clock').textContent = dayName(G.day);
  $('strikes').textContent = '✖'.repeat(G.strikes);
  $('stam').firstChild.style.width = ((P.hide ? P.breath : P.stamina) * 100) + '%';
  $('bDrop').style.display = P.item && !P.hide ? 'flex' : 'none';
  $('bBreath').style.display = G.breathUI ? 'flex' : 'none';
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').style.opacity = 0; }
}

// ---------- OGGETTO IN MANO (nelle mani vere) ----------
let handKey = '';
function updHandItem() {
  const k = P.item ? P.item + (P.full ? '1' : '0') : '';
  if (k === handKey) return; handKey = k;
  HN.setItem(P.item, P.item ? viewMesh(P.item, P.full) : null);
}

// ---------- INTERAZIONE ----------
const ray = new THREE.Raycaster(); ray.far = 2.3; const _c = new THREE.Vector2(0, 0), _tmp = new THREE.Vector3();
function findAct() {
  if (P.hide) return { kind: 'unhide', label: 'Esci', verb: 'ESCI' };
  ray.setFromCamera(_c, cam);
  const cands = H.its.filter(m => { if (!m.userData.it || !m.visible) return false; const p = m.getWorldPosition(_tmp); return Math.abs(p.y - P.y - .8) < 2.4 && (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 12; });
  const yLo = LV_Y[P.lv] - .1, yHi = LV_Y[P.lv] + WALL_H[P.lv] + .05;
  for (const h of ray.intersectObjects(cands, false)) { if (h.point.y < yLo || h.point.y > yHi) continue; const o = h.object.userData.it; const l = o && label(o); if (l) return { ...o, ...l }; }
  if (P.pitch < -.45) for (const i of OBJ.items) if (i.lv === P.lv && Math.hypot(i.x - P.x, i.z - P.z) < 1.0) return { kind: 'item', item: i, label: 'Prendi: ' + ITEM_DEF[i.id].name, verb: 'PRENDI' };
  return null;
}
// ogni etichetta: testo, verbo del pulsante, e (se va tenuto premuto) quanto
function label(o) {
  const L = (label, verb, hold) => ({ label, verb, hold });
  switch (o.kind) {
    case 'door': { const d = o.door;
      if (d.roomLock && d.locked) {
        if (P.item === 'k_room') return L('Apri con la chiave della cameretta', 'APRI');
        if (P.item === 'pin') return L('Scassina la serratura con la forcina', 'SCASSINA', 4);
        if (G.room && G.room.method === 'hinge') return L('I cardini sono allentati: sfila i perni (rumoroso!)', 'FORZA', 6);
        return L('Chiusa a chiave da fuori. Trova un altro modo…', '—');
      }
      if (d.id === 'd_front') return P.item && /^k_[rgb]$/.test(P.item) ? L('Usa la ' + ITEM_DEF[P.item].name, 'USA') : L('Porta di pan di zenzero (3 lucchetti)', '—'); if (d.locked) return P.item === 'k_bone' ? L('Apri con la chiave d’osso', 'USA') : L('Chiusa: serve una chiave d’osso', '—'); return d.target > .5 ? L('Chiudi', 'CHIUDI') : L('Apri', 'APRI'); }
    case 'cookiejar': return P.item === 'cookie' ? null : L('Prendi un biscotto (si lancia per distrarla)', 'PRENDI');
    case 'hide': return L(P.item === 'ladder' ? 'Nasconditi (lasci la scaletta)' : ((HS.HK[o.hide.kind] || HS.HK.armadio).label + (o.hide.kind === 'tenda' ? ' ' + o.hide.name : '')), 'NASCONDITI');
    case 'item': return L('Prendi: ' + ITEM_DEF[o.item.id].name + (o.item.id === 'bucket' && o.item.full ? ' (pieno)' : ''), 'PRENDI');
    case 'box': { const b = o.box; if (b.searched) return L(b.name + ': vuoto', '—'); return L(`Fruga: ${b.name}`, 'FRUGA', b.t); }
    case 'safe': return OBJ.safe.open ? L('Cassaforte aperta', '—') : L('Cassaforte (codice a 4 cifre)', 'CODICE');
    case 'oven': { const ov = OBJ.oven; if (ov.on) return P.item === 'bucket' ? (P.full ? L('Butta l’acqua nel forno', 'USA') : L('Il secchio è vuoto', '—')) : L('Il forno è acceso: serve acqua', '—');
      if (ov.grated) return P.item === 'pliers' ? L('Taglia il lucchetto della grata', 'TAGLIA', 1.6) : L('Grata col lucchetto: servono le tenaglie', '—');
      if (!ov.rope) return P.item === 'rope' ? L('Lega la corda nel camino', 'USA') : L('Il camino: serve una corda', '—'); return L('Risali il camino', 'FUGGI'); }
    case 'trap': return o.trap.armed ? L('Trappola per topi: disinnescala piano', 'DISINNESCA', 1.2) : null;
    case 'hatch': return HATCH.locked ? (P.item === 'crowbar' ? L('Schioda la botola nel pavimento (rumoroso!)', 'FORZA', 2.6) : L('Una botola inchiodata nel pavimento… serve un piede di porco', '—')) : L('Scendi in cantina', 'SCENDI');
    case 'ladderUp': return L('Risali in cucina', 'SALI');
    case 'tunnel': { const C = OBJ.cellar;
      if (!C.dug) return P.item === 'pala' ? L('Scava tra le macerie del tunnel (rumoroso!)', 'SCAVA', 5) : L('Un vecchio tunnel crollato… con una pala potresti scavare', '—');
      if (!C.gateOpen) return P.item === 'pliers' ? L('Taglia il lucchetto del cancello', 'TAGLIA', 1.8) : L('Un cancello arrugginito col lucchetto: servono le tenaglie', '—');
      return L('Striscia nel tunnel verso il bosco', 'FUGGI'); }
    case 'chute': return L('Scivolo dei panni sporchi: buttati giù (solo andata)', 'SCIVOLA');
    case 'passage': return o.passage.found ? L('Il libro rosso: passaggio segreto', 'PASSA') : L('Un libro rosso sporge dalla libreria… tiralo', 'TIRA', 1.5);
    case 'vent': { const v = OBJ.vent; if (!v.on) return null; if (v.open) return L('Striscia nel condotto', 'STRISCIA');
      return P.item === 'coin' ? L('Svita la grata con la moneta', 'SVITA', 3) : L('Grata avvitata: serve qualcosa di piatto per svitarla', '—'); }
    case 'tub': return P.item === 'bucket' ? (P.full ? L('Il secchio è già pieno', '—') : L('Riempi il secchio', 'USA')) : L('Vasca piena di sangue', '—');
    case 'cage': return OBJ.cage.open ? null : P.item === 'hammer' ? L('Spacca il lucchetto', 'USA') : L('Lucchetto: serve qualcosa di pesante', '—');
    case 'window': { const w = OBJ.win; if (w.boarded) return P.item === 'crowbar' ? L('Schioda le assi (rumoroso!)', 'FORZA', 2.6) : L('Finestra inchiodata: serve un piede di porco', '—');
      if (!w.placed) return P.item === 'ladder' ? L('Appoggia la scaletta', 'USA') : L('Finestra alta: serve una scaletta', '—'); return OBJ.cage.open ? L(`Scappa con ${G.sib}`, 'FUGGI') : L(`Non senza ${G.sib}: apri la gabbia`, '—'); }
  }
  return null;
}
function useDone(msg) { SND.ui('ok'); toast(msg); vib(25); }
function giveItem(id, full = false) {
  if (id === 'note') { readNote(); return; }
  if (P.item) dropItem();
  P.item = id; P.full = full; HN.reach(); SND.rustle();
  toast('Hai trovato: ' + ITEM_DEF[id].name, 2.2);
  if (/^k_/.test(id)) SND.keys();
}
function readNote() {
  G.code = true; SND.rustle(); HN.reach();
  const src = noteTex().image, c = $('noteC'); c.getContext('2d').drawImage(src, 0, 0);
  show('noteV', true); G.paused = true;
  $('noteV').onclick = () => { show('noteV', false); G.paused = false; last = performance.now(); toast('Codice della cassaforte: ' + OBJ.code, 4); };
}
const GROSS = ['un dito mozzato', 'un dentino da latte', 'una ciocca di capelli', 'un occhio in un barattolo', 'un orecchio rinsecchito', 'unghie strappate', 'un ciuccio insanguinato'];
function doAct(dt) {
  const a = G.act, tap = IN.actTap; IN.actTap = false;
  if (IN.drop) { IN.drop = false; if (P.item && !P.hide) dropItem(); }
  // azioni da tenere premute (frugare, forzare, tagliare)
  if (a && a.hold && IN.act) {
    if (!G.holdA || G.holdA.key !== holdKey(a)) { if (G.holdA && G.holdA.box) SA.cancel(G.holdA.box); G.holdA = { key: holdKey(a), t: 0, nT: 0, box: a.box || null }; if (a.box) SA.start(a.box, P.x, P.z); }
    const h = G.holdA; h.t += dt; h.nT -= dt;
    if (h.box) SA.progress(h.box, Math.min(1, h.t / a.hold));
    if (h.nT <= 0) { h.nT = .5; holdTick(a); }
    $('bAct').style.setProperty('--p', Math.min(1, h.t / a.hold));
    if (h.t >= a.hold) { if (h.box) SA.done(h.box, !!h.box.item); G.holdA = null; $('bAct').style.setProperty('--p', 0); holdDone(a); IN.act = false; }
    return;
  } else if (G.holdA) { if (G.holdA.box) SA.cancel(G.holdA.box); G.holdA = null; $('bAct').style.setProperty('--p', 0); }
  if (tap && P.item === 'cookie' && (!a || a.kind === 'cookiejar' || a.verb === '—')) { throwCookie(); return; }
  if (tap && P.item === 'carillon' && (!a || a.verb === '—')) { windCarillon(); return; }
  if (!a || !tap) return;
  switch (a.kind) {
    case 'cookiejar': if (P.item) dropItem(); P.item = 'cookie'; HN.reach(); SND.rustle(); if (!G.cookieHint) { G.cookieHint = 1; hint('Premi AZIONE per lanciarlo: il rumore la attira lì'); } break;
    case 'unhide': unhide(); break;
    case 'door': {
      const d = a.door, cx = d.a === 'x' ? d.c : d.p, cz = d.a === 'x' ? d.p : d.c;
      HN.push();
      if (d.locked && d.roomLock) {
        if (P.item === 'k_room') { P.item = null; SND.keys(); unlockRoom(); useDone('Aperta. Piano…'); }
        else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, d.lv, .2); toast('Chiusa a chiave da fuori'); }
        break;
      }
      if (d.locked && !d.ext) {
        if (P.item === 'k_bone') { d.locked = false; P.item = null; SND.keys(); useDone('Aperta. Non fare rumore lì dentro…'); }
        else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, d.lv, .25); toast('Chiusa a chiave'); }
        break;
      }
      if (d.id === 'd_front') {
        const l = P.item && OBJ.locks.find(l => l.key === P.item && !l.done);
        if (l) { l.done = true; l.mesh.visible = l.mesh2.visible = false; P.item = null; SND.keys(); SND.noise(cx, cz, 0, .5, 'lock'); rage(); const n = OBJ.locks.filter(l => l.done).length; if (n === 3) escape('porta'); else useDone(`Lucchetto ${l.color} aperto (${n}/3)`); }
        else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, 0, .25); toast(P.item && /^k_[rgb]$/.test(P.item) ? 'Questa chiave l’hai già usata' : 'Servono tre chiavi di zucchero'); }
        break;
      }
      const open = d.target < .5; openDoor(d, P.x, P.z, open ? 1 : 0); d.speed = P.runningNow ? 4 : 2;
      SND.doorSnd(cx, LV_Y[d.lv], cz, open, false); SND.noise(cx, cz, d.lv, P.runningNow ? .55 : .2, 'door');
      break;
    }
    case 'hide': hide(a.hide); break;
    case 'item': pickUp(a.item); break;
    case 'safe': if (!OBJ.safe.open) openKeypad(); break;
    case 'vent': if (OBJ.vent.on && OBJ.vent.open) crawl(); break;
    case 'chute': chute(); break;
    case 'hatch': if (!HATCH.locked) cellarGo(true); break;
    case 'ladderUp': cellarGo(false); break;
    case 'tunnel': if (OBJ.cellar.dug && OBJ.cellar.gateOpen) escape('tunnel'); break;
    case 'passage': if (a.passage.found) secretPassage(a.passage); break;
    case 'tub': if (P.item === 'bucket' && !P.full) { P.full = true; HN.reach(); SND.drip(16.6, P.y + .5, 7.4); SND.splat(16.6, P.y + .5, 7.4, .6); SND.noise(16.6, 7.4, 1, .25); useDone('Secchio pieno… di qualcosa'); } break;
    case 'oven': {
      const ov = OBJ.oven;
      if (ov.on && P.item === 'bucket' && P.full) { HN.push(); ov.on = false; P.full = false; ov.fire.visible = false; ov.light.intensity = 0; SND.fire(ov.x - 1, 0, ov.z, .3); SND.noise(ov.x, ov.z, 0, .9, 'oven'); useDone('Forno spento! Ha fatto un gran rumore…'); rage(); }
      else if (!ov.on && !ov.grated && !ov.rope && P.item === 'rope') { HN.reach(); ov.rope = true; ov.ropeM.visible = true; P.item = null; SND.rustle(); useDone('Corda legata nel camino'); rage(); }
      else if (!ov.on && !ov.grated && ov.rope) escape('camino');
      else if (ov.on && !P.item) { toast('Scotta!'); FX.hurt = .5; vib(60); }
      break;
    }
    case 'cage': if (!OBJ.cage.open && P.item === 'hammer') { HN.push(); const c = OBJ.cage; c.open = true; c.lock.visible = false; G.cageAnim = 0; SND.at('metal_hit', c.cx, .9, c.cz - .7, { vol: 1.3 }); SND.sfx('gate'); SND.noise(c.cx, c.cz, 0, 1.0, 'cage'); useDone(`Gabbia aperta! ${G.sib} è libero`); G.freed = true; sibFree(); rage(); vib([30, 40, 30]); } break;
    case 'window': {
      const w = OBJ.win;
      if (!w.boarded && !w.placed && P.item === 'ladder') { w.placed = true; w.ladder.visible = true; P.item = null; SND.bodyfall(w.x, 0, w.z); SND.noise(w.x, w.z, 0, .4); useDone('Scaletta appoggiata alla finestra'); }
      else if (!w.boarded && w.placed && OBJ.cage.open) escape('finestra');
      break;
    }
  }
}
const holdKey = a => a.kind + (a.box ? OBJ.boxes.indexOf(a.box) : '') + (a.door ? a.door.id : '') + (a.trap ? OBJ.traps.indexOf(a.trap) : '') + (a.passage ? OBJ.passages.indexOf(a.passage) : '') + (a.kind === 'tunnel' ? (OBJ.cellar.dug ? 'g' : 'r') : '');
const holdPos = a => a.kind === 'hatch' ? HATCH : a.kind === 'tunnel' ? { x: 12.6, z: 4 } : a.box ? a.box : a.trap ? a.trap : a.passage ? a.passage : a.door ? { x: a.door.a === 'x' ? a.door.c : a.door.p, z: a.door.a === 'x' ? a.door.p : a.door.c } : a.kind === 'vent' ? OBJ.vent : a.kind === 'window' ? OBJ.win : OBJ.oven;
function holdTick(a) {
  const hinge = a.kind === 'door' && P.item !== 'pin';
  const loud = a.kind === 'window' ? .55 : a.kind === 'oven' ? .3 : hinge ? .7 : a.kind === 'door' ? .22 : a.kind === 'vent' ? .1 : .14;
  const { x, z } = holdPos(a);
  if (a.kind === 'door') { SND.pickAt(hinge ? ['metal_hit'] : ['metal_open'], x, P.y + 1, z, { vol: hinge ? .7 : .25, rate: hinge ? .9 + Math.random() * .3 : 2.4 }); if (hinge) { FX.shake = .3; vib(25); } }
  if (a.kind === 'vent') SND.pickAt(['metal_open'], x, P.y + .3, z, { vol: .2, rate: 2.8 });
  if (a.kind === 'hatch') { SND.pickAt(['wcrack1', 'wcrack2'], x, P.y + .2, z, { vol: .9 }); FX.shake = .3; vib(20); SND.noise(x, z, P.lv, .5, 'boards'); return; }
  if (a.kind === 'tunnel') { if (!OBJ.cellar.dug) { SND.pickAt(['step_wood1'], x, P.y + .3, z, { vol: .9, rate: .5 }); SND.rustle(); FX.shake = .2; vib(15); OBJ.cellar.rubble.position.x = (Math.random() - .5) * .03; SND.noise(x, z, P.lv, .45, 'boards'); } else SND.pickAt(['metal_hit'], x, P.y + 1, z, { vol: .4, rate: 1.6 }); return; }
  SND.noise(x, z, P.lv, loud, a.kind === 'window' ? 'boards' : 'search');
  if (a.kind === 'box') { a.box.kind === 'cauldron' ? SND.splat(x, P.y + .8, z, .5) : SND.drawer(x, P.y + .6, z); }
  else if (a.kind === 'window') { SND.pickAt(['wcrack1', 'wcrack2'], x, 1.5, z, { vol: 1 }); FX.shake = .4; vib(20); }
  else if (a.kind === 'oven') SND.pickAt(['metal_hit'], x, 1, z, { vol: .3, rate: 1.8 });
}
function holdDone(a) {
  if (a.kind === 'door') {
    const d = a.door, { x, z } = holdPos(a);
    if (P.item === 'pin') { P.item = null; SND.sfxAt('metal_open', x, P.y + 1, z, { vol: .8, rate: 1.6 }); unlockRoom(); useDone('Clic. La forcina si spezza… ma la porta è aperta'); }
    else { unlockRoom(); openDoor(d, P.x, P.z, 1); d.speed = 6; SND.sfxAt('metalfall', x, P.y + .3, z, { vol: 1.3 }); SND.doorSnd(x, LV_Y[d.lv], z, true, false); SND.noise(x, z, d.lv, 1.0, 'boards'); FX.shake = 1; vib([40, 30, 80]); useDone('I perni saltano: la porta cede! Ti ha sentito…'); }
    return;
  }
  if (a.kind === 'hatch') {
    const C = OBJ.cellar; HATCH.locked = false; HATCH.open = 1; C.hole.visible = true; C.shaft.visible = true; G.hatchAnim = 0;
    C.boards.forEach((b, i) => b.userData.v = { vy: 1.5 + i, vx: (i ? -1 : 1) * 1.2, r: (Math.random() - .5) * 8, t: 0 });
    SND.pickAt(['wbreak1', 'wbreak2'], HATCH.x, P.y + .2, HATCH.z, { vol: 1.3 }); SND.doorSnd(HATCH.x, P.y, HATCH.z, true, false); SND.noise(HATCH.x, HATCH.z, 0, 1.0, 'boards');
    FX.shake = .8; vib([40, 30, 60]); useDone('La botola si apre sul buio. Puzza di carne…'); rage(); return;
  }
  if (a.kind === 'tunnel') {
    const C = OBJ.cellar;
    if (!C.dug) { C.dug = true; C.rubble.visible = false; C.rubble.position.x = 0; SND.bodyfall(12.6, LV_Y[2], 4); SND.noise(12.6, 4, 2, 1.0, 'boards'); FX.shake = 1; useDone('Le macerie franano. Dietro c’è un cancello…'); rage(); }
    else { C.gateOpen = true; C.lock.visible = false; G.gateAnim = 0; SND.sfx('snip', { vol: 1 }); SND.sfxAt('gate', 12.8, LV_Y[2] + 1, 4, { vol: 1 }); SND.noise(12.6, 4, 2, .6, 'cage'); useDone('Il cancello cigola. Il tunnel porta fuori…'); rage(); }
    return;
  }
  if (a.kind === 'trap') { armTrap(a.trap, false); SND.pickAt(['metal_open'], a.trap.x, P.y + .1, a.trap.z, { vol: .3, rate: 3 }); useDone('Trappola disinnescata'); return; }
  if (a.kind === 'passage') { a.passage.found = true; for (const p of OBJ.passages) p.found = true; secretPassage(a.passage); return; }
  if (a.kind === 'vent') {
    const v = OBJ.vent; v.open = true; P.item = null; v.screws.forEach(s => s.visible = false); v.fall = 0; SND.sfxAt('metalfall', v.x, P.y + .2, v.z, { vol: .8 }); SND.noise(v.x, v.z, v.lv, .35); useDone('Grata svitata. Il condotto porta fuori…');
    return;
  }
  if (a.kind === 'box') {
    const b = a.box; b.searched = true; HN.reach();
    if (b.kind === 'cauldron') { FX.hurt = .8; vib(80); SND.splat(b.x, P.y + .8, b.z, 1); }
    if (b.item) { const id = b.item; b.item = null; giveItem(id); }
    else { const g = Math.random() < .4 ? GROSS[Math.floor(Math.random() * GROSS.length)] : null; toast(g ? `Dentro c’è solo ${g}…` : 'Niente.', 2); if (g) SND.splat(b.x, P.y + .6, b.z, .4); }
    return;
  }
  if (a.kind === 'window') {
    const w = OBJ.win; w.boarded = false; SND.pickAt(['wbreak1', 'wbreak2'], w.x, 1.5, w.z, { vol: 1.4 }); SND.noise(w.x, w.z, 0, 1.1, 'boards');
    w.planks.forEach((pk, i) => pk.userData.v = { vy: 0, vz: .6 + Math.random(), r: (Math.random() - .5) * 4, t: i * .12 });
    useDone('Assi schiodate! Ti avrà sentito…'); rage(); FX.shake = .8; vib([40, 30, 60]);
  }
  if (a.kind === 'oven') {
    const o = OBJ.oven; o.grated = false; o.lockM.visible = false; SND.sfx('snip', { vol: 1 }); setTimeout(() => SND.sfxAt('metalfall', o.x - .6, .5, o.z, { vol: 1.2 }), 250);
    SND.noise(o.x, o.z, 0, .7, 'oven'); o.grateFall = 0; useDone('Grata aperta'); rage();
  }
}
function rage() { M.rage = (M.rage || 0) + 1; }
function pickUp(item) {
  if (P.item) dropItem();
  if (item.id === 'note') { removeItem(item); readNote(); return; }
  P.item = item.id; P.full = !!item.full; removeItem(item); SND.ui('tap'); SND.rustle(); HN.reach();
  if (/^k_/.test(item.id)) SND.keys();
  if (G.day === 1 && !G.firstPick) { G.firstPick = 1; hint('Un oggetto alla volta. LASCIA per posarlo.'); }
}
function dropItem() {
  const a = P.yaw, x = P.x - Math.sin(a) * .6, z = P.z - Math.cos(a) * .6;
  const p = { x, z }; collide(p, P.lv, .25);
  spawnItem(P.item, p.x, LV_Y[P.lv], p.z, P.lv, Math.random() * PI, P.full);
  SND.at('step_wood1', p.x, LV_Y[P.lv], p.z, { vol: .5 }); SND.noise(p.x, p.z, P.lv, .3, 'drop');
  P.item = null; P.full = false;
}
function hide(h) {
  if (P.item === 'ladder') dropItem();
  G.hideTr = { t: 0, from: cam.position.clone(), yaw: P.yaw, pitch: P.pitch, inn: true, h };  P.hide = h; P.hideT = 0; P.x = h.x; P.z = h.z; P.yaw = h.yaw; P.pitch = 0; P.lv = h.lv; P.y = LV_Y[h.lv];
  $('hideMask').className = h.kind; P.breath = 1;
  if (h.kind === 'botte' || h.kind === 'baule') h.obj.visible = false; // da dentro vedi solo dal foro
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .12); vib(15);
  learnHide(h, .5);
}
function unhide() {
  const h = P.hide; if (!h) return;
  G.hideTr = { t: 0, from: cam.position.clone(), yaw: P.yaw, pitch: P.pitch, inn: false, h };
  P.hide = null; P.x = h.out.x; P.z = h.out.z; $('hideMask').className = ''; h.obj.visible = true; SND.muffle(0); FX.breath = 0;
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .15);
}

// ---------- TASTIERINO DELLA CASSAFORTE ----------
let kp = '';
(() => {
  const g = $('kpGrid');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '✕', '0', '✓'].forEach(k => {
    const b = document.createElement('button'); b.textContent = k;
    const f = e => { e.preventDefault(); e.stopPropagation(); kpPress(k); };
    b.addEventListener('touchstart', f, { passive: false }); b.addEventListener('mousedown', f); g.appendChild(b);
  });
  $('keypad').addEventListener('touchstart', e => { if (e.target.id === 'keypad') { e.preventDefault(); closeKeypad(); } }, { passive: false });
  $('keypad').addEventListener('mousedown', e => { if (e.target.id === 'keypad') closeKeypad(); });
})();
function openKeypad() { kp = ''; $('kpDisp').textContent = ''; show('keypad', true); G.paused = true; SND.beep(); }
function closeKeypad() { show('keypad', false); G.paused = false; last = performance.now(); }
function kpPress(k) {
  if (k === '✕') { kp = ''; SND.beep(); }
  else if (k === '✓') {
    if (kp === OBJ.code) {
      SND.beep(true); closeKeypad(); const s = OBJ.safe; s.open = true; s.led.material.color.set(0x20ff40); s.anim = 0; SND.sfxAt('metal_open', s.x, .5, s.z, { vol: 1 });
      SND.noise(s.x, s.z, 0, .4, 'safe'); if (s.item) { const id = s.item; s.item = null; setTimeout(() => giveItem(id), 500); } rage(); return;
    }
    SND.beep(false); SND.noise(OBJ.safe.x, OBJ.safe.z, 0, .45, 'safe'); kp = ''; $('kpDisp').textContent = 'ERR'; vib(120); setTimeout(() => $('kpDisp').textContent = '', 600); return;
  }
  else if (kp.length < 4) { kp += k; SND.beep(); vib(6); }
  $('kpDisp').textContent = kp.replace(/./g, (c, i) => i === kp.length - 1 ? c : '•');
}

// ---------- GIOCATORE (un bambino: basso e veloce) ----------
const SPD = { walk: 2.0, run: 3.75, crouch: 1.05 };
let trailX = 0, trailZ = 0;
function updPlayer(dt) {
  updCookie(dt); updCarillons(dt);
  if (P.hide) { P.hideT += dt; updBreath(dt); return; }
  G.breathUI = false; P.breathing = false; FX.breath = 0;
  if (P.trapped > 0) { P.trapped -= dt; P.moving = false; if (P.trapped <= 0) toast('Liberato… sanguini'); return; }
  for (const t of TRAPS) if (!t.sprung && t.lv === P.lv && Math.hypot(t.x - P.x, t.z - P.z) < .38) springTrap(t);
  updMouseTraps();
  let mx = IN.mx, mz = IN.mz;
  if (IN.keys.KeyW) mz = -1; if (IN.keys.KeyS) mz = 1; if (IN.keys.KeyA) mx = -1; if (IN.keys.KeyD) mx = 1;
  if (IN.keys.ShiftLeft) P.run = true; else if (!('ontouchstart' in window)) P.run = false;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const heavy = P.item === 'ladder' || (P.item === 'bucket' && P.full);
  const running = P.run && mag > .3 && P.stamina > .02 && !heavy && !P.crouch;
  P.stamina = Math.max(0, Math.min(1, P.stamina + (running ? -dt / 6 : dt / 9)));
  if (P.stamina < .05 && running) { SND.breath(.35); }
  const limp = 1 - Math.min(.3, G.strikes * .06) - (P.bleed > 0 ? .1 : 0);
  const sp = (P.crouch ? SPD.crouch : running ? SPD.run : SPD.walk) * (heavy ? .7 : 1) * mag * limp;
  P.moving = mag > .1; P.speed = sp;
  if (P.moving) {
    const a = Math.atan2(mx, mz) + P.yaw;
    const p = { x: P.x + Math.sin(a) * sp * dt, z: P.z + Math.cos(a) * sp * dt };
    collide(p, P.lv, .26);
    if (M.active && Math.abs(M.y - P.y) < 1.5) { const dx = p.x - M.x, dz = p.z - M.z, d = Math.hypot(dx, dz); if (d < .65 && d > 1e-4) { p.x = M.x + dx / d * .65; p.z = M.z + dz / d * .65; } }
    P.x = p.x; P.z = p.z;
    P.bob += dt * sp * 2.6; P.stepT -= dt * sp;
    if (P.stepT <= 0) {
      P.stepT = .62; const r = roomAt(P.x, P.z, P.lv);
      SND.stepPlayer(SND.surfaceOf(r ? r.floor : 'wood'), running, P.crouch);
      if (running) SND.noise(P.x, P.z, P.lv, .55, 'run'); else if (!P.crouch) SND.noise(P.x, P.z, P.lv, .08, 'walk');
    }
    if (!P.crouch) for (const c of OBJ.crunch) if (c.lv === P.lv && Math.hypot(c.x - P.x, c.z - P.z) < .55 && performance.now() - c.t > 700) {
      c.t = performance.now(); SND.crunchSnd(P.x, P.y, P.z); SND.noise(P.x, P.z, P.lv, .6, 'crunch');
      if (!G.crunchHint) { G.crunchHint = 1; toast('Crack! Le caramelle scricchiolano: passaci accovacciato'); }
    }
  }
  // ferito: lasci una scia di sangue e lei la annusa
  if (P.bleed > 0) {
    P.bleed -= dt;
    if (Math.hypot(P.x - trailX, P.z - trailZ) > .7) { trailX = P.x; trailZ = P.z; GORE.trail(P.x, P.z, P.lv); }
    G.bleedN = (G.bleedN || 0) - dt; if (G.bleedN <= 0) { G.bleedN = 3; SND.noise(P.x, P.z, P.lv, .3, 'blood'); }
  }
  if (inStair(P.x, P.z)) { P.y = stairY(P.z); P.lv = levelOf(P.y); } else P.y = LV_Y[P.lv];
  P.runningNow = running;
}
function updCamera(dt) {
  const eye = P.hide ? (HS.HK[P.hide.kind] || HS.HK.armadio).eye : (P.crouch ? .7 : 1.15);
  P.eye += (eye - P.eye) * Math.min(1, dt * 10);
  const bob = P.hide ? 0 : Math.sin(P.bob) * .03 * (P.runningNow ? 1.6 : 1);
  const limpRoll = G.strikes > 1 && P.moving ? Math.sin(P.bob * .5) * .015 * G.strikes : 0;
  if (P.hide) { const h = P.hide, k = (HS.HK[h.kind] || HS.HK.armadio).k; cam.position.set(h.x - Math.sin(h.yaw) * k, P.y + P.eye, h.z - Math.cos(h.yaw) * k); }
  else cam.position.set(P.x, P.y + P.eye + bob, P.z);
  // entrare/uscire dal nascondiglio: ti ci infili davvero (ti abbassi, ti giri, l'anta/il coperchio si chiude)
  let trYaw = null, trPitch = null;
  if (G.hideTr) {
    const tr = G.hideTr; tr.t += dt; const dur = tr.inn ? .6 : .4, k0 = Math.min(1, tr.t / dur), k = k0 * k0 * (3 - 2 * k0);
    const dip = Math.sin(k0 * Math.PI) * (tr.h.kind === 'letto' || tr.h.kind === 'baule' ? .25 : .1);
    cam.position.lerpVectors(tr.from, cam.position.clone(), k); cam.position.y -= dip;
    let dy = P.yaw - tr.yaw; while (dy > PI) dy -= PI * 2; while (dy < -PI) dy += PI * 2; trYaw = tr.yaw + dy * k; trPitch = tr.pitch + (P.pitch - tr.pitch) * k;
    $('hideMask').style.opacity = tr.inn ? Math.max(0, (k0 - .45) / .55) : 1;
    if (tr.inn && k0 >= 1 && !tr.shut) { tr.shut = 1; SND.at('step_wood1', tr.h.x, P.y + .8, tr.h.z, { vol: .5, rate: .55 }); FX.shake = .25; vib(20); }
    if (k0 >= 1) { G.hideTr = null; $('hideMask').style.opacity = ''; }
  }
  // la strega apre il tuo nascondiglio: uno spiraglio di luce
  if (G.peek) { G.peek.t -= dt; if (P.hide) $('hideMask').style.opacity = G.peek.t > 0 ? .25 + Math.random() * .2 : ''; if (G.peek.t <= 0) G.peek = null; }
  if (G.shakeHide) { const sh = G.shakeHide; sh.t -= dt; const o = sh.h.obj; if (!sh.base) sh.base = o.position.clone(); o.position.x = sh.base.x + Math.sin(sh.t * 60) * .015 * Math.max(0, sh.t); o.position.z = sh.base.z + Math.cos(sh.t * 50) * .01 * Math.max(0, sh.t); if (sh.t <= 0) { o.position.copy(sh.base); G.shakeHide = null; } }
  FX.shake = Math.max(0, FX.shake - dt * 2);
  const sh = FX.shake * .02;
  cam.rotation.set((trPitch ?? P.pitch) + (Math.random() - .5) * sh, (trYaw ?? P.yaw) + (Math.random() - .5) * sh, limpRoll + (P.runningNow ? Math.sin(P.bob) * .006 : 0), 'YXZ');
  updHandItem();
  // la lanterna trema quando lei è vicina
  const wn = M.active && M.lv === P.lv ? Math.max(0, 1 - Math.hypot(M.x - P.x, M.z - P.z) / 7) : 0;
  torch.intensity = P.torch && !P.hide ? 24 * (wn > .3 && Math.random() < wn * .45 ? .1 + Math.random() * .5 : .93 + Math.random() * .07) : 0;
  fill.intensity = P.hide ? .05 : .35;
  // luce sulle mani: lampade vicine + lanterna
  let lgt = .25; for (const L of lampL) if (L.intensity > 0) lgt = Math.max(lgt, Math.max(0, 1 - L.position.distanceTo(cam.position) / 6));
  HN.updHands({ dt, speed: P.hide ? 0 : P.moving ? P.speed : 0, run: P.runningNow, crouch: P.crouch, torch: P.torch && !P.hide, yaw: P.yaw, pitch: P.pitch, hold: G.holdA ? 1 : 0, gest: G.holdA && G.holdA.box ? SA.gesture(G.holdA.box) : G.holdA ? 'pull' : '', holdP: G.holdA && G.act && G.act.hold ? Math.min(1, G.holdA.t / G.act.hold) : 0, breath: !!(P.hide && IN.breath && G.breathUI), hidden: !!P.hide && !(IN.breath && G.breathUI), light: lgt, fear: FX.fear });
  SND.listen(P.x, P.y + P.eye, P.z, P.yaw, P.lv);
}

// ---------- TRAPPOLE DELLA STREGA ----------
const TRAPS = [];
function trapMesh() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x5a5450 }), rust = new THREE.MeshLambertMaterial({ color: 0x6a3018 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .02, 16), rust); base.position.y = .01; g.add(base);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.016, .06, 4), m); const a = (i / 8 - .5) * PI * .9; t.position.set(Math.sin(a) * .2, .03, s * Math.cos(a) * .2 * .6); g.add(t); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 4, 18), m); ring.rotation.x = PI / 2; ring.position.y = .02; g.add(ring);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .015, 10), m); plate.position.y = .025; g.add(plate);
  return g;
}
function addTrap(x, z, lv) {
  if (TRAPS.filter(t => !t.sprung).length >= 1 + Math.ceil(G.day / 2)) return;
  if (Math.hypot(x - P.x, z - P.z) < 1.2) return;
  const m = trapMesh(); m.position.set(x, LV_Y[lv], z); scene.add(m);
  TRAPS.push({ x, z, lv, m, sprung: false });
  say('trap');
}
function springTrap(t) {
  t.sprung = true; P.trapped = 3; P.crouch = false; P.bleed = 30;
  SND.at('metal_hit', t.x, LV_Y[t.lv], t.z, { vol: 1.4 }); SND.gore(.9); SND.pickAt(['bone1', 'bone2'], t.x, LV_Y[t.lv], t.z, { vol: 1.2 }); SND.childScream(G.me === 'Gretel', 1);
  SND.noise(t.x, t.z, t.lv, 1.0, 'trap'); FX.hurt = 1.5; bloodSplash(.7); FX.shake = 1.5; vib([100, 50, 200]);
  GORE.decal(t.x, t.z, t.lv, .9, 'splat', 1); GORE.decal(t.x, t.z, t.lv, .6, 'pool', 2); toast('UNA TAGLIOLA! Urli…');
  setTimeout(() => { scene.remove(t.m); }, 3200);
}
function clearTraps() { for (const t of TRAPS) scene.remove(t.m); TRAPS.length = 0; }

// ---------- BISCOTTI DA LANCIARE ----------
let flying = null;
function throwCookie() {
  P.item = null; HN.push(); const m = viewMesh('cookie'); scene.add(m);
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch + .15, P.yaw, 0, 'YXZ'));
  flying = { m, p: new THREE.Vector3(P.x, P.y + P.eye - .1, P.z), v: dir.multiplyScalar(9), lv: P.lv, t: 0 };
  SND.rustle();
}
function updCookie(dt) {
  if (!flying) return; const f = flying; f.t += dt;
  f.v.y -= 9.8 * dt; const np = f.p.clone().addScaledVector(f.v, dt);
  const floor = LV_Y[f.lv];
  const hitWall = !HS.freeAt(f.lv, np.x, np.z, .05) && np.y < floor + 2.4;
  if (hitWall) { f.v.x *= -.3; f.v.z *= -.3; np.x = f.p.x; np.z = f.p.z; }
  f.p.copy(np); f.m.position.copy(f.p); f.m.rotation.x += dt * 10;
  if (f.p.y <= floor + .01 || f.t > 3) {
    f.p.y = floor + .01; f.m.position.copy(f.p);
    SND.crunchSnd(f.p.x, f.p.y, f.p.z); SND.noise(f.p.x, f.p.z, f.lv, 1.1, 'cookie');
    const m = f.m; setTimeout(() => scene.remove(m), 4000); flying = null;
  }
}

// ---------- TRATTIENI IL FIATO ----------
function updBreath(dt) {
  const d = Math.hypot(M.x - P.x, M.z - P.z);
  const near = M.active && M.lv === P.lv && d < 5 && ['search', 'checkHide', 'investigate', 'chase', 'lurk'].includes(M.state);
  G.breathUI = near;
  const hold = IN.breath && near && P.breath > 0;
  if (hold) P.breath = Math.max(0, P.breath - dt / 5); else P.breath = Math.min(1, P.breath + dt / 3);
  FX.breath = hold ? .4 + (1 - P.breath) * .6 : 0; SND.muffle(hold ? .55 + (1 - P.breath) * .35 : P.hide ? .25 : 0);
  if (hold && P.breath < .3 && Math.random() < dt * 3) vib(20);
  P.breathing = near && !hold && d < 2.8;
  if (near && IN.breath && P.breath <= 0 && !G.gasped) { G.gasped = 1; SND.gasp(); SND.noise(P.x, P.z, P.lv, 1.0, 'gasp'); if (d < 7) M.seenHide = P.hide; }
  if (!IN.breath) G.gasped = 0;
  if (near && !G.breathHint) { G.breathHint = 1; hint('È vicina: TIENI PREMUTO "FIATO" per non farti sentire', 4); }
}

// ---------- LA STREGA CONTROLLA LE VIE DI FUGA ----------
const SAY = {
  trap: () => `${G.sib}: «Ha messo una tagliola dove ti ha perso…»`,
  learn_lure: () => `${G.sib}: «Non ci casca più con i biscotti!»`,
  close_call: () => `${G.sib}: «C’è mancato poco… si ricorderà di quel nascondiglio»`,
  relight: () => `${G.sib}: «Ha riacceso il forno!»`,
  ladder: () => `${G.sib}: «Ha tolto la scaletta dalla finestra!»`,
};
let sayT = 0;
function sibSay(k) { if (performance.now() - sayT < 4000) return; sayT = performance.now(); toast(SAY[k](), 3.5); }
CB.trap = (x, z, lv) => addTrap(x, z, lv);
CB.thrower = () => ({ x: P.x, z: P.z, lv: P.lv });
CB.roomLocked = () => !!(G.room && !G.room.out);
// ---------- SPAVENTI: la strega parla, appare e sparisce, sbatte le porte, spegne le luci ----------
const LINES = {
  search: ['Dove ti sei cacciato, dolcezza?', 'Sento l’odore della tua paura…', 'Vieni dalla nonna…', 'Esci fuori. Il forno è già caldo.', 'Non puoi nasconderti per sempre…', 'Ti troverò. Ti trovo sempre.'],
  chase: ['TI HO VISTO!', 'Corri, corri… tanto ti prendo.', 'Carne tenera!', 'Eccoti, topolino!'],
  close_call: ['Mmm… eppure ti sentivo qui…', 'Strano… giurerei di averti sentito.'],
  learn_lure: ['Un biscotto? Credi che sia stupida?', 'Lo stesso trucco due volte? No, piccolo.'],
  near: ['So che sei qui…', 'Ti sento respirare…', 'Il tuo cuoricino batte forte…'],
  quiet: ['{me}… dove sei, {me}?', 'La casa è grande… ma io la conosco tutta.', 'Tuo fratello piange. Lo senti?', 'Stasera si cena presto…'],
  appear: ['Ti vedo.', 'Cucù.', '…'],
};
function say(kind) {
  if (SAY[kind] && G.phase === 'play') sibSay(kind);
  const L = LINES[kind]; if (!L || G.phase !== 'play') return; const t = L[Math.floor(Math.random() * L.length)].replaceAll('{me}', G.me || 'bambino');
  const e = $('say'); e.textContent = '«' + t + '»'; e.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => e.style.opacity = 0, 3200);
  SND.play('sbreath', { vol: .55, rate: .75, bus: 'ui' });
}
CB.say = say;
const SC = { appT: 70, slamT: 80, sayT: 25, nearT: 0, app: null };
function scareReset() { SC.appT = 45 + Math.random() * 40; SC.slamT = 60 + Math.random() * 40; SC.sayT = 20; if (SC.app) appEnd(false); }
const camFwdTo = (x, z) => { const dx = x - P.x, dz = z - P.z; let a = Math.atan2(-dx, -dz) - P.yaw; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return Math.abs(a); };
function scares(dt) {
  if (G.phase !== 'play' || !M.active || M.script) { if (SC.app && G.phase !== 'play') appEnd(false); return; }
  const d = Math.hypot(M.x - P.x, M.z - P.z) + (M.lv !== P.lv ? 8 : 0), hard = D().hide;
  // l'apparizione: in fondo al corridoio, ferma, la testa piegata. Appena la guardi bene… sparisce
  if (SC.app) {
    const A = SC.app; A.t += dt; M.char.grp.position.set(M.x, M.y, M.z); cineL.position.set(M.x, M.y + 2.3, M.z); cineL.intensity = 1.6 + Math.random() * .4; M.char.grp.rotation.y = M.yaw = Math.atan2(P.x - M.x, P.z - M.z);
    const looking = camFwdTo(M.x, M.z) < .42 && HS.losClear(P.lv, P.x, P.z, M.x, M.z, false);
    if (looking) { if (!A.seen) { SND.stinger(); FX.fear = 1; FX.glitch = .35; vib([40, 30, 40]); if (Math.random() < .5) say('appear'); } A.seen += dt; }
    if (A.seen > .8 || A.t > 6 || P.hide) appEnd(true);
    return;
  }
  SC.appT -= dt * (DIR.adapt && DIR.quietT > 60 ? 1.6 : 1) * (.7 + hard * .3);
  if (SC.appT <= 0 && !P.hide && G.dayT > 35 && (M.state === 'patrol' || M.state === 'idle' || M.state === 'lurk') && d > 12) appStart();
  // porte che sbattono da sole
  SC.slamT -= dt;
  if (SC.slamT <= 0) {
    SC.slamT = 70 + Math.random() * 70;
    const ds = Object.values(H.doors).filter(o => !o.ext && !o.locked && o.lv === P.lv && o.target > .5 && Math.hypot((o.a === 'x' ? o.c : o.p) - P.x, (o.a === 'x' ? o.p : o.c) - P.z) < 9);
    const o = ds[Math.floor(Math.random() * ds.length)];
    if (o) { const cx = o.a === 'x' ? o.c : o.p, cz = o.a === 'x' ? o.p : o.c; openDoor(o, cx, cz, 0); o.speed = 9; SND.sfxAt('slam2', cx, LV_Y[o.lv] + 1, cz, { vol: 1.2 }); FX.shake = .5; vib(60); G.lightsOut = .3; }
  }
  // la voce
  SC.sayT -= dt; SC.nearT -= dt;
  if (P.hide && d < 4.5 && SC.nearT <= 0) { SC.nearT = 14; say('near'); }
  else if (SC.sayT <= 0) {
    SC.sayT = 14 + Math.random() * 12;
    if ((M.state === 'search' || M.state === 'investigate') && d < 16) say('search');
    else if (Math.random() < .35) say('quiet');
  }
}
function appStart() {
  for (const dd of [8, 7, 6]) for (const off of [0, .2, -.2, .35, -.35]) {
    const x = P.x - Math.sin(P.yaw + off) * dd, z = P.z - Math.cos(P.yaw + off) * dd;
    if (!roomAt(x, z, P.lv) || inStair(x, z) || !HS.freeAt(P.lv, x, z, .45) || !HS.losClear(P.lv, P.x, P.z, x, z, false)) continue;
    if (G.room && !G.room.out && P.lv === 1 && x < 8 && z < 8) continue;
    SC.app = { t: 0, seen: 0, save: { x: M.x, z: M.z, lv: M.lv, y: M.y, yaw: M.yaw, state: M.state, tgt: M.tgt, path: M.path, pi: M.pi } };
    M.x = x; M.z = z; M.lv = P.lv; M.y = LV_Y[P.lv]; M.frozen = true; M.char.play('Idle_Loop', 0); M.hum.vol(0);
    return;
  }
  SC.appT = 8; // riprova tra poco
}
function appEnd(blink) {
  const s = SC.app.save; SC.app = null; cineL.intensity = 0; SC.appT = (90 + Math.random() * 80) / (.6 + D().hide * .4);
  if (blink) { G.lightsOut = .35; FX.glitch = .9; FX.dark = .85; setTimeout(() => FX.dark = 0, 140); SND.sfx('jump1', { vol: .35 }); }
  Object.assign(M, s); M.frozen = false;
}
function witchApparitionPose() { if (SC.app && M.char.bones.Head) M.char.bones.Head.rotateZ(.55 + Math.sin(performance.now() * .02) * .04); }
CB.checkHide = (h, inside) => {
  G.shakeHide = { h, t: .7 }; SND.creak(h.x, LV_Y[h.lv] + 1, h.z, .9);
  if (inside) { G.peek = { t: .9 }; FX.fear = 1; vib([30, 30, 30]); }
};
CB.spotted = () => { say('chase'); FX.glitch = .6; SND.stab(); FX.fear = 1; FX.flash = .15; vib([60, 40, 60]); };
CB.guard = mm => {
  const o = OBJ.oven;
  if (!o.on && !o.rope && mm.lv === 0 && Math.hypot(mm.x - o.x, mm.z - o.z) < 3.5) { o.on = true; o.fire.visible = true; SND.fire(o.x - 1, 0, o.z, 1.5); SND.laugh(mm.x, mm.y, mm.z); say('relight'); }
  const w = OBJ.win;
  if (w.placed && mm.lv === 0 && Math.hypot(mm.x - w.x, mm.z - w.z) < 3) {
    w.placed = false; w.ladder.visible = false;
    const fl = OBJ.spots.filter(s => s.floor && Math.hypot(s.x - w.x, s.z - w.z) > 8); const s = fl[Math.floor(Math.random() * fl.length)];
    if (s) spawnItem('ladder', s.x, s.y, s.z, s.lv); SND.laugh(mm.x, mm.y, mm.z); say('ladder');
  }
};

// ---------- IL FRATELLO ----------
function sibUpdate(dt) {
  const s = G.sibChar; if (!s) return;
  s.mixer.update(dt);
  if (G.phase !== 'play') return;
  if (G.freed && G.sibPath) {
    const t = G.sibPath; const dx = t.x - s.grp.position.x, dz = t.z - s.grp.position.z, d = Math.hypot(dx, dz);
    if (d > .1) { s.grp.position.x += dx / d * Math.min(d, dt * 2.2); s.grp.position.z += dz / d * Math.min(d, dt * 2.2); s.grp.rotation.y = Math.atan2(dx, dz); s.play('Jog_Fwd_Loop', .2); }
    else { s.play('Idle_Loop', .3); s.grp.rotation.y = PI; G.sibPath = null; }
  }
  G.sibT -= dt;
  if (G.sibT <= 0) {
    G.sibT = 6; const near = M.active && M.lv === 0 && Math.hypot(M.x - 16.6, M.z - 4) < 7;
    const pd = Math.hypot(P.x - 16.6, P.z - 5.5);
    if (near && P.lv === 0 && pd < 9) { toast(`${G.sib}: «Arriva! Nasconditi!»`); SND.hello(); }
  }
}
function sibFree() {
  const c = OBJ.cage; G.cageAnim = 0;
  G.sibPath = { x: 16.5, z: 1.9 };
  setTimeout(() => { const s = G.sibChar; s.grp.position.set(c.cx - .5, 0, c.cz - 1.1); }, 400);
}
function sibInCage() { const c = OBJ.cage, s = G.sibChar; s.grp.visible = true; s.grp.position.set(c.cx, 0, c.cz); s.grp.rotation.y = PI; s.play('Crouch_Idle_Loop', 0); }

// ---------- REGIA DELLA CASA ----------
const _hd = new THREE.Vector3(), _lk = new THREE.Vector3();
function director(dt) {
  scares(dt);
  G.thunderT -= dt;
  if (G.thunderT <= 0) { G.thunderT = 25 + Math.random() * 40; SND.thunder(() => setTimeout(() => { G.flash = 1; if (EXT.visible) FX.flash = .35; }, 100)); }
  if (G.flash > 0) { G.flash = Math.max(0, G.flash - dt * 2.5); WIN.uniforms.uFlash.value = G.flash > .5 ? 1 : G.flash * 1.2; hemi.intensity = (EXT.visible ? 1.1 : HEMI) + G.flash * 1.4; moonL.intensity = EXT.visible ? 2.4 + G.flash * 3 : 0; }
  WIN.uniforms.uT.value += dt;
  G.tickT -= dt; if (G.tickT <= 0 && OBJ.clock) { G.tickT = 1; const b = OBJ.clock.userData.box; G.tock = !G.tock; if (P.lv === 0) SND.tick((b.min.x + b.max.x) / 2, 1.5, (b.min.z + b.max.z) / 2, G.tock); }
  G.dripT -= dt; if (G.dripT <= 0) { G.dripT = 1.4 + Math.random() * 2; const d = OBJ.drip; if (d && d.lv === P.lv && Math.hypot(d.x - P.x, d.z - P.z) < 8) SND.drip(d.x, d.y, d.z); }
  const ov = OBJ.oven; if (ov.on) { const f = .8 + Math.random() * .3; ov.light.intensity = 3 * f; ov.fireM.color.setRGB(1, .35 + Math.random() * .15, .1); }
  if (ov.grateFall !== undefined && ov.grate.rotation.z > -1.5) { ov.grateFall += dt * 4; ov.grate.rotation.z = -Math.min(1.5, ov.grateFall * ov.grateFall); ov.grate.position.y = .95 - Math.min(1.5, ov.grateFall * ov.grateFall) * .3; }
  for (const pk of OBJ.win.planks) { const v = pk.userData.v; if (!v) continue; if (v.t > 0) { v.t -= dt; continue; } if (pk.position.y > -1.5) { v.vy -= 9.8 * dt; pk.position.y += v.vy * dt; pk.position.z += v.vz * dt; pk.rotation.z += v.r * dt; } else pk.visible = false; }
  const sf = OBJ.safe; if (sf.open && sf.door.rotation.y > -1.6) sf.door.rotation.y -= dt * 2;
  const vt = OBJ.vent; if (vt && vt.fall !== undefined && vt.fall < 1) { vt.fall = Math.min(1, vt.fall + dt * 3); vt.grate.rotation.x = vt.fall * 1.5; vt.grate.position.set(0, -.2 * vt.fall, .02 + .25 * vt.fall); }
  if (G.phase === 'play' && G.room && !G.room.out && G.roomHintT > 0) { G.roomHintT -= dt; if (G.roomHintT <= 0) hint(ROOM_HINT[G.room.method], 6); }
  { const C = OBJ.cellar; if (C) { if (G.hatchAnim !== undefined && !HATCH.locked && C.lid.rotation.x > -1.9) C.lid.rotation.x -= dt * 3;
    for (const b of C.boards) { const v = b.userData.v; if (!v || !b.visible) continue; v.t += dt; v.vy -= 9.8 * dt; b.position.x += v.vx * dt; b.position.y += v.vy * dt; b.rotation.z += v.r * dt; if (b.position.y < .02 && v.vy < 0) { b.position.y = .02; v.vy = 0; v.vx *= .3; v.r = 0; } }
    if (G.gateAnim !== undefined && C.gateOpen && C.gate.rotation.y < 1.7) C.gate.rotation.y += dt * 1.5; } }
  if (G.cageAnim !== undefined && OBJ.cage.open && OBJ.cage.doorG.rotation.y > -1.6) OBJ.cage.doorG.rotation.y -= dt * 3;
  G.lampT -= dt;
  const vx = G.phase === 'play' ? P.x : cam.position.x, vz = G.phase === 'play' ? P.z : cam.position.z, vlv = G.phase === 'play' ? P.lv : (cam.position.y > LV_Y[1] + .3 ? 1 : cam.position.y < -.9 ? 2 : 0);
  if (G.lampT <= 0) {
    G.lampT = .4;
    const ls = H.lamps.filter(l => l.lv === vlv).sort((a, b) => Math.hypot(a.x - vx, a.z - vz) - Math.hypot(b.x - vx, b.z - vz));
    lampL.forEach((L, i) => { const l = ls[i]; if (l) { L.position.set(l.x, l.y - .1, l.z); L.userData.l = l; } else L.userData.l = null; });
  }
  const near = M.active ? Math.max(0, 1 - Math.hypot(M.x - P.x, M.z - P.z) / 9) * (M.lv === P.lv ? 1 : .3) : 0;
  // le luci impazziscono quando è vicina; a volte si spengono del tutto per un attimo
  G.lightsOut = Math.max(0, (G.lightsOut || 0) - dt);
  for (const l of H.lamps) {
    l.bz = (l.bz || 0) - dt; if (l.bz <= 0 && Math.random() < dt * .15) l.bz = .05 + Math.random() * .25; // ronzio: ogni tanto la lampadina perde colpi
    let fl = l.bz > 0 ? (Math.random() < .5 ? .15 : .6) : .9 + Math.random() * .1;
    if (near > .2 && Math.random() < near * .45) fl = Math.random() < .35 ? 0 : .15;
    if (near > .6 || G.lightsOut > 0) fl = 0; // quando è addosso a te, la luce muore
    l.halo.material.opacity = l.base * fl; l.flick = fl;
  }
  lampL.forEach(L => { const l = L.userData.l; L.intensity = EXT.visible ? 0 : l ? 2.4 * (l.flick ?? 1) : 0; });
  G.cullT = (G.cullT || 0) - dt;
  if (G.cullT <= 0) { G.cullT = .2; if (G.phase === 'play') HS.cullUpdate(P.x, P.z, P.lv, inStair(P.x, P.z)); else HS.cullUpdate(cam.position.x, cam.position.z, vlv, true); }
  const T = SND.TENSION; T.dist = M.active ? Math.hypot(M.x - P.x, M.z - P.z) + Math.abs(M.lv - P.lv) * 6 : 99; T.hidden = !!P.hide;
  T.level = M.state === 'chase' ? 2 : (M.state === 'investigate' || M.state === 'search' || M.state === 'checkHide') ? 1 : 0;
  T.wx = M.x; T.wy = M.y + 1.6; T.wz = M.z;
  SND.director(dt);
  FX.fear = G.phase === 'play' ? Math.min(1, (T.level === 2 ? .7 : 0) + Math.max(0, 1 - T.dist / 8) * .7) : FX.fear * .98;
  FX.pulse = Math.max(0, FX.pulse - dt * 3);
  // suoni lontani della casa
  if (G.phase === 'play') { G.distT -= dt; if (G.distT <= 0) { G.distT = 20 + Math.random() * 35; const r = HS.ROOMS[Math.floor(Math.random() * HS.ROOMS.length)]; if (roomAt(P.x, P.z, P.lv) !== r) { const pt = HS.randomPointIn(r.id); SND.distant(pt.x, LV_Y[pt.lv] + 1, pt.z); } } }
  GORE.updGore(dt, vx, vz, vlv, (x, y, z) => SND.drip(x, y, z));
  // topi
  if (G.phase === 'play' && OBJ.rats) for (const r of OBJ.rats) {
    if (r.lv !== P.lv) continue;
    const d = Math.hypot(r.x - P.x, r.z - P.z);
    if (r.run <= 0 && d < 2.3) { const a = Math.atan2(r.x - P.x, r.z - P.z) + (Math.random() - .5) * 1.2; r.vx = Math.sin(a) * 3.2; r.vz = Math.cos(a) * 3.2; r.run = .5 + Math.random() * .5; SND.sfxAt('scr_m1', r.x, P.y + .1, r.z, { vol: .25, rate: 3.2 + Math.random() }); }
    if (r.run > 0) { r.run -= dt; const nx = r.x + r.vx * dt, nz = r.z + r.vz * dt; if (HS.freeAt(r.lv, nx, nz, .12)) { r.m.position.x += nx - r.x; r.m.position.z += nz - r.z; r.x = nx; r.z = nz; } else { const t = r.vx; r.vx = -r.vz; r.vz = t; } r.m.rotation.y = Math.atan2(r.vx, r.vz); r.m.position.y = r.y0 + Math.abs(Math.sin(G.flash + performance.now() * .03)) * .015; }
  }
  updExterior(dt, cam);
  if (EXT.visible) { outFill.position.set(cam.position.x, cam.position.y + 3, cam.position.z); outFill.intensity = 5; if (EXT.porch) porchL.position.set(EXT.porch.x, EXT.porch.y, EXT.porch.z + .4); porchL.intensity = 9 * (.9 + Math.random() * .1); } else outFill.intensity = porchL.intensity = 0;
  if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) hint(''); }
}
SND.S.onBeat = v => { FX.pulse = v; if (G.phase === 'play' && v > .7) vib(18); };

// ---------- CATTURA ----------
const cb = { caught() { caught(); }, caughtInHide() { caught(); } };
function caught() {
  if (G.phase !== 'play') return;
  if (SC.app) appEnd(false);
  G.phase = 'caught'; P.dead = true; IN.breath = false;
  if (P.hide) unhide(); G.hideTr = null; G.peek = null;
  M.frozen = true; M.state = 'grab';
  const dx = M.x - P.x, dz = M.z - P.z, d = Math.hypot(dx, dz) || 1;
  P.yaw = Math.atan2(-dx, -dz); P.pitch = .3;
  M.x = P.x + dx / d * 1.25; M.z = P.z + dz / d * 1.25; M.yaw = Math.atan2(P.x - M.x, P.z - M.z);
  M.char.grp.position.set(M.x, M.y, M.z); M.char.grp.rotation.y = M.yaw; _lk.set(M.x, M.y + 1.6, M.z);
  M.char.play('Idle_Loop', 0); G.lunge = { t: 0, sx: M.x, sz: M.z, ex: P.x + dx / d * .85, ez: P.z + dz / d * .85 }; G.fall = 0;
  SND.jumpscare(); SND.laugh(M.x, M.y, M.z); FX.flash = .3; FX.fear = 1; vib([200, 80, 300]);
  learnRoom((roomAt(P.x, P.z, P.lv) || {}).id, 3); MEM.caught++; memSave();
  dirAdjust(G.dayT < 90 ? -.22 : G.dayT < 200 ? -.14 : -.07); // presa subito: la prossima volta un po' più clemente
  const px = P.x, pz = P.z, plv = P.lv; G.catchAt = { x: px, z: pz, lv: plv };
  $('hud').style.display = 'none';
  if (G.day >= maxDays()) { // l'ultima volta non ti riporta in camera: ti porta al forno
    setTimeout(() => { M.char.play('Melee_Hook', .05, false, 1.4); }, 350);
    setTimeout(() => { SND.sfx('stab1', { vol: 1.4 }); SND.gore(1); bloodSplash(.6); FX.hurt = 1.1; FX.shake = 3; SND.childScream(G.me === 'Gretel', 1.2); }, 750);
    setTimeout(() => { fade(true); SND.sfx('lose', { vol: .8 }); }, 1700);
    setTimeout(afterCaught, 2600); return;
  }
  // la presa: ti afferra, poi uno dei tre modi in cui ti riporta in cameretta (mai lo stesso due volte di fila)
  const vs = ['drag', 'carry', 'knock'].filter(v => v !== G.lastCatch), v = vs[Math.floor(Math.random() * vs.length)]; G.lastCatch = v;
  if (v === 'knock') { setTimeout(() => M.char.play('Melee_Hook', .05, false, 1.4), 300); setTimeout(() => { SND.sfx('stab2', { vol: 1.2 }); SND.gore(.8); bloodSplash(.5); FX.hurt = 1.2; FX.flash = .6; FX.shake = 3; vib(200); }, 650); }
  else { setTimeout(() => { M.char.play('Zombie_Scratch', .1); SND.childScream(G.me === 'Gretel', 1.1); FX.shake = 2; vib([80, 40, 120]); }, 400); }
  setTimeout(() => fade(true), v === 'knock' ? 800 : 1300);
  setTimeout(() => catchCine(v), v === 'knock' ? 1500 : 1900);
}
// percorso reale nella casa (navigazione) dal punto della cattura fino alla porta della cameretta
function catchRoute() {
  const N = H.nav, a = HS.nearestNode(G.catchAt.x, G.catchAt.z, G.catchAt.lv, false), b = HS.nearestNode(9.4, 4, 1, false), p = HS.findPath(a, b) || [];
  const pts = [new THREE.Vector3(G.catchAt.x, LV_Y[G.catchAt.lv], G.catchAt.z)];
  for (const i of p) pts.push(new THREE.Vector3(N[i].x, N[i].y ?? LV_Y[N[i].lv], N[i].z));
  pts.push(new THREE.Vector3(9.3, LV_Y[1], 4), new THREE.Vector3(7.2, LV_Y[1], 4), new THREE.Vector3(5.6, LV_Y[1], 3.6));
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const len = cum[cum.length - 1];
  const at = (d, out = new THREE.Vector3()) => { d = Math.max(0, Math.min(len, d)); let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const k = (d - cum[i - 1]) / Math.max(1e-4, cum[i] - cum[i - 1]); return out.copy(pts[i - 1]).lerp(pts[i], k); };
  return { len, at };
}
const _cv = new THREE.Vector3(), _cw = new THREE.Vector3(), _cd = new THREE.Vector3();
function catchCine(v) {
  G.phase = 'cine'; FX.blood = Math.min(FX.blood, .5); if (v === 'knock') { $('cineBlack').style.opacity = 1; setTimeout(() => fade(false), 50); }
  const w = M.char, R = catchRoute(), door = H.doors.d_c1, me = G.meChar, Y1 = LV_Y[1];
  const dur = Math.max(5, Math.min(9, R.len / 1.7));
  for (const d of Object.values(H.doors)) if (!d.ext && d.id !== 'd_tana') { d.locked = false; openDoor(d, d.a === 'x' ? d.c - 1 : d.p, d.a === 'x' ? d.p : d.c - 1, 1); d.speed = 40; }
  openDoor(door, 9, 4, 1); door.speed = 40;
  actor(w, R.at(0).x, R.at(0).y, R.at(0).z, 0, v === 'carry' ? 'Walk_Carry_Loop' : 'Walk_Loop');
  let trailD = 0;
  const walkW = (k, offset = 0) => { const d = k * R.len; R.at(d, _cw); R.at(d + .3, _cd); w.grp.position.copy(_cw); w.grp.rotation.y = Math.atan2(_cd.x - _cw.x, _cd.z - _cw.z) || w.grp.rotation.y; return d; };
  const head = () => { w.bones.Head.getWorldPosition(_hd); return _hd; };
  const endRoom = (line) => [
    { dur: 2.2, cam: [[2.2, Y1 + 1.4, 1.4], [2.4, Y1 + 1.3, 1.6]], look: [[7.6, Y1 + 1, 4]], sub: line[0], voice: true,
      start() { actor(w, 7.0, Y1, 4, -PI / 2, 'OverhandThrow'); actor(me, 6.6, Y1 + .5, 4, -PI / 2); me.pose && me.pose('LayToIdle', 0); FX.dark = 0; fade(false); },
      upd(k) { const q = Math.min(1, k * 1.6); me.grp.position.set(6.6 - q * 3.0, Y1 + .5 * (1 - q) + Math.sin(q * PI) * .5, 4 - q * 1.6); me.grp.rotation.z = q * 1.2; },
      on: [[.55, () => { SND.bodyfall(3.8, Y1, 2.6); FX.shake = .8; }]] },
    { dur: 3, cam: [[2.4, Y1 + 1.3, 1.6]], look: [[7.6, Y1 + 1.2, 4]], sub: line[1], voice: true,
      start() { w.play('Idle_Talking_Loop', .2); }, on: [[1.2, () => SND.laugh(7, Y1 + 1, 4)], [2.1, () => { w.play('Walk_Loop', .2); }]],
      upd(k, dt, t) { if (t > 2.1) { w.grp.rotation.y = PI / 2; w.grp.position.x = 7 + (t - 2.1) * 1.6; } } },
    { dur: 2.6, cam: [[2.4, Y1 + 1.3, 1.6]], look: [[7.6, Y1 + 1.1, 4]],
      start() { w.grp.visible = false; openDoor(door, 4, 4, 0); door.speed = 6; setTimeout(() => { SND.sfx('slam', { vol: 1.2 }); FX.shake = .7; }, 300); setTimeout(() => SND.locked(8, Y1 + 1, 4), 1000); },
      sub: 'Clic. Di nuovo chiuso a chiave.' },
  ];
  let shots;
  if (v === 'drag') shots = [
    { dur, sub: 'Ti afferra per i capelli e ti trascina via.', rollFix: .25, start() { fade(false); SND.childScream(G.me === 'Gretel', 1); },
      cam: (k) => { const d = k * R.len; R.at(d - 1.1, _cv); _cv.y += .32; _cv.x += (Math.random() - .5) * .02; return _cv; }, look: head,
      upd(k, dt) { const d = walkW(k); w.mixer.timeScale = Math.max(1, R.len / dur / 1.3); if (d - trailD > .55) { trailD = d; const p = R.at(d - 1.0); GORE.trail(p.x, p.z, levelOf(p.y + .1)); } FX.hurt = Math.max(FX.hurt, .25); },
      on: [[1.5, () => SND.laugh(w.grp.position.x, w.grp.position.y + 1.5, w.grp.position.z)], [dur * .6, () => SND.childScream(G.me === 'Gretel', .7)]], end() { w.mixer.timeScale = 1; } },
    ...endRoom(['«Smettila di scappare.»', '«Più ti agiti, più la carne diventa dura.»']),
  ];
  else if (v === 'carry') shots = [
    { dur, sub: 'Ti carica in spalla come un sacco di farina.', start() { fade(false); },
      cam: (k) => { const d = walkW(k); R.at(d, _cv); R.at(d + .3, _cd); _cd.sub(_cv).normalize(); _cv.addScaledVector(_cd, -.62); _cv.y += 1.5; return _cv; },
      look: (k) => { const d = k * R.len; R.at(d - 2.6, _cw); _cw.y += .1; return _cw; }, rollFix: (k, t) => PI + Math.sin(t * 6) * .05,
      upd() { w.mixer.timeScale = Math.max(1, R.len / dur / 1.3); FX.breath = .3; },
      on: [[1.2, () => SND.laugh(w.grp.position.x, w.grp.position.y + 1.5, w.grp.position.z)], [dur * .5, () => { toastSub('«Ancora troppo magro…»'); }]], end() { w.mixer.timeScale = 1; FX.breath = 0; } },
    ...endRoom(['«Ancora troppo magro.»', '«Domani mangerai. Che tu lo voglia o no.»']),
  ];
  else shots = [
    { dur: 3.2, black: true, sub: 'Buio.', start() { SND.muffle(.8); SND.drip(P.x, P.y, P.z); setTimeout(() => SND.stepMonster && SND.stepMonster(P.x, P.y, P.z), 900); } },
    { dur: 3.5, black: true, sub: 'Qualcosa ti trascina. Gradini. Una porta.', start() { SND.creak(P.x, P.y + 1, P.z, .8); setTimeout(() => SND.sfx('door_creak', { vol: .6 }), 1200); } },
    { dur: 5, fov: 60, cam: [[3.2, Y1 + .75, 1.2], [3.2, Y1 + .9, 1.25]], look: [[7.2, Y1 + 1.6, 4.1]], rollFix: (k) => .5 * (1 - k), sub: 'Ti svegli sul letto. Lei è sulla porta.',
      start() { SND.muffle(.3); actor(w, 7.1, Y1, 4.05, -PI / 2, 'Idle_Loop'); }, upd(k, dt, t) { FX.dark = Math.max(0, .9 * (1 - k * 1.4) + (Math.sin(t * 5) > .7 ? .5 * (1 - k) : 0)); FX.breath = .5 * (1 - k); },
      on: [[2.8, () => { w.play('Idle_Talking_Loop', .2); }]], end() { FX.dark = 0; FX.breath = 0; SND.muffle(0); } },
    { dur: 3.4, fov: 72, cam: [[3.2, Y1 + .95, 1.3]], look: [[7.2, Y1 + 1.7, 4.1]], sub: '«La prossima volta, il forno.»', voice: true, on: [[1.4, () => SND.laugh(7, Y1 + 1.4, 4)], [2.3, () => { w.play('Walk_Loop', .2); }]],
      upd(k, dt, t) { if (t > 2.3) { w.grp.rotation.y = PI / 2; w.grp.position.x = 7.1 + (t - 2.3) * 1.6; } } },
    { dur: 2.6, cam: [[3.2, Y1 + .95, 1.3]], look: [[7.4, Y1 + 1.3, 4]], sub: 'Clic.', start() { w.grp.visible = false; openDoor(door, 4, 4, 0); door.speed = 6; setTimeout(() => { SND.sfx('slam', { vol: 1.1 }); FX.shake = .6; }, 300); setTimeout(() => SND.locked(8, Y1 + 1, 4), 1000); } },
  ];
  playCine(cam, shots, () => { hideActors(); w.mixer.timeScale = 1; FX.dark = 0; FX.breath = 0; SND.muffle(0); fade(true); setTimeout(afterCaught, 500); });
}
function toastSub(t) { const e = $('cineSub'); if (e) { e.textContent = t; e.classList.add('voice'); } }
const INJ = [
  f => `Ti ha trascinato per i capelli fino in cameretta.\nCon i denti ti ha strappato ${f}.`,
  f => `Ti ha tagliato ${f} con la mannaia.\n«Un assaggio», ha detto, leccandosi le dita.`,
  f => `Ti ha chiuso al buio con i resti dell’ultimo bambino.\nAl risveglio, ti mancava ${f}.`,
  f => `Ti ha appeso a testa in giù per farti scolare.\nPoi ha preso ${f}, per il brodo.`,
];
function afterCaught() {
  G.strikes++; G.day++;
  if (G.day > maxDays()) { gameOver(); return; }
  if (P.item) { const c = G.catchAt || P; spawnItem(P.item, c.x, LV_Y[c.lv], c.z, c.lv, 0, P.full); P.item = null; P.full = false; }
  const f = HN.loseFinger(-1) || 'un pezzo d’orecchio';
  bloodSplash(1.2);
  cards([{ t: dayName(G.day), s: (G.day === maxDays() ? `L’ultimo giorno. Stasera il forno sarà pronto.\nTi manca ${f}. Zoppichi.` : INJ[(G.strikes - 1) % INJ.length](f)) + (MEM.caught > 2 ? '\n\nLa strega impara. Non rifare le stesse mosse.' : '') }], () => startDay(false));
}
function gameOver() {
  G.phase = 'cine'; env(false); show('title', false); show('card', false); FX.blood = 0;
  const o = OBJ.oven, w = M.char; M.active = false; w.grp.visible = true;
  o.on = true; o.fire.visible = true;
  fade(false);
  playCine(cam, [
    { dur: 5, cam: [[5.2, 1.3, 2.4], [3.6, 1.1, 3.0]], look: [[.9, 1.1, 3.5], [.9, .9, 3.5]], sub: 'Il quinto giorno.', start() { w.grp.position.set(2.4, 0, 4.9); w.grp.rotation.y = -PI / 2 - .4; w.play('Idle_Loop', 0); }, upd() { w.mixer.update(1 / 60); o.light.intensity = 4 + Math.random() * 2; } },
    { dur: 4.5, cam: [[2.6, 1.0, 2.2], [2.2, .9, 2.6]], look: [[.85, .9, 3.5]], sub: '«Ecco il mio dolcetto…»', voice: true, start() { SND.laugh(2.4, 0, 4.9); SND.fire(.9, 0, 3.5, 4); }, upd(k) { w.mixer.update(1 / 60); o.light.intensity = 5 + Math.random() * 3; FX.fear = .8; } },
    { dur: 4, cam: [[1.9, .9, 3.5], [1.2, .9, 3.5]], look: [[.2, .9, 3.5]], shake: .02, start() { SND.childScream(G.me === 'Gretel', 1.3); setTimeout(() => SND.sfx('metal_close', { vol: 1.4 }), 1800); setTimeout(() => { FX.hurt = 2; bloodSplash(1); }, 1800); }, upd(k) { FX.dark = Math.max(0, k * 1.3 - .3); o.light.intensity = 8; } },
    { dur: 5, black: true, sub: OVER.split('\n')[0], start() { FX.dark = 0; SND.sfx('lose'); } },
  ], () => {
    FX.dark = 0; G.phase = 'over';
    $('cardT').textContent = 'Fine della fiaba'; $('cardS').textContent = OVER;
    $('cardB').textContent = 'Menu'; show('card', true);
    $('cardB').onclick = () => { show('card', false); toTitle(); };
  });
}

// ---------- FLUSSO ----------
function newGame() {
  { const m = G.introMus; G.introMus = null; if (m) try { const t = m.src.context.currentTime; m.g.gain.setTargetAtTime(0, t, .3); m.src.stop(t + 1.5); } catch (e) { } }
  G.day = 1; G.strikes = 0; G.freed = false; G.room = null; G.sibPath = null; G.firstPick = 0; G.crunchHint = 0; G.code = false; M.rage = 0;
  resetEscapes(); scatterItems(); SA.reset(OBJ.boxes); clearTraps(); P.item = null; P.full = false; P.bleed = 0; MEM.games++; memSave(); HN.resetHands();
  for (const d of Object.values(H.doors)) { d.locked = !!d.ext; d.target = 0; d.open = 0; d.pivot.rotation.y = d.base; }
  H.doors.d_tana.locked = true;
  sibInCage(); if (G.meChar) G.meChar.grp.visible = false;
  for (const f of OBJ.flies || []) if (!f.snd) f.snd = SND.buzzAt(f.x, f.y, f.z);
  delete OBJ.oven.grateFall;
  startDay(true);
}
// ---------- LA CAMERETTA: ogni giorno ti chiude dentro, e ogni giorno l'uscita è diversa ----------
const ROOM_DOORS = ['d_c1', 'd_c1c2'], ROOM_ITEMS = ['k_room', 'pin', 'coin'];
const ROOM_HINT = { key: 'La chiave è da qualche parte qui…', pin: 'Una forcina potrebbe aprire la serratura', vent: 'C’è una grata d’aerazione nel muro…', hinge: 'I cardini della porta sembrano allentati' };
function setupRoom() {
  const all = ['key', 'pin', 'vent', 'hinge'].filter(m => !G.room || m !== G.room.method);
  const method = all[Math.floor(Math.random() * all.length)];
  G.room = { method, out: false };
  for (const id of ROOM_DOORS) { const d = H.doors[id]; d.locked = true; d.roomLock = true; d.target = 0; d.open = 0; d.pivot.rotation.y = d.base; }
  for (const i of [...OBJ.items]) if (ROOM_ITEMS.includes(i.id)) removeItem(i);
  if (ROOM_ITEMS.includes(P.item)) P.item = null;
  const boxes = OBJ.boxes.filter(b => b.room === 'cameretta');
  for (const b of boxes) { if (ROOM_ITEMS.includes(b.item)) b.item = null; b.searched = false; }
  SA.reset(boxes);
  const v = OBJ.vent; v.on = method === 'vent'; v.g.visible = v.on; v.open = false; v.grate.position.set(0, 0, .02); v.grate.rotation.set(0, 0, 0); v.screws.forEach(s => s.visible = true); delete v.fall;
  const id = { key: 'k_room', pin: 'pin', vent: 'coin' }[method];
  if (id) {
    const free = boxes.filter(b => !b.item);
    if (free.length && Math.random() < .7) free[Math.floor(Math.random() * free.length)].item = id;
    else { const p = HS.randomPointIn('cameretta', .3); spawnItem(id, p.x, LV_Y[1], p.z, 1, Math.random() * PI); }
  }
}
function unlockRoom() { for (const id of ROOM_DOORS) { const d = H.doors[id]; d.locked = false; } G.room.out = true; }
function crawl() {
  const v = OBJ.vent; G.phase = 'crawl'; SND.rustle(); SND.noise(v.x, v.z, 1, .2);
  fade(true, () => { P.x = v.out.x; P.z = v.out.z; P.lv = 1; P.y = LV_Y[1]; P.yaw = -PI / 2; P.pitch = -.1; P.crouch = true; $('bCro').classList.add('on'); unlockRoom(); G.phase = 'play'; fade(false); toast('Sei fuori dalla cameretta', 2); }, 900);
}
// scivolo dei panni: dal bagno giù in dispensa, in un attimo (lei non ti segue di lì)
// scendere/salire dalla botola: un momento al buio sulla scala a pioli
function cellarGo(down) {
  if (P.item === 'ladder') dropItem();
  G.phase = 'crawl'; SND.creak(HATCH.x, P.y, HATCH.z, .9); SND.noise(HATCH.x, HATCH.z, P.lv, .25);
  fade(true, () => {
    if (down) { P.lv = 2; P.y = LV_Y[2]; P.x = HATCH.x; P.z = HATCH.z + 1.0; P.yaw = PI; } else { P.lv = 0; P.y = LV_Y[0]; P.x = HATCH.x - .9; P.z = HATCH.z; P.yaw = PI / 2; }
    P.pitch = 0; G.phase = 'play'; fade(false); SND.at('step_wood1', P.x, P.y, P.z, { vol: .7 });
    if (down && !G.cellarHint) { G.cellarHint = 1; hint('La cantina. Qualcosa gocciola. In fondo, dietro le ossa, un tunnel crollato…', 6); }
  }, 650);
}
function chute() {
  const c = OBJ.chute, o = OBJ.chuteOut; if (P.item === 'ladder') dropItem();
  G.phase = 'crawl'; SND.rustle(); SND.creak(c.x, P.y + .6, c.z, .6); SND.noise(c.x, c.z, 1, .25); G.chuteAnim = 0;
  fade(true, () => {
    P.x = o.x; P.z = o.z; P.lv = 0; P.y = LV_Y[0]; P.yaw = PI; P.pitch = -.3; P.crouch = true; $('bCro').classList.add('on');
    SND.bodyfall(o.x, 0, o.z); SND.noise(o.x, o.z, 0, .5, 'thud'); FX.shake = .8; FX.hurt = .25; vib([30, 20, 60]);
    if (M.state === 'chase' && !(M.lv === 0 && Math.hypot(M.x - o.x, M.z - o.z) < 4)) { M.state = 'search'; M.timer = 0; M.lastSeen = null; }
    G.phase = 'play'; fade(false); if (!G.chuteHint) { G.chuteHint = 1; toast('Sei finito in dispensa, tra i panni sporchi', 2.5); }
  }, 700);
}
// passaggio segreto tra le librerie: ti fa sparire durante un inseguimento
function secretPassage(p) {
  const t = p.to; if (P.item === 'ladder') dropItem();
  G.phase = 'crawl'; SND.creak(p.x, P.y + 1.3, p.z, .9); SND.sfxAt('drawer2', p.x, P.y + 1.2, p.z, { vol: .6, rate: .6 }); SND.noise(p.x, p.z, p.lv, .2);
  fade(true, () => {
    P.x = t.x; P.z = t.z; P.lv = t.lv; P.y = LV_Y[t.lv]; P.yaw = t.yaw; P.pitch = 0;
    SND.creak(t.x, P.y + 1.3, t.z, .7);
    if (M.state === 'chase' && !(M.lv === t.lv && Math.hypot(M.x - t.x, M.z - t.z) < 5)) { M.state = 'search'; M.timer = 0; M.lastSeen = null; }
    G.phase = 'play'; fade(false);
    if (!G.passHint) { G.passHint = 1; hint('Passaggio segreto tra le due librerie: usalo quando ti insegue. Lei non lo conosce.', 5); }
  }, 1100);
}
// carillon: lo posi e lo carichi; suona per 14 secondi e la attira. Se ti arriva vicino lo spacca.
function windCarillon() {
  const a = P.yaw, p = { x: P.x - Math.sin(a) * .55, z: P.z - Math.cos(a) * .55 }; collide(p, P.lv, .2);
  P.item = null; HN.push();
  const m = viewMesh('carillon'); m.position.set(p.x, LV_Y[P.lv], p.z); m.rotation.y = a; scene.add(m);
  const lp = SND.loopAt('musicbox', { vol: 1.1, ref: 2.5 }); lp.upd(p.x, LV_Y[P.lv] + .1, p.z);
  carillons.push({ m, x: p.x, z: p.z, lv: P.lv, t: 0, nT: .3, lp });
  SND.pickAt(['metal_open'], p.x, P.y + .1, p.z, { vol: .3, rate: 3.5 });
  if (!G.carHint) { G.carHint = 1; hint('Suona per un po’ e la attira lì. Se lo trova, lo spacca.', 4); }
}
const carillons = [];
function updCarillons(dt) {
  for (let i = carillons.length - 1; i >= 0; i--) {
    const c = carillons[i]; c.t += dt; c.nT -= dt;
    const d = c.m.children[0] && c.m.children[0].userData.dancer; if (d) d.rotation.y += dt * 3;
    c.lp.upd(c.x, LV_Y[c.lv] + .1, c.z);
    if (c.nT <= 0) { c.nT = 1.2; SND.noise(c.x, c.z, c.lv, .95, 'carillon'); }
    const smash = M.active && M.lv === c.lv && Math.hypot(M.x - c.x, M.z - c.z) < 2.2 && HS.losClear(c.lv, M.x, M.z, c.x, c.z);
    if (smash || c.t > 14) {
      c.lp.stop(); scene.remove(c.m); carillons.splice(i, 1);
      if (smash) { SND.sfxAt('wbreak1', c.x, LV_Y[c.lv] + .2, c.z, { vol: 1.2 }); SND.growl(M.x, M.y, M.z, 1); if (M.state === 'investigate') { M.state = 'search'; M.timer = 0; } }
      else spawnItem('carillon', c.x, LV_Y[c.lv], c.z, c.lv, c.m.rotation.y);
    }
  }
}
function clearCarillons() { for (const c of carillons) { c.lp.stop(); scene.remove(c.m); } carillons.length = 0; }
// trappole per topi: in piedi ci metti il piede sopra
function updMouseTraps() {
  if (!OBJ.traps || P.hide || G.phase !== 'play') return;
  for (const t of OBJ.traps) {
    if (!t.armed || t.lv !== P.lv || P.crouch) continue;
    if (Math.hypot(P.x - t.x, P.z - t.z) < .28) {
      armTrap(t, false); SND.sfxAt('snip', t.x, P.y + .1, t.z, { vol: 1.4 }); SND.sfxAt('metal_hit', t.x, P.y + .1, t.z, { vol: .6, rate: 1.8 });
      SND.noise(t.x, t.z, t.lv, .75, 'trap'); SND.scream(G.me === 'Gretel', .55); FX.hurt = 1; FX.shake = .6; vib([60, 40, 60]);
      P.bleed = Math.max(P.bleed || 0, 6); toast('Una trappola per topi! Cammina accucciato…', 2.5);
    }
  }
}
function startDay(first) {
  env(false); clearCarillons();
  Object.assign(P, { x: 4.6, z: 2.6, y: LV_Y[1], lv: 1, yaw: PI * .75, pitch: 0, crouch: false, dead: false, hide: null, stamina: 1, trapped: 0, breath: 1, bleed: 0 });
  $('hideMask').className = ''; $('hideMask').style.opacity = ''; G.hideTr = null; G.peek = null; if (G.shakeHide) { G.shakeHide.t = 0; if (G.shakeHide.base) G.shakeHide.h.obj.position.copy(G.shakeHide.base); G.shakeHide = null; }
  $('bCro').classList.remove('on'); G.fall = 0; FX.blood = Math.min(FX.blood, .4);
  M.frozen = false; monsterForget(); M.night = Math.min(3, 1 + D().night0 + Math.floor((G.day - 1) * 3 / maxDays()));
  G.dayT = 0; DIR.quietT = 0; scareReset(); DIR.calmT = first ? 0 : 30;
  const sp = HS.randomPointIn(first ? 'lab' : 'cucina'); monsterPlace(sp.x, sp.z, sp.lv, first ? 'idle' : 'patrol'); M.timer = 0; M.idleFor = first ? 14 : 10;
  for (const d of Object.values(H.doors)) if (!d.ext) { d.target = 0; }
  setupRoom(); G.roomHintT = 35;
  G.phase = 'play'; $('hud').style.display = 'block'; fade(false);
  if (first) { hint('Ti ha chiuso a chiave nella cameretta. Esci, poi trova una via di fuga. Fruga nei mobili: TIENI PREMUTO AZIONE.', 8); toast(dayName(G.day), 2); }
  else { toast(dayName(G.day), 2.5); hint('Di nuovo chiuso dentro. Stavolta l’uscita è un’altra…', 5); }
}
function toTitle() {
  G.phase = 'title'; $('hud').style.display = 'none'; show('pause', false); show('title', true); M.active = false; if (M.char) M.char.grp.visible = false;
  $('ends').textContent = (save.ends.length ? `Vie di fuga trovate: ${save.ends.length}/4 · ` : '') + (MEM.caught ? `La strega ricorda ${MEM.caught} catture` : '');
  $('bSkipIntro').style.display = save.seenIntro ? '' : 'none';
  env(true); G.titleT = 0;
}
function updTitle(dt) { // la casa ruota lentamente dietro il titolo
  G.titleT += dt * .05; const a = G.titleT + 1.1, r = 34;
  cam.position.set(12 + Math.cos(a) * r, 5 + Math.sin(G.titleT * 2) * 1.5, 8 + Math.sin(a) * r); cam.lookAt(12, 4.5, 8);
  if (G.sibChar) G.sibChar.grp.visible = true;
}
function pauseGame(on) { if (on && G.phase !== 'play') return; G.paused = on; show('pause', on); SND.suspend(on); }

// ---------- FILMATI ----------
const actors = [];
function actor(ch, x, y, z, yaw, anim) { ch.grp.visible = true; ch.grp.position.set(x, y, z); ch.grp.rotation.set(0, yaw, 0); if (anim) ch.play(anim, .2); if (!actors.includes(ch)) actors.push(ch); return ch; }
function walk(ch, from, to, k, anim = 'Walk_Loop') { ch.grp.position.set(from[0] + (to[0] - from[0]) * k, (from[1] || 0) + ((to[1] || 0) - (from[1] || 0)) * k, from[2] + (to[2] - from[2]) * k); ch.grp.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]); ch.play(anim, .25); }
function cineTick(dt) { for (const a of actors) if (a.grp.visible) a.mixer.update(dt); }
function hideActors() { for (const a of actors) if (a !== G.sibChar) a.grp.visible = false; }
function introCine(done) {
  G.phase = 'cine'; show('title', false); $('hud').style.display = 'none';
  const me = G.meChar, sib = G.sibChar, w = M.char, door = H.doors.d_front;
  env(true); fade(false); G.introMus = SND.sfx('sadbox', { vol: .55 });
  const dLeaf = v => { openDoor(door, 11, 20, v); door.speed = v ? 1.2 : 6; };
  playCine(cam, [
    { dur: 6, black: true, sub: 'C’era una volta…', cam: [[11, 1.5, 44]], look: [[11, 1.5, 30]] },
    { dur: 10, cam: [[12.6, .7, 44], [12.2, 1.0, 36]], look: [[11, .9, 38], [11, 1.1, 29]], sub: `Due fratelli persi nel bosco: ${G.me} e ${G.sib}.`,
      start() { actor(me, 10.6, 0, 40, PI); actor(sib, 11.4, 0, 40.4, PI); }, upd(k) { walk(me, [10.6, 0, 40], [10.7, 0, 31], k); walk(sib, [11.4, 0, 40.4], [11.5, 0, 31.4], k); },
      end() { walk(me, [10.6, 0, 40], [10.7, 0, 31], 1); walk(sib, [11.4, 0, 40.4], [11.5, 0, 31.4], 1); } },
    { dur: 9, cam: [[19, 1.5, 33], [22, 9, 37]], look: [[11.5, 1, 28], [12, 4, 8]], sub: 'Il fumo dolce di un camino. Una casa fatta di biscotto, glassa e zucchero.',
      upd(k) { walk(me, [10.7, 0, 31], [10.7, 0, 20], k); walk(sib, [11.5, 0, 31.4], [11.5, 0, 20.4], k); } },
    { dur: 8, cam: [[14.2, 1.4, 22], [13.4, 1.5, 20.5]], look: [[11, 1.3, 16.5]], sub: '«Entrate, bambini… avrete tanta fame.»', voice: true,
      start() { actor(me, 10.7, 0, 19.5, PI, 'Idle_Loop'); actor(sib, 11.5, 0, 19.8, PI, 'Idle_Loop'); actor(w, 11, 0, 15.2, 0, 'Idle_Talking_Loop'); w.grp.scale.setScalar(1.3); cineL.position.set(11, 2, 14); cineL.intensity = 3; },
      on: [[.3, () => { dLeaf(1); SND.doorSnd(11, 0, 16, true); SND.sfx('door_creak', { vol: .8 }); }], [4.5, () => SND.laugh(11, 0, 15)]],
      upd(k) { if (k > .55) { const q = (k - .55) / .45; walk(me, [10.7, 0, 19.5], [10.8, 0, 15.6], q); walk(sib, [11.5, 0, 19.8], [11.3, 0, 15.8], q); } },
      end() { cineL.intensity = 0; } },
    { dur: 5, cam: [[11, 1.6, 28], [11, 2.2, 31]], look: [[11, 2, 16]], sub: 'Poi la porta si chiuse a chiave.',
      start() { me.grp.visible = sib.grp.visible = false; w.grp.visible = false; }, on: [[.6, () => { dLeaf(0); setTimeout(() => { SND.sfx('slam', { vol: 1.3 }); FX.shake = 1; }, 250); }], [1.6, () => SND.sfx('locked')], [2.5, () => SND.laugh(11, 1, 15)]],
      end() { door.target = 0; door.open = 0; door.pivot.rotation.y = door.base; } },
    { dur: 7, cam: [[15.2, 1.5, 2.6], [15.4, 1.2, 3.4]], look: [[16.6, .7, 5.6]], sub: `${G.sib} nella gabbia, in dispensa. Lo vuole far ingrassare.`,
      start() { env(false); sibInCage(); actor(w, 16.0, 0, 3.9, PI * .15, 'Zombie_Scratch'); w.grp.visible = true; OBJ.cage.doorG.rotation.y = -1.2; SND.sfx('scr_m1', { vol: .5, rate: 1.4 }); },
      upd(k) { OBJ.cage.doorG.rotation.y = -1.2 * Math.max(0, 1 - k * 3); }, on: [[.45, () => SND.sfx('gate', { vol: 1.2 })]], end() { OBJ.cage.doorG.rotation.y = 0; } },
    { dur: 5, fov: 38, cam: [[16.2, 1.9, 5.6], [16.15, 1.95, 5.3]], look: () => { w.bones.Head.getWorldPosition(_hd); return _hd; }, sub: '«E tu… sarai il mio dessert.»', voice: true,
      start() { actor(w, 16.0, 0, 3.9, .1, 'Idle_Loop'); }, on: [[1.2, () => { SND.screech(16, 0, 4); FX.flash = .25; FX.shake = 1.5; vib(150); }], [2.5, () => SND.laugh(16, 0, 4)]] },
    { dur: 5, black: true, fov: 72, sub: 'Hai cinque giorni prima di finire nel forno.', start() { w.grp.visible = false; SND.sfx('jump1', { vol: .5, rate: .6 }); } },
  ], () => { hideActors(); w.grp.scale.setScalar(1.3); save.seenIntro = true; persist(); done(); });
}
function escape(route) {
  dirAdjust(.3 + (D().days - G.day) * .05);
  G.phase = 'cine'; $('hud').style.display = 'none'; SND.ui('ok'); vib([50, 50, 100]);
  if (!save.ends.includes(route)) save.ends.push(route); persist();
  const me = G.meChar, sib = G.sibChar, w = M.char; M.active = false; M.frozen = true;
  fade(true, () => {
    fade(false); env(true); FX.blood = 0; FX.hurt = 0; FX.fear = 0; SND.sfx('win', { vol: .6 });
    const shots = route === 'porta' ? escPorta(me, w) : route === 'camino' ? escCamino(me, w) : route === 'tunnel' ? escTunnel(me, w) : escFinestra(me, sib, w);
    playCine(cam, shots, () => { hideActors(); FX.dark = 0; endCard(route); });
  }, 700);
}
function escPorta(me, w) {
  const door = H.doors.d_front;
  return [
    { dur: 6, cam: [[13.5, 1.0, 22], [12.5, 1.4, 25]], look: [[11, 1.1, 16], [11, .9, 22]], sub: 'Tre chiavi di zucchero. Tre lucchetti.',
      on: [[.4, () => { openDoor(door, 11, 14, 1); door.speed = 3; SND.sfx('slam2'); FX.shake = .8; }], [2.6, () => { actor(w, 11, 0, 15.2, 0, 'Zombie_Scratch'); SND.screech(11, 0, 15); }]],
      start() { actor(me, 11, 0, 15.4, 0, 'Sprint_Loop'); }, upd(k, dt, t) { if (t > .8) walk(me, [11, 0, 15.4], [11.6, 0, 32], Math.min(1, (t - .8) / 5), 'Sprint_Loop'); } },
    { dur: 7, cam: [[12, 2, 34], [13, 7, 46]], look: [[11.5, 1, 38], [11, 3, 16]], sub: ROUTES.porta.end,
      upd(k) { walk(me, [11.6, 0, 32], [11, 0, 62], k, 'Sprint_Loop'); }, on: [[1.5, () => SND.laugh(11, 1, 15)]] },
    { dur: 3, black: true, sub: 'LIBERO.' },
  ];
}
function escCamino(me, w) {
  const C = EXT.chimney;
  return [
    { dur: 6, cam: [[3.8, C.y + 1.2, 5.5], [3.2, C.y + .8, 5]], look: [[C.x, C.y + .3, C.z]], sub: 'Il forno sfrigola, spento. La corda di liquirizia regge.',
      start() { actor(me, C.x, C.y - 2, C.z, PI / 2, 'Crouch_Idle_Loop'); }, upd(k) { me.grp.position.y = C.y - 2 + Math.min(1, k * 1.4) * 2.05; if (k > .75) me.play('Idle_Loop', .3); } },
    { dur: 6, cam: [[C.x - 4, C.y + 2, C.z + 6], [C.x - 6, C.y + 4, C.z - 2]], look: [[C.x, C.y + .8, C.z]], sub: ROUTES.camino.end,
      start() { actor(w, 1.2, 0, 3.5, 0); w.grp.visible = false; }, on: [[2, () => { SND.screech(1, 4, 3.5); SND.laugh(1, 4, 3.5); }]] },
    { dur: 6, cam: [[-10, 1.4, 10], [-12, 2, 12]], look: [[-6, 1, 0], [-20, 1, -12]],
      start() { actor(me, -3, 0, 4, -PI * .75, 'Sprint_Loop'); }, upd(k) { walk(me, [-3, 0, 4], [-26, 0, -16], k, 'Sprint_Loop'); } },
    { dur: 3, black: true, sub: 'LIBERO.' },
  ];
}
function escTunnel(me, w) {
  return [
    { dur: 5.5, cam: [[9.6, LV_Y[2] + 1.4, 5.6], [11.5, LV_Y[2] + 1.0, 4.5]], look: [[12.9, LV_Y[2] + .9, 4], [13.5, LV_Y[2] + .8, 4]], sub: 'Il tunnel. Terra, radici, ossa piccole.',
      start() { env(false); cineL.position.set(11.8, LV_Y[2] + 1.6, 4.8); cineL.intensity = 3.5; OBJ.cellar.gate.rotation.y = 1.7; actor(me, 12.2, LV_Y[2], 4, PI / 2, 'Sprint_Loop'); },
      upd(k) { walk(me, [11.6, LV_Y[2], 4], [13.6, LV_Y[2], 4], k, 'Sprint_Loop'); },
      on: [[3.2, () => { actor(w, 9.2, LV_Y[2], 4, PI / 2, 'Zombie_Scratch'); SND.screech(9.2, LV_Y[2], 4); FX.shake = .8; }]] },
    { dur: 6.5, cam: [[30, .5, -2], [29, 1.3, -4]], look: [[27, .2, 1], [12, 3, 8]], sub: ROUTES.tunnel.end,
      start() { hideActors(); FX.dark = 0; cineL.intensity = 0; env(true); actor(me, 27.6, -.6, .4, -PI * .8, 'Idle_Loop'); SND.rustle(); },
      upd(k) { me.grp.position.y = Math.min(0, -.6 + k * 2.4); if (k > .3) walk(me, [27.6, 0, .4], [36, 0, -9], (k - .3) / .7, 'Sprint_Loop'); },
      on: [[2.5, () => SND.laugh(12, 3, 8)]] },
    { dur: 3, black: true, sub: 'LIBERO.' },
  ];
}
function escFinestra(me, sib, w) {
  const win = H.windows.find(x => x.lv === 0 && x.ax === 'z' && x.c === 0 && Math.abs(x.p - 16.5) < .1);
  return [
    { dur: 7, cam: [[19.5, 1.2, -6], [18.5, 1.6, -4.5]], look: [[16.5, 1.3, 0]], sub: 'Il lucchetto salta. Le assi cadono. La finestra di zucchero si rompe.',
      start() { if (win) win.g.visible = false; actor(w, 16.5, 0, 2.6, PI, 'Idle_Loop'); w.grp.visible = false; actor(sib, 16.3, 1.3, .3, PI, 'Idle_Loop'); actor(me, 16.7, 1.3, .5, PI, 'Idle_Loop'); SND.glass(16.5, 1.5, 0); },
      upd(k, dt, t) {
        if (t > .8) { const q = Math.min(1, (t - .8) / .7); sib.grp.position.set(16.3, 1.3 * (1 - q * q), .3 - q * 1.2); }
        if (t > 2) { const q = Math.min(1, (t - 2) / .7); me.grp.position.set(16.7, 1.3 * (1 - q * q), .5 - q * 1.4); }
        if (t > 3) { const q = (t - 3) / 4; walk(sib, [16.3, 0, -.9], [15, 0, -12], q, 'Sprint_Loop'); walk(me, [16.7, 0, -.9], [16.6, 0, -12.5], q, 'Sprint_Loop'); }
      },
      on: [[3.4, () => { w.grp.visible = true; w.play('Zombie_Scratch', .1); SND.screech(16.5, 0, 2); FX.shake = .8; }]] },
    { dur: 7, cam: [[14, .8, -14], [12, 1.5, -20]], look: [[15.5, 1, -10], [15, 1, -30]], sub: ROUTES.finestra.end,
      upd(k) { walk(sib, [15, 0, -12], [13.6, 0, -40], k, 'Sprint_Loop'); walk(me, [16.6, 0, -12.5], [14.4, 0, -40.5], k, 'Sprint_Loop'); }, on: [[1, () => SND.laugh(16.5, 1, 1)]] },
    { dur: 3, black: true, sub: 'LIBERI.', end() { if (win) win.g.visible = true; } },
  ];
}
function endCard(route) {
  G.phase = 'won'; const r = ROUTES[route];
  $('cardT').textContent = 'Libero! — ' + r.name;
  $('cardS').textContent = `Modalità: ${D().name}${DIR.adapt ? ' (adattiva)' : ''}\nGiorni passati: ${G.day} · Catture: ${G.strikes}\nVie di fuga scoperte: ${save.ends.length}/4` + (save.ends.length === 4 ? '\n\nLe hai trovate tutte. La strega ti aspetta ancora.' : '\n\nCi sono altre vie di fuga…') + '\n\nCreato da AgonyApp';
  $('cardB').textContent = 'Menu'; show('card', true); $('cardB').onclick = () => { show('card', false); toTitle(); };
}

async function choose(me, skipIntro) {
  G.me = me; G.sib = me === 'Gretel' ? 'Hansel' : 'Gretel';
  for (const c of [G.sibChar, G.meChar]) if (c) { scene.remove(c.grp); const i = actors.indexOf(c); if (i >= 0) actors.splice(i, 1); }
  const kid = boy => makeChar({ body: boy ? 'M' : 'F', outfit: boy ? 'Male_Peasant' : 'Female_Peasant', hair: boy ? 'Hair_SimpleParted' : 'Hair_Buns', brows: boy ? 'Eyebrows_Regular' : 'Eyebrows_Female', hairColor: 0xd8b060, cloth: 0xd0b8a0 });
  G.sibChar = await kid(G.sib === 'Hansel'); G.meChar = await kid(G.me === 'Hansel');
  for (const c of [G.sibChar, G.meChar]) { c.grp.scale.setScalar(.68); scene.add(c.grp); actors.push(c); }
  G.meChar.grp.visible = false;
  show('who', false); show('title', false);
  if (skipIntro) newGame(); else introCine(() => newGame());
}
let wantSkip = false;
// scelta della modalità (e strega adattiva)
function diffScreen() {
  const box = $('diffList'); box.innerHTML = '';
  for (const [id, d] of Object.entries(DIFF)) {
    const b = document.createElement('button'); b.className = 'big diff' + (DIR.mode === id ? ' on' : ''); b.innerHTML = `${d.name}<small>${d.desc}</small>`;
    b.onclick = () => { SND.ui('tap'); DIR.mode = id; dirSave(); show('diffS', false); show('who', true); };
    box.appendChild(b);
  }
  const lv = skill(), lab = lv > .35 ? 'si è fatta più furba' : lv < -.35 ? 'ti sta dando un po’ di tregua' : 'ti sta studiando';
  $('bAdapt').textContent = 'Strega adattiva: ' + (DIR.adapt ? 'sì' : 'no');
  $('adaptInfo').textContent = DIR.adapt ? `Impara da come giochi: se scappi spesso diventa più sveglia, se ti prende sempre ti dà respiro. Ora ${lab}.` : 'La strega resta sempre uguale.';
  show('title', false); show('diffS', true);
}
$('bAdapt').onclick = () => { SND.ui('tap'); DIR.adapt = !DIR.adapt; dirSave(); diffScreen(); };
$('bNew').onclick = () => { SND.soundInit(); SND.ui('tap'); wantSkip = false; diffScreen(); };
$('bSkipIntro').onclick = () => { SND.soundInit(); SND.ui('tap'); wantSkip = true; diffScreen(); };
$('bGretel').onclick = () => { SND.ui('tap'); choose('Gretel', wantSkip); };
$('bHansel').onclick = () => { SND.ui('tap'); choose('Hansel', wantSkip); };
$('pRes').onclick = () => pauseGame(false);
$('pQuit').onclick = () => { pauseGame(false); toTitle(); };
$('pQual').onclick = () => { save.q = ((save.q ?? 1) + 1) % 3; persist(); FX.scale = 1; resize(); $('pQual').textContent = 'Qualità: ' + QUAL[save.q].n; };
$('pSens').onclick = () => { save.sens = Math.round(((save.sens || 1) >= 2 ? .5 : (save.sens || 1) + .25) * 100) / 100; persist(); $('pSens').textContent = 'Sensibilità: ' + save.sens.toFixed(2); };
$('pGyro').onclick = () => gyroEnable(!save.gyro);
$('pVib').onclick = () => { save.vib = !save.vib; persist(); $('pVib').textContent = 'Vibrazione: ' + (save.vib ? 'sì' : 'no'); vib(40); };
$('pVol').onclick = () => { save.vol = Math.round((save.vol >= 1 ? .2 : save.vol + .2) * 10) / 10; persist(); SND.setVolume(save.vol); $('pVol').textContent = 'Volume: ' + Math.round(save.vol * 100) + '%'; };
$('pQual').textContent = 'Qualità: ' + (QUAL[save.q] || QUAL[1]).n; $('pSens').textContent = 'Sensibilità: ' + (save.sens || 1).toFixed(2);
$('pVib').textContent = 'Vibrazione: ' + (save.vib ? 'sì' : 'no'); $('pVol').textContent = 'Volume: ' + Math.round(save.vol * 100) + '%';
if (save.gyro) gyroEnable(true);
window.__pause = () => { if (G.phase === 'play') pauseGame(true); else SND.suspend(true); };
window.__resume = () => { if (!G.paused) SND.suspend(false); };
window.__back = () => { if (G.phase === 'play') { pauseGame(!G.paused); return true; } if (CINE.on) { import('./cine.js').then(m => m.skip()); return true; } if ($('card').classList.contains('show')) return true; if ($('diffS').classList.contains('show')) { show('diffS', false); show('title', true); return true; } return false; };

// ---------- CICLO ----------
let last = performance.now(), actT = 0, actC = null;
function findActCached(dt) { actT -= dt; if (actT <= 0 || IN.actTap) { actT = .12; actC = findAct(); } return actC; }
let verbCache = '';
function update(dt) { update0(dt); if (M.char && M.char.fix && M.char.grp.visible) { M.char.fix(); witchApparitionPose(); } }
function update0(dt) {
  updDoors(dt); SA.update(dt);
  if (G.phase === 'play') G.dayT = (G.dayT || 0) + dt;
  sibUpdate(dt);
  if (G.phase === 'cine') { updCine(dt); cineTick(dt); director(dt); return; }
  if (G.phase === 'title') { updTitle(dt); director(dt); return; }
  if (G.phase === 'caught') {
    M.char.mixer.update(dt);
    if (G.lunge) { const L = G.lunge; L.t += dt; const k = Math.min(1, L.t / .22); M.x = L.sx + (L.ex - L.sx) * k; M.z = L.sz + (L.ez - L.sz) * k; M.char.grp.position.set(M.x, M.y, M.z); }
    M.char.bones.Head.getWorldPosition(_hd); _lk.lerp(_hd, Math.min(1, dt * 12));
    // cadi a terra e la vedi dal basso
    const fy = G.fall ? Math.max(.15, cam.position.y - P.y - dt * 3) : P.eye;
    FX.shake = Math.max(0, FX.shake - dt * 2);
    cam.position.set(P.x + (Math.random() - .5) * .03 * (1 + FX.shake * 3), P.y + (G.fall ? fy : _lk.y - P.y - .05), P.z); cam.lookAt(_lk);
    if (G.fall) cam.rotateZ(.6);
    director(dt); return;
  }
  if (G.phase !== 'play') { director(dt); return; }
  updPlayer(dt);
  G.act = findActCached(dt); doAct(dt);
  const pr = $('prompt'), ba = $('bAct');
  if (G.act) { if (pr.textContent !== G.act.label) pr.textContent = G.act.label; pr.style.display = 'block'; } else pr.style.display = 'none';
  const verb = P.item === 'cookie' && (!G.act || G.act.verb === '—') ? 'LANCIA' : P.item === 'carillon' && (!G.act || G.act.verb === '—') ? 'CARICA' : G.act && G.act.verb !== '—' ? G.act.verb : 'AZIONE';
  if (verb !== verbCache) { verbCache = verb; ba.textContent = verb; ba.classList.toggle('ready', verb !== 'AZIONE'); ba.classList.toggle('idle', verb === 'AZIONE'); }
  updMonster(dt, P, cb);
  director(dt);
  updCamera(dt);
  drawHUD(dt);
}
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.paused || window.__freeze) return;
  try { update(dt); } catch (e) { if (!G.errShown) { G.errShown = 1; console.error(e); } }
  fxRender(scene, cam, G.phase === 'play' ? HN.vmScene : null, HN.vmCam, dt);
}

// ---------- AVVIO ----------
async function boot() {
  resize();
  const bar = $('bar').firstChild; let p1 = 0, p2 = 0; const prog = () => bar.style.width = ((p1 * .6 + p2 * .4) * 100) + '%';
  $('loadT').textContent = 'Cuocio la casa di zucchero…';
  await HS.loadProps(PROP_IDS, v => { p1 = v; prog(); });
  $('loadT').textContent = 'La strega si sveglia…';
  await Promise.all([loadChars(v => { p2 = v; prog(); }), HN.loadHands()]);
  HS.build(scene); furnish(); HS.buildNav(); SA.prep(OBJ.boxes);
  buildExterior(scene, WINDOWS);
  $('loadT').textContent = 'Apparecchio la tavola…';
  await goreDress(); await cellarGore();
  const witch = await makeWitch();
  scene.add(witch.grp); monsterInit(witch, 1); M.active = false; witch.grp.visible = false;
  renderer.compile(scene, cam);
  show('loading', false); toTitle();
  frame();
}
// la strega: corpo base, pelle verdastra, capelli bianchi, cappello e naso aggiunti allo scheletro, occhi che brillano
async function makeWitch() {
  const w = await makeChar({ body: 'F', outfit: 'Female_Peasant', hair: 'Hair_Long', skin: 0xb0aa98, cloth: 0x1a1214, hairColor: 0x8a857a, head: witchHead, headMap: 'chars/c/T_Signora_Skin.png', bodyMap: 'chars/c/T_Signora_Body.png', eyes: new THREE.MeshBasicMaterial({ color: 0xff2a10 }) });
  w.root.updateMatrixWorld(true);
  const head = w.bones.Head;
  const attach = (obj, wx, wy, wz) => { const v = head.worldToLocal(new THREE.Vector3(wx, wy, wz)); obj.position.copy(v); const q = new THREE.Quaternion(); head.getWorldQuaternion(q); obj.quaternion.copy(q.invert()); head.add(obj); };
  const hatM = new THREE.MeshLambertMaterial({ color: 0x1e1424 });
  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .02, 24), hatM); hat.add(brim);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.13, .5, 16), hatM); cone.position.y = .25; cone.rotation.z = -.25; cone.position.x = .04; hat.add(cone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.135, .14, .05, 16), new THREE.MeshLambertMaterial({ color: 0x801030 })); band.position.y = .04; hat.add(band);
  // niente cappello da strega delle fiabe: una vecchia vera, calva a chiazze, coi capelli a ciocche
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.016, .07, 8), new THREE.MeshLambertMaterial({ color: 0xa09a88 }));
  const nz = new THREE.Group(); nose.rotation.x = PI / 2 + .35; nose.position.z = .04; nz.add(nose);
  const wart = new THREE.Mesh(new THREE.SphereGeometry(.007, 6, 4), new THREE.MeshLambertMaterial({ color: 0x6a7a40 })); wart.position.set(.006, -.01, .05); nz.add(wart);
  attach(nz, 0, 1.635, .07);
  // occhi che brillano nel buio (li vedi prima di vedere lei)
  const gc = document.createElement('canvas'); gc.width = gc.height = 32; const gx = gc.getContext('2d'); const gg = gx.createRadialGradient(16, 16, 0, 16, 16, 16); gg.addColorStop(0, 'rgba(255,220,200,1)'); gg.addColorStop(.25, 'rgba(255,30,10,.75)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 32, 32);
  const gt = new THREE.CanvasTexture(gc);
  for (const sx of [-1, 1]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xff3020, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(.05); attach(s, sx * .034, 1.657, .1); }
  // mannaia insanguinata nella mano destra
  const hr = w.bones.hand_r;
  if (hr) {
    const cl = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .16, 6), new THREE.MeshLambertMaterial({ color: 0x3a2414 })); cl.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.012, .16, .22), new THREE.MeshLambertMaterial({ color: 0x8a8c90 })); blade.position.set(0, -.15, .06); cl.add(blade);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(.014, .1, .16), new THREE.MeshLambertMaterial({ color: 0x5a0808, emissive: 0x200000 })); bl.position.set(0, -.19, .08); cl.add(bl);
    const p = hr.getWorldPosition(new THREE.Vector3());
    const v = hr.worldToLocal(new THREE.Vector3(p.x - .06, p.y - .02, p.z + .03)); cl.position.copy(v);
    const q = new THREE.Quaternion(); hr.getWorldQuaternion(q); cl.quaternion.copy(q.invert()); cl.rotateZ(-PI / 2);
    hr.add(cl);
  }
  // denti: una fila storta di zanne giallastre nel ghigno
  const teethM = new THREE.MeshLambertMaterial({ color: 0xd8c890 });
  const teeth = new THREE.Group();
  for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.0045, .016 + Math.random() * .01, 4), teethM); t.rotation.x = PI; t.position.set((i - 4) * .0075, 0, Math.cos((i - 4) * .3) * .004); t.rotation.z = (Math.random() - .5) * .4; teeth.add(t); }
  attach(teeth, 0, 1.6, .085);
  // proporzioni sbagliate: collo lungo, avambracci lunghi, mani enormi con dita ad artiglio
  const B = w.bones, fixes = [];
  const lenB = (n, k) => { const b = B[n]; if (b) fixes.push({ b, p: b.position.clone(), k }); };
  lenB('Head', 1.7); lenB('hand_r', 1.28); lenB('hand_l', 1.28);
  w.fix = () => { for (const f of fixes) f.b.position.copy(f.p).multiplyScalar(f.k); for (const n of ['hand_r', 'hand_l']) if (B[n]) B[n].scale.setScalar(1.45); };
  w.grp.scale.setScalar(1.36);
  return w;
}
function witchHead(g) {
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let r = .78, gg = .88, b = .7;
    const front = Math.min(1, Math.max(0, z / .05));
    const eye = Math.exp(-(((y - 1.657) / .024) ** 2) - (((Math.abs(x) - .034) / .032) ** 2)) * front;
    const k = Math.min(1, eye * 1.4); r *= 1 - k * .85; gg *= 1 - k * .9; b *= 1 - k * .75;
    const mouth = Math.exp(-(((y - 1.594) / .018) ** 2) - ((x / .034) ** 2)) * front;
    const drip = (Math.sin(x * 210 + 1.3) * .5 + .5) ** 3 * Math.exp(-(((y - 1.56) / .04) ** 2) - ((x / .05) ** 2)) * front;
    const blood = Math.min(1, mouth * 1.8 + drip * 1.4);
    r = r * (1 - blood) + .4 * blood; gg = gg * (1 - blood) + .01 * blood; b = b * (1 - blood) + .02 * blood;
    const vein = Math.max(0, Math.sin(x * 300 + y * 90) * Math.sin(y * 260 - x * 40) - .85) * 3; r -= vein * .2; gg -= vein * .1;
    const neck = y < 1.545 ? Math.max(.5, 1 - (1.545 - y) * 10) : 1;
    col[i * 3] = r * neck; col[i * 3 + 1] = gg * neck; col[i * 3 + 2] = b * neck;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
boot().catch(e => { $('loadT').textContent = 'Errore: ' + e.message; console.error(e); });

window.__dbg = { findAct, label, appStart, SC, say, carillons, scene, cam, renderer, G, P, M, H, OBJ, IN, SND, FX, HN, EXT, CINE, newGame, choose, escape, gameOver, caught, startDay, toTitle, env, step: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) update(dt); fxRender(scene, cam, G.phase === 'play' ? HN.vmScene : null, HN.vmCam, dt); } };
