// CASA DI ZUCCHERO — arredi, dolci, oggetti, vie di fuga.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H, LV_Y, WALL_H, place, lamp, addHide, texMat, cullAdd, roomAt, collBox, HATCH } from './house.js';
import * as GORE from './gore.js';
const top = o => o ? o.userData.box.max.y - LV_Y[o.userData.lv] : .78;

const PI = Math.PI;
export const PROP_IDS = ['ArmChair_01', 'Chandelier_02', 'ClassicConsole_01', 'ClassicNightstand_01', 'GothicBed_01', 'GothicCabinet_01', 'GothicCommode_01', 'Rockingchair_01', 'Sofa_01',
  'WoodenTable_01', 'dining_chair_02', 'dining_table', 'painted_wooden_cabinet', 'vintage_day_bed', 'vintage_grandfather_clock_01', 'vintage_oil_lamp', 'vintage_wooden_drawer_01', 'wooden_bookshelf_worn',
  'wooden_bucket_01', 'steel_frame_shelves_01', 'wall_clock', 'vintage_suitcase',
  // modelli veri alleggeriti (tools/fetch_ph_lite.py)
  'treasure_chest', 'wicker_basket_01', 'wooden_crate_01', 'wine_barrel_01', 'barrel_03', 'street_rat', 'wooden_lantern_01', 'lantern_chandelier_01',
  'brass_candleholders', 'fish_knife', 'dead_tree_trunk', 'dead_tree_trunk_02', 'tree_stump_01', 'rock_moss_set_01', 'rock_moss_set_02',
  'painted_wooden_cabinet_02', 'painted_wooden_shelves', 'painted_wooden_chair_01', 'painted_wooden_stool', 'painted_wooden_bench', 'painted_wooden_sofa',
  'wooden_crate_02', 'drawer_cabinet', 'chinese_cabinet', 'chinese_screen_panels', 'wooden_display_shelves_01',
  'ornate_mirror_01', 'standing_picture_frame_01', 'antique_ceramic_vase_01', 'ceramic_vase_02', 'brass_pot_01', 'pot_enamel_01', 'wooden_bowl_02', 'jug_01',
  'wine_bottles_01', 'mantel_clock_01', 'wooden_broom', 'wooden_axe', 'mousetrap', 'cardboard_box_01', 'marble_bust_01', 'rubber_duck_toy', 'spinning_wheel_01', 'side_table_01',
  'book_encyclopedia_set_01', 'tea_set_01', 'Ottoman_01', 'worn_metal_rack', 'Barrel_01', 'wooden_bucket_02'];

export const OBJ = { spots: [], items: [], boxes: [], safe: null, code: '0000', oven: null, cage: null, tub: null, win: null, locks: [], crunch: [], clock: null, drip: null, corpses: [], ceilDrips: [] };
const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const C = h => new THREE.Color(h);
function it(obj, data) { obj.traverse(c => { if (c.isMesh) { c.userData.it = data; H.its.push(c); } }); }
function coll(lv, x0, z0, x1, z1) { H.boxes[lv].push([x0, z0, x1, z1]); }

// ---------- DOLCI PROCEDURALI (colori per vertice, una sola mesh per piano) ----------
const CANDY = [[], []];
function paint(g, f) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), out = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, out, i); c[i * 3] = out.r; c[i * 3 + 1] = out.g; c[i * 3 + 2] = out.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g;
}
function addCandy(lv, g, x, y, z, ry = 0, s = 1) { g.scale(s, s, s); g.rotateY(ry); g.translate(x, y, z); CANDY[lv].push(g); }
function lollipop(lv, x, z, h = 1.4, r = .35, col = 0xe03050, ry = 0) {
  const y = LV_Y[lv];
  addCandy(lv, paint(new THREE.CylinderGeometry(.03, .03, h, 6), (v, o) => o.set(0xf4eee4)), x, y + h / 2, z);
  const disc = new THREE.CylinderGeometry(r, r, .1, 28, 1); disc.rotateX(PI / 2);
  const a = C(col), b = C(0xfff4ec);
  addCandy(lv, paint(disc, (v, o) => { const ang = Math.atan2(v.y, v.x), rr = Math.hypot(v.x, v.y) / r; o.copy(Math.sin(ang + rr * 14) > 0 ? a : b); }), x, y + h + r * .8, z, ry);
}
function cane(lv, x, z, h = 2.2, ry = 0) {
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h * .75, 0), new THREE.Vector3(0, h * .95, 0), new THREE.Vector3(.2, h * 1.02, 0), new THREE.Vector3(.38, h * .92, 0), new THREE.Vector3(.4, h * .8, 0)];
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .07, 8).toNonIndexed(); const uu = g.attributes.uv;
  const red = C(0xd02030), wh = C(0xf8f2ea);
  paint(g, (v, o, i) => o.copy(Math.floor(uu.getX(i) * 30 + uu.getY(i)) % 2 ? red : wh));
  addCandy(lv, g, x, LV_Y[lv], z, ry);
}
function gumdrop(lv, x, z, s = .3, col = 0x40c070) {
  const g = new THREE.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI / 2); g.scale(1, 1.1, 1);
  const c = C(col); addCandy(lv, paint(g, (v, o) => o.copy(c).multiplyScalar(.8 + v.y * .3)), x, LV_Y[lv], z, 0, s);
}
function cupcake(lv, x, y, z, s = 1) {
  const base = new THREE.CylinderGeometry(.12, .09, .14, 14); base.translate(0, .07, 0);
  const top = new THREE.SphereGeometry(.14, 14, 8); top.scale(1, .8, 1); top.translate(0, .18, 0);
  const cher = new THREE.SphereGeometry(.035, 8, 6); cher.translate(0, .3, 0);
  const g = mergeGeometries([paint(base, (v, o) => o.set(Math.sin(Math.atan2(v.x, v.z) * 12) > 0 ? 0xc89060 : 0xa87040)), paint(top, (v, o) => o.set(0xf2b8c8)), paint(cher, (v, o) => o.set(0xb01020))]);
  addCandy(lv, g, x, LV_Y[lv] + y, z, 0, s);
}
function donut(lv, x, y, z, s = 1, ry = 0) {
  const g = new THREE.TorusGeometry(.16, .07, 10, 20); g.rotateX(PI / 2);
  addCandy(lv, paint(g, (v, o) => o.set(v.y > .01 ? ((Math.floor(v.x * 60) + Math.floor(v.z * 60)) % 7 === 0 ? 0xffffff : 0xe880a8) : 0xc89050)), x, LV_Y[lv] + y + .07 * s, z, ry, s);
}
function cookieWall(lv, ax, c, p, y, ns, r = .5) {
  const g = new THREE.CylinderGeometry(r, r, .06, 24); g.rotateX(PI / 2);
  const chips = []; for (let i = 0; i < 9; i++) chips.push([(Math.random() - .5) * r * 1.4, (Math.random() - .5) * r * 1.4]);
  const pg = paint(g, (v, o) => { const ch = chips.some(([a, b]) => (v.x - a) ** 2 + (v.y - b) ** 2 < (r * .09) ** 2); o.set(ch ? 0x3a2010 : (Math.hypot(v.x, v.y) > r * .92 ? 0xa86a30 : 0xd09050)); });
  if (ax === 'x') { pg.rotateY(PI / 2); pg.translate(c + ns * .14, LV_Y[lv] + y, p); } else pg.translate(p, LV_Y[lv] + y, c + ns * .14);
  CANDY[lv].push(pg);
}
function jar(lv, x, y, z) {
  const g = new THREE.CylinderGeometry(.09, .09, .22, 12); g.translate(0, .11, 0);
  const cols = [0xe03050, 0x40b0e0, 0xf0d040, 0x60d060];
  addCandy(lv, paint(g, (v, o) => o.set(cols[(Math.floor(v.y * 40) + Math.floor(Math.atan2(v.x, v.z) * 3) + 8) & 3]).multiplyScalar(.85)), x, LV_Y[lv] + y, z);
}
function crunch(lv, x, z) { // caramelle croccanti per terra: fanno rumore se non vai piano
  const gs = [];
  for (let i = 0; i < 16; i++) { const g = new THREE.OctahedronGeometry(.04, 0); g.translate((Math.random() - .5) * 1.0, .025, (Math.random() - .5) * 1.0); gs.push(paint(g, (v, o) => o.set([0xff6080, 0xfff070, 0x80e0ff, 0xffffff][i & 3]))); }
  const g = mergeGeometries(gs); g.translate(x, LV_Y[lv], z); CANDY[lv].push(g); OBJ.crunch.push({ x, z, lv, t: 0 });
}
function flushCandy() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (let lv = 0; lv < 2; lv++) if (CANDY[lv].length) {
    const m = new THREE.Mesh(mergeGeometries(CANDY[lv].map(g => { g.computeVertexNormals(); return g; })), mat);
    m.matrixAutoUpdate = false; H.group.add(m); H.lvMeshes[lv].push(m);
  }
}

// ---------- ARREDO ----------
function spotOn(obj, name = '') { if (!obj) return; const b = obj.userData.box; OBJ.spots.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, y: b.max.y, lv: obj.userData.lv, name, top: true }); }
const spotFloor = (x, z, lv, name = '') => OBJ.spots.push({ x, z, y: LV_Y[lv], lv, name, floor: true });

// ---------- MOBILI DA FRUGARE ----------
// i mobili nascondono gli oggetti: si fruga tenendo premuto (fa rumore)
export function addBox(obj, name, lv, o = {}) {
  if (!obj) return null;
  const b = obj.userData.box || new THREE.Box3().setFromObject(obj);
  const c = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, y: b.max.y, lv, name, item: null, searched: false, obj, kind: o.kind || 'box', t: o.t || 1.3, room: null };
  c.room = (roomAt(c.x, c.z, lv) || {}).id;
  obj.traverse(m => { if (m.isMesh) { m.userData.it = { kind: 'box', box: c }; H.its.push(m); } });
  OBJ.boxes.push(c); return c;
}
const ginger = () => texMat('candy_ginger', 1, 0xc89068), wafer = () => texMat('candy_wafer', 1, 0xffffff);
// mobile vero da frugare (modello Poly Haven); se il modello manca, baule fatto a mano
function propBox(id, x, z, lv, ry, name, fit, o = {}) {
  const m = place(id, x, z, lv, ry, { fit, coll: 3, ...o });
  return m ? addBox(m, name, lv, o) : chest(x, z, lv, ry, name, fit / .9);
}
function deco(id, x, z, lv, ry, fit, y = 0) { return place(id, x, z, lv, ry, { fit, y, coll: 0 }); }
function chest(x, z, lv, ry, name, s = 1) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z); g.rotation.y = ry; g.scale.setScalar(s);
  // baule vecchio: legno scuro consumato, fasce di ferro arrugginito, borchie, lucchetto d'ottone, coperchio bombato
  const wood = texMat('candy_darkwood', 1, 0x8a6048), iron = lam(0x2e2a28), brass = lam(0x9a7a3a, 0x1a1006);
  const W = .86, D = .5, Hh = .44;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, D), wood); body.position.y = Hh / 2 + .02; g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, W, 14, 1, false, 0, PI), wood); lid.rotation.z = PI / 2; lid.rotation.x = PI / 2; lid.scale.set(1, 1, .55); lid.position.y = Hh + .02; g.add(lid);
  for (const xx of [-W / 2 + .1, W / 2 - .1]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(.05, Hh + .01, D + .02), iron); band.position.set(xx, Hh / 2 + .02, 0); g.add(band);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(D / 2 + .005, .012, 4, 12, PI), iron); arc.rotation.y = PI / 2; arc.scale.set(1, .55, 1); arc.position.set(xx, Hh + .02, 0); g.add(arc);
    for (const yy of [.08, .3]) { const r = new THREE.Mesh(new THREE.SphereGeometry(.013, 5, 4), brass); r.position.set(xx, yy, D / 2 + .012); g.add(r); }
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(W + .02, .04, D + .02), iron); rim.position.y = Hh; g.add(rim);
  const feet = new THREE.Mesh(new THREE.BoxGeometry(W + .02, .04, D + .02), iron); feet.position.y = .02; g.add(feet);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.1, .12, .015), brass); plate.position.set(0, Hh - .04, D / 2 + .01); g.add(plate);
  const lock = new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 4, 8), brass); lock.position.set(0, Hh - .12, D / 2 + .02); g.add(lock);
  H.group.add(g); g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g); g.userData.box = bb; g.userData.lv = lv;
  coll(lv, bb.min.x, bb.min.z, bb.max.x, bb.max.z); cullAdd(g, lv, x, z, .6);
  return addBox(g, name, lv);
}
function safeBox(x, z, lv, ry) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z); g.rotation.y = ry;
  const steel = lam(0x3a3c40), dark = lam(0x141414), brass = lam(0xb08a3a, 0x2a1e08);
  const body = new THREE.Mesh(new THREE.BoxGeometry(.7, .8, .6), steel); body.position.y = .4; g.add(body);
  const door = new THREE.Group(); door.position.set(-.33, .4, .305); g.add(door);
  const dm = new THREE.Mesh(new THREE.BoxGeometry(.62, .7, .04), lam(0x4a4c52)); dm.position.x = .31; door.add(dm);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(.2, .26, .02), dark); pad.position.set(.42, .05, .03); door.add(pad);
  for (let i = 0; i < 12; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(.045, .04, .015), brass); k.position.set(.36 + (i % 3) * .06, .14 - Math.floor(i / 3) * .055, .045); door.add(k); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 })); led.position.set(.42, .21, .045); door.add(led);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 6, 14), brass); wheel.position.set(.18, 0, .04); door.add(wheel);
  H.group.add(g); g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g); coll(lv, bb.min.x, bb.min.z, bb.max.x, bb.max.z); cullAdd(g, lv, x, z, .6);
  it(g, { kind: 'safe' });
  return { g, door, led, open: false, item: null, x, z, lv };
}

export function furnish() {
  const P = place;
  // --- cucina: il forno enorme sul muro ovest ---
  OBJ.oven = oven(.85, 3.5, 0);
  const kt = P('WoodenTable_01', 4.8, 3.2, 0, 0); spotOn(kt, 'tavolo della cucina'); OBJ.kt = kt;
  for (let i = 0; i < 2; i++) jar(0, 4.3 + i * .3, top(kt), 2.95);
  cookieJar(5.3, top(kt), 3.5, 0);
  const kc = P('painted_wooden_cabinet', 6.4, .4, 0, 0, { coll: 2 }); kc && addHide('armadio', kc, 0, 6.4, .4, PI, 'credenza');
  propBox('treasure_chest', 6.9, 5.9, 0, -PI / 2, 'cassapanca della cucina', .9);
  deco('fish_knife', 4.5, 3.0, 0, .7, .3, top(kt));
  lamp(4, 3.5, 0); crunch(0, 3.2, 5.6);
  // --- sala da pranzo ---
  const dt = P('dining_table', 3.6, 11.5, 0, PI / 2); OBJ.dt = dt;
  for (const [x, z, r] of [[2.7, 11.5, PI / 2], [4.5, 11.5, -PI / 2]]) P('dining_chair_02', x, z, 0, r, { coll: 0 });
  const dty = top(dt);
  for (let i = 0; i < 3; i++) { cupcake(0, 3.25 + (i % 2) * .7, dty, 10.5 + i * .25, .8); donut(0, 3.95 - (i % 2) * .7, dty, 12.4 + i * .2, .8, i); }
  OBJ.spots.push({ x: 3.6, z: 12.9, y: dty, lv: 0, name: 'tavola apparecchiata', top: true });
  P('Chandelier_02', 3.6, 11.5, 0, 0, { y: WALL_H[0] - .9, coll: 0 });
  deco('brass_candleholders', 3.6, 11.2, 0, 0, .45, dty);
  { const o = P('GothicCommode_01', .45, 8.6, 0, PI / 2); spotOn(o, 'cassettone'); addBox(o, 'cassettone', 0); }
  addBox(P('wooden_bookshelf_worn', 6.8, 15.7, 0, PI, { coll: 2 }), 'libreria', 0);
  cookieWall(0, 'x', 0, 13, 1.6, 1, .55); lollipop(0, .5, 15.4, 1.4, .35, 0x8040c0);
  lamp(7.2, 9, 0, 'wall');
  // --- ingresso ---
  { const o = P('ClassicConsole_01', 8.35, 7.6, 0, PI / 2); spotOn(o, 'consolle dell’ingresso'); addBox(o, 'cassetti della consolle', 0); }
  OBJ.clock = P('vintage_grandfather_clock_01', 8.3, 10, 0, PI / 2, { coll: 2 });
  cane(0, 9.6, 15.6, 2.2, 0); cane(0, 12.4, 15.6, 2.2, PI);
  gumdrop(0, 8.6, 14.8, .35, 0xe04040); gumdrop(0, 13.4, 14.8, .3, 0x40a0e0);
  lamp(11, 4, 0); lamp(11, 12.5, 0);
  deco('lantern_chandelier_01', 11, 8.2, 0, 0, .7, WALL_H[0] - 1.1);
  frontLocks();
  // --- salotto ---
  P('Sofa_01', 18.5, 11.2, 0, 0); P('ArmChair_01', 21.6, 13, 0, -PI / 2); P('Rockingchair_01', 23.1, 9.1, 0, -PI * .75);
  const db = P('vintage_day_bed', 16.3, 8.55, 0, 0, { coll: 3 }); db && addHide('letto', db, 0, 16.3, 8.55, PI, 'divanetto');
  addBox(P('wooden_bookshelf_worn', 23.65, 14.6, 0, -PI / 2, { coll: 2 }), 'libreria del salotto', 0);
  spotFloor(19, 14.5, 0, 'tappeto del salotto'); spotFloor(16.2, 14.2, 0, 'angolo del salotto');
  for (let i = 0; i < 3; i++) lollipop(0, 16.5 + i * .6, 15.6, 1.1 + i * .2, .25 + i * .05, [0xe03050, 0x30a0e0, 0xf0b020][i]);
  cookieWall(0, 'z', 16, 21.5, 1.7, -1, .5); crunch(0, 17, 13.6);
  lamp(19, 12, 0);
  // --- dispensa: la gabbia ---
  OBJ.cage = cage(16.6, 5.6, 0);
  addBox(P('steel_frame_shelves_01', 14.45, 4.6, 0, PI / 2, { s: .1, coll: 2 }), 'scaffale della dispensa', 0);
  for (let i = 0; i < 4; i++) jar(0, 14.45, .55 + Math.floor(i / 2) * .62, 4.1 + (i % 2) * .5);
  P('wooden_bucket_01', 17.5, 7.55, 0, 0, { coll: 3 });
  propBox('wine_barrel_01', 18.45, 7.45, 0, 0, 'botte', .7); propBox('barrel_03', 14.55, 7.45, 0, 0, 'barile', .6);
  cookieJar(14.45, 1.17, 4.4, 0);
  dispensaWindow();
  lamp(16.5, 3, 0);
  // --- laboratorio della strega ---
  const lt = P('WoodenTable_01', 21.5, 3.5, 0, PI / 2); spotOn(lt, 'tavolo delle pozioni'); OBJ.lt = lt;
  cauldron(22.9, 1.1, 0); OBJ.safe = safeBox(23.5, 4.1, 0, -PI / 2);
  const lk = P('painted_wooden_cabinet', 23.6, 6.6, 0, -PI / 2, { coll: 2 }); lk && addHide('armadio', lk, 0, 23.6, 6.6, PI / 2, 'armadietto');
  for (let i = 0; i < 2; i++) jar(0, 21.3, top(lt), 2.9 + i * .3);
  propBox('treasure_chest', 20.4, .4, 0, 0, 'baule del laboratorio', .85); crunch(0, 20.6, 5.4);
  lamp(21.5, 4, 0);

  // ---------- PRIMO PIANO ----------
  addBox(P('ClassicNightstand_01', 8.32, 8, 1, PI / 2), 'comodino del corridoio', 1); P('vintage_oil_lamp', 8.32, 7.8, 1, 0, { y: .7, coll: 0 });
  OBJ.spots.push({ x: 8.32, z: 8.3, y: LV_Y[1] + .7, lv: 1, name: 'comodino del corridoio', top: true });
  P('wall_clock', 13.88, 15, 1, -PI / 2, { y: 1.9, coll: 0 });
  lamp(11, 6, 1); lamp(11, 13, 1); crunch(1, 10, 11);
  // cameretta (si parte qui)
  const b1 = P('GothicBed_01', 3, 1.15, 1, 0, { coll: 3 }); b1 && addHide('letto', b1, 1, 3, 1.15, -PI / 2, 'letto');
  { const o = P('ClassicNightstand_01', 4.3, .3, 1, 0); spotOn(o, 'comodino'); addBox(o, 'comodino', 1); }
  const c1 = P('GothicCabinet_01', 7.45, 6.6, 1, -PI / 2, { coll: 2 }); c1 && addHide('armadio', c1, 1, 7.45, 6.6, PI / 2, 'armadio');
  lollipop(1, .5, 7.4, 1.2, .3, 0x30b0a0); gumdrop(1, 1.2, 7.4, .25, 0xf08030);
  lamp(4, 4, 1);
  // cameretta: orsacchiotto da squarciare, scatola dei ricordi, grata d'aerazione (le vie per uscire cambiano ogni giorno)
  { const t = teddyMesh(); t.position.set(.42, LV_Y[1], 3.0); t.rotation.y = PI / 2; H.group.add(t); t.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(t); t.userData.box = bb; t.userData.lv = 1; cullAdd(t, 1, .4, 3, .4); OBJ.teddy = addBox(t, 'orsacchiotto (squarcialo)', 1, { t: 1.8 }); }
  chest(.42, 5.6, 1, PI / 2, 'scatola dei ricordi', .6);
  OBJ.vent = ventMesh(7.885, 1.7, 1);
  // stanza dei giocattoli
  const b2 = P('GothicBed_01', 2.2, 14.85, 1, PI, { coll: 3 }); b2 && addHide('letto', b2, 1, 2.2, 14.85, -PI / 2, 'letto');
  const c2 = P('GothicCabinet_01', 7.45, 9.6, 1, -PI / 2, { coll: 2 }); c2 && addHide('armadio', c2, 1, 7.45, 9.6, PI / 2, 'armadio');
  { const o = P('vintage_wooden_drawer_01', .5, 10, 1, PI / 2); spotOn(o, 'cassettiera dei giocattoli'); addBox(o, 'cassettiera dei giocattoli', 1); }
  propBox('treasure_chest', .5, 12.7, 1, PI / 2, 'baule dei giocattoli', .8);
  spotFloor(4.5, 12.5, 1, 'pavimento dei giocattoli');
  for (let i = 0; i < 4; i++) gumdrop(1, 3 + i * .5, 9.3, .15 + i * .03, [0xe04040, 0x40c040, 0x4060e0, 0xe0c040][i]);
  cane(1, .5, 15.5, 1.8, PI / 4);
  lamp(4, 12, 1);
  // bagno (acqua per il forno)
  OBJ.tub = tub(1); lamp(16.5, 4, 1); propBox('wicker_basket_01', 18.4, 3.5, 1, 0, 'cesta dei panni', .6); spotFloor(15.4, 3.5, 1, 'pavimento del bagno');
  // ripostiglio
  const b3 = P('GothicBed_01', 22.6, 1.15, 1, 0, { coll: 3 }); b3 && addHide('letto', b3, 1, 22.6, 1.15, PI / 2, 'brandina');
  addBox(P('vintage_suitcase', 20.1, 1.6, 1, .4), 'valigia', 1); propBox('wooden_crate_01', 23.3, 5.6, 1, .2, 'cassa del ripostiglio', .7); propBox('wooden_crate_01', 19.6, 7.3, 1, -.3, 'cassa di legno', .6);
  spotFloor(21.5, 5.5, 1, 'ripostiglio'); crunch(1, 21, 3.6);
  lamp(21.5, 4, 1);
  // camera della strega
  const b4 = P('GothicBed_01', 21, 14.85, 1, PI, { coll: 3 }); b4 && addHide('letto', b4, 1, 21, 14.85, -PI / 2, 'letto della strega');
  P('Rockingchair_01', 16, 9.2, 1, PI * .8);
  { const o = P('GothicCommode_01', 18, 15.55, 1, PI); spotOn(o, 'cassettone della strega'); OBJ.witchBox = addBox(o, 'cassettone della strega', 1); }
  propBox('treasure_chest', 23.2, 12.2, 1, -PI / 2, 'baule della strega', .95);
  spotFloor(21.5, 10.2, 1, 'camera della strega');
  lamp(19, 12, 1);
  // topi: scappano quando ti avvicini
  OBJ.rats = [];
  for (const [x, z, lv] of [[2.6, 5.8, 0], [15.4, 6.8, 0], [20.4, 1.0, 0], [12.5, 14.5, 1], [22.5, 9.5, 1]]) {
    const r = place('street_rat', x, z, lv, Math.random() * PI * 2, { fit: .28, coll: 0 }); if (!r) continue;
    r.matrixAutoUpdate = true; r.traverse(c => c.matrixAutoUpdate = true); OBJ.rats.push({ m: r, x, z, lv, y0: r.position.y, run: 0, vx: 0, vz: 0, t: Math.random() * 5 });
  }
  furnishMore();
  cellar();
  flushCandy();
}

// ---------- VIE DI FUGA ----------
function oven(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const brick = texMat('ph_old_stone_wall', 1, 0x9a8070), icing = lam(0xf4ece0), black = lam(0x140c0a);
  const fireM = new THREE.MeshBasicMaterial({ color: 0xff7020 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 2.6), brick); body.position.y = 1.3; g.add(body);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.0, 1.3), black); mouth.position.set(.76, .95, 0); g.add(mouth);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .75), fireM); fire.rotation.y = PI / 2; fire.position.set(.785, .8, 0); g.add(fire);
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .1 + Math.random() * .3, 3, 6), icing); d.position.set(.77, 1.45 - Math.random() * .1, -.6 + i * .15); g.add(d); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .12, 2.7), icing); top.position.y = 2.62; g.add(top);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(.8, WALL_H[lv] - 2.6, .8), brick); chim.position.set(-.3, 2.6 + (WALL_H[lv] - 2.6) / 2, 0); g.add(chim);
  const light = new THREE.PointLight(0xff6a20, 3, 6, 1.6); light.position.set(1.4, 1, 0); g.add(light);
  // grata di ferro col lucchetto davanti alla bocca del forno
  const grate = new THREE.Group(); grate.position.set(.8, .95, 0); g.add(grate);
  const iron = lam(0x2a2624);
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.0, .03), iron); b.position.z = -.56 + i * .16; grate.add(b); }
  for (const yy of [-.42, 0, .42]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, 1.24), iron); b.position.y = yy; grate.add(b); }
  const pl = new THREE.Group(); pl.position.set(.04, -.05, .05); grate.add(pl);
  pl.add(new THREE.Mesh(new THREE.BoxGeometry(.04, .13, .11), lam(0x8a6a20, 0x201000)));
  const shk = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 6, 10, PI), lam(0x9a9a9a)); shk.rotation.y = PI / 2; shk.position.y = .07; pl.add(shk);
  H.group.add(g); coll(lv, x - .75, z - 1.3, x + .75, z + 1.3);
  it(g, { kind: 'oven' }); cullAdd(g, lv, x, z, 1.5);
  const ropeM = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.6, 6), texMat('candy_licorice', 1, 0xffffff)); ropeM.position.set(.5, 1.6, .3); ropeM.visible = false; g.add(ropeM);
  return { g, fire, fireM, light, grate, lockM: pl, ropeM, on: true, grated: true, rope: false, x: x + 1.4, z, lv };
}
function cage(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const red = C(0xd02030), wh = C(0xf8f2ea), bars = [];
  const W = 1.8, D = 1.4, Hh = 1.7;
  const bar = (bx, bz) => { const b = new THREE.CylinderGeometry(.03, .03, Hh, 6); b.translate(bx, Hh / 2, bz); bars.push(paint(b, (v, o) => o.copy(Math.floor(v.y * 10) % 2 ? red : wh))); };
  for (let i = 0; i <= 8; i++) { bar(-W / 2 + i / 8 * W, D / 2); if (i < 1 || i > 6) bar(-W / 2 + i / 8 * W, -D / 2); }
  for (let i = 1; i < 6; i++) for (const side of [-1, 1]) bar(side * W / 2, -D / 2 + i / 6 * D);
  for (const yy of [0.02, Hh]) { const f = new THREE.BoxGeometry(W + .1, .06, D + .1); f.translate(0, yy, 0); bars.push(paint(f, (v, o) => o.set(0x5a3018))); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(mergeGeometries(bars), mat));
  // porta (lato -z) con lucchetto
  const doorG = new THREE.Group(); doorG.position.set(-W / 2 + 1 / 8 * W + .02, 0, -D / 2); g.add(doorG);
  const db = [];
  for (let i = 0; i < 6; i++) { const b = new THREE.CylinderGeometry(.032, .032, Hh - .1, 6); b.translate(i * W / 8 * .95, Hh / 2, 0); db.push(paint(b, (v, o) => o.copy(Math.floor(v.y * 10) % 2 ? red : wh))); }
  for (const yy of [.3, 1.4]) { const b = new THREE.BoxGeometry(W * 5 / 8, .04, .04); b.translate(W * 5 / 16 * .95, yy, 0); db.push(paint(b, (v, o) => o.set(0x5a3018))); }
  doorG.add(new THREE.Mesh(mergeGeometries(db), mat));
  const lock = new THREE.Group(); lock.position.set(W * 5 / 8 * .95, .9, -.06); doorG.add(lock);
  lock.add(new THREE.Mesh(new THREE.BoxGeometry(.16, .14, .06), lam(0x8a6a20, 0x201000)));
  const sh = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 6, 10, PI), lam(0x9a9a9a)); sh.position.y = .07; lock.add(sh);
  H.group.add(g); const box = [x - W / 2 - .06, z - D / 2 - .06, x + W / 2 + .06, z + D / 2 + .06]; coll(lv, ...box);
  it(g, { kind: 'cage' }); cullAdd(g, lv, x, z, 1.2);
  return { g, doorG, lock, open: false, x, z: z - D / 2 - .8, lv, cx: x, cz: z, box };
}
function dispensaWindow() {
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, .5), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(16.5, 1.55, .3); H.group.add(hit); hit.userData.it = { kind: 'window' }; H.its.push(hit);
  const ladder = new THREE.Group(); ladder.visible = false; ladder.position.set(16.5, 0, .55); ladder.rotation.x = .22;
  const wood = lam(0x9a7040);
  for (const sx of [-.25, .25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.1, .06), wood); r.position.set(sx, 1.05, 0); ladder.add(r); }
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .05), wood); r.position.set(0, .25 + i * .33, 0); ladder.add(r); }
  H.group.add(ladder);
  const boards = new THREE.Group(); boards.position.set(16.5, 1.55, .2); H.group.add(boards);
  const bw = texMat('candy_darkwood', 1, 0xb08060), nail = lam(0x666666), planks = [];
  for (let i = 0; i < 4; i++) {
    const pk = new THREE.Mesh(new THREE.BoxGeometry(1.55, .2, .05), bw); pk.position.y = -.55 + i * .37; pk.rotation.z = (i % 2 ? .12 : -.1);
    for (const sx of [-.68, .68]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .06, 5), nail); n.rotation.x = PI / 2; n.position.set(sx, 0, .03); pk.add(n); }
    boards.add(pk); planks.push(pk);
  }
  cullAdd(boards, 0, 16.5, .2, 1);
  OBJ.win = { hit, ladder, boards, planks, boarded: true, placed: false, x: 16.5, z: 1.2, lv: 0 };
}
function tub(lv) {
  const y = LV_Y[lv], white = lam(0xf4e8e8);
  const t = new THREE.Group(); t.position.set(16.6, y, 7.45);
  const box = (w, h, d, x, yy, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), white); b.position.set(x, yy, z); t.add(b); };
  box(2.6, .55, .08, 0, .275, -.38); box(2.6, .55, .08, 0, .275, .38); box(.08, .55, .84, -1.26, .275, 0); box(.08, .55, .84, 1.26, .275, 0); box(2.5, .06, .7, 0, .1, 0);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2.45, .68), new THREE.MeshLambertMaterial({ color: 0x5a0606, emissive: 0x1a0000 })); water.rotation.x = -PI / 2; water.position.y = .42; t.add(water);
  H.group.add(t); coll(lv, 15.3, 7.0, 17.9, 7.9); it(t, { kind: 'tub' }); cullAdd(t, lv, 16.6, 7.45, 1.4);
  const s = new THREE.Mesh(new THREE.BoxGeometry(.6, .15, .45), white); s.position.set(15.2, y + .85, .35); H.group.add(s); cullAdd(s, lv, 15.2, .35);
  coll(lv, 14.85, .1, 15.55, .6);
  OBJ.drip = { x: 15.2, y: y + .9, z: .35, lv };
  return { x: 16.6, z: 6.6, lv };
}
function cauldron(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 10, 0, PI * 2, PI * .3, PI * .7), lam(0x1a1a1a)); pot.position.y = .55; g.add(pot);
  const goo = new THREE.Mesh(new THREE.CircleGeometry(.45, 16), new THREE.MeshBasicMaterial({ color: 0x60e040 })); goo.rotation.x = -PI / 2; goo.position.y = .82; g.add(goo);
  H.group.add(g); coll(lv, x - .6, z - .6, x + .6, z + .6); cullAdd(g, lv, x, z, .6);
  g.updateMatrixWorld(true); g.userData.box = new THREE.Box3().setFromObject(g);
  OBJ.cauldron = { goo, x, z }; addBox(g, 'calderone (bollente…)', lv, { kind: 'cauldron', t: 2 });
}
const DOOR_HC = 2.15 / 2;
function frontLocks() {
  const d = H.doors.d_front, cols = [0xe02030, 0x30c040, 0x3050e0];
  OBJ.locks = cols.map((c, i) => {
    const l = new THREE.Group();
    l.add(new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .08), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .3 })));
    const sh = new THREE.Mesh(new THREE.TorusGeometry(.055, .014, 6, 10, PI), lam(0xdddddd)); sh.position.y = .08; l.add(sh);
    const l2 = l.clone();
    l.position.set(.3, .45 - i * .4, .07); l2.position.set(.3, .45 - i * .4, -.07);
    d.leaf.add(l); d.leaf.add(l2);
    return { mesh: l, mesh2: l2, color: ['rossa', 'verde', 'blu'][i], key: ['k_r', 'k_g', 'k_b'][i], done: false };
  });
}

// ---------- OGGETTI ----------
export const ITEM_DEF = {
  k_r: { name: 'chiave rossa', make: () => keyMesh(0xe02030) },
  k_g: { name: 'chiave verde', make: () => keyMesh(0x30c040) },
  k_b: { name: 'chiave blu', make: () => keyMesh(0x3050e0) },
  hammer: { name: 'martello', make: hammerMesh },
  bucket: { name: 'secchio', make: () => bucketMesh(false) },
  rope: { name: 'corda di liquirizia', make: ropeMesh },
  ladder: { name: 'scaletta', make: ladderMesh, floor: true },
  k_bone: { name: 'chiave d’osso', make: boneKeyMesh, notRoom: 'tana' },
  cookie: { name: 'biscotto', make: cookieMesh, extra: true },
  pliers: { name: 'tenaglie', make: pliersMesh },
  crowbar: { name: 'piede di porco', make: crowbarMesh },
  note: { name: 'biglietto insanguinato', make: noteMesh },
  k_room: { name: 'chiave della cameretta', make: () => keyMesh(0x9a7040), extra: true },
  pin: { name: 'forcina', make: pinMesh, extra: true },
  coin: { name: 'moneta', make: coinMesh, extra: true },
  carillon: { name: 'carillon', make: () => carillonMesh(), extra: true },
  pala: { name: 'pala', make: shovelMesh, floor: true },
};
function pinMesh() {
  const g = new THREE.Group(), m = lam(0x1a1a1e);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .1, 4), m); a.rotation.z = PI / 2; a.position.set(0, .006, s * .008); a.rotation.y = s * .08; g.add(a); }
  const b = new THREE.Mesh(new THREE.TorusGeometry(.008, .003, 4, 8, PI), m); b.position.x = -.05; b.rotation.set(PI / 2, 0, PI / 2); g.add(b);
  const k = new THREE.Group(); k.add(g); k.scale.setScalar(1.6); return k;
}
function coinMesh() {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .005, 16), lam(0xc8a040, 0x2a1e06)); g.position.y = .004;
  const k = new THREE.Group(); k.add(g); k.scale.setScalar(1.5); return k;
}
// orsacchiotto liso, un occhio a penzoloni, cuciture: dentro c'è imbottitura… e a volte altro
function teddyMesh() {
  const g = new THREE.Group(), fur = lam(0x6a4628), dark = lam(0x2a1a10), blk = lam(0x080808), red = lam(0x6a0a0a, 0x200000);
  const S = (r, x, y, z, m = fur, sy = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); o.position.set(x, y, z); o.scale.y = sy; g.add(o); return o; };
  S(.13, 0, .14, 0, fur, 1.1); S(.1, 0, .34, .01); S(.035, -.07, .42, 0); S(.035, .07, .42, 0);
  S(.045, 0, .32, .085, dark); S(.012, 0, .335, .125, blk);
  S(.014, -.035, .37, .085, blk); const e = S(.012, .04, .3, .1, blk); e.position.y = .28; // occhio staccato
  const th = new THREE.Mesh(new THREE.CylinderGeometry(.002, .002, .07, 3), dark); th.position.set(.04, .32, .095); g.add(th);
  for (const sx of [-1, 1]) { S(.05, sx * .13, .16, .04, fur, 1.4); S(.055, sx * .07, .03, .08, fur); }
  const cut = new THREE.Mesh(new THREE.BoxGeometry(.01, .12, .01), red); cut.position.set(0, .14, .14); g.add(cut);
  return g;
}
// grata d'aerazione bassa nel muro: quattro viti, dietro il condotto verso il corridoio
function ventMesh(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv] + .3, z); g.rotation.y = -PI / 2;
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(.62, .42), new THREE.MeshBasicMaterial({ color: 0x050403 })); hole.position.z = .004; g.add(hole);
  const grate = new THREE.Group(); grate.position.z = .02; g.add(grate);
  const m = lam(0x8a8478), rust = lam(0x5a3018);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(.66, .46, .015), m); grate.add(fr);
  for (let i = 0; i < 6; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(.56, .025, .03), rust); sl.position.set(0, -.16 + i * .064, .01); sl.rotation.x = .6; grate.add(sl); }
  const screws = [];
  for (const [sx, sy] of [[-.29, .19], [.29, .19], [-.29, -.19], [.29, -.19]]) { const sc = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .012, 6), lam(0xb0a890)); sc.rotation.x = PI / 2; sc.position.set(sx, sy, .012); grate.add(sc); screws.push(sc); }
  fr.material = m; fr.position.z = -.005;
  H.group.add(g); cullAdd(g, lv, x, z, .5); g.visible = false;
  it(g, { kind: 'vent' });
  return { g, grate, screws, x, z, lv, on: false, open: false, out: { x: 9.1, z: z } };
}
function pliersMesh() {
  const g = new THREE.Group(), m = lam(0x6a6e72), h = lam(0xb02020);
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.rotation.y = s * .18;
    const j = new THREE.Mesh(new THREE.BoxGeometry(.11, .018, .022), m); j.position.x = .06; a.add(j);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .16, 6), h); hd.rotation.z = PI / 2; hd.position.x = -.08; a.add(hd); g.add(a); }
  g.position.y = .02; const k = new THREE.Group(); k.add(g); return k;
}
function crowbarMesh() {
  const g = new THREE.Group(), m = lam(0x8a1a14);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .62, 6), m); sh.rotation.z = PI / 2; sh.position.y = .02; g.add(sh);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 5, 10, PI * 1.1), m); hk.position.set(.31, .02, 0); hk.rotation.x = PI / 2; g.add(hk);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(.06, .01, .03), lam(0x777777)); tip.position.set(-.33, .02, 0); g.add(tip);
  return g;
}
function noteMesh() {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.15, .2), new THREE.MeshLambertMaterial({ map: noteTex(), side: THREE.DoubleSide })); p.rotation.x = -PI / 2; p.position.y = .005; g.add(p);
  return g;
}
let _nt; export function noteTex(code = OBJ.code) {
  const c = _nt ? _nt.image : document.createElement('canvas'); c.width = 128; c.height = 170; const x = c.getContext('2d');
  x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, 128, 170); x.fillStyle = 'rgba(120,0,0,.8)';
  for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(20 + Math.random() * 90, 20 + Math.random() * 130, 3 + Math.random() * 12, 0, PI * 2); x.fill(); }
  x.fillStyle = '#2a1008'; x.font = 'bold 34px Georgia'; x.textAlign = 'center'; x.fillText(code.split('').join(' '), 64, 95);
  x.font = '13px Georgia'; x.fillText('non dimenticarlo', 64, 130);
  if (_nt) _nt.needsUpdate = true; else { _nt = new THREE.CanvasTexture(c); _nt.colorSpace = THREE.SRGBColorSpace; }
  return _nt;
}
function keyMesh(c) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .45 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .016, 6, 12), m); ring.position.x = -.08; g.add(ring);
  const sh = new THREE.Mesh(new THREE.BoxGeometry(.16, .025, .025), m); sh.position.x = .05; g.add(sh);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(.025, .05, .025), m); t1.position.set(.11, -.03, 0); g.add(t1);
  const k = new THREE.Group(); g.rotation.x = PI / 2; g.position.y = .02; k.add(g); return k;
}
function boneKeyMesh() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xe8dcc0, emissive: 0x302818 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.045, .015, 6, 12), m); ring.rotation.x = PI / 2; ring.position.set(-.08, .02, 0); g.add(ring);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .17, 6), m); sh.rotation.z = PI / 2; sh.position.set(.04, .02, 0); g.add(sh);
  for (const sx of [.09, .12]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.012, .012, .04), m); t.position.set(sx, .02, .02); g.add(t); }
  return g;
}
function cookieMesh() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .015, 14), new THREE.MeshLambertMaterial({ color: 0xc88a48 })); c.position.y = .01; g.add(c);
  for (let i = 0; i < 4; i++) { const ch = new THREE.Mesh(new THREE.SphereGeometry(.008, 5, 4), new THREE.MeshLambertMaterial({ color: 0x3a1a0a })); ch.position.set((Math.random() - .5) * .06, .018, (Math.random() - .5) * .06); g.add(ch); }
  return g;
}
export function cookieJar(x, y, z, lv) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .24, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0xc8d8e0, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = .12; g.add(glass);
  for (let i = 0; i < 6; i++) { const c = cookieMesh(); c.position.set((Math.random() - .5) * .1, .01 + i * .03, (Math.random() - .5) * .1); c.rotation.set(Math.random() * .5, Math.random() * 6, 0); g.add(c); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.125, .125, .03, 14), new THREE.MeshLambertMaterial({ color: 0xd04060 })); lid.position.y = .25; g.add(lid);
  g.position.set(x, LV_Y[lv] + y, z); H.group.add(g); cullAdd(g, lv, x, z, .3);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = .15; g.add(hb);
  it(g, { kind: 'cookiejar' });
}
function hammerMesh() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .38, 6), lam(0x8a5a30)); h.rotation.z = PI / 2; h.position.y = .03; g.add(h);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .14), lam(0x707478)); hd.position.set(.19, .03, 0); g.add(hd);
  return g;
}
function bucketMesh(full) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .22, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x4080c0, side: THREE.DoubleSide })); b.position.y = .11; g.add(b);
  const bt = new THREE.Mesh(new THREE.CircleGeometry(.1, 12), lam(0x305f90)); bt.rotation.x = -PI / 2; bt.position.y = .005; g.add(bt);
  const w = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshLambertMaterial({ color: 0xd080a0 })); w.rotation.x = -PI / 2; w.position.y = .17; w.visible = !!full; g.add(w); g.userData.water = w;
  const hd = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 4, 12, PI), lam(0x888888)); hd.position.y = .22; g.add(hd);
  return g;
}
function ropeMesh() {
  const g = new THREE.Group(), m = texMat('candy_licorice', 1, 0xffffff);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.11 - i * .005, .018, 6, 16), m); t.rotation.x = PI / 2; t.position.y = .02 + i * .03; g.add(t); }
  return g;
}
function ladderMesh() {
  const g = new THREE.Group(), wood = lam(0x9a7040);
  for (const sx of [-.2, .2]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 1.8), wood); r.position.set(sx, .03, 0); g.add(r); }
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.4, .04, .04), wood); r.position.set(0, .03, -.75 + i * .3); g.add(r); }
  return g;
}
let _gt;
function glowTex() {
  if (_gt) return _gt; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,.9)'); g.addColorStop(.35, 'rgba(255,220,150,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return _gt = new THREE.CanvasTexture(c);
}
export function spawnItem(id, x, y, z, lv, rot = Math.random() * PI, full = false) {
  const m = id === 'bucket' ? bucketMesh(full) : ITEM_DEF[id].make(); m.position.set(x, y + .01, z); m.rotation.y += rot;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0b0, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(id === 'ladder' ? .9 : .32); glow.position.y = .08; m.add(glow); m.userData.glow = glow;
  const hb = new THREE.Mesh(new THREE.BoxGeometry(id === 'ladder' ? 1 : .5, .4, id === 'ladder' ? 1.9 : .5), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = .12; m.add(hb);
  H.group.add(m);
  const item = { id, mesh: m, x, z, lv, full };
  it(m, { kind: 'item', item }); OBJ.items.push(item);
  return item;
}
export function removeItem(item) {
  H.group.remove(item.mesh); H.its = H.its.filter(mm => mm.userData.it?.item !== item); OBJ.items = OBJ.items.filter(i => i !== item);
}
export function viewMesh(id, full) { return id === 'bucket' ? bucketMesh(full) : ITEM_DEF[id].make(); }

export function scatterItems(rnd = Math.random) {
  for (const i of [...OBJ.items]) removeItem(i);
  for (const b of OBJ.boxes) { b.item = null; b.searched = false; }
  OBJ.code = String(1000 + Math.floor(rnd() * 9000)); noteTex(OBJ.code);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const spots = shuffle(OBJ.spots.slice()), usedS = new Set();
  const free = b => !b.item && b !== OBJ.witchBox && b.room !== 'cameretta'; // la cameretta ha il suo enigma ogni giorno
  const takeBox = (notTana = true, notCellar = false) => shuffle(OBJ.boxes.filter(b => free(b) && (!notTana || b.room !== 'tana') && (!notCellar || b.lv !== 2)))[0];
  const takeSpot = (floorOnly, notTana = true) => { const s = spots.find(s => !usedS.has(s) && (!floorOnly || s.floor) && (!notTana || (roomAt(s.x, s.z, s.lv) || {}).id !== 'tana')); if (s) usedS.add(s); return s; };
  const put = (id, s) => spawnItem(id, s.x + (rnd() - .5) * (s.floor ? .4 : .15), s.y, s.z + (rnd() - .5) * (s.floor ? .4 : .15), s.lv);
  // le tre chiavi: una nella cassaforte (codice sul biglietto), una nella camera chiusa della strega, una nascosta in un mobile
  const keys = shuffle(['k_r', 'k_g', 'k_b']);
  OBJ.safe.item = keys[0]; OBJ.witchBox.item = keys[1]; takeBox().item = keys[2];
  // il resto: un po' a vista, quasi tutto dentro i mobili
  for (const id of ['note', 'k_bone', 'hammer', 'bucket', 'rope', 'pliers', 'crowbar']) {
    const vis = rnd() < (id === 'k_bone' ? .25 : .3), s = vis && takeSpot(false);
    if (s) put(id, s); else { const b = takeBox(true, id === 'crowbar'); if (b) b.item = id; else put(id, takeSpot(false)); }
  }
  put('ladder', takeSpot(true)); put('pala', takeSpot(true));
  // due carillon: esca che si ricarica (finché lei non lo spacca)
  for (let i = 0; i < 2; i++) { const s = rnd() < .5 && takeSpot(false); if (s) put('carillon', s); else { const b = takeBox(); if (b) b.item = 'carillon'; } }
  for (const t of OBJ.traps || []) armTrap(t, true);
}
export function armTrap(t, on) { t.armed = on; t.m.rotation.z = on ? 0 : .5; t.m.updateMatrix(); t.m.updateMatrixWorld(true); }
export function resetEscapes() {
  const C = OBJ.cellar; if (C) { HATCH.locked = true; HATCH.open = 0; C.lid.rotation.x = 0; C.boards.forEach(b => { b.visible = true; b.userData.v = null; b.position.copy(b.userData.p0); b.rotation.copy(b.userData.r0); }); C.hole.visible = false; C.shaft.visible = false;
    C.dug = false; C.rubble.visible = true; C.rubble.position.y = LV_Y[2]; C.gateOpen = false; C.gate.rotation.y = 0; C.lock.visible = true; }
  for (const l of OBJ.locks) { l.done = false; l.mesh.visible = l.mesh2.visible = true; }
  const o = OBJ.oven; o.on = true; o.fire.visible = true; o.light.intensity = 3; o.rope = false; o.grated = true; o.grate.visible = true; o.grate.position.y = .95; o.grate.rotation.set(0, 0, 0); o.lockM.visible = true; o.ropeM.visible = false;
  const c = OBJ.cage; c.open = false; c.doorG.rotation.y = 0; c.lock.visible = true;
  const w = OBJ.win; w.placed = false; w.ladder.visible = false; w.boarded = true;
  w.planks.forEach((pk, i) => { pk.visible = true; pk.position.set(0, -.55 + i * .37, 0); pk.rotation.set(0, 0, i % 2 ? .12 : -.1); pk.userData.v = null; });
  const v = OBJ.vent; if (v) { v.open = false; v.grate.position.set(0, 0, .02); v.grate.rotation.set(0, 0, 0); v.grate.visible = true; v.screws.forEach(s => s.visible = true); }
  const sf = OBJ.safe; sf.open = false; sf.door.rotation.y = 0; sf.led.material.color.set(0xff2020);
}

// ---------- GORE: la casa racconta cosa succede ai bambini ----------
export async function goreDress() {
  const G = GORE, PI2 = PI * 2;
  const tt = o => o ? o.userData.box.max.y - LV_Y[o.userData.lv] : .78;
  // cucina: bambino carbonizzato trascinato fuori dal forno, ossa, scia di sangue
  await G.kidCorpse(0, { x: 2.3, z: 3.5, lv: 0, yaw: PI / 2, center: true, cloth: 0x2a1c18, skin: 0x3a2a22, miss: ['hand_l'] });
  G.bonePile(1.9, 1.3, 0, 14, .6); G.decal(2.6, 3.5, 0, 1.8, 'pool', 0);
  for (let i = 0; i < 4; i++) G.decal(3.6 + i * 1.1, 3.5 + Math.sin(i) * .2, 0, 1.0, 'smear', i, 0, 1.6);
  G.wallText(0, 'z', 0, 2.6, 1.8, 1, 'IL FORNO È CALDO', 2.2); G.wallDecal(0, 'z', 0, 4.3, 1.4, 1, 1.2, 'drip', 1);
  if (OBJ.kt) { G.meatPile(4.8, tt(OBJ.kt), 3.2, 0, 7, .5); const b = G.bone(.3); b.rotation.set(PI / 2, 0, .4); b.position.set(5.2, LV_Y[0] + tt(OBJ.kt) + .02, 3.5); H.group.add(b); }
  // sala da pranzo: il banchetto
  const ty = tt(OBJ.dt);
  await G.kidCorpse(1, { x: 3.6, z: 11.5, lv: 0, y: ty + .02, yaw: 0, center: true, miss: ['lowerarm_l', 'calf_r'] });
  G.meatPile(3.6, ty, 11.3, 0, 10, .35);
  for (const [x, z] of [[3.05, 10.3], [4.15, 10.3], [3.05, 12.7], [4.15, 12.7]]) G.candle(x, ty, z, 0);
  G.fingerPlate(3.2, ty, 12.3, 0); G.fingerPlate(4.0, ty, 10.7, 0); G.eyeJar(3.95, ty, 12.0, 0);
  G.decal(3.6, 11.5, 0, 2.6, 'pool', 1);
  G.wallText(0, 'x', 0, 10.2, 1.9, 1, 'BUON APPETITO', 2.4);
  // ingresso: manine insanguinate sulla porta, AIUTO
  for (let i = 0; i < 7; i++) G.wallDecal(0, 'z', 16, 9.3 + i * .55 + (i > 2 ? 1.2 : 0), .7 + (i % 3) * .25, -1, .3, 'hand', i);
  G.wallText(0, 'x', 8, 5.2, 1.3, 1, 'AIUTO', 1.6); G.wallText(0, 'x', 14, 6.5, 1.5, -1, 'SCAPPA', 1.8);
  for (let i = 0; i < 5; i++) G.decal(11 - i * .3, 14.5 - i * 1.6, 0, 1.0, 'smear', i + 2, PI / 2 + (Math.random() - .5) * .4, 1.5);
  // salotto: bambino appeso a testa in giù
  G.hook(20.6, 13.9, 0, .55);
  await G.kidCorpse(2, { x: 20.6, z: 13.9, lv: 0, y: WALL_H[0] - .62, hang: true, pose: 'Idle_Loop', t: .4, yaw: .6, miss: ['upperarm_r'] });
  G.decal(20.6, 13.9, 0, 1.4, 'pool', 2); G.decal(20.9, 13.6, 0, .8, 'splat', 4);
  G.bonePile(22.6, 10.4, 0, 8, .5); G.web(23.9, 2.6, 8.1, 0, -PI / 4); G.web(14.1, 2.6, 15.9, 0, PI * .75);
  // dispensa: ganci con carne, barattoli di occhi, conto dei giorni
  for (const [x, z] of [[15.4, 1.3], [15.4, 2.5], [18.3, 2.6]]) { G.hook(x, z, 0, 1.0); G.meatPile(x, WALL_H[0] - 1.25, z, 0, 5, .12); G.decal(x, z, 0, .7, 'splat', 3); }
  G.eyeJar(14.45, 1.17, 5.0, 0); G.eyeJar(14.45, .55, 3.9, 0);
  G.wallText(0, 'x', 19, 2.5, 1.2, -1, 'IIII IIII III', 1.6); G.decal(16.6, 5.6, 0, 1.6, 'pool', 0);
  // laboratorio: occhi nel calderone, teschi, carne sul tavolo
  for (let i = 0; i < 6; i++) { const e = G.eyeball(.035); e.position.set(22.9 + (Math.random() - .5) * .5, LV_Y[0] + .84, 1.1 + (Math.random() - .5) * .5); e.rotation.set(-PI / 2 + Math.random(), Math.random() * 6, 0); H.group.add(e); cullAdd(e, 0, 22.9, 1.1); }
  if (OBJ.lt) { const y = tt(OBJ.lt); for (let i = 0; i < 3; i++) { const s = G.skull(1); s.position.set(21.3 + (i - 1) * .02, LV_Y[0] + y + .09, 3.0 + i * .35); s.rotation.y = -PI / 2 + (Math.random() - .5) * .5; H.group.add(s); cullAdd(s, 0, 21.3, 3.5); } G.meatPile(21.6, y, 4.2, 0, 6, .3); }
  G.hook(20.2, 1.0, 0, .9); G.meatPile(20.2, WALL_H[0] - 1.15, 1.0, 0, 6, .14); G.decal(21.5, 3.5, 0, 2, 'pool', 2);
  G.wallDecal(0, 'z', 0, 21, 1.6, 1, 1.3, 'drip', 2);
  // cameretta: chi c'era prima di te
  G.wallText(1, 'z', 8, 2.6, 1.5, -1, 'NON MANGIARE I DOLCI', 3.4);
  for (let i = 0; i < 5; i++) G.wallDecal(1, 'z', 0, 1 + i * .45, .5 + (i % 2) * .3, 1, .28, 'hand', i);
  // stanza dei giocattoli: bambino decapitato seduto, la testa sul cassettone
  await G.kidCorpse(3, { x: 5.6, z: 15.2, lv: 1, yaw: PI, pose: 'Fixing_Kneeling', t: .6, miss: ['Head'] });
  G.wallDecal(1, 'z', 16, 5.6, 1.1, -1, 1.4, 'drip', 0); G.decal(5.6, 15.1, 1, 1.2, 'pool', 1);
  G.wallText(1, 'x', 8, 14.2, 1.6, -1, 'GIOCA CON ME', 1.8);
  { const s = G.skull(1.25); s.position.set(.5, LV_Y[1] + .95, 10.4); s.rotation.y = PI / 2; H.group.add(s); cullAdd(s, 1, .5, 10.4); }
  // bagno: vasca di sangue con un corpo dentro
  await G.kidCorpse(0, { x: 16.6, z: 7.45, lv: 1, y: .22, yaw: PI / 2, center: true, miss: ['calf_l'] });
  G.wallDecal(1, 'z', 8, 16.6, 1.5, -1, 1.4, 'drip', 1); G.decal(15.5, 6.6, 1, 1.0, 'smear', 1, 0, 1.6); G.decal(14.8, 2.8, 1, .9, 'splat', 2);
  // ripostiglio e camera della strega
  G.bonePile(21, 7, 1, 10, .6); G.web(23.9, 2.5, .1, 1, -PI / 4); G.web(19.1, 2.5, .1, 1, PI / 4);
  G.bonePile(16.5, 14.6, 1, 18, .9); G.decal(21, 13.4, 1, 2.4, 'pool', 0);
  G.wallText(1, 'x', 24, 14.6, 1.7, -1, 'MIEI', 1.4);
  for (let i = 0; i < 4; i++) { const s = G.skull(.9); s.position.set(17.6 + i * .28, LV_Y[1] + 1.33, 15.55); s.rotation.y = PI + (Math.random() - .5) * .6; H.group.add(s); cullAdd(s, 1, 18, 15.5); }
  // gore vivo: mosche sui cadaveri, sangue che gocciola dal soffitto (dalla camera della strega e dal bagno)
  OBJ.flies = [G.flies(2.3, .3, 3.5, 0, 18), G.flies(3.6, ty + .3, 11.5, 0, 16), G.flies(5.6, .7, 15.3, 1, 20), G.flies(16.6, .5, 7.45, 1, 14), G.flies(16.5, .3, 14.6, 1, 12)];
  for (const [x, z, lv, r] of [[16.4, 6.8, 0, 1.1], [21, 13.2, 0, 1.6], [3.4, 11.2, 0, 2.2], [20.4, 2, 0, .9]]) OBJ.ceilDrips.push(G.ceilDrip(x, z, lv, r));
  // schizzi sparsi
  const R = [[0, 2, 1, 7, 6], [0, 9, 9, 13, 15], [0, 15, 9, 23, 15], [1, 9, 1, 13, 15], [1, 15, 9, 23, 15], [1, 1, 9, 7, 15]];
  for (const [lv, x0, z0, x1, z1] of R) for (let i = 0; i < 2; i++) G.decal(x0 + Math.random() * (x1 - x0), z0 + Math.random() * (z1 - z0), lv, .5 + Math.random() * .6, 'splat', i + lv);
}

// ---------- ARREDO IN PIÙ: la casa vissuta (e piena di posti dove sparire) ----------
// orientamento: th = verso cui guarda il mobile (0 = +z, muro nord; PI = muro sud; PI/2 = muro ovest; -PI/2 = muro est)
const N0 = 0, S0 = PI, W0 = PI / 2, E0 = -PI / 2;
function hideIn(kind, id, x, z, lv, th, fit, name, coll = 2) {
  const m = place(id, x, z, lv, th, { fit, coll }); if (!m) return null;
  addHide(kind, m, lv, x, z, th + PI, name); return m;
}
function wall(id, x, z, lv, th, fit, y) { return place(id, x, z, lv, th, { fit, y, coll: 0 }); }
// tenda pesante davanti a una nicchia: ci stai dietro e vedi attraverso la stoffa (da davanti è un muro di velluto)
function curtain(x, z, lv, th, w, name) {
  const g = new THREE.Group(), y = LV_Y[lv], h = WALL_H[lv] - .25;
  g.position.set(x, y, z); g.rotation.y = th;
  const cg = new THREE.PlaneGeometry(w, h, 24, 1), pp = cg.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 13) * .05);
  cg.computeVertexNormals();
  const tex = texMat('candy_wallpaper', 1, 0x6a1020); tex.side = THREE.FrontSide;
  const cm = new THREE.Mesh(cg, tex); cm.position.y = h / 2 + .03; g.add(cm);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, w + .2, 6), lam(0x8a6a2a, 0x1a1006)); rod.rotation.z = PI / 2; rod.position.y = h + .06; g.add(rod);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), lam(0x8a6a2a, 0x1a1006)); k.position.set(s * (w / 2 + .1), h + .06, 0); g.add(k); }
  // nappine e orlo sporco
  const hem = new THREE.Mesh(new THREE.BoxGeometry(w, .06, .04), lam(0x3a0810)); hem.position.y = .06; g.add(hem);
  H.group.add(g); g.updateMatrixWorld(true);
  // la nicchia: dal muro (55 cm dietro) fino alla stoffa
  const sx = Math.sin(th), sz = Math.cos(th), hx = x - sx * .3, hz = z - sz * .3;
  const ax = Math.abs(sz) > .5 ? w / 2 : .33, az = Math.abs(sz) > .5 ? .33 : w / 2;
  collBox(lv, hx - ax, hz - az, hx + ax, hz + az, 2);
  cullAdd(g, lv, x, z, w / 2);
  const hd = addHide('tenda', g, lv, hx, hz, th + PI, name);
  hd.out = { x: x + sx * .5, z: z + sz * .5 };
  return g;
}
// trappole per topi: scattano se ci passi sopra in piedi (rumore e dolore). Da accucciato le scavalchi; puoi disinnescarle.
function trap(x, z, lv) {
  const m = place('mousetrap', x, z, lv, Math.random() * PI * 2, { fit: .2, coll: 0 });
  const g = m || (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .02, .2), lam(0x9a7a4a)); b.position.set(x, LV_Y[lv] + .01, z); H.group.add(b); cullAdd(b, lv, x, z); return b; })();
  const t = { m: g, x, z, lv, armed: true };
  // una "zona" più grande per mirarla col dito (la trappola è piccola)
  const hit = new THREE.Mesh(new THREE.BoxGeometry(.35, .12, .35), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, LV_Y[lv] + .06, z); H.group.add(hit);
  hit.userData.it = { kind: 'trap', trap: t }; H.its.push(hit);
  (OBJ.traps = OBJ.traps || []).push(t); return t;
}
// sportello dello scivolo dei panni (bagno → dispensa, solo in discesa)
function chuteMesh(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv] + .55, z);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, .06), lam(0x5a4a3a)); g.add(frame);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(.56, .46), new THREE.MeshBasicMaterial({ color: 0x050302 })); hole.position.z = .035; g.add(hole);
  const flap = new THREE.Group(); flap.position.set(0, .23, .05); g.add(flap);
  const fm = new THREE.Mesh(new THREE.BoxGeometry(.58, .48, .02), lam(0x8a7458)); fm.position.y = -.24; flap.add(fm);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 4, 8, PI), lam(0x9a8a6a)); hd.position.set(0, -.4, .02); hd.rotation.z = PI; flap.add(hd);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.4, .1), new THREE.MeshBasicMaterial({ map: textTex('PANNI SPORCHI', '#d8c8a8', '#2a1a10'), transparent: true })); sign.position.set(0, .4, .035); g.add(sign);
  H.group.add(g); cullAdd(g, lv, x, z, .4);
  g.traverse(c => { if (c.isMesh) { c.userData.it = { kind: 'chute' }; H.its.push(c); } });
  return { g, flap, x, z, lv };
}
function textTex(t, fg, bg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 64); x.fillStyle = fg; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 34);
  return new THREE.CanvasTexture(c);
}
// mucchio di panni sporchi (dove atterri)
function laundry(x, z, lv) {
  const g = new THREE.Group(); g.position.set(x, LV_Y[lv], z);
  const cols = [0x8a7a6a, 0x6a5a7a, 0xa09080, 0x5a2a2a, 0x7a8a9a];
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.18 + Math.random() * .1, 7, 5), lam(cols[i % 5])); m.scale.set(1.3, .45, 1); m.position.set((Math.random() - .5) * .6, .06 + Math.random() * .12, (Math.random() - .5) * .5); m.rotation.y = Math.random() * 3; g.add(m); }
  const s = new THREE.Mesh(new THREE.CircleGeometry(.25, 10), lam(0x3a0404)); s.rotation.x = -PI / 2; s.position.set(.15, .21, .05); g.add(s);
  H.group.add(g); cullAdd(g, lv, x, z, .5); return g;
}
// libro rosso che sporge: apre il passaggio segreto tra le librerie
function bookLever(x, y, z, lv, th, to) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .28, .2), lam(0x8a1010, 0x300000)); b.position.set(x, LV_Y[lv] + y, z); b.rotation.y = th; H.group.add(b);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(.052, .02, .192), lam(0xc0a040, 0x302000)); sp.position.y = .08; b.add(sp);
  cullAdd(b, lv, x, z);
  const p = { m: b, x, z, lv, to, found: false };
  b.userData.it = { kind: 'passage', passage: p }; H.its.push(b);
  (OBJ.passages = OBJ.passages || []).push(p); return p;
}
// carillon: lo carichi, suona, lei arriva e lo distrugge
function carillonMesh() {
  const g = new THREE.Group(), wood = lam(0x6a3a20, 0x120804), gold = lam(0xc8a040, 0x2a1e06);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.14, .07, .1), wood); b.position.y = .035; g.add(b);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(.14, .01, .1), lam(0xd8b0c0)); lid.position.set(0, .075, 0); g.add(lid);
  const d = new THREE.Mesh(new THREE.ConeGeometry(.018, .05, 8), lam(0xf0d0e0)); d.position.y = .105; g.add(d);
  const hh = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 4), lam(0xf0e0d0)); hh.position.y = .137; g.add(hh);
  const k = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .04, 4), gold); k.rotation.z = PI / 2; k.position.set(.09, .035, 0); g.add(k);
  const kk = new THREE.Mesh(new THREE.BoxGeometry(.006, .035, .012), gold); kk.position.set(.11, .035, 0); g.add(kk);
  g.userData.dancer = d;
  const w = new THREE.Group(); w.add(g); w.scale.setScalar(1.6); return w;
}

const spotY = n => { const s = OBJ.spots.find(s => s.name === n); return s ? s.y - LV_Y[s.lv] : .8; };
// ritratti inquietanti dipinti a mano (canvas): bambini con gli occhi grattati, la strega, la casa
let _pv = 0;
function portraitTex(v) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  const bg = ['#3a2a20', '#2a3028', '#40202a', '#2a2438'][v % 4];
  const g = x.createRadialGradient(64, 70, 10, 64, 80, 110); g.addColorStop(0, '#6a5a48'); g.addColorStop(1, bg); x.fillStyle = g; x.fillRect(0, 0, 128, 160);
  if (v % 5 === 4) { // la casa di zucchero
    x.fillStyle = '#7a4a28'; x.fillRect(30, 80, 68, 50); x.fillStyle = '#e8d0d8'; x.beginPath(); x.moveTo(22, 82); x.lineTo(64, 40); x.lineTo(106, 82); x.fill();
    x.fillStyle = '#ffd070'; x.fillRect(42, 95, 12, 12); x.fillRect(74, 95, 12, 12); x.fillStyle = '#2a1408'; x.fillRect(58, 108, 12, 22);
    x.fillStyle = '#e03050'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(34 + i * 12, 84, 3, 0, 7); x.fill(); }
  } else {
    const witch = v % 5 === 3;
    x.fillStyle = witch ? '#8a9a70' : '#d8b8a0'; x.beginPath(); x.ellipse(64, 74, 28, 36, 0, 0, 7); x.fill();
    x.fillStyle = witch ? '#1a1a1a' : ['#e8c050', '#5a3018', '#2a1a10'][v % 3]; x.beginPath(); x.ellipse(64, 50, 32, 20, 0, Math.PI, 0); x.fill();
    if (witch) { x.beginPath(); x.moveTo(30, 44); x.lineTo(64, -4); x.lineTo(98, 44); x.fill(); x.fillStyle = '#c8c040'; x.fillRect(52, 70, 8, 4); x.fillRect(70, 70, 8, 4); x.fillStyle = '#3a2a1a'; x.beginPath(); x.moveTo(64, 74); x.lineTo(74, 92); x.lineTo(62, 88); x.fill(); }
    else { x.fillStyle = '#000'; for (const ex of [52, 76]) { x.beginPath(); x.ellipse(ex, 72, 6, 7, 0, 0, 7); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(ex - 8 + k * 4, 62); x.lineTo(ex - 6 + k * 4, 82); x.stroke(); } }
      x.fillStyle = '#7a0000'; for (const ex of [52, 76]) x.fillRect(ex - 1, 78, 2, 14 + Math.random() * 14); x.strokeStyle = '#5a2020'; x.lineWidth = 2; x.beginPath(); x.arc(64, 96, 8, .2, Math.PI - .2); x.stroke(); }
    x.fillStyle = witch ? '#1a1a1a' : ['#6a2a3a', '#2a4a6a', '#4a4a2a'][v % 3]; x.fillRect(26, 112, 76, 48);
  }
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 300; i++) x.fillRect(Math.random() * 128, Math.random() * 160, 1, 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function portrait(x, z, lv, th, w, y) {
  const g = new THREE.Group(), h = w * 1.25; g.position.set(x, LV_Y[lv] + y, z); g.rotation.y = th;
  const fr = lam(0x6a4a18, 0x1a1004);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + .1, h + .1, .04), fr); g.add(back);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: portraitTex(_pv++), emissive: 0x111111 })); pic.position.z = .022; g.add(pic);
  H.group.add(g); cullAdd(g, lv, x, z, w); return g;
}
function furnishMore() {
  const P = place;
  // ===== PIANO TERRA =====
  // cucina
  addBox(P('painted_wooden_shelves', 2.4, .32, 0, N0, { fit: .55, coll: 2 }), 'mensole della cucina', 0);
  wall('pot_enamel_01', 2.4, .32, 0, N0, .26, 1.13);
  deco('jug_01', 4.0, 3.4, 0, .4, .25, top(OBJ.kt)); deco('wooden_bowl_02', 5.6, 3.0, 0, 0, .18, top(OBJ.kt));
  P('painted_wooden_stool', 4.2, 4.15, 0, .3, { fit: .4, coll: 3 }); P('painted_wooden_stool', 5.5, 2.3, 0, 2, { fit: .4, coll: 3 });
  hideIn('botte', 'Barrel_01', .5, 6.45, 0, PI * .75, .66, 'botte vuota', 3);
  wall('wooden_broom', 2.1, 6.85, 0, S0, .5, 0);
  P('brass_pot_01', 1.3, 6.7, 0, 0, { fit: .32, coll: 3 });
  trap(2.9, 5.9, 0); trap(7.2, 1.6, 0);
  // sala da pranzo
  for (const [x, z, r] of [[3.6, 10.0, N0], [3.6, 13.05, S0]]) P('painted_wooden_chair_01', x, z, 0, r, { fit: .5, coll: 3 });
  deco('tea_set_01', 3.6, 12.2, 0, PI / 2, .6, top(OBJ.dt));
  hideIn('armadio', 'chinese_cabinet', 1.9, 15.6, 0, S0, 1.15, 'credenza laccata');
  curtain(.62, 10.25, 0, W0, 1.25, 'alla tenda');
  portrait(7.87, 9.6, 0, E0, 0.48, 1.4);
  portrait(4.4, 15.87, 0, S0, 0.48, 1.6);
  deco('antique_ceramic_vase_01', .45, 8.3, 0, 0, .26, 1.21);
  P('ceramic_vase_02', 7.6, 14.6, 0, 0, { fit: .3, coll: 3 });
  // ingresso
  hideIn('armadio', 'painted_wooden_cabinet_02', 9.3, .5, 0, N0, 1.0, 'guardaroba');
  P('painted_wooden_bench', 11.0, .38, 0, N0, { fit: 1.15, coll: 3 });
  wall('ornate_mirror_01', 8.13, 5.6, 0, W0, .5, 1.3);
  deco('marble_bust_01', 8.35, 7.3, 0, W0, .28, spotY('consolle dell’ingresso'));
  P('Ottoman_01', 9.0, 14.3, 0, .4, { fit: .7, coll: 3 });
  portrait(13.87, 14.6, 0, E0, 0.44, 1.5);
  // salotto
  P('side_table_01', 20.1, 11.2, 0, 0, { fit: .5, coll: 3 }); deco('mantel_clock_01', 20.1, 11.2, 0, PI, .3, .55);
  P('Ottoman_01', 18.5, 12.55, 0, 0, { fit: .75, coll: 3 });
  curtain(14.9, 15.45, 0, S0, 1.2, 'alla tenda');
  portrait(18.5, 15.87, 0, S0, 0.56, 1.7);
  P('painted_wooden_sofa', 22.9, 11.4, 0, E0, { fit: 1.9, coll: 3 });
  P('antique_ceramic_vase_01', 15.0, 9.0, 0, 0, { fit: .3, coll: 3 });
  trap(20.8, 14.6, 0);
  // dispensa
  addBox(P('wooden_crate_02', 15.3, .35, 0, PI / 2, { fit: 1.1, coll: 3 }), 'cassa della dispensa', 0);
  addBox(P('cardboard_box_01', 14.4, 6.35, 0, .2, { fit: .5, coll: 3 }), 'scatolone', 0);
  hideIn('botte', 'wine_barrel_01', 18.55, 2.6, 0, E0, .78, 'botte del vino', 3);
  laundry(18.2, .55, 0);
  OBJ.chuteOut = { x: 17.9, z: 1.45, lv: 0 };
  deco('wine_bottles_01', 14.45, 4.6, 0, W0, .5, 1.17);
  trap(16.9, 3.4, 0);
  // laboratorio
  addBox(P('worn_metal_rack', 19.42, 2.0, 0, W0, { fit: .95, coll: 2 }), 'scaffale arrugginito', 0);
  deco('brass_pot_01', 21.5, 4.1, 0, 0, .28, top(OBJ.lt)); deco('wooden_axe', 21.5, 2.9, 0, .5, .6, top(OBJ.lt));
  P('painted_wooden_chair_01', 20.6, 3.5, 0, W0, { fit: .5, coll: 3 });
  addBox(P('drawer_cabinet', 23.62, 2.4, 0, E0, { fit: 1.0, coll: 2 }), 'cassettiera delle erbe', 0);
  trap(20.2, 6.2, 0);

  // ===== PRIMO PIANO =====
  // corridoio
  hideIn('armadio', 'painted_wooden_cabinet_02', 9.5, .5, 1, N0, 1.0, 'armadio a muro');
  curtain(10.0, 15.45, 1, S0, 1.2, 'alla tenda');
  for (const z of [6.2, 9.9, 14.6]) portrait(8.13, z, 1, W0, 0.40, 1.45);
  portrait(13.87, 11.2, 1, E0, 0.44, 1.5);
  addBox(P('wooden_crate_02', 13.3, 15.5, 1, 0, { fit: .9, coll: 3 }), 'cassa del corridoio', 1);
  P('painted_wooden_bench', 8.38, 14.7, 1, W0, { fit: 1.1, coll: 3 });
  trap(11.5, 8.6, 1);
  // cameretta (chiusa a chiave: un po' di vita, niente nascondigli nuovi)
  P('painted_wooden_shelves', 2.2, 7.68, 1, S0, { fit: .55, coll: 2 }); wall('rubber_duck_toy', 2.2, 7.68, 1, S0, .14, 1.13);
  wall('standing_picture_frame_01', 4.3, .3, 1, N0, .16, .7);
  portrait(3.0, .13, 1, N0, 0.44, 1.75);
  P('side_table_01', 4.4, 6.9, 1, 0, { fit: .5, coll: 3 }); P('painted_wooden_chair_01', 3.8, 6.9, 1, W0, { fit: .48, coll: 3 });
  // stanza dei giocattoli
  P('wooden_display_shelves_01', 5.6, 15.68, 1, W0, { fit: 1.05, coll: 2 });
  wall('rubber_duck_toy', 5.6, 15.68, 1, S0, .14, 1.56);
  hideIn('baule', 'treasure_chest', 7.45, 14.6, 1, E0, 1.15, 'baule grande', 3);
  P('Ottoman_01', 4.2, 11.2, 1, .5, { fit: .6, coll: 3 });
  P('painted_wooden_stool', 3.1, 9.6, 1, 0, { fit: .38, coll: 3 });
  portrait(.13, 12.0, 1, W0, 0.44, 1.7);
  // bagno
  OBJ.chute = chuteMesh(18.2, .15, 1);
  wall('ornate_mirror_01', 15.2, .13, 1, N0, .45, 1.35);
  deco('rubber_duck_toy', 17.4, 7.45, 1, 1, .12, .42);
  P('painted_wooden_stool', 18.5, 6.2, 1, 0, { fit: .38, coll: 3 });
  hideIn('armadio', 'drawer_cabinet', 14.35, 4.3, 1, W0, 1.0, 'armadietto del bagno');
  P('wooden_bucket_02', 14.6, 6.4, 1, 0, { fit: .45, coll: 3 });
  // ripostiglio
  hideIn('botte', 'Barrel_01', 23.5, 7.45, 1, -PI * .75, .66, 'barile', 3);
  addBox(P('cardboard_box_01', 20.6, .35, 1, .1, { fit: .55, coll: 3 }), 'scatolone', 1);
  P('cardboard_box_01', 21.2, .35, 1, -.2, { fit: .5, coll: 3 });
  P('worn_metal_rack', 23.55, 3.6, 1, E0, { fit: .9, coll: 2 });
  wall('wooden_broom', 19.2, 3.3, 1, W0, .5, 0);
  P('painted_wooden_chair_01', 21.3, 4.6, 1, 2.4, { fit: .5, coll: 3 });
  trap(21.6, 6.6, 1); trap(20.3, 3.0, 1);
  // camera della strega
  P('spinning_wheel_01', 15.0, 15.2, 1, 2.4, { fit: 1.0, coll: 3 });
  curtain(23.45, 9.6, 1, E0, 1.2, 'alla tenda');
  addBox(P('drawer_cabinet', 14.3, 10.4, 1, W0, { fit: 1.0, coll: 2 }), 'cassettiera della strega', 1);
  wall('ornate_mirror_01', 19.5, 15.87, 1, S0, .55, 1.5);
  deco('marble_bust_01', 18.3, 15.55, 1, S0, .26, 1.21);
  portrait(23.87, 14.0, 1, E0, 0.44, 1.6);
  P('chinese_screen_panels', 17.0, 12.0, 1, .5, { fit: 1.2, coll: 2 });
  trap(19.5, 11.2, 1);

  // libri sugli scaffali delle librerie
  for (const [y, o] of [[.38, -.3], [.8, .25], [1.22, .3], [1.64, -.2]]) { deco('book_encyclopedia_set_01', 6.8 + o, 15.66, 0, S0, .5, y); deco('book_encyclopedia_set_01', 23.69, 14.6 + o, 0, E0, .5, y); }
  // passaggio segreto: libreria della sala da pranzo ↔ libreria del salotto
  const a = bookLever(6.45, 1.35, 15.33, 0, 0), b = bookLever(23.27, 1.35, 14.95, 0, PI / 2);
  a.to = { x: 22.6, z: 14.6, lv: 0, yaw: PI / 2 }; b.to = { x: 6.8, z: 14.6, lv: 0, yaw: 0 };
}
export const CARILLON = carillonMesh;

// ---------- LA CANTINA: botola in cucina, la dispensa della carne, l'ossario e il tunnel crollato ----------
function shovelMesh() {
  const g = new THREE.Group(), wood = lam(0x6a4a2a), iron = lam(0x5a5650);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .9, 6), wood); h.rotation.z = PI / 2; h.position.set(.1, .02, 0); g.add(h);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .12), wood); grip.position.set(-.36, .02, 0); g.add(grip);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(.24, .012, .2), iron); bl.position.set(.66, .012, 0); g.add(bl);
  const rust = new THREE.Mesh(new THREE.BoxGeometry(.1, .014, .12), lam(0x6a3018)); rust.position.set(.7, .013, .03); g.add(rust);
  return g;
}
function cellar() {
  const lv = 2, y0 = LV_Y[2], C = OBJ.cellar = {};
  // --- la botola nel pavimento della cucina, inchiodata con due assi ---
  const wood = texMat('ph_weathered_planks', 1, 0x8a7060), iron = lam(0x2a2624);
  const hgC = new THREE.Group(); H.group.add(hgC); const hg = new THREE.Group(); hg.position.set(HATCH.x, LV_Y[0] + .012, HATCH.z); hgC.add(hg);
  const W = 1.0, Dd = .8;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + .12, .02, Dd + .12), lam(0x2a1a10)); hg.add(frame);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(W, Dd), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.rotation.x = -PI / 2; hole.position.y = .012; hole.visible = false; hg.add(hole);
  const hinge = new THREE.Group(); hinge.position.set(0, .015, -Dd / 2); hg.add(hinge);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W, .04, Dd), wood); lid.position.set(0, .02, Dd / 2); hinge.add(lid);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .01, 6, 12), iron); ring.rotation.x = PI / 2; ring.position.set(0, .045, Dd * .85); hinge.add(ring);
  const boards = [];
  for (const a of [.5, -.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, .035, .12), texMat('ph_old_wood_floor', 1, 0x7a6450)); b.position.set(0, .06, 0); b.rotation.y = a; hg.add(b); b.userData.p0 = b.position.clone(); b.userData.r0 = b.rotation.clone(); boards.push(b);
    for (const s of [-.5, .5]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .02, 5), lam(0x8a8a8a)); n.position.set(s, .02, 0); b.add(n); } }
  it(hg, { kind: 'hatch' }); cullAdd(hgC, 0, HATCH.x, HATCH.z, .8);
  Object.assign(C, { hg, lid: hinge, boards, hole });
  // --- la cantina: muri di pietra, terra battuta, la scala a pioli che sale alla botola ---
  const lad = new THREE.Group(); lad.position.set(HATCH.x, y0, HATCH.z + .3); H.group.add(lad);
  const lw = lam(0x5a4028), top = WALL_H[2] + .8;
  for (const s of [-.22, .22]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.05, top, .05), lw); r.position.set(s, top / 2, 0); r.rotation.x = -.12; lad.add(r); }
  for (let i = 1; i < 11; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .44, 5), lw); r.rotation.z = PI / 2; r.position.set(0, i * .3, -i * .3 * .12); lad.add(r); }
  it(lad, { kind: 'ladderUp' }); cullAdd(lad, lv, HATCH.x, HATCH.z, 1);
  // il quadrato di luce della botola aperta (sul soffitto)
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(W, Dd), new THREE.MeshBasicMaterial({ color: 0x6a5a48 })); shaft.rotation.x = PI / 2; shaft.position.set(HATCH.x, y0 + WALL_H[2] - .01, HATCH.z); shaft.visible = false; const shC = new THREE.Group(); shC.add(shaft); H.group.add(shC); cullAdd(shC, lv, HATCH.x, HATCH.z, 1); C.shaft = shaft;
  collBox(lv, HATCH.x - .3, HATCH.z + .2, HATCH.x + .3, HATCH.z + .45, 3);
  lamp(4.2, .16, lv, 'wall'); lamp(10.5, .16, lv, 'wall'); lamp(5.5, 7.84, lv, 'wall');
  const P = place;
  // tavolo del macellaio, ganci con la carne, scaffali di barattoli
  const tb = P('WoodenTable_01', 4.6, 2.4, lv, PI / 2); OBJ.butcher = tb;
  P('fish_knife', 4.4, 2.3, lv, .4, { y: tb ? tb.userData.box.max.y - y0 : .8, coll: 0 });
  addBox(P('worn_metal_rack', .4, 3.6, lv, W0, { fit: .95, coll: 2 }), 'scaffale dei barattoli', lv);
  addBox(P('wooden_crate_02', 6.9, .5, lv, 0, { fit: .9, coll: 3 }), 'cassa della cantina', lv);
  propBox('wooden_crate_01', 1.0, .55, lv, .3, 'cassetta marcia', .6);
  hideIn('botte', 'wine_barrel_01', 7.45, 7.4, lv, PI * 1.25, .78, 'botte della cantina', 3);
  hideIn('baule', 'treasure_chest', .6, 7.25, lv, W0, 1.15, 'cassone della cantina', 3);
  P('Barrel_01', 7.5, 4.6, lv, 0, { fit: .62, coll: 3 }); P('barrel_03', 7.45, 3.8, lv, 1, { fit: .55, coll: 3 });
  P('wine_bottles_01', 6.6, .5, lv, 0, { y: .78, coll: 0 });
  // --- l'ossario: e il tunnel crollato dietro le ossa ---
  addBox(P('wooden_crate_02', 9.0, 7.5, lv, 0, { fit: .9, coll: 3 }), 'cassa dell’ossario', lv);
  P('steel_frame_shelves_01', 11.0, 7.65, lv, PI, { s: .1, coll: 2 });
  // macerie (si tolgono con la pala) e cancello arrugginito col lucchetto (tenaglie)
  const rubC = new THREE.Group(); H.group.add(rubC); const rub = new THREE.Group(); rub.position.set(0, y0, 0); rubC.add(rub);
  const rockM = [lam(0x3a342e), lam(0x2e2822), lam(0x443a30)], dirtM = lam(0x241a12);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, PI * 2, 0, PI / 2), dirtM); mound.scale.set(.7, 1.1, 1.0); mound.position.set(12.9, 0, 4); rub.add(mound);
  for (let i = 0; i < 22; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.1 + Math.random() * .16, 0), rockM[i % 3]); r.position.set(12.45 + Math.random() * .45, Math.random() * 1.1, 3.2 + Math.random() * 1.6); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); rub.add(r); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(.14, .14, 2.2), texMat('ph_weathered_planks', 1, 0x6a5040)); beam.position.set(12.6, 1.0, 4); beam.rotation.x = .5; rub.add(beam);
  it(rub, { kind: 'tunnel' }); cullAdd(rubC, lv, 12.6, 4, 1.4); C.rubble = rub;
  const arch = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.9), new THREE.MeshBasicMaterial({ color: 0x000000 })); arch.rotation.y = -PI / 2; arch.position.set(12.88, y0 + .95, 4); H.group.add(arch); cullAdd(arch, lv, 12.9, 4, 1);
  const gateC = new THREE.Group(); H.group.add(gateC); const gate = new THREE.Group(); gate.position.set(12.84, y0, 3.3); gateC.add(gate);
  for (let i = 0; i <= 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.85, 5), iron); b.position.set(0, .93, i * .2); gate.add(b); }
  for (const yy of [.15, 1.0, 1.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .04, 1.42), iron); b.position.set(0, yy, .7); gate.add(b); }
  const lock = new THREE.Group(); const lb = new THREE.Mesh(new THREE.BoxGeometry(.06, .08, .05), lam(0x6a5020, 0x100800)); lock.add(lb); const sh = new THREE.Mesh(new THREE.TorusGeometry(.025, .007, 5, 10, PI), iron); sh.position.y = .05; lock.add(sh); lock.position.set(-.05, 1.0, 1.35); gate.add(lock);
  it(gate, { kind: 'tunnel' }); cullAdd(gateC, lv, 12.84, 4, 1);
  Object.assign(C, { gate, lock, dug: false, gateOpen: false });
  collBox(lv, 12.3, 3.1, 13, 4.9, 1);
}
export async function cellarGore() {
  const G = GORE, lv = 2;
  await G.kidCorpse(1, { x: 2.0, z: 1.8, lv, y: WALL_H[2] - .62, hang: true, pose: 'Idle_Loop', t: .2, yaw: .3, miss: ['lowerarm_r'] });
  await G.kidCorpse(3, { x: 6.1, z: 6.3, lv, y: WALL_H[2] - .62, hang: true, pose: 'Idle_Loop', t: .7, yaw: 2.2, miss: ['calf_l'], cloth: 0x3a4a6a });
  await G.kidCorpse(2, { x: 10.6, z: 5.8, lv, yaw: -PI / 2, pose: 'Fixing_Kneeling', t: .6, miss: ['Head'] });
  for (const [x, z] of [[3.4, 6.9], [4.4, 7.0], [5.2, 1.0]]) { G.hook(x, z, lv, .9); const m = G.chunk(.12); m.position.set(x, LV_Y[lv] + WALL_H[lv] - 1.05, z); H.group.add(m); cullAdd(m, lv, x, z, .3); }
  const ty = OBJ.butcher ? OBJ.butcher.userData.box.max.y - LV_Y[lv] : .8;
  G.meatPile(4.7, ty, 2.5, lv, 12, .4); G.candle(4.2, ty, 1.9, lv); G.candle(5.1, ty, 2.9, lv); G.eyeJar(4.9, ty, 2.1, lv);
  G.bonePile(9.4, 1.1, lv, 26, .8); G.bonePile(11.6, 6.4, lv, 18, .6); G.bonePile(10.0, 3.4, lv, 10, .5);
  for (let i = 0; i < 7; i++) { const sk = G.skull(.9); sk.position.set(10.2 + i * .25, LV_Y[lv] + 1.42, 7.62); sk.rotation.y = PI + (Math.random() - .5) * .5; H.group.add(sk); cullAdd(sk, lv, 11, 7.6, .5); }
  for (const [x, z, s] of [[4.6, 2.4, 2.2], [2.0, 1.8, 1.4], [6.1, 6.3, 1.3], [10.0, 4.0, 1.6], [3.0, 4.6, 1.0]]) G.decal(x, z, lv, s, 'pool', Math.floor(x));
  for (let i = 0; i < 5; i++) G.decal(5.5 + i * .9, 2.2 + Math.sin(i) * .3, lv, .9, 'smear', i, 0, 1.5);
  G.wallText(lv, 'z', 8, 3.2, 1.5, -1, 'NON PIANGERE', 1.6); G.wallText(lv, 'x', 13, 6.4, 1.6, -1, 'AIUTO', 1.2);
  G.web(.25, 2.3, .25, lv, PI / 4, 1.0); G.web(7.75, 2.3, .25, lv, -PI / 4, 1.0); G.web(12.75, 2.3, 7.75, lv, PI * 1.25, 1.1); G.web(8.3, 2.3, .25, lv, PI / 4, .8);
  G.flies(2.0, 1.0, 1.8, lv, 16, true); G.flies(10.6, .7, 5.8, lv, 12);
}
