// CHECK-OUT — "cervello della casa": pianta, costruzione, porte, nascondigli, collisioni, visuale, navigazione.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LV_Y = [0, 3.2, -3.4]; // 2 = cantina, sotto la cucina
export const WALL_H = [3.0, 2.9, 2.6];
export const DOOR_W = 1.0, DOOR_H = 2.15;
export const STAIR = { x0: 12.5, x1: 14, zBot: 10, zTop: 3 };   // sale verso nord (z decrescente)

// ---------- PIANTA ----------
export const ROOMS = [
  { id:'cucina',  name:'Cucina',               lv:0, r:[0,0,8,7],    floor:'ph_old_wood_floor',   wall:'ph_worn_plaster_wall',    tint:0xc8b8a0 },
  { id:'pranzo',  name:'Sala da pranzo',       lv:0, r:[0,7,8,16],   floor:'ph_old_wooden_floor_02', wall:'ph_peeling_painted_wall', tint:0xc0a8a0 },
  { id:'atrio',   name:'Ingresso',             lv:0, r:[8,0,14,16],  floor:'ph_old_wood_floor',   wall:'ph_damaged_plaster',    tint:0xb8a898 },
  { id:'salotto', name:'Salotto',              lv:0, r:[14,8,24,16], floor:'ph_old_wooden_floor_02', wall:'ph_decrepit_wallpaper',      tint:0xb8b0a0 },
  { id:'dispensa',name:'Dispensa',             lv:0, r:[14,0,19,8],  floor:'ph_dirty_tiles',   wall:'ph_worn_mossy_plasterwall',    tint:0xb0a890 },
  { id:'lab',     name:'Laboratorio',          lv:0, r:[19,0,24,8],  floor:'ph_dirty_tiles',   wall:'ph_rough_plaster_03',      tint:0xa8a090 },
  { id:'corr',    name:'Corridoio',            lv:1, r:[8,0,14,16],  floor:'ph_old_wood_floor', wall:'ph_decrepit_wallpaper', tint:0xa8a098 },
  { id:'cameretta',name:'Cameretta',           lv:1, r:[0,0,8,8],    floor:'ph_wood_floor_worn', wall:'ph_peeling_painted_wall',      tint:0xd0c0b8 },
  { id:'giochi',  name:'Stanza dei giocattoli',lv:1, r:[0,8,8,16],   floor:'ph_wood_floor_worn', wall:'ph_distressed_painted_planks', tint:0xb8b0a8 },
  { id:'bagno',   name:'Bagno',                lv:1, r:[14,0,19,8],  floor:'ph_dirty_tiles',   wall:'ph_interior_tiles',     tint:0xa89c80 },
  { id:'soffitta',name:'Ripostiglio',          lv:1, r:[19,0,24,8],  floor:'ph_weathered_planks', wall:'ph_weathered_planks',    tint:0xa09080 },
  { id:'cantina', name:'Cantina',              lv:2, r:[0,0,8,8],    floor:'ph_dirt_floor', wall:'ph_old_stone_wall', tint:0x8a7a68 },
  { id:'ossario', name:'Ossario',              lv:2, r:[8,0,13,8],   floor:'ph_dirt_floor', wall:'ph_mossy_stone_wall', tint:0x7a7062 },
  { id:'tana',    name:'Camera della strega',  lv:1, r:[14,8,24,16], floor:'ph_old_wooden_floor_02',   wall:'ph_worn_cracked_plaster', tint:0x9a6a62 },
];
export const DOORS = [
  { id:'d_cuc',   lv:0, a:'x', c:8,  p:3.5,  rooms:['cucina','atrio'] },
  { id:'d_pra',   lv:0, a:'x', c:8,  p:12,   rooms:['pranzo','atrio'] },
  { id:'d_cucpra',lv:0, a:'z', c:7,  p:4,    rooms:['cucina','pranzo'] },
  { id:'d_sal',   lv:0, a:'x', c:14, p:13,   rooms:['salotto','atrio'] },
  { id:'d_disp',  lv:0, a:'x', c:14, p:1.5,  rooms:['dispensa','atrio'] },
  { id:'d_lab',   lv:0, a:'z', c:8,  p:21.5, rooms:['lab','salotto'] },
  { id:'d_labdis',lv:0, a:'x', c:19, p:5,    rooms:['lab','dispensa'] },
  { id:'d_front', lv:0, a:'z', c:16, p:11,   rooms:['atrio',null], locked:true, ext:true, name:'Porta di pan di zenzero', big:true },
  { id:'d_c1',    lv:1, a:'x', c:8,  p:4,    rooms:['cameretta','corr'] },
  { id:'d_c2',    lv:1, a:'x', c:8,  p:12,   rooms:['giochi','corr'] },
  { id:'d_c1c2',  lv:1, a:'z', c:8,  p:5.5,  rooms:['cameretta','giochi'] },
  { id:'d_b1',    lv:1, a:'x', c:14, p:1.5,  rooms:['bagno','corr'] },
  { id:'d_tana',  lv:1, a:'x', c:14, p:13,   rooms:['tana','corr'] },
  { id:'d_c3',    lv:1, a:'x', c:19, p:5,    rooms:['soffitta','bagno'] },
  { id:'d_oss',   lv:2, a:'x', c:8,  p:2.2,  rooms:['cantina','ossario'] },
  { id:'d_tanac3',lv:1, a:'z', c:8,  p:21.5, rooms:['tana','soffitta'] },
];
// muri extra (scale): [lv, a, c, from, to, basso]
const EXTRA = [
  [0,'x',12.5, 3,10, false], [0,'z',3, 12.5,14, false],
  [1,'x',12.5, 3,10, true],  [1,'z',10, 12.5,14, true],
];
// finestre: [lv, a, c, p, lato verso cui guarda la stanza(+1/-1)]
export const WINDOWS = [
  [0,'x',0,11.5,1],[0,'z',0,4,1],[0,'z',16,4,-1],[0,'z',16,19,-1],[0,'x',24,12,-1],[0,'z',0,16.5,1],
  [1,'x',0,4,1],[1,'x',0,12,1],[1,'z',0,21.5,1],[1,'z',16,19,-1],[1,'x',24,12,-1],[1,'z',16,3.5,-1],[1,'z',0,11,1],
];

export const stairY = z => Math.min(1, Math.max(0, (STAIR.zBot - z) / (STAIR.zBot - STAIR.zTop))) * LV_Y[1];
export const inStair = (x, z) => x > STAIR.x0 && x < STAIR.x1 && z > STAIR.zTop - .25 && z < STAIR.zBot + .25;
export const levelOf = y => y > 1.6 ? 1 : y < -1.6 ? 2 : 0;
// la botola in cucina: si forza una volta col piede di porco, poi resta aperta (anche per lei)
export const HATCH = { x: 2.7, z: 5.3, locked: true, open: 0 };

export const H = { rooms:{}, doors:{}, boxes:[[],[],[]], hides:[], its:[], grids:[], nav:null, group:null, lamps:[], windows:[], props:{}, cull:[], lvMeshes:[[],[],[]] };
// visibilità per piano e distanza (il telefono non deve disegnare tutta la casa)
export function cullAdd(o, lv, x, z, r = 0) { H.cull.push({ o, lv, x, z, r }); }
export function cullUpdate(px, pz, plv, onStair) {
  if (px > STAIR.x0 - 5.5 && px < STAIR.x1 + .2 && pz > -.1 && pz < 16.1) onStair = true; // dal vano scala si vede l'altro piano
  const R2 = 13 * 13;
  for (const c of H.cull) { const d2 = (c.x - px) ** 2 + (c.z - pz) ** 2; c.o.visible = (c.lv === plv || onStair) && d2 < R2 + c.r * c.r * 4; }
  if (plv === 2) onStair = false;
  for (const c of H.cull) if (c.lv === 2 || plv === 2) c.o.visible = c.lv === plv && (c.x - px) ** 2 + (c.z - pz) ** 2 < R2 + c.r * c.r * 4;
  for (let l = 0; l < 3; l++) for (const m of H.lvMeshes[l]) m.visible = l === plv || (onStair && l < 2);
}

// ---------- TEXTURE / MATERIALI ----------
const TL = new THREE.TextureLoader();
const MATS = {};
export function texMat(name, rep = 1, tint = 0xffffff, opts = {}) {
  const k = name + rep + tint + (opts.vc ? 'v' : '');
  if (MATS[k]) return MATS[k];
  const t = TL.load(`tex/${name}_col.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return MATS[k] = new THREE.MeshLambertMaterial({ map: t, color: tint, vertexColors: !!opts.vc });
}

// quad con colori per vertice (finta occlusione ai bordi) — righe di altezza
function wallQuad(ax, c, a0, a1, y0, h, normalSign, push) {
  const rows = [0, .35, h - .3, h].filter((v, i, ar) => v <= h && (i === 0 || v > ar[i - 1]));
  const shade = y => y < .35 ? .55 + .45 * (y / .35) : y > h - .3 ? .7 + .3 * ((h - y) / .3) : 1;
  const pos = [], uv = [], col = [], idx = [];
  const off = c + normalSign * .1;
  for (let i = 0; i < rows.length; i++) for (let j = 0; j < 2; j++) {
    const a = j ? a1 : a0, y = rows[i];
    if (ax === 'x') pos.push(off, y0 + y, a); else pos.push(a, y0 + y, off);
    uv.push(a / 1.6, y / 1.6); const s = shade(y); col.push(s, s, s);
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const b = i * 2;
    // orientamento: la normale deve puntare verso normalSign sull'asse
    const flip = (ax === 'x') ? normalSign > 0 : normalSign < 0;
    if (!flip) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); push(g);
}
function flatQuad(x0, z0, x1, z1, y, up, rep = 2) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / rep, p.getZ(i) / rep);
  const col = new Float32Array(p.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// sottrae intervalli
function subtract(iv, holes) {
  let out = [iv];
  for (const [h0, h1] of holes) {
    const n = [];
    for (const [a, b] of out) { if (h1 <= a || h0 >= b) n.push([a, b]); else { if (h0 > a) n.push([a, h0]); if (h1 < b) n.push([h1, b]); } }
    out = n;
  }
  return out.filter(([a, b]) => b - a > .02);
}
function union(ivs) {
  ivs.sort((a, b) => a[0] - b[0]); const out = [];
  for (const iv of ivs) { const l = out[out.length - 1]; if (l && iv[0] <= l[1] + .001) l[1] = Math.max(l[1], iv[1]); else out.push([...iv]); }
  return out;
}

// ---------- GRIGLIA (visuale, spazio libero) ----------
const CELL = .2, GW = 120, GH = 80;
function gridNew() { return { w: new Uint8Array(GW * GH), d: new Int16Array(GW * GH).fill(-1) }; }
function gridMarkBox(g, x0, z0, x1, z1, v, door = -1) {
  const i0 = Math.max(0, Math.floor(x0 / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - 1e-4) / CELL));
  const j0 = Math.max(0, Math.floor(z0 / CELL)), j1 = Math.min(GH - 1, Math.floor((z1 - 1e-4) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * GW + i; if (door >= 0) g.d[k] = door; else g.w[k] = Math.max(g.w[k], v); }
}
const DOORLIST = [];
// v: 1 muro (blocca vista), 2 mobile alto (blocca vista), 3 mobile basso (non blocca vista)
export function losClear(lv, x0, z0, x1, z1, lowOk = true) {
  const g = H.grids[lv]; if (!g) return true;
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / .12));
  for (let s = 1; s < n; s++) {
    const x = x0 + dx * s / n, z = z0 + dz * s / n;
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL); if (i < 0 || j < 0 || i >= GW || j >= GH) return false;
    const k = j * GW + i, w = g.w[k];
    if (w === 1 || w === 2 || (w === 3 && !lowOk)) return false;
    const d = g.d[k]; if (d >= 0 && DOORLIST[d].open < .5) return false;
  }
  return true;
}
export function freeAt(lv, x, z, r = .3) {
  const g = H.grids[lv]; if (!g) return true;
  for (let a = 0; a < 8; a++) {
    const px = x + Math.cos(a * .785) * r, pz = z + Math.sin(a * .785) * r;
    const i = Math.floor(px / CELL), j = Math.floor(pz / CELL); if (i < 0 || j < 0 || i >= GW || j >= GH) return false;
    if (g.w[j * GW + i]) return false;
  }
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL); return !g.w[j * GW + i];
}

export function roomAt(x, z, lv) {
  for (const r of ROOMS) if (r.lv === lv && x >= r.r[0] && x <= r.r[2] && z >= r.r[1] && z <= r.r[3]) return r;
  return null;
}

// ---------- COLLISIONI ----------
// spinge un cerchio fuori da muri, porte chiuse e mobili. Restituisce true se ha toccato qualcosa.
export function collide(p, lv, r) {
  let hit = false;
  for (let it = 0; it < 2; it++) {
    for (const b of H.boxes[lv]) {
      if (b.door && b.door.open > .15) continue;
      const cx = Math.max(b[0], Math.min(p.x, b[2])), cz = Math.max(b[1], Math.min(p.z, b[3]));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        hit = true;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
        else { // centro dentro il box: esci dal lato più vicino
          const l = p.x - b[0], rr = b[2] - p.x, t = p.z - b[1], bb = b[3] - p.z, m = Math.min(l, rr, t, bb);
          if (m === l) p.x = b[0] - r; else if (m === rr) p.x = b[2] + r; else if (m === t) p.z = b[1] - r; else p.z = b[3] + r;
        }
      }
    }
  }
  return hit;
}

// ---------- MODELLI ----------
const GL = new GLTFLoader();
export function loadProps(ids, onProg) {
  let done = 0;
  return Promise.all(ids.map(id => new Promise(res => GL.load(`models/ph/${id}/model.json`, g => {
    g.scene.traverse(o => {
      if (o.isMesh) {
        const m = o.material;
        o.material = new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color || 0xffffff, transparent: m.transparent, alphaTest: m.alphaTest || 0, side: m.side });
        if (o.material.map) o.material.map.anisotropy = 2;
        m.dispose();
      }
    });
    H.props[id] = g.scene; done++; onProg && onProg(done / ids.length); res();
  }, undefined, () => { done++; onProg && onProg(done / ids.length); res(); }))));
}
const _b = new THREE.Box3();
// mette un oggetto con l'ingombro centrato in (x,z), a terra. coll: 0 niente, 2 alto, 3 basso
export function collBox(lv, x0, z0, x1, z1, v = 3) { H.boxes[lv].push([x0, z0, x1, z1]); gridMarkBox(H.grids[lv], x0, z0, x1, z1, v); }
export function place(id, x, z, lv, rot = 0, o = {}) {
  const src = H.props[id]; if (!src) return null;
  const m = src.clone(); m.rotation.y = rot; if (o.s) m.scale.setScalar(o.s);
  if (o.fit) { _b.setFromObject(src); m.scale.setScalar(o.fit / Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z, .001)); } // dimensione voluta in metri
  m.updateMatrixWorld(true); _b.setFromObject(m);
  m.position.set(x - (_b.min.x + _b.max.x) / 2, LV_Y[lv] + (o.y || 0) - _b.min.y, z - (_b.min.z + _b.max.z) / 2);
  H.group.add(m); m.updateMatrixWorld(true);
  m.traverse(c => { if (c.isMesh) c.matrixAutoUpdate = false; });
  m.matrixAutoUpdate = false;
  _b.setFromObject(m);
  const coll = o.coll === undefined ? 3 : o.coll;
  if (coll) {
    const pad = o.pad || 0, bx = [_b.min.x - pad, _b.min.z - pad, _b.max.x + pad, _b.max.z + pad];
    H.boxes[lv].push(bx); gridMarkBox(H.grids[lv], ...bx, coll);
  }
  m.userData.box = _b.clone(); m.userData.lv = lv;
  cullAdd(m, lv, (_b.min.x + _b.max.x) / 2, (_b.min.z + _b.max.z) / 2, Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z) / 2);
  return m;
}

// ---------- COSTRUZIONE ----------
export function build(scene) {
  H.group = new THREE.Group(); scene.add(H.group);
  H.grids = [gridNew(), gridNew(), gridNew()];
  for (const r of ROOMS) H.rooms[r.id] = r;
  DOORS.forEach((d, i) => { d.i = i; d.open = 0; d.target = 0; d.leaf = null; H.doors[d.id] = d; DOORLIST[i] = d; });

  const geo = {}; // chiave materiale -> lista geometrie
  let LVK = 0; const push = k => g => (geo[LVK + '|' + k] = geo[LVK + '|' + k] || []).push(g);

  for (let lv = 0; lv < 3; lv++) {
    LVK = lv;
    const y0 = LV_Y[lv], h = WALL_H[lv];
    const doorsLv = DOORS.filter(d => d.lv === lv);
    // --- muri visivi per stanza (solo faccia interna) ---
    for (const r of ROOMS.filter(r => r.lv === lv)) {
      const [x0, z0, x1, z1] = r.r, wk = `w:${r.wall}:${r.tint}`;
      const sides = [['x', x0, z0, z1, 1], ['x', x1, z0, z1, -1], ['z', z0, x0, x1, 1], ['z', z1, x0, x1, -1]];
      for (const [ax, c, a0, a1, ns] of sides) {
        const holes = doorsLv.filter(d => d.a === ax && Math.abs(d.c - c) < .01).map(d => [d.p - DOOR_W / 2, d.p + DOOR_W / 2]);
        for (const [s0, s1] of subtract([a0 + .1, a1 - .1], holes)) wallQuad(ax, c, s0, s1, y0, h, ns, push(wk));
        // fascia sopra il soffitto fino al solaio di sopra: niente fessure viste dalle scale
        if (lv === 0) wallQuad(ax, c, a0 + .1, a1 - .1, y0 + h - .01, LV_Y[1] - LV_Y[0] - h + .05, ns, push(wk));
        for (const [h0, h1] of holes) { // architrave
          if (h0 < a0 || h1 > a1) continue;
          const g = new THREE.PlaneGeometry(h1 - h0, h - DOOR_H);
          if (ax === 'x') { g.rotateY(ns > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(c + ns * .1, y0 + DOOR_H + (h - DOOR_H) / 2, (h0 + h1) / 2); }
          else { g.rotateY(ns > 0 ? 0 : Math.PI); g.translate((h0 + h1) / 2, y0 + DOOR_H + (h - DOOR_H) / 2, c + ns * .1); }
          const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (h1 - h0) / 1.6, uv.getY(i) * (h - DOOR_H) / 1.6);
          g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(.9), 3)); push(wk)(g);
        }
      }
      // pavimento / soffitto (buco della scala)
      const hole = (r.id === 'corr' || r.id === 'atrio') ? [STAIR.x0, STAIR.zTop, STAIR.x1, STAIR.zBot] : null;
      const parts = hole ? [[x0, z0, hole[0], z1], [hole[2], z0, x1, z1], [hole[0], z0, hole[2], hole[1]], [hole[0], hole[3], hole[2], z1]] : [[x0, z0, x1, z1]];
      for (const [a, b, c, d] of parts) {
        if (c - a < .01 || d - b < .01) continue;
        if (r.id !== 'corr' || true) push(`f:${r.floor}`)(flatQuad(a, b, c, d, y0, true, 2));
      }
      const cparts = (r.id === 'atrio') ? parts : [[x0, z0, x1, z1]];
      for (const [a, b, c, d] of cparts) if (c - a > .01 && d - b > .01) push('c:ph_rough_plaster_03')(flatQuad(a, b, c, d, y0 + h, false, 2.5));
      // battiscopa
      for (const [ax, c, a0, a1, ns] of sides) {
        const holes = doorsLv.filter(d => d.a === ax && Math.abs(d.c - c) < .01).map(d => [d.p - DOOR_W / 2 - .06, d.p + DOOR_W / 2 + .06]);
        for (const [s0, s1] of subtract([a0 + .1, a1 - .1], holes)) {
          const g = new THREE.BoxGeometry(ax === 'x' ? .03 : s1 - s0, .14, ax === 'x' ? s1 - s0 : .03);
          if (ax === 'x') g.translate(c + ns * .115, y0 + .07, (s0 + s1) / 2); else g.translate((s0 + s1) / 2, y0 + .07, c + ns * .115);
          g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.8), 3)); push('t:ph_weathered_planks')(g);
        }
      }
    }
    // --- collisioni muri: unione dei bordi di tutte le stanze per linea ---
    const lines = {};
    for (const r of ROOMS.filter(r => r.lv === lv)) {
      const [x0, z0, x1, z1] = r.r;
      (lines['x' + x0] = lines['x' + x0] || []).push([z0, z1]); (lines['x' + x1] = lines['x' + x1] || []).push([z0, z1]);
      (lines['z' + z0] = lines['z' + z0] || []).push([x0, x1]); (lines['z' + z1] = lines['z' + z1] || []).push([x0, x1]);
    }
    for (const k in lines) {
      const ax = k[0], c = +k.slice(1);
      const holes = doorsLv.filter(d => d.a === ax && Math.abs(d.c - c) < .01).map(d => [d.p - DOOR_W / 2, d.p + DOOR_W / 2]);
      for (const [a, b] of union(lines[k])) {
        for (const [s0, s1] of subtract([a, b], holes)) {
          const bx = ax === 'x' ? [c - .12, s0 - .12, c + .12, s1 + .12] : [s0 - .12, c - .12, s1 + .12, c + .12];
          H.boxes[lv].push(bx); gridMarkBox(H.grids[lv], ...bx, 1);
        }
      }
    }
    // --- scala / ringhiere ---
    for (const [l, ax, c, a0, a1, low] of EXTRA.filter(e => e[0] === lv)) {
      const bx = ax === 'x' ? [c - .08, a0 - .08, c + .08, a1 + .08] : [a0 - .08, c - .08, a1 + .08, c + .08];
      H.boxes[lv].push(bx); gridMarkBox(H.grids[lv], ...bx, low ? 3 : 1);
      const hh = low ? 1.0 : (lv === 0 ? LV_Y[1] + .03 : h), g = new THREE.BoxGeometry(ax === 'x' ? .16 : a1 - a0, hh, ax === 'x' ? a1 - a0 : .16);
      if (ax === 'x') g.translate(c, y0 + hh / 2, (a0 + a1) / 2); else g.translate((a0 + a1) / 2, y0 + hh / 2, c);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(a1 - a0, 1) / 1.6, uv.getY(i) * hh / 1.6);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.85), 3));
      push(low ? 't:ph_weathered_planks' : 'w:ph_damaged_plaster:12101784')(g);
    }
    // porte nella griglia
    for (const d of doorsLv) {
      const bx = d.a === 'x' ? [d.c - .12, d.p - DOOR_W / 2, d.c + .12, d.p + DOOR_W / 2] : [d.p - DOOR_W / 2, d.c - .12, d.p + DOOR_W / 2, d.c + .12];
      gridMarkBox(H.grids[lv], ...bx, 0, d.i);
      const b = [...bx]; b.door = d; H.boxes[lv].push(b); d.box = b;
    }
  }
  // vano scala: chiude il bordo del solaio (niente buchi)
  LVK = 1;
  {
    const yA = LV_Y[0] + WALL_H[0] - .02, yB = LV_Y[1] + .02, hh = yB - yA, gs = [];
    const add = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, hh, d); g.translate(x, yA + hh / 2, z); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.8), 3)); gs.push(g); };
    add(.04, STAIR.zBot - STAIR.zTop, STAIR.x0, (STAIR.zBot + STAIR.zTop) / 2);
    add(STAIR.x1 - STAIR.x0, .04, (STAIR.x0 + STAIR.x1) / 2, STAIR.zBot);
    add(STAIR.x1 - STAIR.x0 + .1, .3, (STAIR.x0 + STAIR.x1) / 2, STAIR.zTop - .05);
    push('w:ph_damaged_plaster:12101784')(mergeGeometries(gs));
  }
  // gradini
  LVK = 0;
  {
    const n = 16, run = (STAIR.zBot - STAIR.zTop) / n, rise = LV_Y[1] / n, gs = [];
    for (let i = 0; i < n; i++) {
      const g = new THREE.BoxGeometry(STAIR.x1 - STAIR.x0 - .05, rise * (i + 1), run);
      g.translate((STAIR.x0 + STAIR.x1) / 2, rise * (i + 1) / 2, STAIR.zBot - run * (i + .5));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(i % 2 ? .85 : .75), 3));
      gs.push(g);
    }
    push('s:ph_old_wood_floor')(mergeGeometries(gs));
    // corrimano
    const rail = new THREE.CylinderGeometry(.03, .03, Math.hypot(STAIR.zBot - STAIR.zTop, LV_Y[1]), 6);
    rail.rotateX(Math.atan2(STAIR.zBot - STAIR.zTop, LV_Y[1])); rail.translate(STAIR.x1 - .14, LV_Y[1] / 2 + .9, (STAIR.zBot + STAIR.zTop) / 2);
    rail.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rail.attributes.position.count * 3).fill(.6), 3));
    push('s:ph_old_wood_floor')(rail);
  }
  // unisci per materiale
  for (const kk in geo) {
    const [lvs, k] = kk.split('|'); const lvk = +lvs;
    const [kind, name, tint] = k.split(':');
    const rep = 1;
    const mat = texMat(name, rep, kind === 'w' ? +tint : kind === 'c' ? 0x8a8070 : kind === 't' ? 0xffffff : 0xffffff, { vc: true });
    const mesh = new THREE.Mesh(mergeGeometries(geo[kk]), mat);
    mesh.matrixAutoUpdate = false; H.group.add(mesh);
    if (!k.startsWith('s:')) H.lvMeshes[lvk].push(mesh);
  }
  buildDoors(); buildWindows();
}

// ---------- PORTE ----------
function buildDoors() {
  const wood = texMat('ph_weathered_planks', 1, 0xb89a80), metal = new THREE.MeshLambertMaterial({ color: 0x5a5e60 });
  const brass = new THREE.MeshLambertMaterial({ color: 0xb08a3a, emissive: 0x2a1e08 });
  const frameM = texMat('ph_old_wood_floor', 1, 0x9a8a78);
  for (const d of DOORS) {
    const y0 = LV_Y[d.lv];
    const pivot = new THREE.Group();
    // cardine sul lato "basso" del varco
    const hx = d.a === 'x' ? d.c : d.p - DOOR_W / 2 + .03, hz = d.a === 'x' ? d.p - DOOR_W / 2 + .03 : d.c;
    pivot.position.set(hx, y0, hz);
    const leafG = new THREE.BoxGeometry(DOOR_W - .06, DOOR_H - .03, .05);
    const uv = leafG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .8, uv.getY(i) * 1.6);
    const leaf = new THREE.Mesh(leafG, d.metal ? metal : wood);
    leaf.position.set((DOOR_W - .06) / 2, DOOR_H / 2, 0);
    // pannelli in rilievo
    if (!d.metal) for (const py of [.55, 1.45]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, .07), frameM); p.position.set(0, py - DOOR_H / 2, 0); leaf.add(p); }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), brass); knob.position.set(DOOR_W / 2 - .14, -.1, .05); leaf.add(knob);
    const knob2 = knob.clone(); knob2.position.z = -.05; leaf.add(knob2);
    pivot.add(leaf);
    pivot.rotation.y = d.a === 'x' ? -Math.PI / 2 : 0;
    d.base = pivot.rotation.y; d.leaf = leaf; d.pivot = pivot; leaf.userData.it = { kind: 'door', door: d };
    H.group.add(pivot); H.its.push(leaf); cullAdd(pivot, d.lv, hx, hz, 1);
    if (d.ext) { // fuori: notte nel bosco (niente vuoto dagli spiragli)
      const bk = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W + .4, DOOR_H + .3), new THREE.MeshBasicMaterial({ color: 0x05040a }));
      const out = d.rooms[0] && H.rooms[d.rooms[0]] ? (d.a === 'x' ? Math.sign(d.c - (H.rooms[d.rooms[0]].r[0] + H.rooms[d.rooms[0]].r[2]) / 2) : Math.sign(d.c - (H.rooms[d.rooms[0]].r[1] + H.rooms[d.rooms[0]].r[3]) / 2)) : 1;
      if (d.a === 'x') { bk.rotation.y = -out * Math.PI / 2; bk.position.set(d.c + out * .2, y0 + DOOR_H / 2, d.p); } else { bk.rotation.y = out > 0 ? Math.PI : 0; bk.position.set(d.p, y0 + DOOR_H / 2, d.c + out * .2); }
      H.group.add(bk); d.bk = bk;
    }
    // stipiti
    for (const s of [-1, 1]) {
      const j = new THREE.Mesh(new THREE.BoxGeometry(.08, DOOR_H + .08, .3), frameM);
      if (d.a === 'x') { j.rotation.y = Math.PI / 2; j.position.set(d.c, y0 + DOOR_H / 2, d.p + s * (DOOR_W / 2 + .02)); }
      else j.position.set(d.p + s * (DOOR_W / 2 + .02), y0 + DOOR_H / 2, d.c);
      H.group.add(j);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + .14, .1, .3), frameM);
    if (d.a === 'x') { top.rotation.y = Math.PI / 2; top.position.set(d.c, y0 + DOOR_H + .04, d.p); } else top.position.set(d.p, y0 + DOOR_H + .04, d.c);
    H.group.add(top);
  }
}
// verso di apertura: la porta si apre allontanandosi da chi la spinge
export function openDoor(d, fromX, fromZ, v = 1) {
  if (v > 0) {
    const side = d.a === 'x' ? Math.sign(fromX - d.c) : Math.sign(fromZ - d.c);
    d.dir = -side || 1;
  }
  d.target = v;
}
export function updDoors(dt) {
  for (const d of DOORS) {
    if (d.open === d.target) continue;
    const sp = d.speed || 2.2;
    d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * sp);
    const ang = d.open * 1.75 * (d.dir || 1);
    d.pivot.rotation.y = d.base + (d.a === 'x' ? ang : -ang);
  }
}

// ---------- FINESTRE (pioggia che scende) ----------
const winMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uFlash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform float uT, uFlash;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){
      vec3 sky = mix(vec3(.02,.03,.05), vec3(.06,.08,.12), vUv.y);
      // alberi neri in basso
      float tree = step(vUv.y, .22 + .08*sin(vUv.x*13.) + .05*sin(vUv.x*37.+1.));
      sky = mix(sky, vec3(.005,.008,.01), tree);
      // gocce: colonne che SCENDONO (y + t)
      vec2 g = vec2(vUv.x*26., vUv.y*3. + uT*1.6);
      vec2 id = floor(g); float r = h(id.xx + 3.1);
      float y = fract(g.y + r*7.);
      float col = smoothstep(.04,.0,abs(fract(g.x)-.5)) * smoothstep(.0,.3,y) * smoothstep(1.,.75,y) * step(.55,r);
      sky += vec3(.25,.3,.38) * col * .5;
      sky += vec3(.6,.65,.8) * uFlash * (1.-tree*.8);
      gl_FragColor = vec4(sky,1.);
    }`
});
export const WIN = winMat;
function buildWindows() {
  const frameM = texMat('ph_weathered_planks', 1, 0x8a7a68);
  const curtM = new THREE.MeshLambertMaterial({ color: 0x8a2a4a, side: THREE.DoubleSide });
  for (const [lv, ax, c, p, ns] of WINDOWS) {
    const y = LV_Y[lv] + 1.55, w = 1.2, hh = 1.4, off = c + ns * .105;
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), winMat); g.add(glass);
    const bars = [[0, hh / 2 + .04, w + .16, .08], [0, -hh / 2 - .04, w + .16, .1], [-w / 2 - .04, 0, .08, hh], [w / 2 + .04, 0, .08, hh], [0, 0, .05, hh], [0, .1, w, .05]];
    for (const [bx, by, bw, bh] of bars) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .06), frameM); m.position.set(bx, by, .02); g.add(m); }
    // tende ondulate
    for (const s of [-1, 1]) {
      const cg = new THREE.PlaneGeometry(.45, hh + .5, 8, 1), pp = cg.attributes.position;
      for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 22) * .03 + .06);
      cg.computeVertexNormals();
      const cm = new THREE.Mesh(cg, curtM); cm.position.set(s * (w / 2 + .05), .1, 0); g.add(cm);
    }
    if (ax === 'x') { g.rotation.y = ns > 0 ? Math.PI / 2 : -Math.PI / 2; g.position.set(off, y, p); }
    else { g.rotation.y = ns > 0 ? 0 : Math.PI; g.position.set(p, y, off); }
    H.group.add(g); cullAdd(g, lv, ax === 'x' ? off : p, ax === 'x' ? p : off, 1); H.windows.push({ g, glass, lv, ax, c, p, x: ax === 'x' ? off : p, z: ax === 'x' ? p : off });
  }
}

// ---------- LAMPADE (finte: niente luci dinamiche, solo alone) ----------
export function lamp(x, z, lv, kind = 'ceil') {
  const y = kind === 'ceil' ? LV_Y[lv] + WALL_H[lv] - .05 : LV_Y[lv] + 1.9;
  const g = new THREE.Group(); g.position.set(x, y, z);
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  if (kind === 'ceil') {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .5, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); cord.position.y = -.25; g.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.22, .18, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x6a5a3a, side: THREE.DoubleSide, emissive: 0x2a1c08 })); shade.position.y = -.55; g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), bulbM); bulb.position.y = -.6; g.add(bulb);
  } else {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.1, .18, .04), new THREE.MeshLambertMaterial({ color: 0x7a6030 })); g.add(plate);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), bulbM); bulb.position.set(0, .1, .08); g.add(bulb);
  }
  // alone
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffc070, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(kind === 'ceil' ? 1.1 : .8); halo.position.y = kind === 'ceil' ? -.6 : .1; g.add(halo);
  H.group.add(g); cullAdd(g, lv, x, z, .5); H.lamps.push({ g, halo, x, z, lv, y: y - .6, base: halo.material.opacity });
  return g;
}
let _halo;
function haloTex() {
  if (_halo) return _halo;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,220,160,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return _halo = new THREE.CanvasTexture(c);
}

// ---------- NASCONDIGLI ----------
// tipi: armadio (tra le ante), letto (sotto), botte (dal foro del tappo), baule (dalla fessura del coperchio), tenda (dietro tenda o paravento)
// eye: altezza occhi; k: quanto indietro rispetto al centro; lim: quanto puoi girare la testa; out: dove esci
export const HK = {
  armadio: { eye: 1.25, k: .42, lim: .55, out: .9, label: 'Entra nell’armadio' },
  letto: { eye: .28, k: .55, lim: .7, out: 1.0, label: 'Infilati sotto' },
  botte: { eye: .78, k: .05, lim: .5, out: .8, label: 'Entra nella botte' },
  baule: { eye: .42, k: .05, lim: .45, out: .8, label: 'Chiuditi nel baule' },
  tenda: { eye: 1.15, k: 0, lim: .6, out: .75, label: 'Nasconditi dietro' },
};
export function addHide(kind, obj, lv, x, z, faceYaw, name) {
  const h = { kind, lv, x, z, yaw: faceYaw, name, obj, out: null };
  // punto di uscita: davanti al mobile
  const o = (HK[kind] || HK.armadio).out;
  h.out = { x: x - Math.sin(faceYaw) * o, z: z - Math.cos(faceYaw) * o };
  H.hides.push(h);
  obj.traverse(c => { if (c.isMesh) { c.userData.it = { kind: 'hide', hide: h }; H.its.push(c); } });
  return h;
}

// ---------- NAVIGAZIONE ----------
export function buildNav() {
  const N = [], E = [];
  const add = (x, z, lv, tag) => { N.push({ x, z, lv, y: LV_Y[lv], tag, e: [] }); return N.length - 1; };
  const link = (a, b, door = null, stair = false) => { const c = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z) + (stair ? 2 : 0); N[a].e.push({ to: b, c, door, stair }); N[b].e.push({ to: a, c, door, stair }); };
  const byRoom = {};
  for (const r of ROOMS) {
    const [x0, z0, x1, z1] = r.r, list = byRoom[r.id] = [];
    const nx = Math.max(1, Math.round((x1 - x0) / 2.6)), nz = Math.max(1, Math.round((z1 - z0) / 2.6));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      let x = x0 + (i + .5) * (x1 - x0) / nx, z = z0 + (j + .5) * (z1 - z0) / nz;
      if (inStair(x, z) || (x > STAIR.x0 - .4 && x < STAIR.x1 + .4 && z > STAIR.zTop - .4 && z < STAIR.zBot + .4)) continue;
      // cerca un punto libero vicino
      let ok = freeAt(r.lv, x, z, .4);
      for (let t = 0; t < 12 && !ok; t++) { const a = t * .52, rr = .4 + t * .12; const nx2 = x + Math.cos(a) * rr, nz2 = z + Math.sin(a) * rr; if (nx2 > x0 + .4 && nx2 < x1 - .4 && nz2 > z0 + .4 && nz2 < z1 - .4 && freeAt(r.lv, nx2, nz2, .4)) { x = nx2; z = nz2; ok = true; } }
      if (ok) list.push(add(x, z, r.lv, r.id));
    }
  }
  // porte
  for (const d of DOORS) {
    if (d.ext) continue;
    const n = d.a === 'x' ? [1, 0] : [0, 1];
    const ax = d.a === 'x' ? d.c : d.p, az = d.a === 'x' ? d.p : d.c;
    const A = add(ax - n[0] * .65, az - n[1] * .65, d.lv, 'door'), B = add(ax + n[0] * .65, az + n[1] * .65, d.lv, 'door');
    link(A, B, d);
    for (const id of [A, B]) { const r = roomAt(N[id].x, N[id].z, d.lv); if (r) byRoom[r.id].push(id); }
  }
  // botola cucina <-> cantina (passaggio verticale: lei ci si cala)
  { const A = add(HATCH.x - .7, HATCH.z, 0, 'hatch'), B = add(HATCH.x - .7, HATCH.z, 2, 'hatch'); link(A, B, HATCH, true); byRoom.cucina.push(A); byRoom.cantina.push(B); }
  // scala
  const sb = add((STAIR.x0 + STAIR.x1) / 2, STAIR.zBot + .7, 0, 'stair'), st = add((STAIR.x0 + STAIR.x1) / 2, STAIR.zTop - .7, 1, 'stair');
  link(sb, st, null, true); byRoom.atrio.push(sb); byRoom.corr.push(st);
  // collegamenti interni alla stanza se a vista e c'è spazio
  for (const id in byRoom) {
    const L = byRoom[id];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = N[L[i]], b = N[L[j]];
      if (a.tag === 'door' && b.tag === 'door' && a.e.some(e => e.to === L[j])) continue;
      if (clearPath(a.lv, a.x, a.z, b.x, b.z, .3)) link(L[i], L[j]);
    }
  }
  H.nav = N;
  return N;
}
export function clearPath(lv, x0, z0, x1, z1, r) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .2));
  for (let s = 0; s <= n; s++) { const x = x0 + (x1 - x0) * s / n, z = z0 + (z1 - z0) * s / n; if (!inStair(x, z) && !freeAt(lv, x, z, r)) return false; }
  return true;
}
export function nearestNode(x, z, lv, needSight = true) {
  let best = -1, bd = 1e9;
  H.nav.forEach((n, i) => {
    if (n.lv !== lv) return; const d = Math.hypot(n.x - x, n.z - z);
    if (d < bd && (!needSight || clearPath(lv, x, z, n.x, n.z, .15))) { bd = d; best = i; }
  });
  if (best < 0 && needSight) return nearestNode(x, z, lv, false);
  return best;
}
// A*
export function findPath(a, b) {
  const N = H.nav; if (a < 0 || b < 0) return null; if (a === b) return [a];
  const g = new Float32Array(N.length).fill(1e9), from = new Int32Array(N.length).fill(-1), open = new Set([a]), closed = new Uint8Array(N.length);
  g[a] = 0; const hh = i => Math.hypot(N[i].x - N[b].x, N[i].z - N[b].z) + Math.abs(N[i].lv - N[b].lv) * 6;
  const f = new Float32Array(N.length).fill(1e9); f[a] = hh(a);
  while (open.size) {
    let cur = -1, bf = 1e9; for (const i of open) if (f[i] < bf) { bf = f[i]; cur = i; }
    if (cur === b) { const p = [b]; while (from[p[0]] >= 0) p.unshift(from[p[0]]); return p; }
    open.delete(cur); closed[cur] = 1;
    for (const e of N[cur].e) {
      if (closed[e.to]) continue;
      const lockedPen = e.door && e.door.locked ? 1e6 : 0;
      const ng = g[cur] + e.c + lockedPen;
      if (ng < g[e.to]) { g[e.to] = ng; from[e.to] = cur; f[e.to] = ng + hh(e.to); open.add(e.to); }
    }
  }
  return null;
}
// distanza "acustica" lungo il grafo (per l'occlusione dei suoni e l'udito del mostro)
export function pathDist(x0, z0, lv0, x1, z1, lv1) {
  if (lv0 === lv1 && losClear(lv0, x0, z0, x1, z1)) return Math.hypot(x1 - x0, z1 - z0);
  const a = nearestNode(x0, z0, lv0, false), b = nearestNode(x1, z1, lv1, false), p = findPath(a, b);
  if (!p) return 99;
  let d = Math.hypot(H.nav[a].x - x0, H.nav[a].z - z0) + Math.hypot(H.nav[b].x - x1, H.nav[b].z - z1), doors = 0;
  for (let i = 1; i < p.length; i++) {
    const A = H.nav[p[i - 1]], B = H.nav[p[i]]; d += Math.hypot(A.x - B.x, A.z - B.z) + Math.abs(A.y - B.y);
    const e = A.e.find(e => e.to === p[i]); if (e && e.door && e.door.open < .5) doors++;
  }
  return d + doors * 4;
}
export function randomPointIn(roomId, r = .4, tries = 40, rnd = Math.random) {
  const rm = H.rooms[roomId], [x0, z0, x1, z1] = rm.r;
  for (let t = 0; t < tries; t++) {
    const x = x0 + .5 + rnd() * (x1 - x0 - 1), z = z0 + .5 + rnd() * (z1 - z0 - 1);
    if (!inStair(x, z) && freeAt(rm.lv, x, z, r)) return { x, z, lv: rm.lv };
  }
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, lv: rm.lv };
}
