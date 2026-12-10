// CHECK-OUT — arredamento, oggetti interattivi e "regista" del disordine notturno (sangue, corpi, chiavi).
import * as THREE from 'three';
import { H, LV_Y, WALL_H, place, lamp, addHide, randomPointIn, texMat, freeAt, roomAt } from './house.js';
import { makeChar } from './chars.js';

const PI = Math.PI;
export const PROP_IDS = ['ArmChair_01', 'Chandelier_02', 'ClassicConsole_01', 'ClassicNightstand_01', 'GothicBed_01', 'GothicCabinet_01', 'GothicCommode_01', 'Rockingchair_01', 'Sofa_01', 'Television_01', 'WoodenTable_01',
  'antique_ceramic_vase_01', 'bleach_bottle', 'dining_chair_02', 'dining_table', 'electric_stove', 'fancy_picture_frame_01', 'hanging_picture_frame_02', 'multi_cleaner_bottle',
  'painted_wooden_cabinet', 'plastic_crate_02', 'rubber_duck_toy', 'standing_picture_frame_01', 'steel_frame_shelves_01', 'trashbag', 'vintage_day_bed', 'vintage_grandfather_clock_01', 'vintage_oil_lamp',
  'vintage_suitcase', 'vintage_wooden_drawer_01', 'wall_clock', 'wine_bottles_01', 'wooden_bookshelf_worn', 'wooden_broom', 'wooden_bucket_01'];

export const OBJ = { cart: null, furnace: null, phone: null, clock: null, drawers: {}, stains: [], bodies: [], key: null, decor: [] };
const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || H.group).add(b); return b; }
function it(obj, data) { obj.traverse(c => { if (c.isMesh) { c.userData.it = data; H.its.push(c); } }); }
function coll(lv, x0, z0, x1, z1) { H.boxes[lv].push([x0, z0, x1, z1]); }

export function furnish() {
  const P = place;
  // ---------- PIANO TERRA ----------
  // cucina
  P('electric_stove', 6, .42, 0, 0);
  const kc = P('painted_wooden_cabinet', .4, 1.4, 0, PI / 2, { coll: 2 }); kc && addHide('armadio', kc, 0, .4, 1.4, PI / 2 + PI, 'credenza');
  P('WoodenTable_01', 3.6, 3.4, 0, 0);
  OBJ.drawers.cucina = P('vintage_wooden_drawer_01', 1.5, 6.5, 0, PI);
  P('wine_bottles_01', 7.3, 6.5, 0, 0, { coll: 0 });
  lamp(4, 3.5, 0);
  // sala da pranzo
  P('dining_table', 3.6, 11.5, 0, PI / 2);
  for (const [x, z, r] of [[2.7, 11.5, PI / 2], [4.5, 11.5, -PI / 2]]) P('dining_chair_02', x, z, 0, r, { coll: 0 });
  P('Chandelier_02', 3.6, 11.5, 0, 0, { y: WALL_H[0] - .9, coll: 0 });
  P('GothicCommode_01', .45, 8.6, 0, PI / 2); P('antique_ceramic_vase_01', .45, 8.6, 0, 0, { y: 1.2, coll: 0 });
  P('wooden_bookshelf_worn', 6.8, 15.7, 0, PI, { coll: 2 });
  P('fancy_picture_frame_01', .12, 14, 0, PI / 2, { y: 1.5, coll: 0 });
  lamp(7.2, 9, 0, 'wall');
  // atrio
  const con = P('ClassicConsole_01', 8.35, 7.6, 0, PI / 2);
  phone(8.4, 7.6 + .3, 0);
  OBJ.clock = P('vintage_grandfather_clock_01', 8.3, 10, 0, PI / 2, { coll: 2 });
  P('hanging_picture_frame_02', 8.12, 5.6, 0, PI / 2, { y: 1.6, coll: 0 });
  lamp(11, 4, 0); lamp(11, 12.5, 0);
  // salotto
  P('Sofa_01', 18.5, 11.2, 0, 0); P('WoodenTable_01', 18.5, 12.9, 0, 0, { coll: 3, s: .8 }); P('Television_01', 18.5, 15.65, 0, PI);
  P('ArmChair_01', 21.6, 13, 0, -PI / 2); P('Rockingchair_01', 23.1, 9.1, 0, -PI * .75);
  const db = P('vintage_day_bed', 16.3, 8.55, 0, 0, { coll: 3 }); db && addHide('letto', db, 0, 16.3, 8.55, PI, 'divanetto');
  P('wooden_bookshelf_worn', 23.65, 14.6, 0, -PI / 2, { coll: 2 });
  lamp(19, 12, 0);
  // bagno
  bathroom(0); lamp(16.5, 4, 0, 'ceil');
  // ripostiglio / caldaia
  OBJ.cart = cart(20.1, 1.1, 0);
  OBJ.furnace = furnace(23.2, 1.0, 0);
  P('steel_frame_shelves_01', 19.4, 2.3, 0, PI / 2, { s: .1, coll: 2 });
  P('bleach_bottle', 19.4, 2.0, 0, 0, { y: .55, coll: 0 }); P('multi_cleaner_bottle', 19.4, 2.4, 0, 0, { y: 1.15, coll: 0 });
  P('plastic_crate_02', 20.0, 7.5, 0, .2); P('trashbag', 19.6, 6.9, 0, 1, { coll: 0 });
  const lk = P('painted_wooden_cabinet', 23.6, 6.6, 0, -PI / 2, { coll: 2 }); lk && addHide('armadio', lk, 0, 23.6, 6.6, -PI / 2 + PI, 'armadietto');
  lamp(21.5, 4, 0);

  // ---------- PRIMO PIANO ----------
  // corridoio
  P('ClassicNightstand_01', 8.32, 8, 1, PI / 2); P('vintage_oil_lamp', 8.32, 8, 1, 0, { y: .7, coll: 0 });
  P('hanging_picture_frame_02', 8.12, 14, 1, PI / 2, { y: 1.5, coll: 0 }); P('wall_clock', 13.88, 15, 1, -PI / 2, { y: 1.9, coll: 0 });
  lamp(11, 6, 1); lamp(11, 13, 1);
  // camera 1
  const b1 = P('GothicBed_01', 3, 1.15, 1, 0, { coll: 3 }); b1 && addHide('letto', b1, 1, 3, 1.15, -PI / 2, 'letto');
  P('ClassicNightstand_01', 4.3, .3, 1, 0); P('vintage_suitcase', 5.2, 2.3, 1, .4, { coll: 0 });
  const c1 = P('GothicCabinet_01', 7.45, 6.6, 1, -PI / 2, { coll: 2 }); c1 && addHide('armadio', c1, 1, 7.45, 6.6, -PI / 2 + PI, 'armadio');
  OBJ.drawers.cam1 = P('GothicCommode_01', .45, 6.8, 1, PI / 2);
  lamp(4, 4, 1);
  // camera 2
  const b2 = P('GothicBed_01', 2.2, 14.85, 1, PI, { coll: 3 }); b2 && addHide('letto', b2, 1, 2.2, 14.85, -PI / 2, 'letto');
  const c2 = P('GothicCabinet_01', 7.45, 9.6, 1, -PI / 2, { coll: 2 }); c2 && addHide('armadio', c2, 1, 7.45, 9.6, -PI / 2 + PI, 'armadio');
  P('vintage_wooden_drawer_01', .5, 10, 1, PI / 2); P('ClassicNightstand_01', 3.5, 15.7, 1, PI);
  lamp(4, 12, 1);
  // bagno di sopra
  bathroom(1); lamp(16.5, 4, 1);
  // camera 3
  const b3 = P('GothicBed_01', 22.6, 1.15, 1, 0, { coll: 3 }); b3 && addHide('letto', b3, 1, 22.6, 1.15, PI / 2, 'letto');
  const c3 = P('painted_wooden_cabinet', 23.6, 5.8, 1, -PI / 2, { coll: 2 }); c3 && addHide('armadio', c3, 1, 23.6, 5.8, -PI / 2 + PI, 'armadio');
  P('standing_picture_frame_01', 21, .3, 1, 0, { y: .7, coll: 0 });
  lamp(21.5, 4, 1);
  // camera della Signora
  const b4 = P('GothicBed_01', 21, 14.85, 1, PI, { coll: 3 }); b4 && addHide('letto', b4, 1, 21, 14.85, -PI / 2, 'letto');
  P('Rockingchair_01', 16, 9.2, 1, PI * .8);
  for (let i = 0; i < 2; i++) P('vintage_suitcase', 14.6 + (i % 2) * .5, 15.4 - Math.floor(i / 2) * .05, 1, i * .7, { y: Math.floor(i / 2) * .32, coll: i ? 0 : 3 });
  P('GothicCommode_01', 18, 15.55, 1, PI); P('vintage_oil_lamp', 18, 15.55, 1, 0, { y: 1.34, coll: 0 });
  lamp(19, 12, 1);
}

// ---------- oggetti procedurali ----------
function phone(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv] + .95, z);
  const blk = lam(0x141414), cre = lam(0x2a2420);
  box(.22, .09, .18, blk, 0, .045, 0, g); box(.24, .05, .06, cre, 0, .12, 0, g);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .01, 14), lam(0xc8b890)); dial.position.set(0, .095, .03); g.add(dial);
  H.group.add(g); OBJ.phone = { g, x, z, lv };
}
function cart(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const yel = lam(0xd8b020), gr = lam(0x303030), blue = lam(0x2050a0);
  box(.9, .05, .55, yel, 0, .35, 0, g); box(.9, .05, .55, yel, 0, .85, 0, g);
  for (const [a, b] of [[-.42, -.25], [.42, -.25], [-.42, .25], [.42, .25]]) { box(.04, .85, .04, gr, a, .42, b, g); const w = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .04, 10), gr); w.rotation.z = PI / 2; w.position.set(a, .06, b); g.add(w); }
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.18, .15, .3, 14), blue); bucket.position.set(-.2, .53, 0); g.add(bucket);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.16, 14), lam(0x6a3428)); water.rotation.x = -PI / 2; water.position.set(-.2, .64, 0); g.add(water);
  // mocio
  const mop = new THREE.Group(); mop.position.set(-.2, .55, 0); mop.rotation.z = .25;
  box(.03, 1.3, .03, lam(0x9a8a70), 0, .65, 0, mop); const head = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .14, 10), lam(0xd8d0c0)); mop.add(head);
  g.add(mop);
  // sacchi neri arrotolati
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .3, 10), lam(0x111111)); r.rotation.z = PI / 2; r.position.set(.2, .93 + i * .1, -.05); g.add(r); }
  H.group.add(g); coll(lv, x - .5, z - .32, x + .5, z + .32);
  it(g, { kind: 'cart' }); g.userData.mop = mop;
  return g;
}
function furnace(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const iron = lam(0x2a2826), rust = lam(0x4a2a1a), glowM = new THREE.MeshBasicMaterial({ color: 0x220800 });
  box(1.3, 1.5, 1.1, iron, 0, .75, 0, g);
  box(1.36, .1, 1.16, rust, 0, 1.5, 0, g); box(1.36, .1, 1.16, rust, 0, .05, 0, g);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 1.6, 10), iron); pipe.position.set(.3, 2.3, .2); g.add(pipe);
  // portello
  const hatch = new THREE.Group(); hatch.position.set(-.35, .8, .56); g.add(hatch);
  const door = box(.7, .55, .05, rust, .35, 0, 0, hatch);
  const glow = box(.6, .45, .02, glowM, 0, .8, .545, g);
  for (let i = 0; i < 4; i++) box(.06, .3, .02, lam(0x111111), -.2 + i * .13, .8, .575, g);
  H.group.add(g); coll(lv, x - .7, z - .6, x + .7, z + .6);
  it(g, { kind: 'furnace' }); g.userData = { ...g.userData, hatch, glow, glowM, door };
  const fl = new THREE.PointLight(0xff6a20, 0, 5, 2); fl.position.set(0, .9, 1); g.add(fl); g.userData.fl = fl;
  return g;
}
function bathroom(lv) {
  const y = LV_Y[lv], white = lam(0xd8d4c8), steel = lam(0x8a8a88);
  // vasca lungo il muro sud
  const t = new THREE.Group(); t.position.set(16.6, y, 7.45);
  box(2.6, .55, .08, white, 0, .275, -.38, t); box(2.6, .55, .08, white, 0, .275, .38, t); box(.08, .55, .84, white, -1.26, .275, 0, t); box(.08, .55, .84, white, 1.26, .275, 0, t); box(2.5, .06, .7, white, 0, .1, 0, t);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2.45, .68), new THREE.MeshLambertMaterial({ color: lv ? 0x4a0806 : 0x6a7a78, transparent: true, opacity: .85 })); water.rotation.x = -PI / 2; water.position.y = .42; t.add(water);
  H.group.add(t); coll(lv, 15.3, 7.0, 17.9, 7.9);
  const tc = { x: 16.6, z: 7.45 }; OBJ['tub' + lv] = tc;
  // lavandino + specchio
  box(.6, .15, .45, white, 15.2, y + .85, .35); box(.12, .8, .12, white, 15.2, y + .4, .3);
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(.55, .7), new THREE.MeshLambertMaterial({ color: 0x5a6468, emissive: 0x0a0c0e })); mir.position.set(15.2, y + 1.55, .11); H.group.add(mir);
  coll(lv, 14.85, .1, 15.55, .6);
  // wc
  box(.4, .4, .55, white, 17.2, y + .2, .4); box(.42, .5, .18, white, 17.2, y + .65, .15); coll(lv, 16.95, .1, 17.45, .7);
  // rubinetto che gocciola
  OBJ['drip' + lv] = { x: 15.2, y: y + .9, z: .35, lv };
  if (!lv) place('rubber_duck_toy', 16.2, 7.45, lv, .6, { y: .43, coll: 0 });
}

// ---------- SANGUE ----------
const BT = [];
function bloodTex(seed, kind) {
  let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const c = document.createElement('canvas'), N = 256; c.width = c.height = N; const x = c.getContext('2d');
  const col = (a) => `rgba(${70 + rnd() * 40 | 0},${rnd() * 6 | 0},${rnd() * 6 | 0},${a})`;
  x.globalCompositeOperation = 'source-over';
  if (kind === 'pool') {
    for (let i = 0; i < 26; i++) { const a = rnd() * PI * 2, r = rnd() * 60; x.fillStyle = col(.9); x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 25 + rnd() * 40, 0, PI * 2); x.fill(); }
    x.fillStyle = 'rgba(30,0,0,.45)'; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(128 + (rnd() - .5) * 80, 128 + (rnd() - .5) * 80, 10 + rnd() * 20, 0, PI * 2); x.fill(); }
  } else if (kind === 'smear') {
    x.lineCap = 'round';
    for (let i = 0; i < 7; i++) { x.strokeStyle = col(.55 + rnd() * .3); x.lineWidth = 12 + rnd() * 26; x.beginPath(); x.moveTo(30 + rnd() * 30, 60 + rnd() * 140); x.bezierCurveTo(100, 40 + rnd() * 170, 160, 40 + rnd() * 170, 230 - rnd() * 20, 70 + rnd() * 120); x.stroke(); }
  } else { // schizzi
    x.fillStyle = col(.95); x.beginPath(); x.arc(128, 128, 30 + rnd() * 20, 0, PI * 2); x.fill();
    for (let i = 0; i < 70; i++) { const a = rnd() * PI * 2, r = 30 + rnd() * 95, rr = 1 + rnd() * 7 * (1 - r / 130); x.fillStyle = col(.9); x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rr, 0, PI * 2); x.fill(); }
    for (let i = 0; i < 9; i++) { const a = rnd() * PI * 2; x.strokeStyle = col(.8); x.lineWidth = 3 + rnd() * 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * (60 + rnd() * 60), 128 + Math.sin(a) * (60 + rnd() * 60)); x.stroke(); }
  }
  // lucidità: bordo più scuro
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bloodMat(kind, i) {
  const k = kind + (i % 3); if (!BT[k]) BT[k] = bloodTex(i * 17 + kind.length, kind);
  return new THREE.MeshLambertMaterial({ map: BT[k], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
export function decal(x, z, lv, size, kind = 'splat', i = 0, wall = null) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), bloodMat(kind, i));
  if (wall) { m.position.set(x, LV_Y[lv] + wall.y, z); m.rotation.y = wall.yaw; }
  else { m.rotation.x = -PI / 2; m.rotation.z = Math.random() * PI * 2; m.position.set(x, LV_Y[lv] + .012 + Math.random() * .004, z); }
  m.renderOrder = 2; H.group.add(m); return m;
}

// ---------- CORPI (squartati) ----------
const flesh = new THREE.MeshLambertMaterial({ color: 0x7a1010, emissive: 0x1a0000 });
const boneM = new THREE.MeshLambertMaterial({ color: 0xd8ccb0 });
function chunk(r) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .7 + Math.random() * .5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .6, p.getZ(i) * k); }
  g.computeVertexNormals(); return new THREE.Mesh(g, flesh);
}
export async function spawnBody(v, x, z, lv, yaw) {
  const ch = await makeChar({ ...v, cloth: 0xb08080, skin: 0xd0b0a8 });
  ch.pose('Death01', 2.3);
  // arti strappati: ossa a scala zero + moncherini
  const miss = v.body === 'F' ? ['lowerarm_r', 'calf_l'] : ['lowerarm_l', 'calf_r'];
  for (const b of miss) {
    const bone = ch.bones[b]; if (!bone) continue;
    bone.scale.setScalar(.001);
    const st = chunk(.07); bone.parent.add(st); st.position.copy(bone.position).multiplyScalar(1); st.scale.setScalar(1 / Math.max(.001, bone.parent.getWorldScale(new THREE.Vector3()).x));
  }
  ch.mixer.update(0);
  ch.grp.position.set(x, LV_Y[lv] + .02, z); ch.grp.rotation.y = yaw;
  H.group.add(ch.grp);
  // pozza e pezzi
  const pool = decal(x, z, lv, 2.4, 'pool', Math.floor(Math.random() * 3));
  const bits = new THREE.Group(); bits.position.set(x, LV_Y[lv], z);
  for (let i = 0; i < 7; i++) { const c = chunk(.05 + Math.random() * .06); c.position.set((Math.random() - .5) * 1.6, .03, (Math.random() - .5) * 1.6); c.rotation.y = Math.random() * 6; bits.add(c); }
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.015, .02, .3, 6), boneM); b.rotation.set(PI / 2, 0, Math.random() * 6); b.position.set((Math.random() - .5) * 1.2, .03, (Math.random() - .5) * 1.2); bits.add(b); }
  H.group.add(bits);
  const body = { ch, x, z, lv, pool, bits, done: false, v };
  bits.traverse(c => { if (c.isMesh) { c.userData.it = { kind: 'body', body }; H.its.push(c); } });
  // area cliccabile più grande (il corpo è basso)
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(x, LV_Y[lv] + .25, z); H.group.add(hit); hit.userData.it = { kind: 'body', body }; H.its.push(hit); body.hit = hit;
  OBJ.bodies.push(body);
  return body;
}
export function removeBody(b) {
  b.done = true; for (const o of [b.ch.grp, b.bits, b.hit]) { H.group.remove(o); }
  H.its = H.its.filter(m => !(m.userData.it && m.userData.it.body === b));
  b.pool.material.opacity = .35; // resta un alone: va pulito come macchia
}

// ---------- REGISTA DELLA NOTTE ----------
export async function setupNight(N, rnd = Math.random) {
  // pulizia precedente
  for (const s of OBJ.stains) H.group.remove(s.mesh);
  for (const b of OBJ.bodies) { if (!b.done) removeBody(b); H.group.remove(b.pool); }
  for (const d of OBJ.decor) H.group.remove(d);
  if (OBJ.key) H.group.remove(OBJ.key.mesh);
  H.its = H.its.filter(m => { const t = m.userData.it; return !(t && (t.kind === 'stain' || t.kind === 'body' || t.kind === 'key')); });
  OBJ.stains = []; OBJ.bodies = []; OBJ.decor = []; OBJ.key = null;
  // corpi
  for (const v of N.victims) {
    let p;
    if (v.room === 'bagno1' && OBJ.tub1) p = { x: OBJ.tub1.x - 1.5, z: OBJ.tub1.z - 1.2, lv: 1 };
    else p = randomPointIn(v.room, .9, 60, rnd);
    await spawnBody(v, p.x, p.z, p.lv, rnd() * PI * 2);
  }
  // macchie da pulire: nelle stanze del delitto e la scia
  const where = [...N.rooms, ...N.rooms, ...N.trail];
  for (let i = 0; i < N.stains; i++) {
    const room = where[i % where.length], p = randomPointIn(room, .35, 40, rnd);
    const kind = i % 3 === 0 ? 'smear' : 'splat';
    const mesh = decal(p.x, p.z, p.lv, kind === 'smear' ? 1.5 : 1.1, kind, i);
    const st = { mesh, x: p.x, z: p.z, lv: p.lv, amt: 1, room };
    mesh.userData.it = { kind: 'stain', stain: st }; H.its.push(mesh);
    OBJ.stains.push(st);
  }
  // decorazioni macabre (non obbligatorie): sangue secco nella tana, impronte sulle pareti
  for (let i = 0; i < 6; i++) { const p = randomPointIn('tana', .3, 30, rnd); OBJ.decor.push(decal(p.x, p.z, 1, .8 + rnd() * .8, 'splat', i + 5)); }
  OBJ.decor.push(decal(14.11, 12, 1, 1.2, 'smear', 2, { y: 1.1, yaw: -PI / 2 }));
  // chiave
  if (N.locked) {
    const d = H.doors[N.locked.door]; d.locked = true;
    const dr = OBJ.drawers[N.locked.key];
    let x, z, y, lv;
    if (dr) { const b = dr.userData.box; x = (b.min.x + b.max.x) / 2; z = (b.min.z + b.max.z) / 2; y = b.max.y + .02; lv = dr.userData.lv; }
    else { const p = randomPointIn(N.locked.key, .3); x = p.x; z = p.z; lv = p.lv; y = LV_Y[lv] + .02; }
    const g = new THREE.Group(); g.position.set(x, y, z);
    const gold = new THREE.MeshLambertMaterial({ color: 0xd0a040, emissive: 0x302008 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 6, 12), gold); ring.rotation.x = PI / 2; g.add(ring);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(.14, .012, .02), gold); shaft.position.x = .1; g.add(shaft);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(.06, .005, .09), new THREE.MeshLambertMaterial({ color: 0xd8c8a0 })); tag.position.set(-.07, 0, .03); g.add(tag);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffd080, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(.25); g.add(halo);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .4), new THREE.MeshBasicMaterial({ visible: false })); g.add(hb);
    H.group.add(g); OBJ.key = { mesh: g, door: d, name: N.locked.keyName };
    it(g, { kind: 'key', key: OBJ.key });
  }
}
