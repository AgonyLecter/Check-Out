// CHECK-OUT — personaggi animati (Quaternius, CC0): corpo base + vestiti modulari + capelli, stesso scheletro UE.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const L = new GLTFLoader(), cache = {};
const load = u => cache[u] || (cache[u] = new Promise((res, rej) => L.load(u, res, undefined, rej)));
export const CLIPS = {};
const TL = new THREE.TextureLoader(), TC = {};
function texLoad(u) { if (TC[u]) return TC[u]; const t = TL.load(u); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return TC[u] = t; }

export async function loadChars(onProg) {
  const files = ['Superhero_Female_FullBody', 'Superhero_Male_FullBody', 'Female_Peasant', 'Male_Peasant', 'Female_Ranger', 'Male_Ranger', 'Hair_Long', 'Hair_SimpleParted', 'Hair_Buns', 'Hair_Beard', 'Hair_Buzzed', 'Eyebrows_Female', 'Eyebrows_Regular'];
  let n = 0; const tot = files.length + 2;
  await Promise.all(files.map(f => load(`chars/c/${f}.gltf`).then(() => onProg && onProg(++n / tot)).catch(e => console.warn('char', f, e))));
  for (const f of ['chars/ual1.json', 'chars/ual2.json']) {
    const j = await (await fetch(f)).json(); j.forEach(c => CLIPS[c.name] = THREE.AnimationClip.parse(c)); onProg && onProg(++n / tot);
  }
}

// prende solo i triangoli della testa (peso dominante su Head / neck_01)
const headCache = {};
function headGeo(mesh) {
  const key = mesh.geometry.uuid; if (headCache[key]) return headCache[key];
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index;
  const names = mesh.skeleton.bones.map(b => b.name);
  const keepB = new Set(['Head', 'neck_01'].map(n => names.indexOf(n)).filter(i => i >= 0));
  const vok = new Uint8Array(si.count);
  for (let v = 0; v < si.count; v++) { let w = 0; for (let k = 0; k < 4; k++) if (keepB.has(si.getComponent(v, k))) w += sw.getComponent(v, k); vok[v] = w > .5 ? 1 : 0; }
  const out = [];
  for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); if (vok[a] && vok[b] && vok[c]) out.push(a, b, c); }
  const ng = g.clone(); ng.setIndex(out); return headCache[key] = ng;
}

function lambert(m, o = {}) {
  const n = new THREE.MeshLambertMaterial({ map: m.map, color: o.color !== undefined ? o.color : (m.color || 0xffffff), vertexColors: !!o.vc, transparent: false, alphaTest: m.alphaTest || (m.transparent ? .5 : 0), side: m.side });
  if (n.map) { n.map.anisotropy = 2; n.emissiveMap = n.map; n.emissive = new THREE.Color(o.color !== undefined ? o.color : (m.color || 0xffffff)).multiplyScalar(.16); } // non diventano sagome nere nel buio
  return n;
}
function rebind(mesh, boneMap) {
  const bones = mesh.skeleton.bones.map(b => boneMap[b.name] || b);
  const sk = new THREE.Skeleton(bones, mesh.skeleton.boneInverses);
  mesh.bind(sk, mesh.bindMatrix);
}

// opts: { body:'F'|'M', outfit:'Female_Peasant'..., hair:'Hair_Long'|null, skin, cloth, hairColor, head: fn(geo) }
export async function makeChar(o) {
  const out = skClone((await load(`chars/c/${o.outfit}.gltf`)).scene);
  const boneMap = {}; let root = null;
  out.traverse(c => { if (c.isBone) { boneMap[c.name] = c; if (c.name === 'root') root = c; } });
  const skinned = [];
  out.traverse(c => { if (c.isSkinnedMesh) skinned.push(c); });
  for (const m of skinned) {
    const isSkin = /regular|skin|body/i.test(m.material.name || '');
    m.material = lambert(m.material, { color: isSkin ? (o.skin || 0xffffff) : (o.cloth !== undefined ? o.cloth : 0xffffff) });
    if (isSkin && o.bodyMap) m.material.map = texLoad(o.bodyMap);
    m.frustumCulled = false; m.userData.skin = isSkin;
  }
  // testa dal corpo base
  const base = (await load(`chars/c/Superhero_${o.body === 'M' ? 'Male' : 'Female'}_FullBody.gltf`)).scene;
  const parent = skinned[0].parent;
  base.traverse(c => {
    if (!c.isSkinnedMesh) return;
    let m;
    if (/superhero/i.test(c.name)) {
      const g = headGeo(c); const geo = o.head ? o.head(g.clone()) : g;
      m = new THREE.SkinnedMesh(geo, lambert(c.material, { color: o.skin || 0xffffff, vc: !!geo.attributes.color }));
      if (o.headMap) m.material.map = texLoad(o.headMap);
    } else if (/Eyes/.test(c.name)) {
      m = new THREE.SkinnedMesh(c.geometry, o.eyes || lambert(c.material));
    } else return;
    m.bindMatrix.copy(c.bindMatrix); m.bindMatrixInverse.copy(c.bindMatrixInverse);
    m.skeleton = c.skeleton; rebind(m, boneMap); m.frustumCulled = false; m.name = c.name; parent.add(m);
  });
  for (const extra of [o.hair, o.brows].filter(Boolean)) {
    const hs = (await load(`chars/c/${extra}.gltf`)).scene;
    hs.traverse(c => {
      if (!c.isSkinnedMesh) return;
      const m = new THREE.SkinnedMesh(c.geometry, lambert(c.material, { color: o.hairColor || 0xffffff }));
      m.material.alphaTest = .45; m.material.side = THREE.DoubleSide;
      m.bindMatrix.copy(c.bindMatrix); m.bindMatrixInverse.copy(c.bindMatrixInverse);
      m.skeleton = c.skeleton; rebind(m, boneMap); m.frustumCulled = false; parent.add(m);
    });
  }
  const grp = new THREE.Group(); grp.add(out);
  const mixer = new THREE.AnimationMixer(out);
  const actions = {};
  const act = (name, loop = true) => {
    if (actions[name]) return actions[name];
    const c = CLIPS[name]; if (!c) return null;
    const a = mixer.clipAction(c); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = !loop;
    return actions[name] = a;
  };
  let cur = null;
  const play = (name, fade = .25, loop = true, ts = 1) => {
    const a = act(name, loop); if (!a) return null;
    a.timeScale = ts;
    if (cur === a) return a;
    a.reset(); a.play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; return a;
  };
  // posa fissa (es. cadavere): fotogramma t della clip
  const pose = (name, t) => { mixer.stopAllAction(); const a = act(name, false); a.reset(); a.play(); a.paused = false; mixer.setTime(t); a.paused = true; cur = a; mixer.update(0); };
  return { grp, root: out, bones: boneMap, mixer, play, pose, act, get cur() { return cur; } };
}

// colora la testa per vertice: occhiaie scure, sangue su bocca e mento (posizioni in spazio del modello: z su, -y avanti)
export function signoraHead(g) {
  // spazio del modello: y su, +z avanti. Occhi ~ y 1.656, |x| .034; bocca ~ y 1.595
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let r = .78, gg = .8, b = .76;
    const front = Math.min(1, Math.max(0, (z - .0) / .05));
    const eye = Math.exp(-(((y - 1.657) / .022) ** 2) - (((Math.abs(x) - .034) / .028) ** 2)) * front;
    const k = Math.min(1, eye * 1.3); r *= 1 - k * .85; gg *= 1 - k * .88; b *= 1 - k * .8;
    const mouth = Math.exp(-(((y - 1.594) / .018) ** 2) - ((x / .03) ** 2)) * front;
    const drip = (Math.sin(x * 210 + 1.3) * .5 + .5) ** 3 * Math.exp(-(((y - 1.565) / .035) ** 2) - ((x / .05) ** 2)) * front;
    const blood = Math.min(1, mouth * 1.6 + drip * 1.2);
    r = r * (1 - blood) + .36 * blood; gg = gg * (1 - blood) + .01 * blood; b = b * (1 - blood) + .015 * blood;
    const neck = y < 1.545 ? Math.max(.45, 1 - (1.545 - y) * 12) : 1; r *= neck; gg *= neck; b *= neck;
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
