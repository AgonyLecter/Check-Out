// CASA DI ZUCCHERO — l'esterno (per il menu e i filmati): la casa di biscotto con il tetto di cioccolato,
// glassa che cola, dolci giganti, finestre accese, camino che fuma, bosco nero, luna, pioggia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H, LV_Y, WALL_H, texMat } from './house.js';

const PI = Math.PI;
export const EXT = { group: null, smoke: [], rain: null, winGlow: [], moon: null, visible: false, t: 0 };
const TOP = LV_Y[1] + WALL_H[1] + .25, X0 = -.25, X1 = 24.25, Z0 = -.25, Z1 = 16.25;
const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = 4; return t; }

// muro con aperture: holes = [{a0,a1,y0,y1}]
function holedWall(ax, c, a0, a1, y0, y1, holes, out, th = .3) {
  const cuts = [a0, a1]; for (const h of holes) cuts.push(h.a0, h.a1); cuts.sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const s0 = cuts[i], s1 = cuts[i + 1]; if (s1 - s0 < .01) continue;
    const m = (s0 + s1) / 2, hole = holes.find(h => m > h.a0 && m < h.a1);
    const spans = hole ? [[y0, hole.y0], [hole.y1, y1]] : [[y0, y1]];
    for (const [b, t] of spans) {
      if (t - b < .01) continue;
      const g = new THREE.BoxGeometry(ax === 'x' ? th : s1 - s0, t - b, ax === 'x' ? s1 - s0 : th);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (s1 - s0) / 1.8, uv.getY(k) * (t - b) / 1.8);
      g.translate(ax === 'x' ? c : m, (b + t) / 2, ax === 'x' ? m : c); out.push(g);
    }
  }
}

export function buildExterior(scene, WINDOWS_LIST) {
  const G = new THREE.Group(); EXT.group = G; scene.add(G);
  // --- terreno: muschio, foglie marce, fango ---
  const groundT = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#211d15'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = Math.random(); x.fillStyle = v < .5 ? `rgba(30,${36 + Math.random() * 30 | 0},18,.6)` : v < .8 ? `rgba(${50 + Math.random() * 40 | 0},30,14,.5)` : 'rgba(8,8,6,.6)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 3); }
  }, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: groundT }));
  ground.rotation.x = -PI / 2; ground.position.set(12, -.02, 8); G.add(ground);
  // sentiero di pietre e confetti dalla porta al bosco
  const stones = [];
  for (let i = 0; i < 70; i++) { const z = 17 + i * .75, x = 11 + Math.sin(i * .35) * 1.4 * Math.min(1, i / 8) + (Math.random() - .5) * .5; const g = new THREE.CylinderGeometry(.22 + Math.random() * .12, .26, .06, 7); g.translate(x, .02, z); stones.push(g); }
  G.add(new THREE.Mesh(mergeGeometries(stones), lam(0x6a6460)));

  // --- la casa ---
  const ginger = texMat('candy_ginger', 1, 0xc08a5a).clone(); ginger.emissive = new THREE.Color(0x3a2010); ginger.emissiveMap = ginger.map;
  const walls = [];
  const door = H.doors.d_front, dp = door.p;
  const disp = { a0: 16.5 - .72, a1: 16.5 + .72, y0: .85, y1: 2.3 };
  holedWall('z', Z1, X0, X1, 0, TOP, [{ a0: dp - .55, a1: dp + .55, y0: -1, y1: 2.2 }], walls);
  holedWall('z', Z0, X0, X1, 0, TOP, [disp], walls);
  holedWall('x', X0, Z0, Z1, 0, TOP, [], walls);
  holedWall('x', X1, Z0, Z1, 0, TOP, [], walls);
  EXT.dispHole = disp;
  const shell = new THREE.Mesh(mergeGeometries(walls), ginger); G.add(shell);
  // glassa che cola sotto la gronda e fra i piani (onde bianche)
  const icing = lam(0xf6efe6, 0x1a1612), icingG = [];
  const icingLine = (y, drips) => {
    const runs = [['z', Z1 + .17, X0 - .1, X1 + .1], ['z', Z0 - .17, X0 - .1, X1 + .1], ['x', X0 - .17, Z0 - .1, Z1 + .1], ['x', X1 + .17, Z0 - .1, Z1 + .1]];
    for (const [ax, c, a0, a1] of runs) {
      const L = a1 - a0, g = new THREE.CylinderGeometry(.09, .09, L, 8); g.rotateZ(PI / 2); if (ax === 'x') g.rotateY(PI / 2);
      g.translate(ax === 'x' ? c : (a0 + a1) / 2, y, ax === 'x' ? (a0 + a1) / 2 : c); icingG.push(g);
      if (drips) for (let a = a0 + .3; a < a1; a += .45 + Math.random() * .3) { const len = .15 + Math.random() * .5, d = new THREE.CapsuleGeometry(.05, len, 3, 6); d.translate(ax === 'x' ? c : a, y - len / 2 - .05, ax === 'x' ? a : c); icingG.push(d); }
    }
  };
  icingLine(TOP, true); icingLine(LV_Y[1], true); icingLine(.1, false);
  G.add(new THREE.Mesh(mergeGeometries(icingG.map(g => g.index ? g.toNonIndexed() : g).map(g => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; })), icing));
  // tetto di cioccolato a due falde con tegole di wafer
  const roofT = texMat('candy_wafer', 1, 0x8a4a24).clone(); roofT.emissive = new THREE.Color(0x24120a); roofT.emissiveMap = roofT.map;
  const ov = 1.1, RH = 5.2, zc = 8;
  for (const s of [-1, 1]) {
    const len = Math.hypot(8 + ov, RH), g = new THREE.BoxGeometry(X1 - X0 + 2 * ov, .3, len);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 14, uv.getY(k) * 6);
    const m = new THREE.Mesh(g, roofT); m.rotation.x = s * Math.atan2(RH, 8 + ov); m.position.set(12, TOP + RH / 2 - .1, zc + s * (8 + ov) / 2 - s * .02); G.add(m);
  }
  // timpani
  const gab = new THREE.Shape(); gab.moveTo(-8.25, 0); gab.lineTo(8.25, 0); gab.lineTo(0, RH); gab.lineTo(-8.25, 0);
  for (const x of [X0, X1]) { const g = new THREE.ShapeGeometry(gab); const m = new THREE.Mesh(g, ginger); m.material = ginger; m.rotation.y = x < 12 ? -PI / 2 : PI / 2; m.position.set(x + (x < 12 ? -.15 : .15), TOP, zc); G.add(m); }
  // camino sopra il forno, con il fumo dolce
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), texMat('candy_ginger', 1, 0x8a5a3a)); chim.position.set(1.2, TOP + 2.6, 3.5); G.add(chim);
  const chimTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, .25, 1.45), icing); chimTop.position.set(1.2, TOP + 5.65, 3.5); G.add(chimTop);
  EXT.chimney = { x: 1.2, y: TOP + 5.8, z: 3.5 };
  // dolci giganti: bastoncini ai lati della porta, lecca-lecca e caramelle in giardino, confetti sul tetto
  const candy = [], C = h => new THREE.Color(h);
  const paint = (g, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), o = new THREE.Color(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, o, i); col.set([o.r, o.g, o.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  const cane = (x, z, h, ry) => { const pts = [[0, 0], [0, h * .78], [0, h * .95], [.3, h * 1.04], [.55, h * .94], [.58, h * .8]].map(([a, b]) => new THREE.Vector3(a, b, 0)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, .12, 8).toNonIndexed(), uu = g.attributes.uv; paint(g, (v, o, i) => o.copy(Math.floor(uu.getX(i) * 36 + uu.getY(i)) % 2 ? C(0xd02030) : C(0xf8f2ea))); g.rotateY(ry); g.translate(x, 0, z); candy.push(g); };
  cane(dp - 1.1, Z1 + .5, 3.2, PI); cane(dp + 1.1, Z1 + .5, 3.2, 0);
  const lolly = (x, z, h, r, col) => { const st = new THREE.CylinderGeometry(.05, .05, h, 6); st.translate(x, h / 2, z); candy.push(paint(st, (v, o) => o.set(0xf4eee4))); const d = new THREE.CylinderGeometry(r, r, .16, 28); d.rotateX(PI / 2); const a = C(col), b = C(0xfff4ec); const pg = paint(d, (v, o) => { const ang = Math.atan2(v.y, v.x), rr = Math.hypot(v.x, v.y) / r; o.copy(Math.sin(ang + rr * 14) > 0 ? a : b); }); pg.rotateY(Math.random() * PI); pg.translate(x, h + r * .8, z); candy.push(pg); };
  [[4, 19, 2.2, .7, 0xe03050], [7, 21, 1.6, .5, 0x8040c0], [17, 19.5, 2.6, .8, 0x30a0e0], [20, 22, 1.8, .55, 0xf0b020], [-2.5, 6, 2.4, .7, 0x40c070], [26.5, 10, 2, .6, 0xe03050]].forEach(a => lolly(...a));
  for (let i = 0; i < 26; i++) { const g = new THREE.SphereGeometry(.28, 10, 6, 0, PI * 2, 0, PI / 2); const col = C([0xe04040, 0x40c070, 0x4080e0, 0xf0c040, 0xe060c0][i % 5]); const x = X0 + (i + .5) / 26 * (X1 - X0); g.translate(x, 0, 0); g.rotateX(-Math.atan2(RH, 8 + ov)); g.translate(0, TOP + RH - .05, zc + .15); candy.push(paint(g, (v, o) => o.copy(col))); }
  for (let i = 0; i < 18; i++) { const col = C([0xe04040, 0x40c070, 0x4080e0, 0xf0c040][i % 4]); const g = new THREE.SphereGeometry(.18, 8, 6); const side = i % 2 ? Z1 + .25 : Z0 - .25; g.translate(.8 + i * 1.3, LV_Y[1] - .25, side); candy.push(paint(g, (v, o) => o.copy(col))); }
  // biscotti tondi come decorazioni sulla facciata
  for (const [x, y] of [[3, 4.6], [6.5, 4.6], [15, 4.6], [21, 4.6], [3, 1.8], [21, 1.8]]) { const g = new THREE.CylinderGeometry(.55, .55, .08, 22); g.rotateX(PI / 2); const chips = Array.from({ length: 8 }, () => [(Math.random() - .5) * .8, (Math.random() - .5) * .8]); candy.push(paint(g, (v, o) => o.set(chips.some(([a, b]) => (v.x - a) ** 2 + (v.y - b) ** 2 < .006) ? 0x3a2010 : Math.hypot(v.x, v.y) > .5 ? 0xa86a30 : 0xd09050)).translate(x, y, Z1 + .2)); }
  for (const g of candy) g.computeVertexNormals();
  G.add(new THREE.Mesh(mergeGeometries(candy), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // finestre accese viste da fuori (calde, tremolanti)
  const winT = canvasTex(64, 80, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb860'); g.addColorStop(1, '#a04818'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#2a140a'; x.fillRect(w / 2 - 3, 0, 6, h); x.fillRect(0, h * .45, w, 6); x.lineWidth = 8; x.strokeStyle = '#f4ece0'; x.strokeRect(0, 0, w, h); });
  for (const [lv, ax, c, p] of WINDOWS_LIST) {
    if (lv === 0 && ax === 'z' && c === 0 && Math.abs(p - 16.5) < .1) continue; // la finestra della fuga è un buco vero
    const out = (ax === 'x' ? (c < 12 ? X0 - .16 : X1 + .16) : (c < 8 ? Z0 - .16 : Z1 + .16));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ map: winT, color: 0xffffff }));
    if (ax === 'x') { m.rotation.y = c < 12 ? -PI / 2 : PI / 2; m.position.set(out, LV_Y[lv] + 1.55, p); } else { m.rotation.y = c < 8 ? PI : 0; m.position.set(p, LV_Y[lv] + 1.55, out); }
    G.add(m); EXT.winGlow.push(m);
  }
  // cornici di glassa, persiane di caramella, spigoli a colonna di zucchero
  { const fr = [], sh = [];
    for (const w of EXT.winGlow) {
      const mk = (wx, hy, ox, oy, arr) => { const g = new THREE.BoxGeometry(wx, hy, .12); g.translate(ox, oy, .03); g.rotateY(w.rotation.y); g.translate(w.position.x, w.position.y, w.position.z); arr.push(g); };
      mk(1.45, .14, 0, .76, fr); mk(1.6, .16, 0, -.78, fr); mk(.13, 1.6, -.67, 0, fr); mk(.13, 1.6, .67, 0, fr);
      mk(.55, 1.5, -1.0, 0, sh); mk(.55, 1.5, 1.0, 0, sh);
    }
    for (const x of [X0 - .1, X1 + .1]) for (const z of [Z0 - .1, Z1 + .1]) { const g = new THREE.CylinderGeometry(.22, .22, TOP, 10); g.translate(x, TOP / 2, z); fr.push(g); }
    const dfr = (wx, hy, ox, oy) => { const g = new THREE.BoxGeometry(wx, hy, .16); g.translate(dp + ox, oy, Z1 + .2); fr.push(g); };
    dfr(1.5, .2, 0, 2.3); dfr(.18, 2.3, -.7, 1.15); dfr(.18, 2.3, .7, 1.15);
    const clean = a => a.map(g => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); return g; });
    G.add(new THREE.Mesh(mergeGeometries(clean(fr)), icing));
    const shM = new THREE.MeshLambertMaterial({ color: 0x8a1828, emissive: 0x200408 });
    G.add(new THREE.Mesh(mergeGeometries(clean(sh)), shM)); }
  // --- bosco: pini neri e alberi morti, a corona ---
  const pine = [], dead = [];
  const cone = new THREE.ConeGeometry(1, 1, 7), trunk = new THREE.CylinderGeometry(.12, .2, 1, 5);
  const dm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const trees = [];
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * PI * 2, r = 16 + Math.pow(Math.random(), .6) * 85, x = 12 + Math.cos(a) * r * 1.2, z = 8 + Math.sin(a) * r;
    if (Math.abs(x - 11.5) < 3.2 && z > 16 && z < 70) continue; // sentiero
    if (x > -6 && x < 30 && z > -7 && z < 23) continue;
    trees.push([x, z, 5 + Math.random() * 9, Math.random() < .25]);
  }
  const pineM = new THREE.InstancedMesh(cone, lam(0x0a140e), trees.filter(t => !t[3]).length * 3);
  const trunkM = new THREE.InstancedMesh(trunk, lam(0x1a120c), trees.length);
  let pi = 0, ti = 0;
  for (const [x, z, h, isDead] of trees) {
    pos.set(x, h * (isDead ? .5 : .2), z); q.setFromEuler(new THREE.Euler((Math.random() - .5) * .1, 0, (Math.random() - .5) * .1)); sc.set(isDead ? 1.3 : 1, isDead ? h : h * .4, isDead ? 1.3 : 1);
    trunkM.setMatrixAt(ti++, dm.compose(pos, q, sc));
    if (!isDead) for (let k = 0; k < 3; k++) { const w = (1.9 - k * .45) * h / 9; pos.set(x, h * (.3 + k * .22), z); sc.set(w * 1.6, h * .38, w * 1.6); pineM.setMatrixAt(pi++, dm.compose(pos, q, sc)); }
    else for (let k = 0; k < 4; k++) { const b = new THREE.CylinderGeometry(.03, .08, h * .35, 4); b.translate(0, h * .17, 0); b.rotateZ((Math.random() - .5) * 1.8); b.rotateY(Math.random() * 6); b.translate(x, h * (.45 + Math.random() * .4), z); dead.push(b); }
  }
  pineM.count = pi; trunkM.count = ti; G.add(pineM, trunkM);
  // modelli veri vicino alla radura: alberi morti, ceppi, rocce col muschio
  const _bb = new THREE.Box3();
  const real = (id, x, z, fit, ry = Math.random() * PI * 2) => { const src = H.props[id]; if (!src) return; const m = src.clone(); _bb.setFromObject(src); const k = fit / Math.max(_bb.max.x - _bb.min.x, _bb.max.y - _bb.min.y, _bb.max.z - _bb.min.z, .01); m.scale.setScalar(k); m.rotation.y = ry; m.position.set(x, -_bb.min.y * k - .05, z); G.add(m); };
  const ring = (n, r0, r1, f) => { for (let i = 0, t = 0; i < n && t < n * 20; t++) { const a = Math.random() * PI * 2, r = r0 + Math.random() * (r1 - r0), x = 12 + Math.cos(a) * r * 1.15, z = 8 + Math.sin(a) * r; if (Math.abs(x - 11.5) < 2.6 && z > 15) continue; if (x > -2 && x < 26 && z > -3 && z < 19) continue; f(x, z); i++; } };
  ring(8, 15, 28, (x, z) => real(Math.random() < .5 ? 'dead_tree_trunk' : 'dead_tree_trunk_02', x, z, 3 + Math.random() * 2)); // tronchi caduti
  ring(10, 13, 26, (x, z) => real('tree_stump_01', x, z, .7 + Math.random() * .4));
  ring(14, 12, 28, (x, z) => real(Math.random() < .5 ? 'rock_moss_set_01' : 'rock_moss_set_02', x, z, 1 + Math.random() * 1.2));
  for (const [x, z, f] of [[6.2, 26, 3.5], [17.5, 31, 4]]) real('dead_tree_trunk', x, z, f, Math.random() * PI);
  if (dead.length) G.add(new THREE.Mesh(mergeGeometries(dead), lam(0x1a120c)));
  // --- cielo: cupola sfumata (blu notte all'orizzonte, nero in alto) così la sagoma della casa si legge ---
  { const g = new THREE.SphereGeometry(220, 24, 12), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = Math.max(0, p.getY(i) / 220), c = new THREE.Color(0x1c2640).lerp(new THREE.Color(0x020308), Math.pow(k, .5)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(12, 0, 8); sky.renderOrder = -1; G.add(sky); }
  // pozze di luce calda sotto le finestre e davanti alla porta
  { const lt = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    const lm = new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (const w of EXT.winGlow) { if (w.position.y > 3) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), lm); m.rotation.x = -PI / 2; const nx = Math.round(Math.sin(w.rotation.y)), nz = Math.round(Math.cos(w.rotation.y)); m.position.set(w.position.x + nx * 1.4, .03, w.position.z + nz * 1.4); G.add(m); }
    const pd = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), lm); pd.rotation.x = -PI / 2; pd.position.set(dp, .03, Z1 + 2); G.add(pd);
    // lanterna sopra la porta
    const lan = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd090 })); lan.position.set(dp, 2.6, Z1 + .4); G.add(lan);
    if (H.props.wooden_lantern_01) { const L = H.props.wooden_lantern_01.clone(); const bb = new THREE.Box3().setFromObject(H.props.wooden_lantern_01); const k = .45 / Math.max(bb.max.y - bb.min.y, .01); L.scale.setScalar(k); L.position.set(dp, 2.6 - (bb.min.y + bb.max.y) / 2 * k, Z1 + .4); G.add(L); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, color: 0xffd090, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(2.4); halo.position.copy(lan.position); G.add(halo); EXT.porch = lan.position.clone(); }
  // --- cielo: luna con alone, stelle ---
  const moonT = canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(.18, 'rgba(240,235,220,1)'); g.addColorStop(.22, 'rgba(160,170,200,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(150,140,130,.35)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w / 2 + (Math.random() - .5) * 36, h / 2 + (Math.random() - .5) * 36, 3 + Math.random() * 8, 0, 7); x.fill(); } });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonT, fog: false, depthWrite: false, transparent: true })); moon.scale.setScalar(55); moon.position.set(-60, 70, -120); G.add(moon); EXT.moon = moon;
  const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = Math.random() * PI * 2, e = .15 + Math.random() * 1.2, r = 180; sp.set([12 + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, 8 + Math.sin(a) * Math.cos(e) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  G.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xb8c0d8, size: .9, sizeAttenuation: true, fog: false })));
  // --- fumo dal camino ---
  const smokeT = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(200,190,200,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: .5 })); s.userData.t = i / 16 * 6; G.add(s); EXT.smoke.push(s); }
  // --- pioggia (segmenti che cadono attorno alla camera) ---
  const N = 1400, rp = new Float32Array(N * 6);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  EXT.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x8090a8, transparent: true, opacity: .35, fog: false })); EXT.rain.frustumCulled = false; G.add(EXT.rain);
  EXT.rainP = Array.from({ length: N }, () => [Math.random() * 40 - 20, Math.random() * 25, Math.random() * 40 - 20]);
  G.visible = false;
  return G;
}

export function extShow(on) { EXT.visible = on; if (EXT.group) EXT.group.visible = on; const bk = H.doors.d_front && H.doors.d_front.bk; if (bk) bk.visible = !on; }

export function updExterior(dt, cam) {
  if (!EXT.visible) return;
  EXT.t += dt;
  for (const s of EXT.smoke) {
    s.userData.t += dt; const k = (s.userData.t % 6) / 6, c = EXT.chimney;
    s.position.set(c.x + k * 3 + Math.sin(k * 9 + s.id) * .4, c.y + k * 9, c.z - k * 1.5); s.scale.setScalar(1 + k * 5); s.material.opacity = .45 * (1 - k);
  }
  for (const w of EXT.winGlow) w.material.color.setScalar(.75 + Math.sin(EXT.t * 7 + w.id) * .08 + Math.random() * .05);
  const a = EXT.rain.geometry.attributes.position.array, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
  EXT.rainP.forEach((p, i) => {
    p[1] -= dt * 22; if (p[1] < -2) { p[1] += 25; p[0] = Math.random() * 40 - 20; p[2] = Math.random() * 40 - 20; }
    const x = cx + p[0], y = cy - 6 + p[1], z = cz + p[2];
    a.set([x, y, z, x + .05, y + .7, z], i * 6);
  });
  EXT.rain.geometry.attributes.position.needsUpdate = true;
}
