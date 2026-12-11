// CHECK-OUT — "cervello della Signora": sensi (vista con luce, udito lungo la casa, fiuto), sospetto,
// stati (ronda, indagine, caccia, ricerca, controllo nascondiglio), porte, anti-incastro, animazioni vere.
import * as THREE from 'three';
import { H, LV_Y, levelOf, inStair, stairY, collide, losClear, nearestNode, findPath, pathDist, openDoor, roomAt, randomPointIn, ROOMS, HK, HATCH } from './house.js';
import * as SND from './sound.js';

export const M = {
  anim: { walk: 'Walk_Loop', chase: 'Zombie_Walk_Fwd_Loop', idle: 'Idle_Loop', check: 'Zombie_Scratch' },
  x: 21, z: 12, y: LV_Y[1], lv: 1, yaw: 0, state: 'idle', sus: 0, speed: 0, path: null, pi: 0, tgt: null,
  lastSeen: null, lastHeard: null, seenHide: null, timer: 0, char: null, active: false, stuckT: 0, lastPos: { x: 0, z: 0 },
  stepT: 0, voiceT: 3, hum: null, night: 1, script: null, seesPlayer: false, frozen: false, waitT: 0, searchList: [], debug: ''
};
const R = .38;
// --- MEMORIA: la strega impara ---
export const MEM = (() => { try { return Object.assign({ rooms: {}, hides: {}, lures: 0, caught: 0, games: 0 }, JSON.parse(localStorage.getItem('cdz_mem') || '{}')); } catch (e) { return { rooms: {}, hides: {}, lures: 0, caught: 0, games: 0 }; } })();
export function memSave() { try { localStorage.setItem('cdz_mem', JSON.stringify(MEM)); } catch (e) { } }
export function learnRoom(id, w = 1) { if (!id) return; MEM.rooms[id] = Math.min(30, (MEM.rooms[id] || 0) + w); }
export function learnHide(h, w = 1) { const i = H.hides.indexOf(h); if (i < 0) return; MEM.hides[i] = Math.min(10, (MEM.hides[i] || 0) + w); memSave(); }
const hideFav = h => MEM.hides[H.hides.indexOf(h)] || 0;
export let CB = {};
// parametri per notte (strega "Normale")
const TUNE = [null,
  { walk: 1.3, inv: 1.85, chase: 3.4, sight: 14, hear: 1.3, react: 1.3 },
  { walk: 1.4, inv: 2.0, chase: 3.6, sight: 16, hear: 1.5, react: 1.55 },
  { walk: 1.5, inv: 2.15, chase: 3.8, sight: 18, hear: 1.75, react: 1.8 }];
// --- MODALITÀ: quanto è cattiva ---
// spd velocità, sight/hear/react sensi, hide fiuto sui nascondigli, grab portata della presa, lost quanto ti insegue alla cieca,
// ambush agguati sulle porte, days giorni prima del forno, room = rispetta la cameretta chiusa, night0 notte di partenza
export const DIFF = {
  facile: { name: 'Facile', desc: 'Più lenta, ci vede e ci sente meno, 6 giorni', spd: .86, sight: .78, hear: .72, react: .78, hide: .5, grab: .8, lost: 3, ambush: .4, days: 6, room: true, night0: 0 },
  normale: { name: 'Normale', desc: 'La strega vera. 5 giorni', spd: 1, sight: 1, hear: 1, react: 1, hide: 1, grab: .92, lost: 4.5, ambush: 1, days: 5, room: true, night0: 0 },
  difficile: { name: 'Difficile', desc: 'Più veloce, fiuta i nascondigli, 4 giorni', spd: 1.07, sight: 1.15, hear: 1.25, react: 1.25, hide: 1.4, grab: 1, lost: 6, ambush: 1.6, days: 4, room: true, night0: 0 },
  estrema: { name: 'Estrema', desc: 'Non perdona. Entra anche in cameretta. 3 giorni', spd: 1.13, sight: 1.3, hear: 1.5, react: 1.5, hide: 1.9, grab: 1.05, lost: 8, ambush: 2.4, days: 3, room: false, night0: 1 },
};
// --- REGISTA: la strega si calibra su come giochi ---
// skill (-1..1) sale se scappi, eviti le cacce, resti nascosta a lungo; scende se ti prende spesso e in fretta.
// In partita alterna tensione e respiro: dopo una caccia ti lascia respirare, se non vi incontrate da troppo viene a cercarti.
export const DIR = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('cdz_dir') || '{}'); } catch (e) { } return Object.assign({ mode: 'normale', adapt: true, skill: {} }, d, { calmT: 0, quietT: 0 }); })();
export function dirSave() { try { localStorage.setItem('cdz_dir', JSON.stringify({ mode: DIR.mode, adapt: DIR.adapt, skill: DIR.skill })); } catch (e) { } }
export const D = () => DIFF[DIR.mode] || DIFF.normale;
export const skill = () => DIR.adapt ? (DIR.skill[DIR.mode] || 0) : 0;
export function dirAdjust(v) { if (!DIR.adapt) return; DIR.skill[DIR.mode] = Math.max(-1, Math.min(1, (DIR.skill[DIR.mode] || 0) + v)); dirSave(); }
// rabbia: ogni passo avanti del bambino verso la fuga la rende più veloce e attenta
const T = () => {
  const b = TUNE[Math.min(3, M.night)], d = D(), k = skill(), r = 1 + Math.min(6, M.rage || 0) * .05;
  const hunt = DIR.adapt && DIR.quietT > 100 ? 1.06 : 1, calm = DIR.adapt && DIR.calmT > 0 ? .9 : 1;
  const sp = d.spd * (1 + k * .07) * hunt * calm, se = 1 + k * .15;
  return { walk: b.walk * r * sp, inv: b.inv * r * sp, chase: b.chase * Math.min(1.15, r) * d.spd * (1 + k * .05), sight: b.sight * r * d.sight * se, hear: b.hear * r * d.hear * se, react: b.react * r * d.react * se };
};

export function monsterInit(char, night) {
  M.char = char; M.night = night;
  char.grp.scale.setScalar(1.3);
  M.hum = { upd() { }, vol() { }, stop() { } };
  SND.S.listeners.length = 0;
  SND.S.listeners.push(hearNoise);
}
export function monsterPlace(x, z, lv, state = 'patrol') {
  M.x = x; M.z = z; M.lv = lv; M.y = LV_Y[lv]; M.state = state; M.sus = 0; M.path = null; M.tgt = null; M.timer = 0; M.lastSeen = null; M.seenHide = null; M.active = true; M.script = null; M.frozen = false; M.waitT = 0;
}

// --- udito ---
function hearNoise(x, z, lv, loud, what) {
  if (!M.active || M.frozen || M.script) return;
  if (SND.now() < SND.S.maskUntil) loud *= .35; // il tuono copre i rumori
  const d = pathDist(M.x, M.z, M.lv, x, z, lv);
  let heard = loud * T().hear / (1 + d / 6);
  if ((what === 'fire' || what === 'oven' || what === 'cage' || what === 'boards' || what === 'safe') && d < 40) heard = Math.max(heard, .6);
  if (what === 'blood' && d < 22) heard = Math.max(heard, .5); // annusa il sangue
  if (what === 'carillon' && d < 30) heard = Math.max(heard, .62); // la musichetta la fa impazzire
  // ha imparato il trucco dei biscotti: va a cercare chi l'ha lanciato
  if (what === 'cookie') { MEM.lures++; memSave(); if (MEM.lures > 3 && Math.random() < .65 && CB.thrower) { const t = CB.thrower(); x = t.x + (Math.random() - .5) * 3; z = t.z + (Math.random() - .5) * 3; lv = t.lv; CB.say && CB.say('learn_lure'); } }
  if (heard < .18) return;
  M.lastHeard = { x, z, lv, t: performance.now() };
  if (M.state === 'chase') return;
  if (heard > .45 || M.state === 'investigate' || M.state === 'search') goInvestigate(x, z, lv, heard > .55);
  else { M.sus = Math.min(1, M.sus + heard * .8); if (M.sus > .5) goInvestigate(x, z, lv, false); else SND.growl(M.x, M.y, M.z, .5); }
}
function goInvestigate(x, z, lv, fast) {
  if (M.state !== 'investigate') { SND.growl(M.x, M.y, M.z, .9); M.debug = 'sente'; }
  M.state = 'investigate'; M.timer = 0; M.fast = fast; setGoal(x, z, lv);
}

// --- percorso ---
// la cameretta chiusa a chiave: lei non entra (la chiave ce l'ha, ma ti lascia lì a marcire); ascolta dalla porta
const inRoom = (x, z, lv) => lv === 1 && x < 8 && z < 8;
const lockedRoom = (x, z, lv) => D().room && CB.roomLocked && CB.roomLocked() && inRoom(x, z, lv) && !inRoom(M.x, M.z, M.lv);
function setGoal(x, z, lv) {
  if (lockedRoom(x, z, lv)) { x = 9.0; z = 4; lv = 1; if (M.state !== 'chase') { M.lurkAfter = true; M.lurkYaw = -Math.PI / 2; } }
  M.tgt = { x, z, lv };
  const a = nearestNode(M.x, M.z, M.lv), b = nearestNode(x, z, lv);
  M.path = findPath(a, b); M.pi = 0;
  // salta il primo nodo se è già alle spalle
  if (M.path && M.path.length > 1) {
    const n0 = H.nav[M.path[0]], n1 = H.nav[M.path[1]];
    if (n0.lv === M.lv && Math.hypot(n1.x - M.x, n1.z - M.z) < Math.hypot(n1.x - n0.x, n1.z - n0.z)) M.pi = 1;
  }
  M.stuckT = 0;
}
function curWaypoint() {
  if (!M.tgt) return null;
  // se il bersaglio è visibile e libero, vai dritto
  if (M.tgt.lv === M.lv && losClear(M.lv, M.x, M.z, M.tgt.x, M.tgt.z, false) && Math.hypot(M.tgt.x - M.x, M.tgt.z - M.z) < 9 && !inStair(M.x, M.z)) return M.tgt;
  if (!M.path || M.pi >= M.path.length) return M.tgt;
  return H.nav[M.path[M.pi]];
}
// muovi verso il waypoint; true se arrivata al bersaglio finale
function moveAlong(dt, speed) {
  const w = curWaypoint(); if (!w) return true;
  const dx = w.x - M.x, dz = w.z - M.z, d = Math.hypot(dx, dz);
  const final = w === M.tgt;
  if (d < (final ? .45 : .35)) {
    if (final) return true;
    // attraversa una porta: aprila se chiusa
    M.pi++;
    // la botola: si cala giù (o risale) per la scala a pioli
    const n0 = M.path && H.nav[M.path[M.pi - 1]], n1 = M.path && H.nav[M.path[M.pi]];
    if (n0 && n1 && n0.tag === 'hatch' && n1.tag === 'hatch' && n1.lv !== M.lv) {
      if (HATCH.locked) { M.path = null; M.tgt = null; return true; }
      M.lv = n1.lv; M.y = LV_Y[n1.lv]; M.x = n1.x; M.z = n1.z; M.waitT = .9;
      SND.creak(HATCH.x, LV_Y[0], HATCH.z, 1); SND.creak(HATCH.x, LV_Y[2] + 1, HATCH.z, 1);
    }
    return false;
  }
  // porte sul tragitto
  for (const door of Object.values(H.doors)) {
    if (door.lv !== M.lv || door.locked) continue;
    const cx = door.a === 'x' ? door.c : door.p, cz = door.a === 'x' ? door.p : door.c;
    if (Math.hypot(cx - M.x, cz - M.z) < 1.3 && door.target < 1) {
      openDoor(door, M.x, M.z, 1); door.speed = M.state === 'chase' ? 4 : 2;
      SND.doorSnd(cx, LV_Y[M.lv], cz, true, door.metal);
      M.waitT = M.state === 'chase' ? .1 : .45; return false;
    }
  }
  const ty = Math.atan2(dx, dz);
  let dy = ty - M.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
  M.yaw += dy * Math.min(1, dt * (M.state === 'chase' ? 8 : 4));
  const s = speed * dt * (Math.abs(dy) > 1.6 ? .3 : 1);
  M.x += dx / d * s; M.z += dz / d * s;
  M.speed = speed;
  return false;
}

// --- vista ---
const _v = new THREE.Vector3();
function seePlayer(P) {
  if (P.hide || P.dead) return 0;
  const plv = P.lv;
  if (plv !== M.lv && !(inStair(P.x, P.z) || inStair(M.x, M.z))) return 0;
  const dx = P.x - M.x, dz = P.z - M.z, d = Math.hypot(dx, dz);
  if (d > T().sight) return 0;
  // campo visivo 120° (alle spalle sente solo se vicinissimo)
  let a = Math.atan2(dx, dz) - M.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  if (Math.abs(a) > 1.05 && d > 1.6) return 0;
  if (Math.abs(P.y - M.y) > 1.8) return 0;
  if (!losClear(plv === M.lv ? M.lv : plv, M.x, M.z, P.x, P.z, true)) return 0;
  let v = 1 - d / T().sight;
  v *= P.torch ? 1.15 : .85;
  v *= P.crouch ? .55 : 1;
  v *= P.moving ? 1 : .7;
  if (d < 2.2) v = Math.max(v, .9);
  return v;
}

// --- aggiornamento ---
export function updMonster(dt, P, cb) {
  const ch = M.char; if (!ch) return;
  if (!M.active) { ch.grp.visible = false; M.hum.vol(0); return; }
  ch.grp.visible = true;
  if (!M.humReal && SND.S.loaded) { M.hum = SND.loopAt('musicbox', { vol: .9, ref: 1.4, rate: .82 }); M.humReal = true; }
  if (M.frozen) { ch.mixer.update(dt); return; }
  const tu = T();
  M.timer += dt; M.voiceT -= dt;
  DIR.calmT = Math.max(0, DIR.calmT - dt); DIR.quietT += dt;
  if (M.waitT > 0) M.waitT -= dt;

  // sensi
  const vis = seePlayer(P); M.seesPlayer = vis > 0;
  let moving = false, speed = 0;
  if (M.script) { runScript(dt, P, cb); moving = !!M.script && M.waitT <= 0; }
  else if (vis > 0 && M.state !== 'grab') {
    M.sus = Math.min(1.5, M.sus + vis * dt * 2.2 * tu.react); DIR.quietT = 0;
    M.lastSeen = { x: P.x, z: P.z, lv: P.lv, t: performance.now() };
    M.learnT = (M.learnT || 0) + dt; if (M.learnT > 1) { M.learnT = 0; learnRoom((roomAt(P.x, P.z, P.lv) || {}).id); }
    if (M.sus > 1 && M.state !== 'chase') startChase(P);
    else if (M.sus > .35 && M.state !== 'chase' && M.state !== 'investigate') goInvestigate(P.x, P.z, P.lv, false);
  } else if (M.state !== 'chase') M.sus = Math.max(0, M.sus - dt * .12);

  // ha visto dove ti sei nascosto?
  if (P.hide && P.hideT < .1 && (M.seesPlayerPrev || M.state === 'chase') && Math.hypot(P.hide.x - M.x, P.hide.z - M.z) < 14 && M.seenHide !== P.hide) {
    M.seenHide = P.hide; M.lastSeen = { x: P.hide.out.x, z: P.hide.out.z, lv: P.hide.lv, t: performance.now() };
    if (!M.script) { M.state = 'search'; M.timer = 0; buildSearch(P); SND.growl(M.x, M.y, M.z, 1); }
  }
  M.seesPlayerPrev = vis > 0;

  if (!M.script) switch (M.state) {
    case 'patrol': {
      if (!M.tgt || M.timer > 40) pickPatrol(P);
      if (M.waitT <= 0 && moveAlong(dt, tu.walk)) {
        if (M.lurkAfter) { M.lurkAfter = false; M.state = 'lurk'; M.timer = 0; M.lurkFor = 7 + Math.random() * 7; if (M.lurkYaw !== undefined) M.yaw = M.lurkYaw; }
        else { M.state = 'idle'; M.timer = 0; M.idleFor = 2 + Math.random() * 4; }
      }
      moving = M.waitT <= 0; speed = tu.walk; break;
    }
    case 'lurk': { // immobile e muta sulla soglia, aspetta che tu esca
      if (M.timer > M.lurkFor) { M.state = 'patrol'; M.tgt = null; if (Math.random() < .5) SND.laugh(M.x, M.y, M.z); }
      break;
    }
    case 'idle': {
      if (M.timer > M.idleFor) { M.state = 'patrol'; M.tgt = null; }
      break;
    }
    case 'investigate': {
      const sp = M.fast ? tu.inv * 1.15 : tu.inv;
      if (M.waitT <= 0 && moveAlong(dt, sp)) { M.state = 'search'; M.timer = 0; buildSearch(P); SND.sniff(M.x, M.y, M.z); }
      moving = M.waitT <= 0; speed = sp; if (M.timer > 25) { M.state = 'patrol'; M.tgt = null; }
      break;
    }
    case 'chase': {
      if (vis > 0) { M.lostT = 0; if (M.timer % .3 < dt || !M.path) setGoal(P.x, P.z, P.lv); }
      else {
        M.lostT = (M.lostT || 0) + dt;
        if (M.lastSeen && (!M.tgt || M.tgt.x !== M.lastSeen.x)) setGoal(M.lastSeen.x, M.lastSeen.z, M.lastSeen.lv);
      }
      const arrived = M.waitT <= 0 && moveAlong(dt, tu.chase);
      moving = M.waitT <= 0; speed = tu.chase;
      if ((arrived && vis <= 0) || M.lostT > D().lost) {
        dirAdjust(.05); DIR.calmT = 25 - skill() * 10; // le sei sfuggita: impara, ma ti lascia respirare un po'
        M.state = 'search'; M.timer = 0; M.sus = .6; buildSearch(P); SND.growl(M.x, M.y, M.z, 1);
      }
      break;
    }
    case 'search': {
      // controlla i punti della lista (nascondigli vicini compresi)
      if (!M.cur && M.searchList.length) { M.cur = M.searchList.shift(); setGoal(M.cur.x, M.cur.z, M.cur.lv); }
      if (M.cur) {
        if (M.waitT <= 0 && moveAlong(dt, tu.inv * .85)) {
          if (M.cur.hide) { M.state = 'checkHide'; M.timer = 0; M.checking = M.cur.hide; M.yaw = M.cur.hide.yaw; ch.play(M.anim.check, .3, false); SND.sniff(M.x, M.y, M.z); }
          M.cur = null;
        }
        moving = M.waitT <= 0 && M.state === 'search'; speed = tu.inv * .85;
      }
      if (M.state === 'search' && !M.cur && !M.searchList.length) { if (M.lastSeen && CB.trap) CB.trap(M.x, M.z, M.lv); M.state = 'patrol'; M.tgt = null; M.sus = .2; }
      if (M.timer > 30) { M.state = 'patrol'; M.tgt = null; M.searchList.length = 0; M.cur = null; }
      break;
    }
    case 'checkHide': {
      // apre/annusa il nascondiglio: se ci sei dentro, la sua faccia si avvicina alla fessura
      { const h = M.checking; if (P.hide === h && h.kind !== 'letto' && M.timer < 1.3) { const k = (HK[h.kind] || HK.armadio).k, fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw);
        const tx = h.x + fx * (k + .5), tz = h.z + fz * (k + .5), a = Math.min(1, dt * 3); M.x += (tx - M.x) * a; M.z += (tz - M.z) * a; M.yaw = Math.atan2(-fx, -fz); M.closeFace = true; } }
      if (M.timer > 1.3) {
        const h = M.checking;
        const chance = Math.min(.92, (.1 * M.night + hideFav(h) * .12 + (P.breathing ? .5 : 0)) * D().hide * (1 + skill() * .3));
        CB.checkHide && CB.checkHide(h, P.hide === h);
        if (P.hide === h && (M.seenHide === h || Math.random() < chance)) { learnHide(h, 2); MEM.caught++; memSave(); cb.caughtInHide(h); M.state = 'grab'; M.timer = 0; }
        else { M.state = 'search'; M.timer = 0; if (M.seenHide === h) M.seenHide = null; if (P.hide === h) { learnHide(h, 1); dirAdjust(.03); CB.say && CB.say('close_call'); } }
      }
      break;
    }
    case 'grab': break;
  }

  if (!M.script && M.state !== 'chase' && M.state !== 'grab' && CB.guard) { M.guardT = (M.guardT || 0) - dt; if (M.guardT <= 0) { M.guardT = .5; CB.guard(M); } }
  // collisione con muri e porte chiuse (niente attraversamenti)
  const p = { x: M.x, z: M.z };
  if (!inStair(M.x, M.z) && !(M.state === 'checkHide' && M.closeFace)) collide(p, M.lv, R * .8);
  if (M.state !== 'checkHide') M.closeFace = false;
  M.x = p.x; M.z = p.z;
  // scala
  if (inStair(M.x, M.z)) { M.y = stairY(M.z); M.lv = levelOf(M.y); } else M.y = LV_Y[M.lv];

  // anti-incastro
  if (moving && M.waitT <= 0) {
    M.stuckT += dt;
    if (M.stuckT > 1.5) {
      const mv = Math.hypot(M.x - M.lastPos.x, M.z - M.lastPos.z);
      if (mv < .25) {
        M.unstuck = (M.unstuck || 0) + 1;
        if (M.unstuck > 2 && M.path && M.pi < M.path.length) { const n = H.nav[M.path[M.pi]]; if (!playerLooksAt(P, n.x, n.z) && !lockedRoom(n.x, n.z, n.lv)) { M.x = n.x; M.z = n.z; M.lv = n.lv; M.y = n.y; } M.unstuck = 0; }
        else if (M.tgt) setGoal(M.tgt.x, M.tgt.z, M.tgt.lv);
      } else M.unstuck = 0;
      M.stuckT = 0; M.lastPos.x = M.x; M.lastPos.z = M.z;
    }
  }

  // presa: vicina al giocatore non nascosto
  if (!P.hide && !P.dead && M.state !== 'grab' && !M.script && Math.abs(P.y - M.y) < 1.2 && Math.hypot(P.x - M.x, P.z - M.z) < D().grab && (M.state === 'chase' || vis > 0)) {
    M.state = 'grab'; M.timer = 0; cb.caught();
  }

  // animazioni
  if (!M.script && M.state !== 'grab' && M.state !== 'checkHide') {
    if (moving && M.speed > .1) ch.play(M.state === 'chase' ? M.anim.chase : M.anim.walk, .25, true, M.state === 'chase' ? M.speed * .8 : M.speed * .85);
    else ch.play(M.anim.idle, .35);
  }
  ch.mixer.update(dt);
  witchBody(dt, P);
  ch.grp.position.set(M.x, M.y, M.z); ch.grp.rotation.y = M.yaw;

  // passi
  if (moving && M.speed > .1) {
    M.stepT -= dt * M.speed * (M.state === 'chase' ? 1.15 : 1);
    if (M.stepT <= 0) { M.stepT = .62; const r = roomAt(M.x, M.z, M.lv); SND.stepMonster(M.x, M.y, M.z, SND.surfaceOf(r ? r.floor : 'wood'), M.state === 'chase'); if (Math.random() < .08) SND.creak(M.x, M.y, M.z, .5); }
  }
  // voce: carillon in ronda, versi in ricerca, silenzio + strillo in caccia
  M.hum.upd(M.x, M.y + 1.5, M.z);
  M.hum.vol(M.lurkAfter || M.state === 'lurk' ? 0 : M.state === 'patrol' || M.state === 'idle' ? .85 : M.state === 'investigate' ? .4 : 0);
  if (M.voiceT <= 0) {
    M.voiceT = 4 + Math.random() * 6;
    if (M.state === 'search' || M.state === 'investigate') (Math.random() < .5 ? SND.laugh(M.x, M.y, M.z) : SND.growl(M.x, M.y, M.z, .8));
    else if (M.state === 'patrol' && Math.random() < .35) (Math.random() < .5 ? SND.laugh(M.x, M.y, M.z) : SND.sniff(M.x, M.y, M.z));
  }
}
// postura: ingobbita, la testa che scatta di lato e ti fissa quando ti vede
const _hq = new THREE.Quaternion(), _e = new THREE.Euler();
function witchBody(dt, P) {
  const b = M.char.bones; if (!b.Head) return;
  M.twT = (M.twT || 0) - dt; if (M.twT <= 0) { M.twT = .15 + Math.random() * (M.state === 'chase' ? .5 : 2.2); M.tw = (Math.random() - .5) * (M.state === 'lurk' ? 1.2 : .7); }
  M.twC = (M.twC || 0) + ((M.tw || 0) - (M.twC || 0)) * Math.min(1, dt * 25);
  if (b.spine_02) b.spine_02.quaternion.multiply(_hq.setFromEuler(_e.set(.32, 0, 0)));
  if (b.neck_01) b.neck_01.quaternion.multiply(_hq.setFromEuler(_e.set(-.25, 0, 0)));
  b.Head.quaternion.multiply(_hq.setFromEuler(_e.set(-.1, 0, M.twC)));
}
function playerLooksAt(P, x, z) { const dx = x - P.x, dz = z - P.z; let a = Math.atan2(-dx, -dz) - P.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return Math.abs(a) < .8 && Math.hypot(dx, dz) < 15; }

function startChase(P) {
  CB.spotted && CB.spotted();
  M.state = 'chase'; M.timer = 0; M.lostT = 0; M.sus = 1.5;
  SND.screech(M.x, M.y, M.z); setTimeout(() => SND.laugh(M.x, M.y, M.z), 500); setGoal(P.x, P.z, P.lv); M.debug = 'caccia';
}
// ronda: preferisce le stanze vicine al giocatore ma non sempre (pressione senza trucchi)
function pickPatrol(P) {
  // agguato: dal secondo giorno a volte si apposta su una porta della stanza dove sei
  const calm = DIR.adapt && DIR.calmT > 0;
  if (!calm && M.night >= 2 && Math.random() < (.18 + Math.min(4, M.rage || 0) * .03) * D().ambush * (1 + skill() * .4)) {
    const pr = roomAt(P.x, P.z, P.lv);
    const doors = pr ? Object.values(H.doors).filter(d => !d.ext && !d.locked && d.lv === pr.lv && d.rooms.includes(pr.id)) : [];
    if (doors.length) {
      const d = doors[Math.floor(Math.random() * doors.length)], cx = d.a === 'x' ? d.c : d.p, cz = d.a === 'x' ? d.p : d.c;
      const other = d.rooms.find(r => r !== pr.id), orr = other && H.rooms[other];
      if (orr) {
        const ox = (orr.r[0] + orr.r[2]) / 2, oz = (orr.r[1] + orr.r[3]) / 2, n = d.a === 'x' ? [Math.sign(ox - cx), 0] : [0, Math.sign(oz - cz)];
        const tx = cx + n[0] * .9, tz = cz + n[1] * .9;
        setGoal(tx, tz, d.lv); M.lurkAfter = true; M.lurkYaw = Math.atan2(cx - tx, cz - tz); M.timer = 0; return;
      }
    }
  }
  const rooms = ROOMS.filter(r => r.id !== (roomAt(M.x, M.z, M.lv) || {}).id && (r.lv !== 2 || !HATCH.locked));
  let r;
  // stanze dove ti ha già visto o preso: ci torna più spesso
  const tot = rooms.reduce((a, r) => a + (MEM.rooms[r.id] || 0), 0);
  if (tot > 3 && Math.random() < .45) { let k = Math.random() * tot; r = rooms.find(rr => (k -= (MEM.rooms[rr.id] || 0)) <= 0) || rooms[0]; }
  else if (!calm && Math.random() < (DIR.adapt && DIR.quietT > 100 ? .85 : .4 + .1 * M.night + skill() * .1)) {
    rooms.sort((a, b) => Math.hypot((a.r[0] + a.r[2]) / 2 - P.x, (a.r[1] + a.r[3]) / 2 - P.z) + Math.abs(a.lv - P.lv) * 8 - Math.hypot((b.r[0] + b.r[2]) / 2 - P.x, (b.r[1] + b.r[3]) / 2 - P.z) - Math.abs(b.lv - P.lv) * 8);
    r = rooms[Math.floor(Math.random() * 3)];
  } else r = rooms[Math.floor(Math.random() * rooms.length)];
  const pt = randomPointIn(r.id, .45);
  setGoal(pt.x, pt.z, pt.lv); M.timer = 0;
}
function buildSearch(P) {
  const c = M.lastSeen && performance.now() - M.lastSeen.t < 15000 ? M.lastSeen : (M.lastHeard || { x: M.x, z: M.z, lv: M.lv });
  const list = [];
  // nascondigli vicini al punto: quello visto per primo
  // i nascondigli preferiti dal bambino vengono controllati per primi (ha imparato)
  const hides = H.hides.filter(h => h.lv === c.lv).map(h => ({ h, d: Math.hypot(h.x - c.x, h.z - c.z) - hideFav(h) * 2.5 })).filter(o => o.d < 9).sort((a, b) => a.d - b.d);
  if (M.seenHide) list.push({ x: M.seenHide.out.x, z: M.seenHide.out.z, lv: M.seenHide.lv, hide: M.seenHide });
  for (const o of hides.slice(0, 1 + Math.min(2, M.night - 1) + (MEM.caught > 2 ? 1 : 0) + (D().hide > 1.2 ? 1 : 0) + (skill() > .5 ? 1 : 0))) if (o.h !== M.seenHide) list.push({ x: o.h.out.x, z: o.h.out.z, lv: o.h.lv, hide: o.h });
  const rm = roomAt(c.x, c.z, c.lv);
  if (rm) { const p = randomPointIn(rm.id, .45); list.push(p); }
  M.searchList = list; M.cur = null;
}

// --- copione (tutorial / filmati) ---
export function runAlong(points, onEnd, speed) {
  M.script = { pts: points.slice(), onEnd, speed: speed || T().walk };
  M.active = true; M.state = 'script';
  const p = M.script.pts.shift(); setGoal(p.x, p.z, p.lv);
}
function runScript(dt, P, cb) {
  const s = M.script; const ch = M.char;
  const v = seePlayer(P);
  if (v > .35 && Math.hypot(P.x - M.x, P.z - M.z) < 7) { M.script = null; M.lastSeen = { x: P.x, z: P.z, lv: P.lv, t: performance.now() }; startChase(P); return; }
  if (M.waitT > 0) { ch.play(M.anim.idle, .3); return; }
  if (moveAlong(dt, s.speed)) {
    if (s.pts.length) { const p = s.pts.shift(); if (p.wait) { M.waitT = p.wait; } setGoal(p.x, p.z, p.lv); }
    else { const f = s.onEnd; M.script = null; M.state = 'patrol'; M.tgt = null; f && f(); }
  }
  ch.play(M.anim.walk, .25, true, s.speed * .85);
  M.speed = s.speed;
}
export function monsterForget() { M.sus = 0; M.lastSeen = null; M.seenHide = null; M.searchList.length = 0; M.cur = null; if (M.state !== 'script') { M.state = 'patrol'; M.tgt = null; } }
