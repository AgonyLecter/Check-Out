// CASA DI ZUCCHERO — mani in prima persona: dita articolate che impugnano gli oggetti, torcia nella sinistra,
// oscillazione col passo, ritardo sullo sguardo, gesti (prendere, frugare, spingere), mano sulla bocca col fiato.
// Disegnate in una scena a parte dopo il mondo: non entrano mai nei muri.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const vmScene = new THREE.Scene();
export const vmCam = new THREE.PerspectiveCamera(62, 1, .01, 5);
const hemi = new THREE.HemisphereLight(0xb8a8c8, 0x3a2418, 1.1); vmScene.add(hemi);
const key = new THREE.DirectionalLight(0xffe0c0, .7); key.position.set(.5, 1, .6); vmScene.add(key);
const torchGlow = new THREE.PointLight(0xffd8a0, 0, 1.2, 2); torchGlow.position.set(-.15, -.1, -.4); vmScene.add(torchGlow);
export const VM = { r: null, l: null, ready: false, light: 1 };

// catene delle dita (nomi delle ossa del modello)
const FING = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const SEG = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal'];
// pose: piegatura (0 dritto … 1 pugno) per dita e pollice
const POSES = {
  relax: { f: [.25, .3, .35, .4], t: .15 },
  grip: { f: [1, 1, 1, 1], t: .8 },
  pinch: { f: [.75, .55, .9, 1], t: .7 },
  open: { f: [.05, .05, .08, .1], t: 0 },
  claw: { f: [.6, .6, .65, .7], t: .4 },
  mouth: { f: [.1, .1, .12, .15], t: .2 },
};
const ITEM_POSE = { carillon: 'grip', k_room: 'pinch', coin: 'pinch', pin: 'pinch', k_r: 'pinch', k_g: 'pinch', k_b: 'pinch', k_bone: 'pinch', cookie: 'pinch', note: 'pinch', hammer: 'grip', crowbar: 'grip', pala: 'grip', pliers: 'grip', bucket: 'grip', rope: 'claw', ladder: 'grip' };
// dove sta l'oggetto nel palmo (spazio della mano)
const H2 = Math.PI / 2;
const GRIP = {
  hammer: { p: [0, .05, -.02], r: [-.6, 0, H2], s: .8 }, crowbar: { p: [0, .12, -.03], r: [-.5, .3, H2], s: .8 },
  pliers: { p: [0, 0, -.03], r: [0, H2, 0], s: 1.2 }, bucket: { p: [0, -.17, .02], r: [0, 0, 0], s: 1 },
  rope: { p: [0, .02, -.04], r: [.6, 0, 0], s: 1 }, ladder: { p: [.12, -.05, -.25], r: [H2, 0, .15], s: .6 },
  note: { p: [-.02, .03, -.04], r: [1.2, 0, .3], s: 1.3 }, cookie: { p: [-.01, .02, -.04], r: [1, 0, 0], s: 1.4 },
  key: { p: [-.03, .03, -.07], r: [.3, H2, .5], s: .38 },
  coin: { p: [-.03, .035, -.07], r: [H2, 0, .4], s: .5 }, pin: { p: [-.03, .03, -.07], r: [.3, H2, .5], s: .7 },
  carillon: { p: [-.01, -.02, -.05], r: [0, .3, 0], s: .9 },
  pala: { p: [0, .1, -.03], r: [-.5, .3, H2], s: .55 },
  def: { p: [-.01, .02, -.05], r: [0, H2, .5], s: 1.4 },
};
function PIh() { return Math.PI / 2; }

function rig(gltf, side) {
  const root = gltf.scene, bones = {};
  root.traverse(o => { if (o.isBone || o.type === 'Bone' || /finger|thumb|wrist/.test(o.name)) bones[o.name] = o; });
  let mesh = null; root.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  // pelle da bambino: sporca, graffiata, unghie con sangue rappreso
  mesh.material = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  const g = mesh.geometry, p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 210 + y * 133) * Math.sin(z * 170 - x * 90) * .5 + .5;
    let r = .93, gg = .74, b = .62;
    const dirt = Math.max(0, n - .55) * .9; r -= dirt * .35; gg -= dirt * .35; b -= dirt * .3;
    const cut = Math.max(0, Math.sin(x * 400 + z * 300) - .96) * 18; r = r * (1 - cut) + .5 * cut; gg *= 1 - cut; b *= 1 - cut;
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh.frustumCulled = false;
  const rest = {}; for (const k in bones) rest[k] = bones[k].quaternion.clone();
  const hh0 = { bones }; chains(hh0);
  const holder = new THREE.Group();
  const grip = new THREE.Group(); holder.add(grip);
  // orientamento automatico: dita in avanti, indice verso l'alto (pugno "verticale" come chi impugna un manico)
  root.updateMatrixWorld(true);
  const wp = n => bones[n].getWorldPosition(new THREE.Vector3());
  const W = wp('wrist'), f = wp('middle-finger-tip').sub(W).normalize(), sd = wp('index-finger-metacarpal').sub(wp('pinky-finger-metacarpal')).normalize();
  const basis = (a, b) => { const c = new THREE.Vector3().crossVectors(a, b).normalize(); const b2 = new THREE.Vector3().crossVectors(c, a).normalize(); return new THREE.Matrix4().makeBasis(a.clone(), b2, c); };
  const fd = new THREE.Vector3(-.22 * side, .12, -1).normalize(), sdd = new THREE.Vector3(.25 * side, 1, .15).normalize();
  const m = basis(fd, sdd).multiply(basis(f, sd).transpose());
  const base = new THREE.Quaternion().setFromRotationMatrix(m);
  // il polso nell'origine del contenitore: ruota attorno al polso
  root.position.copy(W).applyQuaternion(base).negate(); const pivot = new THREE.Group(); pivot.quaternion.copy(base); pivot.add(root);
  root.position.copy(W).negate(); holder.add(pivot);
  // presa: dentro il palmo, fra la base delle dita e il polso
  const palm = wp('middle-finger-phalanx-proximal').sub(W).multiplyScalar(.8).applyQuaternion(base);
  grip.position.copy(palm);
  // manica sporca: il braccio arriva dal fondo dello schermo
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(.034, .042, .34, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x5a4636, side: THREE.DoubleSide }));
  sl.geometry.translate(0, -.17, 0); sl.geometry.rotateX(-Math.PI / 2 + .12); sl.position.set(.008 * side, -.005, .02); sl.rotation.y = .22 * side; holder.add(sl);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(.036, .008, 5, 12), new THREE.MeshLambertMaterial({ color: 0x3a2a20 })); cuff.position.copy(sl.position); cuff.rotation.y = .22 * side; holder.add(cuff);
  return { holder, root, bones, rest, mesh, grip, side, base, ch: hh0.ch, th: hh0.th, cur: { f: [.3, .3, .3, .3], t: .2 } };
}
// le ossa del modello sono tutte figlie dell'armatura (gerarchia piatta): la catena del dito si calcola qui
const _q = new THREE.Quaternion(), _R = new THREE.Quaternion(), _v = new THREE.Vector3(), _p = new THREE.Vector3();
function chains(h) {
  const B = h.bones, P = n => B[n].position.clone();
  const side = P('index-finger-metacarpal').sub(P('pinky-finger-metacarpal')).normalize();
  const fdir = P('middle-finger-tip').sub(P('middle-finger-metacarpal')).normalize();
  const palmN = new THREE.Vector3().crossVectors(fdir, side).normalize();
  const mk = (names, ax) => ({ names, pos: names.map(P), q: names.map(n => B[n].quaternion.clone()), ax });
  h.ch = FING.map(f => { const names = [f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip'];
    const d = P(names[3]).sub(P(names[0])).normalize(); return mk(names, new THREE.Vector3().crossVectors(d, palmN).normalize()); });
  const tn = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
  const td = P(tn[3]).sub(P(tn[0])).normalize();
  h.th = mk(tn, new THREE.Vector3().crossVectors(td, palmN).normalize());
}
function bend(h, c, angs) {
  _R.identity(); _p.copy(c.pos[0]);
  for (let k = 0; k < c.names.length; k++) {
    const b = h.bones[c.names[k]];
    if (k < angs.length) _R.multiply(_q.setFromAxisAngle(c.ax, angs[k] * VM.curlSign));
    if (k > 0) { _v.copy(c.pos[k]).sub(c.pos[k - 1]).applyQuaternion(_Rprev); _p.add(_v); }
    b.position.copy(_p); b.quaternion.copy(_R).multiply(c.q[k]);
    _Rprev.copy(_R);
  }
}
const _Rprev = new THREE.Quaternion();
function applyPose(h, pose, dt) {
  const k = Math.min(1, dt * 14);
  for (let i = 0; i < 4; i++) h.cur.f[i] += (pose.f[i] - h.cur.f[i]) * k;
  h.cur.t += (pose.t - h.cur.t) * k;
  h.ch.forEach((c, i) => { const f = h.cur.f[i]; bend(h, c, [f * 1.45, f * 1.6, f * 1.1]);
    if (h.missing && h.missing.has(i)) { const b0 = h.bones[c.names[0]]; for (let k = 1; k < c.names.length; k++) h.bones[c.names[k]].position.copy(b0.position); } });
  const t = h.cur.t; bend(h, h.th, [t * .35, t * .7, t * .9]);
}
VM.curlSign = 1;

export async function loadHands() {
  const L = new GLTFLoader();
  const [r, l] = await Promise.all(['models/hand_r.json', 'models/hand_l.json'].map(u => new Promise((res, rej) => L.load(u, res, undefined, rej))));
  VM.r = rig(r, 1); VM.l = rig(l, -1);
  for (const h of [VM.r, VM.l]) { h.holder.scale.setScalar(1); vmScene.add(h.holder); }
  // torcia (lanterna a olio) nella mano sinistra
  const lan = new THREE.Group();
  const metal = new THREE.MeshLambertMaterial({ color: 0x3a3028 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .02, 10), metal); lan.add(base);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.026, .03, .07, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .55, side: THREE.DoubleSide })); glass.position.y = .045; lan.add(glass);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.008, .028, 6), new THREE.MeshBasicMaterial({ color: 0xffc050 })); flame.position.y = .04; lan.add(flame);
  const top = new THREE.Mesh(new THREE.ConeGeometry(.034, .03, 10), metal); top.position.y = .095; lan.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.02, .004, 4, 10), metal); ring.position.y = .12; lan.add(ring);
  lan.position.set(0, -.07, -.05); VM.l.grip.add(lan); VM.lantern = lan; VM.flame = flame;
  VM.ready = true;
}

// stato animato
const A = { t: 0, reach: 0, reachHand: 1, sway: new THREE.Vector2(), lastYaw: 0, lastPitch: 0, item: '', itemObj: null, shake: 0, hidden: 0, lean: 0, push: 0 };
export function reach(hand = 1) { A.reach = 1; A.reachHand = hand; }
export function push() { A.push = 1; }
export function setItem(id, mesh) {
  if (!VM.ready) return;
  if (A.itemObj) VM.r.grip.remove(A.itemObj);
  A.item = id || ''; A.itemObj = null;
  if (id && mesh) {
    const g = GRIP[id] || (/^k_/.test(id) ? GRIP.key : GRIP.def); mesh.position.set(...g.p); mesh.rotation.set(...g.r); mesh.scale.setScalar(g.s);
    mesh.traverse(o => { if (o.isSprite) o.visible = false; if (o.material && o.material.visible === false) o.visible = false; });
    VM.r.grip.add(mesh); A.itemObj = mesh;
  }
}
// s: { dt, speed, run, crouch, torch, yaw, pitch, hold (0..1 o -1), breath, hidden, light }
export function updHands(s) {
  if (!VM.ready) return;
  const dt = s.dt; A.t += dt;
  // ritardo sullo sguardo
  let dy = s.yaw - A.lastYaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
  const dp = s.pitch - A.lastPitch; A.lastYaw = s.yaw; A.lastPitch = s.pitch;
  A.sway.x += (Math.max(-.06, Math.min(.06, dy * 1.2)) - A.sway.x) * Math.min(1, dt * 8);
  A.sway.y += (Math.max(-.05, Math.min(.05, dp * 1.2)) - A.sway.y) * Math.min(1, dt * 8);
  A.hidden += ((s.hidden ? 1 : 0) - A.hidden) * Math.min(1, dt * 6);
  A.reach = Math.max(0, A.reach - dt * 2.6); A.push = Math.max(0, A.push - dt * 2.2);
  const ph = A.t * (s.run ? 13 : 8.5), amp = Math.min(1, s.speed / 2) * (s.run ? 1.8 : 1) * (s.crouch ? .6 : 1);
  const bobX = Math.sin(ph) * .012 * amp, bobY = -Math.abs(Math.cos(ph)) * .016 * amp;
  const idle = Math.sin(A.t * 1.6) * .004, fear = s.fear || 0;
  const tremble = (Math.random() - .5) * .004 * fear;
  const reachK = Math.sin(A.reach * Math.PI), pushK = Math.sin(A.push * Math.PI);
  const holdK = s.hold > 0 ? 1 : 0;
  // destra
  const R = VM.r, Lh = VM.l;
  const heavy = A.item === 'ladder' || A.item === 'bucket';
  const rOn = A.item || reachK > .05 || pushK > .05 || holdK; A.rl = (A.rl ?? 0) + ((rOn ? 1 : 0) - (A.rl ?? 0)) * Math.min(1, dt * 7);
  // gesti mentre frughi: tirare un cassetto, sollevare un coperchio, spazzare uno scaffale, strappare, affondare
  const g = holdK ? (s.gest || 'lift') : '', hp = s.holdP || 0, w1 = Math.sin(A.t * 11), w2 = Math.sin(A.t * 17 + 1);
  A.gk = (A.gk ?? 0) + ((holdK ? 1 : 0) - (A.gk ?? 0)) * Math.min(1, dt * 8);
  const G = { pull: [.02 * w1, -.03, .1 * hp + .02 * w2, -.2, 0], lift: [-.03, .06 * hp - .03 + .015 * w2, -.06, -.5 - .3 * hp, 0], sweep: [.05 * w1, .02, -.1, -.25, .12 * w1], tear: [.03 + .04 * hp, .01 * w2, -.05, 0, -.4 - .2 * w1], dip: [-.02, -.09 + .03 * w1, -.12, .5, .2 * w2] }[g] || [0, 0, 0, 0, 0];
  const gk = A.gk;
  R.holder.position.set(.15 + bobX - A.sway.x + tremble + G[0] * gk, -.14 + bobY + idle - A.sway.y - A.hidden * .4 - (1 - A.rl) * .35 + (heavy ? -.05 : 0) + G[1] * gk, -.34 - reachK * .16 * (A.reachHand > 0 ? 1 : 0) - pushK * .12 + G[2] * gk);
  R.holder.rotation.set(reachK * .5 + G[3] * gk + holdK * Math.sin(A.t * 22) * .03, 0, (s.run ? Math.sin(ph) * .1 : 0) + G[4] * gk);
  applyPose(R, POSES[A.item ? (ITEM_POSE[A.item] || 'grip') : (reachK > .2 ? 'open' : holdK ? (g === 'pull' ? 'grip' : g === 'lift' || g === 'sweep' ? 'open' : 'claw') : 'relax')], dt);
  // sinistra: torcia, gesti, mano sulla bocca
  const leftOn = s.torch || s.breath || reachK > .05 && A.reachHand < 0 || pushK > .05 || holdK;
  A.lean += ((leftOn ? 1 : 0) - A.lean) * Math.min(1, dt * 7);
  if (s.breath) {
    Lh.holder.position.set(-.05 + tremble * 2, -.13 + Math.sin(A.t * 30) * .002 * (1 + fear), -.21);
    Lh.holder.rotation.set(1.25, -1.0, 0);
    applyPose(Lh, POSES.mouth, dt);
  } else {
    const GL = g === 'lift' ? [.03, G[1], -.06, G[3], 0] : g === 'tear' ? [-.03 - .04 * hp, -.01 * w2, -.05, 0, .4 + .2 * w1] : g === 'sweep' ? [0, -.02, -.02, 0, 0] : g === 'pull' ? [-.02, -.04 + .01 * w1, -.04, 0, .2] : [0, -.04, 0, 0, 0];
    Lh.holder.position.set(-.15 - bobX - A.sway.x + tremble + GL[0] * gk, -.15 + bobY * 1.1 - A.sway.y - (1 - A.lean) * .35 - A.hidden * .4 + GL[1] * gk, -.35 - pushK * .14 - reachK * .14 * (A.reachHand < 0 ? 1 : 0) + GL[2] * gk);
    Lh.holder.rotation.set(GL[3] * gk + holdK * Math.sin(A.t * 19 + 1) * .04, 0, GL[4] * gk);
    applyPose(Lh, POSES[s.torch && !pushK && !holdK ? 'grip' : pushK ? 'open' : holdK ? 'claw' : 'relax'], dt);
  }
  Lh.holder.visible = A.lean > .02 && A.hidden < .9; R.holder.visible = A.hidden < .9 && A.rl > .02;
  VM.lantern.visible = s.torch && !s.breath;
  VM.flame.scale.y = .8 + Math.random() * .4;
  torchGlow.intensity = s.torch ? .8 + Math.random() * .15 : 0;
  hemi.intensity = .35 + s.light * .9; key.intensity = .15 + s.light * .6;
}
VM.baseR = [0, 0, 0]; VM.baseL = [0, 0, 0];
// la strega ti ha tagliato un dito: il dito sparisce, resta un moncherino che sanguina
export function loseFinger(side = -1) {
  if (!VM.ready) return null;
  const h = side < 0 ? VM.l : VM.r; h.missing = h.missing || new Set();
  const order = [3, 2, 0, 1], i = order.find(k => !h.missing.has(k)); if (i === undefined) return null;
  h.missing.add(i);
  const stump = new THREE.Mesh(new THREE.SphereGeometry(.0105, 8, 6), new THREE.MeshLambertMaterial({ color: 0x8a0a0a, emissive: 0x2a0000 }));
  stump.scale.set(1, .7, 1); h.bones[h.ch[i].names[0]].add(stump);
  const bone = new THREE.Mesh(new THREE.SphereGeometry(.004, 6, 4), new THREE.MeshLambertMaterial({ color: 0xeae0c8 })); bone.position.set(0, .006, 0); stump.add(bone);
  return ['l’indice', 'il medio', 'l’anulare', 'il mignolo'][i];
}
export function resetHands() { for (const h of [VM.r, VM.l]) if (h && h.missing) { h.missing.clear(); for (const c of h.ch) h.bones[c.names[0]].children.slice().forEach(o => h.bones[c.names[0]].remove(o)); } }
export function vmResize(aspect) { vmCam.aspect = aspect; vmCam.updateProjectionMatrix(); }
