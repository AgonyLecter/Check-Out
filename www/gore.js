// CASA DI ZUCCHERO — gore: sangue, scritte, resti dei bambini, pezzi, ossa, ganci.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H, LV_Y, WALL_H, cullAdd, DOORS, roomAt } from './house.js';
import { makeChar } from './chars.js';

const PI = Math.PI;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- TEXTURE DI SANGUE ----------
const TEX = {};
function canvasTex(key, draw, w = 256, h = 256) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return TEX[key] = t;
}
const red = a => `rgba(${90 + rnd() * 50 | 0},${rnd() * 8 | 0},${rnd() * 8 | 0},${a})`;
function blob(x, cx, cy, r, n = 18) { x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, rr = r * (.7 + rnd() * .5); i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
function drawBlood(kind) {
  return (x, w, h) => {
    if (kind === 'pool') {
      for (let i = 0; i < 22; i++) { x.fillStyle = red(.92); blob(x, w / 2 + (rnd() - .5) * w * .45, h / 2 + (rnd() - .5) * h * .45, 20 + rnd() * 40); }
      x.fillStyle = 'rgba(30,0,0,.5)'; for (let i = 0; i < 8; i++) blob(x, w / 2 + (rnd() - .5) * 90, h / 2 + (rnd() - .5) * 90, 8 + rnd() * 18);
      x.fillStyle = 'rgba(255,200,200,.12)'; for (let i = 0; i < 5; i++) blob(x, w / 2 + (rnd() - .5) * 80, h / 2 + (rnd() - .5) * 80, 4 + rnd() * 8);
    } else if (kind === 'splat') {
      x.fillStyle = red(.95); blob(x, w / 2, h / 2, 30 + rnd() * 18);
      for (let i = 0; i < 80; i++) { const a = rnd() * PI * 2, r = 25 + rnd() * 100; x.fillStyle = red(.9); x.beginPath(); x.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1 + rnd() * 6 * (1 - r / 130), 0, PI * 2); x.fill(); }
      for (let i = 0; i < 10; i++) { const a = rnd() * PI * 2; x.strokeStyle = red(.85); x.lineWidth = 3 + rnd() * 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(a) * (50 + rnd() * 70), h / 2 + Math.sin(a) * (50 + rnd() * 70)); x.stroke(); }
    } else if (kind === 'smear') { // trascinamento
      x.lineCap = 'round';
      for (let i = 0; i < 9; i++) { x.strokeStyle = red(.4 + rnd() * .4); x.lineWidth = 8 + rnd() * 22; x.beginPath(); const y0 = h * .3 + rnd() * h * .4; x.moveTo(0, y0); x.bezierCurveTo(w * .3, y0 + (rnd() - .5) * 40, w * .7, y0 + (rnd() - .5) * 40, w, y0 + (rnd() - .5) * 30); x.stroke(); }
    } else if (kind === 'drip') { // parete: colature
      x.fillStyle = red(.95); blob(x, w / 2, h * .2, 34);
      for (let i = 0; i < 9; i++) { const sx = w / 2 + (rnd() - .5) * 70, len = h * .25 + rnd() * h * .65, ww = 3 + rnd() * 7; x.fillRect(sx - ww / 2, h * .2, ww, len); x.beginPath(); x.arc(sx, h * .2 + len, ww * .9, 0, PI * 2); x.fill(); }
    } else if (kind === 'hand') { // impronta di mano piccola
      x.fillStyle = red(.92); x.beginPath(); x.ellipse(w / 2, h * .62, 42, 50, 0, 0, PI * 2); x.fill();
      const fing = [[-46, -10, .5], [-24, -62, .1], [0, -72, 0], [24, -66, -.1], [44, -46, -.3]];
      for (const [dx, dy, r] of fing) { x.save(); x.translate(w / 2 + dx, h * .62 + dy); x.rotate(r); x.fillRect(-9, -38, 18, 50); x.beginPath(); x.arc(0, -38, 9, 0, PI * 2); x.fill(); x.restore(); }
      for (let i = 0; i < 4; i++) x.fillRect(w / 2 + (rnd() - .5) * 60, h * .7, 5, 30 + rnd() * 50);
    }
  };
}
const MATS = {};
function bloodMat(kind, v = 0) {
  const k = kind + v; if (MATS[k]) return MATS[k];
  seed = 7 + v * 31 + kind.length * 101;
  return MATS[k] = new THREE.MeshLambertMaterial({ map: canvasTex(k, drawBlood(kind)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
export function decal(x, z, lv, size, kind = 'splat', v = 0, rot = Math.random() * PI * 2, sx = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * sx, size), bloodMat(kind, v % 3));
  m.rotation.x = -PI / 2; m.rotation.z = rot; m.position.set(x, LV_Y[lv] + .012 + Math.random() * .004, z);
  m.renderOrder = 2; H.group.add(m); cullAdd(m, lv, x, z, size); return m;
}
// sposta lungo il muro finché non tocca finestre o porte (stessa stanza)
export function wallSpot(lv, ax, c, p, y, w, h, ns) {
  const hit = q => {
    for (const wd of H.windows) if (wd.lv === lv && wd.ax === ax && Math.abs(wd.c - c) < .3 && Math.abs(wd.p - q) < w / 2 + 1.12 && Math.abs(y - 1.6) < h / 2 + .95) return true;
    for (const d of DOORS) if (d.lv === lv && d.a === ax && Math.abs(d.c - c) < .3 && Math.abs(d.p - q) < w / 2 + .62 && y - h / 2 < 2.35) return true;
    return false;
  };
  const inX = ax === 'x' ? c + ns * .4 : null, inZ = ax === 'z' ? c + ns * .4 : null;
  const room0 = roomAt(ax === 'x' ? inX : p, ax === 'x' ? p : inZ, lv);
  const ok = q => { if (hit(q)) return false; for (const e of [-w / 2, w / 2]) { const r = roomAt(ax === 'x' ? inX : q + e, ax === 'x' ? q + e : inZ, lv); if (r !== room0) return false; } return true; };
  for (let k = 0; k < 40; k++) for (const sgn of [1, -1]) { const q = p + sgn * k * .15; if (ok(q)) return q; }
  return null;
}
// su parete: ax 'x' muro a x=c (ns = verso l'interno), p posizione lungo il muro
export function wallDecal(lv, ax, c, p, y, ns, size, kind = 'drip', v = 0) {
  p = wallSpot(lv, ax, c, p, y, size * .8, size * .8, ns); if (p === null) return null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), bloodMat(kind, v % 3));
  if (ax === 'x') { m.rotation.y = ns > 0 ? PI / 2 : -PI / 2; m.position.set(c + ns * .115, LV_Y[lv] + y, p); }
  else { m.rotation.y = ns > 0 ? 0 : PI; m.position.set(p, LV_Y[lv] + y, c + ns * .115); }
  m.renderOrder = 2; H.group.add(m); cullAdd(m, lv, m.position.x, m.position.z, size); return m;
}
export function wallText(lv, ax, c, p, y, ns, text, size = 1.6) {
  const key = 'txt' + text, CH = 160, FS = 84;
  // la tela si adatta alla scritta: niente lettere tagliate
  const mc = document.createElement('canvas').getContext('2d'); mc.font = `bold ${FS}px Georgia, serif`;
  const CW = Math.min(2048, Math.ceil(mc.measureText(text).width + 70));
  const t = canvasTex(key, (x, w, h) => {
    x.font = `bold ${FS}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    seed = text.length * 13;
    for (let k = 0; k < 2; k++) { x.fillStyle = red(k ? .95 : .5); x.fillText(text, w / 2 + (k ? 0 : 3), h * .4 + (k ? 0 : 2)); }
    for (let i = 0; i < text.length * 3; i++) { x.fillStyle = red(.9); const sx = 35 + rnd() * (w - 70), len = 10 + rnd() * h * .45; x.fillRect(sx, h * .5, 3 + rnd() * 3, len); }
  }, CW, CH);
  const hh = size * CH / CW;
  p = wallSpot(lv, ax, c, p, y, size, hh, ns); if (p === null) return null;
  const mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, hh), mat);
  if (ax === 'x') { m.rotation.y = ns > 0 ? PI / 2 : -PI / 2; m.position.set(c + ns * .116, LV_Y[lv] + y, p); }
  else { m.rotation.y = ns > 0 ? 0 : PI; m.position.set(p, LV_Y[lv] + y, c + ns * .116); }
  m.renderOrder = 2; H.group.add(m); cullAdd(m, lv, m.position.x, m.position.z, size); return m;
}

// ---------- CARNE, OSSA, PEZZI ----------
export const FLESH = new THREE.MeshLambertMaterial({ color: 0x8a1010, emissive: 0x220000 });
const FAT = new THREE.MeshLambertMaterial({ color: 0xd8a890 });
const BONE = new THREE.MeshLambertMaterial({ color: 0xe0d4b8 });
const EYEW = new THREE.MeshLambertMaterial({ color: 0xf4f0e8 });
const IRIS = new THREE.MeshBasicMaterial({ color: 0x2a5a8a });
export function chunk(r) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .65 + Math.random() * .6; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k); }
  g.computeVertexNormals(); return new THREE.Mesh(g, FLESH);
}
export function bone(len = .3, r = .018) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, len, 6), BONE); g.add(s);
  for (const e of [-1, 1]) for (const o of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(r * 1.4, 6, 5), BONE); k.position.set(o * r * .9, e * len / 2, 0); g.add(k); }
  return g;
}
export function skull(s = 1) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), BONE); c.scale.set(1, 1.1, 1.15); g.add(c);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(.1, .04, .08), BONE); jaw.position.set(0, -.08, .03); g.add(jaw);
  const holeM = new THREE.MeshBasicMaterial({ color: 0x0a0505 });
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), holeM); e.position.set(sx * .032, .0, .085); g.add(e); }
  const n = new THREE.Mesh(new THREE.ConeGeometry(.012, .025, 3), holeM); n.rotation.x = PI; n.position.set(0, -.035, .095); g.add(n);
  g.scale.setScalar(s); return g;
}
export function eyeball(r = .03) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), EYEW));
  const i = new THREE.Mesh(new THREE.CircleGeometry(r * .45, 10), IRIS); i.position.z = r * .98; g.add(i);
  const pu = new THREE.Mesh(new THREE.CircleGeometry(r * .2, 8), new THREE.MeshBasicMaterial({ color: 0x000000 })); pu.position.z = r * .99; g.add(pu);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(r * .15, r * .05, r * 1.5, 5), FLESH); v.rotation.x = PI / 2; v.position.z = -r * 1.3; g.add(v);
  return g;
}
export function finger(l = .06) {
  const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.CapsuleGeometry(.009, l, 3, 6), FAT); f.rotation.z = PI / 2; g.add(f);
  const st = new THREE.Mesh(new THREE.SphereGeometry(.011, 6, 5), FLESH); st.position.x = -l / 2 - .004; g.add(st); return g;
}
function place(o, x, y, z, lv, ry = 0) { o.position.set(x, LV_Y[lv] + y, z); o.rotation.y = ry; H.group.add(o); cullAdd(o, lv, x, z, .5); return o; }
export function bonePile(x, z, lv, n = 10, r = .5) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const b = bone(.15 + Math.random() * .25); b.rotation.set(PI / 2, 0, Math.random() * PI * 2); b.position.set((Math.random() - .5) * r, .02 + i * .006, (Math.random() - .5) * r); g.add(b); }
  for (let i = 0; i < Math.max(1, n / 5 | 0); i++) { const s = skull(.75); s.position.set((Math.random() - .5) * r, .07, (Math.random() - .5) * r); s.rotation.set(Math.random() - .5, Math.random() * 6, Math.random() - .5); g.add(s); }
  return place(g, x, 0, z, lv);
}
export function meatPile(x, y, z, lv, n = 8, r = .35) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const c = chunk(.04 + Math.random() * .06); c.position.set((Math.random() - .5) * r, .03, (Math.random() - .5) * r); g.add(c); }
  return place(g, x, y, z, lv);
}
export function eyeJar(x, y, z, lv) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .26, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0xa8c890, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = .13; g.add(glass);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .2, 14), new THREE.MeshLambertMaterial({ color: 0x8a6a30, transparent: true, opacity: .5, depthWrite: false })); liq.position.y = .1; g.add(liq);
  for (let i = 0; i < 6; i++) { const e = eyeball(.026); e.position.set((Math.random() - .5) * .1, .04 + Math.random() * .14, (Math.random() - .5) * .1); e.rotation.set(Math.random() * 6, Math.random() * 6, 0); g.add(e); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .02, 14), new THREE.MeshLambertMaterial({ color: 0x5a4030 })); lid.position.y = .27; g.add(lid);
  return place(g, x, y, z, lv, Math.random() * 6);
}
export function fingerPlate(x, y, z, lv) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .02, 18), new THREE.MeshLambertMaterial({ color: 0xf0ece4 })); g.add(p);
  for (let i = 0; i < 5; i++) { const f = finger(.05 + Math.random() * .02); f.position.set((Math.random() - .5) * .12, .02, (Math.random() - .5) * .12); f.rotation.y = Math.random() * 6; g.add(f); }
  const e = eyeball(.025); e.position.set(.03, .03, -.02); g.add(e);
  const d = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), bloodMat('pool', 1)); d.rotation.x = -PI / 2; d.position.y = .012; g.add(d);
  return place(g, x, y, z, lv, Math.random() * 6);
}
export function hook(x, z, lv, h = 1.2) {
  const g = new THREE.Group(), metal = new THREE.MeshLambertMaterial({ color: 0x4a4a4a });
  const top = WALL_H[lv];
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, h, 4), metal); chain.position.y = top - h / 2; g.add(chain);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 6, 10, PI * 1.4), metal); hk.position.y = top - h - .04; hk.rotation.z = PI * .8; g.add(hk);
  return place(g, x, 0, z, lv);
}
export function candle(x, y, z, lv, hh = .14) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.02, .022, hh, 8), new THREE.MeshLambertMaterial({ color: 0xe8dcc0 })); c.position.y = hh / 2; g.add(c);
  const f = new THREE.Mesh(new THREE.ConeGeometry(.012, .035, 6), new THREE.MeshBasicMaterial({ color: 0xffb040 })); f.position.y = hh + .02; g.add(f);
  return place(g, x, y, z, lv);
}
export function web(x, y, z, lv, ry, s = .8) {
  const t = canvasTex('web', (c, w, h) => { c.strokeStyle = 'rgba(230,230,230,.55)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = i / 8 * PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * w, Math.sin(a) * h); c.stroke(); } for (let r = 20; r < w; r += 22) { c.beginPath(); c.arc(0, 0, r, 0, PI / 2); c.stroke(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, LV_Y[lv] + y, z); m.rotation.y = ry; H.group.add(m); cullAdd(m, lv, x, z, s); return m;
}

// ---------- RESTI DEI BAMBINI ----------
const KIDS = [
  { body: 'M', outfit: 'Male_Peasant', hair: 'Hair_SimpleParted', brows: 'Eyebrows_Regular', hairColor: 0x6a4020 },
  { body: 'F', outfit: 'Female_Peasant', hair: 'Hair_Buns', brows: 'Eyebrows_Female', hairColor: 0xc89040 },
  { body: 'M', outfit: 'Male_Ranger', hair: 'Hair_Buzzed', brows: 'Eyebrows_Regular', hairColor: 0x2a1a10 },
  { body: 'F', outfit: 'Female_Ranger', hair: 'Hair_Long', brows: 'Eyebrows_Female', hairColor: 0x3a2010 },
];
// o: { pose, t, miss:[bones], hang, x, z, lv, yaw, y }
function bn0(ch, v) { const b = ch.bones.foot_l || ch.bones.pelvis; b.getWorldPosition(v); }
export async function kidCorpse(i, o) {
  const ch = await makeChar({ ...KIDS[i % KIDS.length], cloth: o.cloth ?? 0xa07070, skin: o.skin ?? 0xc8b0a8 });
  ch.pose(o.pose || 'Death01', o.t ?? 2.3);
  for (const b of o.miss || []) {
    const bn = ch.bones[b]; if (!bn) continue;
    bn.scale.setScalar(.001);
    const st = chunk(.06); const parent = bn.parent; parent.add(st); st.position.copy(bn.position);
    const ws = parent.getWorldScale(new THREE.Vector3()).x || 1; st.scale.setScalar(1 / Math.max(ws, .001) * .01 * 100);
    const bb = bone(.12, .014); parent.add(bb); bb.position.copy(bn.position).multiplyScalar(1.05); bb.scale.setScalar(st.scale.x);
  }
  ch.mixer.update(0);
  ch.grp.scale.setScalar(o.s || .66);
  if (o.hang) { ch.grp.rotation.z = PI; ch.grp.position.set(o.x, LV_Y[o.lv] + o.y, o.z); ch.grp.rotation.y = o.yaw || 0; }
  else { ch.grp.position.set(o.x, LV_Y[o.lv] + (o.y || .02), o.z); ch.grp.rotation.y = o.yaw || 0; }
  // appoggia davvero il corpo: l'osso più basso tocca il pavimento (niente cadaveri sospesi in aria)
  if (!o.hang && o.y === undefined) { ch.grp.updateMatrixWorld(true); let mn = 1e9; const v = new THREE.Vector3(); for (const b of Object.values(ch.bones)) { b.getWorldPosition(v); mn = Math.min(mn, v.y); } if (mn < 1e8) ch.grp.position.y += LV_Y[o.lv] + .045 - mn; }
  if (o.center && ch.bones.pelvis) { ch.grp.updateMatrixWorld(true); const pv = ch.bones.pelvis.getWorldPosition(new THREE.Vector3()); ch.grp.position.x += o.x - pv.x; ch.grp.position.z += o.z - pv.z; }
  H.group.add(ch.grp); cullAdd(ch.grp, o.lv, o.x, o.z, 1);
  ch.grp.traverse(c => { if (c.isSkinnedMesh) c.frustumCulled = false; });
  if (o.hang) { // appeso per le caviglie: corda vera fino al gancio sul soffitto
    ch.grp.updateMatrixWorld(true); const v = new THREE.Vector3(), top = LV_Y[o.lv] + WALL_H[o.lv];
    const rope = new THREE.MeshLambertMaterial({ color: 0x4a3a28 });
    for (const b of ['foot_l', 'foot_r']) { const bn = ch.bones[b]; if (!bn) continue; bn.getWorldPosition(v); const L = top - v.y; const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, L, 5), rope); r.position.set(v.x, v.y + L / 2, v.z); H.group.add(r); cullAdd(r, o.lv, o.x, o.z, 1); }
    bn0(ch, v); const hk = hook(v.x, v.z, o.lv, .05); void hk;
  }
  return ch;
}

// ---------- GORE VIVO: mosche, sangue che gocciola dal soffitto, pozze che si allargano ----------
const LIVE = { flies: [], drips: [] };
let _fly;
function flyTex() { if (_fly) return _fly; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#000'; x.beginPath(); x.arc(8, 8, 4, 0, 7); x.fill(); return _fly = new THREE.CanvasTexture(c); }
export function flies(x, y, z, lv, n = 14, snd) {
  const pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: flyTex(), color: 0x000000, size: .035, transparent: true, alphaTest: .4, depthWrite: false }));
  m.frustumCulled = false; H.group.add(m); cullAdd(m, lv, x, z, 1);
  const f = { m, x, y: LV_Y[lv] + y, z, lv, n, ph: Array.from({ length: n }, () => [Math.random() * 6, Math.random() * 6, .6 + Math.random() * 1.4, .15 + Math.random() * .35]), snd };
  LIVE.flies.push(f); return f;
}
export function ceilDrip(x, z, lv, rate = 1.2) {
  const drop = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 4), FLESH); drop.scale.y = 1.8; H.group.add(drop); cullAdd(drop, lv, x, z, .3);
  const st = wallStain(x, z, lv);
  const pool = decal(x, z, lv, .35, 'pool', 2);
  const d = { drop, x, z, lv, y0: LV_Y[lv] + WALL_H[lv] - .03, y: 0, v: 0, wait: Math.random() * rate, rate, pool, grow: .35, st };
  d.y = d.y0; LIVE.drips.push(d); return d;
}
function wallStain(x, z, lv) { // macchia sul soffitto
  const m = new THREE.Mesh(new THREE.CircleGeometry(.22, 14), bloodMat('splat', 1)); m.rotation.x = PI / 2; m.position.set(x, LV_Y[lv] + WALL_H[lv] - .012, z); H.group.add(m); cullAdd(m, lv, x, z, .3); return m;
}
// la scia del bambino ferito
let trailN = 0;
export function trail(x, z, lv) { trailN++; return decal(x + (Math.random() - .5) * .15, z + (Math.random() - .5) * .15, lv, .22 + Math.random() * .18, trailN % 3 ? 'splat' : 'smear', trailN); }
export function updGore(dt, px, pz, plv, onDrip) {
  for (const f of LIVE.flies) {
    if (f.lv !== plv || (f.x - px) ** 2 + (f.z - pz) ** 2 > 140) continue;
    const a = f.m.geometry.attributes.position.array;
    f.ph.forEach((p, i) => { p[0] += dt * p[2] * 3; p[1] += dt * p[2] * 2.3; a[i * 3] = f.x + Math.sin(p[0]) * p[3] + Math.sin(p[1] * 3.1) * .05; a[i * 3 + 1] = f.y + Math.sin(p[1]) * p[3] * .5 + .1; a[i * 3 + 2] = f.z + Math.cos(p[0] * 1.3) * p[3]; });
    f.m.geometry.attributes.position.needsUpdate = true;
    f.snd && f.snd.upd && f.snd.upd();
  }
  for (const d of LIVE.drips) {
    if (d.wait > 0) { d.wait -= dt; d.drop.visible = false; continue; }
    d.drop.visible = true; d.v += 9.8 * dt; d.y -= d.v * dt; d.drop.position.set(d.x, d.y, d.z);
    if (d.y <= LV_Y[d.lv] + .02) {
      d.y = d.y0; d.v = 0; d.wait = d.rate * (.6 + Math.random() * .8); d.drop.visible = false;
      d.grow = Math.min(1.3, d.grow + .015); d.pool.scale.setScalar(d.grow / .35);
      if (d.lv === plv && (d.x - px) ** 2 + (d.z - pz) ** 2 < 49) onDrip && onDrip(d.x, LV_Y[d.lv], d.z);
    }
  }
}
