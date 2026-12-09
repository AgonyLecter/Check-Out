// CHECK-OUT — resti umani procedurali (tessuti, budella, ossa, stoffa, scarpe) e corpi degli ospiti. Base condivisa con RESIDUI.
// Creato da AgonyApp.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI, clamp=(v,a,b)=>v<a?a:v>b?b:v;
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function nz3(x,y,z,ph){ return Math.sin(x*7.1+ph)*Math.sin(y*6.3+ph*1.7)*Math.sin(z*7.9+ph*.6)+.5*Math.sin(x*15.3+ph*2.1)*Math.sin(z*13.7+ph)+.25*Math.sin(y*29+x*23+ph*3); }
function vcol(g, fn){ const p=g.attributes.position, a=new Float32Array(p.count*3), c=new THREE.Color(); for (let i=0;i<p.count;i++){ fn(c,p.getX(i),p.getY(i),p.getZ(i),i); a[i*3]=c.r; a[i*3+1]=c.g; a[i*3+2]=c.b; } g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g; }
function finish(g){ if (!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); const n=g.index?g.toNonIndexed():g; return n; }
const C_MUS=[new THREE.Color('#3a0505'),new THREE.Color('#6e1410'),new THREE.Color('#8c2a20')], C_FAT=new THREE.Color('#c9a073'), C_SKIN=new THREE.Color('#b98d76'), C_ORG=[new THREE.Color('#7a2b2e'),new THREE.Color('#a8505a')], C_BONE=[new THREE.Color('#e6dcc4'),new THREE.Color('#a8987a')];
function tissue(r, rng, skin){
  let g=new THREE.IcosahedronGeometry(r,3); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g=mergeVertices(g);
  const ph=rng()*20, p=g.attributes.position, sq=.45+rng()*.25, tear=rng()*6.28;
  for (let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), l=Math.hypot(x,y,z)||1;
    let f=1+.32*nz3(x/r,y/r,z/r,ph)/1.75; const ang=Math.atan2(z,x); if (Math.cos(ang-tear)>.75 && y>0) f*=.75+.1*Math.sin(ang*25);
    p.setXYZ(i,x/l*r*f*1.15, y/l*r*f*sq, z/l*r*f*.95); }
  g.computeVertexNormals(); g.translate(0,r*sq*.55,0);
  const ph2=rng()*9;
  vcol(g,(c,x,y,z)=>{ const n=nz3(x/r*1.3,y/r*1.3,z/r*1.3,ph2)/1.75; const top=y>r*sq*.75;
    if (skin && top && n>.05) c.copy(C_SKIN).lerp(C_FAT,.3+n*.3); else if (n>.42) c.copy(C_FAT).multiplyScalar(.75+n*.2); else c.copy(C_MUS[0]).lerp(C_MUS[1],clamp(n+.5,0,1)).lerp(C_MUS[2],clamp(n-.1,0,1)*.6); });
  return finish(g);
}
function gut(rng){
  const pts=[], n=6+Math.floor(rng()*4); let x=(rng()-.5)*.3, z=(rng()-.5)*.3, a=rng()*6.28;
  for (let i=0;i<n;i++){ a+=(rng()-.5)*2.2; x+=Math.cos(a)*.11; z+=Math.sin(a)*.11; pts.push(new THREE.Vector3(x,.03+rng()*.04,z)); }
  const curve=new THREE.CatmullRomCurve3(pts); let g=new THREE.TubeGeometry(curve,n*10,.032,8,false); g.deleteAttribute('uv');
  const p=g.attributes.position, nr=g.attributes.normal;
  for (let i=0;i<p.count;i++){ const t=Math.floor(i/9)/(n*10); const bump=1+.25*Math.sin(t*n*10*1.9); p.setXYZ(i,p.getX(i)+nr.getX(i)*.01*(bump-1)*3,p.getY(i)+nr.getY(i)*.01*(bump-1)*3,p.getZ(i)+nr.getZ(i)*.01*(bump-1)*3); }
  g.computeVertexNormals();
  vcol(g,(c,x,y,z,i)=>{ const t=Math.floor(i/9)/(n*10); c.copy(C_ORG[0]).lerp(C_ORG[1],.5+.5*Math.sin(t*40)); });
  return finish(g);
}
function bone(rng, len){
  const parts=[]; const shaft=new THREE.CylinderGeometry(.018,.022,len,8,4); const k1=new THREE.SphereGeometry(.034,10,8); k1.scale(1.2,1,1); k1.translate(0,len/2,0);
  const brk=new THREE.ConeGeometry(.024,.05,7); brk.rotateX(PI); brk.translate(0,-len/2-.02,0);
  [shaft,k1,brk].forEach(gg=>{ gg.deleteAttribute('uv'); parts.push(gg.index?gg.toNonIndexed():gg); });
  let g=mergeGeometries(parts); g.rotateZ(PI/2); g.rotateY(rng()*6.28); g.translate((rng()-.5)*.5,.025,(rng()-.5)*.5);
  vcol(g,(c,x,y,z)=>{ c.copy(C_BONE[0]).lerp(C_BONE[1],clamp(.5+Math.sin(x*40+z*30)*.5,0,1)*.6); if (Math.random()<.18) c.lerp(C_MUS[1],.7); });
  return finish(g);
}
function cloth(rng){
  const sh=new THREE.Shape(), n=11, R=.16+rng()*.1; for (let i=0;i<n;i++){ const a=i/n*6.28, rr=R*(.55+rng()*.6); i?sh.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):sh.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); }
  let g=new THREE.ShapeGeometry(sh,4); g.rotateX(-PI/2); g.deleteAttribute('uv'); const p=g.attributes.position, ph=rng()*9;
  for (let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i); p.setY(i,.008+Math.max(0,Math.sin(x*25+ph)*Math.cos(z*21+ph))*.022); }
  g.computeVertexNormals(); g.rotateY(rng()*6.28); g.translate((rng()-.5)*.5,0,(rng()-.5)*.5);
  const base=new THREE.Color(pick(['#2b3a55','#4a4a4e','#d8d2c4','#3d2b20','#5b1d1d','#1f3b2c'],rng));
  vcol(g,(c,x,y,z)=>{ c.copy(base).multiplyScalar(.7+y*12); if (Math.sin(x*30)*Math.cos(z*27)>.55) c.lerp(C_MUS[0],.8); });
  return finish(g);
}
function shoe(rng){
  const parts=[]; const sole=new THREE.BoxGeometry(.27,.025,.1,4,1,2); sole.translate(0,.0125,0);
  const up=new THREE.SphereGeometry(.07,12,8,0,PI*2,0,PI/2); up.scale(1.7,.95,.75); up.translate(-.02,.022,0);
  [sole,up].forEach(gg=>{ gg.deleteAttribute('uv'); parts.push(gg.index?gg.toNonIndexed():gg); });
  let g=mergeGeometries(parts); g.rotateZ((rng()-.5)*.4+(rng()<.4?PI/2:0)); g.rotateY(rng()*6.28); g.translate((rng()-.5)*.6,.02,(rng()-.5)*.6);
  const col=new THREE.Color(pick(['#151210','#3a2416','#d8d4cc'],rng));
  vcol(g,(c,x,y,z)=>{ c.copy(y<.03?new THREE.Color('#0d0b0a'):col); if (Math.sin(x*44)>.7) c.lerp(C_MUS[0],.6); });
  return finish(g);
}
export function remainsGeo(rng, exp){
  const parts=[], n=4+Math.floor(rng()*3)+Math.min(exp,3);
  for (let i=0;i<n;i++){ const r=.07+rng()*.12, g=tissue(r,rng,rng()<.45), a=rng()*6.28, d=Math.sqrt(rng())*.42; g.rotateY(rng()*6.28); g.translate(Math.cos(a)*d,0,Math.sin(a)*d); parts.push(g); }
  for (let i=0;i<1+(exp>=1?1:0)+(rng()<.5?1:0);i++) parts.push(gut(rng));
  if (exp>=1) for (let i=0;i<1+Math.floor(rng()*2);i++) parts.push(bone(rng,.22+rng()*.22));
  if (exp>=2 || rng()<.4) parts.push(cloth(rng));
  if (exp>=2 && rng()<.6) parts.push(shoe(rng));
  return mergeGeometries(parts,false);
}
export const fleshMat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.32, metalness:0, envMapIntensity:1.1 });
export { tissue, gut, bone, cloth };
// corpo di un ospite (vestiti, arti, testa dalla scansione) — posa a terra o sul letto
export function corpse(rng, headGeo, headMat, clothes){
  const g=new THREE.Group(), cm=new THREE.MeshStandardMaterial({ color:clothes, roughness:.9 }), sk=new THREE.MeshStandardMaterial({ color:0xb08a78, roughness:.6 });
  const M=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; m.receiveShadow=true; g.add(m); return m; };
  M(new THREE.CapsuleGeometry(.17,.42,4,10).scale(1,1,.6),cm,0,.12,0,PI/2,0,0);                 // busto
  M(new THREE.CapsuleGeometry(.06,.5,3,8),cm,.25,.07,-.05,PI/2,0,1.1); M(new THREE.CapsuleGeometry(.06,.5,3,8),cm,-.24,.07,.1,PI/2,0,-.5);   // braccia
  M(new THREE.CapsuleGeometry(.08,.7,3,8),cm,.11,.08,.62,PI/2,.1,0); M(new THREE.CapsuleGeometry(.08,.7,3,8),cm,-.12,.08,.6,PI/2,-.2,0);  // gambe
  if (headGeo){ const h=new THREE.Mesh(headGeo,headMat); h.scale.setScalar(.026); h.position.set(0,.1,-.48); h.rotation.set(-PI/2+.3,0,(rng()-.5)*1.2); h.castShadow=true; g.add(h); }
  // squarcio aperto sul busto
  const r=new THREE.Mesh(remainsGeo(rng,2),fleshMat); r.scale.setScalar(.7); r.position.set(0,.18,.05); g.add(r);
  return g;
}
