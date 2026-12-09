// CHECK-OUT — la Signora: modello procedurale (scansione del volto deformata, guanti di gomma con scheletro), animazione e IA.
// Creato da AgonyApp.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { texSignoraSkin, texDress, texApron, mulberry32 } from './tex.js';
import { LV_Y } from './villa.js';

const PI=Math.PI, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const _v1=new THREE.Vector3(), _v2=new THREE.Vector3(), _v3=new THREE.Vector3(), _m=new THREE.Matrix4(), _r=new THREE.Matrix4();

// ---------------- MANI (stesso sistema di RESIDUI) ----------------
export const FINGERS={ thumb:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],
  index:['index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-phalanx-intermediate','index-finger-phalanx-distal','index-finger-tip'],
  middle:['middle-finger-metacarpal','middle-finger-phalanx-proximal','middle-finger-phalanx-intermediate','middle-finger-phalanx-distal','middle-finger-tip'],
  ring:['ring-finger-metacarpal','ring-finger-phalanx-proximal','ring-finger-phalanx-intermediate','ring-finger-phalanx-distal','ring-finger-tip'],
  pinky:['pinky-finger-metacarpal','pinky-finger-phalanx-proximal','pinky-finger-phalanx-intermediate','pinky-finger-phalanx-distal','pinky-finger-tip'] };
export function makeHand(gl, side, mat, fingerLen=1){
  if (!gl) return null; const root=SkeletonUtils.clone(gl.scene), B={}; let mesh=null;
  root.traverse(o=>{ if (o.isSkinnedMesh){ mesh=o; o.material=mat; o.frustumCulled=false; o.castShadow=true; } if (o.isBone) B[o.name]=o; });
  root.updateMatrixWorld(true);
  const rest={}; for (const k in B) rest[k]=B[k].matrix.clone();
  const rel={}; for (const f in FINGERS){ const ch=FINGERS[f]; for (let i=1;i<ch.length;i++){ const m=rest[ch[i-1]].clone().invert().multiply(rest[ch[i]]); if (fingerLen!==1 && i>=2){ const p=new THREE.Vector3().setFromMatrixPosition(m).multiplyScalar(fingerLen); m.setPosition(p); } rel[ch[i]]=m; } }
  const wInv=new THREE.Matrix4().copy(B.wrist.matrixWorld).invert();
  return { root, mesh, B, rest, rel, wInv, side };
}
export function poseHand(h, curl, opp=0, spread=0){
  for (const f in FINGERS){ const ch=FINGERS[f], c=curl[f]||[]; const M=_m.copy(h.rest[ch[0]]);
    const sp = f==='index'?-spread : f==='ring'?spread*.6 : f==='pinky'?spread*1.3 : 0;
    if (f==='thumb') M.multiply(_r.makeRotationY(h.side==='l'?-opp:opp)).multiply(_r.makeRotationX(-opp*.4));
    M.decompose(h.B[ch[0]].position,h.B[ch[0]].quaternion,h.B[ch[0]].scale);
    for (let i=1;i<ch.length;i++){ M.multiply(h.rel[ch[i]]); if (i<ch.length-1){ if (i===1 && sp) M.multiply(_r.makeRotationY(sp)); M.multiply(_r.makeRotationX(-(c[i-1]||0))); } M.decompose(h.B[ch[i]].position,h.B[ch[i]].quaternion,h.B[ch[i]].scale); }
  }
}
export function placeHand(h, P, F, D){
  const zw=_v1.copy(F).negate().normalize(), yw=_v2.copy(D); yw.addScaledVector(zw,-yw.dot(zw)).normalize(); const xw=_v3.crossVectors(yw,zw);
  _m.makeBasis(xw,yw,zw).setPosition(P); _m.multiply(h.wInv); _m.decompose(h.root.position,h.root.quaternion,h.root.scale);
}
export const POSE = {
  RELAX:{ thumb:[.25,.3], index:[.25,.45,.3], middle:[.35,.55,.35], ring:[.45,.6,.4], pinky:[.55,.65,.45] },
  OPEN: { thumb:[.05,.05], index:[.02,.05,.02], middle:[.02,.05,.02], ring:[.04,.05,.03], pinky:[.05,.06,.04] },
  CLAW: { thumb:[.4,.5], index:[.5,.9,.7], middle:[.5,.95,.75], ring:[.55,1,.8], pinky:[.6,1,.85] },
  FIST: { thumb:[.8,.9], index:[1.35,1.55,.9], middle:[1.45,1.6,.9], ring:[1.5,1.6,.9], pinky:[1.55,1.55,.9] },
  GRIP: { thumb:[.5,.6], index:[1.0,1.2,.6], middle:[1.1,1.25,.6], ring:[1.15,1.25,.65], pinky:[1.2,1.2,.6] },
};
export function gloveMat(color=0xd9ac22, bloody=.5){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle='#'+color.toString(16).padStart(6,'0'); g.fillRect(0,0,256,256);
  for (let i=0;i<900;i++){ g.fillStyle=`rgba(${Math.random()<.5?120:255},${Math.random()<.5?90:220},40,${Math.random()*.08})`; g.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*10,1+Math.random()*3); }
  for (let i=0;i<14*bloody;i++){ const x=Math.random()*256, y=Math.random()*256, r=4+Math.random()*24; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'rgba(70,6,4,.9)'); gr.addColorStop(.6,'rgba(90,10,6,.5)'); gr.addColorStop(1,'rgba(90,10,6,0)'); g.fillStyle=gr; g.beginPath(); g.ellipse(x,y,r,r*(.4+Math.random()*.8),Math.random()*3,0,7); g.fill(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map:t, roughness:.32, metalness:0, envMapIntensity:1.2 });
}

// ---------------- MODELLO ----------------
function swayMat(mat, U, amp){ // gonna e capelli ondeggiano (vertex shader)
  mat.onBeforeCompile=(sh)=>{ sh.uniforms.uT=U.uT; sh.uniforms.uSw=U.uSw;
    sh.vertexShader='uniform float uT; uniform vec2 uSw;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       float k=clamp(-position.y/${amp.toFixed(3)},0.,1.); k=k*k;
       transformed.x += (sin(uT*3.1+position.y*6.0+position.z*4.0)*.025 + uSw.x)*k;
       transformed.z += (sin(uT*2.7+position.y*5.0+position.x*5.0)*.025 + uSw.y)*k;`); };
  return mat;
}
function headGeoSignora(headGLTF){
  let geo=null; headGLTF.scene.traverse(o=>{ if (o.isMesh && !geo) geo=o.geometry; }); geo=geo.clone();
  const p=geo.attributes.position, col=new Float32Array(p.count*3);
  for (let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    // occhi infossati e neri
    const de=Math.min(Math.hypot(x-.72,(y-1.72)*1.1,(z-1.7)*.6), Math.hypot(x+.72,(y-1.72)*1.1,(z-1.7)*.6));
    let k=1; if (de<.75){ const t=1-de/.75; k=1-t*t*1.05; p.setZ(i, z - t*t*.45); }
    // guance scavate
    const dc=Math.min(Math.hypot(x-1.05,y-.45,(z-1.3)*.7), Math.hypot(x+1.05,y-.45,(z-1.3)*.7)); if (dc<.7){ const t=1-dc/.7; p.setX(i, x*(1-t*.12)); k*=1-t*.25; }
    // labbra scure, collo livido
    const dl=Math.hypot(x*.7,(y-.02)*2.2,(z-2.2)); if (dl<.6) k*=.55+dl*.6;
    if (y<-.9){ const t=Math.min(1,(-.9-y)/1.2); p.setX(i, x*(1-t*.72)); p.setZ(i, lerp(z, z*.35-.2, t)); k*=.75; }
    col[i*3]=k*.98; col[i*3+1]=k*.93; col[i*3+2]=k*.92; }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.computeVertexNormals(); return geo;
}

export class Signora {
  constructor(scene, A){
    this.scene=scene; this.A=A; this.U={ uT:{ value:0 }, uSw:{ value:new THREE.Vector2() }, uJaw:{ value:0 } };
    this.g=new THREE.Group(); scene.add(this.g); this.build();
    this.x=0; this.z=0; this.lv=2; this.y=LV_Y[2]; this.yaw=0; this.speed=0; this.ph=0; this.crouch=0; this.lean=.15; this.reach=0; this.eat=0; this.headYaw=0; this.headPitch=0; this.twitch=0; this.twT=1; this.look=0;
    this.vis=true; this.eyeK=0;
  }
  build(){
    const A=this.A, U=this.U, g=this.g;
    const skin=new THREE.MeshStandardMaterial({ map:texSignoraSkin(512), color:0xc9ccc2, roughness:.55, metalness:0, envMapIntensity:.6 });
    const dress=swayMat(new THREE.MeshStandardMaterial({ map:texDress(512), roughness:.92, side:THREE.DoubleSide, envMapIntensity:.2 }), U, 1.0);
    const apronM=swayMat(new THREE.MeshStandardMaterial({ map:texApron(11,512), roughness:.85, side:THREE.DoubleSide, envMapIntensity:.25 }), U, 1.0);
    const hairM=new THREE.MeshStandardMaterial({ color:0x3b3a37, roughness:.45, side:THREE.DoubleSide, envMapIntensity:.6 });
    const dressS=new THREE.MeshStandardMaterial({ map:dress.map, roughness:.92, side:THREE.DoubleSide, envMapIntensity:.2 }); const apronS=new THREE.MeshStandardMaterial({ map:apronM.map, roughness:.85, side:THREE.DoubleSide });
    this.mats={ skin, dress, apronM };
    const M=(geo,mat,parent,x=0,y=0,z=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m; };
    const J=(parent,x,y,z)=>{ const o=new THREE.Object3D(); o.position.set(x,y,z); parent.add(o); return o; };
    // ossa
    const B=this.B={};
    B.root=J(g,0,0,0); B.hips=J(B.root,0,1.1,0); B.spine=J(B.hips,0,.22,0); B.chest=B.spine; B.neck=J(B.spine,0,.52,.0); B.head=J(B.neck,0,.36,.01);
    // gonna lunga (attaccata ai fianchi, orlo strappato)
    { const pts=[]; const N=18; for (let i=0;i<=N;i++){ const t=i/N, y=.06-t*1.1, r=.13+Math.pow(t,1.5)*.33+(t<.12?.03*Math.sin(t/.12*PI):0); pts.push(new THREE.Vector2(r,y)); }
      const geo=new THREE.LatheGeometry(pts,32); geo.scale(1,1,.85); const p=geo.attributes.position, rng=mulberry32(5);
      for (let i=0;i<p.count;i++){ const y=p.getY(i); if (y<-.85){ const a=Math.atan2(p.getZ(i),p.getX(i)); p.setY(i, y + (Math.sin(a*7)*.04+Math.sin(a*13)*.03+(rng()-.5)*.03)*((-.85-y)/.2)); } }
      geo.computeVertexNormals(); M(geo,dress,B.hips); }
    // grembiule (sulla gonna, segue i fianchi)
    { const geo=new THREE.PlaneGeometry(.42,.9,8,14); const p=geo.attributes.position; for (let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i); const t=clamp((.45-y)/.9,0,1); p.setZ(i, .14+Math.pow(t,1.5)*.24 - x*x*1.6*(1-t*.5)); }
      geo.translate(0,-.42,0); geo.computeVertexNormals(); M(geo,apronM,B.hips); }
    // corpetto: vita strettissima, costole, petto piatto
    { const pts=[[.115,-.3],[.12,-.2],[.105,-.08],[.12,.05],[.135,.18],[.145,.3],[.15,.4],[.13,.48],[.07,.53],[.035,.55]].map(([r,y])=>new THREE.Vector2(r,y)); const geo=new THREE.LatheGeometry(pts,24); geo.scale(1.35,1,.75);
      const p=geo.attributes.position; for (let i=0;i<p.count;i++){ const y=p.getY(i), z=p.getZ(i); if (z<0 && y>-.1 && y<.35) p.setZ(i, z*(1+.06*Math.sin(y*60))); } geo.computeVertexNormals(); M(geo,dressS,B.spine,0,0,0); }
    // pettorina del grembiule
    { const geo=new THREE.PlaneGeometry(.24,.36,4,6); const p=geo.attributes.position; for (let i=0;i<p.count;i++){ const x=p.getX(i); p.setZ(i,.118-x*x*1.8); } geo.computeVertexNormals(); M(geo,apronS,B.spine,0,.22,0); }
    // collo lunghissimo, tendini tesi, pomo
    { M(new THREE.CylinderGeometry(.034,.05,.4,12),skin,B.neck,0,.16,0); for (const s2 of [-1,1]) M(new THREE.CylinderGeometry(.008,.011,.38,5).rotateX(-.28).rotateZ(s2*.14),skin,B.neck,s2*.022,.15,.03); M(new THREE.SphereGeometry(.014,6,5),skin,B.neck,0,.1,.04); }
    // testa
    { const hg=A.head ? headGeoSignora(A.head) : new THREE.SphereGeometry(4,16,12);
      const hm=new THREE.MeshStandardMaterial({ map:A.headCol||null, normalMap:A.headNrm||null, vertexColors:true, color:0xa9b6ab, roughness:.55, metalness:0, envMapIntensity:.6 });
      hm.onBeforeCompile=(sh)=>{ sh.uniforms.uJaw=U.uJaw; sh.vertexShader='uniform float uJaw;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         float jw = smoothstep(.15,-.55,position.y) * (1.0-smoothstep(-1.5,-2.6,position.y)) * smoothstep(-.5,1.2,position.z);
         transformed.y -= uJaw*2.2*jw; transformed.z += uJaw*.4*jw; transformed.x *= 1.0 + uJaw*.12*jw;`); };
      const head=new THREE.Mesh(hg,hm); head.scale.set(.029,.038,.03); head.position.set(0,.03,.0); head.castShadow=true; B.head.add(head); this.headMesh=head;
      // calotta di capelli unti che copre il retro
      const capG=new THREE.SphereGeometry(.1,18,14); { const p=capG.attributes.position; for (let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i); const n=1+Math.sin(x*80)*Math.sin(y*70)*.04; p.setXYZ(i,x*n*1.02,y*n*1.18,z*n); } capG.computeVertexNormals(); }
      M(capG,hairM,B.head,0,.12,-.045);
      M(new THREE.IcosahedronGeometry(.055,1).scale(1.1,.8,1),hairM,B.head,0,.24,-.08);
      // bocca: cavità e denti
      const mouth=new THREE.Group(); mouth.position.set(0,.03,.058); B.head.add(mouth); this.mouth=mouth;
      this.cav=M(new THREE.SphereGeometry(.03,10,8).scale(1,1.5,.8), new THREE.MeshBasicMaterial({ color:0x060101 }), mouth,0,-.02,-.03);
      const tm=new THREE.MeshStandardMaterial({ color:0xcfc2a0, roughness:.4 });
      this.teethLo=new THREE.Group(); mouth.add(this.teethLo);
      for (let i=0;i<11;i++){ const a=(i/10-.5)*2.3; M(new THREE.ConeGeometry(.0035,.016,4),tm,mouth,Math.sin(a)*.027,.004,Math.cos(a)*.016-.008).rotation.x=PI; M(new THREE.ConeGeometry(.0035,.018,4),tm,this.teethLo,Math.sin(a)*.025,-.004,Math.cos(a)*.014-.008); }
      // riflessi negli occhi
      this.eyeMat=new THREE.MeshBasicMaterial({ color:new THREE.Color(0,0,0) });
      for (const s2 of [-1,1]) M(new THREE.SphereGeometry(.0055,8,6),this.eyeMat,B.head,s2*.021,.1,.05);
      // ciocche lunghe, sottili, unte (alcune davanti alla faccia)
      const rng=mulberry32(77);
      for (let k=0;k<120;k++){ const front=k<14, a=front?(rng()-.5)*1.2:(rng()-.5)*PI*1.7+PI, len=front?.3+rng()*.25:.35+rng()*.5, w=.0035+rng()*.006;
        const geo=new THREE.PlaneGeometry(w,len,1,8); geo.translate(0,-len/2,0); const p=geo.attributes.position;
        for (let i=0;i<p.count;i++){ const y=p.getY(i); p.setZ(i,Math.sin(y*9+k)*.012+(front?.012:-y*y*.08)); p.setX(i,p.getX(i)+Math.sin(y*6+k*1.7)*.01); } geo.computeVertexNormals();
        const st=M(geo,hairM,B.head,Math.sin(a)*.09,.2-rng()*.04,Math.cos(a)*.08-.04); st.rotation.y=a; st.rotation.x=front?.05:-.12-rng()*.15; st.rotation.z=(rng()-.5)*.15; }
    }
    // braccia lunghissime: maniche, avambracci scheletrici, guanti gialli
    this.arms=[];
    for (const s of [-1,1]){
      const sh=J(B.spine,s*.19,.46,0), up=J(sh,0,0,0), el=J(up,0,-.6,0), wr=J(el,0,-.6,0);
      M(new THREE.SphereGeometry(.06,10,8).scale(1,.8,1),dressS,sh);                                // spalla a sbuffo
      M(new THREE.CylinderGeometry(.042,.03,.6,10).translate(0,-.3,0),dressS,up);
      M(new THREE.SphereGeometry(.03,8,6).scale(1,1.2,1),skin,el);
      M(new THREE.CylinderGeometry(.022,.018,.6,8).translate(0,-.3,0),skin,el);
      for (let k=0;k<2;k++) M(new THREE.CylinderGeometry(.005,.005,.48,4).translate(0,-.3,0),skin,el,(k-.5)*.02,0,.01);
      M(new THREE.CylinderGeometry(.03,.026,.22,10).translate(0,-.5,0),this.A.gloveM,el);
      const hand=makeHand(A[s<0?'handL':'handR'],s<0?'l':'r',this.A.gloveM,1.5);
      if (hand){ const hold=new THREE.Object3D(); hold.scale.setScalar(1.35); wr.add(hold); hold.add(hand.root);
        placeHand(hand,new THREE.Vector3(0,0,0),new THREE.Vector3(0,-1,0),new THREE.Vector3(0,0,-s)); }
      this.arms.push({ s, sh, up, el, wr, hand });
    }
    // piedi grigi che spuntano dall'orlo
    this.feet=[]; for (const s of [-1,1]){ const f=J(B.root,s*.09,0,0); M(new THREE.SphereGeometry(.05,8,6).scale(.7,.35,2),skin,f,0,.025,.05); for (let t=0;t<4;t++) M(new THREE.CapsuleGeometry(.009,.04,2,4).rotateX(PI/2),skin,f,(t-1.5)*.017,.012,.15); this.feet.push(f); }
    g.traverse(o=>{ if (o.isMesh){ o.castShadow=true; o.receiveShadow=false; } });
  }
  setVisible(v){ this.g.visible=v; for (const a of this.arms) if (a.hand) a.hand.root.visible=v; this.vis=v; }
  // ---------------- ANIMAZIONE ----------------
  // mode: walk|run|idle|search|sniff|eat|reach|grab|crouchDoor
  animate(dt, o){
    const B=this.B; this.U.uT.value+=dt;
    const sp=this.speed, run=o.run?1:0; this.ph+=dt*(sp*2.1+(run?1.2:0));
    const step=Math.sin(this.ph*PI), bob=Math.abs(Math.cos(this.ph*PI));
    // twitch improvvisi della testa
    this.twT-=dt; if (this.twT<0){ this.twT=o.calm?2+Math.random()*4:.4+Math.random()*1.4; this.twitch=(Math.random()-.5)*(o.calm?.6:1.4); }
    this.twitch=damp(this.twitch,0,3,dt);
    const crouch=this.crouch=damp(this.crouch,o.crouch||0,6,dt), lean=this.lean=damp(this.lean,(o.lean??.18)+run*.35+crouch*.5,4,dt);
    const reach=this.reach=damp(this.reach,o.reach||0,5,dt), eat=this.eat=damp(this.eat,o.eat||0,3,dt), sniff=o.sniff||0;
    B.root.position.set(this.x,this.y,this.z); B.root.rotation.y=this.yaw;
    B.hips.position.y=1.1-crouch*.35-eat*.35-sniff*.3+bob*.035*sp;
    B.hips.rotation.z=step*.05*sp; B.hips.rotation.y=step*.08*sp;
    B.spine.rotation.x=lean*.55+eat*.7+sniff*.5; B.chest.rotation.x=lean*.45+eat*.4+sniff*.3; B.spine.rotation.z=-step*.04*sp+Math.sin(this.U.uT.value*.7)*.03;
    B.neck.rotation.x=-lean*.6-eat*.3-sniff*.2+.1; B.neck.rotation.z=this.twitch*.25;
    this.headYaw=damp(this.headYaw,(o.headYaw||0)+this.twitch*.6,o.calm?3:9,dt); this.headPitch=damp(this.headPitch,o.headPitch||0,6,dt);
    B.head.rotation.set(-lean*.3+this.headPitch+eat*Math.sin(this.U.uT.value*14)*.15, this.headYaw, this.twitch*.5+Math.sin(this.U.uT.value*.9)*.12);
    const jaw = o.jaw!==undefined ? o.jaw : eat*(.35+.35*Math.max(0,Math.sin(this.U.uT.value*9))) + reach*.25;
    this.U.uJaw.value=damp(this.U.uJaw.value,jaw,10,dt); this.teethLo.position.y=-this.U.uJaw.value*.06; this.cav.scale.y=.4+this.U.uJaw.value*1.6; this.cav.position.z=-.03+this.U.uJaw.value*.02; this.teethLo.position.z=this.U.uJaw.value*.012;
    this.U.uSw.value.set(-Math.sin(this.yaw)*sp*.05, -Math.cos(this.yaw)*sp*.05);
    // braccia: penzolano e oscillano; in caccia si allungano in avanti con le dita aperte
    for (const a of this.arms){ const s=a.s, sw=step*s*.35*sp*(1-reach);
      const hang=.08+run*.2;
      a.up.rotation.set(-sw-hang-reach*(1.15+s*.12)-eat*1.1, 0, s*(.12+reach*.05)+Math.sin(this.U.uT.value*1.3+s)*.04);
      a.el.rotation.set(-.15-run*.5-reach*.15-eat*(.9+Math.sin(this.U.uT.value*8+s)*.4), 0, 0);
      if (a.hand){ const P = o.grab ? POSE.CLAW : reach>.5 ? POSE.OPEN : eat>.5 ? POSE.GRIP : POSE.RELAX; poseHand(a.hand,P,.4,reach*.25+(o.twFing||0)*Math.sin(this.U.uT.value*11+s)*.1); }
    }
    for (let k=0;k<2;k++){ const f=this.feet[k], st=Math.sin(this.ph*PI+k*PI); f.position.z=st*.12*Math.min(1,sp); f.position.y=Math.max(0,Math.cos(this.ph*PI+k*PI))*.04*Math.min(1,sp); }
    // riflesso degli occhi
    this.eyeMat.color.setRGB(this.eyeK*2.6,this.eyeK*2.4,this.eyeK*1.6);
  }
  headPos(out){ return this.B.head.getWorldPosition(out); }
}
