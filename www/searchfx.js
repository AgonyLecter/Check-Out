// CASA DI ZUCCHERO — frugare per davvero: cassetti che scorrono fuori, coperchi che si alzano, sportelli,
// libri che cadono dagli scaffali, l'orsacchiotto che perde l'imbottitura, il calderone che schizza.
// Ogni mobile da frugare riceve la sua parte mobile; resta aperto dopo che l'hai frugato (così sai dove sei già stata).
import * as THREE from 'three';
import { H, LV_Y } from './house.js';
import * as SND from './sound.js';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const MAT = {
  wood: lam(0x5a3a24), woodD: lam(0x3a2416), woodL: lam(0x8a6040), inside: lam(0x1a100a), brass: lam(0xa0803a, 0x1a1004),
  card: lam(0x9a7448), cardD: lam(0x6a4e30), leather: lam(0x4a2818), iron: lam(0x2a2624), wicker: lam(0x8a6a3a),
  paper: lam(0xd8cbb0), cloth: lam(0x6a5a7a), stuff: lam(0xeee8dc), goo: lam(0x5a8a20, 0x1a3008), dust: new THREE.MeshBasicMaterial({ color: 0x9a8a78, transparent: true, opacity: .5, depthWrite: false })
};
const BOOKC = [0x6a1a14, 0x1a3a2a, 0x2a2a4a, 0x5a4a1a, 0x3a1a3a, 0x4a3020];
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const live = new Set();          // mobili che si stanno animando
const parts = [];                // pezzi che cadono (fisica semplice)
const puffs = [];                // particelle (polvere, imbottitura, melma)
const SPH = new THREE.SphereGeometry(1, 5, 4);

function category(b) {
  const n = b.name.toLowerCase();
  if (b.kind === 'cauldron') return 'cauldron';
  if (/orsacchiotto/.test(n)) return 'teddy';
  if (/cassett|comodino|consolle/.test(n)) return 'drawer';
  if (/librer|scaffal|mensol/.test(n)) return 'shelf';
  if (/scatolon/.test(n)) return 'flaps';
  if (/botte|barile/.test(n)) return 'barrel';
  if (/valigia/.test(n)) return 'suitcase';
  if (/cesta/.test(n)) return 'basket';
  if (/baule|cassapanca/.test(n)) return 'chest';
  return 'crate'; // casse di legno e tutto il resto: coperchio di assi
}
// faccia del mobile verso chi fruga
function frame(b, px, pz) {
  const bb = new THREE.Box3().setFromObject(b.obj);
  const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2;
  const dx = (px - cx) / Math.max(.05, hx), dz = (pz - cz) / Math.max(.05, hz);
  let nx = 0, nz = 0; if (Math.abs(dx) > Math.abs(dz)) nx = Math.sign(dx) || 1; else nz = Math.sign(dz) || 1;
  const halfD = nx ? hx : hz, halfW = nx ? hz : hx;
  return { bb, cx, cz, nx, nz, halfD, halfW, h: bb.max.y - bb.min.y, y0: bb.min.y, top: bb.max.y, rot: Math.atan2(nx, nz) };
}

function build(b, px, pz) {
  const f = frame(b, px, pz), cat = category(b);
  const g = new THREE.Group(); g.rotation.y = f.rot; H.group.add(g);
  const fx = { cat, f, g, cur: 0, tgt: 0, wob: 0, p: 0, extra: [], fell: 0 };
  const W = f.halfW * 2, D = f.halfD * 2;
  if (cat === 'drawer') {
    // cassetto: frontale con pomello, fondo, fianchi, un po' di roba dentro
    const w = Math.min(.55, W * .72), d = Math.min(.36, D * .85), hh = .13;
    const y = f.y0 + (f.h > 1.3 ? .95 : f.h * .62);
    g.position.set(f.cx + f.nx * f.halfD, y, f.cz + f.nz * f.halfD);
    const dr = new THREE.Group(); g.add(dr);
    const front = new THREE.Mesh(BX(w + .04, hh + .03, .022), MAT.woodL); front.position.z = 0; dr.add(front);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), MAT.brass); knob.position.set(0, 0, .02); dr.add(knob);
    const bot = new THREE.Mesh(BX(w, .012, d), MAT.woodD); bot.position.set(0, -hh / 2, -d / 2); dr.add(bot);
    for (const s of [-1, 1]) { const sd = new THREE.Mesh(BX(.012, hh, d), MAT.wood); sd.position.set(s * w / 2, 0, -d / 2); dr.add(sd); }
    const back = new THREE.Mesh(BX(w, hh, .012), MAT.wood); back.position.set(0, 0, -d); dr.add(back);
    const inn = new THREE.Mesh(BX(w - .02, .002, d - .02), MAT.inside); inn.position.set(0, -hh / 2 + .008, -d / 2); dr.add(inn);
    // cianfrusaglie: fogli, rocchetti, un osso
    for (let i = 0; i < 4; i++) {
      const k = Math.random(); let m;
      if (k < .4) m = new THREE.Mesh(BX(.09, .004, .12), MAT.paper);
      else if (k < .7) { m = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .04, 8), MAT.cloth); m.rotation.z = Math.PI / 2; }
      else m = new THREE.Mesh(new THREE.CapsuleGeometry(.008, .06, 2, 6), MAT.paper);
      m.position.set((Math.random() - .5) * (w - .1), -hh / 2 + .02, -.05 - Math.random() * (d - .1)); m.rotation.y = Math.random() * 3; dr.add(m);
    }
    fx.mov = dr; fx.out = Math.min(.3, d * .85); dr.visible = false;
  } else if (cat === 'shelf') {
    // libri e barattoli sul bordo: li sposti, qualcuno cade
    // appoggiati su un ripiano vero: cerca la mensola sotto con un raggio
    let y = f.y0 + Math.min(1.25, f.h * .55);
    const ox = f.cx + f.nx * (f.halfD - .12), oz = f.cz + f.nz * (f.halfD - .12);
    const meshes = []; b.obj.traverse(m => { if (m.isMesh) meshes.push(m); });
    b.obj.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new THREE.Vector3(ox, y + .05, oz), new THREE.Vector3(0, -1, 0), 0, .7).intersectObjects(meshes, false)[0];
    if (hit) y = hit.point.y;
    g.position.set(f.cx + f.nx * f.halfD, y, f.cz + f.nz * f.halfD);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const isJar = Math.random() < .3;
      const m = isJar ? new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .1, 8), new THREE.MeshLambertMaterial({ color: 0x6a8a5a, transparent: true, opacity: .75 }))
        : new THREE.Mesh(BX(.035 + Math.random() * .02, .17 + Math.random() * .06, .13), lam(BOOKC[i % BOOKC.length]));
      m.geometry.computeBoundingBox(); const hy = m.geometry.boundingBox.max.y;
      m.position.set((i - (n - 1) / 2) * .075 * Math.min(1, W / .5), hy + .003, -.1); m.rotation.z = (Math.random() - .5) * .15;
      m.userData.home = m.position.clone(); m.userData.hy = hy; g.add(m); fx.extra.push(m);
    }
  } else if (cat === 'teddy') {
    g.position.set(f.cx, f.top, f.cz);
  } else if (cat === 'cauldron') {
    g.position.set(f.cx, f.top, f.cz);
  } else {
    // coperchi: incernierati sul lato lontano da te
    g.position.set(f.cx, f.top + .004, f.cz);
    const hinge = new THREE.Group(); hinge.position.z = -f.halfD; g.add(hinge);
    let lid;
    if (cat === 'barrel') {
      const r = Math.min(f.halfW, f.halfD) * .82;
      lid = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .035, 18), MAT.wood); lid.position.set(0, .018, f.halfD);
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 4, 18), MAT.iron); band.rotation.x = Math.PI / 2; band.position.y = .02; lid.add(band);
      hinge.position.z = -r + f.halfD - f.halfD; lid.position.z = r;
    } else if (cat === 'chest') {
      lid = new THREE.Mesh(new THREE.CylinderGeometry(f.halfD * .98, f.halfD * .98, W * .96, 14, 1, false, 0, Math.PI), MAT.wood);
      lid.rotation.set(0, 0, Math.PI / 2); lid.scale.set(.5, 1, 1); lid.position.set(0, 0, f.halfD);
      const l2 = new THREE.Group(); l2.add(lid); lid = l2;
      const inner = new THREE.Mesh(BX(W * .9, .01, D * .9), MAT.inside); inner.position.set(0, -.006, f.halfD); l2.add(inner);
      for (const s of [-.35, .35]) { const bnd = new THREE.Mesh(BX(.04, .03, D), MAT.iron); bnd.position.set(s * W, .01, f.halfD); l2.add(bnd); }
    } else if (cat === 'flaps') {
      // scatolone: due alette che si aprono di lato (incernierate a destra e sinistra)
      hinge.position.z = 0; const fl = [];
      for (const s of [-1, 1]) { const hg = new THREE.Group(); hg.position.x = s * f.halfW; g.add(hg);
        const m = new THREE.Mesh(BX(f.halfW * .98, .006, D * .97), MAT.card); m.position.x = -s * f.halfW / 2; hg.add(m); hg.userData.s = s; fl.push(hg); }
      fx.flaps = fl; lid = null;
    } else {
      const mat = cat === 'suitcase' ? MAT.leather : cat === 'basket' ? MAT.wicker : MAT.woodL;
      lid = new THREE.Group();
      const top = new THREE.Mesh(BX(W * .98, .03, D * .98), mat); top.position.set(0, .015, f.halfD); lid.add(top);
      const under = new THREE.Mesh(BX(W * .9, .004, D * .9), MAT.inside); under.position.set(0, -.002, f.halfD); lid.add(under);
      if (cat === 'crate') for (const s of [-.3, 0, .3]) { const pl = new THREE.Mesh(BX(.012, .034, D * .98), MAT.woodD); pl.position.set(s * W, .016, f.halfD); lid.add(pl); }
      if (cat === 'suitcase') { const cl = new THREE.Mesh(BX(.05, .03, .02), MAT.brass); cl.position.set(0, 0, D); lid.add(cl); }
    }
    if (lid) { hinge.add(lid); fx.mov = hinge; }
    // l'interno scuro (si vede sotto il coperchio sollevato)
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(W * .82, D * .82), MAT.inside); hole.rotation.x = -Math.PI / 2; hole.position.y = .002; g.add(hole); fx.hole = hole;
    g.visible = false;
  }
  b.fx = fx; return fx;
}

// prepara tutti i mobili al caricamento (davanti = verso il centro della stanza)
export function prep(boxes) {
  for (const b of boxes) { if (b.fx) continue; const r = b.room && H.rooms[b.room]; const c = r ? [(r.r[0] + r.r[2]) / 2, (r.r[1] + r.r[3]) / 2] : [b.x + 1, b.z + 1]; build(b, c[0], c[1]); }
}
// inizia a frugare (px,pz: dove sei tu)
export function start(b, px, pz) {
  const fx = b.fx || build(b, px, pz);
  fx.g.visible = true; if (fx.mov) fx.mov.visible = true; live.add(b);
  if (fx.cat === 'teddy') fx.home = fx.home || { r: b.obj.rotation.clone(), s: b.obj.scale.clone() };
}
// p: 0..1 avanzamento mentre tieni premuto
export function progress(b, p) {
  const fx = b.fx; if (!fx) return;
  fx.p = p;
  // apertura a scatti: tira, si incastra, tira ancora
  const jerk = Math.max(0, Math.sin(p * 18)) * .08;
  fx.tgt = fx.cat === 'shelf' ? p : Math.min(1, p * 1.6 + jerk);
  fx.wob = 1;
  const c = fx.f;
  if (fx.cat === 'shelf' && p > .45 + fx.fell * .2 && fx.fell < 2) drop(fx, fx.extra[fx.fell * 2 + 1]);
  if (fx.cat === 'teddy' && Math.random() < .5) puff(c.cx, c.top - .1, c.cz, MAT.stuff, 1, .025);
  if (fx.cat === 'cauldron' && Math.random() < .35) puff(c.cx, c.top, c.cz, MAT.goo, 1, .03, 2.2);
  if ((fx.cat === 'crate' || fx.cat === 'chest' || fx.cat === 'flaps') && Math.random() < .08) puff(c.cx + c.nx * c.halfD * .3, c.top + .05, c.cz + c.nz * c.halfD * .3, MAT.dust, 1, .04);
}
// lasciato prima della fine: si richiude
export function cancel(b) { const fx = b.fx; if (!fx) return; fx.tgt = 0; fx.p = 0; }
// frugato fino in fondo: resta aperto
export function done(b, found) {
  const fx = b.fx; if (!fx) return;
  fx.tgt = fx.cat === 'drawer' ? .75 : 1; fx.p = 1; fx.searched = true;
  const c = fx.f;
  if (fx.cat === 'shelf') { for (let i = 0; i < fx.extra.length; i += 2) drop(fx, fx.extra[i]); }
  if (fx.cat === 'teddy') { for (let i = 0; i < 14; i++) puff(c.cx, c.top - .1, c.cz, MAT.stuff, 1, .03); b.obj.scale.y *= .82; b.obj.rotation.z += .5; }
  if (fx.cat === 'cauldron') for (let i = 0; i < 10; i++) puff(c.cx, c.top, c.cz, MAT.goo, 1, .035, 2.6);
  if (found) for (let i = 0; i < 8; i++) puff(c.cx + c.nx * c.halfD, Math.min(c.top, c.y0 + 1.1), c.cz + c.nz * c.halfD, new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: .9, depthWrite: false }), 1, .012, 1.4, .7);
}
function drop(fx, m) {
  if (!m || m.userData.v) return; fx.fell++;
  const wp = m.getWorldPosition(new THREE.Vector3()), wq = m.getWorldQuaternion(new THREE.Quaternion());
  fx.g.remove(m); H.group.add(m); m.position.copy(wp); m.quaternion.copy(wq);
  const f = fx.f;
  m.userData.v = new THREE.Vector3(f.nx * (.8 + Math.random() * .6) + (Math.random() - .5) * .4, .6 + Math.random() * .5, f.nz * (.8 + Math.random() * .6) + (Math.random() - .5) * .4);
  m.userData.w = new THREE.Vector3((Math.random() - .5) * 9, (Math.random() - .5) * 4, (Math.random() - .5) * 9);
  m.userData.floor = (f.y0 < LV_Y[1] - .5 ? LV_Y[0] : LV_Y[1]) + .02; parts.push(m);
}
function puff(x, y, z, mat, n, r, up = 1, life = 1.1) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(SPH, mat); m.scale.setScalar(r * (.6 + Math.random() * .8)); m.position.set(x + (Math.random() - .5) * .15, y, z + (Math.random() - .5) * .15);
    m.userData = { v: new THREE.Vector3((Math.random() - .5) * 1.2, (.6 + Math.random()) * up, (Math.random() - .5) * 1.2), life, max: life };
    H.group.add(m); puffs.push(m);
  }
}
export function update(dt) {
  for (const b of live) {
    const fx = b.fx, k = Math.min(1, dt * (fx.tgt > fx.cur ? 9 : 5));
    fx.cur += (fx.tgt - fx.cur) * k; fx.wob = Math.max(0, fx.wob - dt * 3);
    const shake = fx.wob * fx.p < 1 ? Math.sin(performance.now() * .05) * .006 * fx.wob : 0;
    if (fx.cat === 'drawer') fx.mov.position.set(shake, 0, fx.cur * fx.out);
    else if (fx.cat === 'shelf') fx.extra.forEach((m, i) => { if (m.parent === fx.g) { m.position.z = m.userData.home.z + fx.cur * .1 + Math.sin(performance.now() * .03 + i) * .004 * fx.wob; m.rotation.z = m.userData.home.z * 0 + Math.sin(performance.now() * .02 + i * 2) * .1 * fx.wob; } });
    else if (fx.cat === 'teddy') { b.obj.rotation.z = (fx.home ? fx.home.r.z : 0) + (fx.searched ? .5 : Math.sin(performance.now() * .025) * .18 * fx.wob); }
    else if (fx.flaps) fx.flaps.forEach(h => h.rotation.z = h.userData.s * fx.cur * 2.1 + shake);
    else if (fx.mov) fx.mov.rotation.x = -fx.cur * (fx.cat === 'barrel' ? 1.5 : 1.85) + shake;
    if (fx.hole) fx.hole.visible = fx.cur > .05;
    if (!fx.searched && fx.tgt === 0 && fx.cur < .01) { live.delete(b); if (fx.mov && (fx.cat === 'drawer')) fx.mov.visible = false; if (fx.g && fx.cat !== 'shelf' && fx.cat !== 'teddy' && fx.cat !== 'cauldron') fx.g.visible = false; }
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const m = parts[i], u = m.userData; u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt);
    m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt;
    if (m.position.y < u.floor + .03) {
      m.position.y = u.floor + .03; if (Math.abs(u.v.y) > 1.2) SND.at('step_wood1', m.position.x, m.position.y, m.position.z, { vol: .45, rate: 1.6 });
      u.v.y *= -.25; u.v.x *= .5; u.v.z *= .5; u.w.multiplyScalar(.4);
      if (Math.abs(u.v.y) < .3) { m.rotation.x = Math.round(m.rotation.x / (Math.PI / 2)) * Math.PI / 2; m.rotation.z = Math.round(m.rotation.z / (Math.PI / 2)) * Math.PI / 2; parts.splice(i, 1); }
    }
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const m = puffs[i], u = m.userData; u.life -= dt;
    u.v.y -= (m.material === MAT.dust ? .2 : 3.5) * dt; m.position.addScaledVector(u.v, dt); u.v.multiplyScalar(1 - dt * 1.5);
    if (m.material === MAT.dust) m.scale.multiplyScalar(1 + dt * 1.5);
    if (u.life <= 0) { H.group.remove(m); puffs.splice(i, 1); }
  }
}
// nuovo giorno: tutto richiuso, i libri tornano al loro posto (lei rimette in ordine)
export function reset(boxes) {
  for (const b of boxes) {
    const fx = b.fx; if (!fx) continue;
    fx.cur = fx.tgt = 0; fx.searched = false; fx.p = 0; fx.fell = 0;
    if (fx.mov) { fx.mov.position.set(0, 0, 0); fx.mov.rotation.set(0, 0, 0); if (fx.cat === 'drawer') fx.mov.visible = false; }
    if (fx.flaps) fx.flaps.forEach(h => h.rotation.z = 0);
    if (fx.cat !== 'shelf' && fx.cat !== 'teddy' && fx.cat !== 'cauldron') fx.g.visible = false;
    if (fx.cat === 'shelf') for (const m of fx.extra) { if (m.parent !== fx.g) { m.parent && m.parent.remove(m); fx.g.add(m); } m.userData.v = null; m.position.copy(m.userData.home); m.rotation.set(0, 0, 0); }
    if (fx.cat === 'teddy' && fx.home) { b.obj.rotation.copy(fx.home.r); b.obj.scale.copy(fx.home.s); }
    live.delete(b);
  }
  parts.length = 0;
}
// per le mani: che tipo di gesto fare
export const gesture = b => { const c = b && (b.fx ? b.fx.cat : category(b)); return c === 'drawer' ? 'pull' : c === 'shelf' ? 'sweep' : c === 'teddy' ? 'tear' : c === 'cauldron' ? 'dip' : 'lift'; };
