// CASA DI ZUCCHERO — motore dei filmati: inquadrature con carrelli di camera (spline), bande nere,
// sottotitoli a macchina da scrivere, eventi a tempo (porte, animazioni, suoni), salto con un tocco.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
export const CINE = { on: false, shots: null, i: 0, t: 0, onEnd: null, cam: null, typing: null };
const _p = new THREE.Vector3(), _l = new THREE.Vector3();

function spline(pts) { return pts.length > 1 ? new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal') : { getPoint: (t, o) => o.set(...pts[0]) }; }
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export function playCine(cam, shots, onEnd) {
  CINE.on = true; CINE.cam = cam; CINE.i = -1; CINE.onEnd = onEnd;
  CINE.shots = shots.map(s => ({ ...s, cp: s.cam && typeof s.cam !== 'function' && spline(s.cam), lp: s.look && Array.isArray(s.look) && spline(s.look) }));
  document.body.classList.add('cine'); $('cineSkip').onclick = () => skip();
  next();
}
function next() {
  CINE.i++; CINE.t = 0;
  const s = CINE.shots[CINE.i];
  if (!s) return end();
  s.fired = new Set();
  if (s.fov) { CINE.cam.fov = s.fov; CINE.cam.updateProjectionMatrix(); }
  if (s.start) s.start();
  sub(s.sub || '', s.voice);
  $('cineBlack').style.opacity = s.black ? 1 : 0;
}
function sub(text, voice) {
  const el = $('cineSub'); clearInterval(CINE.typing); el.textContent = ''; el.classList.toggle('voice', !!voice);
  if (!text) return; let k = 0;
  CINE.typing = setInterval(() => { k++; el.textContent = text.slice(0, k); if (k >= text.length) clearInterval(CINE.typing); }, 32);
}
function end() {
  CINE.on = false; clearInterval(CINE.typing); $('cineSub').textContent = ''; $('cineBlack').style.opacity = 0; document.body.classList.remove('cine');
  CINE.cam.fov = 72; CINE.cam.updateProjectionMatrix();
  const f = CINE.onEnd; CINE.onEnd = null; f && f();
}
export function skip() {
  if (!CINE.on) return;
  // esegue gli eventi "finali" di tutte le inquadrature rimaste (stato coerente), poi chiude
  for (let i = Math.max(0, CINE.i); i < CINE.shots.length; i++) { const s = CINE.shots[i]; s.end && s.end(true); }
  end();
}
export function updCine(dt) {
  if (!CINE.on) return false;
  const s = CINE.shots[CINE.i]; CINE.t += dt;
  const k = Math.min(1, CINE.t / s.dur), e = s.linear ? k : ease(k);
  if (typeof s.cam === 'function') CINE.cam.position.copy(s.cam(k, CINE.t)); else if (s.cp) s.cp.getPoint(e, _p), CINE.cam.position.copy(_p);
  if (typeof s.look === 'function') _l.copy(s.look(k, CINE.t)); else if (s.lp) s.lp.getPoint(e, _l);
  if (s.shake) CINE.cam.position.add(_p.set((Math.random() - .5) * s.shake, (Math.random() - .5) * s.shake, 0));
  CINE.cam.lookAt(_l);
  if (s.roll) CINE.cam.rotateZ(s.roll * Math.sin(CINE.t * .7));
  if (s.rollFix) CINE.cam.rotateZ(typeof s.rollFix === 'function' ? s.rollFix(k, CINE.t) : s.rollFix);
  if (s.on) for (let j = 0; j < s.on.length; j++) { const [t, f] = s.on[j]; if (CINE.t >= t && !s.fired.has(j)) { s.fired.add(j); f(); } }
  if (s.upd) s.upd(k, dt, CINE.t);
  if (CINE.t >= s.dur) { s.end && s.end(false); next(); }
  return true;
}
