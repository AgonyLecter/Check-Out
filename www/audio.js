// CHECK-OUT — audio: registrazioni CC0 (sfx/) + sintesi (Web Audio), suono 3D posizionale. Creato da AgonyApp.
export const AU = { ctx:null, ok:false };
let ctx, noiseB, brownB;
const BANK = {}; let bankReady = false;

function mkNoise(sec, brown){ const b=ctx.createBuffer(1,ctx.sampleRate*sec,ctx.sampleRate), d=b.getChannelData(0); let last=0;
  for (let i=0;i<d.length;i++){ const w=Math.random()*2-1; if (brown){ last=(last+.02*w)/1.02; d[i]=last*3.5; } else d[i]=w; } return b; }
function impulse(dur, decay){ const n=ctx.sampleRate*dur, b=ctx.createBuffer(2,n,ctx.sampleRate);
  for (let c=0;c<2;c++){ const d=b.getChannelData(c); for (let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,decay); } return b; }
const T = w => ctx.currentTime + (w||0);
function noise(loop=true,b){ const s=ctx.createBufferSource(); s.buffer=b||noiseB; s.loop=loop; return s; }
function filt(type,f,q=1){ const b=ctx.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; return b; }
function gain(v=0){ const g=ctx.createGain(); g.gain.value=v; return g; }
function osc(type,f){ const o=ctx.createOscillator(); o.type=type; o.frequency.value=f; return o; }
function env(g,t,a,peak,hold,r){ g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(peak,t+a); g.gain.setValueAtTime(peak,t+a+hold); g.gain.exponentialRampToValueAtTime(.0001,t+a+hold+r); return t+a+hold+r; }
function burst(dest,t,type,f,q,peak,dur){ const n=noise(false), b=filt(type,f,q), g=gain(); n.connect(b); b.connect(g); g.connect(dest); env(g,t,.002,peak,.005,dur); n.start(t,Math.random()); n.stop(t+dur+.1); }

export function auInit(vol=.9){
  if (ctx){ ctx.resume(); return; }
  try { ctx = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){ return; }
  AU.ctx=ctx; AU.ok=true; noiseB=mkNoise(2,false); brownB=mkNoise(4,true);
  const comp=ctx.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=5; comp.connect(ctx.destination);
  AU.master=gain(vol); AU.master.connect(comp);
  AU.sfx=gain(1); AU.sfx.connect(AU.master);
  AU.rev=ctx.createConvolver(); AU.rev.buffer=impulse(2.6,2.2); const rg=gain(.5); AU.rev.connect(rg); rg.connect(AU.master);
  AU.mus=gain(.0); AU.mus.connect(AU.master);
  // tono della stanza + vento
  const rn=noise(true,brownB), rl=filt('lowpass',300); AU.room=gain(.05); rn.connect(rl); rl.connect(AU.room); AU.room.connect(AU.master); rn.start();
  // drone di tensione (sintetico)
  const d1=osc('sine',43), d2=osc('sine',43.7), d3=osc('triangle',64.6), dl=filt('lowpass',260); AU.drone=gain(0);
  d1.connect(dl); d2.connect(dl); d3.connect(dl); dl.connect(AU.drone); AU.drone.connect(AU.master); d1.start(); d2.start(); d3.start();
  // strofinio del panno (loop pilotato)
  const sn=noise(), sb=filt('bandpass',1500,.9); AU.scrub=gain(0); sn.connect(sb); sb.connect(AU.scrub); AU.scrub.connect(AU.sfx); sn.start();
  // aspirapolvere
  const vn=noise(), vb=filt('bandpass',900,.6), vo=osc('sawtooth',118), vf=filt('lowpass',600); AU.vac=gain(0); vn.connect(vb); vb.connect(AU.vac); vo.connect(vf); vf.connect(AU.vac); AU.vac.connect(AU.sfx); vn.start(); vo.start(); AU.vacO=vo;
  // battito
  AU.heartG=gain(0); AU.heartG.connect(AU.master);
  loadBank('sfx/');
}
export function setVol(v){ if (AU.master) AU.master.gain.value=v; }
export const now = () => ctx ? ctx.currentTime : 0;
export function auSuspend(on){ if (!ctx) return; try { on?ctx.suspend():ctx.resume(); } catch(e){} }

async function loadBank(base){
  try { const man=await (await fetch(base+'manifest.json')).json();
    await Promise.all(Object.entries(man).map(async([k,v])=>{ try { const ab=await (await fetch(base+v.f)).arrayBuffer(); BANK[k]={ b:await new Promise((res,rej)=>ctx.decodeAudioData(ab,res,rej)), s:v.s||null }; } catch(e){} }));
    bankReady=true; startLoops(); } catch(e){}
}
const BK=(...ks)=>{ const a=ks.filter(k=>BANK[k]); return a.length?a[Math.random()*a.length|0]:null; };
function smp(k,dest,o={}){ const e=BANK[k]; if (!e||!ctx) return null;
  const s=ctx.createBufferSource(); s.buffer=e.b; s.playbackRate.value=o.rate||1; const g=gain(o.vol===undefined?1:o.vol); s.connect(g);
  let out=g; if (o.lp){ const f=filt('lowpass',o.lp,.7); g.connect(f); out=f; }
  out.connect(dest||AU.sfx); if (o.rev){ const r=gain(o.rev); out.connect(r); r.connect(AU.rev); }
  const t=T(o.w); let off=o.off||0, dur=o.dur;
  if (o.slice!==undefined && e.s && e.s.length){ const sl=e.s[(o.slice<0?Math.random()*e.s.length|0:o.slice)%e.s.length]; off=sl[0]; dur=sl[1]; }
  if (o.rnd && e.b.duration>(o.dur||1)+.2) off=Math.random()*(e.b.duration-(o.dur||1)-.1);
  if (o.loop){ s.loop=true; s.start(t,off); }
  else { const d=dur||(e.b.duration-off); s.start(t,off,d+.05); const ff=Math.min(o.fade||.06,d*.4); g.gain.setValueAtTime(o.vol===undefined?1:o.vol,t+Math.max(0,d-ff)); g.gain.linearRampToValueAtTime(.0001,t+d); }
  return { s, g };
}
export function has(k){ return !!BANK[k]; }
export function play(k,o={}){ return smp(k,o.dest,o); }
function startLoops(){
  const L=(k,g,o={})=>{ if (BANK[k]) smp(k,g,Object.assign({ loop:true, vol:1 },o)); };
  AU.rainS=gain(0); const rl=filt('lowpass',1400); AU.rainS.connect(rl); rl.connect(AU.master); L('rain',AU.rainS);
  AU.droneS=gain(0); AU.droneS.connect(AU.master); L('drone',AU.droneS);
  AU.humS=gain(0); const hl=filt('lowpass',900); AU.humS.connect(hl); hl.connect(AU.master); L('amb_hum',AU.humS);
  AU.tenS=gain(0); AU.tenS.connect(AU.master); L('tension',AU.tenS);
  AU.winS=gain(0); AU.winS.connect(AU.master); L('window_rain',AU.winS);
}

// ===== spazializzazione =====
let LX=0,LY=0,LZ=0;
export function listen(x,y,z,yaw){
  if (!ctx) return; LX=x; LY=y; LZ=z; const L=ctx.listener, fx=-Math.sin(yaw), fz=-Math.cos(yaw), t=ctx.currentTime;
  try { if (L.positionX){ L.positionX.setTargetAtTime(x,t,.02); L.positionY.setTargetAtTime(y,t,.02); L.positionZ.setTargetAtTime(z,t,.02); L.forwardX.setTargetAtTime(fx,t,.02); L.forwardY.setTargetAtTime(0,t,.02); L.forwardZ.setTargetAtTime(fz,t,.02); L.upX.value=0; L.upY.value=1; L.upZ.value=0; }
    else { L.setPosition(x,y,z); L.setOrientation(fx,0,fz,0,1,0); } } catch(e){}
}
// occlusione: se la sorgente è dietro muri/su un altro piano, filtro passa-basso
let OCC = null; export function setOcclusion(fn){ OCC=fn; }
function pan(x,y,z,ref=1.6,rev=.3){
  const p=ctx.createPanner(); p.panningModel='HRTF'; p.distanceModel='inverse'; p.refDistance=ref; p.rolloffFactor=1.3; p.maxDistance=60;
  if (p.positionX){ p.positionX.value=x; p.positionY.value=y; p.positionZ.value=z; } else p.setPosition(x,y,z);
  const occ = OCC ? OCC(x,y,z) : 0;
  if (occ>0){ const f=filt('lowpass', 4500-occ*3900, .7); p.connect(f); f.connect(AU.sfx); const s=gain(rev+occ*.3); f.connect(s); s.connect(AU.rev); }
  else { p.connect(AU.sfx); const s=gain(rev); p.connect(s); s.connect(AU.rev); }
  return p;
}
function movePan(p,x,y,z){ const t=ctx.currentTime; if (p.positionX){ p.positionX.setTargetAtTime(x,t,.05); p.positionY.setTargetAtTime(y,t,.05); p.positionZ.setTargetAtTime(z,t,.05); } else p.setPosition(x,y,z); }
export function at(k,x,y,z,o={}){ if (!ctx||!BANK[k]) return null; return smp(k, pan(x,y,z,o.ref||1.8,o.rv===undefined?.3:o.rv), o); }

// ===== ambiente =====
export function setAmb({ rain=0, drone=0, hum=0, inside=1, tension=0 }={}){
  if (!ctx) return; const t=ctx.currentTime;
  if (AU.rainS) AU.rainS.gain.setTargetAtTime(rain*.55,t,.5);
  if (AU.droneS) AU.droneS.gain.setTargetAtTime(drone*.4,t,.8);
  if (AU.humS) AU.humS.gain.setTargetAtTime(hum*.35,t,.4); if (AU.tenS) AU.tenS.gain.setTargetAtTime(tension*.5,t,.6); if (AU.winS) AU.winS.gain.setTargetAtTime(rain*.25,t,.5);
  AU.drone.gain.setTargetAtTime(drone*.07,t,.8);
}
export function setScrub(a,tm){ if (!ctx) return; const m=.55+.45*Math.sin(tm*14);
  if (AU.mopS){ AU.mopS.gain.setTargetAtTime(a*.5,ctx.currentTime,.05); AU.scrub.gain.setTargetAtTime(a*.02*m,ctx.currentTime,.03); if (a>.3 && Math.random()<.02) smp(BK('slime','squelch'),AU.sfx,{vol:.25*a,rate:.9+Math.random()*.3,dur:.5,rnd:true}); return; }
  AU.scrub.gain.setTargetAtTime(a*.12*m,ctx.currentTime,.03); }
export function setVac(a){ if (!ctx) return; AU.vac.gain.setTargetAtTime(a*.22,ctx.currentTime,.15); AU.vacO.frequency.setTargetAtTime(90+a*40,ctx.currentTime,.3); }
let hb=0; export function heartTick(dt, rate){ if (!ctx || rate<=0) return; hb-=dt; if (hb>0) return; hb=60/rate; const t=T();
  if (BANK.heart){ smp('heart',AU.master,{vol:Math.min(1,.25+rate/200),rate:1}); return; }
  [0,.16].forEach((d,k)=>{ const o=osc('sine',k?52:60), g=gain(); o.connect(g); g.connect(AU.master); o.frequency.setValueAtTime(k?60:70,t+d); o.frequency.exponentialRampToValueAtTime(30,t+d+.15); env(g,t+d,.005,k?.35:.5,.02,.16); o.start(t+d); o.stop(t+d+.3); }); }

// ===== passi del giocatore =====
export function step(surf, wet, run, soft){
  if (!ctx) return; const v=(run?1.25:.85)*(soft?.55:1);
  if (BANK.step_wood1){ const k = surf==='carpet' ? BK('step_soft1','step_soft2','step_soft3','step_soft4') : surf==='wood' ? BK('step_wood1','step_wood2','step_wood3','step_wood4','step_wood5','step_wood6') : BK('step_tile1','step_tile2','step_tile3','step_tile4');
    smp(k,AU.sfx,{ vol:(surf==='carpet'?.9:surf==='wood'?.75:.6)*v, rate:(surf==='concrete'?.85:1)*(.94+Math.random()*.12), lp: surf==='concrete'?2500:8000 });
    if (surf==='wood' && Math.random()<.14) smp(BK('creak1','creak2','creak3'),AU.sfx,{vol:.4*v,rate:.85+Math.random()*.3});
    if (wet) smp(BK('squelch','squelch2'),AU.sfx,{vol:.35,rate:1.2+Math.random()*.2}); return; }
  const t=T(), f= surf==='carpet'?320 : surf==='wood'?480 : surf==='concrete'?650 : 900;
  burst(AU.sfx,t,'bandpass',f*(.85+Math.random()*.3),1.2,.16*v,.07);
  const o=osc('sine',62+Math.random()*20), og=gain(); o.connect(og); og.connect(AU.sfx); env(og,t,.002,.12*v,.01,.06); o.start(t); o.stop(t+.12);
}
export function creakAt(x,y,z,vol=.5){ if (!ctx) return; const k=BK('creak1','creak2','creak3'); if (k) smp(k,pan(x,y,z,1.6,.4),{vol,rate:.7+Math.random()*.4}); }

// ===== la Signora =====
// passi scalzi pesanti, lenti, con il legno che scricchiola
export function signoraStep(x,y,z,run){
  if (!ctx) return; const p=pan(x,y+.05,z,2.2,.45), t=T();
  const o=osc('sine',58), g=gain(); o.connect(g); g.connect(p); o.frequency.setValueAtTime(72,t); o.frequency.exponentialRampToValueAtTime(34,t+.25); env(g,t,.004,run?.9:.65,.03,.3); o.start(t); o.stop(t+.5);
  burst(p,t,'lowpass',run?900:520,1,run?.45:.3,.12);
  const ck=BK('creak1','creak2','creak3'); if (ck && Math.random()<(run?.35:.55)) smp(ck,p,{vol:run?.7:.6,rate:.55+Math.random()*.3});
}
export function signoraBreath(x,y,z){ if (!ctx) return; const k=BK('sbreath','growl1','growl2'); if (k) smp(k,pan(x,y+2.1,z,1.2,.35),{vol:.9,rate:.9+Math.random()*.15}); }
export function screechAt(x,y,z,vol=1){ if (!ctx) return; const k=BK('screech1','screech2','screech3'); if (k){ smp(k,pan(x,y+2,z,3,.5),{vol:vol*1.4,rate:.82+Math.random()*.12}); return; } }
export function eatAt(x,y,z,vol=1){ if (!ctx) return; const k=BK('eat1','eat2','eat3','eat4','splat1','splat2','splat3','bone1','bone2'); if (k) smp(k,pan(x,y+.8,z,2,.4),{vol:vol,rate:.85+Math.random()*.2}); }
export function screamAt(x,y,z,female,vol=1){ if (!ctx) return; const k=female?BK('scr_f1','scr_f2','scr_f3','scr_f4','scr_f5'):BK('scr_m1','scr_m2','scr_m3'); if (k) smp(k,pan(x,y+1.5,z,3,.6),{vol:vol*1.2}); }
export function doorAt(x,y,z,kind){ if (!ctx) return; const p=pan(x,y+1.1,z,2,.4);
  if (kind==='open'){ smp(BK('door_open1','door_open2','door_open3','door_open4'),p,{vol:.8,rate:.95+Math.random()*.1}); if (Math.random()<.5) smp(BK('door_creak','door_creak2'),p,{vol:.45,rate:.9+Math.random()*.2}); }
  else if (kind==='slam') smp(BK('slam','slam2'),p,{vol:1.2});
  else if (kind==='close') smp(BK('door_close1','door_close2','door_close3','door_close4'),p,{vol:.85});
  else if (kind==='locked') { smp('locked',p,{vol:.9}); smp('lock_rattle',p,{vol:.7,w:.2}); }
  else if (kind==='metal_open') smp('metal_open',p,{vol:.8});
  else if (kind==='metal_close') smp('metal_close',p,{vol:.9});
  else if (kind==='bang') { for (let i=0;i<3;i++) smp(BK('bang1','bang2','bang3'),p,{vol:.9,w:i*.45,rate:.9}); }
}

// ninna nanna canticchiata a bocca chiusa: voce sintetica con vibrato e formanti, posizionale
const MELODY = [ // [semitono da La3, durata in battiti] — melodia originale
  [7,1],[5,.5],[3,.5],[5,1],[0,1],[3,1.5],[2,.5],[0,2],
  [3,1],[5,.5],[7,.5],[8,1],[7,1],[5,1.5],[3,.5],[2,2],
  [7,1],[5,.5],[3,.5],[5,1],[0,1],[-2,1],[0,.5],[2,.5],[3,1],[0,3],
];
export function humStart(){
  if (!ctx) return null;
  const p=pan(0,0,0,1.4,.55), out=gain(0), f1=filt('bandpass',420,4), f2=filt('bandpass',1050,7), lp=filt('lowpass',1800);
  const o=osc('sawtooth',220), o2=osc('sawtooth',220.8), vib=osc('sine',5.2), vg=gain(3.2);
  vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
  const mix=gain(.5); o.connect(mix); o2.connect(mix); mix.connect(f1); mix.connect(f2); const f2g=gain(.35); f2.connect(f2g); f1.connect(lp); f2g.connect(lp); lp.connect(out); out.connect(p);
  // respiro tra le frasi
  o.start(); o2.start(); vib.start();
  let i=0, next=T(.1), alive=true, vol=0, beat=.62;
  const sched=()=>{ if (!alive) return; while (next < ctx.currentTime+.6){ const [st,d]=MELODY[i%MELODY.length]; const f=220*Math.pow(2,st/12), dur=d*beat;
      o.frequency.setTargetAtTime(f,next,.04); o2.frequency.setTargetAtTime(f*1.004,next,.04);
      out.gain.setTargetAtTime(vol*.5,next,.03); out.gain.setTargetAtTime(vol*.32,next+dur*.6,.1);
      if (i%MELODY.length===7||i%MELODY.length===15) out.gain.setTargetAtTime(0,next+dur*.85,.05);
      next+=dur; i++; if (i%MELODY.length===0){ out.gain.setTargetAtTime(0,next,.1); next+=1.6; } } };
  const iv=setInterval(sched,200); sched();
  return {
    pos(x,y,z){ movePan(p,x,y+2.2,z); },
    vol(v){ vol=v; },
    speed(b){ beat=b; },
    stop(){ alive=false; clearInterval(iv); out.gain.setTargetAtTime(0,ctx.currentTime,.2); setTimeout(()=>{ try{ o.stop(); o2.stop(); vib.stop(); }catch(e){} },1200); }
  };
}
// carillon (menu, momenti di calma)
export function musicBox(vol=.12){
  if (!ctx) return; if (BANK.musicbox){ smp('musicbox',AU.master,{vol:vol*4}); return 60; } const t0=T(.05); let t=t0; const beat=.42;
  for (const [st,d] of MELODY){ const f=440*Math.pow(2,st/12); [1,2.01,3.02].forEach((h,k)=>{ const o=osc(k?'sine':'triangle',f*h), g=gain(); o.connect(g); g.connect(AU.master); const r=gain(.25); g.connect(r); r.connect(AU.rev); env(g,t,.002,vol/(k+1),.01,1.6-k*.4); o.start(t); o.stop(t+2); }); t+=d*beat; }
  return t-t0;
}

// ===== effetti vari =====
export function glassAt(x,y,z,vol=1){ if (!ctx) return; if (BANK.glass_small){ smp('glass_small',pan(x,y,z,1.8,.4),{vol,rate:.9+Math.random()*.4}); return; } const p=pan(x,y,z), t=T(); for (let i=0;i<6;i++) burst(p,t+i*.03,'highpass',4000+Math.random()*3000,2,.3*vol,.06); }
export function dragAt(x,y,z,vol=.7,dur=1){ if (!ctx) return; if (BANK.drag){ smp('drag',pan(x,y,z,2,.35),{vol,rnd:true,dur}); return; } const p=pan(x,y,z), t=T(); const n=noise(false), b=filt('bandpass',300,1.4), g=gain(); n.connect(b); b.connect(g); g.connect(p); env(g,t,.05,vol*.4,dur,.2); n.start(t); n.stop(t+dur+.3); }
export function thump(x,y,z,vol=.6){ if (!ctx) return; const p=pan(x,y,z,2), t=T(); const o=osc('sine',65), g=gain(); o.connect(g); g.connect(p); o.frequency.setValueAtTime(80,t); o.frequency.exponentialRampToValueAtTime(30,t+.3); env(g,t,.004,vol,.03,.35); o.start(t); o.stop(t+.6); burst(p,t,'lowpass',700,1,vol*.5,.12); }
export function rattleAt(x,y,z,vol=1){ if (!ctx) return; const p=pan(x,y,z,2.4,.5), t=T(); for (let i=0;i<14;i++) burst(p,t+i*.045+Math.random()*.02,'bandpass',2600+Math.random()*1800,6,.5*vol*(1-i/16),.035); }
export function bagRustle(){ if (!ctx) return; const t=T(); for (let i=0;i<8;i++) burst(AU.sfx,t+i*.05,'highpass',2500+Math.random()*2000,1,.08,.05); }
export function spray(){ if (!ctx) return; const t=T(), n=noise(false), b=filt('highpass',3500), g=gain(); n.connect(b); b.connect(g); g.connect(AU.sfx); env(g,t,.02,.22,.45,.2); n.start(t); n.stop(t+.8); }
export function incinerator(x,y,z){ if (BANK.metal_open) smp('metal_open',pan(x,y,z,2,.4),{vol:.8}); if (!ctx) return; const p=pan(x,y,z,2.5,.5), t=T(); const n=noise(false,brownB), b=filt('lowpass',500), g=gain(); n.connect(b); b.connect(g); g.connect(p); env(g,t,.3,.9,1.6,1.2); n.start(t); n.stop(t+3.4);
  const o=osc('sawtooth',55), og=gain(), of=filt('lowpass',200); o.connect(of); of.connect(og); og.connect(p); env(og,t,.4,.3,1.4,1); o.start(t); o.stop(t+3); if (BANK.metal_hit) smp('metal_hit',p,{vol:.7}); }
export function thunder(w=0, vol=1){ if (!ctx) return; if (BANK.thunder){ smp('thunder',AU.master,{vol:.9*vol,w,rate:.85+Math.random()*.25,lp:2400}); return; } const t=T(w), n=noise(false,brownB), b=filt('lowpass',180), g=gain(); n.connect(b); b.connect(g); g.connect(AU.master); env(g,t,.1,1.2*vol,1,3); n.start(t); n.stop(t+4.5); }
export function clockTick(x,y,z,tock){ if (!ctx) return; const p=pan(x,y,z,1,.2); const k=tock?BK('tick1','tick3'):BK('tick2','tick4'); if (k){ smp(k,p,{vol:.5}); return; } burst(p,T(),'bandpass',tock?1900:2500,8,.22,.025); }
export function phoneRing(){ if (!ctx) return ()=>{}; if (!BANK.phone){ let on=true; const ring=()=>{ if (!on) return; const t=T(); for (let k=0;k<2;k++){ [440,480].forEach(f=>{ const o=osc('sine',f), g=gain(); o.connect(g); g.connect(AU.sfx); env(g,t+k*.5,.01,.08,.38,.05); o.start(t+k*.5); o.stop(t+k*.5+.5); }); } setTimeout(ring,3000); }; ring(); return ()=>{ on=false; }; } if (BANK.phone){ const r=smp('phone',AU.sfx,{loop:true,vol:.6}); return ()=>{ try { r.g.gain.setTargetAtTime(0,ctx.currentTime,.05); r.s.stop(ctx.currentTime+.3); } catch(e){} }; } return ()=>{}; }
export function machineBeep(){ if (!ctx) return; const t=T(), o=osc('sine',1000), g=gain(); o.connect(g); g.connect(AU.sfx); env(g,t,.005,.18,.35,.05); o.start(t); o.stop(t+.5); if (BANK.tape) smp('tape',AU.sfx,{vol:.5,w:.5}); }
export function voice(dur=4, pitch=210){ if (!ctx) return; const t0=T(), out=gain(), bp=filt('bandpass',1300,1.1); out.connect(bp); bp.connect(AU.sfx);
  const o=osc('sawtooth',pitch), f1=filt('bandpass',700,6), f2=filt('bandpass',1700,8); o.connect(f1); o.connect(f2); f1.connect(out); f2.connect(out);
  let t=t0; out.gain.setValueAtTime(0,t0); while (t<t0+dur){ const s=.07+Math.random()*.15; out.gain.setValueAtTime(0,t); out.gain.linearRampToValueAtTime(.16,t+s*.3); out.gain.linearRampToValueAtTime(0,t+s); f1.frequency.setValueAtTime(400+Math.random()*600,t); f2.frequency.setValueAtTime(1100+Math.random()*1200,t); o.frequency.setValueAtTime(pitch*(.85+Math.random()*.3),t); t+=s+(Math.random()<.18?.3:.02); }
  o.start(t0); o.stop(t0+dur+.2); burst(AU.sfx,t0,'highpass',4000,1,.04,dur); }
export function ui(k){ if (!ctx) return; const t=T();
  if (k==='click'){ const o=osc('square',1800), g=gain(); o.connect(g); g.connect(AU.sfx); env(g,t,.001,.03,.005,.02); o.start(t); o.stop(t+.05); }
  else if (k==='paper'){ if (BANK.paper) smp('paper',AU.sfx,{vol:.6,rnd:true,dur:.6}); else burst(AU.sfx,t,'highpass',2000,1,.1,.2); }
  else if (k==='type'){ if (BANK.typing) smp('typing',AU.sfx,{slice:-1,vol:.3,rate:.95+Math.random()*.1}); else burst(AU.sfx,t,'bandpass',2500,4,.06,.02); }
  else if (k==='pc'){ if (BANK.pc_boot) smp('pc_boot',AU.sfx,{vol:.5}); }
  else if (k==='item'){ [0,.09].forEach((d,i)=>{ const o=osc('sine',i?1320:990), g=gain(); o.connect(g); g.connect(AU.sfx); env(g,t+d,.003,.12,.03,.4); o.start(t+d); o.stop(t+d+.5); }); }
  else if (k==='bad'){ const o=osc('sawtooth',140), g=gain(), f=filt('lowpass',600); o.connect(f); f.connect(g); g.connect(AU.sfx); env(g,t,.01,.15,.2,.2); o.start(t); o.stop(t+.5); }
  else if (k==='coins'){ for (let i=0;i<6;i++){ const o=osc('triangle',1800+Math.random()*900), g=gain(); o.connect(g); g.connect(AU.sfx); env(g,t+i*.06,.001,.08,.01,.2); o.start(t+i*.06); o.stop(t+i*.06+.3); } }
}
export function stinger(big){ if (!ctx) return; const k=big?BK('jump1','screech2'):BK('growl3','growl2'); if (k){ smp(k,AU.master,{vol:big?.9:.5}); return; } }
export function jumpscare(){ if (!ctx) return; smp('jump1',AU.master,{vol:1.3}); smp(BK('screech1','screech2','screech3'),AU.master,{vol:1.3,w:.05}); smp('hell',AU.master,{vol:.8,w:.1}); }
export function bite(){ if (!ctx) return; smp('bite',AU.master,{vol:1.3}); smp(BK('bone1','bone3'),AU.master,{vol:1.2,w:.1}); smp(BK('splat1','splat2'),AU.master,{vol:1,w:.2}); smp('bodyfall',AU.master,{vol:.9,w:.8}); }
export function gasp(){ if (!ctx) return; smp(BK('gasp'),AU.sfx,{vol:.8}); }
export function breathPlayer(vol=.4){ if (!ctx) return; const pk=BK('pbreath1','pbreath2','pbreath3','pbreath4'); if (pk){ smp(pk,AU.sfx,{vol:vol*1.1}); return; } const t=T(); [0,.55].forEach((d,k)=>{ const n=noise(false), b=filt('bandpass',k?800:1200,1), g=gain(); n.connect(b); b.connect(g); g.connect(AU.sfx); env(g,t+d,.15,vol*.18,.1,.25); n.start(t+d,Math.random()); n.stop(t+d+.6); }); }
export function whisper(){ if (!ctx) return; const k=BK('growl3','laugh'); if (k) smp(k,AU.sfx,{vol:.35,rev:.7,rate:.75,lp:900}); }
export function hello(){ if (!ctx) return; smp('hello',AU.sfx,{vol:.8,rev:.5}); }
export function crying(x,y,z){ if (!ctx) return; if (BANK.crying) smp('crying',pan(x,y+1,z,1.5,.5),{vol:.5,rnd:true,dur:4}); }
export function laugh(x,y,z){ if (!ctx) return; if (BANK.laugh) smp('laugh',pan(x,y+2,z,2,.6),{vol:.5,rate:.8}); }
