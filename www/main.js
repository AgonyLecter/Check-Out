// CASA DI ZUCCHERO — gioco: bambino contro strega, 3 vie di fuga, 5 giorni.
import * as THREE from 'three';
import * as HS from './house.js';
import { H, LV_Y, WALL_H, levelOf, inStair, stairY, collide, roomAt, openDoor, updDoors, WIN } from './house.js';
import { furnish, goreDress, PROP_IDS, OBJ, scatterItems, resetEscapes, spawnItem, removeItem, viewMesh, ITEM_DEF } from './layout.js';
import * as GORE from './gore.js';
import { loadChars, makeChar, CLIPS } from './chars.js';
import { M, monsterInit, monsterPlace, updMonster, monsterForget, MEM, CB, learnHide, learnRoom, memSave } from './monster.js';
import * as SND from './sound.js';
import { INTRO, ROUTES, DAYS, OVER } from './story.js';

const $ = id => document.getElementById(id);
const PI = Math.PI;
const SAVE = 'casadizucchero_v1';
const save = JSON.parse(localStorage.getItem(SAVE) || '{"q":1,"sens":1,"ends":[]}');
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { } };

// ---------- RENDER ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
const QUAL = [{ n: 'bassa', pr: .7 }, { n: 'media', pr: 1 }, { n: 'alta', pr: 1.4 }];
function resize() {
  const q = QUAL[save.q] || QUAL[1];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * .5 * q.pr + .25 * q.pr);
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  $('rotate').classList.toggle('need', innerHeight > innerWidth);
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020203);
scene.fog = new THREE.FogExp2(0x0a0610, .06);
const cam = new THREE.PerspectiveCamera(72, 1, .05, 40);
scene.add(cam);
// luci: numero FISSO (niente ricompilazioni)
const hemi = new THREE.HemisphereLight(0x8a80a0, 0x3a2418, .95); scene.add(hemi);
const amb = new THREE.AmbientLight(0x4a3a38, .75); scene.add(amb);
const torch = new THREE.SpotLight(0xffe6c0, 0, 15, .6, .55, 1.4); torch.position.set(.15, -.1, 0); cam.add(torch); torch.target.position.set(0, -.3, -3); cam.add(torch.target);
const fill = new THREE.PointLight(0xffd8a8, .35, 4, 2); cam.add(fill);
const lampL = [new THREE.PointLight(0xffb060, 0, 7.5, 1.6), new THREE.PointLight(0xffb060, 0, 7.5, 1.6)]; lampL.forEach(l => scene.add(l));
addEventListener('resize', resize);

// ---------- STATO ----------
const P = { x: 4.5, z: 3, y: LV_Y[1], lv: 1, yaw: 0, pitch: 0, crouch: false, run: false, torch: false, moving: false, hide: null, hideT: 0, stamina: 1, item: null, full: false, dead: false, stepT: 0, bob: 0, eye: 1.15 };
const G = { phase: 'load', day: 1, strikes: 0, paused: false, thunderT: 20, act: null, hold: 0, toastT: 0, flash: 0, tickT: 0, dripT: 3, lampT: 0, me: 'Gretel', sib: 'Hansel', sibChar: null, freed: false, hintT: 0, sibT: 8 };

// ---------- INPUT ----------
const IN = { mx: 0, mz: 0, act: false, actTap: false, keys: {} };
const stick = $('stick'), knob = $('knob');
let stickId = null, lookId = null, lx = 0, ly = 0;
function stickSet(t) {
  const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = t.clientX - cx, dy = t.clientY - cy; const d = Math.hypot(dx, dy), m = r.width / 2;
  if (d > m) { dx *= m / d; dy *= m / d; }
  IN.mx = dx / m; IN.mz = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
addEventListener('touchstart', e => {
  if (G.phase !== 'play') return;
  for (const t of e.changedTouches) {
    if (t.target.closest && t.target.closest('.btn')) continue;
    if (t.clientX < innerWidth * .42 && stickId === null) { stickId = t.identifier; stickSet(t); }
    else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
  }
}, { passive: false });
addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === stickId) stickSet(t);
    else if (t.identifier === lookId) { look((t.clientX - lx) * .0055, (t.clientY - ly) * .0055); lx = t.clientX; ly = t.clientY; }
  }
}, { passive: false });
const tend = e => { for (const t of e.changedTouches) { if (t.identifier === stickId) { stickId = null; IN.mx = IN.mz = 0; knob.style.transform = ''; } if (t.identifier === lookId) lookId = null; } };
addEventListener('touchend', tend); addEventListener('touchcancel', tend);
function look(dx, dy) {
  const s = save.sens || 1;
  P.yaw -= dx * s; P.pitch = Math.max(-1.25, Math.min(1.1, P.pitch - dy * s));
  if (P.hide) { const lim = P.hide.kind === 'armadio' ? .55 : .7; let d = P.yaw - P.hide.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; P.yaw = P.hide.yaw + Math.max(-lim, Math.min(lim, d)); P.pitch = Math.max(-.4, Math.min(.35, P.pitch)); }
}
// tastiera/mouse (per test da PC)
addEventListener('keydown', e => { IN.keys[e.code] = true; if (e.code === 'KeyE') { IN.act = true; IN.actTap = true; } if (e.code === 'KeyF') toggleTorch(); if (e.code === 'KeyC') P.crouch = !P.crouch; if (e.code === 'KeyB') IN.breath = true; });
addEventListener('keyup', e => { IN.keys[e.code] = false; if (e.code === 'KeyE') IN.act = false; });
canvas.addEventListener('click', () => { if (G.phase === 'play' && !('ontouchstart' in window)) canvas.requestPointerLock && canvas.requestPointerLock(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) look(e.movementX * .0025, e.movementY * .0025); });
function btn(id, down, up) {
  const b = $(id);
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); b.classList.add('on'); }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); up && up(); if (id !== 'bCro' && id !== 'bTor') b.classList.remove('on'); }, { passive: false });
  b.addEventListener('mousedown', e => { e.stopPropagation(); down(); }); b.addEventListener('mouseup', () => up && up());
}
btn('bAct', () => { IN.act = true; IN.actTap = true; }, () => IN.act = false);
btn('bRun', () => P.run = true, () => P.run = false);
btn('bCro', () => { P.crouch = !P.crouch; $('bCro').classList.toggle('on', P.crouch); });
btn('bTor', () => toggleTorch());
btn('bDrop', () => { IN.drop = true; });
btn('bBreath', () => { IN.breath = true; }, () => { IN.breath = false; });
btn('bPause', () => pauseGame(true));
function toggleTorch() { P.torch = !P.torch; $('bTor').classList.toggle('on', P.torch); SND.ui('tap'); }

// ---------- UI ----------
function toast(t, sec = 2.5) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; G.toastT = sec; }
function hint(t) { $('hint').textContent = t || ''; }
function show(id, on) { $(id).classList.toggle('show', on); }
function cards(list, done) {
  let i = 0; const next = () => {
    if (i >= list.length) { show('card', false); done && done(); return; }
    $('cardT').textContent = list[i].t; $('cardS').textContent = list[i].s; $('cardB').textContent = i === list.length - 1 ? 'Inizia' : 'Avanti'; i++; show('card', true);
  };
  $('cardB').onclick = () => { SND.ui('tap'); next(); }; next();
}
function fade(on, cb, ms = 600) { $('black').style.opacity = on ? 1 : 0; if (cb) setTimeout(cb, ms); }

const HEMI = .95;

// ---------- OBIETTIVI (le 3 vie di fuga sempre in vista) ----------
let objCache = '';
function drawHUD(dt) {
  const keys = OBJ.locks.filter(l => l.done).length, o = OBJ.oven, c = OBJ.cage, w = OBJ.win;
  const ck = v => v ? '<span class="d">✓</span>' : '·';
  let html = `<b>${DAYS[G.day]} — vie di fuga</b>`;
  html += `<div>Porta: lucchetti ${keys}/3</div>`;
  html += `<div>Camino: ${ck(!o.on)} spegni il forno ${ck(o.rope)} corda</div>`;
  html += `<div>Finestra: ${ck(c.open)} apri la gabbia ${ck(w.placed)} scaletta</div>`;
  html += `<div class="hand">In mano: ${P.item ? ITEM_DEF[P.item].name + (P.item === 'bucket' ? (P.full ? ' (pieno)' : ' (vuoto)') : '') : '—'}</div>`;
  if (html !== objCache) { $('obj').innerHTML = html; objCache = html; }
  $('clock').textContent = DAYS[G.day];
  $('strikes').textContent = '✖'.repeat(G.strikes);
  $('stam').firstChild.style.width = (P.stamina * 100) + '%';
  $('bDrop').style.display = P.item && !P.hide ? 'flex' : 'none';
  $('bBreath').style.display = G.breathUI ? 'flex' : 'none';
  if (P.hide) $('stam').firstChild.style.width = (P.breath * 100) + '%';
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').style.opacity = 0; }
}

// ---------- OGGETTO IN MANO ----------
const vm = new THREE.Group(); cam.add(vm);
let vmItem = null, vmKey = '';
function updVM() {
  const k = P.item ? P.item + (P.full ? '1' : '0') : '';
  if (k !== vmKey) {
    if (vmItem) vm.remove(vmItem); vmItem = null; vmKey = k;
    if (P.item) {
      vmItem = viewMesh(P.item, P.full);
      if (P.item === 'ladder') { vmItem.position.set(.35, -.5, -1.1); vmItem.rotation.set(.3, .2, 0); }
      else if (P.item === 'bucket') { vmItem.position.set(.28, -.42, -.55); }
      else { vmItem.position.set(.26, -.3, -.5); vmItem.rotation.set(0, -.6, 0); vmItem.scale.setScalar(1.3); }
      vm.add(vmItem);
    }
  }
}

// ---------- INTERAZIONE ----------
const ray = new THREE.Raycaster(); ray.far = 2.3; const _c = new THREE.Vector2(0, 0), _tmp = new THREE.Vector3();
function findAct() {
  if (P.hide) return { kind: 'unhide', label: 'Esci' };
  ray.setFromCamera(_c, cam);
  const cands = H.its.filter(m => { if (!m.userData.it) return false; const p = m.getWorldPosition(_tmp); return Math.abs(p.y - P.y - .8) < 2.4 && (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 10; });
  for (const h of ray.intersectObjects(cands, false)) { const o = h.object.userData.it; const l = o && label(o); if (l) return { ...o, label: l }; }
  // oggetto per terra vicino ai piedi (si guarda in basso)
  if (P.pitch < -.45) for (const i of OBJ.items) if (i.lv === P.lv && Math.hypot(i.x - P.x, i.z - P.z) < 1.0) return { kind: 'item', item: i, label: 'Prendi: ' + ITEM_DEF[i.id].name };
  return null;
}
function label(o) {
  switch (o.kind) {
    case 'door': { const d = o.door; if (d.id === 'd_front') return P.item && /^k_[rgb]$/.test(P.item) ? 'Usa la ' + ITEM_DEF[P.item].name : 'Porta di pan di zenzero (3 lucchetti)'; if (d.locked) return P.item === 'k_bone' ? 'Apri con la chiave d’osso' : 'Chiusa: serve una chiave d’osso'; return d.target > .5 ? 'Chiudi' : 'Apri'; }
    case 'cookiejar': return P.item === 'cookie' ? null : 'Prendi un biscotto (si lancia per distrarla)';
    case 'hide': return P.item === 'ladder' ? 'Nasconditi (lasci la scaletta)' : (o.hide.kind === 'letto' ? 'Infilati sotto' : 'Entra nell’armadio');
    case 'item': return 'Prendi: ' + ITEM_DEF[o.item.id].name + (o.item.id === 'bucket' && o.item.full ? ' (pieno)' : '');
    case 'oven': { const ov = OBJ.oven; if (ov.on) return P.item === 'bucket' ? (P.full ? 'Butta l’acqua nel forno' : 'Il secchio è vuoto') : 'Il forno è acceso: serve acqua'; if (!ov.rope) return P.item === 'rope' ? 'Lega la corda nel camino' : 'Il camino: serve una corda'; return 'Risali il camino'; }
    case 'tub': return P.item === 'bucket' ? (P.full ? 'Il secchio è già pieno' : 'Riempi il secchio') : 'Vasca piena d’acqua rosa';
    case 'cage': return OBJ.cage.open ? null : P.item === 'hammer' ? 'Spacca il lucchetto' : 'Lucchetto: serve qualcosa di pesante';
    case 'window': { const w = OBJ.win; if (!w.placed) return P.item === 'ladder' ? 'Appoggia la scaletta' : 'Finestra alta: serve una scaletta'; return OBJ.cage.open ? `Scappa con ${G.sib}` : `Non senza ${G.sib}: apri la gabbia`; }
  }
  return null;
}
function useDone(msg) { SND.ui('ok'); toast(msg); }
function doAct(dt) {
  const a = G.act, tap = IN.actTap; IN.actTap = false;
  if (IN.drop) { IN.drop = false; if (P.item && !P.hide) dropItem(); }
  if (tap && P.item === 'cookie' && (!a || a.kind === 'cookiejar')) { throwCookie(); return; }
  if (!a || !tap) return;
  switch (a.kind) {
    case 'cookiejar': if (P.item) dropItem(); P.item = 'cookie'; SND.rustle(); if (!G.cookieHint) { G.cookieHint = 1; hint('Premi AZIONE per lanciarlo: il rumore la attira lì'); G.hintT = 5; } break;
    case 'unhide': unhide(); break;
    case 'door': {
      const d = a.door, cx = d.a === 'x' ? d.c : d.p, cz = d.a === 'x' ? d.p : d.c;
      if (d.locked && !d.ext) {
        if (P.item === 'k_bone') { d.locked = false; P.item = null; SND.keys(); useDone('Aperta. Non fare rumore lì dentro…'); }
        else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, d.lv, .25); toast('Chiusa a chiave'); }
        break;
      }
      if (d.id === 'd_front') {
        const l = P.item && OBJ.locks.find(l => l.key === P.item && !l.done);
        if (l) { l.done = true; l.mesh.visible = l.mesh2.visible = false; P.item = null; SND.keys(); SND.noise(cx, cz, 0, .35); const n = OBJ.locks.filter(l => l.done).length; if (n === 3) escape('porta'); else useDone(`Lucchetto ${l.color} aperto (${n}/3)`); }
        else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, 0, .25); toast(P.item && /^k_[rgb]$/.test(P.item) ? 'Questa chiave l’hai già usata' : 'Servono tre chiavi di zucchero'); }
        break;
      }
      const open = d.target < .5; openDoor(d, P.x, P.z, open ? 1 : 0); d.speed = P.runningNow ? 4 : 2;
      SND.doorSnd(cx, LV_Y[d.lv], cz, open, false); SND.noise(cx, cz, d.lv, P.runningNow ? .55 : .2, 'door');
      break;
    }
    case 'hide': hide(a.hide); break;
    case 'item': pickUp(a.item); break;
    case 'tub': if (P.item === 'bucket' && !P.full) { P.full = true; SND.drip(16.6, P.y + .5, 7.4); SND.noise(16.6, 7.4, 1, .25); useDone('Secchio pieno'); } break;
    case 'oven': {
      const ov = OBJ.oven;
      if (ov.on && P.item === 'bucket' && P.full) { ov.on = false; P.full = false; ov.fire.visible = false; ov.light.intensity = 0; SND.fire(ov.x - 1, 0, ov.z, .3); SND.noise(ov.x, ov.z, 0, .9, 'oven'); useDone('Forno spento! Ha fatto un gran rumore…'); G.steam = 3; }
      else if (!ov.on && !ov.rope && P.item === 'rope') { ov.rope = true; P.item = null; SND.rustle(); useDone('Corda legata nel camino'); }
      else if (!ov.on && ov.rope) escape('camino');
      else if (ov.on && !P.item) { toast('Scotta!'); }
      break;
    }
    case 'cage': if (!OBJ.cage.open && P.item === 'hammer') { const c = OBJ.cage; c.open = true; c.lock.visible = false; G.cageAnim = 0; SND.at('metal_hit', c.cx, .9, c.cz - .7, { vol: 1.3 }); SND.noise(c.cx, c.cz, 0, 1.0, 'cage'); useDone(`Gabbia aperta! ${G.sib} è libero`); G.freed = true; sibFree(); } break;
    case 'window': {
      const w = OBJ.win;
      if (!w.placed && P.item === 'ladder') { w.placed = true; w.ladder.visible = true; P.item = null; SND.bodyfall(w.x, 0, w.z); SND.noise(w.x, w.z, 0, .4); useDone('Scaletta appoggiata alla finestra'); }
      else if (w.placed && OBJ.cage.open) escape('finestra');
      break;
    }
  }
}
function pickUp(item) {
  if (P.item) dropItem();
  P.item = item.id; P.full = !!item.full; removeItem(item); SND.ui('tap'); SND.rustle();
  if (G.day === 1 && !G.firstPick) { G.firstPick = 1; hint('Puoi tenere un oggetto alla volta. LASCIA per posarlo.'); G.hintT = 5; }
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
  P.hide = h; P.hideT = 0; P.x = h.x; P.z = h.z; P.yaw = h.yaw; P.pitch = 0; P.lv = h.lv; P.y = LV_Y[h.lv];
  $('hideMask').className = h.kind; vm.visible = false; P.breath = 1;
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .12);
  learnHide(h, .5);
}
function unhide() {
  const h = P.hide; if (!h) return;
  P.hide = null; P.x = h.out.x; P.z = h.out.z; $('hideMask').className = ''; vm.visible = true;
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .15);
}

// ---------- GIOCATORE (un bambino: basso e veloce) ----------
const SPD = { walk: 2.0, run: 3.7, crouch: 1.05 };
function updPlayer(dt) {
  updCookie(dt);
  if (P.hide) { P.hideT += dt; updBreath(dt); return; }
  G.breathUI = false; P.breathing = false;
  if (P.trapped > 0) { P.trapped -= dt; P.moving = false; if (P.trapped <= 0) toast('Liberato… zoppichi'); return; }
  for (const t of TRAPS) if (!t.sprung && t.lv === P.lv && Math.hypot(t.x - P.x, t.z - P.z) < .38) springTrap(t);
  let mx = IN.mx, mz = IN.mz;
  if (IN.keys.KeyW) mz = -1; if (IN.keys.KeyS) mz = 1; if (IN.keys.KeyA) mx = -1; if (IN.keys.KeyD) mx = 1;
  if (IN.keys.ShiftLeft) P.run = true; else if (!('ontouchstart' in window)) P.run = false;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const heavy = P.item === 'ladder';
  const running = P.run && mag > .3 && P.stamina > .02 && !heavy && !P.crouch;
  P.stamina = Math.max(0, Math.min(1, P.stamina + (running ? -dt / 6 : dt / 8)));
  const sp = (P.crouch ? SPD.crouch : running ? SPD.run : SPD.walk) * (heavy ? .7 : 1) * mag;
  P.moving = mag > .1;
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
    // caramelle croccanti
    if (!P.crouch) for (const c of OBJ.crunch) if (c.lv === P.lv && Math.hypot(c.x - P.x, c.z - P.z) < .55 && performance.now() - c.t > 700) {
      c.t = performance.now(); SND.crunchSnd(P.x, P.y, P.z); SND.noise(P.x, P.z, P.lv, .6, 'crunch');
      if (!G.crunchHint) { G.crunchHint = 1; toast('Crack! Le caramelle scricchiolano: passaci accovacciato'); }
    }
  }
  if (inStair(P.x, P.z)) { P.y = stairY(P.z); P.lv = levelOf(P.y); } else P.y = LV_Y[P.lv];
  P.runningNow = running;
}
function updCamera(dt) {
  const eye = P.hide ? (P.hide.kind === 'letto' ? .28 : 1.25) : (P.crouch ? .7 : 1.15);
  P.eye += (eye - P.eye) * Math.min(1, dt * 10);
  const bob = P.hide ? 0 : Math.sin(P.bob) * .03 * (P.runningNow ? 1.6 : 1);
  if (P.hide) { const h = P.hide, k = h.kind === 'letto' ? .55 : .42; cam.position.set(h.x - Math.sin(h.yaw) * k, P.y + P.eye, h.z - Math.cos(h.yaw) * k); }
  else cam.position.set(P.x, P.y + P.eye + bob, P.z);
  cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
  updVM(); if (vmItem) vmItem.position.y += (Math.sin(P.bob) * .01);
  torch.intensity = P.torch && !P.hide ? 18 : 0;
  fill.intensity = P.hide ? .05 : .35;
  SND.listen(P.x, P.y + P.eye, P.z, P.yaw, P.lv);
}

// ---------- TRAPPOLE DELLA STREGA ----------
const TRAPS = [];
function trapMesh() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x5a5450 }), rust = new THREE.MeshLambertMaterial({ color: 0x6a3018 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .02, 16), rust); base.position.y = .01; g.add(base);
  for (const s of [-1, 1]) { const jaw = new THREE.Group(); jaw.position.set(0, .02, 0); for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.016, .06, 4), m); const a = (i / 8 - .5) * PI * .9; t.position.set(Math.sin(a) * .2, .03, s * Math.cos(a) * .2 * .6); g.add(t); } }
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
  t.sprung = true; P.trapped = 3; P.crouch = false;
  SND.at('metal_hit', t.x, LV_Y[t.lv], t.z, { vol: 1.4 }); SND.gore(.9); SND.childScream(G.me === 'Gretel', 1);
  SND.noise(t.x, t.z, t.lv, 1.0, 'trap'); $('flash').style.opacity = .5; setTimeout(() => $('flash').style.opacity = 0, 400);
  GORE.decal(t.x, t.z, t.lv, .9, 'splat', 1); toast('UNA TAGLIOLA! Urli…');
  setTimeout(() => { scene.remove(t.m); }, 3200);
}
function clearTraps() { for (const t of TRAPS) scene.remove(t.m); TRAPS.length = 0; }

// ---------- BISCOTTI DA LANCIARE ----------
let flying = null;
function throwCookie() {
  P.item = null; const m = viewMesh('cookie'); scene.add(m);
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
  const near = M.active && M.lv === P.lv && Math.hypot(M.x - P.x, M.z - P.z) < 4.5 && ['search', 'checkHide', 'investigate', 'chase'].includes(M.state);
  G.breathUI = near;
  const hold = IN.breath && near && P.breath > 0;
  if (hold) P.breath = Math.max(0, P.breath - dt / 5); else P.breath = Math.min(1, P.breath + dt / 3);
  P.breathing = near && !hold && Math.hypot(M.x - P.x, M.z - P.z) < 2.8;
  if (near && IN.breath && P.breath <= 0 && !G.gasped) { G.gasped = 1; SND.gasp(); SND.noise(P.x, P.z, P.lv, 1.0, 'gasp'); if (Math.hypot(M.x - P.x, M.z - P.z) < 7) M.seenHide = P.hide; }
  if (!IN.breath) G.gasped = 0;
  if (near && !G.breathHint) { G.breathHint = 1; hint('È vicina: TIENI PREMUTO "FIATO" per non farti sentire'); G.hintT = 4; }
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
function say(k) { if (performance.now() - sayT < 4000) return; sayT = performance.now(); toast(SAY[k](), 3.5); }
CB.say = say;
CB.trap = (x, z, lv) => addTrap(x, z, lv);
CB.thrower = () => ({ x: P.x, z: P.z, lv: P.lv });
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
  if (G.freed && G.sibPath) {
    // corre verso la finestra
    const t = G.sibPath; const dx = t.x - s.grp.position.x, dz = t.z - s.grp.position.z, d = Math.hypot(dx, dz);
    if (d > .1) { s.grp.position.x += dx / d * Math.min(d, dt * 2.2); s.grp.position.z += dz / d * Math.min(d, dt * 2.2); s.grp.rotation.y = Math.atan2(dx, dz); s.play('Jog_Fwd_Loop', .2); }
    else { s.play('Idle_Loop', .3); s.grp.rotation.y = PI; G.sibPath = null; }
  }
  // chiama quando la strega si avvicina alla dispensa
  G.sibT -= dt;
  if (G.sibT <= 0 && G.phase === 'play') {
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

// ---------- REGIA DELLA CASA ----------
function director(dt) {
  G.thunderT -= dt;
  if (G.thunderT <= 0) { G.thunderT = 30 + Math.random() * 40; SND.thunder(() => setTimeout(() => G.flash = 1, 100)); }
  if (G.flash > 0) { G.flash = Math.max(0, G.flash - dt * 2.5); WIN.uniforms.uFlash.value = G.flash > .5 ? 1 : G.flash * 1.2; hemi.intensity = HEMI + G.flash * 1.4; }
  WIN.uniforms.uT.value += dt;
  G.tickT -= dt; if (G.tickT <= 0 && OBJ.clock) { G.tickT = 1; const b = OBJ.clock.userData.box; G.tock = !G.tock; if (P.lv === 0) SND.tick((b.min.x + b.max.x) / 2, 1.5, (b.min.z + b.max.z) / 2, G.tock); }
  G.dripT -= dt; if (G.dripT <= 0) { G.dripT = 1.4 + Math.random() * 2; const d = OBJ.drip; if (d && d.lv === P.lv && Math.hypot(d.x - P.x, d.z - P.z) < 8) SND.drip(d.x, d.y, d.z); }
  // forno: fuoco che tremola
  const ov = OBJ.oven; if (ov.on) { const f = .8 + Math.random() * .3; ov.light.intensity = 3 * f; ov.fireM.color.setRGB(1, .35 + Math.random() * .15, .1); }
  // cancello della gabbia che si apre
  if (G.cageAnim !== undefined && OBJ.cage.open && OBJ.cage.doorG.rotation.y > -1.6) OBJ.cage.doorG.rotation.y -= dt * 3;
  // lampade
  G.lampT -= dt;
  if (G.lampT <= 0) {
    G.lampT = .4;
    const ls = H.lamps.filter(l => l.lv === P.lv).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    lampL.forEach((L, i) => { const l = ls[i]; if (l) { L.position.set(l.x, l.y - .1, l.z); L.userData.l = l; } else L.userData.l = null; });
  }
  const near = M.active ? Math.max(0, 1 - Math.hypot(M.x - P.x, M.z - P.z) / 8) * (M.lv === P.lv ? 1 : .3) : 0;
  for (const l of H.lamps) { const fl = near > .2 && Math.random() < near * .3 ? .15 : 1; l.halo.material.opacity = l.base * fl; l.flick = fl; }
  lampL.forEach(L => { const l = L.userData.l; L.intensity = l ? 2.6 * (l.flick || 1) : 0; });
  G.cullT = (G.cullT || 0) - dt; if (G.cullT <= 0) { G.cullT = .2; HS.cullUpdate(P.x, P.z, P.lv, inStair(P.x, P.z)); }
  const T = SND.TENSION; T.dist = M.active ? Math.hypot(M.x - P.x, M.z - P.z) + Math.abs(M.lv - P.lv) * 6 : 99; T.hidden = !!P.hide;
  T.level = M.state === 'chase' ? 2 : (M.state === 'investigate' || M.state === 'search' || M.state === 'checkHide') ? 1 : 0;
  SND.director(dt);
  if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) hint(''); }
}

// ---------- CATTURA ----------
const cb = { caught() { caught(); }, caughtInHide() { caught(); } };
const _hd = new THREE.Vector3(), _lk = new THREE.Vector3();
function caught() {
  if (G.phase !== 'play') return;
  G.phase = 'caught'; P.dead = true;
  if (P.hide) unhide();
  M.frozen = true; M.state = 'grab';
  const dx = M.x - P.x, dz = M.z - P.z, d = Math.hypot(dx, dz) || 1;
  P.yaw = Math.atan2(-dx, -dz); P.pitch = .3;
  M.x = P.x + dx / d * 1.25; M.z = P.z + dz / d * 1.25; M.yaw = Math.atan2(P.x - M.x, P.z - M.z);
  M.char.grp.position.set(M.x, M.y, M.z); M.char.grp.rotation.y = M.yaw; _lk.set(M.x, M.y + 1.6, M.z);
  M.char.play('Idle_Loop', 0); G.lunge = { t: 0, sx: M.x, sz: M.z, ex: P.x + dx / d * .45, ez: P.z + dz / d * .45 };
  SND.jumpscare(); SND.laugh(M.x, M.y, M.z); $('flash').style.opacity = .3;
  learnRoom((roomAt(P.x, P.z, P.lv) || {}).id, 3); MEM.caught++; memSave();
  setTimeout(() => { M.char.play('Melee_Hook', .05, false, 1.4); }, 350);
  setTimeout(() => { $('flash').style.opacity = .85; $('blood').style.opacity = 1; SND.gore(1.2); SND.childScream(G.me === 'Gretel', 1.1); }, 700);
  setTimeout(() => { $('flash').style.opacity = 0; fade(true); }, 1300);
  setTimeout(() => { $('blood').style.opacity = 0; }, 2600);
  setTimeout(afterCaught, 2400);
  $('hud').style.display = 'none';
}
function afterCaught() {
  G.strikes++; G.day++;
  if (G.day > 5) { gameOver(); return; }
  // l'oggetto in mano cade dove ti ha preso (come in Granny)
  if (P.item) { spawnItem(P.item, P.x, LV_Y[P.lv], P.z, P.lv, 0, P.full); P.item = null; P.full = false; }
  cards([{ t: DAYS[G.day], s: (G.day === 5 ? 'L’ultimo giorno. Stasera il forno sarà pronto.' : ['Ti ha trascinato per i capelli fino in camera. Ti manca un’unghia.', 'Ti ha morso. Dice che sei ancora troppo magro.', 'Ti ha chiuso al buio con i resti dell’ultimo bambino.'][G.day % 3]) + (MEM.caught > 2 ? '\n\nLa strega impara. Non rifare le stesse mosse.' : '') }], () => startDay(false));
}
function gameOver() {
  G.phase = 'over';
  $('cardT').textContent = 'Fine della fiaba'; $('cardS').textContent = OVER;
  $('cardB').textContent = 'Ricomincia'; show('card', true);
  $('cardB').onclick = () => { show('card', false); newGame(); };
}

// ---------- FLUSSO ----------
async function newGame() {
  G.day = 1; G.strikes = 0; G.freed = false; G.sibPath = null; G.firstPick = 0; G.crunchHint = 0;
  resetEscapes(); scatterItems(); clearTraps(); P.item = null; P.full = false; MEM.games++; memSave();
  for (const d of Object.values(H.doors)) { d.locked = !!d.ext; d.target = 0; d.open = 0; d.pivot.rotation.y = d.base; }
  H.doors.d_tana.locked = true;
  const c = OBJ.cage, s = G.sibChar; s.grp.position.set(c.cx, 0, c.cz); s.grp.rotation.y = PI; s.play('Crouch_Idle_Loop', 0);
  startDay(true);
}
function startDay(first) {
  Object.assign(P, { x: 4.6, z: 2.6, y: LV_Y[1], lv: 1, yaw: PI * .75, pitch: 0, crouch: false, dead: false, hide: null, stamina: 1, trapped: 0, breath: 1 });
  $('hideMask').className = ''; vm.visible = true; $('bCro').classList.remove('on');
  // la strega parte lontana; il primo giorno "dorme" un po'
  M.frozen = false; monsterForget(); M.night = Math.min(3, 1 + Math.floor((G.day - 1) / 2));
  const sp = HS.randomPointIn(first ? 'lab' : 'cucina'); monsterPlace(sp.x, sp.z, sp.lv, first ? 'idle' : 'patrol'); M.timer = 0; M.idleFor = first ? 20 : 4;
  for (const d of Object.values(H.doors)) if (!d.ext) { d.target = 0; }
  G.phase = 'play'; $('hud').style.display = 'block'; fade(false);
  if (first) { hint('Trova una via di fuga. Gli oggetti brillano.'); G.hintT = 7; toast(DAYS[G.day], 2); }
  else toast(DAYS[G.day], 2.5);
}
function escape(route) {
  G.phase = 'won'; $('hud').style.display = 'none'; SND.ui('ok'); fade(true);
  if (!save.ends.includes(route)) save.ends.push(route); persist();
  const r = ROUTES[route];
  setTimeout(() => {
    $('cardT').textContent = 'Libero! — ' + r.name;
    $('cardS').textContent = r.end + `\n\nVie di fuga scoperte: ${save.ends.length}/3` + (save.ends.length === 3 ? '\n\nLe hai trovate tutte!' : '') + '\n\nCreato da AgonyApp';
    $('cardB').textContent = 'Menu'; show('card', true); $('cardB').onclick = () => { show('card', false); toTitle(); };
  }, 800);
}
function toTitle() {
  G.phase = 'title'; $('hud').style.display = 'none'; show('pause', false); show('title', true); M.active = false;
  $('ends').textContent = (save.ends.length ? `Vie di fuga trovate: ${save.ends.length}/3 · ` : '') + (MEM.caught ? `La strega ricorda ${MEM.caught} catture` : '');
  cam.position.set(11, 1.2, 15); cam.rotation.set(0, 0, 0);
}
function pauseGame(on) { if (on && G.phase !== 'play') return; G.paused = on; show('pause', on); SND.suspend(on); }
async function choose(me) {
  G.me = me; G.sib = me === 'Gretel' ? 'Hansel' : 'Gretel';
  // fratello nella gabbia: l'altro bambino
  if (G.sibChar) scene.remove(G.sibChar.grp);
  const boy = G.sib === 'Hansel';
  G.sibChar = await makeChar({ body: boy ? 'M' : 'F', outfit: boy ? 'Male_Peasant' : 'Female_Peasant', hair: boy ? 'Hair_SimpleParted' : 'Hair_Buns', brows: boy ? 'Eyebrows_Regular' : 'Eyebrows_Female', hairColor: 0xd8b060, cloth: 0xd0b8a0 });
  G.sibChar.grp.scale.setScalar(.68); scene.add(G.sibChar.grp);
  show('who', false);
  cards(INTRO(G.me, G.sib), () => newGame());
}
$('bNew').onclick = () => { SND.soundInit(); SND.ui('tap'); show('title', false); show('who', true); };
$('bGretel').onclick = () => { SND.ui('tap'); choose('Gretel'); };
$('bHansel').onclick = () => { SND.ui('tap'); choose('Hansel'); };
$('pRes').onclick = () => pauseGame(false);
$('pQuit').onclick = () => { pauseGame(false); toTitle(); };
$('pQual').onclick = () => { save.q = ((save.q ?? 1) + 1) % 3; persist(); resize(); $('pQual').textContent = 'Qualità: ' + QUAL[save.q].n; };
$('pSens').onclick = () => { save.sens = Math.round(((save.sens || 1) >= 2 ? .5 : (save.sens || 1) + .25) * 100) / 100; persist(); $('pSens').textContent = 'Sensibilità: ' + save.sens.toFixed(2); };
window.__pause = () => { if (G.phase === 'play') pauseGame(true); else SND.suspend(true); };
window.__resume = () => { if (!G.paused) SND.suspend(false); };
window.__back = () => { if (G.phase === 'play') { pauseGame(!G.paused); return true; } if ($('card').classList.contains('show')) return true; return false; };

// ---------- CICLO ----------
let last = performance.now(), actT = 0, actC = null;
function findActCached(dt) { actT -= dt; if (actT <= 0 || IN.actTap) { actT = .12; actC = findAct(); } return actC; }
function update(dt) {
  updDoors(dt);
  sibUpdate(dt);
  if (G.phase === 'caught') {
    M.char.mixer.update(dt);
    if (G.lunge) { const L = G.lunge; L.t += dt; const k = Math.min(1, L.t / .22); M.x = L.sx + (L.ex - L.sx) * k; M.z = L.sz + (L.ez - L.sz) * k; M.char.grp.position.set(M.x, M.y, M.z); }
    M.char.bones.Head.getWorldPosition(_hd); _lk.lerp(_hd, Math.min(1, dt * 12));
    cam.position.set(P.x + (Math.random() - .5) * .03, _lk.y - .05, P.z); cam.lookAt(_lk); director(dt); return;
  }
  if (G.phase !== 'play') { director(dt); return; }
  updPlayer(dt);
  G.act = findActCached(dt); doAct(dt);
  const pr = $('prompt'); if (G.act) { if (pr.textContent !== G.act.label) pr.textContent = G.act.label; pr.style.display = 'block'; } else pr.style.display = 'none';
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
  renderer.render(scene, cam);
}

// ---------- AVVIO ----------
async function boot() {
  resize();
  const bar = $('bar').firstChild; let p1 = 0, p2 = 0; const prog = () => bar.style.width = ((p1 * .6 + p2 * .4) * 100) + '%';
  $('loadT').textContent = 'Cuocio la casa di zucchero…';
  await HS.loadProps(PROP_IDS, v => { p1 = v; prog(); });
  $('loadT').textContent = 'La strega si sveglia…';
  await loadChars(v => { p2 = v; prog(); });
  HS.build(scene); furnish(); HS.buildNav();
  $('loadT').textContent = 'Apparecchio la tavola…';
  await goreDress();
  const witch = await makeWitch();
  scene.add(witch.grp); monsterInit(witch, 1); M.active = false;
  renderer.compile(scene, cam);
  show('loading', false); toTitle();
  frame();
}
// la strega: corpo base, pelle verdastra, capelli bianchi, cappello e naso aggiunti allo scheletro
async function makeWitch() {
  const w = await makeChar({ body: 'F', outfit: 'Female_Peasant', hair: 'Hair_Long', skin: 0xa8b890, cloth: 0x2a1a2a, hairColor: 0xd8d4cc, head: witchHead, headMap: 'chars/c/T_Signora_Skin.png', bodyMap: 'chars/c/T_Signora_Body.png', eyes: new THREE.MeshBasicMaterial({ color: 0xf0e040 }) });
  w.root.updateMatrixWorld(true);
  const head = w.bones.Head;
  const attach = (obj, wx, wy, wz) => { const v = head.worldToLocal(new THREE.Vector3(wx, wy, wz)); obj.position.copy(v); const q = new THREE.Quaternion(); head.getWorldQuaternion(q); obj.quaternion.copy(q.invert()); head.add(obj); };
  const hatM = new THREE.MeshLambertMaterial({ color: 0x1e1424 });
  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .02, 24), hatM); hat.add(brim);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.13, .5, 16), hatM); cone.position.y = .25; cone.rotation.z = -.25; cone.position.x = .04; hat.add(cone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.135, .14, .05, 16), new THREE.MeshLambertMaterial({ color: 0xc02060 })); band.position.y = .04; hat.add(band);
  hat.scale.setScalar(.78); attach(hat, 0, 1.78, -.02);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.018, .09, 8), new THREE.MeshLambertMaterial({ color: 0xa8b890 }));
  const nz = new THREE.Group(); nose.rotation.x = PI / 2 + .35; nose.position.z = .04; nz.add(nose);
  const wart = new THREE.Mesh(new THREE.SphereGeometry(.007, 6, 4), new THREE.MeshLambertMaterial({ color: 0x6a7a40 })); wart.position.set(.006, -.01, .05); nz.add(wart);
  attach(nz, 0, 1.635, .07);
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
  w.grp.scale.setScalar(1.15);
  return w;
}
function witchHead(g) {
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let r = .8, gg = .9, b = .72;
    const front = Math.min(1, Math.max(0, z / .05));
    const eye = Math.exp(-(((y - 1.657) / .022) ** 2) - (((Math.abs(x) - .034) / .03) ** 2)) * front;
    const k = Math.min(1, eye * 1.2); r *= 1 - k * .7; gg *= 1 - k * .75; b *= 1 - k * .6;
    const mouth = Math.exp(-(((y - 1.594) / .016) ** 2) - ((x / .03) ** 2)) * front;
    const drip = (Math.sin(x * 210 + 1.3) * .5 + .5) ** 3 * Math.exp(-(((y - 1.565) / .035) ** 2) - ((x / .05) ** 2)) * front;
    const blood = Math.min(1, mouth * 1.6 + drip * 1.2);
    r = r * (1 - blood) + .4 * blood; gg = gg * (1 - blood) + .01 * blood; b = b * (1 - blood) + .02 * blood;
    const neck = y < 1.545 ? Math.max(.5, 1 - (1.545 - y) * 10) : 1;
    col[i * 3] = r * neck; col[i * 3 + 1] = gg * neck; col[i * 3 + 2] = b * neck;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
boot().catch(e => { $('loadT').textContent = 'Errore: ' + e.message; console.error(e); });

// controllo automatico dei buchi: fotografa la casa da tanti punti e conta i pixel di "vuoto" (magenta)
function holeScan(step = 1.6) {
  const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0xff00ff); scene.fog = null;
  const S = 64, rt = new THREE.WebGLRenderTarget(S, S), buf = new Uint8Array(S * S * 4), c = new THREE.PerspectiveCamera(95, 1, .05, 60);
  const dirs = [[0, 0], [PI / 2, 0], [PI, 0], [-PI / 2, 0], [0, 1.2], [0, -1.2], [PI, 1.2], [PI, -1.2]], out = [];
  for (const r of HS.ROOMS) {
    const [x0, z0, x1, z1] = r.r;
    for (let x = x0 + .7; x < x1 - .5; x += step) for (let z = z0 + .7; z < z1 - .5; z += step) {
      if (!HS.freeAt(r.lv, x, z, .2) || inStair(x, z)) continue;
      for (const eh of [.4, 1.15, 2.2]) {
        HS.cullUpdate(x, z, r.lv, false);
        for (const [yaw, pitch] of dirs) {
          c.position.set(x, LV_Y[r.lv] + eh, z); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld();
          renderer.setRenderTarget(rt); renderer.render(scene, c); renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf);
          let n = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] > 250 && buf[i + 1] < 5 && buf[i + 2] > 250) n++;
          if (n > 3) out.push({ room: r.id, x: +x.toFixed(1), z: +z.toFixed(1), h: eh, yaw: +yaw.toFixed(2), pitch, n });
        }
      }
    }
  }
  renderer.setRenderTarget(null); scene.background = bg; scene.fog = fog;
  return out;
}
window.__dbg = { holeScan, scene, cam, renderer, G, P, M, H, OBJ, IN, SND, newGame, choose, escape, step: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) update(dt); renderer.render(scene, cam); } };
