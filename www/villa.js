// CHECK-OUT — Villa Serena: pianta, muri, porte, scale, arredi, nascondigli, grafo di navigazione. Creato da AgonyApp.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, texDamask, texRain, texSheets } from './tex.js';

export const LV_Y = [-3.2, 0, 3.2];   // cantina, piano terra, primo piano
export const WH = 3.0, WT = 0.14, DOOR_H = 2.2;
const PI = Math.PI;

// ---------------- PIANTA ----------------
// stile: f = pavimento, w = parete (paper:[base,motivo] | tex), wains = boiserie, c = soffitto
const PAPER = {
  verde:['#3a4a38','#4f6449'], bordeaux:['#4d1e24','#66303a'], ocra:['#6d5a39','#85704a'], rosa:['#6b4746','#87605d'],
  azzurro:['#3a4652','#4d5d6c'], ruggine:['#40241f','#56332c'], oliva:['#484a2f','#5d603d'], grigio:['#45493f','#5a5f53'] };
export const ROOMS = [
  // piano terra
  { id:'hall',     lv:1, x0:9,    z0:0, x1:12,   z1:16, f:'marble_01',  paper:'verde',   wains:1, c:'ceiling_interior' },
  { id:'salotto',  lv:1, x0:0,    z0:8, x1:9,    z1:16, f:'herringbone_parquet', paper:'bordeaux', wains:1, c:'ceiling_interior' },
  { id:'pranzo',   lv:1, x0:0,    z0:0, x1:9,    z1:8,  f:'herringbone_parquet', paper:'ocra', wains:1, c:'ceiling_interior' },
  { id:'scaleT',   lv:1, x0:12,   z0:6, x1:15.5, z1:16, f:'old_wooden_floor_02', paper:'grigio', wains:1, c:'ceiling_interior' },
  { id:'cucina',   lv:1, x0:15.5, z0:8, x1:21,   z1:16, f:'interior_tiles', tiles:1, c:'plastered_wall_04' },
  { id:'dispensa', lv:1, x0:15.5, z0:0, x1:21,   z1:8,  f:'old_planks_02', w:'worn_plaster_wall', c:'plastered_wall_04' },
  { id:'bagnoT',   lv:1, x0:12,   z0:0, x1:15.5, z1:6,  f:'dirty_tiles', tiles:1, c:'plastered_wall_04' },
  // primo piano
  { id:'corr1',    lv:2, x0:9,    z0:0, x1:12,   z1:16, f:'old_wooden_floor_02', paper:'ruggine', wains:1, c:'ceiling_interior' },
  { id:'camera1',  lv:2, x0:0,    z0:9, x1:9,    z1:16, f:'dirty_carpet', paper:'rosa', c:'ceiling_interior' },
  { id:'bagno1',   lv:2, x0:0,    z0:5, x1:9,    z1:9,  f:'dirty_tiles', tiles:1, c:'plastered_wall_04' },
  { id:'camera2',  lv:2, x0:0,    z0:0, x1:9,    z1:5,  f:'dirty_carpet', paper:'azzurro', c:'ceiling_interior' },
  { id:'scale1',   lv:2, x0:12,   z0:6, x1:15.5, z1:16, f:'old_wooden_floor_02', paper:'grigio', wains:1, c:'ceiling_interior' },
  { id:'signora',  lv:2, x0:15.5, z0:6, x1:21,   z1:16, f:'old_wooden_floor_02', w:'peeling_painted_wall', c:'plastered_wall_04', locked:1 },
  { id:'studio',   lv:2, x0:12,   z0:0, x1:21,   z1:6,  f:'herringbone_parquet', paper:'oliva', wains:1, c:'ceiling_interior' },
  // cantina
  { id:'corrC',    lv:0, x0:12,   z0:0, x1:16,   z1:16, f:'concrete_floor_worn_001', w:'concrete_wall_006', c:'concrete_wall_006' },
  { id:'servizio', lv:0, x0:16,   z0:0, x1:21,   z1:6,  f:'concrete_floor_worn_001', w:'peeling_painted_wall', c:'concrete_wall_006' },
  { id:'lavanderia',lv:0,x0:16,   z0:6, x1:21,   z1:16, f:'concrete_floor_worn_001', w:'concrete_wall_006', c:'concrete_wall_006' },
  { id:'caldaia',  lv:0, x0:9,    z0:6, x1:12,   z1:16, f:'concrete_floor_worn_001', w:'concrete_wall_006', c:'concrete_wall_006' },
  { id:'ripostiglio',lv:0,x0:9,   z0:0, x1:12,   z1:6,  f:'concrete_floor_worn_001', w:'peeling_painted_wall', c:'concrete_wall_006' },
];
// porte: ax='x' → muro a x=c (porta che si attraversa lungo x); ax='z' → muro a z=c. s = centro lungo il muro
export const DOORS = [
  { id:'front',  lv:1, ax:'z', c:16, s:10.5, w:1.5, locked:1, front:1 },
  { id:'d_sal',  lv:1, ax:'x', c:9,  s:12.5, w:1.2 },
  { id:'d_pra',  lv:1, ax:'x', c:9,  s:4,    w:1.2 },
  { id:'d_sp',   lv:1, ax:'z', c:8,  s:4.5,  w:1.2 },
  { id:'d_scT',  lv:1, ax:'x', c:12, s:15,   w:1.1 },
  { id:'d_bT',   lv:1, ax:'x', c:12, s:3,    w:.95 },
  { id:'d_cuc',  lv:1, ax:'x', c:15.5, s:15, w:1.0 },
  { id:'d_dis',  lv:1, ax:'z', c:8,  s:18.5, w:1.0 },
  { id:'d_db',   lv:1, ax:'x', c:15.5, s:3,  w:.9 },
  { id:'d_c1',   lv:2, ax:'x', c:9,  s:13,   w:1.0 },
  { id:'d_b1',   lv:2, ax:'x', c:9,  s:7,    w:.95 },
  { id:'d_c2',   lv:2, ax:'x', c:9,  s:2.5,  w:1.0 },
  { id:'d_c1b',  lv:2, ax:'z', c:9,  s:2,    w:.9 },
  { id:'d_sc1',  lv:2, ax:'x', c:12, s:6.8,  w:1.0, noLeaf:1 },
  { id:'d_stu',  lv:2, ax:'x', c:12, s:3,    w:1.0 },
  { id:'d_sig',  lv:2, ax:'x', c:15.5, s:11, w:1.1, locked:1, forbidden:1 },
  { id:'d_serv', lv:0, ax:'x', c:16, s:3,    w:1.0, metal:1 },
  { id:'d_lav',  lv:0, ax:'x', c:16, s:6.9,  w:1.0 },
  { id:'d_cal',  lv:0, ax:'x', c:12, s:6.9,  w:1.0, metal:1 },
  { id:'d_rip',  lv:0, ax:'x', c:12, s:3,    w:.9 },
];
// scale lungo z: x0..x1, estremo basso (zLo, lvLo) → estremo alto (zHi, lvHi)
export const STAIRS = [
  { id:'su',  x0:12.25, x1:13.65, zLo:14, zHi:7.5, lvLo:1, lvHi:2 },
  { id:'giu', x0:14.05, x1:15.4,  zLo:7.5, zHi:14, lvLo:0, lvHi:1 },
];
// finestre (muri esterni): lv, ax, c, s, w, h, y (davanzale)
const WINDOWS = [
  [1,'x',0,10.5],[1,'x',0,13.5],[1,'z',16,3],[1,'z',16,6.2],[1,'x',0,4],[1,'z',0,3],[1,'z',0,6],[1,'z',16,18.2],[1,'x',21,12],[1,'x',21,4],[1,'z',0,13.8],
  [2,'x',0,12.5],[2,'z',16,4.5],[2,'x',0,2.5],[2,'z',0,4.5],[2,'x',0,7],[2,'z',0,10.5],[2,'z',16,10.5],[2,'z',0,15.5],[2,'z',0,19],[2,'x',21,3],[2,'z',16,13.8],
].map(([lv,ax,c,s])=>({ lv,ax,c,s,w:1.1,h:1.7,y:.85 })).concat([
  { lv:0, ax:'x', c:9, s:11, w:.9, h:.45, y:2.3 }, { lv:0, ax:'x', c:21, s:11, w:.9, h:.45, y:2.3 }, { lv:0, ax:'x', c:21, s:3, w:.9, h:.45, y:2.3 },
]);

// ---------------- UTIL ----------------
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function quad(ax,ay,az, bx,by,bz, cx,cy,cz, dx,dy,dz, uv){ // a-b-c-d in senso antiorario visto dal davanti
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([ax,ay,az,bx,by,bz,cx,cy,cz, ax,ay,az,cx,cy,cz,dx,dy,dz],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([uv[0],uv[1],uv[2],uv[3],uv[4],uv[5], uv[0],uv[1],uv[4],uv[5],uv[6],uv[7]],2));
  g.computeVertexNormals(); return g;
}
// parete verticale lungo l'asse: ax='x' → piano a x=c che va da s0 a s1 in z; nrm = +1/-1 verso dove guarda
function wallQuad(ax,c,s0,s1,y0,y1,nrm,tile=1.6,base=0){
  const u0=s0/tile, u1=s1/tile, v0=(y0-base)/tile, v1=(y1-base)/tile;
  if (ax==='x'){ if (nrm>0) return quad(c,y0,s1, c,y0,s0, c,y1,s0, c,y1,s1, [u1,v0,u0,v0,u0,v1,u1,v1]); return quad(c,y0,s0, c,y0,s1, c,y1,s1, c,y1,s0, [u0,v0,u1,v0,u1,v1,u0,v1]); }
  if (nrm>0) return quad(s0,y0,c, s1,y0,c, s1,y1,c, s0,y1,c, [u0,v0,u1,v0,u1,v1,u0,v1]); return quad(s1,y0,c, s0,y0,c, s0,y1,c, s1,y1,c, [u1,v0,u0,v0,u0,v1,u1,v1]);
}
function floorQuad(x0,z0,x1,z1,y,up,tile){
  if (up) return quad(x0,y,z1, x1,y,z1, x1,y,z0, x0,y,z0, [x0/tile,-z1/tile,x1/tile,-z1/tile,x1/tile,-z0/tile,x0/tile,-z0/tile]);
  return quad(x0,y,z0, x1,y,z0, x1,y,z1, x0,y,z1, [x0/tile,z0/tile,x1/tile,z0/tile,x1/tile,z1/tile,x0/tile,z1/tile]);
}
function boxGeo(w,h,d,x,y,z,ry=0){ const g=new THREE.BoxGeometry(w,h,d); if (ry) g.rotateY(ry); g.translate(x,y,z); return g; }
function subtractRects(r, holes){ // r e holes = [x0,z0,x1,z1]
  let out=[r];
  for (const h of holes){ const nx=[]; for (const a of out){
      if (h[2]<=a[0]||h[0]>=a[2]||h[3]<=a[1]||h[1]>=a[3]){ nx.push(a); continue; }
      if (h[0]>a[0]) nx.push([a[0],a[1],h[0],a[3]]);
      if (h[2]<a[2]) nx.push([h[2],a[1],a[2],a[3]]);
      const xa=Math.max(a[0],h[0]), xb=Math.min(a[2],h[2]);
      if (h[1]>a[1]) nx.push([xa,a[1],xb,h[1]]);
      if (h[3]<a[3]) nx.push([xa,h[3],xb,a[3]]);
    } out=nx; }
  return out;
}

// ---------------- CARICAMENTO ----------------
const TEXC = {};
function loadTex(loader, name, kind){
  const k=name+'_'+kind; if (TEXC[k]!==undefined) return TEXC[k];
  const t=loader.load(`tex/${name}_${kind}.jpg`, undefined, undefined, ()=>{}); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4;
  if (kind==='col') t.colorSpace=THREE.SRGBColorSpace; return (TEXC[k]=t);
}
export function loadModels(ids, onProg){
  const ld=new GLTFLoader(), out={}; let done=0;
  return Promise.all(ids.map(id=>new Promise(res=>{ ld.load(`models/ph/${id}/model.json`, g=>{ out[id]=g.scene; g.scene.traverse(o=>{ if (o.isMesh){ o.castShadow=true; o.receiveShadow=true; const m=o.material; if (m){ m.envMapIntensity=.35; if (m.map) m.map.anisotropy=4; } } }); done++; onProg&&onProg(done/ids.length); res(); }, undefined, ()=>{ done++; onProg&&onProg(done/ids.length); res(); }); }))).then(()=>out);
}

// ---------------- COSTRUZIONE ----------------
export function buildVilla(scene, MODELS, quality=1){
  const tl=new THREE.TextureLoader();
  const V = { rooms:{}, doors:[], stairs:STAIRS, col:[[],[],[]], hides:[], fixtures:[], windows:[], props:[], spots:{}, glass:[], group:new THREE.Group(), lv:[new THREE.Group(),new THREE.Group(),new THREE.Group()], clocks:[], cams:[] };
  scene.add(V.group); V.lv.forEach(g=>V.group.add(g));
  for (const r of ROOMS) V.rooms[r.id]=Object.assign({ cx:(r.x0+r.x1)/2, cz:(r.z0+r.z1)/2, furn:[] }, r);

  // ---- materiali ----
  const MAT = {};
  const pbr=(name,o={})=>{ const k=name+JSON.stringify(o); if (MAT[k]) return MAT[k];
    const m=new THREE.MeshStandardMaterial({ map:loadTex(tl,name,'col'), normalMap:loadTex(tl,name,'nrm'), roughnessMap:loadTex(tl,name,'rgh'), roughness:o.r??1, metalness:0, color:new THREE.Color(o.tint??0xffffff), envMapIntensity:o.env??.25 });
    if (o.ns) m.normalScale.set(o.ns,o.ns); return (MAT[k]=m); };
  const paperMat=(key,seed)=>{ const k='paper_'+key; if (MAT[k]) return MAT[k]; const [b,p]=PAPER[key];
    const m=new THREE.MeshStandardMaterial({ map:texDamask(b,p,seed,quality>0?512:256), normalMap:loadTex(tl,'decrepit_wallpaper','nrm'), roughnessMap:loadTex(tl,'decrepit_wallpaper','rgh'), roughness:1, envMapIntensity:.2 });
    m.normalScale.set(.8,.8); return (MAT[k]=m); };
  const wood = pbr('dark_paneled_wood',{ tint:0xb09080 }), trim = new THREE.MeshStandardMaterial({ color:0x2a1810, roughness:.55, envMapIntensity:.4 });
  const doorMat = pbr('wooden_panels',{ tint:0x9a7a68, r:.9 }), metalDoor = new THREE.MeshStandardMaterial({ color:0x50575b, roughness:.6, metalness:.6 });
  V.mats = { wood, trim, doorMat, pbr };

  // ---- griglia stanze (0.5 m) per ricavare i muri ----
  const CS=.5, NX=Math.round(21/CS), NZ=Math.round(16/CS);
  const grid=[0,1,2].map(()=>new Array(NX*NZ).fill(null));
  for (const r of ROOMS){ for (let i=Math.round(r.x0/CS);i<Math.round(r.x1/CS);i++) for (let j=Math.round(r.z0/CS);j<Math.round(r.z1/CS);j++) grid[r.lv][i*NZ+j]=r.id; }
  V.roomAt=(x,z,lv)=>{ const i=Math.floor(x/CS), j=Math.floor(z/CS); if (i<0||j<0||i>=NX||j>=NZ) return null; return grid[lv][i*NZ+j]; };
  const doorGap=(lv,ax,c,s)=>DOORS.find(d=>d.lv===lv&&d.ax===ax&&Math.abs(d.c-c)<.01&&s>d.s-d.w/2-1e-3&&s<d.s+d.w/2+1e-3);
  const winAt=(lv,ax,c,s)=>WINDOWS.find(w=>w.lv===lv&&w.ax===ax&&Math.abs(w.c-c)<.01&&s>w.s-w.w/2-1e-3&&s<w.s+w.w/2+1e-3);
  const BUCK={}; const push=(lv,mat,g)=>{ const k=lv+'|'+mat.uuid; (BUCK[k]||(BUCK[k]={ lv, mat, gs:[] })).gs.push(g); };

  // stile di una faccia di muro
  const faceStyle=(id)=>{ if (!id) return null; const r=V.rooms[id]; return r; };
  const addFace=(lv,ax,c,s0,s1,y0,y1,nrm,room,base)=>{
    if (!room) return; const off=c+nrm*WT/2;
    if (room.paper){ if (room.wains && y0<1.05){ push(lv,wood,wallQuad(ax,off,s0,s1,y0,Math.min(1.05,y1)+base*0,nrm,1.2,base)); }
      const ya=room.wains?Math.max(y0,1.05):y0; if (y1>ya) push(lv,paperMat(room.paper,room.id.length*17),wallQuad(ax,off,s0,s1,ya,y1,nrm,1.7,base)); }
    else if (room.tiles){ const tm=pbr('interior_tiles',{ r:.5, env:.6 }), pm=pbr('worn_plaster_wall',{ tint:0xcfc6b2 }); if (y0<1.5) push(lv,tm,wallQuad(ax,off,s0,s1,y0,Math.min(1.5,y1),nrm,1,base)); if (y1>1.5) push(lv,pm,wallQuad(ax,off,s0,s1,Math.max(1.5,y0),y1,nrm,2,base)); }
    else push(lv,pbr(room.w,{ tint:room.w==='peeling_painted_wall'?0xa8a294:0xb8b0a0 }),wallQuad(ax,off,s0,s1,y0,y1,nrm,2.2,base));
  };

  for (let lv=0;lv<3;lv++){
    const Y=LV_Y[lv], G=grid[lv];
    // segmenti: bordi tra celle con stanze diverse
    const segs=[]; // {ax,c,s0,s1,a,b}  a = stanza lato -, b = stanza lato +
    for (let i=0;i<=NX;i++){ let cur=null; for (let j=0;j<NZ;j++){ const a=i>0?G[(i-1)*NZ+j]:null, b=i<NX?G[i*NZ+j]:null; const s=j*CS+CS/2;
        const wall=a!==b && (a||b);
        if (wall && cur && cur.a===a && cur.b===b){ cur.s1=(j+1)*CS; } else { if (cur) segs.push(cur); cur = wall ? { ax:'x', c:i*CS, s0:j*CS, s1:(j+1)*CS, a, b } : null; } } if (cur) segs.push(cur); }
    for (let j=0;j<=NZ;j++){ let cur=null; for (let i=0;i<NX;i++){ const a=j>0?G[i*NZ+j-1]:null, b=j<NZ?G[i*NZ+j]:null; const s=i*CS+CS/2;
        const wall=a!==b && (a||b);
        if (wall && cur && cur.a===a && cur.b===b){ cur.s1=(i+1)*CS; } else { if (cur) segs.push(cur); cur = wall ? { ax:'z', c:j*CS, s0:i*CS, s1:(i+1)*CS, a, b } : null; } } if (cur) segs.push(cur); }
    // togli i vani porta (intervalli esatti) dai segmenti
    const segs2=[]; for (const sg of segs){ let parts=[[sg.s0,sg.s1]];
      for (const d of DOORS){ if (d.lv!==lv||d.ax!==sg.ax||Math.abs(d.c-sg.c)>.01) continue; const a=d.s-d.w/2, b=d.s+d.w/2; const np=[]; for (const [p0,p1] of parts){ if (b<=p0||a>=p1){ np.push([p0,p1]); continue; } if (a>p0) np.push([p0,a]); if (b<p1) np.push([b,p1]); } parts=np; }
      for (const [p0,p1] of parts) if (p1-p0>.02) segs2.push(Object.assign({},sg,{ s0:p0, s1:p1 })); }
    segs.length=0; segs.push(...segs2);
    for (const sg of segs){
      // finestre: spezza il segmento attorno alle finestre esterne
      const pieces=[[sg.s0,sg.s1]];
      const wins=WINDOWS.filter(w=>w.lv===lv&&w.ax===sg.ax&&Math.abs(w.c-sg.c)<.01&&w.s>sg.s0&&w.s<sg.s1);
      for (const side of [-1,1]){ const room=faceStyle(side<0?sg.a:sg.b); if (!room) continue;
        let prev=sg.s0; const ws=wins.slice().sort((p,q)=>p.s-q.s);
        for (const w of ws){ const a=w.s-w.w/2, b=w.s+w.w/2; addFace(lv,sg.ax,sg.c,prev,a,Y,Y+WH,side,room,Y); addFace(lv,sg.ax,sg.c,a,b,Y,Y+w.y,side,room,Y); addFace(lv,sg.ax,sg.c,a,b,Y+w.y+w.h,Y+WH,side,room,Y); prev=b; }
        addFace(lv,sg.ax,sg.c,prev,sg.s1,Y,Y+WH,side,room,Y);
        if (room.wains){ const off=sg.c+side*(WT/2+.012); const g= sg.ax==='x' ? boxGeo(.03,.05,sg.s1-sg.s0,off,Y+1.06,(sg.s0+sg.s1)/2) : boxGeo(sg.s1-sg.s0,.05,.03,(sg.s0+sg.s1)/2,Y+1.06,off); push(lv,trim,g); }
        // battiscopa
        { const off=sg.c+side*(WT/2+.01); const g= sg.ax==='x' ? boxGeo(.025,.12,sg.s1-sg.s0,off,Y+.06,(sg.s0+sg.s1)/2) : boxGeo(sg.s1-sg.s0,.12,.025,(sg.s0+sg.s1)/2,Y+.06,off); push(lv,trim,g); }
      }
      // collisione
      const t=WT/2+.02; V.col[lv].push(sg.ax==='x' ? { x0:sg.c-t, x1:sg.c+t, z0:sg.s0, z1:sg.s1, wall:1 } : { x0:sg.s0, x1:sg.s1, z0:sg.c-t, z1:sg.c+t, wall:1 });
    }
  }

  // ---- pavimenti e soffitti (con i buchi delle scale) ----
  const holesFloor=[[],[],[]]; // buchi nel pavimento del livello L (scale che scendono da L)
  for (const s of STAIRS){ const zmin=Math.min(s.zLo,s.zHi), zmax=Math.max(s.zLo,s.zHi); holesFloor[s.lvHi].push([s.x0-.05,zmin,s.x1+.05,zmax]); }
  for (const r0 of ROOMS){ const r=V.rooms[r0.id];
    const Y=LV_Y[r.lv], fm=pbr(r.f,{ r: r.f==='marble_01'?.6: r.f.includes('tiles')?.7:1, env: r.f==='marble_01'?.5:.25, tint: r.f==='dirty_carpet'?0x7a5a5a: r.f==='marble_01'?0x8a8478 : 0xbfb3a6 });
    for (const q of subtractRects([r.x0,r.z0,r.x1,r.z1],holesFloor[r.lv])) push(r.lv,fm,floorQuad(q[0],q[1],q[2],q[3],Y,true, r.f==='marble_01'?1.2:r.f.includes('tiles')?1:2));
    const cm=pbr(r.c,{ tint: r.lv===0?0x8a8680:0xb8b0a4 }), above=r.lv<2?holesFloor[r.lv+1]:[];
    for (const q of subtractRects([r.x0,r.z0,r.x1,r.z1],above)) push(r.lv,cm,floorQuad(q[0],q[1],q[2],q[3],Y+WH,false,2.5));
    // cornice a soffitto
    if (r.paper) push(r.lv,trim,(()=>{ const gs=[], y=Y+WH-.06, o=WT/2+.03, w=r.x1-r.x0, d=r.z1-r.z0; gs.push(boxGeo(w,.12,.06,r.cx,y,r.z0+o),boxGeo(w,.12,.06,r.cx,y,r.z1-o),boxGeo(.06,.12,d,r.x0+o,y,r.cz),boxGeo(.06,.12,d,r.x1-o,y,r.cz)); return mergeGeometries(gs.map(g=>g.toNonIndexed())); })());
  }
  // tetto chiuso sopra il primo piano e fondo sotto la cantina già coperti; spessore solai visibile nei buchi delle scale
  for (const s of STAIRS){ const zmin=Math.min(s.zLo,s.zHi), zmax=Math.max(s.zLo,s.zHi), Y=LV_Y[s.lvHi];
    const sm=pbr('plastered_wall_04',{ tint:0x9a9288 });
    push(s.lvHi,sm,wallQuad('z',zmin,s.x0-.05,s.x1+.05,Y-.2,Y,1)); push(s.lvHi,sm,wallQuad('z',zmax,s.x0-.05,s.x1+.05,Y-.2,Y,-1));
    push(s.lvHi,sm,wallQuad('x',s.x0-.05,zmin,zmax,Y-.2,Y,1)); push(s.lvHi,sm,wallQuad('x',s.x1+.05,zmin,zmax,Y-.2,Y,-1)); }

  // ---- scale: gradini, partizione, ringhiere ----
  for (const s of STAIRS){
    const y0=LV_Y[s.lvLo], y1=LV_Y[s.lvHi], n=18, len=s.zHi-s.zLo, sg=Math.sign(len), w=s.x1-s.x0, cx=(s.x0+s.x1)/2;
    const stepM=pbr('old_wooden_floor_02',{ tint:0x9a8070 }), gs=[];
    for (let i=0;i<n;i++){ const zA=s.zLo+len*i/n, zB=s.zLo+len*(i+1)/n, h=(y1-y0)*(i+1)/n; gs.push(boxGeo(w,.05,Math.abs(zB-zA)+.03,cx,y0+h-.025,(zA+zB)/2)); gs.push(boxGeo(w,(y1-y0)/n,.02,cx,y0+h-(y1-y0)/n/2,zA+sg*.01)); }
    push(s.lvLo,stepM,mergeGeometries(gs.map(g=>g.toNonIndexed())));
    // sottoscala inclinato
    const under=new THREE.PlaneGeometry(w,Math.hypot(len,y1-y0)); under.rotateX(PI/2); under.rotateX(Math.atan2(y1-y0,Math.abs(len))*(sg>0?-1:1)); under.translate(cx,(y0+y1)/2-.15,(s.zLo+s.zHi)/2);
    push(s.lvLo,pbr('plastered_wall_04',{ tint:0x8a8278 }),under);
  }
  // partizione tra le due rampe (dal pavimento della cantina al soffitto del primo piano)
  { const g=boxGeo(.36,LV_Y[2]+WH-LV_Y[0],6.5,13.85,(LV_Y[0]+LV_Y[2]+WH)/2,10.75); push(1,pbr('worn_plaster_wall',{ tint:0x8f8678 }),g);
    for (let lv=0;lv<3;lv++) V.col[lv].push({ x0:13.65, x1:14.05, z0:7.5, z1:14, wall:1 }); }
  const rail=(lv,x0,z0,x1,z1)=>{ const Y=LV_Y[lv], gs=[], L=Math.hypot(x1-x0,z1-z0), n=Math.max(2,Math.round(L/.14)), ang=Math.atan2(x1-x0,z1-z0);
    for (let i=0;i<=n;i++){ const t=i/n; gs.push(boxGeo(.035,.9,.035,x0+(x1-x0)*t,Y+.45,z0+(z1-z0)*t)); }
    gs.push(boxGeo(.08,.06,L+.08,(x0+x1)/2,Y+.93,(z0+z1)/2,ang)); push(lv,trim,mergeGeometries(gs.map(g=>g.toNonIndexed())));
    V.col[lv].push({ x0:Math.min(x0,x1)-.06, x1:Math.max(x0,x1)+.06, z0:Math.min(z0,z1)-.06, z1:Math.max(z0,z1)+.06 }); };
  rail(2,12.2,14,13.65,14); rail(2,12.2,7.5,12.2,14);   // primo piano: bordo sud e ovest del buco
  rail(1,14.05,7.5,15.45,7.5); rail(1,15.45,7.5,15.45,14); // piano terra: buco della rampa che scende
  V.col[0].push({ x0:15.4, x1:16, z0:7.5, z1:16 });          // cantina: fessura dietro la scala
  V.col[0].push({ x0:14.05, x1:15.4, z0:14, z1:16 });        // cantina: sotto il primo gradino
  V.col[1].push({ x0:12.25, x1:13.65, z0:6, z1:7.5 });       // piano terra: sotto l'arrivo della rampa
  V.col[1].push({ x0:12, x1:15.5, z0:6, z1:7.4 });

  // ---- porte ----
  for (const d of DOORS){
    const Y=LV_Y[d.lv], a=d.s-d.w/2, b=d.s+d.w/2;
    const rA=V.roomAt(d.ax==='x'?d.c-.1:d.s, d.ax==='x'?d.s:d.c-.1, d.lv), rB=V.roomAt(d.ax==='x'?d.c+.1:d.s, d.ax==='x'?d.s:d.c+.1, d.lv);
    // architrave e stipiti
    for (const [side,rid] of [[-1,rA],[1,rB]]) if (rid) addFace(d.lv,d.ax,d.c,a,b,Y+DOOR_H,Y+WH,side,V.rooms[rid],Y);
    const jm=trim, jg=[];
    if (d.ax==='x'){ jg.push(boxGeo(WT+.06,DOOR_H,.08,d.c,Y+DOOR_H/2,a-.04), boxGeo(WT+.06,DOOR_H,.08,d.c,Y+DOOR_H/2,b+.04), boxGeo(WT+.06,.1,d.w+.16,d.c,Y+DOOR_H+.05,d.s)); }
    else { jg.push(boxGeo(.08,DOOR_H,WT+.06,a-.04,Y+DOOR_H/2,d.c), boxGeo(.08,DOOR_H,WT+.06,b+.04,Y+DOOR_H/2,d.c), boxGeo(d.w+.16,.1,WT+.06,d.s,Y+DOOR_H+.05,d.c)); }
    push(d.lv,jm,mergeGeometries(jg.map(g=>g.toNonIndexed())));
    const door=Object.assign({ rA, rB, open:0, target:0, ang:0, leafs:[], blockT:0, scratch:0 }, d);
    if (!d.noLeaf){
      const dbl=d.w>1.15, nL=dbl?2:1;
      for (let k=0;k<nL;k++){
        const lw=d.w/nL-.02, pivot=new THREE.Group(), hingeS = k===0 ? a+.01 : b-.01, dir = k===0?1:-1;
        const geo=new THREE.BoxGeometry(d.ax==='x'?.05:lw, DOOR_H-.04, d.ax==='x'?lw:.05); geo.translate(d.ax==='x'?0:dir*lw/2, (DOOR_H-.04)/2, d.ax==='x'?dir*lw/2:0);
        const leaf=new THREE.Mesh(geo, d.metal?metalDoor:doorMat); leaf.castShadow=true; leaf.receiveShadow=true;
        // pomello
        const knob=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8), new THREE.MeshStandardMaterial({ color:0xb08d4a, metalness:.9, roughness:.35 }));
        knob.position.set(d.ax==='x'?.05:dir*(lw-.08), 1.0, d.ax==='x'?dir*(lw-.08):.05); leaf.add(knob); const k2=knob.clone(); k2.position.set(d.ax==='x'?-.05:dir*(lw-.08),1.0,d.ax==='x'?dir*(lw-.08):-.05); leaf.add(k2);
        if (d.forbidden){ // porta proibita: graffi e catena
          const sc=new THREE.Mesh(new THREE.PlaneGeometry(.5,1.2), new THREE.MeshStandardMaterial({ map:scratchTex(), transparent:true, depthWrite:false, roughness:1 }));
          if (d.ax==='x'){ sc.rotation.y=-PI/2; sc.position.set(-.03, 1.0, dir*lw/2); } else { sc.position.set(dir*lw/2,1.0,.03); } leaf.add(sc); }
        pivot.add(leaf); pivot.position.set(d.ax==='x'?d.c:hingeS, Y, d.ax==='x'?hingeS:d.c); V.lv[d.lv].add(pivot);
        door.leafs.push({ pivot, dir });
      }
    }
    door.x = d.ax==='x'?d.c:d.s; door.z = d.ax==='x'?d.s:d.c; door.y=Y;
    door.box = d.ax==='x' ? { x0:d.c-.12, x1:d.c+.12, z0:a, z1:b, door } : { x0:a, x1:b, z0:d.c-.12, z1:d.c+.12, door };
    V.doors.push(door);
  }

  // ---- finestre: cornice, vetro con cielo notturno e pioggia, tende ----
  const rainT=texRain(); rainT.repeat.set(1,1.4); V.rainT=rainT;
  const skyMat=new THREE.ShaderMaterial({ uniforms:{ tRain:{ value:rainT }, uFlash:{ value:0 }, uT:{ value:0 } }, fog:false,
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D tRain; uniform float uFlash, uT; varying vec2 vUv;
      void main(){ vec3 sky=mix(vec3(.010,.014,.024),vec3(.03,.04,.065),vUv.y); float tree=smoothstep(.0,.02,sin(vUv.x*23.+sin(vUv.x*7.)*2.)*.1+.28-vUv.y); sky*=1.-tree*.85;
        float r=texture2D(tRain,vUv*vec2(1.,1.4)+vec2(0.,-uT*.08)).r + texture2D(tRain,vUv*vec2(1.3,1.)+vec2(.3,-uT*.13)).r*.6;
        vec3 c=sky+vec3(.05,.06,.08)*r + uFlash*vec3(.55,.6,.75)*(1.-tree*.7) + uFlash*r*.4; gl_FragColor=vec4(c,1.); }` });
  V.skyMat=skyMat;
  const curtainM = pbr('velour_velvet',{ tint:0x6a1a20, env:.1 });
  for (const w of WINDOWS){
    const Y=LV_Y[w.lv], side = (V.roomAt(w.ax==='x'?w.c+.1:w.s, w.ax==='x'?w.s:w.c+.1, w.lv)) ? 1 : -1;
    const off=w.c+side*(WT/2-.02), a=w.s-w.w/2, b=w.s+w.w/2, yA=Y+w.y, yB=Y+w.y+w.h;
    const sky=new THREE.Mesh(wallQuad(w.ax,w.c-side*.02,a,b,yA,yB,side), skyMat); sky.geometry.attributes.uv.array.forEach((v,i,arr)=>{}); V.lv[w.lv].add(sky);
    // uv 0..1 sul vetro
    { const uv=sky.geometry.attributes.uv; for (let i=0;i<uv.count;i++){ const p=sky.geometry.attributes.position; const s=(w.ax==='x'?p.getZ(i):p.getX(i)); uv.setXY(i,(s-a)/(b-a),(p.getY(i)-yA)/(yB-yA)); } uv.needsUpdate=true; }
    // davanzale / sguincio
    const fg=[]; const D=WT+.04;
    if (w.ax==='x'){ fg.push(boxGeo(D+.1,.05,w.w+.14,w.c+side*.05,yA-.025,w.s), boxGeo(D,.06,w.w,w.c,yB+.03,w.s), boxGeo(D,w.h,.06,w.c,(yA+yB)/2,a-.03), boxGeo(D,w.h,.06,w.c,(yA+yB)/2,b+.03), boxGeo(.04,w.h,.04,w.c,(yA+yB)/2,w.s), boxGeo(.04,.04,w.w,w.c,yA+w.h*.62,w.s)); }
    else { fg.push(boxGeo(w.w+.14,.05,D+.1,w.s,yA-.025,w.c+side*.05), boxGeo(w.w,.06,D,w.s,yB+.03,w.c), boxGeo(.06,w.h,D,a-.03,(yA+yB)/2,w.c), boxGeo(.06,w.h,D,b+.03,(yA+yB)/2,w.c), boxGeo(.04,w.h,.04,w.s,(yA+yB)/2,w.c), boxGeo(w.w,.04,.04,w.s,yA+w.h*.62,w.c)); }
    push(w.lv,trim,mergeGeometries(fg.map(g=>g.toNonIndexed())));
    if (w.h>1){ // tende
      for (const k of [-1,1]){ const cw=.45, g=new THREE.PlaneGeometry(cw,WH-.25,6,10); const p=g.attributes.position; for (let i=0;i<p.count;i++){ p.setZ(i,Math.sin(p.getX(i)*26)*.035); } g.computeVertexNormals();
        const m=new THREE.Mesh(g,curtainM); const sx=k<0?a-.12:b+.12; m.castShadow=true;
        if (w.ax==='x'){ m.rotation.y=side>0?PI/2:-PI/2; m.position.set(w.c+side*(WT/2+.08),Y+(WH-.25)/2+.1,sx); } else { m.rotation.y=side>0?0:PI; m.position.set(sx,Y+(WH-.25)/2+.1,w.c+side*(WT/2+.08)); }
        V.lv[w.lv].add(m); }
    }
    V.windows.push(Object.assign({ x: w.ax==='x'?w.c:w.s, z: w.ax==='x'?w.s:w.c, side }, w));
  }

  // ---- arredi ----
  const R=mulberry32(48);
  const place=(id, room, x, z, ry=0, o={})=>{
    const src=MODELS[id], r=V.rooms[room], Y=LV_Y[r.lv];
    let obj;
    if (src){ obj=src.clone(true); if (o.pick){ obj.children.slice().forEach(ch=>{ if (!o.pick.some(p=>ch.name===p||ch.name.startsWith(p+'_')||ch.name===p)) obj.remove(ch); }); }
      const bb=new THREE.Box3().setFromObject(obj); const size=bb.getSize(new THREE.Vector3());
      let sc=o.s||1; if (o.fitH) sc=o.fitH/size.y; if (o.fitW) sc=o.fitW/Math.max(size.x,size.z);
      const ctr=bb.getCenter(new THREE.Vector3()); const inner=new THREE.Group(); inner.add(obj); obj.position.set(-ctr.x,-bb.min.y,-ctr.z); inner.scale.setScalar(sc);
      obj=inner; obj.userData.size=size.multiplyScalar(sc);
    } else { const s=o.fb||[.8,.8,.6]; obj=new THREE.Mesh(new THREE.BoxGeometry(s[0],s[1],s[2]).translate(0,s[1]/2,0), V.mats.wood); obj.userData.size=new THREE.Vector3(...s); obj.castShadow=true; obj.receiveShadow=true; }
    obj.rotation.y=ry; obj.position.set(x, Y+(o.y||0), z); V.lv[r.lv].add(obj);
    const sz=obj.userData.size, c=Math.abs(Math.cos(ry)), s=Math.abs(Math.sin(ry)), hw=(sz.x*c+sz.z*s)/2, hd=(sz.x*s+sz.z*c)/2;
    const item={ id, room, obj, x, z, hw, hd, lv:r.lv };
    if (o.col!==false && (o.y||0)<1.2) V.col[r.lv].push({ x0:x-hw+.03, x1:x+hw-.03, z0:z-hd+.03, z1:z+hd-.03, furn:item });
    r.furn.push(item); V.props.push(item); return item;
  };
  V.place=place;

  // ---- piano terra ----
  place('ClassicConsole_01','hall',9.4,9.6,PI/2); place('vintage_oil_lamp','hall',9.35,9.3,0,{ y:.95, col:false }); place('ornate_mirror_01','hall',9.09,9.6,PI/2,{ y:1.75, col:false, s:1.3 });
  place('vintage_grandfather_clock_01','hall',11.75,8.2,-PI/2); place('antique_ceramic_vase_01','hall',9.35,14.8,0); place('wheelchair_01','hall',11.4,1.2,-.6);
  place('hanging_picture_frame_02','hall',11.92,11.5,-PI/2,{ y:1.65, col:false }); place('fancy_picture_frame_01','hall',9.07,2.2,PI/2,{ y:1.6, col:false, s:1.3 });
  V.clocks.push({ x:11.75, y:1.6, z:8.2, lv:1 });
  // salotto
  place('Sofa_01','salotto',4.5,15.4,PI); place('ArmChair_01','salotto',2.1,13.2,PI*.65); place('ArmChair_01','salotto',6.9,13.2,-PI*.65); place('gothic_coffee_table','salotto',4.5,13.3,0,{ s:.75 });
  place('Rockingchair_01','salotto',1,9.2,PI*.25); place('Television_01','salotto',8.4,9,-PI*.75); place('wooden_bookshelf_worn','salotto',.35,11.5,PI/2); place('standing_picture_frame_01','salotto',4.6,13.3,.4,{ y:.42, col:false });
  place('Chandelier_02','salotto',4.5,12,0,{ y:WH-.9, col:false, s:1.1 }); place('vintage_oil_lamp','salotto',.5,15.4,0);
  // sala da pranzo
  const tbl=place('dining_table','pranzo',4.5,4,0); for (const [dx,dz,a] of [[-.7,-.85,0],[.7,-.85,0],[-.7,.85,PI],[.7,.85,PI],[-1.45,0,PI/2],[1.45,0,-PI/2]]) place('dining_chair_02','pranzo',4.5+dx,4+dz,a);
  place('Chandelier_02','pranzo',4.5,4,0,{ y:WH-.9, col:false, s:1.1 }); place('GothicCommode_01','pranzo',4.5,.35,0); place('wine_bottles_01','pranzo',4.3,.35,0,{ y:1.2, col:false });
  place('fancy_picture_frame_01','pranzo',.08,4,PI/2,{ y:1.6, col:false, s:2.2 }); place('painted_wooden_cabinet','pranzo',8.6,1.4,-PI/2);
  // cucina
  place('electric_stove','cucina',20.6,10,-PI/2); place('WoodenTable_01','cucina',18.2,12.2,0); place('WoodenChair_01','cucina',17.6,12.9,PI,{ fitH:.95 }); place('WoodenChair_01','cucina',18.8,11.5,.3,{ fitH:.95 });
  place('pot_enamel_01','cucina',20.55,10.1,0,{ y:.86, col:false }); place('painted_wooden_cabinet','cucina',20.6,14.6,-PI/2); place('metal_trash_can','cucina',16.2,9,0,{ pick:['metal_trash_can_rust'] });
  place('wall_clock','cucina',16.3,15.92,PI,{ y:2.1, col:false }); V.clocks.push({ x:16.3, y:2.1, z:15.9, lv:1 });
  // dispensa
  place('steel_frame_shelves_01','dispensa',20.6,2,-PI/2,{ fitH:2 }); place('steel_frame_shelves_01','dispensa',20.6,5.6,-PI/2,{ fitH:2 }); place('wooden_bucket_01','dispensa',16.4,1,0); place('plastic_crate_02','dispensa',17.2,.5,0); place('wine_bottles_01','dispensa',20.5,2,-PI/2,{ y:1.0, col:false });
  // bagno di servizio
  place('rubber_duck_toy','bagnoT',13,1,0,{ col:false, s:.5 });
  // scale
  place('vintage_grandfather_clock_01','scaleT',15.2,6.5,-PI/2,{ col:false });
  // ---- primo piano ----
  place('vintage_day_bed','corr1',9.4,10.2,PI/2); place('ClassicConsole_01','corr1',11.7,12,-PI/2,{ s:.8 }); place('vintage_oil_lamp','corr1',11.7,12.3,0,{ y:.77, col:false });
  place('hanging_picture_frame_02','corr1',9.08,4.8,PI/2,{ y:1.6, col:false }); place('fancy_picture_frame_01','corr1',11.92,9.5,-PI/2,{ y:1.6, col:false, s:1.4 }); place('wheelchair_01','corr1',10.5,.5,PI*.1);
  // camera 1
  const bed1=place('GothicBed_01','camera1',4.5,14.9,PI); place('ClassicNightstand_01','camera1',3.2,15.7,PI); place('ClassicNightstand_01','camera1',5.8,15.7,PI); place('vintage_oil_lamp','camera1',3.2,15.7,0,{ y:.7, col:false });
  const war1=place('GothicCabinet_01','camera1',8.4,10.8,-PI/2); place('vintage_suitcase','camera1',1,9.6,0,{ pick:['vintage_suitcase_01'] }); place('GothicCommode_01','camera1',.35,12.5,PI/2); place('ornate_mirror_01','camera1',.07,12.5,PI/2,{ y:1.55, col:false });
  // bagno grande
  place('ornate_mirror_01','bagno1',8.85,6,-PI/2,{ y:1.5, col:false, s:1.2 });
  // camera 2
  const bed2=place('GothicBed_01','camera2',4.5,1.1,0); place('ClassicNightstand_01','camera2',3.2,.3,0); const war2=place('GothicCabinet_01','camera2',.6,3.7,PI/2); place('vintage_wooden_drawer_01','camera2',8.4,3.5,-PI/2); place('ornate_mirror_01','camera2',8.92,3.5,-PI/2,{ y:1.5, col:false });
  // studio
  place('WoodenTable_01','studio',17,3,0,{ s:1 }); place('dining_chair_02','studio',17,3.7,PI); place('classic_laptop','studio',17,3,0,{ y:.55, col:false, pick:['classic_laptop','classic_laptop_screen'] }); place('wooden_bookshelf_worn','studio',13,.35,0); place('wooden_bookshelf_worn','studio',14.5,.35,0);
  const war3=place('GothicCabinet_01','studio',20.4,3,-PI/2); place('ArmChair_01','studio',13.4,4.6,PI*.8); place('vintage_oil_lamp','studio',17.6,2.8,0,{ y:.55, col:false });
  // scale primo piano
  place('fancy_picture_frame_01','scale1',15.42,13.5,-PI/2,{ y:1.6, col:false, s:1.6 });
  // ---- cantina ----
  // stanza di servizio
  place('metal_office_desk','servizio',19.6,.55,0,{ fb:[1.4,.76,.7] }); place('steel_frame_shelves_01','servizio',20.6,4.4,-PI/2,{ fitH:2 }); place('WetFloorSign_01','servizio',16.8,5,.4); place('bleach_bottle','servizio',20.5,4.2,0,{ y:1.02, col:false }); place('multi_cleaner_bottle','servizio',20.5,4.6,0,{ y:1.02, col:false }); place('wooden_broom','servizio',16.3,.6,.2,{ col:false }); place('trashbag','servizio',17,.5,0);
  place('dining_chair_02','servizio',19.6,1.3,PI);
  // lavanderia, caldaia, ripostiglio
  place('steel_frame_shelves_01','ripostiglio',9.6,2.5,PI/2,{ fitH:2 }); place('steel_frame_shelves_01','ripostiglio',11.4,4.6,-PI/2,{ fitH:2 }); place('plastic_crate_02','ripostiglio',10.5,.5,0); place('vintage_suitcase','ripostiglio',10.6,5.6,0,{ pick:['vintage_suitcase_02'] });
  place('wooden_bucket_01','lavanderia',16.5,15.4,0); place('trashbag','caldaia',9.6,15.4,0); place('trashbag','caldaia',10.2,15.6,1);
  place('plastic_crate_02','corrC',12.5,15.5,0);

  // ---- arredi procedurali speciali (vasca, inceneritore, lavatrici, armadio a muro, dispensa, lavandini, wc) ----
  const ceramic=new THREE.MeshStandardMaterial({ color:0xd8d2c4, roughness:.25, envMapIntensity:.8 }), iron=new THREE.MeshStandardMaterial({ color:0x2a2724, roughness:.7, metalness:.5 }), rust=new THREE.MeshStandardMaterial({ color:0x4a2a1a, roughness:.85, metalness:.4 });
  const addMesh=(lv,geo,mat,x,y,z,ry=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.rotation.y=ry; m.castShadow=true; m.receiveShadow=true; V.lv[lv].add(m); return m; };
  // vasca con piedini e tenda
  { const lv=2, Y=LV_Y[lv], x=1.1, z=7; const tub=new THREE.Group();
    const pts=[]; for (let i=0;i<=10;i++){ const t=i/10; pts.push(new THREE.Vector2(.36+.06*Math.sin(t*PI*.5), t*.55)); } const lg=new THREE.LatheGeometry(pts,24); lg.scale(1,1,2.3); lg.translate(0,.12,0);
    const inner=new THREE.Mesh(lg,ceramic); inner.material.side=THREE.DoubleSide; tub.add(inner); const bot=new THREE.Mesh(new THREE.CircleGeometry(.36,24).scale(1,2.3,1).rotateX(-PI/2).translate(0,.13,0),ceramic); tub.add(bot);
    const water=new THREE.Mesh(new THREE.CircleGeometry(.38,24).scale(1,2.3,1).rotateX(-PI/2).translate(0,.5,0), new THREE.MeshStandardMaterial({ color:0x3a0606, roughness:.05, metalness:.2, envMapIntensity:1.2 })); tub.add(water); V.tubWater=water;
    for (const [px,pz] of [[-.28,-.7],[.28,-.7],[-.28,.7],[.28,.7]]) tub.add(new THREE.Mesh(new THREE.CylinderGeometry(.04,.06,.14,8).translate(px,.07,pz),iron));
    tub.position.set(x,Y,z); V.lv[lv].add(tub); tub.traverse(o=>{ if (o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
    V.col[lv].push({ x0:x-.42, x1:x+.42, z0:z-.92, z1:z+.92 });
    // tenda su asta
    const cm=new THREE.MeshStandardMaterial({ map:texSheets(9,false), color:0xb8b0a0, roughness:.9, side:THREE.DoubleSide, transparent:true, opacity:.92 });
    const cg=new THREE.PlaneGeometry(2,1.9,20,8); const p=cg.attributes.position; for (let i=0;i<p.count;i++) p.setZ(i,Math.sin(p.getX(i)*14)*.05); cg.computeVertexNormals();
    const cur=new THREE.Mesh(cg,cm); cur.rotation.y=PI/2; cur.position.set(x+.48,Y+1.25,z); V.lv[lv].add(cur); V.tubCurtain=cur;
    addMesh(lv,new THREE.CylinderGeometry(.012,.012,2.1,6).rotateX(PI/2),iron,x+.48,Y+2.22,z);
    V.spots.tub={ x, z, lv }; }
  // lavandini e wc
  const sink=(lv,x,z,ry)=>{ const g=new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,.8,10).translate(0,.4,0),ceramic)); const b=new THREE.Mesh(new THREE.SphereGeometry(.26,16,8,0,PI*2,0,PI/2).scale(1.2,.5,1).rotateX(PI).translate(0,.9,0),ceramic); b.material=ceramic; g.add(b);
    g.position.set(x,LV_Y[lv],z); g.rotation.y=ry; V.lv[lv].add(g); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); V.col[lv].push({ x0:x-.3, x1:x+.3, z0:z-.3, z1:z+.3 }); };
  const wc=(lv,x,z,ry)=>{ const g=new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.16,.4,14).scale(1,1,1.3).translate(0,.2,0),ceramic)); g.add(new THREE.Mesh(new THREE.BoxGeometry(.42,.42,.18).translate(0,.62,-.3),ceramic));
    g.position.set(x,LV_Y[lv],z); g.rotation.y=ry; V.lv[lv].add(g); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); V.col[lv].push({ x0:x-.25, x1:x+.25, z0:z-.35, z1:z+.35 }); };
  sink(2,8.6,6,-PI/2); wc(2,5,5.35,0); sink(1,15.1,1.2,-PI/2); wc(1,13.2,.4,0); sink(1,20.6,12.2,-PI/2);
  // inceneritore
  { const lv=0, Y=LV_Y[lv], x=10.5, z=10; const g=new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.3).translate(0,.8,0), rust)); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,1.6,10).translate(.4,2.4,0), iron));
    const hatch=new THREE.Mesh(new THREE.BoxGeometry(.7,.55,.06).translate(0,0,0), iron); hatch.position.set(0,1.0,.68); g.add(hatch);
    const glow=new THREE.Mesh(new THREE.PlaneGeometry(.6,.45), new THREE.MeshBasicMaterial({ color:new THREE.Color(1.8,.5,.12) })); glow.position.set(0,1.0,.651); g.add(glow);
    g.position.set(x,Y,z); g.rotation.y=PI/2; V.lv[lv].add(g); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
    V.col[lv].push({ x0:x-.68, x1:x+.68, z0:z-.82, z1:z+.82 }); V.incin={ x:x+.9, z, lv, y:Y, hatch, glow };
    V.fixtures.push({ x:x+.8, y:Y+1, z, lv, col:[1,.35,.08], I:4, d:5, flick:.3, always:true }); }
  // lavatrici industriali
  for (let k=0;k<3;k++){ const lv=0, x=20.45, z=8.5+k*1.25; const g=new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.85,1.1,1).translate(0,.55,0), new THREE.MeshStandardMaterial({ color:0x9a9a92, roughness:.4, metalness:.3 })));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.28,.04,8,20), iron); ring.position.set(0,.6,.51); g.add(ring); const gl=new THREE.Mesh(new THREE.CircleGeometry(.27,20), new THREE.MeshStandardMaterial({ color:0x101414, roughness:.1, metalness:.3, transparent:true, opacity:.85 })); gl.position.set(0,.6,.505); g.add(gl);
    g.position.set(x,LV_Y[lv],z); g.rotation.y=-PI/2; V.lv[lv].add(g); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); V.col[lv].push({ x0:x-.5, x1:x+.5, z0:z-.45, z1:z+.45 }); }
  // armadio a muro nell'atrio e armadio della dispensa
  const closet=(lv,x,z,ry,w=1.1,h=2.2,d=.6)=>{ const g=new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d).translate(0,h/2,0), V.mats.doorMat));
    for (const k of [-1,1]){ const p=new THREE.Mesh(new THREE.BoxGeometry(w/2-.04,h-.1,.03), V.mats.wood); p.position.set(k*w/4,h/2,d/2+.01); g.add(p); const kn=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6), new THREE.MeshStandardMaterial({ color:0xb08d4a, metalness:.9, roughness:.3 })); kn.position.set(k*.06,h*.5,d/2+.04); g.add(kn); }
    for (let i=0;i<5;i++){ const sl=new THREE.Mesh(new THREE.BoxGeometry(w/2-.12,.02,.01), trim); sl.position.set(-w/4,h*.55+i*.06,d/2+.03); g.add(sl); const s2=sl.clone(); s2.position.x=w/4; g.add(s2); }
    g.position.set(x,LV_Y[lv],z); g.rotation.y=ry; V.lv[lv].add(g); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
    const c=Math.abs(Math.cos(ry)), s=Math.abs(Math.sin(ry)), hw=(w*c+d*s)/2, hd=(w*s+d*c)/2; V.col[lv].push({ x0:x-hw, x1:x+hw, z0:z-hd, z1:z+hd }); return g; };
  closet(1,9.38,6.6,PI/2); closet(1,16.0,4.5,PI/2,1.3,2.4,.7);
  // scrivania della stanza di servizio: monitor delle telecamere e PC
  { const lv=0, Y=LV_Y[lv]; const mon=new THREE.Group(); const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.42,.4), new THREE.MeshStandardMaterial({ color:0x2a2a26, roughness:.6 })); body.position.y=.21; mon.add(body);
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(.42,.32), new THREE.MeshBasicMaterial({ color:0x111111 })); scr.position.set(0,.22,.201); mon.add(scr);
    mon.position.set(19.25,Y+.77,.45); mon.rotation.y=0; V.lv[lv].add(mon); V.pcScreen=scr;
    const mon2=mon.clone(); mon2.position.set(19.95,Y+.77,.45); V.lv[lv].add(mon2); V.camScreen=mon2.children[1]; V.camScreen.material=new THREE.MeshBasicMaterial({ color:0x111111 });
    // segreteria telefonica
    const ans=new THREE.Mesh(new THREE.BoxGeometry(.22,.07,.16), new THREE.MeshStandardMaterial({ color:0x1a1a1a, roughness:.5 })); ans.position.set(18.75,Y+.8,.5); V.lv[lv].add(ans);
    const led=new THREE.Mesh(new THREE.SphereGeometry(.012,6,4), new THREE.MeshBasicMaterial({ color:new THREE.Color(3,.1,.05) })); led.position.set(18.82,Y+.84,.56); V.lv[lv].add(led); V.ansLed=led;
    // foglio delle regole appeso
    V.rulesPos={ x:16.07, y:Y+1.5, z:2.0 };
    const paper=new THREE.Mesh(new THREE.PlaneGeometry(.42,.56), new THREE.MeshStandardMaterial({ color:0xe8e0cc, roughness:1 })); paper.rotation.y=PI/2; paper.position.set(16.08,Y+1.5,1.9); V.lv[lv].add(paper); V.rulesPaper=paper;
    V.fixtures.push({ x:19.4, y:Y+1.4, z:.8, lv, col:[1,.82,.6], I:3.2, d:6, flick:0, always:true, safe:true });
  }

  // ---- luci pratiche (lampade a olio, lampadine nude, candele) ----
  const fx=(lv,x,y,z,col,I,d,flick)=>V.fixtures.push({ x, y:LV_Y[lv]+y, z, lv, col, I, d, flick });
  fx(1,9.35,1.35,9.3,[1,.62,.3],2.2,5,.15); fx(1,.5,1.2,15.4,[1,.6,.28],1.8,5,.2); fx(2,11.7,1.2,12.3,[1,.6,.28],2,5,.15); fx(2,3.2,1.1,15.7,[1,.6,.28],1.6,4.5,.2); fx(2,17.6,.95,2.8,[1,.6,.28],1.8,5,.15);
  fx(0,14,2.7,3,[1,.85,.6],2.2,6,.5); fx(0,18.5,2.7,11,[.9,.85,.7],1.8,6,.7); fx(0,10.5,2.7,3,[1,.8,.55],1.2,4,.8); fx(1,18.2,2.4,12,[.8,.85,1],1.2,5,.9);
  // applique a muro (ottone + paralume di vetro caldo) e lampadari accesi al minimo
  const brass=new THREE.MeshStandardMaterial({ color:0x8a6a30, metalness:.9, roughness:.35 }), shadeM=new THREE.MeshStandardMaterial({ color:0xf2d6a0, emissive:new THREE.Color(1,.62,.3), emissiveIntensity:1.6, roughness:.6 });
  const sconce=(lv,x,z,nx,nz,I=1.4)=>{ const Y=LV_Y[lv], y=Y+1.85, g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=Math.atan2(nx,nz);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.02,12).rotateX(PI/2),brass)); const arm=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.16,6).rotateX(PI/2),brass); arm.position.set(0,.02,.08); g.add(arm);
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,.11,14,1,true),shadeM); sh.position.set(0,.08,.16); g.add(sh); V.lv[lv].add(g);
    V.fixtures.push({ x:x+nx*.25, y:y+.05, z:z+nz*.25, lv, col:[1,.6,.3], I, d:6.5, flick:.12, shade:sh }); };
  const W=WT/2+.01;
  sconce(1,9+W,1.6,1,0); sconce(1,12-W,10.5,-1,0); sconce(1,9+W,14.6,1,0); sconce(1,0+W,9.5,1,0,1.1); sconce(1,8.5,8+W,0,1,1.1);
  sconce(1,15.5+W,12,1,0,1); sconce(1,18.5,0+W,0,1,.9); sconce(1,13.8,0+W,0,1,.9); sconce(1,12+W,15.6,1,0,1);
  sconce(2,9+W,4.5,1,0); sconce(2,12-W,8.6,-1,0); sconce(2,9+W,15,1,0); sconce(2,8.6,9-W,0,-1,1); sconce(2,6,0+W,0,1,1); sconce(2,15.5-W,14.5,-1,0,1); sconce(2,14,0+W,0,1,1.1); sconce(2,.0+W,10.5,1,0,1);
  for (const [lv,x,z] of [[1,4.5,12],[1,4.5,4]]) V.fixtures.push({ x, y:LV_Y[lv]+2.2, z, lv, col:[1,.7,.4], I:1.2, d:7, flick:.05 });
  // lampadine nude visibili
  for (const f of V.fixtures) if (f.lv===0 && f.y-LV_Y[0]>2.5){ const b=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6), new THREE.MeshBasicMaterial({ color:new THREE.Color(f.col[0]*3,f.col[1]*3,f.col[2]*3) })); b.position.set(f.x,f.y,f.z); V.lv[0].add(b); f.bulb=b; addMesh(0,new THREE.CylinderGeometry(.006,.006,.3,4),iron,f.x,f.y+.18,f.z); }

  // ---- nascondigli ----
  // tipo: wardrobe (dentro, guardi dalle fessure), bed (sotto, vista bassa), tub (dietro la tenda), closet, table, dryer, shelf
  const hide=(id,type,lv,x,z,ex,ez,face,label)=>V.hides.push({ id, type, lv, x, z, ex, ez, face, label, uses:0, known:0 });
  const fr=(it,off)=>{ const a=it.obj.rotation.y; return [it.x+Math.sin(a)*off, it.z+Math.cos(a)*off]; };
  { const [ex,ez]=fr(war1,.95); hide('war1','wardrobe',2,war1.x,war1.z,ex,ez,war1.obj.rotation.y,'Armadio'); }
  { const [ex,ez]=fr(war2,.95); hide('war2','wardrobe',2,war2.x,war2.z,ex,ez,war2.obj.rotation.y,'Armadio'); }
  { const [ex,ez]=fr(war3,.95); hide('war3','wardrobe',2,war3.x,war3.z,ex,ez,war3.obj.rotation.y,'Armadio'); }
  hide('bed1','bed',2,4.5,14.9,6,13.6,PI,'Sotto il letto'); hide('bed2','bed',2,4.5,1.1,6,2.4,0,'Sotto il letto');
  hide('tub','tub',2,1.1,7,2.1,7,PI/2,'Dietro la tenda');
  hide('closetH','wardrobe',1,9.38,6.6,10.3,6.6,PI/2,'Armadio a muro');
  hide('pantry','wardrobe',1,16.0,4.5,17.0,4.5,PI/2,'Dispensa');
  hide('table','table',1,4.5,4,4.5,5.6,0,'Sotto il tavolo');
  hide('dryer','dryer',0,20.45,9.75,19.4,9.75,-PI/2,'Nella lavatrice');
  hide('shelf','shelf',0,10.5,3.6,10.5,3.6,0,'Dietro gli scaffali');

  // ---- telecamere di sicurezza (punto, direzione) ----
  V.cams=[ { name:'ATRIO', lv:1, x:11.6, y:2.7, z:15.5, tx:10.5, tz:4 }, { name:'SALOTTO', lv:1, x:8.6, y:2.7, z:8.4, tx:2, tz:15 }, { name:'CUCINA', lv:1, x:15.9, y:2.7, z:8.4, tx:20, tz:15 },
    { name:'CORRIDOIO 1P', lv:2, x:11.6, y:2.7, z:.4, tx:10.5, tz:16 }, { name:'CAMERA 1', lv:2, x:8.5, y:2.7, z:15.6, tx:4, tz:13.6 }, { name:'CAMERA 2', lv:2, x:8.6, y:2.7, z:.4, tx:2, tz:4.5 }, { name:'CANTINA', lv:0, x:12.4, y:2.6, z:.4, tx:14, tz:12 } ];
  for (const c of V.cams){ const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.08,.2), new THREE.MeshStandardMaterial({ color:0x202020, roughness:.5 })); m.position.set(c.x,LV_Y[c.lv]+c.y,c.z); m.lookAt(c.tx,LV_Y[c.lv]+1,c.tz); V.lv[c.lv].add(m);
    const l=new THREE.Mesh(new THREE.SphereGeometry(.012,6,4), new THREE.MeshBasicMaterial({ color:new THREE.Color(3,.05,.05) })); l.position.copy(m.position); l.position.y-=.05; V.lv[c.lv].add(l); c.led=l; }

  // ---- unione delle geometrie statiche ----
  for (const k in BUCK){ const b=BUCK[k]; const geo=mergeGeometries(b.gs.map(g=>g.index?g.toNonIndexed():g)); if (!geo) continue; const m=new THREE.Mesh(geo,b.mat); m.receiveShadow=true; m.castShadow=false; V.lv[b.lv].add(m); }

  // ---- grafo di navigazione ----
  buildNav(V);
  // punti liberi per macchie e resti
  V.freePoint=(room,rng,r=.4,tries=60)=>{ const rm=V.rooms[room]; for (let i=0;i<tries;i++){ const x=rm.x0+r+.2+rng()*(rm.x1-rm.x0-2*r-.4), z=rm.z0+r+.2+rng()*(rm.z1-rm.z0-2*r-.4); if (circleFree(V,rm.lv,x,z,r) && !inStair(x,z,rm.lv)) return [x,z]; } return [rm.cx,rm.cz]; };
  return V;
}
function inStair(x,z,lv){ for (const s of STAIRS){ const zmin=Math.min(s.zLo,s.zHi)-.6, zmax=Math.max(s.zLo,s.zHi)+.6; if ((lv===s.lvLo||lv===s.lvHi) && x>s.x0-.3 && x<s.x1+.3 && z>zmin && z<zmax) return true; } return false; }
export function circleFree(V,lv,x,z,r){ for (const b of V.col[lv]){ const cx=clamp(x,b.x0,b.x1), cz=clamp(z,b.z0,b.z1); if ((x-cx)**2+(z-cz)**2<r*r) return false; } return true; }

function scratchTex(){ const c=document.createElement('canvas'); c.width=128; c.height=256; const g=c.getContext('2d'); g.lineCap='round';
  for (let k=0;k<26;k++){ const x=10+Math.random()*108, y=20+Math.random()*120; g.strokeStyle=`rgba(${20+Math.random()*30},10,8,${.5+Math.random()*.4})`; g.lineWidth=1+Math.random()*2.5; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*20,y+40+Math.random()*90); g.stroke(); }
  g.fillStyle='rgba(90,6,6,.8)'; for (let i=0;i<30;i++){ g.beginPath(); g.arc(Math.random()*128,140+Math.random()*110,1+Math.random()*3,0,7); g.fill(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }

// ---------------- NAVIGAZIONE ----------------
function buildNav(V){
  const N=[]; const add=(x,z,lv,room,kind)=>{ N.push({ i:N.length, x, z, lv, room, kind, e:[] }); return N.length-1; };
  const link=(a,b)=>{ const d=Math.hypot(N[a].x-N[b].x,N[a].z-N[b].z)+Math.abs(LV_Y[N[a].lv]-LV_Y[N[b].lv])*2; N[a].e.push([b,d]); N[b].e.push([a,d]); };
  const roomNodes={};
  for (const id in V.rooms){ const r=V.rooms[id]; if (r.locked || ['scaleT','scale1','corrC'].includes(id)) { roomNodes[id]=[]; continue; } roomNodes[id]=[add(r.cx,r.cz,r.lv,id,'room')]; }
  // nodi extra nelle stanze lunghe (corridoi)
  const extra={ hall:[[10.5,2],[10.5,6],[10.5,10],[10.5,14]], corr1:[[10.5,2],[10.5,6],[10.5,10],[10.5,14]], corrC:[[13,3],[14.7,5.5],[13,10]], scaleT:[[13,15],[14.7,15]], scale1:[[13,6.8],[14.8,6.8],[14.7,10.5],[14,15]], salotto:[[2,10],[7,10]], pranzo:[[2,6],[7,6]], studio:[[14,3],[19,3]], cucina:[[17,10],[17,14.6]] };
  for (const id in extra){ const r=V.rooms[id]; for (const [x,z] of extra[id]) roomNodes[id].push(add(x,z,r.lv,id,'room')); }
  // connetti i nodi di una stanza tra loro (stanze convesse; la partizione delle scale è gestita a mano)
  for (const id in roomNodes){ const ns=roomNodes[id]; for (let a=0;a<ns.length;a++) for (let b=a+1;b<ns.length;b++){ if (id.startsWith('scale')||id==='corrC'){ if (!losNav(V,N[ns[a]],N[ns[b]])) continue; } link(ns[a],ns[b]); } }
  // porte
  for (const d of V.doors){ if (d.locked && !d.forbidden) continue; const o=.55;
    const pa = d.ax==='x' ? [d.c-o,d.s] : [d.s,d.c-o], pb = d.ax==='x' ? [d.c+o,d.s] : [d.s,d.c+o];
    if (!d.rA || !d.rB) continue;
    const A=add(pa[0],pa[1],d.lv,d.rA,'door'), B=add(pb[0],pb[1],d.lv,d.rB,'door'); N[A].door=d; N[B].door=d; link(A,B); d.nodes=[A,B];
    for (const [n,room] of [[A,d.rA],[B,d.rB]]){ for (const rn of roomNodes[room]||[]) if (losNav(V,N[n],N[rn])) link(n,rn); roomNodes[room]&&roomNodes[room].push(n); }
  }
  // scale
  for (const s of V.stairs){ const cx=(s.x0+s.x1)/2, sg=Math.sign(s.zHi-s.zLo);
    const lo=add(cx,s.zLo-sg*.5,s.lvLo,V.roomAt(cx,s.zLo-sg*.5,s.lvLo),'stair'), hi=add(cx,s.zHi+sg*.5,s.lvHi,V.roomAt(cx,s.zHi+sg*.5,s.lvHi),'stair');
    N[lo].stair=s; N[hi].stair=s; link(lo,hi);
    for (const [n] of [[lo],[hi]]){ const room=N[n].room; for (const rn of roomNodes[room]||[]) if (rn!==n && losNav(V,N[n],N[rn])) link(n,rn); roomNodes[room].push(n); } }
  V.nav=N; V.roomNodes=roomNodes;
  V.nearestNode=(x,z,lv)=>{ let best=-1, bd=1e9; const room=V.roomAt(x,z,lv); for (const n of N){ if (n.lv!==lv) continue; let d=Math.hypot(n.x-x,n.z-z); if (n.room!==room) d+=50; if (d<bd && (n.room===room || losNav(V,{x,z,lv},n))){ bd=d; best=n.i; } } return best; };
  V.path=(a,b)=>{ // A*
    if (a<0||b<0) return null; const open=new Set([a]), g=new Map([[a,0]]), f=new Map([[a,0]]), came=new Map();
    const h=i=>Math.hypot(N[i].x-N[b].x,N[i].z-N[b].z)+Math.abs(N[i].lv-N[b].lv)*6;
    while (open.size){ let cur=-1, bf=1e9; for (const i of open){ const v=f.get(i); if (v<bf){ bf=v; cur=i; } } if (cur===b){ const p=[cur]; while (came.has(cur)){ cur=came.get(cur); p.unshift(cur); } return p; }
      open.delete(cur); for (const [nb,d] of N[cur].e){ const ng=g.get(cur)+d; if (ng<(g.get(nb)??1e9)){ came.set(nb,cur); g.set(nb,ng); f.set(nb,ng+h(nb)); open.add(nb); } } }
    return null; };
}
function losNav(V,a,b){ // linea libera da muri (non da mobili) sullo stesso piano
  if (a.lv!==b.lv) return false; const L=Math.hypot(b.x-a.x,b.z-a.z), n=Math.max(2,Math.ceil(L/.2));
  for (let i=1;i<n;i++){ const t=i/n, x=a.x+(b.x-a.x)*t, z=a.z+(b.z-a.z)*t; for (const w of V.col[a.lv]){ if (!w.wall) continue; if (x>w.x0-.15&&x<w.x1+.15&&z>w.z0-.15&&z<w.z1+.15) return false; } }
  return true;
}
export { losNav };
