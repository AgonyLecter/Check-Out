// CASA DI ZUCCHERO — post-processing in un solo passaggio (economico sui telefoni):
// grana da pellicola, vignetta che pulsa col battito, aberrazione cromatica e distorsione con la paura,
// sangue sullo schermo che cola, desaturazione quando trattieni il fiato, lampi.
// Risoluzione adattiva: se il telefono arranca la scena si disegna più piccola, poi risale.
import * as THREE from 'three';

let R, rt, quad, pScene, pCam;
export const FX = { fear: 0, pulse: 0, blood: 0, bloodT: 0, hurt: 0, breath: 0, flash: 0, grain: 1, scale: 1, auto: true, minS: .45, maxS: 1, dark: 0, shake: 0, glitch: 0 };

function bloodTex() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const blob = (cx, cy, r) => { x.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2, rr = r * rnd(.65, 1.2); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
  // schizzi sui bordi (il centro resta leggibile)
  for (let i = 0; i < 26; i++) {
    const edge = Math.random(), cx = edge < .5 ? (Math.random() < .5 ? rnd(0, W * .22) : rnd(W * .78, W)) : rnd(0, W), cy = edge < .5 ? rnd(0, H) : (Math.random() < .6 ? rnd(0, H * .25) : rnd(H * .8, H));
    x.fillStyle = `rgba(${rnd(90, 150) | 0},0,0,${rnd(.7, .95)})`; blob(cx, cy, rnd(10, 46));
    for (let k = 0; k < 14; k++) { const a = rnd(0, 6.3), d = rnd(20, 70); x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(1, 5), 0, 7); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// colature: canale R = lunghezza della goccia per colonna, G = velocità
function dripTex() {
  const W = 128, c = document.createElement('canvas'); c.width = W; c.height = 1; const x = c.getContext('2d'), d = x.createImageData(W, 1);
  for (let i = 0; i < W; i++) { const on = Math.random() < .45; d.data[i * 4] = on ? 80 + Math.random() * 175 : 0; d.data[i * 4 + 1] = 60 + Math.random() * 195; d.data[i * 4 + 2] = Math.random() * 255; d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; return t;
}

export function fxInit(renderer) {
  R = renderer; R.autoClear = false;
  rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, samples: 0 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tD: { value: rt.texture }, tB: { value: bloodTex() }, tDr: { value: dripTex() }, uT: { value: 0 }, uFear: { value: 0 }, uPulse: { value: 0 },
      uBlood: { value: 0 }, uBT: { value: 0 }, uHurt: { value: 0 }, uBreath: { value: 0 }, uFlash: { value: 0 }, uGrain: { value: 1 }, uAsp: { value: 2 }, uDark: { value: 0 }, uGl: { value: 0 }
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `precision mediump float; varying vec2 vUv;
      uniform sampler2D tD, tB, tDr; uniform float uT, uFear, uPulse, uBlood, uBT, uHurt, uBreath, uFlash, uGrain, uAsp, uDark, uGl;
      float h(vec2 p){ p = mod(p, 512.); return fract(sin(dot(p, vec2(.12989,.78233))) * 437.585); }
      void main(){
        vec2 c = vUv - .5;
        float r2 = dot(c * vec2(uAsp, 1.), c * vec2(uAsp, 1.)) / (uAsp * uAsp * .25 + .25);
        vec2 uv = .5 + c * (1. - uFear * .045 * r2);                 // leggero effetto "barile" con la paura
        // disturbo quando appare: righe che slittano
        // (valori sempre piccoli: sui telefoni la precisione è bassa e un numero enorme diventa NaN)
        float band = 0.;
        if (uGl > .001) { float tq = floor(fract(uT * .37) * 97.); band = step(.82, h(vec2(floor(vUv.y * 38.), tq))); uv.x += (h(vec2(floor(vUv.y * 90.), tq + 3.)) - .5) * .05 * uGl * band; }
        float ab = (.0012 + uFear * .0055 + uHurt * .006) * r2;
        vec3 col = vec3(texture2D(tD, uv + c * ab).r, texture2D(tD, uv).g, texture2D(tD, uv - c * ab).b);
        float l = dot(col, vec3(.299, .587, .114));
        col = mix(col, vec3(l), uBreath * .65 + uFear * .15);         // desatura
        // tono da incubo: ombre fredde e verdastre, luci color candela, contrasto
        col = mix(col, vec3(l) * vec3(.86, .95, .92), .28);
        col = pow(clamp(col, 0., 4.), vec3(1.12)) * 1.12;
        col += vec3(.012, .016, .02) * (1. - l * 3.);
        if (uGl > .001) col = mix(col, vec3(h(vUv * 7. + fract(uT)) * .5), uGl * band * .5);
        col *= 1. - uDark;
        float vig = smoothstep(1.25, .35 - uPulse * .12 - uBreath * .2, r2 * (1. + uFear * .5 + uBreath * .6));
        col *= mix(.18, 1., vig);
        col += vec3(.35, 0., 0.) * uHurt * (1. - vig * .7);
        // sangue sullo schermo + colature
        vec4 b = texture2D(tB, vUv);
        vec4 dr = texture2D(tDr, vec2(vUv.x * 1.7, .5));
        float len = dr.r * min(1., uBT * (.25 + dr.g)) * 1.1;
        float drip = step(.001, dr.r) * step(1. - len, vUv.y) * smoothstep(.006, .0, abs(fract(vUv.x * 1.7 * 128.) - .5) - .18);
        float ba = clamp(b.a + drip * .9, 0., 1.) * uBlood;
        col = mix(col, b.rgb * .9 + vec3(.06, 0., 0.) * drip, ba);
        // grana viva
        float g = h(vUv * vec2(913., 457.) + fract(uT * 7.13)) - .5;
        col += g * (.022 + uFear * .035) * uGrain;
        col += uFlash;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false
  });
  pScene = new THREE.Scene(); pCam = new THREE.Camera();
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; pScene.add(quad);
  FX.mat = mat;
}

let W = 0, Hh = 0, base = 1, acc = 0, n = 0, coolT = 0;
export function fxResize(w, h, pixelRatio) { W = w; Hh = h; base = pixelRatio; apply(); }
function apply() {
  const s = base * FX.scale, w = Math.max(64, Math.round(W * s)), h = Math.max(36, Math.round(Hh * s));
  rt.setSize(w, h); R.setPixelRatio(1); R.setSize(W, Hh, false);
  FX.mat.uniforms.uAsp.value = W / Hh;
}
// risoluzione adattiva: guarda la media del tempo per fotogramma
function adapt(dt) {
  if (!FX.auto) return;
  acc += dt; n++; coolT -= dt;
  if (acc < 1.2 || coolT > 0) return;
  const avg = acc / n; acc = 0; n = 0;
  let ns = FX.scale;
  if (avg > 1 / 38) ns -= .1; else if (avg > 1 / 50) ns -= .05; else if (avg < 1 / 58) ns += .05;
  ns = Math.max(FX.minS, Math.min(FX.maxS, ns));
  if (ns !== FX.scale) { FX.scale = ns; apply(); coolT = 1.5; }
}

export function fxRender(scene, cam, vmScene, vmCam, dt) {
  adapt(dt);
  const u = FX.mat.uniforms;
  FX.bloodT += dt; FX.blood = Math.max(0, FX.blood - dt * .07); FX.hurt = Math.max(0, FX.hurt - dt * 1.2); FX.flash = Math.max(0, FX.flash - dt * 3);
  u.uT.value += dt; u.uFear.value += (FX.fear - u.uFear.value) * Math.min(1, dt * 3); u.uPulse.value = FX.pulse;
  u.uBlood.value = Math.min(1, FX.blood); u.uBT.value = FX.bloodT; u.uHurt.value = FX.hurt; u.uFlash.value = FX.flash;
  u.uBreath.value += (FX.breath - u.uBreath.value) * Math.min(1, dt * 4); u.uGrain.value = FX.grain; u.uDark.value = FX.dark; FX.glitch = Math.max(0, FX.glitch - dt * 1.5); u.uGl.value = Math.min(1, FX.glitch);
  R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
  if (vmScene) { R.clearDepth(); R.render(vmScene, vmCam); }
  R.setRenderTarget(null); R.clear(); R.render(pScene, pCam);
}
export function bloodSplash(a = 1) { FX.blood = Math.min(1.4, FX.blood + a); FX.bloodT = 0; }
