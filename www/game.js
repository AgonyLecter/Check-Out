// CHECK-OUT — horror in prima persona. Sei l'addetto alle pulizie notturne di Villa Serena. Creato da AgonyApp.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as A from './audio.js';
import { mulberry32, bloodTex2, texFootprint, texHand, texCookie, texSheets, texLipstick, setAniso } from './tex.js';
import { buildVilla, loadModels, LV_Y, STAIRS, ROOMS, losNav } from './villa.js';
import { Signora, gloveMat, makeHand, poseHand, placeHand, POSE } from './signora.js';
import { remainsGeo, fleshMat, corpse } from './gore.js';
import { GUESTS, RULES, VOICEMAIL, MAIL, OLD_REVIEWS, LORE, SHOP, NIGHTS, ROOM_NAMES } from './data.js';

const PI=Math.PI, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const $=s=>document.querySelector(s), show=(el,v=true)=>el.classList.toggle('hide',!v);
const rnd=Math.random, pick=a=>a[Math.floor(rnd()*a.length)];
const _v=new THREE.Vector3(), _v2=new THREE.Vector3(), _q=new THREE.Quaternion();
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window);
if (!IS_TOUCH) document.body.classList.add('desk');

// ================= SALVATAGGIO =================
const KEY='checkout_v1';
const DEF=()=>({ night:0, money:0, owned:[], loadout:[], strikes:0, saved:0, fled:false, hungerPrev:2, lore:[], reviews:[], code:false, set:{ sens:1, vol:.9, q: IS_TOUCH?1:2 }, started:false, warned:false });
let S; try { S=Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY)||'{}')); } catch(e){ S=DEF(); }
S.set=Object.assign(DEF().set,S.set||{});
const save=()=>{ try { localStorage.setItem(KEY,JSON.stringify(S)); } catch(e){} };
const owns=id=>S.owned.includes(id);

// ================= RENDERER =================
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance' });
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.35; renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x07090e); scene.fog=new THREE.FogExp2(0x07090e,.04);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.04,60); scene.add(camera);
const hemi=new THREE.HemisphereLight(0x6a7fa8,0x2a1c14,.3); scene.add(hemi);
const moon=new THREE.DirectionalLight(0x8090c0,.06); moon.position.set(-10,20,8); scene.add(moon);
// torcia
const torch=new THREE.SpotLight(0xfff2e2,18,18,.5,.75,2); torch.castShadow=true; torch.shadow.mapSize.set(1024,1024); torch.shadow.camera.near=.12; torch.shadow.camera.far=17; torch.shadow.bias=-.0006; torch.shadow.normalBias=.02;
torch.map=texCookie(); scene.add(torch); scene.add(torch.target);
// fascio volumetrico della torcia (cono additivo) e pulviscolo
const beamMat=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, fog:false, uniforms:{ uK:{ value:.0 }, uCol:{ value:new THREE.Color(1,.93,.82) } },
  vertexShader:'varying float vL; varying vec3 vN; varying vec3 vV; void main(){ vL=uv.y; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader:'uniform float uK; uniform vec3 uCol; varying float vL; varying vec3 vN; varying vec3 vV; void main(){ float edge=pow(abs(dot(vN,vV)),1.6); float a=uK*edge*pow(vL,1.5)*smoothstep(.0,.35,1.-vL)*.022; gl_FragColor=vec4(uCol*a,1.); }' });
const beamG=new THREE.ConeGeometry(2.4,7,48,1,true); beamG.translate(0,-3.5,0); beamG.rotateX(-PI/2); const beam=new THREE.Mesh(beamG,beamMat); beam.renderOrder=2; beam.frustumCulled=false; scene.add(beam);
const dustG=new THREE.BufferGeometry(); { const a=[]; for (let i=0;i<220;i++) a.push((Math.random()-.5)*3,(Math.random()-.5)*3,-Math.random()*5); dustG.setAttribute('position',new THREE.Float32BufferAttribute(a,3)); }
const dust=new THREE.Points(dustG,new THREE.PointsMaterial({ color:0xfff0d8, size:.005, transparent:true, opacity:.3, depthWrite:false, blending:THREE.AdditiveBlending })); dust.frustumCulled=false; scene.add(dust);
const torchFill=new THREE.PointLight(0xffe8d0,.5,1.4,2); scene.add(torchFill); const faceLight=new THREE.PointLight(0xffd0b0,0,2.5,2); scene.add(faceLight);
// lampade pratiche (pool)
const POOL=[]; for (let i=0;i<6;i++){ const l=new THREE.PointLight(0xffaa66,0,6,2); scene.add(l); POOL.push(l); }
// ambiente riflessi (pannelli tenui)
{ const pm=new THREE.PMREMGenerator(renderer), es=new THREE.Scene(); es.background=new THREE.Color(0x050506);
  const m=new THREE.MeshBasicMaterial({ color:new THREE.Color(.5,.55,.7) }); for (let i=0;i<4;i++){ const p=new THREE.Mesh(new THREE.PlaneGeometry(1,3),m); p.position.set(Math.cos(i*1.6)*4,1,Math.sin(i*1.6)*4); p.lookAt(0,0,0); es.add(p); }
  const w=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({ color:new THREE.Color(1.5,1.2,.9) })); w.position.set(0,4,0); w.rotation.x=PI/2; es.add(w);
  scene.environment=pm.fromScene(es,.04).texture; }

// post-processing: grana, vignetta, aberrazione, pericolo, sangue sulla lente, modalità telecamera
const FX={ uniforms:{ tDiffuse:{ value:null }, uT:{ value:0 }, uDanger:{ value:0 }, uHurt:{ value:0 }, uCam:{ value:0 }, uFade:{ value:0 }, uRes:{ value:new THREE.Vector2(1,1) }, uSat:{ value:.92 } },
  vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform sampler2D tDiffuse; uniform float uT,uDanger,uHurt,uCam,uFade,uSat; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv=vUv, c=uv-.5; float r2=dot(c,c);
      if (uCam>.5){ uv=.5+c*(1.-.18*r2); uv.y+= (h(vec2(floor(uT*20.),floor(uv.y*60.)))-.5)*.002; }
      float ca=uDanger*.005+uHurt*.01; vec2 dir=c*ca*(1.+r2*3.);
      vec3 col=vec3(texture2D(tDiffuse,uv+dir).r, texture2D(tDiffuse,uv).g, texture2D(tDiffuse,uv-dir).b);
      float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,uSat);
      col=mix(col, col*vec3(1.06,1.0,.92), smoothstep(.0,.5,l)); col=mix(col, col*vec3(.85,.95,1.15), 1.-smoothstep(.0,.25,l)); col=pow(col,vec3(.95));
      if (uCam>.5){ float y=l*5.5; col=vec3(y*.72,y*.95,y*.75); col*=.85+.15*sin(uv.y*uRes.y*1.6); col+= (h(uv*uRes+uT)-.5)*.16; col*=1.-r2*1.6; }
      float n=h(uv*uRes+fract(uT*7.13)*100.)-.5; col+=n*(.012+uDanger*.03)*(1.-l*.6);
      float vig=smoothstep(.9,.2,r2*(1.2+uDanger*1.4)); col*=mix(.55,1.,vig);
      float pulse=.5+.5*sin(uT*7.); col=mix(col,col*vec3(1.25,.45,.4)+vec3(.05,0,0),uDanger*(1.-vig)*(.6+.4*pulse));
      col=mix(col,vec3(.35,0,0)+col*vec3(.6,.1,.1),uHurt*.7);
      col*=1.-uFade;
      gl_FragColor=vec4(col,1.);
    }` };
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.3,.6,1.0); composer.addPass(bloom);
const fxPass=new ShaderPass(FX); composer.addPass(fxPass); composer.addPass(new OutputPass());
const FXU=fxPass.uniforms;
function applyQuality(){
  const q=+S.set.q, dpr=Math.min(devicePixelRatio||1,2), pr=q===0?Math.min(dpr,1)*.6 : q===1?Math.min(dpr,1.5)*.75 : Math.min(dpr,2)*.9;
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth,innerHeight,false); composer.setPixelRatio(pr); composer.setSize(innerWidth,innerHeight);
  bloom.enabled=q>=1; torch.castShadow=q>=1; torch.shadow.mapSize.set(q===2?1024:512,q===2?1024:512); if (torch.shadow.map){ torch.shadow.map.dispose(); torch.shadow.map=null; }
  FXU.uRes.value.set(innerWidth*pr,innerHeight*pr); setAniso(q===2?8:4);
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize',applyQuality);

// ================= CARICAMENTO =================
const MODEL_IDS=['ArmChair_01','Chandelier_02','ClassicConsole_01','ClassicNightstand_01','GothicBed_01','GothicCabinet_01','GothicCommode_01','Rockingchair_01','Sofa_01','Television_01','WetFloorSign_01','WoodenChair_01','WoodenTable_01','antique_ceramic_vase_01','bleach_bottle','classic_laptop','dining_chair_02','dining_table','electric_stove','fancy_picture_frame_01','gothic_coffee_table','hanging_picture_frame_02','metal_trash_can','multi_cleaner_bottle','ornate_mirror_01','painted_wooden_cabinet','plastic_crate_02','pot_enamel_01','rubber_duck_toy','standing_picture_frame_01','steel_frame_shelves_01','trashbag','vintage_day_bed','vintage_grandfather_clock_01','vintage_oil_lamp','vintage_suitcase','vintage_wooden_drawer_01','wall_clock','wheelchair_01','wine_bottles_01','wooden_bookshelf_worn','wooden_broom','wooden_bucket_01'];
const ASSETS={};
let V=null, SIG=null, HANDS=null, READY=false;
async function load(){
  const bar=$('#loadBar'); let p1=0,p2=0; const upd=()=>bar.style.width=Math.round((p1*.7+p2*.3)*100)+'%';
  const ld=new GLTFLoader(), tl=new THREE.TextureLoader();
  const get=u=>new Promise(r=>ld.load(u,g=>r(g),undefined,()=>r(null))), tex=u=>new Promise(r=>tl.load(u,t=>r(t),undefined,()=>r(null)));
  const [models,hl,hr,hd,hc,hn]=await Promise.all([ loadModels(MODEL_IDS,f=>{ p1=f; upd(); }), get('models/hand_l.json'), get('models/hand_r.json'), get('models/head.json'), tex('models/head_col.jpg'), tex('models/head_nrm.jpg') ]);
  p2=1; upd();
  if (hc){ hc.colorSpace=THREE.SRGBColorSpace; hc.flipY=false; } if (hn) hn.flipY=false;
  Object.assign(ASSETS,{ handL:hl, handR:hr, head:hd, headCol:hc, headNrm:hn, gloveM:gloveMat(0xd9ac22,1) });
  applyQuality();
  V=buildVilla(scene,models,+S.set.q);
  SIG=new Signora(scene,ASSETS); SIG.setVisible(false);
  buildViewModel();
  A.setOcclusion((x,y,z)=>{ const lv=lvOfY(y); let o=0; if (lv!==P.lv) o+=.75; else if (!losWalls(P.x,P.z,x,z,lv)) o+=.55; return Math.min(1,o); });
  READY=true; show($('#loading'),false); toTitle();
}

// ================= STATO =================
const P={ x:18.5, z:3, y:LV_Y[0], lv:0, yaw:PI/2, pitch:0, vx:0, vz:0, stair:null, crouch:0, crouchOn:false, run:false, stam:1, torchOn:true, carrying:0, blood:0, hidden:null, breath:1, holdBreath:false, stepD:0, bob:0, lipstick:false, toolI:0 };
const G={ state:'boot', t:0, clock:0, night:0, tasks:[], prints:[], items:[], noise:0, noiseShow:0, hold:null, holdP:0, target:null, danger:0, hurt:0, flashT:8, lt:0, hunger:'sazia', events:[], warned:false, captured:false, paused:false, camI:0, msgT:0, eatT:0, toolUses:{}, vac:false, fade:0, cine:null, breathT:0, lastRoom:null, caught:false };
const lvOfY=y=>y<-1.6?0:y<1.6?1:2;
const eyeH=()=>lerp(1.62,.95,P.crouch);

// ================= INPUT =================
const IN={ keys:{}, jx:0, jy:0, joyId:null, lookId:null, jcx:0, jcy:0, lx:0, ly:0, act:false, run:false, look:[0,0] };
const touch=$('#touch'), joy=$('#joy');
function look(dx,dy){ const s=.0044*S.set.sens; P.yaw-=dx*s; P.pitch=clamp(P.pitch-dy*s,-1.3,1.25); G.lookDX=(G.lookDX||0)+dx; G.lookDY=(G.lookDY||0)+dy; }
touch.addEventListener('pointerdown',e=>{ if (!IS_TOUCH){ if (G.state==='shift'||G.state==='prep') canvas.requestPointerLock?.(); return; }
  if (e.clientX<innerWidth*.42 && IN.joyId===null){ IN.joyId=e.pointerId; IN.jcx=e.clientX; IN.jcy=e.clientY; joy.style.left=e.clientX+'px'; joy.style.top=e.clientY+'px'; joy.style.opacity=1; }
  else if (IN.lookId===null){ IN.lookId=e.pointerId; IN.lx=e.clientX; IN.ly=e.clientY; } });
touch.addEventListener('pointermove',e=>{
  if (e.pointerId===IN.joyId){ let dx=e.clientX-IN.jcx, dy=e.clientY-IN.jcy; const m=Math.hypot(dx,dy), R=55; if (m>R){ dx*=R/m; dy*=R/m; } IN.jx=dx/R; IN.jy=dy/R; joy.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`; IN.run = m>R*1.25 || IN.run; }
  else if (e.pointerId===IN.lookId){ look((e.clientX-IN.lx)*1.15,(e.clientY-IN.ly)*1.15); IN.lx=e.clientX; IN.ly=e.clientY; } });
const endP=e=>{ if (e.pointerId===IN.joyId){ IN.joyId=null; IN.jx=IN.jy=0; joy.style.opacity=0; joy.firstElementChild.style.transform=''; } if (e.pointerId===IN.lookId) IN.lookId=null; };
touch.addEventListener('pointerup',endP); touch.addEventListener('pointercancel',endP);
addEventListener('mousemove',e=>{ if (document.pointerLockElement===canvas) look(e.movementX,e.movementY); });
addEventListener('keydown',e=>{ IN.keys[e.code]=true;
  if (e.code==='KeyE') IN.act=true; if (e.code==='KeyF') toggleTorch(); if (e.code==='KeyC') P.crouchOn=!P.crouchOn; if (e.code==='KeyQ') useTool(); if (e.code==='Tab'){ e.preventDefault(); cycleTool(); }
  if (e.code==='Escape' && (G.state==='shift'||G.state==='prep')) setPause(!G.paused); if (e.code==='KeyL') toggleClip(); if (e.code==='Space') P.holdBreath=true; });
addEventListener('keyup',e=>{ IN.keys[e.code]=false; if (e.code==='KeyE') IN.act=false; if (e.code==='Space') P.holdBreath=false; });
const hold=(id,on,off)=>{ const b=$(id); b.addEventListener('pointerdown',e=>{ e.stopPropagation(); b.classList.add('down'); on(); }); const f=e=>{ b.classList.remove('down'); off&&off(); }; b.addEventListener('pointerup',f); b.addEventListener('pointercancel',f); b.addEventListener('pointerleave',f); };
hold('#bAct',()=>IN.act=true,()=>IN.act=false);
hold('#bRun',()=>IN.run=true,()=>IN.run=false);
hold('#bCrouch',()=>{ P.crouchOn=!P.crouchOn; $('#bCrouch').classList.toggle('on',P.crouchOn); });
hold('#bTorch',()=>toggleTorch());
hold('#bList',()=>toggleClip());
hold('#bPause',()=>setPause(true));
hold('#bBreath',()=>P.holdBreath=true,()=>P.holdBreath=false);
hold('#bExit',()=>exitHide());
{ let t0=0, lp=null; hold('#bTool',()=>{ t0=performance.now(); lp=setTimeout(()=>{ cycleTool(); lp=null; },500); },()=>{ if (lp){ clearTimeout(lp); lp=null; useTool(); } }); }
function toggleTorch(){ P.torchOn=!P.torchOn; A.ui('click'); $('#bTorch').classList.toggle('off',!P.torchOn); }
function toggleClip(){ const c=$('#clip'); show(c,c.classList.contains('hide')); renderClip(); }

// ================= COLLISIONI =================
function boxesFor(lv){ return V.col[lv]; }
function collide(x,z,r,lv,who){
  for (let it=0;it<3;it++){
    for (const b of boxesFor(lv)) [x,z]=pushOut(x,z,r,b);
    for (const d of V.doors){ if (d.lv!==lv || d.open>.55 || d.noLeaf) continue; [x,z]=pushOut(x,z,r,d.box); }
  }
  return [x,z];
}
function pushOut(x,z,r,b){ const cx=clamp(x,b.x0,b.x1), cz=clamp(z,b.z0,b.z1); let dx=x-cx, dz=z-cz; const d2=dx*dx+dz*dz;
  if (d2>=r*r) return [x,z];
  if (d2<1e-8){ const l=x-b.x0, rr=b.x1-x, t=z-b.z0, bt=b.z1-z, m=Math.min(l,rr,t,bt); if (m===l) return [b.x0-r,z]; if (m===rr) return [b.x1+r,z]; if (m===t) return [x,b.z0-r]; return [x,b.z1+r]; }
  const d=Math.sqrt(d2); return [cx+dx/d*r, cz+dz/d*r]; }
function segBox(x0,z0,x1,z1,b){ let t0=0,t1=1; const dx=x1-x0, dz=z1-z0;
  for (const [p,q] of [[-dx,x0-b.x0],[dx,b.x1-x0],[-dz,z0-b.z0],[dz,b.z1-z0]]){ if (p===0){ if (q<0) return false; } else { const t=q/p; if (p<0){ if (t>t1) return false; if (t>t0) t0=t; } else { if (t<t0) return false; if (t<t1) t1=t; } } }
  return true; }
function losWalls(x0,z0,x1,z1,lv,doors=true){ for (const b of V.col[lv]){ if (!b.wall) continue; if (segBox(x0,z0,x1,z1,b)) return false; }
  if (doors) for (const d of V.doors){ if (d.lv!==lv||d.open>.5||d.noLeaf) continue; if (segBox(x0,z0,x1,z1,d.box)) return false; } return true; }
// scale
function stairY(s,z){ const t=clamp((z-s.zLo)/(s.zHi-s.zLo),0,1); return { t, y:lerp(LV_Y[s.lvLo],LV_Y[s.lvHi],t) }; }
function stairUpdate(o,r){ // o: {x,z,lv,stair}
  if (!o.stair){ for (const s of STAIRS){ if (o.x<s.x0||o.x>s.x1) continue; const zmin=Math.min(s.zLo,s.zHi), zmax=Math.max(s.zLo,s.zHi); if (o.z<zmin-.05||o.z>zmax+.05) continue;
      if (o.lv===s.lvLo && Math.abs(o.z-s.zLo)<.45){ o.stair=s; break; } if (o.lv===s.lvHi && Math.abs(o.z-s.zHi)<.45){ o.stair=s; break; } } }
  if (o.stair){ const s=o.stair; o.x=clamp(o.x,s.x0+r*.6,s.x1-r*.6); const {t,y}=stairY(s,o.z); o.y=y;
    const sg=Math.sign(s.zHi-s.zLo);
    if ((o.z-s.zLo)*sg < -.05){ o.stair=null; o.lv=s.lvLo; o.y=LV_Y[s.lvLo]; }
    else if ((o.z-s.zHi)*sg > .05){ o.stair=null; o.lv=s.lvHi; o.y=LV_Y[s.lvHi]; }
    return true; }
  o.y=LV_Y[o.lv]; return false;
}

// ================= RUMORE =================
function noise(x,z,lv,r,kind=''){ G.events.push({ x,z,lv,r,kind,t:G.t }); if (Math.hypot(x-P.x,z-P.z)<1 && lv===P.lv) G.noise=Math.max(G.noise,r); }

// ================= VISTA IN PRIMA PERSONA (mani e attrezzo) =================
const VM=new THREE.Group(); camera.add(VM);
let TOOLS={}; const VMM=[];
function buildViewModel(){
  const mc=document.createElement('canvas'); mc.width=mc.height=128; { const g=mc.getContext('2d'); const gr=g.createRadialGradient(46,40,2,64,64,66); gr.addColorStop(0,'#fff'); gr.addColorStop(.3,'#cfcfcf'); gr.addColorStop(.75,'#3a3a3a'); gr.addColorStop(1,'#0c0c0c'); g.fillStyle=gr; g.fillRect(0,0,128,128); }
  const mct=new THREE.CanvasTexture(mc); mct.colorSpace=THREE.SRGBColorSpace;
  const M=(c)=>{ const m=new THREE.MeshMatcapMaterial({ color:c, matcap:mct }); m.userData.base=new THREE.Color(c); VMM.push(m); return m; };
  // torcia d'epoca: corpo zigrinato, testa svasata in ottone, interruttore
  const tg=new THREE.Group(), body=M(0x2b2b2e), brassM=M(0xb08d4a), rub=M(0x151515);
  const prof=[[.0,.0],[.016,.0],[.017,.02],[.017,.13],[.019,.135],[.021,.15],[.03,.19],[.032,.2],[.0,.2]].map(([r,y])=>new THREE.Vector2(r,y));
  const lg=new THREE.LatheGeometry(prof,20); lg.rotateX(-PI/2); tg.add(new THREE.Mesh(lg,body));
  for (let i=0;i<7;i++){ const ring=new THREE.Mesh(new THREE.TorusGeometry(.0175,.0025,6,18),rub); ring.position.z=-.03-i*.013; tg.add(ring); }
  const head=new THREE.Mesh(new THREE.TorusGeometry(.031,.004,6,24),brassM); head.position.z=-.2; tg.add(head);
  const sw=new THREE.Mesh(new THREE.BoxGeometry(.008,.006,.02),brassM); sw.position.set(0,.019,-.11); tg.add(sw);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.029,20),new THREE.MeshBasicMaterial({ color:new THREE.Color(2,1.9,1.7) })); lens.position.z=-.199; lens.rotation.y=PI; tg.add(lens);
  TOOLS.torchLens=lens; VM.add(tg); TOOLS.torch=tg;
  // straccio (compare quando pulisci) e sacco nero (quando lo porti)
  const ragG=new THREE.IcosahedronGeometry(.07,3); { const p=ragG.attributes.position; for (let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i); const n=1+Math.sin(x*60)*Math.sin(z*50)*.18; p.setXYZ(i,x*1.5*n,y*.45*n,z*n); } ragG.computeVertexNormals(); }
  const rag=new THREE.Mesh(ragG,new THREE.MeshMatcapMaterial({ map:texSheets(3,true), matcap:mct, color:0xd8d0c0 })); rag.material.userData.base=new THREE.Color(0xd8d0c0); VMM.push(rag.material); VM.add(rag); TOOLS.rag=rag;
  const bagG=new THREE.SphereGeometry(.2,16,12); { const p=bagG.attributes.position; for (let i=0;i<p.count;i++){ const y=p.getY(i); const n=1+Math.sin(p.getX(i)*30)*Math.cos(p.getZ(i)*25)*.06; p.setXYZ(i,p.getX(i)*n,y*1.15+(y>.15?(y-.15)*-.6:0),p.getZ(i)*n); } bagG.computeVertexNormals(); }
  const bag=new THREE.Mesh(bagG,M(0x1a1a1c)); bag.visible=false; VM.add(bag); TOOLS.bag=bag;
  VM.traverse(o=>{ if (o.isMesh){ o.renderOrder=3; o.castShadow=false; } });
}
function updViewModel(dt){
  if (!TOOLS.torch) return; const t=G.t, mv=Math.min(1,Math.hypot(P.vx,P.vz)/2), bob=Math.sin(P.bob)*.01*mv, sw=Math.cos(P.bob*.5)*.008*mv;
  VM.visible=!P.hidden && ['prep','shift','caught'].includes(G.state);
  const cleaning=G.hold&&G.holdP>0, scrub=cleaning?Math.sin(t*15):0;
  // la torcia segue lo sguardo con un piccolo ritardo
  G.vmLag=G.vmLag||{ x:0, y:0 }; G.vmLag.x=damp(G.vmLag.x,(G.lookDX||0)*.002,8,dt); G.vmLag.y=damp(G.vmLag.y,(G.lookDY||0)*.002,8,dt); G.lookDX=G.lookDY=0;
  TOOLS.torch.position.set(.17+sw-G.vmLag.x,-.17+bob+G.vmLag.y,-.3); TOOLS.torch.rotation.set(.04+G.vmLag.y*2,.06-G.vmLag.x*2,-.1);
  TOOLS.torchLens.material.color.setScalar(P.torchOn?1.8:.04);
  const lk=(P.torchOn?.5:.12)+G.lt*.6+(G.state==='prep'?.15:0); for (const m of VMM) m.color.copy(m.userData.base).multiplyScalar(lk);
  const carry=P.carrying>0; TOOLS.bag.visible=carry; TOOLS.bag.position.set(-.2,-.38+bob*1.5,-.4); TOOLS.bag.rotation.z=Math.sin(P.bob*.5)*.1*mv;
  G.ragK=damp(G.ragK||0,cleaning?1:0,8,dt); TOOLS.rag.visible=G.ragK>.02 && !carry;
  TOOLS.rag.position.set(-.12+scrub*.06,-.34+(1-G.ragK)*-.25+Math.abs(scrub)*.02,-.42); TOOLS.rag.rotation.set(.4,scrub*.4,0);
}
// ================= COMPITI (macchie, resti, vetri, mobili, letti, odori, impronte) =================
const TASK_INFO={ blood:{ t:'Pulisci il sangue', need:4.5, nr:2.4, w:1 }, wall:{ t:'Pulisci il muro', need:4, nr:2.4, w:1 }, print:{ t:'Pulisci l\'impronta', need:.9, nr:1.4, w:.3 },
  remains:{ t:'Raccogli i resti', need:3, nr:3, w:3 }, glass:{ t:'Raccogli i vetri', need:3, nr:6, w:1 }, furniture:{ t:'Rimetti a posto', need:2.2, nr:9, w:1 }, bed:{ t:'Rifai il letto', need:4, nr:1.6, w:2 }, smell:{ t:'Spruzza il deodorante', need:2.2, nr:1.2, w:.5 }, bag:{ t:'Riprendi il sacco', need:.6, nr:2, w:3 } };
const BT={}; function bloodTexs(){ if (BT.pool) return BT; const q=+S.set.q>0?256:128; BT.pool=[0,1,2].map(i=>bloodTex2('pool',11+i,q)); BT.splat=[0,1].map(i=>bloodTex2('splat',31+i,q)); BT.trail=[0,1].map(i=>bloodTex2('trail',51+i,q)); BT.print=texFootprint(3); BT.hand=texHand(5); return BT; }
const decalGeo=new THREE.PlaneGeometry(1,1);
function decal(t,w,h,rough=.18){ const m=new THREE.MeshStandardMaterial({ map:t.map||t, normalMap:t.normal||null, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, roughness:rough, metalness:0, envMapIntensity:1.3 });
  const d=new THREE.Mesh(decalGeo,m); d.scale.set(w,h,1); d.receiveShadow=true; return d; }
let TASKG=null;
function clearTasks(){ if (TASKG){ scene.remove(TASKG); TASKG.traverse(o=>{ if (o.geometry && o.geometry!==decalGeo) o.geometry.dispose(); }); } TASKG=new THREE.Group(); scene.add(TASKG); G.tasks=[]; G.prints=[]; G.items=[]; }
function addTask(type, room, rng, opt={}){
  const r=V.rooms[room], lv=r.lv, Y=LV_Y[lv], bt=bloodTexs(); const T={ type, room, lv, prog:0, done:false, meshes:[], r:.8 };
  if (type==='wall'){ // impronta di mano o schizzo su una parete libera
    for (let k=0;k<20;k++){ const side=Math.floor(rng()*4); let x,z,nx=0,nz=0; if (side===0){ x=r.x0+.5+rng()*(r.x1-r.x0-1); z=r.z0+.09; nz=1; } else if (side===1){ x=r.x0+.5+rng()*(r.x1-r.x0-1); z=r.z1-.09; nz=-1; } else if (side===2){ x=r.x0+.09; z=r.z0+.5+rng()*(r.z1-r.z0-1); nx=1; } else { x=r.x1-.09; z=r.z0+.5+rng()*(r.z1-r.z0-1); nx=-1; }
      if (V.doors.some(d=>d.lv===lv&&Math.hypot(d.x-x,d.z-z)<1.1)) continue; if (V.windows.some(w=>w.lv===lv&&Math.hypot(w.x-x,w.z-z)<1)) continue;
      if (!circleFreeLoose(lv,x+nx*.3,z+nz*.3,.25)) continue;
      const hand=rng()<.5, s=hand?.5:1+rng()*.5, d=decal(hand?bt.hand:pick(bt.splat),s,s,.25); d.position.set(x,Y+.7+rng()*1.1,z); d.rotation.y=Math.atan2(nx,nz); d.rotation.z=(rng()-.5)*.6; TASKG.add(d); T.meshes.push(d);
      Object.assign(T,{ x:x+nx*.25, z:z+nz*.25, y:d.position.y, wall:true, r:.9 }); break; }
    if (T.x===undefined) return null;
  } else {
    const [x,z]=opt.at||V.freePoint(room,rng,type==='furniture'?.5:.35); Object.assign(T,{ x, z, y:Y });
    const yo=Y+.006+(G.tasks.length%30)*.0006;
    if (type==='blood'){ const tr=rng()<.4, s=tr?2+rng():1+rng()*.9, d=decal(tr?pick(bt.trail):pick(bt.pool),s,tr?s*.45:s); d.position.set(x,yo,z); d.rotation.set(-PI/2,0,rng()*6.28); TASKG.add(d); T.meshes.push(d); T.r=s*.45; T.decal=d; }
    if (type==='print'){ const d=decal(bt.print,.13,.28,.3); d.position.set(x,yo,z); d.rotation.set(-PI/2,0,opt.yaw||0); TASKG.add(d); T.meshes.push(d); T.r=.35; T.decal=d; G.prints.push(T); T.born=G.t; }
    if (type==='remains'){ const s=1.2+rng()*.5, d=decal(pick(bt.pool),s,s); d.position.set(x,yo,z); d.rotation.set(-PI/2,0,rng()*6.28); TASKG.add(d); T.meshes.push(d); T.decal=d;
      const ch=new THREE.Mesh(remainsGeo(rng,2),fleshMat); ch.position.set(x,Y,z); ch.castShadow=true; ch.receiveShadow=true; TASKG.add(ch); T.meshes.push(ch);
      if (ASSETS.head && rng()<.45){ const hm=new THREE.Mesh(headGeoGuest(),headMatGuest()); hm.scale.setScalar(.026); hm.rotation.set(-PI/2+.4,rng()*6,PI/2+(rng()-.5)*.6); hm.position.set(x+(rng()-.5)*.5,Y+.08,z+(rng()-.5)*.5); hm.castShadow=true; TASKG.add(hm); T.meshes.push(hm); }
      T.r=.9; }
    if (type==='glass'){ const g=new THREE.Group(); const gm=new THREE.MeshStandardMaterial({ color:0xcfe0e6, roughness:.05, metalness:.1, transparent:true, opacity:.55, envMapIntensity:2 });
      for (let i=0;i<14;i++){ const s=new THREE.Mesh(new THREE.TetrahedronGeometry(.02+rng()*.04).scale(1,.15,1),gm); s.position.set((rng()-.5)*.8,.008,(rng()-.5)*.8); s.rotation.y=rng()*6; g.add(s); }
      g.position.set(x,Y,z); TASKG.add(g); T.meshes.push(g); T.r=.7; }
    if (type==='furniture'){ const id=pick(['dining_chair_02','ArmChair_01','WoodenChair_01','ClassicNightstand_01']); const it=V.place(id,room,x,z,rng()*6.28,{ col:false, fitH: id==='WoodenChair_01'?.95:undefined });
      it.obj.rotation.z=PI/2; it.obj.position.y+=.3; it.obj.rotation.order='YXZ'; T.prop=it; T.meshes.push(it.obj); T.r=1; T.ry=it.obj.rotation.y;
      V.col[lv].push(T.box={ x0:x-.35, x1:x+.35, z0:z-.35, z1:z+.35 }); }
    if (type==='bed'){ const bed=r.furn.find(f=>f.id==='GothicBed_01'); if (!bed) return null; const s=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.1,10,12),new THREE.MeshStandardMaterial({ map:texSheets(7+G.tasks.length,true), roughness:.95, side:THREE.DoubleSide }));
      const p=s.geometry.attributes.position; for (let i=0;i<p.count;i++) p.setZ(i,Math.sin(p.getX(i)*5+p.getY(i)*3)*.08+Math.cos(p.getY(i)*7)*.05); s.geometry.computeVertexNormals();
      s.rotation.set(-PI/2,0,bed.obj.rotation.y); s.position.set(bed.x,Y+.62,bed.z); s.castShadow=true; TASKG.add(s); T.meshes.push(s); Object.assign(T,{ x:bed.x+(room==='camera1'?1:1)*1.1, z:bed.z, r:1.3, y:Y }); }
    if (type==='smell'){ const g=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({ color:0x5a7a2a, size:.09, transparent:true, opacity:.35, depthWrite:false })); const pts=[]; for (let i=0;i<60;i++) pts.push((rng()-.5)*1.4,.1+rng()*1.2,(rng()-.5)*1.4);
      g.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); g.position.set(x,Y,z); TASKG.add(g); T.meshes.push(g); T.r=1; T.smoke=g;
      const fly=new THREE.Mesh(remainsGeo(rng,0),fleshMat); fly.scale.setScalar(.45); fly.position.set(x,Y,z); TASKG.add(fly); T.meshes.push(fly); }
    if (type==='bag'){ const b=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10).scale(1,1.1,1),new THREE.MeshStandardMaterial({ color:0x0c0c0c, roughness:.3 })); b.position.set(x,Y+.2,z); TASKG.add(b); T.meshes.push(b); T.r=.7; }
  }
  T.name=TASK_INFO[type].t; G.tasks.push(T); return T;
}
function circleFreeLoose(lv,x,z,r){ for (const b of V.col[lv]){ const cx=clamp(x,b.x0,b.x1), cz=clamp(z,b.z0,b.z1); if ((x-cx)**2+(z-cz)**2<r*r) return false; } return true; }
let _hg=null,_hm=null; function headGeoGuest(){ if (_hg) return _hg; let g=null; ASSETS.head.scene.traverse(o=>{ if (o.isMesh&&!g) g=o.geometry; }); g=g.clone(); const p=g.attributes.position, c=new Float32Array(p.count*3);
  for (let i=0;i<p.count;i++){ const y=p.getY(i), n=Math.sin(p.getX(i)*3.1)*Math.sin(p.getZ(i)*2.7)*.5+.5, k=y<-1.2?.9:(n>.8?.7:0); c[i*3]=lerp(.85,.35,k); c[i*3+1]=lerp(.78,.03,k); c[i*3+2]=lerp(.76,.03,k); } g.setAttribute('color',new THREE.BufferAttribute(c,3)); return (_hg=g); }
function headMatGuest(){ return _hm||(_hm=new THREE.MeshStandardMaterial({ map:ASSETS.headCol, normalMap:ASSETS.headNrm, vertexColors:true, roughness:.45 })); }
function finishTask(T){ T.done=true; T.meshes.forEach(m=>{ if (T.type!=='furniture') m.visible=false; });
  if (T.type==='furniture'){ T.prop.obj.rotation.z=0; T.prop.obj.position.y=LV_Y[T.lv]; const i=V.col[T.lv].indexOf(T.box); if (i>=0) V.col[T.lv].splice(i,1); }
  if (T.type==='remains'){ P.carrying++; A.bagRustle(); toast('Sacco pieno. Portalo all\'<b>inceneritore</b> in cantina.'); }
  if (T.type==='bag'){ P.carrying++; }
  if (T.type==='print'){ const i=G.prints.indexOf(T); if (i>=0) G.prints.splice(i,1); }
  renderClip(); }
// genera le faccende della notte
function genNight(){
  clearTasks(); const N=NIGHTS[S.night], rng=mulberry32(1000+S.night*77), cfg=N.tasks; bloodTexs();
  const guest=GUESTS.find(g=>g.id===N.guests[0]), gRoom=guest.stanza, eaten=G.eaten>0;
  const allRooms=['hall','salotto','pranzo','cucina','dispensa','bagnoT','corr1','camera1','bagno1','camera2','studio','scale1','scaleT','corrC','lavanderia','caldaia'];
  const W=(list)=>list[Math.floor(rng()*list.length)];
  // resti: nella camera degli ospiti mangiati, più qualche pezzo trascinato altrove
  const nRem=eaten?cfg.remains:Math.max(1,cfg.remains-2);
  for (let i=0;i<nRem;i++) addTask('remains', eaten&&i<2?gRoom:W(['hall','corr1','cucina','salotto','bagno1','caldaia']), rng);
  for (let i=0;i<cfg.blood;i++){ const room = eaten&&i<3?gRoom : W(['corr1','corr1','hall','scale1','bagno1','cucina','salotto','pranzo','scaleT','camera2','studio','corrC']); if (rng()<.3) addTask('wall',room,rng); else addTask('blood',room,rng); }
  for (let i=0;i<cfg.glass;i++) addTask('glass',W(['salotto','pranzo','cucina','bagno1','hall']),rng);
  for (let i=0;i<cfg.furniture;i++) addTask('furniture',W(['pranzo','cucina','salotto','corr1','studio']),rng);
  if (eaten) addTask('bed',gRoom,rng); if (cfg.bed>1) addTask('bed',gRoom==='camera1'?'camera2':'camera1',rng);
  for (let i=0;i<cfg.smell;i++) addTask('smell',W(['bagno1','cucina','dispensa','lavanderia','bagnoT']),rng);
  // oggetti: effetti personali degli ospiti mangiati, lore, rossetto
  if (eaten) for (const o of guest.oggetti){ const [x,z]=V.freePoint(gRoom,rng,.3); addItem({ kind:'guest', t:o.t, d:o.d, room:gRoom, x, z }); }
  for (const L of LORE){ if (L.night<=S.night && !S.lore.includes(L.id)){ const [x,z]=V.freePoint(L.room,rng,.3); addItem({ kind:'lore', id:L.id, t:L.t, d:L.d, room:L.room, x, z }); } }
  if (!P.lipstick){ addItem({ kind:'lipstick', t:'Rossetto rosso', d:'Un rossetto rosso consumato, di un\'ospite. Scrive anche sugli specchi.', room:'camera1', x:.45, z:12.5, y:1.22 }); }
  renderClip();
}
function addItem(it){ const r=V.rooms[it.room], Y=LV_Y[r.lv]; it.lv=r.lv; it.y=Y+(it.y||.02);
  const m=new THREE.Mesh(it.kind==='lipstick'?new THREE.CylinderGeometry(.012,.012,.07,8).rotateZ(PI/2):new THREE.BoxGeometry(.2,.02,.27), new THREE.MeshStandardMaterial({ color: it.kind==='lipstick'?0x8e1210 : it.kind==='guest'?0x2a2a30:0xe6dcc6, roughness:.6, emissive:new THREE.Color(.04,.03,.02) }));
  m.position.set(it.x,it.y+.01,it.z); m.rotation.y=rnd()*6; TASKG.add(m); it.mesh=m; G.items.push(it); }
function evidence(){ let e=0; for (const T of G.tasks) if (!T.done) e+=TASK_INFO[T.type].w; if (P.carrying) e+=3*P.carrying; return e; }

// ================= INTERAZIONI =================
function interactables(){
  const out=[]; const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
  const consider=(o,x,z,y,r,label,kind,holdT)=>{ if (o.lv!==undefined && o.lv!==P.lv) return; const dx=x-P.x, dz=z-P.z, d=Math.hypot(dx,dz); if (d>r+1.1) return;
    const dot=d<.5?1:(dx*fx+dz*fz)/d; if (dot<.45) return; let pitchOk=true; if (y!==undefined){ const ey=P.y+eyeH(), dy=y-ey; const ang=Math.atan2(dy,Math.max(.3,d)); pitchOk=Math.abs(ang-P.pitch)<.9; } if (!pitchOk) return;
    if (!losWalls(P.x,P.z,x,z,P.lv,kind!=='door')) return; out.push({ o, label, kind, holdT, score:d-dot*.8 }); };
  if (G.state==='shift'){
    for (const T of G.tasks){ if (T.done) continue; if (T.type==='remains' && P.carrying>=carryCap()) { consider(T,T.x,T.z,T.y,T.r,'Mani piene: svuota il sacco','none',0); continue; }
      const need=TASK_INFO[T.type].need*taskMul(T); consider(T,T.x,T.z,T.wall?T.y:T.y,T.r,T.name,'task',need); }
    for (const it of G.items) if (!it.taken) consider(it,it.x,it.z,it.y,.5,it.kind==='lipstick'?'Prendi il rossetto':'Esamina','item',0);
    if (P.carrying && V.incin.lv===P.lv) consider({ lv:0 },V.incin.x,V.incin.z,LV_Y[0]+1,1,'Getta nell\'inceneritore','incin',1.6);
    if (P.lipstick){ const gr=nextGuestRoom(); for (const m of mirrorsFor(gr)) if (!G.warned) consider({ lv:m.lv },m.x,m.z,m.y,.9,'Scrivi sullo specchio','mirror',2.5); }
    for (const h of V.hides) consider(h,h.ex,h.ez,undefined,.7,h.label,'hide',0);
    // timbra l'uscita in anticipo
    if (P.lv===0 && V.roomAt(P.x,P.z,0)==='servizio' && evidence()===0) consider({ lv:0 },19.4,.8,LV_Y[0]+.9,1,'Timbra l\'uscita: turno finito','clockout',0);
  }
  if (G.state==='shift'||G.state==='prep'){
    for (const d of V.doors){ if (d.noLeaf) continue; consider(d,d.x,d.z,d.y+1.1,.8, d.locked?(d.front?'La porta d\'ingresso è chiusa da fuori':d.forbidden?'Non aprire':'Chiusa a chiave') : (d.id==='d_serv'&&G.state==='prep')?'Inizia il turno' : d.open>.5?'Chiudi':'Apri','door',0); }
    if (P.lv===0){ consider({ lv:0 },19.25,.45,LV_Y[0]+1,.8,'Computer','pc',0); consider({ lv:0 },19.95,.45,LV_Y[0]+1,.8,'Telecamere','cams',0); consider({ lv:0 },18.75,.5,LV_Y[0]+.82,.6,'Segreteria telefonica','vm',0); consider({ lv:0 },16.1,1.9,LV_Y[0]+1.5,.7,'Le Regole della Casa','rules',0); }
  }
  out.sort((a,b)=>a.score-b.score); return out[0]||null;
}
function carryCap(){ return 1; }
function taskMul(T){ let m=1; if ((T.type==='blood'||T.type==='wall'||T.type==='print') && owns('micro')) m*=.6; if (G.vac && ['blood','print','glass','smell'].includes(T.type)) m*=.25; return m; }
function nextGuestRoom(){ const N=NIGHTS[S.night+1]; if (!N) return null; return GUESTS.find(g=>g.id===N.guests[0]).stanza; }
function mirrorsFor(room){ if (room==='camera1') return [{ lv:2, x:.45, z:12.5, y:LV_Y[2]+1.6, room }]; if (room==='camera2') return [{ lv:2, x:8.55, z:3.5, y:LV_Y[2]+1.55, room }]; return []; }
const HOLD={ t:0 };
function updInteract(dt){
  const it=(G.state==='shift'||G.state==='prep') && !P.hidden ? interactables() : null; G.target=it;
  const pr=$('#prompt'), ret=$('#reticle');
  if (it){ pr.innerHTML=it.label+(it.kind==='task'?'<small>tieni premuto</small>':''); pr.classList.add('on'); ret.classList.add('on'); $('#bAct span').textContent=it.kind==='task'||it.kind==='incin'||it.kind==='mirror'?'TIENI':'USA'; }
  else { pr.classList.remove('on'); ret.classList.remove('on'); $('#bAct span').textContent='AZIONE'; }
  const ring=$('#bAct circle');
  if (it && IN.act){
    if (it.holdT>0){ if (G.hold!==it.o){ G.hold=it.o; G.holdP=0; } G.holdP+=dt/it.holdT; holdNoise(it,dt);
      if (it.kind==='task') { it.o.prog=Math.max(it.o.prog,G.holdP); if (it.o.decal) it.o.decal.material.opacity=1-G.holdP*.85; }
      if (G.holdP>=1){ completeHold(it); G.hold=null; G.holdP=0; IN.act=IS_TOUCH?IN.act:false; } }
    else if (!HOLD.t){ HOLD.t=1; doAction(it); IN.act=false; }
  } else { if (!IN.act) HOLD.t=0; if (G.hold){ G.hold=null; G.holdP=0; } }
  ring.style.strokeDashoffset=289*(1-clamp(G.holdP,0,1));
  const scr=G.hold && it && it.kind==='task' && ['blood','wall','print'].includes(it.o.type); A.setScrub(scr?1:0,G.t); A.setVac(G.vac&&G.hold?1:0);
}
function holdNoise(it,dt){ G.noiseAcc=(G.noiseAcc||0)+dt; if (G.noiseAcc<.45) return; G.noiseAcc=0;
  let r=0; if (it.kind==='task'){ r=TASK_INFO[it.o.type].nr; if (it.o.type==='furniture' && owns('feltrini')) r*=.5; if (G.vac) r=Math.max(r,14); }
  if (it.kind==='incin') r=7; if (it.kind==='mirror') r=1.2;
  if (r) noise(P.x,P.z,P.lv,r);
  const o=it.o; if (it.kind==='task'){ if (o.type==='glass') A.glassAt(o.x,P.y+.1,o.z,.6); if (o.type==='furniture') A.dragAt(o.x,P.y+.3,o.z,.8,.45); if (o.type==='remains') A.play('squelch',{ vol:.4, rate:.9+rnd()*.2 }); if (o.type==='bed'&&rnd()<.5) A.bagRustle(); if (o.type==='smell') A.spray(); } }
function completeHold(it){
  if (it.kind==='task'){ finishTask(it.o); A.ui('item'); if (it.o.type==='furniture') noise(it.o.x,it.o.z,P.lv,owns('feltrini')?5:10); }
  if (it.kind==='incin'){ A.incinerator(V.incin.x,LV_Y[0]+1,V.incin.z); noise(V.incin.x,V.incin.z,0,9); P.carrying=0; toast('Resti inceneriti.','g'); renderClip(); }
  if (it.kind==='mirror'){ const m=it.o; G.warned=true; const pl=new THREE.Mesh(new THREE.PlaneGeometry(.55,.28),new THREE.MeshBasicMaterial({ map:texLipstick('SCAPPATE'), transparent:true, depthWrite:false }));
    const mm=mirrorsFor(nextGuestRoom())[0]; pl.position.set(mm.x+(mm.x<4?.02:-.02),mm.y,mm.z); pl.rotation.y=mm.x<4?PI/2:-PI/2; TASKG.add(pl); toast('Hai lasciato un avviso agli ospiti di domani.','g'); A.whisper(); }
}
function doAction(it){
  const o=it.o;
  if (it.kind==='door'){ if (o.locked){ A.doorAt(o.x,o.y,o.z,'locked'); noise(o.x,o.z,o.lv,4); if (o.forbidden){ A.whisper(); sub('<i>«non entrare»</i>',2.5); } return; }
    if (o.id==='d_serv' && G.state==='prep'){ beginPasto(); return; }
    o.target=o.open>.5?0:1; A.doorAt(o.x,o.y,o.z,o.metal?(o.target?'metal_open':'metal_close'):(o.target?'open':'close')); noise(o.x,o.z,o.lv,o.target?2.5:3.5); return; }
  if (it.kind==='item'){ o.taken=true; o.mesh.visible=false; A.ui('paper');
    if (o.kind==='lipstick'){ P.lipstick=true; toast('Hai preso il <b>rossetto</b>.','g'); return; }
    if (o.kind==='lore'){ S.lore.push(o.id); save(); }
    showPaper(`<h2>${o.t}</h2><p>${o.d}</p>`); return; }
  if (it.kind==='hide'){ enterHide(o); return; }
  if (it.kind==='pc'){ openPC(); return; }
  if (it.kind==='cams'){ openCams(); return; }
  if (it.kind==='vm'){ playVoicemail(); return; }
  if (it.kind==='rules'){ showRules(); return; }
  if (it.kind==='clockout'){ endNight('done'); return; }
}

// ================= NASCONDIGLI =================
function enterHide(h){ P.hidden=h; h.uses++; if (h.uses>=2 && S.night>=1) h.known=Math.min(1,h.known+.6);
  G.sawHide = SIG.vis && AI.state==='chase' && AI.see>0;
  A.doorAt(h.ex,LV_Y[h.lv],h.ez,h.type==='bed'||h.type==='table'?'none':'close'); noise(h.ex,h.ez,h.lv,2.2);
  P.hx=P.x; P.hz=P.z; P.x=h.type==='bed'||h.type==='table'?h.x:lerp(h.ex,h.x,.75); P.z=h.type==='bed'||h.type==='table'?h.z:lerp(h.ez,h.z,.75); P.yaw=h.face+PI*0;
  P.yaw = Math.atan2(-(h.ex-h.x),-(h.ez-h.z)); P.pitch=h.type==='bed'?-.05:0;
  const hm=$('#hideMask'); hm.className='on '+h.type; sub('<i>Sei nascosto. Se si avvicina, trattieni il fiato.</i>',3); show($('#bExit')); show($('#bAct'),false); show($('#bRun'),false); show($('#bCrouch'),false); show($('#bTool'),false);
}
function exitHide(){ const h=P.hidden; if (!h) return; P.hidden=null; P.x=h.ex; P.z=h.ez; $('#hideMask').className=''; show($('#bExit'),false); show($('#bBreath'),false); show($('#breathBar'),false);
  for (const b of ['#bAct','#bRun','#bCrouch','#bTool']) show($(b)); noise(h.ex,h.ez,h.lv,2.5); A.doorAt(h.ex,LV_Y[h.lv],h.ez,'open'); }

// ================= ATTREZZI =================
function loadout(){ const L=S.loadout.filter(id=>owns(id)); return L.slice(0,3); }
function curTool(){ const L=loadout(); if (!L.length) return null; return L[P.toolI%L.length]; }
function cycleTool(){ const L=loadout(); if (!L.length) return; P.toolI=(P.toolI+1)%L.length; G.vac=false; updToolBtn(); A.ui('click'); }
function updToolBtn(){ const t=curTool(), b=$('#bTool'); if (!t){ b.textContent='—'; b.style.opacity=.35; return; } b.style.opacity=1;
  const n={ aspira:'ASPIRA', spray:'SPRAY', sonaglio:'LANCIA', torcia:'ROSSA' }[t]; const left=t==='spray'?4-(G.toolUses.spray||0) : t==='sonaglio'?3-(G.toolUses.sonaglio||0):''; b.innerHTML=n+(left!==''?`<br>${left}`:'')+(t==='aspira'&&G.vac?'<br>ON':''); }
function useTool(){ const t=curTool(); if (!t||G.state!=='shift'||P.hidden) return;
  if (t==='aspira'){ G.vac=!G.vac; A.ui('click'); if (G.vac) toast('Aspirapolvere acceso: pulisce in fretta, ma lei lo sente da tutta la casa.'); }
  if (t==='spray'){ if ((G.toolUses.spray||0)>=4) return; G.toolUses.spray=(G.toolUses.spray||0)+1; A.spray(); let n=0; for (const T of G.prints.slice()) if (Math.hypot(T.x-P.x,T.z-P.z)<2.8 && T.lv===P.lv){ finishTask(T); n++; } P.blood=0; AI.scent=Math.max(0,AI.scent-1); toast(n?`Cancellate ${n} impronte.`:'Odore coperto.','g'); }
  if (t==='sonaglio'){ if ((G.toolUses.sonaglio||0)>=3) return; G.toolUses.sonaglio=(G.toolUses.sonaglio||0)+1; throwRattle(); }
  if (t==='torcia'){ S.redLight=!S.redLight; A.ui('click'); }
  updToolBtn(); }
const RATTLES=[];
function throwRattle(){ const m=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),new THREE.MeshStandardMaterial({ color:0xb08d4a, metalness:.8, roughness:.3 })); scene.add(m);
  const dir=new THREE.Vector3(); camera.getWorldDirection(dir); m.position.copy(camera.position).addScaledVector(dir,.4); RATTLES.push({ m, v:dir.multiplyScalar(9).add(new THREE.Vector3(0,2.2,0)), lv:P.lv, t:0 }); A.ui('click'); }
function updRattles(dt){ for (let i=RATTLES.length-1;i>=0;i--){ const r=RATTLES[i]; r.t+=dt; r.v.y-=9.8*dt; const nx=r.m.position.x+r.v.x*dt, nz=r.m.position.z+r.v.z*dt;
    if (!losWalls(r.m.position.x,r.m.position.z,nx,nz,r.lv,true)){ r.v.x*=-.4; r.v.z*=-.4; } else { r.m.position.x=nx; r.m.position.z=nz; } r.m.position.y+=r.v.y*dt;
    const fy=LV_Y[r.lv]+.04; if (r.m.position.y<fy){ r.m.position.y=fy; r.v.y=Math.abs(r.v.y)*.35; r.v.x*=.6; r.v.z*=.6; if (!r.hit){ r.hit=true; A.rattleAt(r.m.position.x,fy,r.m.position.z); noise(r.m.position.x,r.m.position.z,r.lv,18,'rattle'); } }
    if (r.t>6){ scene.remove(r.m); RATTLES.splice(i,1); } } }

// ================= GIOCATORE =================
function surfaceAt(){ const id=V.roomAt(P.x,P.z,P.lv); const r=V.rooms[id]; if (!r) return 'wood'; if (r.f.includes('carpet')) return 'carpet'; if (r.f.includes('tiles')||r.f==='marble_01') return 'tile'; if (r.f.includes('concrete')) return 'concrete'; return 'wood'; }
function updPlayer(dt){
  if (P.hidden){ updHidden(dt); return; }
  let mx=IN.jx, mz=IN.jy; if (IN.keys.KeyW) mz=-1; if (IN.keys.KeyS) mz=1; if (IN.keys.KeyA) mx=-1; if (IN.keys.KeyD) mx=1;
  const m=Math.min(1,Math.hypot(mx,mz)); const wantRun=(IN.run||IN.keys.ShiftLeft)&&m>.3&&P.stam>.05&&!P.crouchOn;
  P.run=wantRun; if (!IN.joyId && !IN.keys.ShiftLeft && IS_TOUCH && !$('#bRun').classList.contains('down')) IN.run=false;
  P.stam=clamp(P.stam+(P.run?-dt/6:dt/9),0,1);
  P.crouch=damp(P.crouch,P.crouchOn?1:0,8,dt);
  let sp=P.run?3.5:P.crouchOn?1.05:1.9; if (P.carrying) sp*=.78; if (P.stair) sp*=.8;
  const s=Math.sin(P.yaw), c=Math.cos(P.yaw); const tx=(mx*c+mz*s)*sp, tz=(-mx*s+mz*c)*sp;
  P.vx=damp(P.vx,tx,10,dt); P.vz=damp(P.vz,tz,10,dt);
  let nx=P.x+P.vx*dt, nz=P.z+P.vz*dt;
  const o={ x:nx, z:nz, lv:P.lv, stair:P.stair, y:P.y };
  const onSt=stairUpdate(o,.26);
  if (!onSt){ [o.x,o.z]=collide(o.x,o.z,.27,o.lv); }
  P.x=o.x; P.z=o.z; P.lv=o.lv; P.stair=o.stair; P.y=o.y;
  // passi
  const v=Math.hypot(P.vx,P.vz); P.bob+=v*dt*4.2; P.stepD+=v*dt;
  const stepLen=P.run?.78:.62; if (P.stepD>stepLen){ P.stepD=0; const surf=surfaceAt(), soft=owns('scarpe');
    A.step(surf,P.blood>0,P.run,soft||P.crouchOn);
    let r=P.run?9.5:P.crouchOn?.8:3; if (soft) r*=.5; if (surf==='tile') r*=1.2; if (surf==='carpet') r*=.65; if (surf==='wood'&&P.run) r*=1.15; if (P.carrying) r+=1.5;
    noise(P.x,P.z,P.lv,r);
    // sangue sotto le scarpe
    for (const T of G.tasks){ if (T.done||T.lv!==P.lv||!(T.type==='blood'||T.type==='remains')) continue; if (Math.hypot(T.x-P.x,T.z-P.z)<T.r*.8){ if (P.blood<=0) toast('Hai pestato il sangue: lasci impronte.'); P.blood=8; break; } }
    if (P.blood>0 && !P.stair){ P.blood--; const side=(G.stepN=(G.stepN||0)+1)%2?1:-1; const ox=Math.cos(P.yaw)*.1*side, oz=-Math.sin(P.yaw)*.1*side; addTask('print',V.roomAt(P.x,P.z,P.lv)||'hall',rnd,{ at:[P.x+ox,P.z+oz], yaw:P.yaw }); }
  }
  // abitudini (la Signora impara dove passi più tempo)
  const room=V.roomAt(P.x,P.z,P.lv); if (room){ AI.habit[room]=(AI.habit[room]||0)+dt; if (room!==G.lastRoom){ G.lastRoom=room; } }
}
function updHidden(dt){ const h=P.hidden; P.vx=P.vz=0; P.y=LV_Y[h.lv]; P.crouch=damp(P.crouch,h.type==='bed'?1.4:h.type==='table'||h.type==='dryer'||h.type==='shelf'?1:.15,6,dt);
  const near=SIG.vis && AI.lv===h.lv && Math.hypot(AI.x-h.x,AI.z-h.z)<4.5;
  show($('#bBreath'),near); show($('#breathBar'),near||P.breath<1);
  if (P.holdBreath && near){ P.breath-=dt/6.5; if (P.breath<=0){ P.breath=0; P.holdBreath=false; A.gasp(); noise(P.x,P.z,P.lv,5,'gasp'); toast('Hai ripreso fiato di colpo.'); } }
  else { P.breath=Math.min(1,P.breath+dt/5); if (near){ G.breathT-=dt; if (G.breathT<=0){ G.breathT=1.8; A.breathPlayer(.6); noise(P.x,P.z,P.lv,2.8,'breath'); } } }
  $('#breathBar i').style.width=(P.breath*100)+'%';
  P.pitch=clamp(P.pitch,-.4,.4);
}

// ================= LA SIGNORA: IA =================
const AI={ state:'off', x:0, z:0, lv:2, y:LV_Y[2], stair:null, yaw:0, path:null, pi:0, goal:null, t:0, wait:0, see:0, lastSeen:null, habit:{}, heard:null, hideTarget:null, doorWait:0, scent:0, stepD:0, hum:null, breathT:0, eatT:0, speed:0, lostT:0 };
const HUNGER={ sazia:{ walk:.8, run:3.0, hear:.65, sight:7, pause:.5 }, normale:{ walk:1.05, run:3.45, hear:1, sight:10, pause:.25 }, affamata:{ walk:1.35, run:3.95, hear:1.4, sight:12, pause:.1 }, furiosa:{ walk:1.6, run:4.3, hear:1.8, sight:14, pause:0 } };
function H(){ return HUNGER[G.hunger]; }
function aiPlace(x,z,lv){ AI.x=x; AI.z=z; AI.lv=lv; AI.y=LV_Y[lv]; AI.stair=null; AI.path=null; }
function aiGo(x,z,lv){ if (lv===AI.lv && !AI.stair && losWalls(AI.x,AI.z,x,z,lv)){ AI.path=[]; AI.pi=0; AI.goal={ x,z,lv }; return; } const a=V.nearestNode(AI.x,AI.z,AI.lv), b=V.nearestNode(x,z,lv); const p=V.path(a,b); AI.path=p||[]; AI.pi=0; AI.goal={ x,z,lv }; }
function aiPickWander(){
  const rooms=Object.keys(V.rooms).filter(id=>!V.rooms[id].locked && id!=='servizio');
  let best=null, bw=-1; for (const id of rooms){ const r=V.rooms[id]; let w=rnd()*2+(AI.habit[id]||0)/25; if (id===V.roomAt(AI.x,AI.z,AI.lv)) w*=.2; if (r.lv!==AI.lv) w*=.75; if (w>bw){ bw=w; best=id; } }
  const r=V.rooms[best]; const [x,z]=V.freePoint(best,rnd,.4); aiGo(x,z,r.lv); AI.state='wander'; AI.room=best;
}
function aiSeesPlayer(){
  if (P.hidden || AI.lv!==P.lv || AI.stair || P.stair && AI.lv!==lvOfY(P.y)) return 0;
  const dx=P.x-AI.x, dz=P.z-AI.z, d=Math.hypot(dx,dz); const fx=Math.sin(AI.yaw), fz=Math.cos(AI.yaw); const dot=(dx*fx+dz*fz)/(d||1);
  let range=H().sight*(P.torchOn?(S.redLight&&owns('torcia')?.6:1):.45)*(P.crouchOn?.6:1); if (d<1.6) return 1; if (d>range) return 0; if (dot<.25) return 0;
  if (!losWalls(AI.x,AI.z,P.x,P.z,AI.lv)) return 0; return 1;
}
function aiHear(){
  let best=null; for (const e of G.events){ let d=Math.hypot(e.x-AI.x,e.z-AI.z); if (e.lv!==AI.lv) d=d*1.3+4; else if (!losWalls(AI.x,AI.z,e.x,e.z,AI.lv,false)) d*=1.35; const r=e.r*H().hear; if (d<r && (!best || r-d>best.s)) best={ e, s:r-d }; }
  G.events.length=0; return best&&best.e;
}
function aiMove(dt, speed){
  // segue il percorso a nodi, apre le porte, prende le scale
  if (AI.doorWait>0){ AI.doorWait-=dt; AI.speed=damp(AI.speed,0,8,dt); return false; }
  let tx,tz,tlv; const N=V.nav;
  if (AI.path && AI.pi<AI.path.length){ const n=N[AI.path[AI.pi]]; tx=n.x; tz=n.z; tlv=n.lv;
    // porta chiusa davanti?
    if (n.door && n.door.open<.5 && !n.door.noLeaf && Math.hypot(n.x-AI.x,n.z-AI.z)<1.1){ if (n.door.locked && !n.door.forbidden){ AI.path=null; return true; } n.door.target=1; AI.doorWait=.9+rnd()*.4; A.doorAt(n.door.x,n.door.y,n.door.z,AI.state==='chase'?'slam':'open'); return false; }
  } else if (AI.goal){ tx=AI.goal.x; tz=AI.goal.z; tlv=AI.goal.lv; } else return true;
  const dx=tx-AI.x, dz=tz-AI.z, d=Math.hypot(dx,dz);
  const onSt=AI.stair || (AI.path && AI.pi>0 && N[AI.path[AI.pi]]?.stair && N[AI.path[AI.pi-1]]?.stair && N[AI.path[AI.pi]].lv!==N[AI.path[AI.pi-1]].lv);
  if (d<.3 && (!onSt || Math.abs(AI.y-LV_Y[tlv])<.05)){ if (AI.path && AI.pi<AI.path.length){ const n=N[AI.path[AI.pi]]; AI.lv=n.lv; AI.pi++; if (AI.pi>=AI.path.length && !AI.goal) return true; return false; } AI.goal=null; return true; }
  const ty=Math.atan2(dx,dz); let dy=ty-AI.yaw; while (dy>PI) dy-=2*PI; while (dy<-PI) dy+=2*PI; AI.yaw+=dy*Math.min(1,dt*(AI.state==='chase'?9:4));
  AI.speed=damp(AI.speed,speed,4,dt); const st=Math.min(d,AI.speed*dt);
  let nx=AI.x+dx/d*st, nz=AI.z+dz/d*st;
  if (onSt){ const s=STAIRS.find(s=>nx>=s.x0-.2&&nx<=s.x1+.2&&nz>=Math.min(s.zLo,s.zHi)-.6&&nz<=Math.max(s.zLo,s.zHi)+.6); if (s){ AI.stair=s; AI.y=stairY(s,nz).y; } }
  else { AI.stair=null; AI.y=LV_Y[AI.lv]; [nx,nz]=collide(nx,nz,.3,AI.lv); }
  AI.x=nx; AI.z=nz;
  // passi
  AI.stepD+=st; if (AI.stepD>(AI.state==='chase'?.9:.75)){ AI.stepD=0; A.signoraStep(AI.x,AI.y,AI.z,AI.state==='chase'); }
  return false;
}
function aiCheckHides(){ const room=V.roomAt(AI.x,AI.z,AI.lv); const hs=V.hides.filter(h=>h.lv===AI.lv && V.roomAt(h.ex,h.ez,h.lv)===room);
  for (const h of hs){ let p=.06+h.known*.55; if (h.type==='bed' && S.night>=1) p+=.3; if (P.hidden===h && AI.heardBreath) p=1; if (rnd()<p){ AI.hideTarget=h; aiGo(h.ex,h.ez,h.lv); AI.state='checkHide'; return true; } } return false; }
function updAI(dt){
  if (AI.state==='off'||AI.state==='eat'){ G.events.length=0; return; }
  const h=H();
  // percezione
  const sees=aiSeesPlayer(); AI.see=sees;
  if (sees && AI.state!=='grab' && AI.state!=='leave'){ if (AI.state!=='chase'){ A.screechAt(AI.x,AI.y,AI.z,1); A.stinger(true); vib([60,40,120]); } AI.state='chase'; AI.lastSeen={ x:P.x, z:P.z, lv:P.lv }; AI.lostT=0; }
  const heard=(!['chase','grab','leave','checkHide'].includes(AI.state))?aiHear():(G.events.length=0,null);
  if (heard){ if (heard.kind==='breath'||heard.kind==='gasp') AI.heardBreath=true; if (AI.state!=='investigate' || rnd()<.5){ AI.state='investigate'; aiGo(heard.x,heard.z,heard.lv); AI.t=0; AI.lookT=4+rnd()*3; } }
  // fiuto: se ha fame segue le impronte fresche
  if ((G.hunger==='affamata'||G.hunger==='furiosa'||S.night>=1) && (AI.state==='wander'||AI.state==='inspect')){ const near=G.prints.filter(T=>T.lv===AI.lv && Math.hypot(T.x-AI.x,T.z-AI.z)<2.5); if (near.length){ const newest=G.prints.filter(T=>T.lv===AI.lv).sort((a,b)=>b.born-a.born)[0]; if (newest){ AI.state='track'; aiGo(newest.x,newest.z,newest.lv); } } }
  let spd=h.walk, o={ calm:true, lean:.18, headYaw:0 };
  switch (AI.state){
    case 'wander': { const done=aiMove(dt,h.walk); if (done){ AI.state='inspect'; AI.t=0; AI.inspT=2.5+rnd()*4+h.pause*6; if (!aiCheckHides()){} } break; }
    case 'inspect': { AI.t+=dt; AI.speed=damp(AI.speed,0,5,dt); o.headYaw=Math.sin(AI.t*.9)*.9; if (AI.t>AI.inspT) aiPickWander(); break; }
    case 'investigate': { const done=aiMove(dt,h.walk*1.5); o.calm=false; o.lean=.35; if (done){ AI.t+=dt; o.headYaw=Math.sin(AI.t*2.2)*1.1; o.sniff=AI.t<1.5?.5:0; if (AI.t>AI.lookT){ if (!aiCheckHides()) aiPickWander(); } } break; }
    case 'track': { const done=aiMove(dt,h.walk*1.3); o.sniff=.7; o.calm=false; if (done){ const near=G.prints.filter(T=>T.lv===AI.lv && Math.hypot(T.x-AI.x,T.z-AI.z)<3).sort((a,b)=>b.born-a.born); const nxt=G.prints.filter(T=>T.lv===AI.lv).sort((a,b)=>b.born-a.born)[0]; if (nxt && Math.hypot(nxt.x-AI.x,nxt.z-AI.z)>.6){ aiGo(nxt.x,nxt.z,nxt.lv); } else { AI.state='investigate'; AI.t=0; AI.lookT=4; AI.goal={ x:AI.x,z:AI.z,lv:AI.lv }; AI.path=null; } } break; }
    case 'chase': { o.calm=false; o.reach=1; o.lean=.5; spd=h.run;
      if (sees){ AI.path=null; AI.goal={ x:P.x, z:P.z, lv:P.lv }; } else { AI.lostT+=dt; if (!AI.path || AI.repath<=0){ aiGo(AI.lastSeen.x,AI.lastSeen.z,AI.lastSeen.lv); AI.repath=.8; } AI.repath-=dt; if (AI.lostT>4){ AI.state='investigate'; AI.t=0; AI.lookT=5; aiGo(AI.lastSeen.x,AI.lastSeen.z,AI.lastSeen.lv); if (G.sawHide && P.hidden){ AI.hideTarget=P.hidden; AI.state='checkHide'; aiGo(P.hidden.ex,P.hidden.ez,P.hidden.lv); } } }
      if (P.hidden && G.sawHide){ AI.hideTarget=P.hidden; AI.state='checkHide'; aiGo(P.hidden.ex,P.hidden.ez,P.hidden.lv); }
      aiMove(dt,spd);
      if (!P.hidden && AI.lv===P.lv && Math.hypot(P.x-AI.x,P.z-AI.z)<.95 && Math.abs(AI.y-P.y)<.8) startGrab();
      AI.breathT-=dt; if (AI.breathT<0){ AI.breathT=1.6+rnd(); A.signoraBreath(AI.x,AI.y,AI.z); }
      break; }
    case 'checkHide': { o.calm=false; o.lean=.4; const done=aiMove(dt,h.walk*1.4); if (done){ AI.t=(AI.t||0)+dt; const hd=AI.hideTarget; AI.yaw=Math.atan2(hd.x-AI.x,hd.z-AI.z); o.reach=.6; o.headPitch=hd.type==='bed'||hd.type==='table'?.6:0; o.sniff=hd.type==='bed'?1:0;
        if (AI.t>1.1){ A.doorAt(hd.ex,LV_Y[hd.lv],hd.ez,'open'); if (P.hidden===hd){ startGrab(true); } else { AI.t=0; AI.heardBreath=false; aiPickWander(); } } } else AI.t=0; break; }
    case 'leave': { o.calm=true; const done=aiMove(dt,h.walk); if (done){ AI.state='off'; SIG.setVisible(false); if (AI.hum){ AI.hum.stop(); AI.hum=null; } } break; }
    case 'grab': { break; }
  }
  // porte: si abbassa
  let nearDoor=0; for (const d of V.doors){ if (d.lv===AI.lv && Math.hypot(d.x-AI.x,d.z-AI.z)<1.1) nearDoor=1; }
  o.crouch=nearDoor||AI.stair?1:0; o.run=AI.state==='chase'; o.twFing=AI.state==='chase'?1:.2;
  SIG.x=AI.x; SIG.z=AI.z; SIG.y=AI.y; SIG.yaw=AI.yaw; SIG.speed=AI.speed;
  if (AI.state!=='grab') SIG.animate(dt,o);
  // canticchia quando è tranquilla
  if (AI.hum){ const calm=['wander','inspect','leave'].includes(AI.state); AI.hum.pos(AI.x,AI.y,AI.z); AI.hum.vol(calm?.55:0); }
  // riflesso degli occhi nel fascio della torcia
  SIG.headPos(_v); const toE=_v.clone().sub(camera.position); const dl=toE.length(); camera.getWorldDirection(_v2); const inBeam=P.torchOn && toE.normalize().dot(_v2)>.9 && dl<14 && AI.lv===P.lv;
  SIG.eyeK=damp(SIG.eyeK,inBeam?1:0,6,dt);
  // pericolo per l'interfaccia
  const dist=Math.hypot(AI.x-P.x,AI.z-P.z)+(AI.lv!==P.lv?8:0); G.danger=damp(G.danger, AI.state==='chase'?1 : clamp(1-dist/9,0,.6), 3, dt);
}
function startGrab(fromHide){ if (AI.state==='grab') return; AI.state='grab'; G.state='caught'; G.grabT=0; if (P.hidden){ const h=P.hidden; P.hidden=null; $('#hideMask').className=''; P.x=h.ex; P.z=h.ez; }
  A.jumpscare(); vib([200,60,300]); G.hurt=1; takeSnap(); }
function updGrab(dt){
  G.grabT+=dt; const t=G.grabT;
  // si getta sul giocatore: la faccia riempie lo schermo
  const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
  const tgtYaw=Math.atan2(-(AI.x-P.x),-(AI.z-P.z)); let dy=tgtYaw-P.yaw; while (dy>PI) dy-=2*PI; while (dy<-PI) dy+=2*PI; P.yaw+=dy*Math.min(1,dt*14);
  const d=lerp(1.2,.52,clamp(t/.35,0,1)); AI.x=P.x+Math.sin(P.yaw+PI)*-d*-1; AI.x=P.x-Math.sin(P.yaw)*d; AI.z=P.z-Math.cos(P.yaw)*d; AI.yaw=P.yaw;
  G.grabY=G.grabY??(P.y-.6); SIG.x=AI.x; SIG.z=AI.z; SIG.y=G.grabY+Math.sin(t*30)*.01; SIG.yaw=AI.yaw;
  SIG.animate(dt,{ reach:1, lean:.55, jaw:clamp(t*2.5,0,1), grab:true, twFing:1, headPitch:-.35 });
  SIG.headPos(_v); const ey=P.y+eyeH(); G.grabY+=(ey-.04-_v.y)*Math.min(1,dt*10); P.pitch=damp(P.pitch,Math.atan2(_v.y-ey,Math.max(.2,Math.hypot(_v.x-P.x,_v.z-P.z))),12,dt);
  faceLight.position.set(P.x-Math.sin(P.yaw)*.15,ey+.15,P.z-Math.cos(P.yaw)*.15); faceLight.intensity=.7;
  G.shake=.04*(1-clamp(t/1.4,0,1));
  if (t>1.25 && !G.grabDone){ G.grabDone=true; A.bite(); G.fade=1; }
  if (t>2.2){ G.grabDone=false; G.grabY=null; faceLight.intensity=0; S.strikes++; save(); if (S.strikes>=3) gameOver(); else { G.captured=true; endNight('caught'); } }
}

// ================= LUCI, PORTE, AMBIENTE =================
function updDoors(dt){ for (const d of V.doors){ d.open=damp(d.open,d.target,d.target?4:6,dt); for (const l of d.leafs){ const a=d.open*1.5*l.dir*(d.ax==='x'?-1:1); l.pivot.rotation.y=a; } } }
function updLights(dt){
  const cands=V.fixtures.filter(f=>f.lv===P.lv).map(f=>({ f, d:Math.hypot(f.x-P.x,f.z-P.z) })).filter(c=>c.d<15).sort((a,b)=>a.d-b.d).slice(0,POOL.length);
  const want=new Set(cands.map(c=>c.f));
  for (const l of POOL){ if (l.userData.f && !want.has(l.userData.f)){ l.intensity=damp(l.intensity,0,8,dt); if (l.intensity<.03){ l.userData.f=null; l.intensity=0; } } }
  for (const c of cands){ if (POOL.some(l=>l.userData.f===c.f)) continue; const free=POOL.find(l=>!l.userData.f); if (free){ free.userData.f=c.f; free.intensity=0; } }
  for (const l of POOL){ const f=l.userData.f; if (!f) continue; if (!want.has(f)) continue; l.position.set(f.x,f.y,f.z); l.color.setRGB(...f.col); l.distance=f.d;
    let I=f.I*(G.state==='shift'&&!f.safe&&AI.state==='chase'&&AI.lv===f.lv&&Math.hypot(AI.x-f.x,AI.z-f.z)<6?.15+rnd()*.85:1); if (f.flick){ const n=Math.sin(G.t*13+f.x)*Math.sin(G.t*7.3+f.z); I*=1-f.flick*.25*(n>.7?1:0)-(rnd()<f.flick*.02?.8:0); }
    if (G.state==='shift' && AI.lv===f.lv && Math.hypot(AI.x-f.x,AI.z-f.z)<3.5) I*=.3+.7*Math.abs(Math.sin(G.t*23+f.x));
    l.intensity=damp(l.intensity,I,10,dt); if (f.shade) f.shade.material.emissiveIntensity=1.6*clamp(I/f.I,0,1.2); if (f.bulb) f.bulb.material.color.setRGB(f.col[0]*I*1.2,f.col[1]*I*1.2,f.col[2]*I*1.2); }
  // fulmini
  G.flashT-=dt; let fl=0; if (G.flashT<0){ G.flashT=14+rnd()*30; G.lt=.6; A.thunder(.4+rnd()*1.6,.8+rnd()*.4); }
  if (G.lt>0){ G.lt-=dt; const k=G.lt>.45?1:G.lt>.35?0:G.lt>.25?.7:G.lt>.1?.2:0; fl=k; }
  hemi.intensity=(P.lv===0?.18:.3)+(P.hidden?.15:0)+fl*1.6*(P.lv===0?.15:1); V.skyMat.uniforms.uFlash.value=fl*(P.lv===0?.3:1); V.skyMat.uniforms.uT.value=G.t;
  // torcia con ritardo morbido
  const cp=camera.getWorldPosition(_v); camera.getWorldDirection(_v2);
  G.tdir=G.tdir||new THREE.Vector3().copy(_v2); G.tdir.lerp(_v2,1-Math.exp(-14*dt)).normalize();
  torch.position.copy(cp).add(new THREE.Vector3(-.12,-.1,0).applyQuaternion(camera.quaternion)); torch.target.position.copy(torch.position).addScaledVector(G.tdir,6);
  const red=S.redLight&&owns('torcia')&&loadout().includes('torcia');
  // vicino a un muro la torcia non deve bruciare l'immagine
  { let d=4; const fx=G.tdir.x, fz=G.tdir.z, hl=Math.hypot(fx,fz)||1; for (let t=.2;t<4;t+=.15){ const x=P.x+fx/hl*t*hl, z=P.z+fz/hl*t*hl; let hit=false; for (const b of V.col[P.lv]){ if (x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1){ hit=true; break; } } if (!hit) for (const dd of V.doors){ if (dd.lv!==P.lv||dd.open>.5||dd.noLeaf) continue; const b=dd.box; if (x>b.x0-.05&&x<b.x1+.05&&z>b.z0&&z<b.z1){ hit=true; break; } } if (hit){ d=t; break; } }
    if (G.tdir.y<-.05) d=Math.min(d,eyeH()/-G.tdir.y); G.tnear=damp(G.tnear||1,clamp(Math.pow(d/1.8,1.4),.12,1),8,dt); }
  torch.color.setHex(red?0xff2a1a:0xfff0dc); torch.intensity=damp(torch.intensity,P.torchOn&&!P.hidden?(red?12:18)*(G.tnear||1)*(G.state==='caught'?.12:1):0,20,dt);
  if (P.torchOn && rnd()<.0015*(1+G.danger*20)) torch.intensity*=.1; // sfarfallio nella paura
  beam.position.copy(torch.position); beam.lookAt(torch.target.position); beamMat.uniforms.uK.value=torch.intensity/18*(red?0:1)*clamp(G.tnear||1,.3,1); beam.visible=!G.camMode && torch.intensity>.5;
  dust.position.copy(cp); dust.quaternion.copy(camera.quaternion); dust.material.opacity=.22*clamp(torch.intensity/18,0,1); dust.visible=beam.visible; { const p=dustG.attributes.position; for (let i=0;i<p.count;i++){ p.setY(i,p.getY(i)-dt*.02); p.setX(i,p.getX(i)+Math.sin(G.t*.5+i)*dt*.01); if (p.getY(i)<-1.5) p.setY(i,1.5); } p.needsUpdate=true; }
  torchFill.position.copy(cp); torchFill.intensity=P.torchOn&&!P.hidden?.06:0;
  // orologi
  G.tick=(G.tick||0)+dt; if (G.tick>1){ G.tick=0; for (const c of V.clocks) if (c.lv===P.lv && Math.hypot(c.x-P.x,c.z-P.z)<9) A.clockTick(c.x,LV_Y[c.lv]+c.y,c.z,G.tock=!G.tock); }
}
function levelVis(){ const nearSt = (P.stair!=null) || ['scaleT','scale1','corrC'].includes(V.roomAt(P.x,P.z,P.lv));
  for (let i=0;i<3;i++) V.lv[i].visible = i===P.lv || (nearSt && Math.abs(i-P.lv)===1) || G.state==='cams' && V.cams[G.camI].lv===i;
  if (TASKG) TASKG.children.forEach(m=>{}); }

// ================= HUD =================
let toastQ=0;
function toast(html,cls=''){ const d=document.createElement('div'); d.className='toast '+cls; d.innerHTML=html; $('#toasts').appendChild(d); setTimeout(()=>d.remove(),4200); }
function sub(html,d=4){ const e=$('#sub'); e.innerHTML=html; e.classList.add('on'); clearTimeout(sub.h); sub.h=setTimeout(()=>e.classList.remove('on'),d*1000); }
function card(t,small='',d=3){ const c=$('#card'); c.innerHTML=t+(small?`<small>${small}</small>`:''); c.classList.add('on'); clearTimeout(card.h); card.h=setTimeout(()=>c.classList.remove('on'),d*1000); }
function vib(a){ try { if (window.AndroidBridge&&AndroidBridge.vibrate) AndroidBridge.vibrate(JSON.stringify(a)); else if (navigator.vibrate) navigator.vibrate(a); } catch(e){} }
function fmtClock(m){ const h=Math.floor(m/60), mm=Math.floor(m%60); return String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0'); }
function updHUD(dt){
  $('#clock').textContent=fmtClock(G.clock); G.noiseShow=damp(G.noiseShow,G.noise,G.noise>G.noiseShow?20:3,dt); G.noise=damp(G.noise,0,6,dt);
  const bars=$('#noise').children, lvl=G.noiseShow/16*bars.length; for (let i=0;i<bars.length;i++){ bars[i].className=i<lvl?(i>=4?'on hi':'on'):''; }
  [...$('#strikes').children].forEach((e,i)=>e.classList.toggle('on',i<S.strikes));
  $('#carry').classList.toggle('on',P.carrying>0); $('#shoe').classList.toggle('on',P.blood>0);
  FXU.uDanger.value=G.danger; G.hurt=damp(G.hurt,0,1.2,dt); FXU.uHurt.value=G.hurt; FXU.uFade.value=G.fade; FXU.uT.value=G.t;
}
function renderClip(){ const L=$('#clipL'); if (!L) return; const by={}; for (const T of G.tasks){ const k=(ROOM_NAMES[T.room]||T.room); by[k]=by[k]||{ n:0, d:0 }; by[k].n++; if (T.done) by[k].d++; }
  L.innerHTML=Object.entries(by).sort().map(([k,v])=>`<li class="${v.d>=v.n?'done':''}">${k}: ${v.n-v.d} da fare</li>`).join('')+(P.carrying?'<li>Sacco da incenerire (cantina)</li>':''); }

// ================= MOMENTI DEL GIOCO =================
function setHUD(on){ show($('#hud'),on); if (!on) show($('#clip'),false); }
function fadeTo(d,cb){ const f=$('#flash'); f.style.transition=`opacity ${d}s`; f.style.opacity=1; setTimeout(()=>{ cb&&cb(); f.style.opacity=0; },d*1000+60); }
// ---- titolo: la camera vaga per l'atrio mentre fuori piove ----
function toTitle(){ G.state='title'; setHUD(false); show($('#title')); show($('#tContinue'),S.started && S.night<NIGHTS.length); P.lv=1; AI.state='off'; SIG.setVisible(false); clearTasks();
  P.x=10.5; P.z=15.2; P.y=0; P.yaw=0; P.pitch=.02; P.torchOn=true;
  // la sagoma attraversa in fondo all'atrio, di tanto in tanto
  G.titleT=0; }
function updTitle(dt){ G.titleT+=dt; const t=G.titleT; P.z=15.2-Math.sin(t*.05)*1.4; P.yaw=Math.sin(t*.13)*.18; P.pitch=.02+Math.sin(t*.09)*.03;
  const cyc=t%26; if (cyc>17&&cyc<23){ if (!SIG.vis){ SIG.setVisible(true); aiPlace(9.6,2.2,1); } AI.x=lerp(9.4,11.8,(cyc-17)/6); AI.z=2.4; AI.yaw=PI/2; SIG.x=AI.x; SIG.z=AI.z; SIG.y=0; SIG.yaw=AI.yaw; SIG.speed=.5; SIG.animate(dt,{ calm:true, lean:.2, crouch:0, twFing:.2 }); } else if (SIG.vis) SIG.setVisible(false);
  P.torchOn=false; }
$('#tNew').onclick=()=>{ A.auInit(S.set.vol); if (S.started && !confirm('Ricominciare il contratto da capo? I progressi andranno persi.')) return; const keep=S.set; S=DEF(); S.set=keep; S.started=true; save(); show($('#title'),false); startIntro(); };
$('#tContinue').onclick=()=>{ A.auInit(S.set.vol); show($('#title'),false); startPrep(); };
$('#tSet').onclick=()=>{ A.auInit(S.set.vol); setPause(true,true); };
// ---- intro ----
function story(steps, done){ const el=$('#story'), inn=$('#storyIn'); show(el); let i=0, skipT=null;
  const next=()=>{ if (i>=steps.length){ show(el,false); el.onpointerdown=el.onpointerup=null; done(); return; } const s=steps[i++]; inn.innerHTML=s.html; if (s.fx) s.fx(); A.ui('paper'); };
  el.onpointerdown=()=>{ skipT=setTimeout(()=>{ i=steps.length; next(); },900); }; el.onpointerup=()=>{ if (skipT){ clearTimeout(skipT); skipT=null; next(); } }; next(); }
function startIntro(){
  A.setAmb({ rain:1, drone:.2 });
  story([
    { html:`<div class="phone"><div class="ad"><h4>Cercasi addetto/a pulizie notturne</h4>Villa Serena, in collina.<br><b>400 € a notte</b>, vitto e alloggio.<br>Nessuna esperienza richiesta. Massima discrezione.<br><br><i>Contattare La Gestione.</i></div></div>` },
    { html:`<div class="txt">Hai risposto all'annuncio alle tre di notte.<br>Ti hanno richiamato dopo un minuto.</div>` },
    { fx:()=>A.hello(), html:`<div class="txt">Una voce di donna, gentile:<br>«Le chiavi sono sotto lo zerbino. Scenda subito in cantina, nella stanza di servizio.<br>E non salga al primo piano.»</div>` },
  ], ()=>{ introScene(); });
}
function introScene(){ G.state='cine'; setHUD(false); P.lv=1; P.x=10.5; P.z=15.6; P.yaw=0; P.pitch=0; P.torchOn=true; G.cineT=0; V.doors.find(d=>d.id==='front').target=0;
  G.cine=(dt)=>{ G.cineT+=dt; const t=G.cineT; P.z=15.6-Math.min(t,9)*.35; P.yaw=Math.sin(t*.4)*.12; P.pitch=-.04+Math.sin(t*.7)*.02;
    if (t>4 && t<4.1){ G.lt=.6; A.thunder(.2,1.1); SIG.setVisible(true); aiPlace(9.5,1.6,1); }
    if (t>4 && t<6.4){ AI.x=lerp(9.4,11.9,(t-4)/2.4); AI.z=1.8; SIG.x=AI.x; SIG.z=AI.z; SIG.y=0; SIG.yaw=PI/2; SIG.speed=.7; SIG.animate(dt,{ calm:true, lean:.15, twFing:.2 }); } else if (t>6.4) SIG.setVisible(false);
    if (t>5.2 && t<5.3) sub('<i>«...e non salga al primo piano.»</i>',3);
    if (t>9){ G.cine=null; fadeTo(1.2,()=>startPrep(true)); } };
}
// ---- preparazione nella stanza di servizio ----
function startPrep(first){
  G.state='prep'; setHUD(true); show($('#clock')); G.clock=23*60+41; P.lv=0; P.x=18.2; P.z=3.6; P.y=LV_Y[0]; P.yaw=PI*.62; P.pitch=-.05; P.stair=null; P.hidden=null; P.carrying=0; P.blood=0; P.torchOn=true; P.crouchOn=false;
  AI.state='off'; SIG.setVisible(false); if (AI.hum){ AI.hum.stop(); AI.hum=null; }
  for (const d of V.doors){ d.target=0; d.open=0; } G.fade=0; G.warned=false; G.toolUses={}; G.vac=false; P.lipstick=S.lipstick||false;
  const N=NIGHTS[S.night]; $('#nightL').textContent=`Notte ${N.n} · Villa Serena`;
  // fame: ospiti mangiati stanotte
  const guest=GUESTS.find(g=>g.id===N.guests[0]); G.eaten = S.fled ? 0 : guest.n;
  G.hunger = G.eaten>=2?'sazia' : G.eaten===1?'normale' : (S.hungerPrev===0?'furiosa':'affamata');
  clearTasks(); renderClip(); updToolBtn();
  A.setAmb({ rain:.25, drone:.05, hum:.6 });
  card(`Notte ${N.n}`,'23:41 · stanza di servizio',3.5);
  V.ansLed.visible=true; G.vmPlayed=false;
  setTimeout(()=>{ if (G.state==='prep') toast(S.night===0?'Leggi <b>le regole</b> sul muro e ascolta <b>la segreteria</b>. Quando sei pronto, apri la porta.':'Il <b>computer</b> ha il negozio del fornitore. Quando sei pronto, apri la porta.'); },3800);
  if (first) setTimeout(()=>{ if (G.state==='prep' && !G.vmPlayed) playVoicemail(); },5000);
}
// ---- il pasto: chiuso dentro, guardi dalla telecamera ----
function beginPasto(){
  G.state='pasto'; genNight(); G.pastoT=0; G.clock=0; setHUD(false); A.ui('click'); A.doorAt(16,LV_Y[0],3,'locked');
  const N=NIGHTS[S.night], guest=GUESTS.find(g=>g.id===N.guests[0]), room=V.rooms[guest.stanza];
  // il corpo dell'ospite (solo durante il pasto) e la Signora china su di lui
  G.corpse=null; if (G.eaten){ const bed=room.furn.find(f=>f.id==='GothicBed_01'); const c=corpse(mulberry32(5+S.night),ASSETS.head?headGeoGuest():null,headMatGuest(),pick([0x2b3a55,0x5b1d1d,0x3d2b20])); c.position.set(bed.x+(guest.stanza==='camera1'?0:0),LV_Y[2]+.62,bed.z); c.rotation.y=rnd()*6; scene.add(c); G.corpse=c; }
  SIG.setVisible(G.eaten>0); const bx=room.cx, bz=guest.stanza==='camera1'?13.2:2.8; aiPlace(bx+.4,bz,2); AI.yaw=guest.stanza==='camera1'?0:PI; AI.state='eat';
  G.camI=V.cams.findIndex(c=>c.name===(guest.stanza==='camera1'?'CAMERA 1':'CAMERA 2')); openCams(true);
  card('00:00','',2.5); A.setAmb({ rain:.6, drone:.6 }); A.stinger(false);
  if (G.eaten){ setTimeout(()=>A.screamAt(bx,LV_Y[2],bz,true,1),900); setTimeout(()=>A.screamAt(bx,LV_Y[2],bz,false,.9),1700); setTimeout(()=>A.thump(bx,LV_Y[2],bz,.9),2400); }
  else setTimeout(()=>{ sub('<i>Stanotte gli ospiti non ci sono. Senti dei passi al piano di sopra. Veloci.</i>',5); A.screechAt(bx,LV_Y[2],bz,.6); },1500);
}
function updPasto(dt){ G.pastoT+=dt; const t=G.pastoT;
  if (AI.state==='eat'){ SIG.x=AI.x; SIG.z=AI.z; SIG.y=AI.y; SIG.yaw=AI.yaw; SIG.speed=0; SIG.animate(dt,{ eat:G.eaten?1:0, lean:.3, calm:false, twFing:.4 }); G.eatT-=dt; if (G.eatT<0 && G.eaten){ G.eatT=.5+rnd()*1.2; A.eatAt(AI.x,AI.y,AI.z,.8); } }
  if (t>2 && t<2.1 && G.eaten) sub('<i>Dalla telecamera della camera, qualcosa si muove sopra il letto.</i>',4);
  G.clock=Math.min(15,t/1.6);
  if (t>(G.eaten?16:8) || G.skipPasto){ G.skipPasto=false; closeCams(); if (G.corpse){ scene.remove(G.corpse); G.corpse=null; } startShift(); } }
// ---- il turno ----
function startShift(){
  G.state='shift'; setHUD(true); G.clock=15; G.events.length=0; P.breath=1; card('00:15','La porta è aperta. Pulisci tutto entro le 06:00.',3.5);
  A.doorAt(16,LV_Y[0],3,'open'); V.doors.find(d=>d.id==='d_serv').target=1;
  // la Signora comincia a girare dalla camera degli ospiti
  SIG.setVisible(true); AI.habit={}; AI.scent=0; AI.heardBreath=false; aiPickWander();
  AI.hum=A.humStart(); A.setAmb({ rain:.35, drone:.25 }); V.ansLed.visible=false;
  for (const h of V.hides) h.known=Math.max(0,h.known-.3);
  updToolBtn(); renderClip(); inRun(true);
}
const MIN_PER_SEC = (6*60-15)/(12*60);
function updShift(dt){ G.clock+=dt*345/(NIGHTS[Math.min(S.night,NIGHTS.length-1)].minutes*60); G.clock=Math.min(G.clock,360);
  if (G.clock>=360) endNight('dawn');
  A.heartTick(dt, G.danger>.3?60+G.danger*80:0);
  A.setAmb({ rain:P.lv===0?.15:.45, drone:.15+G.danger*.6, hum:P.lv===0?.5:0, tension:G.danger>.25?G.danger:0 });
}
function endNight(why){
  if (G.state==='report') return; inRun(false);
  const prevState=G.state; G.state='report'; setHUD(false); G.fade=0; if (AI.hum){ AI.hum.stop(); AI.hum=null; } SIG.setVisible(false); AI.state='off'; G.vac=false; A.setVac(0); A.setScrub(0,0);
  if (why==='dawn'){ A.thunder(0,.5); card('06:00','Il turno è finito.',2.5); }
  const N=NIGHTS[S.night], ev=evidence(); const done=G.tasks.filter(t=>t.done).length, tot=G.tasks.length;
  let pay=why==='caught'?0:400; const fine=Math.round(ev*25); pay=Math.max(0,pay-fine); const warnFine=G.warned?100:0; pay=Math.max(0,pay-warnFine);
  S.money+=pay;
  // domani
  const guestsSaw = ev>=6; const fled = G.warned || guestsSaw; const nextN=NIGHTS[S.night+1];
  const g=GUESTS.find(x=>x.id===N.guests[0]);
  if (G.eaten) S.reviews.unshift({ nome:g.nome, t:g.rec, n:S.night });
  S.hungerPrev=G.eaten; if (G.warned && nextN) S.saved+=GUESTS.find(x=>x.id===nextN.guests[0]).n;
  S.fled=fled; S.lipstick=P.lipstick; S.night++; save();
  const ng=nextN?GUESTS.find(x=>x.id===nextN.guests[0]):null;
  const lines=[ ['Faccende completate',`${done} / ${tot}`], ['Tracce lasciate',ev? ev.toFixed(1):'nessuna'], ['Trattenute per sporco',`− ${fine} €`] ];
  if (warnFine) lines.push(['Comunicazione con gli ospiti',`− ${warnFine} €`]);
  if (why==='caught') lines.unshift(['Turno interrotto','ti ha preso']);
  const guestTxt = !ng ? '' : fled ? `<div class="guest"><b>Domani:</b> ${ng.nome} (${ng.tipo}) ${ng.n>1?'hanno':'ha'} prenotato la ${ROOM_NAMES[ng.stanza]}.<br><i>${G.warned?'Hanno trovato il tuo messaggio sullo specchio.':'Hanno visto qualcosa che non dovevano.'} Se ne andranno prima di notte.</i><br><b>Stanotte lei non mangerà.</b></div>` : `<div class="guest"><b>Domani:</b> ${ng.n>1?'arrivano':'arriva'} ${ng.nome} — ${ng.tipo}, ${ROOM_NAMES[ng.stanza]}.</div>`;
  setTimeout(()=>{ const r=$('#reportIn'); r.innerHTML=`<h2>Valutazione · Notte ${N.n}</h2>${why==='caught'?'<p><i>Ti sei risvegliato nella stanza di servizio. Hai un livido viola sul collo, a forma di dita lunghissime.</i></p>':''}
    <table>${lines.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}<tr class="tot"><td><b>Paga della notte</b></td><td><b>${pay} €</b></td></tr><tr><td>Saldo</td><td>${S.money} €</td></tr></table>${guestTxt}
    <p style="text-align:center;margin-top:10px"><button class="btn" id="rNext">${ng?'CONTINUA':'…'}</button></p>`; show($('#report')); A.ui('paper'); if (pay) A.ui('coins');
    $('#rNext').onclick=()=>{ show($('#report'),false); if (!ng) startEnding(); else startPrep(); }; }, why==='dawn'?2600:900);
}
function gameOver(){ G.state='dead'; inRun(false); if (AI.hum){ AI.hum.stop(); AI.hum=null; } setHUD(false);
  const c=$('#snap'); if (SNAP.ok){ c.width=SNAP.c.width; c.height=SNAP.c.height; c.getContext('2d').drawImage(SNAP.c,0,0); }
  $('#deathT').textContent='TI HA MANGIATO'; $('#deathP').innerHTML='La terza volta non ti ha lasciato andare.<br>Domattina la Gestione appenderà un nuovo annuncio. La targhetta numero 49 è già pronta.';
  $('#deathB').innerHTML='<button class="btn" id="dRe">NUOVO CONTRATTO</button>'; show($('#death')); A.setAmb({ rain:.4, drone:0 });
  $('#dRe').onclick=()=>{ const keep=S.set; S=DEF(); S.set=keep; S.started=true; save(); show($('#death'),false); startIntro(); }; }
const SNAP={ c:document.createElement('canvas'), ok:false };
function takeSnap(){ G.wantSnap=true; }
function doSnap(){ const c=SNAP.c, src=renderer.domElement; c.width=Math.min(640,src.width); c.height=Math.round(c.width*src.height/src.width); try { c.getContext('2d').drawImage(src,0,0,c.width,c.height); SNAP.ok=true; } catch(e){} }
// ---- finale della prima parte ----
function startEnding(){ G.state='cine'; setHUD(false);
  story([
    { html:`<div class="txt"><i>La segreteria lampeggia.</i></div>`, fx:()=>{ A.machineBeep(); } },
    { html:`<div class="txt">«Tesoro... sono Marta. La Gestione è molto contenta di te.<br>Tre notti e sei ancora intero. Io alla terza piangevo.»</div>`, fx:()=>A.voice(4) },
    { html:`<div class="txt">«Domani notte non serve che pulisci.<br>Sali al primo piano. Apri la porta in fondo.<br><b>Lei vuole conoscerti.</b>»</div>`, fx:()=>A.voice(4) },
  ], ()=>{ endScene(); }); }
function endScene(){ G.state='cine'; P.lv=2; P.x=13.6; P.z=15.2; P.y=LV_Y[2]; P.yaw=PI*.12; P.pitch=0; P.torchOn=true; G.cineT=0; const dsig=V.doors.find(d=>d.id==='d_sig');
  G.cine=(dt)=>{ G.cineT+=dt; const t=G.cineT; P.z=15.2-Math.min(t,6)*.42; P.x=13.6+Math.min(t,6)*.18; P.yaw=lerp(PI*.12,-PI/2*.9,clamp((t-3)/3,0,1));
    if (t>5.5 && t<5.6){ dsig.target=1; A.doorAt(dsig.x,dsig.y,dsig.z,'open'); }
    if (t>6.5 && t<6.6){ SIG.setVisible(true); aiPlace(16.3,11,2); A.stinger(true); }
    if (t>6.5){ AI.yaw=-PI/2; SIG.x=AI.x; SIG.z=AI.z; SIG.y=LV_Y[2]; SIG.yaw=AI.yaw; SIG.speed=0; SIG.animate(dt,{ calm:true, lean:.1, headYaw:Math.sin(t*1.3)*.1, jaw:clamp((t-8)*.4,0,.7), twFing:.6 }); }
    if (t>9.5 && !G.endF){ G.endF=true; fadeTo(.15,()=>{ SIG.setVisible(false); card('CONTINUA','Notte 4 · prossimamente',4); setTimeout(credits,4200); }); G.cine=null; } }; }
function credits(){ G.state='credits'; const r=$('#roll'); show($('#credits'));
  r.innerHTML=`<h1>CHECK-OUT</h1><p>Hai salvato ${S.saved} ospiti.</p><h3>CREATO DA</h3><p><b>AgonyApp</b></p><h3>LA VILLA</h3><p>Arredi e materiali: Poly Haven (CC0)</p><h3>LA SIGNORA</h3><p>Volto: scansione "Infinite" di Lee Perry-Smith, Infinite Realities (CC BY 3.0)<br>Mani: WebXR Input Profiles (W3C)</p><h3>SUONI</h3><p>OpenGameArt (CC0): rubberduck, qubodup, WuxiaScrub, alxl, kindland, bart, Aureolus_Omicron, StarNinjas, Independent.nu, Till Behrend, AuraVoice, mikeask, w.forster, techiew, congusbongus, EZduzziteh<br>Horror Sound Effects Library: Little Robot Sound Factory (CC-BY 3.0)<br>Footsteps: congusbongus (CC-BY 3.0)<br>Ninna nanna e voce di Marta sintetizzate</p><h3>MOTORE</h3><p>Three.js (MIT)</p><h3>CARATTERI</h3><p>IM Fell English, VT323 (OFL) · Special Elite (Apache)</p><br><br><p><i>Grazie per aver soggiornato a Villa Serena.</i><br>★★★★★</p><br><br><h1 style="font-size:30px">Creato da AgonyApp</h1>`;
  r.style.transition='none'; r.style.top='100%'; void r.offsetWidth; r.style.transition='top 38s linear'; r.style.top=-(r.scrollHeight+40)+'px'; A.musicBox(.1);
  const end=()=>{ show($('#credits'),false); toTitle(); }; setTimeout(end,39000); $('#credits').onclick=end; }
function inRun(v){ try { window.AndroidBridge?.setInRun?.(!!v); } catch(e){} }

// ================= PC, TELECAMERE, REGOLE, SEGRETERIA =================
function showPaper(html){ const o=$('#paperOv'); $('#paperIn').innerHTML='<button class="x">✕</button>'+html; show(o); G.paperOpen=true; o.onclick=()=>{ show(o,false); G.paperOpen=false; A.ui('paper'); }; }
function showRules(){ const rs=RULES[Math.min(S.night,RULES.length-1)]; showPaper(`<h2>Le Regole della Casa</h2><ul>${rs.map(r=>`<li class="${r.ink}">${r.t}</li>`).join('')}</ul>`); }
function playVoicemail(){ G.vmPlayed=true; V.ansLed.visible=false; const L=VOICEMAIL[Math.min(S.night,VOICEMAIL.length-1)]; A.machineBeep(); let t=900;
  for (const line of L){ setTimeout(()=>{ sub('<b>Marta:</b> «'+line+'»',5.5); A.voice(4.5,230); },t); t+=5600; } }
let PCTAB='site';
function openPC(){ G.pcOpen=true; show($('#pc')); A.ui('pc'); renderPC(); }
function closePC(){ G.pcOpen=false; show($('#pc'),false); }
function renderPC(){
  const tabs=[['site','Soggiorni d\'Incanto'],['mail','Posta'],['shop','Fornitore'],['cams','Telecamere'],['files','File']];
  $('#pcTabs').innerHTML=tabs.map(([k,n])=>`<button data-t="${k}" class="${PCTAB===k?'on':''}">${n}</button>`).join('')+'<button class="x" data-t="x">✕ chiudi</button>';
  $('#pcTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{ A.ui('click'); if (b.dataset.t==='x') return closePC(); if (b.dataset.t==='cams'){ closePC(); openCams(); return; } PCTAB=b.dataset.t; renderPC(); });
  $('#pcMoney').textContent=`Saldo: ${S.money} €`; const B=$('#pcBody');
  if (PCTAB==='site'){ const revs=S.reviews.map(r=>`<div class="rev"><b>${r.nome}</b> <span class="st">★★★★★</span> · ${r.n===S.night-1?'ieri':'qualche giorno fa'}<br>${r.t}</div>`).join('')+OLD_REVIEWS.map(r=>`<div class="rev"><b>${r.nome}</b> <span class="st">★★★★★</span> · ${r.data}<br>${r.t}</div>`).join('');
    B.innerHTML=`<div class="listing"><h4>Villa Serena · Dimora d'epoca in collina</h4><span class="st">★★★★★</span> 5,0 · ${312+S.reviews.length} recensioni · Superhost<br><br>Villa ottocentesca immersa nel silenzio. Arredi originali, camere matrimoniali, colazione lasciata dalla padrona di casa. <b>Self check-in.</b> Check-out: non necessario.<br><br>${revs}</div>`; }
  if (PCTAB==='mail'){ const ms=MAIL.filter(m=>m.n<=S.night); B.innerHTML=`<h3>Posta in arrivo</h3>`+ms.slice().reverse().map((m,i)=>`<div class="mail"><b>${m.da}</b> — ${m.ogg}<pre class="hide">${m.t}</pre></div>`).join(''); B.querySelectorAll('.mail').forEach(d=>d.onclick=()=>{ d.querySelector('pre').classList.toggle('hide'); A.ui('type'); }); }
  if (PCTAB==='shop'){ B.innerHTML=`<h3>Fornitore Pulizie Notturne s.r.l.</h3><p style="margin-bottom:8px">Attrezzi permanenti e da portare con te (massimo 3 nel turno). Tocca un attrezzo che possiedi per portarlo o lasciarlo.</p><div class="shop">${SHOP.map(it=>{ const o=owns(it.id), inL=S.loadout.includes(it.id);
      return `<div class="item ${o?'own':''}"><b>${it.nome}</b> — ${it.prezzo} €<br>${it.d}<br>${o?(it.perm?'✔ In uso':`<button data-l="${it.id}">${inL?'✔ Lo porti':'Portalo'}</button>`):`<button data-b="${it.id}">Compra</button>`}</div>`; }).join('')}</div>`;
    B.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{ const it=SHOP.find(x=>x.id===b.dataset.b); if (S.money<it.prezzo){ A.ui('bad'); return; } S.money-=it.prezzo; S.owned.push(it.id); if (!it.perm && S.loadout.length<3) S.loadout.push(it.id); save(); A.ui('coins'); renderPC(); updToolBtn(); });
    B.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ const id=b.dataset.l; if (S.loadout.includes(id)) S.loadout=S.loadout.filter(x=>x!==id); else if (S.loadout.length<3) S.loadout.push(id); save(); A.ui('click'); renderPC(); updToolBtn(); }); }
  if (PCTAB==='files'){ B.innerHTML=S.code?`<h3>REGISTRO_GESTIONE.txt</h3><pre style="white-space:pre-wrap;font:19px VT">Addetti: 47 (+1 in prova)\nOspiti serviti: 312\nOspiti scappati: ${S.saved}\n\nNota: la mamma rifiuta gli addetti. Solo ospiti.\nNota: l'addetto 47 (Marta) promossa. Ora parla con loro al telefono.\nNota: se l'addetto in prova arriva alla settima notte, la mamma vuole vederlo.\n      Non sappiamo perché. L'ultima volta che ha voluto vedere qualcuno è diventato lei.</pre>`
      : `<h3>File protetto</h3><p>REGISTRO_GESTIONE.txt — inserire la data (GGMMAAAA)</p><input id="code" maxlength="8" inputmode="numeric" style="font:28px VT;background:#000;color:#7dff9a;border:1px solid #2a352a;padding:4px 8px;width:180px;margin:8px 0"> <button id="codeB" style="font:22px VT;color:#7dff9a;border:1px solid #7dff9a;padding:2px 12px">APRI</button>`;
    const b=$('#codeB'); if (b) b.onclick=()=>{ if ($('#code').value==='14081974'){ S.code=true; save(); A.ui('item'); renderPC(); } else A.ui('bad'); }; }
}
function openCams(pasto){ G.prevState=G.state; if (!pasto) G.state='cams'; G.camMode=true; show($('#cams')); setHUD(false); FXU.uCam.value=1; renderCamLabel(); $('#camExit').textContent=pasto?'SALTA':'ESCI'; }
function closeCams(){ G.camMode=false; show($('#cams'),false); FXU.uCam.value=0; if (G.state==='cams'){ G.state=G.prevState==='cams'?'prep':G.prevState; setHUD(true); } }
function renderCamLabel(){ const c=V.cams[G.camI]; $('#camName').textContent='CAM '+(G.camI+1)+' · '+c.name; }
$('#camPrev').onclick=()=>{ if (G.state==='pasto') return; G.camI=(G.camI+V.cams.length-1)%V.cams.length; renderCamLabel(); A.ui('click'); A.staticNoise?.(); };
$('#camNext').onclick=()=>{ if (G.state==='pasto') return; G.camI=(G.camI+1)%V.cams.length; renderCamLabel(); A.ui('click'); };
$('#camExit').onclick=()=>{ if (G.state==='pasto'){ G.skipPasto=true; return; } closeCams(); };
const camObj=new THREE.PerspectiveCamera(80,1,.05,40); const irLight=new THREE.PointLight(0xffffff,0,20,.8); scene.add(irLight);

// ================= PAUSA =================
function setPause(on, fromTitle){ G.paused=on; show($('#pause'),on); if (on){ try { document.exitPointerLock(); } catch(e){} $('#sSens').value=S.set.sens; $('#sVol').value=S.set.vol; $('#sQ').value=S.set.q; show($('#pQuit'),!fromTitle); A.auSuspend(false); } }
$('#pResume').onclick=()=>{ setPause(false); };
$('#pQuit').onclick=()=>{ setPause(false); if (AI.hum){ AI.hum.stop(); AI.hum=null; } inRun(false); toTitle(); };
$('#sSens').oninput=e=>{ S.set.sens=+e.target.value; save(); };
$('#sVol').oninput=e=>{ S.set.vol=+e.target.value; A.setVol(S.set.vol); save(); };
$('#sQ').onchange=e=>{ S.set.q=+e.target.value; save(); applyQuality(); };
window.__pause=()=>{ if (G.state==='shift') setPause(true); A.auSuspend(true); };
window.__resume=()=>{ A.auSuspend(false); };
window.__back=()=>{ if (G.pcOpen){ closePC(); return true; } if (G.paperOpen){ show($('#paperOv'),false); G.paperOpen=false; return true; } if (G.state==='cams'){ closeCams(); return true; } if (G.state==='shift'||G.state==='prep'){ setPause(!G.paused); return true; } return false; };

// ================= CICLO PRINCIPALE =================
function update(dt){
  G.t+=dt;
  const st=G.state;
  if (st==='title') updTitle(dt);
  if (st==='cine' && G.cine) G.cine(dt);
  if (st==='prep' && !G.pcOpen && !G.paperOpen){ updPlayer(dt); }
  if (st==='shift' && !G.pcOpen && !G.paperOpen){ updPlayer(dt); updShift(dt); updRattles(dt); }
  if (st==='shift' || st==='cams' && G.prevState==='shift') updAI(dt);
  if (st==='pasto') updPasto(dt);
  if (st==='caught') updGrab(dt);
  if (st==='prep'||st==='shift') updInteract(dt);
  updDoors(dt); updLights(dt); updHUD(dt); updViewModel(dt);
}
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min(.05,(now-last)/1000); last=now; if (!READY) return;
  if (G.paused){ dt=0; }
  update(dt);
  // camera
  const ey=P.y+eyeH()+Math.sin(P.bob)*.025*Math.min(1,Math.hypot(P.vx,P.vz)/2);
  camera.position.set(P.x,ey,P.z); camera.rotation.order='YXZ'; camera.rotation.set(P.pitch,P.yaw,Math.sin(P.bob*.5)*.006);
  if (G.shake){ camera.position.x+=(rnd()-.5)*G.shake; camera.position.y+=(rnd()-.5)*G.shake; G.shake=damp(G.shake,0,4,dt); }
  A.listen(camera.position.x,camera.position.y,camera.position.z,P.yaw);
  levelVis(); SIG.g.visible=SIG.vis && V.lv[AI.lv].visible;
  for (const a of SIG.arms) if (a.hand) a.hand.root.visible=SIG.g.visible;
  // render (telecamera di sicurezza o prima persona)
  if (G.camMode){ const c=V.cams[G.camI]; camObj.aspect=innerWidth/innerHeight; camObj.updateProjectionMatrix(); camObj.position.set(c.x,LV_Y[c.lv]+c.y,c.z); camObj.lookAt(c.tx,LV_Y[c.lv]+.6,c.tz);
    for (let i=0;i<3;i++) V.lv[i].visible=i===c.lv; SIG.g.visible=SIG.vis&&AI.lv===c.lv; for (const a of SIG.arms) if (a.hand) a.hand.root.visible=SIG.g.visible;
    const ti=torch.intensity; torch.intensity=0; hemi.intensity=.6; irLight.position.copy(camObj.position); irLight.intensity=14; const fd=scene.fog.density; scene.fog.density=.02; VM.visible=false; composer.passes[0].camera=camObj; composer.render(); composer.passes[0].camera=camera; torch.intensity=ti; irLight.intensity=0; scene.fog.density=fd;
    $('#camTs').textContent=`NOTTE ${NIGHTS[Math.min(S.night,2)].n} · ${fmtClock(G.clock)}:${String(Math.floor(G.t*10)%60).padStart(2,'0')}`; }
  else composer.render();
  if (G.wantSnap){ G.wantSnap=false; doSnap(); }
}
requestAnimationFrame(frame);
load();
window.__dbg={ sim:(n,dt=.05)=>{ for(let i=0;i<n;i++) update(dt); return 1; }, G,P,AI,IN,S:()=>S,V:()=>V,SIG:()=>SIG,startPrep,beginPasto,startShift,genNight,aiPlace,aiPickWander,endNight,openCams,closeCams,camera,scene,renderer };
