// CHECK-OUT — texture procedurali (canvas). Base condivisa con RESIDUI. Creato da AgonyApp.
import * as THREE from 'three';

export function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

function makeNoise(seed){
  const r=mulberry32(seed), p=new Uint8Array(512), a=[...Array(256).keys()];
  for(let i=255;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  for(let i=0;i<512;i++) p[i]=a[i&255];
  const gv=new Float32Array(256); for(let i=0;i<256;i++) gv[i]=r();
  return (x,y,per)=>{
    const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
    const X0=((xi%per)+per)%per, Y0=((yi%per)+per)%per, X1=(X0+1)%per, Y1=(Y0+1)%per;
    const v=(X,Y)=>gv[p[(p[X&255]+Y)&255]];
    const u=xf*xf*(3-2*xf), w=yf*yf*(3-2*yf);
    return lerp(lerp(v(X0,Y0),v(X1,Y0),u), lerp(v(X0,Y1),v(X1,Y1),u), w);
  };
}
const NZ=makeNoise(1337), NZ2=makeNoise(4242);
export function fbm(x,y,per,oct=4,nz=NZ){ let a=0,amp=.5,f=1,n=0; for(let i=0;i<oct;i++){ a+=amp*nz(x*f,y*f,per*f); n+=amp; amp*=.5; f*=2; } return a/n; }
const hash=(x,y)=>{ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export function hexRGB(h){ const n=parseInt(h.slice(1),16); return [(n>>16)&255,(n>>8)&255,n&255]; }

let ANISO=4;
export function setAniso(a){ ANISO=a; }

// fn(u,v,out) -> out=[r,g,b,height]
function gen(size, fn){
  const c=document.createElement('canvas'); c.width=c.height=size; const g=c.getContext('2d');
  const img=g.createImageData(size,size), d=img.data, H=new Float32Array(size*size), o=[0,0,0,0];
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){ fn(x/size,y/size,o); const i=y*size+x; d[i*4]=clamp(o[0],0,255); d[i*4+1]=clamp(o[1],0,255); d[i*4+2]=clamp(o[2],0,255); d[i*4+3]=255; H[i]=o[3]; }
  g.putImageData(img,0,0);
  return { c, H, size };
}
function normalMap(H,size,str){
  const c=document.createElement('canvas'); c.width=c.height=size; const g=c.getContext('2d'); const img=g.createImageData(size,size), d=img.data;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const l=H[y*size+((x-1+size)%size)], r=H[y*size+((x+1)%size)], u=H[((y-1+size)%size)*size+x], b=H[((y+1)%size)*size+x];
    let nx=(l-r)*str, ny=(b-u)*str, nz=1; const m=Math.hypot(nx,ny,nz); nx/=m; ny/=m; nz/=m;
    const i=(y*size+x)*4; d[i]=(nx*.5+.5)*255; d[i+1]=(ny*.5+.5)*255; d[i+2]=(nz*.5+.5)*255; d[i+3]=255;
  }
  g.putImageData(img,0,0); return c;
}
function toTex(canvas, srgb){
  const t=new THREE.CanvasTexture(canvas); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=ANISO;
  if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.needsUpdate=true; return t;
}
function pack(res, nstr){ return { map:toTex(res.c,true), normal:toTex(normalMap(res.H,res.size,nstr),false) }; }

// ===== superfici =====
export function texWall(kind, base, size){
  const [R,G,B]=hexRGB(base);
  if(kind==='tiles') return pack(gen(size,(u,v,o)=>{
    const tu=u*20, tv=v*20, fu=tu-Math.floor(tu), fv=tv-Math.floor(tv), grout=(fu<.06||fv<.06);
    const tile=hash(Math.floor(tu),Math.floor(tv))*14-7, n=fbm(u*6,v*6,6)*30-15, grime=Math.max(0,v-.75)*120*fbm(u*12,v*3,12);
    const k=grout?-55:tile+n; const bb=v>.955?-90:0;
    o[0]=R+k-grime+bb; o[1]=G+k-grime*1.05+bb; o[2]=B+k-grime*1.15+bb; o[3]=grout?0:1;
  }),2.2);
  if(kind==='concrete') return pack(gen(size,(u,v,o)=>{
    const n=fbm(u*5,v*5,5,5)*60-30, f=(hash(u*999,v*777)-.5)*16, pit=fbm(u*40,v*40,40,2,NZ2)>.72?-35:0;
    const crack=Math.abs(fbm(u*3,v*3,3,5,NZ2)-.5)<.008?-60:0, stain=Math.max(0,v-.6)*fbm(u*8,v*2,8)*90, form=(Math.abs((v*3)%1-.5)<.004)?-25:0;
    const k=n+f+pit+crack-stain+form; o[0]=R+k; o[1]=G+k; o[2]=B+k*1.05; o[3]=(n+pit+crack)/60;
  }),3);
  return pack(gen(size,(u,v,o)=>{ // intonaco dipinto, battiscopa, sporco in basso
    const m=fbm(u*8,v*8,8)*22-11, f=(hash(u*1000,v*1000)-.5)*8, drip=fbm(u*30,v*1.5,30,3)>.66?-14*v:0;
    const grime=Math.max(0,v-.8)*140*fbm(u*10,v*4,10), scuff=(v>.82&&v<.95&&fbm(u*25,v*20,25,2,NZ2)>.7)?-25:0;
    let k=m+f+drip-grime+scuff, r=R+k, g=G+k, b=B+k*.95, h=(m+f)/30;
    if(v>.955){ const bb=52+f; r=bb; g=bb; b=bb+3; h=1.2; } else if(v>.948){ r*=.5; g*=.5; b*=.5; h=.6; }
    o[0]=r; o[1]=g; o[2]=b; o[3]=h;
  }),1.6);
}
export function texFloor(kind, base, size){
  const [R,G,B]=hexRGB(base);
  if(kind==='vinyl') return pack(gen(size,(u,v,o)=>{
    const tu=u*6.66, tv=v*6.66, seam=((tu%1)<.01||(tv%1)<.01), sp=(hash(u*800,v*800)>.97)?-30:(hash(u*600+3,v*600)>.985?25:0);
    const n=fbm(u*4,v*4,4)*24-12, scuff=fbm(u*20,v*20,20,3,NZ2)>.68?-18:0, k=(seam?-40:0)+sp+n+scuff;
    o[0]=R+k; o[1]=G+k; o[2]=B+k; o[3]=seam?0:1;
  }),1.5);
  if(kind==='concrete') return pack(gen(size,(u,v,o)=>{
    const n=fbm(u*4,v*4,4,5)*56-28, f=(hash(u*900,v*900)-.5)*18, stain=fbm(u*3,v*3,3,4,NZ2)>.62?-28:0, crack=Math.abs(fbm(u*2,v*2,2,5,NZ2)-.5)<.006?-55:0;
    const k=n+f+stain+crack; o[0]=R+k; o[1]=G+k*.97; o[2]=B+k*.95; o[3]=(n+crack)/50;
  }),2.5);
  if(kind==='lino') return pack(gen(size,(u,v,o)=>{
    const c=((Math.floor(u*8)+Math.floor(v*8))&1), n=fbm(u*6,v*6,6)*20-10, wear=fbm(u*3,v*3,3)*30;
    const r=c?150:88, g=c?136:70, b=c?112:52; o[0]=r+n-wear*.3; o[1]=g+n-wear*.3; o[2]=b+n-wear*.3; o[3]=c*.2+n/40;
  }),1);
  return pack(gen(size,(u,v,o)=>{ // moquette a quadrotte
    const tu=u*4, tv=v*4, ti=Math.floor(tu), tj=Math.floor(tv), seam=((tu%1)<.008||(tv%1)<.008);
    const tone=hash(ti,tj)*16-8, fib=(hash(u*1400,v*1400)-.5)*34, dir=((ti+tj)&1)?Math.sin(v*900)*5:Math.sin(u*900)*5;
    const n=fbm(u*6,v*6,6)*14-7, stain=fbm(u*2.5,v*2.5,2.5,4,NZ2)>.64?-30:0, k=tone+fib+dir+n+stain+(seam?-25:0);
    o[0]=R+k+stain*.2; o[1]=G+k; o[2]=B+k; o[3]=fib/34+(seam?-1:0);
  }),2.2);
}
export function texCeil(base,size){
  const [R,G,B]=hexRGB(base);
  return pack(gen(size,(u,v,o)=>{
    const tu=u*4, tv=v*4, grid=((tu%1)<.02||(tv%1)<.02), dot=(hash(Math.floor(u*160),Math.floor(v*160))>.55 && ((u*160)%1-.5)**2+((v*160)%1-.5)**2<.08);
    const stain=fbm(u*2,v*2,2,4,NZ2), ring=stain>.6?(stain>.64&&stain<.66?-50:-22):0, n=(hash(u*700,v*700)-.5)*10;
    const k=(grid?-70:0)+(dot?-30:0)+n; o[0]=R+k+ring*.6; o[1]=G+k+ring*.8; o[2]=B+k+ring*1.2; o[3]=grid?0:dot?.3:1;
  }),1.4);
}
export function texGrime(size){
  return toTex(gen(size,(u,v,o)=>{ const n=fbm(u*6,v*6,6)*40, s=fbm(u*30,v*2,30,2,NZ2)>.7?25:0, k=235-n-s+(hash(u*500,v*500)-.5)*14; o[0]=k; o[1]=k; o[2]=k; o[3]=0; }).c,true);
}
export function texMetal(size){
  return pack(gen(size,(u,v,o)=>{
    const br=(hash(Math.floor(v*400),3)-.5)*18, n=fbm(u*4,v*4,4)*30, chip=fbm(u*14,v*14,14,3,NZ2)>.74, rust=fbm(u*5,v*5,5,4,NZ2)>.68;
    const riv=[.06,.94].some(a=>[.05,.5,.95].some(b=>(u-a)**2+(v-b)**2<.00025));
    let r=96+br-n, g=102+br-n, b=108+br-n; if(chip){ r=150; g=150; b=152; } if(rust){ r=110; g=62; b=38; } if(riv){ r+=40; g+=40; b+=40; }
    o[0]=r; o[1]=g; o[2]=b; o[3]=(chip?.6:0)+(riv?2:0)+br/40;
  }),2);
}

// ===== decal (canvas con alpha) =====
function cv(n){ const c=document.createElement('canvas'); c.width=c.height=n; return c; }
function blob(g,x,y,r,rng){ g.beginPath(); const k=10; for(let i=0;i<=k;i++){ const a=i/k*Math.PI*2, rr=r*(.75+rng()*.5); const px=x+Math.cos(a)*rr, py=y+Math.sin(a)*rr; i?g.lineTo(px,py):g.moveTo(px,py); } g.closePath(); g.fill(); }
function shade(g,n,inner,outer){ g.globalCompositeOperation='source-atop'; const gr=g.createRadialGradient(n/2,n/2,n*.05,n/2,n/2,n*.5); gr.addColorStop(0,inner); gr.addColorStop(1,outer); g.fillStyle=gr; g.fillRect(0,0,n,n); g.globalCompositeOperation='source-over'; }
function dtex(c){ const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ANISO; return t; }

export function bloodTex(kind, seed, old){
  const n=256, c=cv(n), g=c.getContext('2d'), r=mulberry32(seed); const col=old?'rgb(50,22,12)':'rgb(74,3,3)';
  g.fillStyle=col; g.strokeStyle=col;
  if(kind==='pool'){
    for(let i=0;i<16;i++){ const a=r()*6.28, d=r()*42; blob(g,128+Math.cos(a)*d,128+Math.sin(a)*d,22+r()*30,r); }
    for(let i=0;i<45;i++){ const a=r()*6.28, d=62+r()*58; g.beginPath(); g.arc(128+Math.cos(a)*d,128+Math.sin(a)*d,1+r()*4.5,0,7); g.fill(); }
    shade(g,n,old?'rgba(62,28,16,1)':'rgba(98,6,5,1)',old?'rgba(26,12,7,1)':'rgba(26,0,0,1)');
  } else if(kind==='trail'){
    let y=128; for(let x=18;x<238;x+=6){ y+=(r()-.5)*5; blob(g,x,y,12+r()*10+(x>200?8:0),r); }
    g.lineCap='round'; for(let k=0;k<6;k++){ g.lineWidth=1+r()*2.5; g.beginPath(); let yy=128+(r()-.5)*30; g.moveTo(10,yy); for(let x=10;x<246;x+=12){ yy+=(r()-.5)*3; g.lineTo(x,yy); } g.stroke(); }
    shade(g,n,'rgba(92,5,4,1)','rgba(30,0,0,1)');
  } else if(kind==='splat'){
    blob(g,128,110,26,r);
    for(let i=0;i<26;i++){ const a=r()*6.28, len=30+r()*80; g.lineWidth=2+r()*5; g.lineCap='round'; g.beginPath(); g.moveTo(128,110); g.lineTo(128+Math.cos(a)*len,110+Math.sin(a)*len*.8); g.stroke(); g.beginPath(); g.arc(128+Math.cos(a)*(len+6),110+Math.sin(a)*(len+6)*.8,2+r()*4,0,7); g.fill(); }
    for(let i=0;i<9;i++){ const x=90+r()*76, y0=110+r()*30, len=40+r()*100; g.lineWidth=2+r()*3; g.beginPath(); g.moveTo(x,y0); g.lineTo(x+(r()-.5)*3,Math.min(250,y0+len)); g.stroke(); g.beginPath(); g.arc(x,Math.min(248,y0+len),2.5+r()*1.5,0,7); g.fill(); }
    shade(g,n,'rgba(96,6,5,1)','rgba(32,0,0,1)');
  } else if(kind==='claw'){
    g.lineCap='round';
    for(let k=0;k<4;k++){ const x0=60+k*34, sk=(r()-.5)*20; g.strokeStyle='rgba(12,8,6,.95)'; g.lineWidth=7-k*.6; g.beginPath(); g.moveTo(x0,30); g.quadraticCurveTo(x0+18+sk,128,x0+8,230-k*12); g.stroke();
      g.strokeStyle='rgba(200,190,170,.35)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(x0+4,34); g.quadraticCurveTo(x0+22+sk,128,x0+12,226-k*12); g.stroke(); }
    g.fillStyle='rgba(90,5,5,.8)'; for(let i=0;i<14;i++){ g.beginPath(); g.arc(60+r()*120,40+r()*180,1+r()*3,0,7); g.fill(); }
  } else if(kind==='growth'){
    for(let i=0;i<10;i++){ g.fillStyle=`rgba(${30+r()*30},${4+r()*6},${6+r()*8},.9)`; blob(g,128+(r()-.5)*90,128+(r()-.5)*90,18+r()*30,r); }
    g.strokeStyle='rgba(70,8,14,.9)'; g.lineCap='round';
    for(let k=0;k<22;k++){ g.lineWidth=1+r()*3; g.beginPath(); let x=128,y=128,a=r()*6.28; g.moveTo(x,y); for(let s=0;s<14;s++){ a+=(r()-.5)*.8; x+=Math.cos(a)*7; y+=Math.sin(a)*7; g.lineTo(x,y); } g.stroke(); }
    shade(g,n,'rgba(60,6,10,1)','rgba(10,2,3,1)');
  } else if(kind==='paper'){
    g.fillStyle='#e9e5da'; g.fillRect(70,40,116,160); g.fillStyle='rgba(60,60,60,.55)';
    for(let y=58;y<190;y+=8) g.fillRect(80,y,70+r()*26,2.2); if(r()<.4){ g.fillStyle='rgba(110,8,8,.8)'; blob(g,90+r()*80,60+r()*120,8+r()*10,r); }
  }
  return dtex(c);
}

// testo su canvas (cartelli, poster, schermo CRT)
export function textCanvas(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ANISO; return { t, c }; }

// ===== SANGUE 2.0: mappa di altezza → colore per spessore + normal map (sangue spesso e lucido) =====
const sm_=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
export function bloodTex2(kind, seed, size, old){
  const r=mulberry32(seed), S=size/256;
  const hc=document.createElement('canvas'); hc.width=hc.height=size; const g=hc.getContext('2d');
  g.fillStyle='#000'; g.fillRect(0,0,size,size); g.globalCompositeOperation='lighter';
  const ell=(x,y,rx,ry,rot,a)=>{ g.save(); g.translate(x*S,y*S); g.rotate(rot); g.scale(1,Math.max(.05,ry/rx)); const gr=g.createRadialGradient(0,0,0,0,0,rx*S); gr.addColorStop(0,`rgba(255,255,255,${a})`); gr.addColorStop(.6,`rgba(255,255,255,${a*.7})`); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.beginPath(); g.arc(0,0,rx*S,0,7); g.fill(); g.restore(); };
  const dot=(x,y,rad,a)=>ell(x,y,rad,rad,0,a);
  if (kind==='pool'){
    for (let i=0;i<24;i++){ const a=r()*6.28, d=Math.pow(r(),.7)*42; dot(128+Math.cos(a)*d,128+Math.sin(a)*d,16+r()*30,.42); }
    for (let k=0;k<5;k++){ const a=r()*6.28, len=35+r()*55, w=7+r()*6; let x=128+Math.cos(a)*30, y=128+Math.sin(a)*30, aa=a; for (let t=0;t<1;t+=.04){ aa+=(r()-.5)*.3; x+=Math.cos(aa)*len*.04; y+=Math.sin(aa)*len*.04; dot(x,y,w*(1-t*.7),.42); } dot(x,y,w*.6,.5); }
    for (let i=0;i<80;i++){ const a=r()*6.28, d=52+Math.pow(r(),.8)*72, s=(1+r()*4)*(1-(d-52)/90); ell(128+Math.cos(a)*d,128+Math.sin(a)*d,s*(1.4+r()),s,a,.85); }
  } else if (kind==='splat'){
    for (let i=0;i<12;i++) dot(128+(r()-.5)*34,108+(r()-.5)*30,12+r()*16,.5);
    for (let i=0;i<110;i++){ const a=r()*6.28, d=18+Math.pow(r(),.65)*105, s=Math.max(.6,(1+r()*4)*(1-d/140)); ell(128+Math.cos(a)*d,108+Math.sin(a)*d*.85,s*(1.3+d/38),s,a,.85); }
    for (let k=0;k<9;k++){ const x=98+r()*60, y0=104+r()*34, len=40+r()*105, w=1.6+r()*2.6; let xx=x; for (let t=0;t<=1;t+=.015){ xx+=(r()-.5)*.5; dot(xx,y0+t*len,w*(1-t*.45),.55); } dot(xx,y0+len+1,w*1.5,.85); }
  } else {
    let y=128; for (let x=6;x<250;x+=2.5){ y+=(r()-.5)*2.2; dot(x,y,9+5*Math.sin(x*.045+seed)+(x<46?9:0)*(1-x/46),.3); }
    for (let k=0;k<6;k++){ let yy=128+(r()-.5)*26; const a=.35+r()*.3; for (let x=8;x<248;x+=1.6){ yy+=(r()-.5)*.7; dot(x,yy,1.4+r()*.6,a); } }
    for (let i=0;i<50;i++){ const x=r()*256, yy=128+(r()-.5)*80; ell(x,yy,2+r()*3,1+r()*1.6,r()*6,.75); }
  }
  g.globalCompositeOperation='source-over';
  const hd=g.getImageData(0,0,size,size).data, N=size*size, H=new Float32Array(N);
  for (let i=0;i<N;i++) H[i]=Math.min(1,hd[i*4]/255);
  const c=document.createElement('canvas'); c.width=c.height=size; const cg=c.getContext('2d'), img=cg.createImageData(size,size), d=img.data;
  for (let yy=0;yy<size;yy++) for (let xx=0;xx<size;xx++){
    const i=yy*size+xx, h=H[i], a=sm_(.1,.19,h); if (a<=0) continue;
    const th=sm_(.19,.9,h), ring=sm_(.1,.16,h)*(1-sm_(.16,.3,h)), n=fbm(xx/size*7,yy/size*7,7,3)-.5, sp=(hash(xx,yy)-.5)*.08;
    let R,G_,B; if (old){ R=lerp(86,38,th); G_=lerp(40,17,th); B=lerp(24,10,th); } else { R=lerp(150,58,th); G_=lerp(12,2,th); B=lerp(10,3,th); }
    const k=1-.42*ring+n*.3+sp; d[i*4]=R*k; d[i*4+1]=G_*k; d[i*4+2]=B*k; d[i*4+3]=a*255;
    H[i]=sm_(.08,.95,h);
  }
  cg.putImageData(img,0,0);
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=ANISO;
  const normal=new THREE.CanvasTexture(normalMap(H,size,old?2.5:6)); normal.anisotropy=ANISO;
  return { map, normal };
}
// pelle della creatura: nera, umida, venata
export function texSkin(size){
  return pack(gen(size,(u,v,o)=>{ const n=fbm(u*8,v*8,8,5), vein=Math.abs(fbm(u*3,v*3,3,5,NZ2)-.5), vv=vein<.025?1-vein/.025:0, k=26+n*30;
    o[0]=k*.85+vv*40; o[1]=k*.5; o[2]=k*.5+vv*6; o[3]=n*1.2+vv*.8; }),3);
}

// =====================================================================
// ===================== CHECK-OUT: villa e Signora =====================
// =====================================================================

// carta da parati damascata, ingiallita, con macchie d'umidità, giunture e strappi
export function texDamask(base, pat, seed, size=512){
  const r=mulberry32(seed), c=cv(size), g=c.getContext('2d'), S=size/512;
  g.fillStyle=base; g.fillRect(0,0,size,size);
  // motivo: 2x2 medaglioni per tessera
  const motif=(cx,cy,sc)=>{ g.save(); g.translate(cx,cy); g.scale(sc,sc); g.fillStyle=pat; g.strokeStyle=pat; g.lineWidth=3;
    for (let s=-1;s<=1;s+=2){ g.save(); g.scale(s,1);
      g.beginPath(); g.moveTo(0,-95); g.bezierCurveTo(40,-80,55,-40,25,-10); g.bezierCurveTo(60,0,70,40,30,60); g.bezierCurveTo(45,80,20,100,0,110); g.lineTo(0,90); g.bezierCurveTo(12,75,22,60,10,48); g.bezierCurveTo(40,30,38,8,8,0); g.bezierCurveTo(30,-30,22,-60,0,-70); g.closePath(); g.fill();
      for (let k=0;k<3;k++){ g.beginPath(); g.ellipse(48+k*6,-50+k*45,10,22,.5+k*.3,0,7); g.fill(); }
      g.beginPath(); g.arc(70,0,6,0,7); g.fill(); g.beginPath(); g.moveTo(30,-95); g.quadraticCurveTo(80,-60,70,-20); g.stroke();
      g.restore(); }
    g.beginPath(); g.ellipse(0,10,9,16,0,0,7); g.fill(); g.restore(); };
  const tile=256*S;
  for (let y=0;y<2;y++) for (let x=0;x<2;x++){ motif(x*tile+tile/2,y*tile+tile/2,S*1.05); motif(x*tile,y*tile,S*.55); motif(x*tile+tile,y*tile,S*.55); motif(x*tile,y*tile+tile,S*.55); motif(x*tile+tile,y*tile+tile,S*.55); }
  // righe sottili verticali
  g.globalAlpha=.08; g.fillStyle='#000'; for (let x=0;x<size;x+=12*S) g.fillRect(x,0,1.5*S,size); g.globalAlpha=1;
  // ingiallimento e umidità (fbm), macchie d'acqua che colano dall'alto
  const img=g.getImageData(0,0,size,size), d=img.data;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++){ const i=(y*size+x)*4, u=x/size, v=y/size;
    const n=fbm(u*5,v*5,5,4), w=fbm(u*2.5+seed*.1,v*1.2,2.5,4,NZ2), stain=Math.max(0,(w-.55)*3.2)*(.6+.4*v), dark=.78+n*.32-stain*.4;
    d[i]=d[i]*dark+stain*18; d[i+1]=d[i+1]*dark+stain*12; d[i+2]=d[i+2]*dark*.92; }
  g.putImageData(img,0,0);
  // colature
  for (let k=0;k<5;k++){ const x=r()*size, len=(.2+r()*.6)*size, w=(4+r()*10)*S; const gr=g.createLinearGradient(0,0,0,len); gr.addColorStop(0,'rgba(60,40,20,.28)'); gr.addColorStop(1,'rgba(60,40,20,0)'); g.fillStyle=gr; g.fillRect(x,0,w,len); }
  // giuntura dei teli
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(size-2*S,0,2*S,size); g.fillStyle='rgba(255,240,200,.08)'; g.fillRect(0,0,1.5*S,size);
  return dtex(c);
}

// pelle della Signora: grigio cenere-verdastro, vene violacee, chiazze
export function texSignoraSkin(size=512){
  const c=cv(size), g=c.getContext('2d'), img=g.createImageData(size,size), d=img.data;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++){ const u=x/size, v=y/size, i=(y*size+x)*4;
    const n=fbm(u*6,v*6,6,5), m=fbm(u*2,v*2,2,4,NZ2), vein=Math.abs(fbm(u*4,v*4,4,5,NZ2)-.5), vv=vein<.018?1-vein/.018:0;
    const b=150+n*55-m*40; d[i]=b*.86-vv*40+ (m>.62?(m-.62)*120:0); d[i+1]=b*.9-vv*55; d[i+2]=b*.84+vv*10; d[i+3]=255; }
  g.putImageData(img,0,0); return dtex(wrapRep(c));
}
// vestito nero-bordeaux consumato
export function texDress(size=512){
  const c=cv(size), g=c.getContext('2d'), img=g.createImageData(size,size), d=img.data;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++){ const u=x/size, v=y/size, i=(y*size+x)*4;
    const n=fbm(u*16,v*3,16,4), weave=(Math.sin(x*1.9)*Math.sin(y*1.7))*.04, m=fbm(u*3,v*3,3,4,NZ2);
    const k=.55+n*.6+weave; d[i]=48*k+(m>.6?(m-.6)*90:0); d[i+1]=14*k; d[i+2]=18*k; d[i+3]=255; }
  g.putImageData(img,0,0); return dtex(wrapRep(c));
}
// grembiule: tela panna incrostata, sangue che sale dal basso e strisciate di mani
export function texApron(seed=7, size=512){
  const r=mulberry32(seed), c=cv(size), g=c.getContext('2d'), img=g.createImageData(size,size), d=img.data;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++){ const u=x/size, v=y/size, i=(y*size+x)*4;
    const n=fbm(u*8,v*8,8,4), soak=Math.max(0, v*1.25-.35+(fbm(u*3,v*2,3,4,NZ2)-.5)*.9), s=clamp(soak,0,1);
    const R=lerp(205,92,s)*(.82+n*.3), G=lerp(196,8,s)*(.82+n*.3), B=lerp(170,6,s)*(.82+n*.3);
    d[i]=R; d[i+1]=G; d[i+2]=B; d[i+3]=255; }
  g.putImageData(img,0,0);
  g.lineCap='round';
  for (let k=0;k<7;k++){ const x=(.15+r()*.7)*size, y=(.15+r()*.45)*size; g.strokeStyle=`rgba(${70+r()*40},4,4,${.45+r()*.4})`;
    for (let f=0;f<4;f++){ g.lineWidth=(6+r()*4)*size/512; g.beginPath(); g.moveTo(x+f*12*size/512,y); g.lineTo(x+f*12*size/512+(r()-.5)*20,y+(40+r()*80)*size/512); g.stroke(); } }
  for (let k=0;k<60;k++){ g.fillStyle=`rgba(80,4,4,${r()*.8})`; g.beginPath(); g.arc(r()*size,r()*size*.7,(1+r()*5)*size/512,0,7); g.fill(); }
  return dtex(c);
}
// impronta di scarpa insanguinata
export function texFootprint(seed=3){
  const r=mulberry32(seed), n=128, c=cv(n), g=c.getContext('2d');
  g.fillStyle='rgba(90,6,5,.92)';
  g.beginPath(); g.ellipse(64,40,20,30,0,0,7); g.fill(); g.beginPath(); g.ellipse(64,98,16,20,0,0,7); g.fill();
  g.globalCompositeOperation='destination-out'; g.fillStyle='rgba(0,0,0,.75)';
  for (let y=14;y<70;y+=7){ g.fillRect(40,y,48,2.5); } for (let y=84;y<116;y+=6){ g.fillRect(44,y,40,2); }
  for (let i=0;i<120;i++){ g.globalAlpha=r()*.6; g.fillRect(r()*n,r()*n,2+r()*4,2+r()*4); }
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
  return dtex(c);
}
// impronta di mano / strisciata sul muro
export function texHand(seed=5){
  const r=mulberry32(seed), n=256, c=cv(n), g=c.getContext('2d'); g.fillStyle='rgba(110,6,5,.95)';
  g.beginPath(); g.ellipse(128,150,42,48,0,0,7); g.fill();
  const F=[[-38,-6,-.5,50],[-16,-48,-.15,62],[6,-56,0,66],[28,-48,.15,60],[44,-20,.45,44]];
  for (const [dx,dy,a,l] of F){ g.save(); g.translate(128+dx,130+dy); g.rotate(a); g.beginPath(); g.ellipse(0,-l/2,10,l/2,0,0,7); g.fill(); g.restore(); }
  for (let k=0;k<5;k++){ const x=100+r()*60; g.fillRect(x,180,3+r()*3,40+r()*60); }
  return dtex(c);
}
// "cookie" della torcia: anello caldo, imperfezioni
export function texCookie(){
  const n=256, c=cv(n), g=c.getContext('2d'); const gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,'#fff'); gr.addColorStop(.3,'#ece8e0'); gr.addColorStop(.5,'#b9b4aa'); gr.addColorStop(.62,'#8a857c'); gr.addColorStop(.8,'#2a2824'); gr.addColorStop(1,'#000');
  g.fillStyle=gr; g.fillRect(0,0,n,n);
  g.globalAlpha=.08; for (let i=0;i<40;i++){ g.fillStyle=i%2?'#000':'#fff'; g.beginPath(); g.arc(128+(Math.random()-.5)*120,128+(Math.random()-.5)*120,4+Math.random()*20,0,7); g.fill(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
// vetro con pioggia (colature) — si anima con l'offset
export function texRain(){
  const n=256, c=cv(n), g=c.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,n,n);
  for (let i=0;i<70;i++){ const x=Math.random()*n, y=Math.random()*n, l=6+Math.random()*40; const gr=g.createLinearGradient(0,y,0,y+l); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(255,255,255,.55)'); g.fillStyle=gr; g.fillRect(x,y,1.2,l); g.fillStyle='rgba(255,255,255,.7)'; g.beginPath(); g.arc(x+.6,y+l,1.6,0,7); g.fill(); }
  for (let i=0;i<200;i++){ g.fillStyle=`rgba(255,255,255,${Math.random()*.35})`; g.beginPath(); g.arc(Math.random()*n,Math.random()*n,Math.random()*1.4,0,7); g.fill(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
}
// lenzuola sporche di sangue
export function texSheets(seed, bloody, size=256){
  const r=mulberry32(seed), c=cv(size), g=c.getContext('2d'); g.fillStyle='#d9d4c8'; g.fillRect(0,0,size,size);
  g.globalAlpha=.12; for (let i=0;i<30;i++){ g.strokeStyle=r()<.5?'#777':'#fff'; g.lineWidth=2+r()*6; g.beginPath(); g.moveTo(r()*size,r()*size); g.quadraticCurveTo(r()*size,r()*size,r()*size,r()*size); g.stroke(); } g.globalAlpha=1;
  if (bloody){ for (let k=0;k<4;k++){ const x=r()*size, y=r()*size, R=20+r()*60; const gr=g.createRadialGradient(x,y,0,x,y,R); gr.addColorStop(0,'rgba(90,4,4,.95)'); gr.addColorStop(.7,'rgba(120,10,8,.7)'); gr.addColorStop(1,'rgba(120,10,8,0)'); g.fillStyle=gr; g.beginPath(); g.ellipse(x,y,R,R*(.5+r()*.6),r()*3,0,7); g.fill(); } }
  return dtex(c);
}
function wrapRep(c){ return c; }
// scrittura col rossetto sullo specchio
export function texLipstick(text){
  const c=document.createElement('canvas'); c.width=512; c.height=256; const g=c.getContext('2d');
  g.font='bold 120px "Special Elite", serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round';
  g.strokeStyle='rgba(170,10,30,.9)'; g.lineWidth=10; g.strokeText(text,256,128); g.fillStyle='rgba(200,20,40,.55)'; g.fillText(text,256,128);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
