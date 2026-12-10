// CHECK-OUT — "cervello dei suoni": banca di suoni esterni, spazializzazione con occlusione lungo la casa,
// riverbero per stanza, regia della tensione, rumore che arriva alle orecchie della Signora.
import { pathDist, roomAt, levelOf, H } from './house.js';

let ctx = null;
const BANK = {};
export const S = { ok: false, maskUntil: 0, listeners: [], L: { x: 0, y: 0, z: 0, lv: 0 } };
const BUS = {};

export function soundInit() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  BUS.master = ctx.createGain(); BUS.master.gain.value = .9; BUS.master.connect(comp);
  for (const k of ['sfx', 'amb', 'mus', 'ui']) { BUS[k] = ctx.createGain(); BUS[k].connect(BUS.master); }
  BUS.duck = ctx.createGain(); BUS.duck.connect(BUS.master); BUS.amb.disconnect(); BUS.amb.connect(BUS.duck); BUS.mus.disconnect(); BUS.mus.connect(BUS.duck);
  // due riverberi: stanza piccola e grande
  BUS.revS = ctx.createConvolver(); BUS.revS.buffer = impulse(.7, 3.2); BUS.revS.connect(BUS.master);
  BUS.revL = ctx.createConvolver(); BUS.revL.buffer = impulse(2.2, 2.2); BUS.revL.connect(BUS.master);
  BUS.sendS = ctx.createGain(); BUS.sendS.gain.value = .25; BUS.sendS.connect(BUS.revS);
  BUS.sendL = ctx.createGain(); BUS.sendL.gain.value = 0; BUS.sendL.connect(BUS.revL);
  S.ok = true;
  loadBank();
}
function impulse(sec, decay) {
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < 40 ? i / 40 : 1); }
  return b;
}
async function loadBank() {
  try {
    const man = await (await fetch('sfx/manifest.json')).json();
    await Promise.all(Object.entries(man).map(async ([k, v]) => {
      try { const ab = await (await fetch('sfx/' + v.f)).arrayBuffer(); BANK[k] = await ctx.decodeAudioData(ab); } catch (e) { }
    }));
  } catch (e) { }
  S.loaded = true;
  startAmbience();
}
export const now = () => ctx ? ctx.currentTime : 0;
export function setVolume(v) { if (BUS.master) BUS.master.gain.value = v; }
export function suspend(on) { if (!ctx) return; try { on ? ctx.suspend() : ctx.resume(); } catch (e) { } }
const pick = (...ks) => { const a = ks.filter(k => BANK[k]); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };

// --- voce generica ---
function voice(k, dest, o = {}) {
  const buf = BANK[k]; if (!buf || !ctx) return null;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = !!o.loop;
  src.playbackRate.value = (o.rate || 1) * (o.rnd === false ? 1 : (.94 + Math.random() * .12));
  const g = ctx.createGain(); g.gain.value = o.vol === undefined ? 1 : o.vol;
  let head = src;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp || 20000; head.connect(f); head = f;
  head.connect(g); g.connect(dest);
  const off = o.off !== undefined ? o.off : (o.loop ? Math.random() * buf.duration : 0);
  src.start(ctx.currentTime + (o.wait || 0), off, o.dur);
  return { src, g, f };
}
// 2D
export function play(k, o = {}) { return voice(k, BUS[o.bus || 'sfx'], o); }

// --- spazializzazione con occlusione: la distanza percepita è quella "lungo la casa" ---
function occl(x, y, z) {
  const L = S.L, lv = levelOf(y);
  const straight = Math.hypot(x - L.x, y - L.y, z - L.z);
  let pd = straight;
  try { pd = H.nav ? pathDist(L.x, L.z, L.lv, x, z, lv) : straight; } catch (e) { }
  pd = Math.max(straight, pd);
  const o = Math.min(1, Math.max(0, (pd - straight) / 7 + (lv !== L.lv ? .35 : 0)));
  return { pd, o };
}
function placePanner(p, x, y, z, pd) {
  const L = S.L, dx = x - L.x, dy = y - L.y, dz = z - L.z, d = Math.hypot(dx, dy, dz) || 1, k = pd / d;
  const px = L.x + dx * k, py = L.y + dy * k, pz = L.z + dz * k;
  if (p.positionX) { p.positionX.value = px; p.positionY.value = py; p.positionZ.value = pz; } else p.setPosition(px, py, pz);
}
function panner(ref) {
  const p = ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.3; p.maxDistance = 60;
  p.connect(BUS.sfx);
  const s1 = ctx.createGain(); s1.gain.value = S.room.big ? 0 : .5; p.connect(s1); s1.connect(BUS.sendS);
  const s2 = ctx.createGain(); s2.gain.value = S.room.big ? .5 : 0; p.connect(s2); s2.connect(BUS.sendL);
  return p;
}
S.room = { big: false };
export function at(k, x, y, z, o = {}) {
  if (!ctx || !BANK[k]) return null;
  const { pd, o: oc } = occl(x, y, z);
  const p = panner(o.ref || 1.6); placePanner(p, x, y, z, pd);
  return voice(k, p, { ...o, lp: Math.min(o.lp || 20000, 20000 * (1 - oc) + 700 * oc), vol: (o.vol === undefined ? 1 : o.vol) * (1 - oc * .45) });
}
// sorgente persistente che segue un oggetto (es. il carillon della Signora)
export function loopAt(k, o = {}) {
  if (!ctx || !BANK[k]) return { upd() { }, vol() { }, stop() { } };
  const p = panner(o.ref || 1.6), v = voice(k, p, { ...o, loop: true, rnd: false });
  let tv = o.vol || 1, cur = 0, last = 0;
  v.g.gain.value = 0;
  return {
    upd(x, y, z) {
      const t = ctx.currentTime; if (t - last < .2) return; last = t;
      const { pd, o: oc } = occl(x, y, z); placePanner(p, x, y, z, pd);
      v.f.frequency.setTargetAtTime(20000 * (1 - oc) + 600 * oc, t, .1);
      v.g.gain.setTargetAtTime(tv * (1 - oc * .5), t, .25);
    },
    vol(a) { tv = a; },
    rate(r) { v.src.playbackRate.setTargetAtTime(r, ctx.currentTime, .2); },
    stop() { try { v.g.gain.setTargetAtTime(0, ctx.currentTime, .2); v.src.stop(ctx.currentTime + 1); } catch (e) { } }
  };
}

// --- ascoltatore ---
export function listen(x, y, z, yaw, lv) {
  S.L.x = x; S.L.y = y; S.L.z = z; S.L.lv = lv;
  if (!ctx) return;
  const l = ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
  else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
  // riverbero in base alla stanza
  const r = roomAt(x, z, lv);
  if (r) {
    const area = (r.r[2] - r.r[0]) * (r.r[3] - r.r[1]), big = area > 50;
    if (big !== S.room.big || r !== S.room.r) {
      S.room = { big, r };
      BUS.sendS.gain.setTargetAtTime(big ? .1 : (/bagno/.test(r.id) ? .55 : .3), ctx.currentTime, .4);
      BUS.sendL.gain.setTargetAtTime(big ? .35 : 0, ctx.currentTime, .4);
    }
  }
  // pioggia: più forte vicino alle finestre
  if (AMB.rain) {
    let dmin = 9; for (const w of H.windows) if (w.lv === lv) dmin = Math.min(dmin, Math.hypot(w.x - x, w.z - z));
    AMB.rain.g.gain.setTargetAtTime(.12 + .35 * Math.max(0, 1 - dmin / 6), ctx.currentTime, .5);
    if (AMB.win) AMB.win.g.gain.setTargetAtTime(.5 * Math.max(0, 1 - dmin / 3.5), ctx.currentTime, .5);
  }
}

// --- ambiente ---
const AMB = {};
function startAmbience() {
  AMB.rain = voice('rain', BUS.amb, { loop: true, vol: .2, lp: 2600, rnd: false });
  AMB.win = voice('window_rain', BUS.amb, { loop: true, vol: 0, rnd: false });
  AMB.hum = voice('amb_hum', BUS.amb, { loop: true, vol: .1, rnd: false });
  AMB.drone = voice('creepy', BUS.mus, { loop: true, vol: 0, rnd: false }) || voice('drone', BUS.mus, { loop: true, vol: 0, rnd: false });
  AMB.tension = voice('chase', BUS.mus, { loop: true, vol: 0, rnd: false }) || voice('tension', BUS.mus, { loop: true, vol: 0, rnd: false });
  AMB.freezer = voice('freezer', BUS.amb, { loop: true, vol: .25, rnd: false });
  AMB.hell = voice('hell', BUS.mus, { loop: true, vol: 0, rnd: false, lp: 1200 });
}
export function ambienceOn(on) { if (BUS.amb) BUS.amb.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .8); }

// --- regia della tensione ---
// stato: 0 calma, 1 sospetto, 2 caccia, 3 vicina e tu nascosto
let hbNext = 0;
export const TENSION = { level: 0, dist: 99, hidden: false };
export function director(dt, t) {
  if (!ctx || !AMB.drone) return;
  const T = TENSION, c = ctx.currentTime;
  const near = Math.max(0, 1 - T.dist / 12);
  AMB.drone.g.gain.setTargetAtTime(T.level >= 1 ? .35 + near * .3 : near * .25, c, 1.2);
  AMB.tension.g.gain.setTargetAtTime(T.level === 2 ? .7 : 0, c, T.level === 2 ? .3 : 2.5);
  AMB.hell.g.gain.setTargetAtTime(T.hidden && T.dist < 5 ? .25 : 0, c, .8);
  // battito del cuore: più veloce quando è vicina
  const bpm = T.level === 2 ? 150 : (T.dist < 6 ? 95 + (6 - T.dist) * 10 : 0);
  if (bpm && c > hbNext) { heartbeat(T.level === 2 ? .9 : .55 + near * .3); hbNext = c + 60 / bpm; }
}
function heartbeat(v) {
  const t = ctx.currentTime;
  for (const [dt, f, a] of [[0, 58, 1], [.16, 50, .7]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t + dt); o.frequency.exponentialRampToValueAtTime(f, t + dt + .08);
    g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(v * a * .9, t + dt + .012); g.gain.exponentialRampToValueAtTime(.001, t + dt + .22);
    o.connect(g); g.connect(BUS.ui); o.start(t + dt); o.stop(t + dt + .3);
  }
}
export function duck(a = .25, sec = 1.5) { if (!ctx) return; const t = ctx.currentTime; BUS.duck.gain.cancelScheduledValues(t); BUS.duck.gain.setTargetAtTime(a, t, .03); BUS.duck.gain.setTargetAtTime(1, t + sec, .6); }

// --- rumore: la Signora ascolta ---
export function noise(x, z, lv, loud, what = '') {
  for (const f of S.listeners) f(x, z, lv, loud, what);
}

// --- suoni di gioco ---
const SURF = { tile: ['step_tile1', 'step_tile2', 'step_tile3', 'step_tile4'], soft: ['step_soft1', 'step_soft2', 'step_soft3', 'step_soft4'], wood: ['step_wood1', 'step_wood2', 'step_wood3', 'step_wood4', 'step_wood5', 'step_wood6'] };
export function surfaceOf(floor) { return /tiles|marble|concrete/.test(floor) ? 'tile' : /carpet|velour/.test(floor) ? 'soft' : 'wood'; }
export function stepPlayer(surf, run, crouch) { const k = pick(...SURF[surf]); if (k) play(k, { vol: run ? .55 : crouch ? .12 : .28, rate: run ? 1.05 : .95 }); }
export function stepMonster(x, y, z, surf, run) { const k = pick(...SURF[surf]); if (k) at(k, x, y, z, { vol: run ? 1.3 : 1, rate: .72, ref: 2.2 }); }
export function doorSnd(x, y, z, open, metal) {
  if (metal) { at(open ? 'metal_open' : 'metal_close', x, y + 1, z, { vol: .9 }); return; }
  const k = open ? pick('door_open1', 'door_open2', 'door_open3', 'door_open4') : pick('door_close1', 'door_close2', 'door_close3', 'door_close4');
  if (k) at(k, x, y + 1, z, { vol: .8 });
  if (open && Math.random() < .5) { const c = pick('door_creak', 'door_creak2'); if (c) at(c, x, y + 1, z, { vol: .5 }); }
}
export function locked(x, y, z) { at(pick('locked', 'lock_rattle'), x, y + 1, z, { vol: .8 }); }
export function creak(x, y, z, v = .6) { const k = pick('creak1', 'creak2', 'creak3'); if (k) at(k, x, y, z, { vol: v }); }
export function screech(x, y, z) { const k = pick('screech1', 'screech2', 'screech3'); if (k) at(k, x, y + 1.8, z, { vol: 1.4, ref: 4 }); duck(.4, 1); }
export function growl(x, y, z, v = .9) { const k = pick('growl1', 'growl2', 'growl3', 'sbreath'); if (k) at(k, x, y + 1.8, z, { vol: v, ref: 2.2 }); }
export function sniff(x, y, z) { if (BANK.sbreath) at('sbreath', x, y + 1.7, z, { vol: .9, rate: .8 }); }
export function jumpscare() { play('jump1', { vol: 1.3, bus: 'ui' }); const k = pick('screech1', 'screech2', 'screech3'); if (k) play(k, { vol: 1.2, bus: 'ui' }); duck(.1, 2.5); }
export function eat(v = 1) { const k = pick('eat1', 'eat2', 'eat3', 'eat4'); if (k) play(k, { vol: v, bus: 'ui' }); const b = pick('bone1', 'bone2', 'bone3', 'bone4'); if (b) play(b, { vol: v * .8, wait: .25, bus: 'ui' }); }
export function splat(x, y, z, v = .8) { const k = pick('splat1', 'splat2', 'splat3', 'squelch', 'squelch2'); if (k) at(k, x, y, z, { vol: v }); }
export function scream(female, v = 1, lp = 20000) { const k = female ? pick('scr_f1', 'scr_f2', 'scr_f3', 'scr_f4', 'scr_f5') : pick('scr_m1', 'scr_m2', 'scr_m3'); if (k) play(k, { vol: v, lp, bus: 'ui' }); }
export function breath(v = .4) { const k = pick('pbreath1', 'pbreath2', 'pbreath3', 'pbreath4'); if (k) play(k, { vol: v, bus: 'ui' }); }
export function gasp() { if (BANK.gasp) play('gasp', { vol: .8, bus: 'ui' }); }
export function keys() { if (BANK.keys) play('keys', { vol: .7, bus: 'ui' }); }
export function bodyfall(x, y, z) { if (BANK.bodyfall) at('bodyfall', x, y, z, { vol: 1 }); }
export function glass(x, y, z) { const k = pick('glass', 'glass_small'); if (k) at(k, x, y, z, { vol: 1.1 }); }
export function tick(x, y, z, tock) { const k = tock ? pick('tick1', 'tick3') : pick('tick2', 'tick4'); if (k) at(k, x, y, z, { vol: .35, rnd: false }); }
export function drip(x, y, z) { const k = pick('drip', 'drip1', 'drip2', 'drip3'); if (k) at(k, x, y, z, { vol: .45 }); }
export function thunder(onFlash) {
  if (!ctx) return; const w = .15 + Math.random() * .4;
  if (BANK.thunder) play('thunder', { vol: 1, wait: w, bus: 'amb', rate: .85 + Math.random() * .25 });
  S.maskUntil = ctx.currentTime + w + 2.8; // durante il tuono lei sente meno
  onFlash && onFlash();
}
export function hello() { if (BANK.hello) play('hello', { vol: .8, bus: 'ui' }); }
export function laugh(x, y, z) { const k = pick('cackle', 'laugh2', 'maniac1', 'maniac2', 'maniac3', 'maniac4', 'maniac5', 'maniac6', 'maniac7', 'maniac8', 'maniac9', 'maniac10', 'laugh'); if (k) at(k, x, y + 1.8, z, { vol: 1.1, ref: 2.5 }); }
export function gore(v = 1) { for (const [k, w] of [[pick('splatbig', 'squish1'), 0], [pick('squish2', 'squish3', 'splat1', 'splat2'), .25], [pick('bone1', 'bone2', 'bone3'), .4], [pick('eat1', 'eat2', 'eat3'), .6]]) if (k) play(k, { vol: v, wait: w, bus: 'ui' }); }
export function childScream(female, v = 1) { const k = female ? pick('scr_f1', 'scr_f2', 'scr_f3', 'scr_f4', 'scr_f5') : pick('scr_m1', 'scr_m2', 'scr_m3'); if (k) play(k, { vol: v, rate: 1.35, bus: 'ui' }); }

// --- sintetizzati (niente campione adatto) ---
function noiseBuf() { if (BUS.nb) return BUS.nb; const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return BUS.nb = b; }
let scrubV = null;
export function scrub(on, t = 0) {
  if (!ctx) return;
  if (!scrubV) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .8;
    const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(BUS.sfx); s.start(); scrubV = { g, f };
  }
  const m = on ? .12 + .1 * Math.max(0, Math.sin(t * 9)) : 0;
  scrubV.g.gain.setTargetAtTime(m, ctx.currentTime, .05); scrubV.f.frequency.setTargetAtTime(1100 + 700 * Math.sin(t * 9), ctx.currentTime, .05);
}
export function rustle() {
  if (!ctx) return; const t = ctx.currentTime;
  for (let i = 0; i < 7; i++) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500 + Math.random() * 2500;
    const g = ctx.createGain(); const st = t + i * .06 + Math.random() * .03; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.18, st + .01); g.gain.exponentialRampToValueAtTime(.001, st + .09);
    s.connect(f); f.connect(g); g.connect(BUS.sfx); s.start(st, Math.random()); s.stop(st + .12);
  }
}
export function fire(x, y, z, sec = 3) {
  if (!ctx) return; at('metal_open', x, y + .6, z, { vol: 1 });
  const p = panner(2.5); const { pd } = occl(x, y, z); placePanner(p, x, y, z, pd);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
  const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.2, t + .4); g.gain.setTargetAtTime(0, t + sec, .5);
  s.connect(f); f.connect(g); g.connect(p); s.start(); s.stop(t + sec + 3);
  setTimeout(() => at('metal_close', x, y + .6, z, { vol: 1 }), (sec + .3) * 1000);
}
export function phoneRing(x, y, z, times = 4) {
  if (!ctx) return; const p = panner(2); const { pd } = occl(x, y, z); placePanner(p, x, y, z, pd);
  const t0 = ctx.currentTime;
  for (let r = 0; r < times; r++) for (let i = 0; i < 2; i++) {
    const st = t0 + r * 3 + i * .45;
    for (const f0 of [440, 480]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain();
      o.frequency.value = f0 * 1.9; am.frequency.value = 22; amg.gain.value = .5; am.connect(amg); amg.connect(g.gain);
      g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.12, st + .01); g.gain.setValueAtTime(.12, st + .38); g.gain.linearRampToValueAtTime(0, st + .4);
      o.connect(g); g.connect(p); o.start(st); am.start(st); o.stop(st + .42); am.stop(st + .42);
    }
  }
}
export function ui(kind = 'tap') {
  if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  const f = kind === 'ok' ? 660 : kind === 'bad' ? 160 : 420;
  o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(f, t); if (kind === 'ok') o.frequency.setValueAtTime(f * 1.5, t + .07);
  g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + (kind === 'ok' ? .25 : .1));
  o.connect(g); g.connect(BUS.ui); o.start(t); o.stop(t + .3);
}
export function stinger() { const k = pick('growl3', 'growl2'); if (k) play(k, { vol: .9, rate: .7, bus: 'ui' }); }
export function crunchSnd(x, y, z) { const k = pick('glass_small', 'glass'); if (k) at(k, x, y + .1, z, { vol: .9, rate: 1.6 }); rustle(); }
