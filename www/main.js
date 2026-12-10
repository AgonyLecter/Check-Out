// CHECK-OUT — gioco: rendering leggero, giocatore, interazioni, obiettivi, tutorial, regia della notte.
import * as THREE from 'three';
import * as HS from './house.js';
import { H, LV_Y, WALL_H, levelOf, inStair, stairY, collide, roomAt, openDoor, updDoors, WIN } from './house.js';
import { furnish, setupNight, PROP_IDS, OBJ, removeBody, decal } from './layout.js';
import { loadChars, makeChar, signoraHead, CLIPS } from './chars.js';
import { M, monsterInit, monsterPlace, updMonster, runAlong, monsterForget } from './monster.js';
import * as SND from './sound.js';
import { INTRO, NIGHTS, TUTORIAL, REPORT, ENDING } from './story.js';

const $ = id => document.getElementById(id);
const PI = Math.PI;
const SAVE = 'checkout_v2';
const save = JSON.parse(localStorage.getItem(SAVE) || '{"night":1,"q":1,"sens":1}');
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
scene.fog = new THREE.FogExp2(0x050506, .085);
const cam = new THREE.PerspectiveCamera(72, 1, .05, 40);
scene.add(cam);
// luci: numero FISSO (niente ricompilazioni)
const hemi = new THREE.HemisphereLight(0x6a7488, 0x2a2016, .9); scene.add(hemi);
const amb = new THREE.AmbientLight(0x3a3430, .55); scene.add(amb);
const torch = new THREE.SpotLight(0xffe6c0, 0, 15, .6, .55, 1.4); torch.position.set(.15, -.1, 0); cam.add(torch); torch.target.position.set(0, -.3, -3); cam.add(torch.target);
const fill = new THREE.PointLight(0xffd8a8, .35, 4, 2); cam.add(fill);
const lampL = [new THREE.PointLight(0xffb060, 0, 7.5, 1.6), new THREE.PointLight(0xffb060, 0, 7.5, 1.6)]; lampL.forEach(l => scene.add(l));
addEventListener('resize', resize);

// ---------- STATO ----------
const P = { x: 21, z: 2, y: 0, lv: 0, yaw: 0, pitch: 0, crouch: false, run: false, torch: true, moving: false, hide: null, hideT: 0, stamina: 1, carry: false, hasMop: false, dead: false, keys: new Set(), stepT: 0, bob: 0, eye: 1.6 };
const G = { phase: 'load', night: 1, time: 0, len: 540, strikes: 0, cleaned: 0, bagged: 0, burned: 0, tut: -1, paused: false, thunderT: 20, phoneT: 90, act: null, hold: 0, toastT: 0, flash: 0, tickT: 0, dripT: 3, lampT: 0, caughtT: 0, cin: null };
let NIGHT = null;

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
addEventListener('keydown', e => { IN.keys[e.code] = true; if (e.code === 'KeyE') { IN.act = true; IN.actTap = true; } if (e.code === 'KeyF') toggleTorch(); if (e.code === 'KeyC') P.crouch = !P.crouch; });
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
function clockStr() { const m = Math.floor(G.time / G.len * 360); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

// ---------- OBIETTIVI ----------
function objectives() {
  const N = NIGHT, st = OBJ.stains, all = st.length;
  const left = st.filter(s => s.amt > 0).length, bodies = OBJ.bodies.filter(b => !b.done).length;
  const list = [];
  list.push({ t: 'Prendi mocio e sacchi', d: P.hasMop });
  list.push({ t: `Pulisci il sangue (${all - left}/${all})`, d: left === 0 });
  list.push({ t: `Insacca i resti (${N.bodies - bodies}/${N.bodies})`, d: bodies === 0 && !P.carry });
  list.push({ t: `Brucia i sacchi in caldaia (${G.burned}/${N.bodies})`, d: G.burned >= N.bodies });
  if (N.locked && !P.keys.has(N.locked.door) && H.doors[N.locked.door].locked) list.splice(1, 0, { t: `Trova la ${N.locked.keyName}`, d: false, opt: true });
  const done = left === 0 && G.burned >= N.bodies && P.hasMop;
  list.push({ t: 'Esci dalla porta di servizio', d: false, last: true });
  return { list, done };
}
function currentTarget() {
  const o = objectives();
  if (!P.hasMop) return { x: OBJ.cart.position.x, z: OBJ.cart.position.z, lv: 0, n: 'carrello' };
  if (P.carry) return { x: OBJ.furnace.position.x, z: OBJ.furnace.position.z + .8, lv: 0, n: 'caldaia' };
  if (o.done) return { x: 23.4, z: 4, lv: 0, n: 'uscita' };
  // il più vicino tra macchie e corpi (le porte chiuse a chiave: prima la chiave)
  const cands = [];
  const lockedDoor = NIGHT.locked && H.doors[NIGHT.locked.door].locked ? H.doors[NIGHT.locked.door] : null;
  for (const s of OBJ.stains) if (s.amt > 0) cands.push({ x: s.x, z: s.z, lv: s.lv, n: 'sangue', room: s.room });
  for (const b of OBJ.bodies) if (!b.done) cands.push({ x: b.x, z: b.z, lv: b.lv, n: 'resti', room: roomAt(b.x, b.z, b.lv)?.id });
  let pool = cands;
  if (lockedDoor) { const blocked = lockedDoor.rooms[0]; pool = cands.filter(c => c.room !== blocked); if (!pool.length && OBJ.key && !P.keys.has(lockedDoor.id)) { const k = OBJ.key.mesh.position; return { x: k.x, z: k.z, lv: levelOf(k.y), n: 'chiave' }; } if (!pool.length) pool = cands; }
  pool.sort((a, b) => dist2(a) - dist2(b));
  return pool[0] || null;
}
const dist2 = a => (a.x - P.x) ** 2 + (a.z - P.z) ** 2 + (a.lv !== P.lv ? 400 : 0);
let objCache = '';
function drawHUD(dt) {
  const o = objectives();
  let html = `<b>${NIGHT.title}</b>`;
  for (const it of o.list) html += `<div class="${it.d ? 'd' : ''}">${it.d ? '✓' : '•'} ${it.t}</div>`;
  if (html !== objCache) { $('obj').innerHTML = html; objCache = html; }
  $('clock').textContent = clockStr();
  $('strikes').textContent = '✖'.repeat(G.strikes) + '·'.repeat(Math.max(0, 2 - G.strikes));
  $('stam').firstChild.style.width = (P.stamina * 100) + '%';
  // bussola
  const t = currentTarget();
  if (t && !P.hide) {
    let tx = t.x, tz = t.z, floor = '';
    if (t.lv !== P.lv) { // guida verso la scala
      const s = P.lv === 0 ? { x: 13.25, z: 10.8 } : { x: 13.25, z: 2.2 };
      if (!inStair(P.x, P.z)) { tx = s.x; tz = s.z; }
      else { tx = 13.25; tz = t.lv > P.lv ? 2.5 : 10.5; }
      floor = t.lv > P.lv ? ' ↑ sopra' : ' ↓ sotto';
    }
    const a = Math.atan2(-(tx - P.x), -(tz - P.z)) - P.yaw;
    $('arrow').style.transform = `rotate(${-a}rad)`;
    $('cdist').textContent = `${t.n} ${Math.round(Math.hypot(t.x - P.x, t.z - P.z))}m${floor}`;
    $('compass').style.opacity = 1;
  } else $('compass').style.opacity = 0;
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').style.opacity = 0; }
}

// ---------- VIEW MODEL (niente mani: attrezzi) ----------
const vm = new THREE.Group(); cam.add(vm);
const vmMop = new THREE.Group(); vm.add(vmMop);
{
  const stickM = new THREE.MeshLambertMaterial({ color: 0x9a8a70 }), headM = new THREE.MeshLambertMaterial({ color: 0xd8d0c0 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.1, 6), stickM); s.position.y = .45; vmMop.add(s);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .12, 8), headM); vmMop.add(h);
  for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.012, .1, .012), headM); const a = i / 10 * PI * 2; f.position.set(Math.cos(a) * .07, -.08, Math.sin(a) * .07); vmMop.add(f); }
  vmMop.position.set(.32, -.62, -.7); vmMop.rotation.set(-.5, 0, .35); vmMop.visible = false;
}
const vmBag = new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 1), new THREE.MeshLambertMaterial({ color: 0x0c0c0c }));
{ const p = vmBag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 1.3 + Math.sin(p.getX(i) * 20) * .02); vmBag.geometry.computeVertexNormals(); }
vmBag.position.set(-.35, -.55, -.6); vmBag.visible = false; vm.add(vmBag);

// ---------- INTERAZIONE ----------
const ray = new THREE.Raycaster(); ray.far = 2.4; const _c = new THREE.Vector2(0, 0);
function findAct() {
  if (P.hide) return { kind: 'unhide', label: 'Esci' };
  ray.setFromCamera(_c, cam);
  const cands = H.its.filter(m => { const o = m.userData.it; if (!o) return false; const p = m.getWorldPosition(_tmp); return Math.abs(p.y - P.y - 1) < 2.2 && (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 9; });
  const hits = ray.intersectObjects(cands, false);
  // anche il sangue a terra: guardare in basso
  for (const h of hits) {
    const o = h.object.userData.it; if (!o) continue;
    const lbl = label(o); if (lbl) return { ...o, label: lbl };
  }
  // tolleranza: macchia vicina ai piedi
  for (const s of OBJ.stains) if (s.amt > 0 && s.lv === P.lv && Math.hypot(s.x - P.x, s.z - P.z) < 1.1 && P.pitch < -.35 && P.hasMop) return { kind: 'stain', stain: s, label: 'Strofina (tieni premuto)' };
  return null;
}
const _tmp = new THREE.Vector3();
function label(o) {
  switch (o.kind) {
    case 'door': { const d = o.door; if (d.ext) return d.id === 'd_serv' ? 'Porta di servizio' : 'Porta d’ingresso'; if (d.locked) return P.keys.has(d.id) ? 'Apri con la chiave' : 'Chiusa a chiave'; return d.target > .5 ? 'Chiudi' : 'Apri'; }
    case 'hide': return P.carry ? 'Nasconditi (molli il sacco)' : (o.hide.kind === 'letto' ? 'Infilati sotto' : 'Entra nell’armadio');
    case 'cart': return P.hasMop ? 'Carrello' : 'Prendi mocio e sacchi';
    case 'stain': return P.hasMop ? 'Strofina (tieni premuto)' : 'Ti serve il mocio';
    case 'body': return P.carry ? 'Hai già un sacco in mano' : P.hasMop ? 'Insacca (tieni premuto)' : 'Ti servono i sacchi';
    case 'bag': return P.carry ? null : 'Raccogli il sacco';
    case 'furnace': return P.carry ? 'Brucia il sacco' : 'Caldaia';
    case 'key': return 'Prendi la chiave';
  }
  return null;
}
function doAct(dt) {
  const a = G.act;
  const tap = IN.actTap; IN.actTap = false;
  if (!a) { G.hold = 0; ringShow(0); SND.scrub(false); return; }
  if (a.kind === 'stain' && P.hasMop) {
    if (!IN.act) { SND.scrub(false); ringShow(0); G.hold = 0; vmMop.userData.scrub = false; return; }
    const s = a.stain; s.amt = Math.max(0, s.amt - dt / 2.4); s.mesh.material.opacity = s.amt;
    vmMop.userData.scrub = true; SND.scrub(true, G.time);
    G.noiseT = (G.noiseT || 0) - dt; if (G.noiseT <= 0) { G.noiseT = .9; SND.noise(P.x, P.z, P.lv, .32, 'scrub'); }
    ringShow(1 - s.amt);
    if (s.amt <= 0) { H.group.remove(s.mesh); H.its = H.its.filter(m => m !== s.mesh); SND.scrub(false); SND.ui('ok'); ringShow(0); vmMop.userData.scrub = false; tutEvent('stain'); }
    return;
  }
  vmMop.userData.scrub = false; SND.scrub(false);
  if (a.kind === 'body' && P.hasMop && !P.carry) {
    if (!IN.act) { G.hold = 0; ringShow(0); return; }
    G.hold += dt; ringShow(G.hold / 3);
    G.noiseT = (G.noiseT || 0) - dt; if (G.noiseT <= 0) { G.noiseT = .8; SND.noise(P.x, P.z, P.lv, .38, 'bag'); SND.rustle(); if (Math.random() < .5) SND.splat(a.body.x, LV_Y[a.body.lv], a.body.z, .5); }
    if (G.hold >= 3) { removeBody(a.body); P.carry = true; G.hold = 0; ringShow(0); SND.ui('ok'); toast('Sacco pieno. Portalo in caldaia.'); tutEvent('bag'); }
    return;
  }
  G.hold = 0; ringShow(0);
  if (!tap) return;
  switch (a.kind) {
    case 'unhide': unhide(); break;
    case 'door': {
      const d = a.door; const cx = d.a === 'x' ? d.c : d.p, cz = d.a === 'x' ? d.p : d.c;
      if (d.id === 'd_serv') { if (objectives().done && !P.carry) { endNight(); } else { SND.locked(cx, LV_Y[d.lv], cz); toast('Non hai ancora finito.'); } break; }
      if (d.ext) { SND.locked(cx, LV_Y[d.lv], cz); toast('Chiusa. La chiave ce l’ha lei.'); break; }
      if (d.locked) { if (P.keys.has(d.id)) { d.locked = false; SND.keys(); toast('Aperta.'); } else { SND.locked(cx, LV_Y[d.lv], cz); SND.noise(cx, cz, d.lv, .25); toast('Chiusa a chiave.'); } break; }
      const open = d.target < .5; openDoor(d, P.x, P.z, open ? 1 : 0); d.speed = P.run ? 4 : 2;
      SND.doorSnd(cx, LV_Y[d.lv], cz, open, d.metal); SND.noise(cx, cz, d.lv, P.run ? .55 : .22, 'door');
      break;
    }
    case 'hide': hide(a.hide); break;
    case 'cart': if (!P.hasMop) { P.hasMop = true; OBJ.cart.userData.mop.visible = false; vmMop.visible = true; SND.ui('ok'); SND.rustle(); toast('Mocio e sacchi presi'); tutEvent('cart'); } break;
    case 'furnace': if (P.carry) burn(); break;
    case 'bag': P.carry = true; H.group.remove(a.bag.mesh); H.its = H.its.filter(m => m !== a.bag.mesh); SND.rustle(); break;
    case 'key': P.keys.add(a.key.door.id); H.group.remove(a.key.mesh); H.its = H.its.filter(m => m.userData.it?.key !== a.key); SND.keys(); toast('Hai preso la ' + a.key.name); break;
  }
}
function ringShow(p) { $('ring').style.display = p > 0 ? 'block' : 'none'; $('ringP').style.strokeDashoffset = 119.4 * (1 - Math.min(1, p)); }
function burn() {
  P.carry = false; G.burned++;
  const f = OBJ.furnace, u = f.userData;
  SND.fire(f.position.x, 0, f.position.z, 3);
  SND.noise(f.position.x, f.position.z, 0, 1.0, 'fire'); // molto rumoroso: lei arriva
  G.burnT = 3.5; toast(G.burned >= NIGHT.bodies ? 'Bruciato. Ha fatto rumore… nasconditi.' : 'Bruciato. Ha fatto rumore!');
  tutEvent('burn');
}
function dropBag() {
  const m = new THREE.Mesh(vmBag.geometry, vmBag.material); m.position.set(P.x, LV_Y[P.lv] + .3, P.z); H.group.add(m);
  const bag = { mesh: m }; m.userData.it = { kind: 'bag', bag }; H.its.push(m); P.carry = false; SND.bodyfall(P.x, LV_Y[P.lv], P.z);
  SND.noise(P.x, P.z, P.lv, .3);
}
function hide(h) {
  if (P.carry) dropBag();
  P.hide = h; P.hideT = 0; P.prev = { x: P.x, z: P.z };
  P.x = h.x; P.z = h.z; P.yaw = h.yaw; P.pitch = 0; P.lv = h.lv; P.y = LV_Y[h.lv];
  $('hideMask').className = h.kind; vm.visible = false;
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .12);
  tutEvent('hide');
}
function unhide() {
  const h = P.hide; if (!h) return;
  P.hide = null; P.x = h.out.x; P.z = h.out.z; $('hideMask').className = ''; vm.visible = true;
  SND.creak(h.x, P.y + 1, h.z, .4); SND.noise(h.x, h.z, h.lv, .15);
}

// ---------- GIOCATORE ----------
const SPD = { walk: 1.9, run: 3.6, crouch: 1.0 };
function updPlayer(dt) {
  if (P.hide) { P.hideT += dt; return; }
  let mx = IN.mx, mz = IN.mz;
  if (IN.keys.KeyW) mz = -1; if (IN.keys.KeyS) mz = 1; if (IN.keys.KeyA) mx = -1; if (IN.keys.KeyD) mx = 1;
  if (IN.keys.ShiftLeft) P.run = true; else if (!('ontouchstart' in window)) P.run = false;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const running = P.run && mag > .3 && P.stamina > .02 && !P.carry && !P.crouch;
  P.stamina = Math.max(0, Math.min(1, P.stamina + (running ? -dt / 6 : dt / 9)));
  if (P.stamina <= 0.01 && running) SND.breath(.5);
  let sp = (P.crouch ? SPD.crouch : running ? SPD.run : SPD.walk) * (P.carry ? .75 : 1) * mag;
  P.moving = mag > .1;
  if (P.moving) {
    const a = Math.atan2(mx, mz) + P.yaw;
    const nx = P.x + Math.sin(a) * sp * dt, nz = P.z + Math.cos(a) * sp * dt;
    const p = { x: nx, z: nz };
    collide(p, P.lv, .3);
    // corpo della Signora: non si attraversa
    if (M.active && Math.abs(M.y - P.y) < 1.5) { const dx = p.x - M.x, dz = p.z - M.z, d = Math.hypot(dx, dz); if (d < .7 && d > 1e-4) { p.x = M.x + dx / d * .7; p.z = M.z + dz / d * .7; } }
    P.x = p.x; P.z = p.z;
    P.bob += dt * sp * 2.3;
    P.stepT -= dt * sp;
    if (P.stepT <= 0) {
      P.stepT = .75; const r = roomAt(P.x, P.z, P.lv);
      SND.stepPlayer(SND.surfaceOf(r ? r.floor : 'wood'), running, P.crouch);
      if (running) SND.noise(P.x, P.z, P.lv, .6, 'run'); else if (!P.crouch) SND.noise(P.x, P.z, P.lv, .1, 'walk');
    }
  }
  if (inStair(P.x, P.z)) { P.y = stairY(P.z); P.lv = levelOf(P.y); } else P.y = LV_Y[P.lv];
  P.runningNow = running;
}
function updCamera(dt) {
  let eye;
  if (P.hide) eye = P.hide.kind === 'letto' ? .28 : 1.5;
  else eye = P.crouch ? 1.0 : 1.6;
  P.eye += (eye - P.eye) * Math.min(1, dt * 10);
  const bob = P.hide ? 0 : Math.sin(P.bob) * .035 * (P.runningNow ? 1.6 : 1);
  if (P.hide) { const h = P.hide, k = h.kind === 'letto' ? .55 : .42; cam.position.set(h.x - Math.sin(h.yaw) * k, P.y + P.eye, h.z - Math.cos(h.yaw) * k); }
  else cam.position.set(P.x, P.y + P.eye + bob, P.z);
  cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
  // attrezzo in mano
  vmMop.visible = P.hasMop && !P.carry; vmBag.visible = P.carry;
  const t = performance.now() / 1000;
  if (vmMop.userData.scrub) { vmMop.position.set(.15 + Math.sin(t * 9) * .12, -.75, -.85); vmMop.rotation.set(-1.0, 0, .2 + Math.sin(t * 9) * .2); }
  else { vmMop.position.set(.32 + Math.sin(P.bob * .5) * .015, -.62 + Math.abs(Math.cos(P.bob * .5)) * .02, -.7); vmMop.rotation.set(-.5, 0, .35); }
  vmBag.position.y = -.55 + Math.sin(P.bob) * .03;
  torch.intensity = P.torch && !P.hide ? 22 : 0;
  fill.intensity = P.hide ? .05 : .35;
  SND.listen(P.x, P.y + P.eye, P.z, P.yaw, P.lv);
}

// ---------- REGIA DELLA CASA ----------
function director(dt) {
  // tuoni
  G.thunderT -= dt;
  if (G.thunderT <= 0) { G.thunderT = 25 + Math.random() * 40; SND.thunder(() => setTimeout(() => G.flash = 1, 100)); }
  if (G.flash > 0) { G.flash = Math.max(0, G.flash - dt * 2.5); WIN.uniforms.uFlash.value = G.flash > .5 ? 1 : G.flash * 1.2; hemi.intensity = .9 + G.flash * 1.6; }
  WIN.uniforms.uT.value += dt;
  // telefono: dalla notte 2 suona e attira la Signora (un aiuto, se sai sfruttarlo)
  if (G.night >= 2) { G.phoneT -= dt; if (G.phoneT <= 0) { G.phoneT = 70 + Math.random() * 60; const p = OBJ.phone; SND.phoneRing(p.x, LV_Y[0] + 1, p.z, 4); setTimeout(() => SND.noise(p.x, p.z, 0, .9, 'phone'), 400); } }
  // pendolo
  G.tickT -= dt; if (G.tickT <= 0 && OBJ.clock) { G.tickT = 1; const b = OBJ.clock.userData.box; G.tock = !G.tock; if (P.lv === 0) SND.tick((b.min.x + b.max.x) / 2, 1.5, (b.min.z + b.max.z) / 2, G.tock); }
  G.dripT -= dt; if (G.dripT <= 0) { G.dripT = 1.4 + Math.random() * 2; const d = OBJ['drip' + P.lv]; if (d && Math.hypot(d.x - P.x, d.z - P.z) < 9) SND.drip(d.x, d.y, d.z); }
  // lampade: le due più vicine diventano luci vere; tremano quando lei è vicina
  G.lampT -= dt;
  if (G.lampT <= 0) {
    G.lampT = .4;
    const ls = H.lamps.filter(l => l.lv === P.lv).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    lampL.forEach((L, i) => { const l = ls[i]; if (l) { L.position.set(l.x, l.y - .1, l.z); L.userData.l = l; } else L.userData.l = null; });
  }
  const t = performance.now() / 1000;
  const near = M.active ? Math.max(0, 1 - Math.hypot(M.x - P.x, M.z - P.z) / 8) * (M.lv === P.lv ? 1 : .3) : 0;
  for (const l of H.lamps) { const fl = near > .2 && Math.random() < near * .3 ? .1 : 1; l.halo.material.opacity = l.base * fl; l.flick = fl; }
  lampL.forEach(L => { const l = L.userData.l; L.intensity = l ? 2.4 * (l.flick || 1) : 0; });
  // fuoco della caldaia
  if (G.burnT > 0) { G.burnT -= dt; const u = OBJ.furnace.userData, k = Math.max(0, Math.min(1, G.burnT / 1.5)) * (.8 + Math.random() * .2); u.glowM.color.setRGB(.2 + k * .8, .05 + k * .35, 0); u.fl.intensity = k * 6; }
  G.cullT = (G.cullT || 0) - dt; if (G.cullT <= 0) { G.cullT = .2; const c = G.cin ? G.cin.cam : null; c ? HS.cullUpdate(c.x, c.z, levelOf(c.y), false) : HS.cullUpdate(P.x, P.z, P.lv, inStair(P.x, P.z)); }
  // tensione per la colonna sonora
  const T = SND.TENSION; T.dist = M.active ? Math.hypot(M.x - P.x, M.z - P.z) + Math.abs(M.lv - P.lv) * 6 : 99; T.hidden = !!P.hide;
  T.level = M.state === 'chase' ? 2 : (M.state === 'investigate' || M.state === 'search' || M.state === 'checkHide') ? 1 : 0;
  SND.director(dt, t);
}

// ---------- TUTORIAL (notte 1) ----------
function tutSet(i) {
  G.tut = i; const s = TUTORIAL[i]; if (!s) return;
  if (s.id === 'free') { hint(''); return; }
  toast(s.txt, 3.5); hint(s.hint);
  if (s.id === 'hide') {
    // la Signora scende dalla sua camera verso il punto dove sei
    SND.stinger();
    const tgt = { x: P.x, z: P.z, lv: P.lv };
    monsterPlace(16.5, 13, 1, 'patrol');
    runAlong([{ x: 11, z: 13, lv: 1 }, { x: 11, z: 6, lv: 1 }, { x: tgt.x, z: tgt.z, lv: tgt.lv, wait: 3 }, { x: 11, z: 3, lv: 1 }, { x: 13.25, z: 11, lv: 0 }, { x: 10, z: 13, lv: 0 }], () => { if (G.tut === 4) tutSet(5); }, 1.0);
  }
}
function tutEvent(ev) {
  if (!NIGHT.tutorial || G.tut < 0) return;
  const id = TUTORIAL[G.tut]?.id;
  if (id === 'cart' && ev === 'cart') tutSet(1);
  else if (id === 'stain' && ev === 'stain') tutSet(3);
  else if (id === 'hide' && ev === 'hide') tutSet(4);
}
function tutUpdate() {
  if (!NIGHT.tutorial || G.tut < 0) return;
  const id = TUTORIAL[G.tut]?.id;
  if (id === 'up' && P.lv === 1 && !inStair(P.x, P.z)) tutSet(2);
  if (id === 'wait' && !P.hide && M.state !== 'script') tutSet(5);
}

// ---------- CATTURA ----------
const cb = {
  caught() { caught(false); },
  caughtInHide(h) { caught(true); },
};
function caught(fromHide) {
  if (G.phase !== 'play') return;
  G.phase = 'caught'; G.caughtT = 0; P.dead = true;
  if (P.hide) { unhide(); }
  SND.scrub(false); ringShow(0);
  // si gira verso di lei, lei si avventa
  M.frozen = true; M.state = 'grab';
  const dx = M.x - P.x, dz = M.z - P.z;
  P.yaw = Math.atan2(-dx, -dz); P.pitch = .12;
  const d = Math.hypot(dx, dz) || 1; M.x = P.x + dx / d * 1.25; M.z = P.z + dz / d * 1.25; M.yaw = Math.atan2(P.x - M.x, P.z - M.z);
  M.char.grp.position.set(M.x, M.y, M.z); M.char.grp.rotation.y = M.yaw; _lk.set(M.x, M.y + 1.8, M.z);
  M.char.play('Idle_Loop', 0); G.lunge = { t: 0, sx: M.x, sz: M.z, ex: P.x + dx / d * .42, ez: P.z + dz / d * .42 };
  SND.jumpscare(); $('flash').style.opacity = .3;
  setTimeout(() => { $('flash').style.opacity = 0; fade(true); SND.eat(1); SND.scream(false, .7, 3000); }, 900);
  setTimeout(() => afterCaught(), 2600);
  $('hud').style.display = 'none';
}
function afterCaught() {
  G.strikes++;
  if (G.strikes >= 3) { gameOver(); return; }
  // ti risvegli nel ripostiglio, un'ora persa
  G.time = Math.min(G.len - 30, G.time + G.len / 6);
  P.x = 21; P.z = 2.5; P.lv = 0; P.y = 0; P.yaw = PI; P.pitch = 0; P.dead = false; P.carry = false; P.stamina = 1;
  M.frozen = false; monsterForget(); const far = HS.randomPointIn(G.night === 3 ? 'cam3' : 'tana'); monsterPlace(far.x, far.z, far.lv, 'patrol');
  for (const d of Object.values(H.doors)) if (!d.ext && !d.locked) { d.target = 0; }
  G.phase = 'play'; $('hud').style.display = 'block';
  fade(false); toast(`Ti risvegli nel ripostiglio. ${['', 'Le resta fame.', 'Ultima possibilità.'][G.strikes]}`, 4);
}
function gameOver() {
  G.phase = 'over';
  $('cardT').textContent = 'Check-out'; $('cardS').textContent = 'La Signora ti ha mangiato.\nDomani arriverà un nuovo addetto alle pulizie.';
  $('cardB').textContent = 'Riprova la notte'; show('card', true);
  $('cardB').onclick = () => { show('card', false); startNight(G.night); };
}

// ---------- FLUSSO ----------
async function startNight(n) {
  G.night = n; NIGHT = NIGHTS[n]; save.night = n; persist();
  show('title', false); fade(true);
  hint(''); $('hud').style.display = 'none';
  for (const d of Object.values(H.doors)) { d.locked = !!d.ext; d.target = 0; d.open = 0; d.pivot.rotation.y = d.base; }
  await setupNight(NIGHT);
  G.time = 0; G.len = NIGHT.minutes * 60; G.strikes = 0; G.burned = 0; G.tut = -1; G.phoneT = 80; G.thunderT = 12; G.burnT = 0;
  Object.assign(P, { x: 21, z: 3, y: 0, lv: 0, yaw: PI * .9, pitch: 0, crouch: false, carry: false, hasMop: false, dead: false, hide: null, stamina: 1 });
  P.keys = new Set(); OBJ.cart.userData.mop.visible = true; $('hideMask').className = ''; vm.visible = true; $('bCro').classList.remove('on');
  M.night = n; M.frozen = false;
  await introCam();
}
// filmato d'apertura: telecamera di sorveglianza nella stanza del delitto, lei che mangia
function introCam() {
  return new Promise(res => {
    const b = OBJ.bodies[0];
    G.phase = 'cin'; M.active = true; M.frozen = true;
    const ch = M.char; M.x = b.x + .7; M.z = b.z + .35; { const r0 = roomAt(b.x, b.z, b.lv).r; if (M.x > r0[2] - .5) M.x = b.x - .7; if (M.z > r0[3] - .5) M.z = b.z - .35; } M.lv = b.lv; M.y = LV_Y[b.lv]; M.yaw = Math.atan2(b.x - M.x, b.z - M.z);
    ch.grp.position.set(M.x, M.y, M.z); ch.grp.rotation.y = M.yaw; ch.grp.visible = true;
    ch.play('Consume', 0, true, .8);
    const r = roomAt(b.x, b.z, b.lv), [x0, z0, x1, z1] = r.r;
    let dx = b.x - M.x, dz = b.z - M.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    let cx = b.x + dx * 1.7, cz = b.z + dz * 1.7;
    cx = Math.max(x0 + .3, Math.min(x1 - .3, cx)); cz = Math.max(z0 + .3, Math.min(z1 - .3, cz));
    G.cin = { t: 0, cam: new THREE.Vector3(cx, LV_Y[b.lv] + 2.0, cz), look: new THREE.Vector3(M.x * .7 + b.x * .3, LV_Y[b.lv] + 1.1, M.z * .7 + b.z * .3), done: () => { G.cin = null; endCin(); res(); } };
    $('cams').style.display = 'block'; $('camLb').textContent = `CAM ${['', '1', '2', '3'][n3(b)]} — ${r.name.toUpperCase()}`;
    canvas.style.filter = 'grayscale(1) contrast(1.15) brightness(1.7)';
    fade(false); scene.fog.density = .03; torch.intensity = 14; torch.angle = .9; amb.intensity = 2.2;
    SND.ambienceOn(true);
    $('camSkip').onclick = () => G.cin && (G.cin.t = 99);
  });
}
const n3 = b => Math.min(3, Math.max(1, Math.round(b.x / 8) + 1));
function updCin(dt) {
  const c = G.cin; c.t += dt; director(dt);
  cam.position.copy(c.cam); cam.lookAt(c.look);
  const m = Math.floor(c.t * 10) % 60; $('camTs').textContent = `23:4${Math.min(9, Math.floor(c.t))}:${String(m).padStart(2, '0')}`;
  M.char.mixer.update(dt);
  if (c.t > .8 && !c.e1) { c.e1 = 1; SND.eat(.8); }
  if (c.t > 2.6 && !c.e2) { c.e2 = 1; SND.eat(.9); }
  if (c.t > 4.2 && !c.e3) { c.e3 = 1; SND.eat(1); }
  // si accorge della telecamera
  if (c.t > 5.2 && !c.e4) { c.e4 = 1; M.yaw = Math.atan2(c.cam.x - M.x, c.cam.z - M.z); M.char.grp.rotation.y = M.yaw; M.char.play('Zombie_Idle_Loop', .4); SND.growl(M.x, M.y, M.z, 1); }
  if (c.t > 6.6 || c.t > 90) c.done();
  SND.listen(c.cam.x, c.cam.y, c.cam.z, 0, levelOf(c.cam.y));
}
function endCin() {
  $('cams').style.display = 'none'; canvas.style.filter = ''; torch.angle = .6; scene.fog.density = .085; amb.intensity = .55;
  fade(true);
  setTimeout(() => {
    cards([{ t: NIGHT.title, s: `Ospiti: ${NIGHT.guests}\n\nTurno: 00:00 – 06:00` }], () => {
      const sp = HS.randomPointIn(NIGHT.sig);
      M.frozen = false; monsterPlace(sp.x, sp.z, sp.lv, NIGHT.tutorial ? 'idle' : 'patrol');
      if (NIGHT.tutorial) { M.active = false; tutSet(0); }
      G.phase = 'play'; $('hud').style.display = 'block'; fade(false);
    });
  }, 700);
}
function endNight() {
  G.phase = 'report'; $('hud').style.display = 'none'; SND.ui('ok'); fade(true);
  const rv = REPORT[G.night - 1];
  setTimeout(() => {
    $('cardT').textContent = `${NIGHT.title} — completata`;
    $('cardS').textContent = `Uscito alle ${clockStr()}\n\nRecensioni del mattino:\n${rv.join('\n')}`;
    $('cardB').textContent = G.night < 3 ? 'Notte successiva' : 'Continua'; show('card', true);
    $('cardB').onclick = () => { show('card', false); if (G.night < 3) startNight(G.night + 1); else ending(); };
  }, 700);
}
function ending() {
  save.night = 1; save.done = true; persist();
  cards(ENDING, () => {
    $('cardT').textContent = 'CHECK-OUT'; $('cardS').textContent = 'Grazie per aver giocato.\n\nCreato da AgonyApp\n\nPersonaggi e animazioni: Quaternius (CC0)\nModelli e texture: Poly Haven (CC0)\nSuoni: OpenGameArt — CC0; “Horror Sound Library” di Little Robot Sound Factory (CC-BY 3.0); passi di congusbongus (CC-BY 3.0)';
    $('cardB').textContent = 'Menu'; show('card', true); $('cardB').onclick = () => { show('card', false); toTitle(); };
  });
}
function timeUp() {
  G.phase = 'caught'; $('hud').style.display = 'none';
  $('cardT').textContent = '06:00'; $('cardS').textContent = 'Il sole sorge. La casa non è pulita.\nGli ospiti nuovi vedranno il sangue. La Signora non perdona.';
  SND.jumpscare(); $('cardB').textContent = 'Riprova la notte'; show('card', true); $('cardB').onclick = () => { show('card', false); startNight(G.night); };
}
function toTitle() {
  G.phase = 'title'; $('hud').style.display = 'none'; show('pause', false);
  $('bCont').style.display = save.night > 1 ? 'inline-block' : 'none'; $('bCont').textContent = `Continua (Notte ${save.night})`;
  show('title', true); M.active = false;
  cam.position.set(11, 1.6, 15); cam.rotation.set(0, 0, 0);
}
function pauseGame(on) {
  if (on && G.phase !== 'play') return;
  G.paused = on; show('pause', on); SND.suspend(on);
}
$('bNew').onclick = () => { SND.soundInit(); SND.ui('tap'); show('title', false); cards(INTRO, () => startNight(1)); };
$('bCont').onclick = () => { SND.soundInit(); SND.ui('tap'); startNight(save.night); };
$('pRes').onclick = () => pauseGame(false);
$('pQuit').onclick = () => { pauseGame(false); toTitle(); };
$('pQual').onclick = () => { save.q = ((save.q ?? 1) + 1) % 3; persist(); resize(); $('pQual').textContent = 'Qualità: ' + QUAL[save.q].n; };
$('pSens').onclick = () => { save.sens = Math.round(((save.sens || 1) >= 2 ? .5 : (save.sens || 1) + .25) * 100) / 100; persist(); $('pSens').textContent = 'Sensibilità: ' + save.sens.toFixed(2); };
window.__pause = () => { if (G.phase === 'play') pauseGame(true); else SND.suspend(true); };
window.__resume = () => { if (!G.paused) SND.suspend(false); };
window.__back = () => { if (G.phase === 'play') { pauseGame(!G.paused); return true; } if ($('card').classList.contains('show')) return true; return false; };

// ---------- CICLO ----------
let last = performance.now();
function update(dt) {
  updDoors(dt);
  if (G.phase === 'cin' && G.cin) { updCin(dt); return; }
  if (G.phase === 'caught') { M.char.mixer.update(dt); if (G.lunge) { const L = G.lunge; L.t += dt; const k = Math.min(1, L.t / .22); M.x = L.sx + (L.ex - L.sx) * k; M.z = L.sz + (L.ez - L.sz) * k; M.char.grp.position.set(M.x, M.y, M.z); } M.char.bones.Head.getWorldPosition(_hd); _lk.lerp(_hd, Math.min(1, dt * 12)); cam.position.set(P.x + (Math.random() - .5) * .03, _lk.y - .02, P.z); cam.lookAt(_lk); director(dt); return; }
  if (G.phase !== 'play') { director(dt); return; }
  G.time += dt; if (G.time >= G.len) { timeUp(); return; }
  updPlayer(dt);
  G.act = findActCached(dt); doAct(dt);
  const pr = $('prompt'); if (G.act) { if (pr.textContent !== G.act.label) pr.textContent = G.act.label; pr.style.display = 'block'; } else pr.style.display = 'none';
  updMonster(dt, P, cb);
  tutUpdate();
  director(dt);
  updCamera(dt);
  drawHUD(dt);
}
let actT = 0, actC = null; const _hd = new THREE.Vector3(), _lk = new THREE.Vector3();
function findActCached(dt) { actT -= dt; if (actT <= 0 || IN.actTap) { actT = .12; actC = findAct(); } return actC; }
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(); let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.paused) return;
  try { update(dt); } catch (e) { if (!G.errShown) { G.errShown = 1; console.error(e); } }
  renderer.render(scene, cam);
}

// ---------- AVVIO ----------
async function boot() {
  resize();
  const bar = $('bar').firstChild; let p1 = 0, p2 = 0; const prog = () => bar.style.width = ((p1 * .6 + p2 * .4) * 100) + '%';
  $('loadT').textContent = 'Arredo la villa…';
  await HS.loadProps(PROP_IDS, v => { p1 = v; prog(); });
  $('loadT').textContent = 'Sveglio la Signora…';
  await loadChars(v => { p2 = v; prog(); });
  HS.build(scene); furnish(); HS.buildNav();
  const sig = await makeChar({ body: 'F', outfit: 'Female_Peasant', hair: 'Hair_Long', skin: 0xc8ccc4, cloth: 0x2a2224, hairColor: 0x161210, head: signoraHead, headMap: 'chars/c/T_Signora_Skin.png', bodyMap: 'chars/c/T_Signora_Body.png', eyes: new THREE.MeshBasicMaterial({ color: 0xe8e8d8 }) });
  scene.add(sig.grp);
  monsterInit(sig, 1); M.active = false;
  // precompila gli shader una volta (evita scatti al primo incontro)
  renderer.compile(scene, cam);
  show('loading', false); toTitle();
  frame();
}
boot().catch(e => { $('loadT').textContent = 'Errore: ' + e.message; console.error(e); });

// debug per i test automatici
window.__dbg = { renderer, G, P, M, H, OBJ, startNight, step: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) update(dt); renderer.render(scene, cam); }, objectives, IN, SND };
