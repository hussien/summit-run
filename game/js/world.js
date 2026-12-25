// Old Oak Forest at dawn: land, trees, plants, water, light and everything on the course.
import * as THREE from 'three';
import * as C from './course.js';
import { loft } from './animals.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), col = h => new THREE.Color(h);
const FOG = '#c9cfb8', SUN = V(-0.55, 0.42, -0.72).normalize();
export const wind = { value: 0 };

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function leaves(tones, size, count, seed, needle) {
  const r = C.rng(seed);
  return canvas(256, 256, (g, w) => {
    for (let i = 0; i < count; i++) {
      const a = r() * 7, d = Math.sqrt(r()) * w * 0.4, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, s = size * (0.7 + r() * 0.6);
      g.save(); g.translate(x, y); g.rotate(needle ? (r() - 0.5) * 1.2 : r() * 7); g.fillStyle = tones[Math.floor(r() * tones.length)];
      g.beginPath(); if (needle) { g.ellipse(0, 0, s * 0.16, s, 0, 0, 7); } else { g.moveTo(0, -s); g.quadraticCurveTo(s * 0.75, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.75, -s * 0.2, 0, -s); } g.fill();
      g.strokeStyle = 'rgba(255,255,220,.16)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); g.restore();
    }
  });
}
function grain(seed, base, dots) { const r = C.rng(seed); const t = canvas(512, 512, (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); for (const [n, c, a, b] of dots) for (let i = 0; i < n; i++) { g.fillStyle = c; const x = r() * w, y = r() * w, s = a + r() * (b - a), q = r() * 3; for (const ox of [0, -w, w]) for (const oy of [0, -w, w]) if (x + ox > -b && x + ox < w + b && y + oy > -b && y + oy < w + b) { g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.55, q, 0, 7); g.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// Themes: colours of the sky, light and haze, and how strongly the land and leaves are tinted.
export const THEMES = {
  green:  { name: 'Forest green', fog: '#c9cfb8', lo: [.86, .64, .40], mid: [.30, .50, .68], hi: [.10, .28, .54], cloud: [.92, .86, .80], sun: '#ffd6a0', sunI: 4.2, sky: '#d8e6ee', earth: '#7d7448', skyI: 2.5, tint: '#ffffff', amt: 0, path: 0, far: '#ffffff', mote: '#ffeec2', chips: ['#4d7a34', '#c9cfb8', '#ffc65c'] },
  white:  { name: 'Snow white', fog: '#e6edf2', lo: [.84, .87, .90], mid: [.60, .74, .86], hi: [.26, .46, .70], cloud: [.96, .97, 1], sun: '#fff0da', sunI: 3.3, sky: '#e8f2ff', earth: '#aebccb', skyI: 2.2, tint: '#f4f9ff', amt: .92, path: .35, far: '#ffffff', mote: '#ffffff', chips: ['#ffffff', '#cfe0ec', '#2f77b4'] },
  sky:    { name: 'Blue sky', fog: '#b4daf0', lo: [.50, .76, .92], mid: [.13, .46, .86], hi: [.03, .20, .62], cloud: [1, 1, 1], sun: '#fff4dc', sunI: 4.8, sky: '#cfe9ff', earth: '#7f8f5a', skyI: 2.6, tint: '#9fe0a0', amt: .12, path: 0, far: '#dff1ff', mote: '#ffffff', chips: ['#2f8fdc', '#b4daf0', '#ffd95c'] },
  sunset: { name: 'Sunset', fog: '#dd9c7e', lo: [1, .36, .13], mid: [.62, .22, .24], hi: [.13, .08, .26], cloud: [1, .55, .42], sun: '#ffa468', sunI: 4.3, sky: '#f2cfd0', earth: '#6e5258', skyI: 2.0, tint: '#ffb27a', amt: .16, path: .2, far: '#ffb9a0', mote: '#ffc48a', chips: ['#8a3550', '#dd9c7e', '#ff9d5c'] },
  night:  { name: 'Moonlit night', fog: '#22334f', lo: [.07, .12, .24], mid: [.025, .05, .13], hi: [.006, .012, .05], cloud: [.12, .16, .26], sun: '#a8c4ff', sunI: 2.9, sky: '#93aee6', earth: '#34405c', skyI: 2.5, tint: '#7fa4e8', amt: .35, path: .6, far: '#3a4c70', mote: '#c8f08a', chips: ['#121c38', '#4a6494', '#a9c0ff'] },
};
const TINT = { uT: { value: new THREE.Color('#ffffff') }, uA: { value: 0 }, uP: { value: 0 } };
function tinted(s, k = 1) { Object.assign(s.uniforms, TINT); s.fragmentShader = 'uniform vec3 uT; uniform float uA,uP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q=diffuseColor.rgb; float l=dot(q,vec3(.3,.6,.1)),g=smoothstep(-.05,.04,q.g-q.r); diffuseColor.rgb=mix(q,uT*(.34+1.5*l),uA*mix(uP,1.,g)*${k.toFixed(2)}); }`); }

// Anything right in front of the camera thins out, so it never blocks the view.
function thin(s) { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
  float nd=length(vViewPosition); if(nd<7. && fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>smoothstep(3.2,7.,nd)) discard;`); }
// Leaves and grass sway in the wind.
function sway(mat, amount, high) {
  mat.onBeforeCompile = s => {
    s.uniforms.uW = wind;
    s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip=vec3(instanceMatrix[3]);
      #else
        vec3 ip=vec3(modelMatrix[3]);
      #endif
      float bend=${amount.toFixed(3)}*smoothstep(0.,${high.toFixed(1)},position.y);
      transformed.x+=sin(uW*1.3+ip.x*.4+ip.z*.3+position.y*.6)*bend; transformed.z+=cos(uW*1.7+ip.x*.3+position.x)*bend*.6;`);
  };
  const vary = mat.onBeforeCompile; mat.onBeforeCompile = s => { vary(s); thin(s); tinted(s, 0.72); };
  mat.customProgramCacheKey = () => 'sway' + amount + high;
  return mat;
}
function merge(list) {
  const out = { position: [], normal: [], uv: [], color: [] }, idx = []; let o = 0;
  for (const g of list) { const n = g.attributes.position.count; for (const k in out) { const a = g.attributes[k]; if (a) for (const v of a.array) out[k].push(v); else for (let i = 0; i < n * (k === 'uv' ? 2 : 3); i++) out[k].push(k === 'color' ? 1 : 0); } const ix = g.index ? g.index.array : [...Array(n).keys()]; for (const i of ix) idx.push(i + o); o += n; }
  const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3)); g.setIndex(idx); return g;
}
const barkTint = (a, b) => { const p = col(a), q = col(b), o = new THREE.Color(); return (x, y, z) => o.copy(p).lerp(q, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9 + y * 1.4)).offsetHSL(0, 0, Math.sin(y * 9 + x * 13) * 0.025); };
const trunk = (h, r, a, b, lean = 0, seg = 8) => loft([{ p: [0, -0.6, 0], r: [r * 1.9, r * 1.9] }, { p: [0, 0.25, 0], r: [r * 1.35, r * 1.35] }, { p: [lean * 0.3, h * 0.35, 0], r: [r * 0.95, r * 0.95] }, { p: [lean, h, lean * 0.4], r: [r * 0.42, r * 0.42] }], barkTint(a, b), seg, 2);
// A crown of leaf cards. Normals point away from the middle, so light falls on it softly like on a real tree.
function crown(blobs, cards, size, seed, tilt = 1) {
  const r = C.rng(seed), pos = [], nor = [], uv = [], colr = [], idx = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(), total = blobs.reduce((n, b) => n + b[3], 0);
  let k = 0;
  for (const [bx, by, bz, br, flatY = 0.8] of blobs) for (let i = 0; i < Math.round(cards * br / total); i++) {
    const a = r() * 6.283, z = r() * 2 - 1, m = Math.sqrt(1 - z * z), d = br * (0.62 + r() * 0.4), dir = V(Math.cos(a) * m, z * flatY, Math.sin(a) * m), c = dir.clone().multiplyScalar(d).add(V(bx, by, bz));
    e.set((r() - 0.5) * 2.2 * tilt, r() * 6.283, (r() - 0.5) * 2 * tilt); q.setFromEuler(e); const s = size * (0.75 + r() * 0.5), shade = 0.62 + 0.38 * THREE.MathUtils.clamp((dir.y + 0.7) / 1.4, 0, 1) + (r() - 0.5) * 0.12, n = dir.clone().add(V(0, 0.35, 0)).normalize();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * s, y * s, 0).applyQuaternion(q).add(c); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((x + 1) / 2, (y + 1) / 2); colr.push(shade, shade, shade); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); return g;
}
function rockGeo(seed, tone, fine = 2) { const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, c = [], a = col(tone), m = col('#5f7a3a'), o = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.2 * Math.sin(x * 3 + seed) * Math.cos(z * 2.6 + seed * 2) + 0.1 * Math.sin(y * 5 + seed); p.setXYZ(i, x * k, y * k * 0.72, z * k); o.copy(a).lerp(m, THREE.MathUtils.smoothstep(y + 0.2 * Math.sin(x * 6), 0.35, 0.8) * 0.8).offsetHSL(0, 0, Math.sin(x * 11 + z * 7) * 0.03); c.push(o.r, o.g, o.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }

export function makeWorld(scene0, race) {
  const scene = new THREE.Group(), L = C.S, place0 = C.scene; scene0.add(scene); // everything of this place, so it can be taken away in one go
  const world = new THREE.Group(); scene.add(world);
  const r = C.rng(5), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V(), UP = V(0, 1, 0), tintc = new THREE.Color();
  scene0.fog = new THREE.Fog(FOG, 38, 230);

  const SKY = Object.fromEntries(['cLo', 'cMid', 'cHi', 'cCl', 'cSun'].map(k => [k, { value: new THREE.Color() }]));
  // sky with a low sun
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, t: wind, ...SKY }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 cSun,sun,cLo,cMid,cHi,cCl; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(cLo,cMid,smoothstep(0.,.22,y)); c=mix(c,cHi,smoothstep(.2,.85,y)); float s=max(dot(v,sun),0.);
      vec2 q=v.xz/(max(v.y,0.)+.34)*2.2+t*.006; float k=n(q)*.55+n(q*2.3)*.3+n(q*5.)*.15; c=mix(c,cCl,smoothstep(.55,.85,k)*.45*smoothstep(.04,.3,y));
      c+=cSun*(pow(s,7.)*.32+pow(s,90.)*.55+pow(s,1600.)*3.); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -10; scene.add(sky);

  const hemi = new THREE.HemisphereLight('#d8e6ee', '#7d7448', 2.5), sun = new THREE.DirectionalLight('#ffd6a0', 4.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(hemi, sun, sun.target);

  // the mountain far away, where the race will end
  const far = new THREE.Group(); scene.add(far);
  for (const [dist, high, base, tone, snow, seed] of [[455, 150, -20, '#8ea3ad', 0.5, 3], [400, 78, -20, '#7f9688', 2, 9], [345, 44, -16, '#6d8870', 2, 14]]) {
    const pos = [], cl = [], ix = [], N = 180, a = col(tone), w = col('#c9d6df'), f = col(FOG), o = new THREE.Color();
    for (let i = 0; i <= N; i++) { const t = i / N * 6.283; const prof = q => high * ((dist > 450 ? 0.1 : 0.35) + (Math.exp(-Math.pow((q - 4.45) / 0.42, 2)) * (dist > 450 ? 0.95 : 0.2)) + (dist > 450 ? 0.5 : 1) * (0.22 * Math.sin(q * 5 + seed) + 0.16 * Math.sin(q * 13 + seed * 2) + 0.09 * Math.sin(q * 31 + seed))), y = prof(t), lit = Math.tanh((prof(t + 0.02) - prof(t - 0.02)) / 7);
      for (let k = 0; k <= 5; k++) { const h = k / 5; pos.push(Math.cos(t) * dist, base + (y - base) * h, Math.sin(t) * dist); o.copy(f).lerp(a, 0.25 + h * 0.6); if (base + (y - base) * h > high * snow + 9 * Math.sin(i * 1.7)) o.lerp(w, 0.8); o.multiplyScalar(0.94 + 0.09 * lit); cl.push(o.r, o.g, o.b); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const q = i * 6 + k; ix.push(q, q + 1, q + 6, q + 1, q + 7, q + 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = -9 + (455 - dist) / 100; far.add(m);
  }

  // land, in 100 m pieces
  const soil = grain(3, '#d8d5cb', [[900, 'rgba(90,80,60,.16)', 3, 12], [1500, 'rgba(255,255,245,.3)', 1, 4], [1300, 'rgba(60,50,35,.25)', 1, 3.5], [500, 'rgba(130,120,80,.2)', 4, 14]]);
  const landMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: soil }); landMat.onBeforeCompile = s => tinted(s); landMat.customProgramCacheKey = () => 'land';
  const cols = []; for (let i = 0; i <= 58; i++) { const t = i / 29 - 1; cols.push(Math.sign(t) * (Math.abs(t) * 17 + Math.pow(Math.abs(t), 3) * 63)); } cols.unshift(-260, -150); cols.push(150, 260);
  const cGrass = col(L.grass), cGrass2 = col(L.grass2), cPath = col(L.path), cPath2 = col(L.path2), cMud = col('#3f2d1e'), cIce = col('#a9cfe4'), cRock = col(L.rock), cSand = col('#b9a67d');
  const chunks = [];
  for (let c0 = -60; c0 < 1190; c0 += 50) {
    const pos = [], cl = [], uv = [], ix = [], W = cols.length, rows = [C.STREAM.a, C.GAP.a].some(e => e > c0 - 20 && e < c0 + 55) ? 60 : 24;
    for (let i = 0; i <= rows; i++) { const s = c0 + i * 50 / rows; for (const u of cols) {
      const y = C.ground(s, u) + C.beyond(s, u); pos.push(C.centre(s) + u, y, -s); uv.push((C.centre(s) + u) / 5, s / 5);
      const n = 0.5 + 0.5 * Math.sin(s * 0.31 + Math.sin(u * 0.5) * 2) * Math.cos(u * 0.42 + s * 0.13); tintc.copy(cGrass).lerp(cGrass2, n);
      tintc.lerp(cSand, 0.75 * (1 - THREE.MathUtils.smoothstep(Math.hypot(s - 366, u - 40), 9, 12.5)));
      const wide = 6.6 + 1.5 * Math.sin(s * 0.17) + Math.sin(s * 0.53), pth = 1 - THREE.MathUtils.smoothstep(Math.abs(u), wide - 2, wide + 1.4), side = u > 0 && ((s > 508 && s < 530) || (s > 597 && s < 616)) ? 1 - THREE.MathUtils.smoothstep(Math.abs(u - 11), 3, 7) : u > 0 && s > 525 && s < 602 ? 1 - THREE.MathUtils.smoothstep(Math.abs(u - 15), 2.2, 3.4) : 0;
      tintc.lerp(n > 0.5 ? cPath2 : cPath, Math.max(pth, side) * 0.9);
      const cut = C.land(s, u) - C.ground(s, u); if (cut > 0.4) tintc.lerp(cRock, Math.min(1, cut / 2)).multiplyScalar(1 - Math.min(0.55, cut / 26));
      if (place0 !== 'forest' && Math.abs(u) > 11) { const k = THREE.MathUtils.smoothstep(C.steep(s, u), 0.55, 1.1); if (k) tintc.lerp(cRock, k).offsetHSL(0, 0, k * 0.045 * Math.sin(y * 1.5 + Math.sin(s * 0.2)) + k * 0.02 * Math.sin(y * 4.1)); if (L.water !== undefined && u < 0) tintc.lerp(cSand, (1 - THREE.MathUtils.smoothstep(y, L.water + 0.2, L.water + 1.3)) * 0.8); }
      if (L.ford !== undefined && s > C.FORD.a && s < C.FORD.b && Math.abs(u) < 60) tintc.lerp(cSand, 0.85 * (1 - THREE.MathUtils.smoothstep(y, L.ford + 0.1, L.ford + 1.6))).multiplyScalar(1 - 0.35 * (1 - THREE.MathUtils.smoothstep(y, L.ford - 3, L.ford)));
      tintc.lerp(cSand, THREE.MathUtils.smoothstep(s + 5 * Math.sin(u * 0.13), 1076, 1096));
      cl.push(tintc.r, tintc.g, tintc.b); } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, landMat); m.receiveShadow = true; world.add(m); chunks.push({ a: g.attributes.color, own: Float32Array.from(cl), pos: g.attributes.position, s0: c0, wet: false });
  }

  // plants, in groups of 50 m so that far groups can be simpler or skipped
  const oakLeaf = leaves(['#5f7f2c', '#77953a', '#4b6a26', '#8fa54a', '#a8a04a'], 26, 95, 2), pineLeaf = leaves(['#33553a', '#2a4a34', '#44694a', '#527a55'], 34, 150, 4, true), birchLeaf = leaves(['#93a83f', '#b1b54e', '#7f983a', '#c9b84f'], 19, 120, 6), fern = leaves(['#4f7a30', '#6b9440', '#3f6628'], 30, 60, 8);
  const lm = (map, s, h) => sway(new THREE.MeshLambertMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }), s, h), bark = new THREE.MeshLambertMaterial({ vertexColors: true }); bark.onBeforeCompile = thin; bark.customProgramCacheKey = () => 'thin';
  const oakM = lm(oakLeaf, 0.16, 9), pineM = lm(pineLeaf, 0.12, 14), birchM = lm(birchLeaf, 0.2, 9), fernM = lm(fern, 0.07, 1);
  const oakB = [[0, 7.4, 0, 2.9], [2.1, 6.3, 0.8, 2.1], [-2, 6.6, -0.7, 2.2], [0.3, 6.2, -2.1, 2], [-0.5, 9.3, 0.5, 1.9]], birchB = [[0, 7.6, 0, 1.7, 1.2], [0.5, 5.8, 0.4, 1.4], [-0.5, 9.4, -0.2, 1.2, 1.2]], pineB = [...Array(6).keys()].map(i => [0, 3.2 + i * 1.75, 0, 2.7 - i * 0.42, 0.32]);
  const kinds = [
    { w: 0.42, leafM: oakM, near: crown(oakB, 90, 1.05, 11), far: crown(oakB, 38, 1.75, 12), trunk: trunk(6.4, 0.36, '#5a4634', '#3d2f23', 0.3), stub: trunk(6.4, 0.36, '#5a4634', '#3d2f23', 0.3, 5) },
    { w: 0.34, leafM: pineM, near: crown(pineB, 90, 1.0, 13, 0.55), far: crown(pineB, 40, 1.6, 14, 0.55), trunk: trunk(12.4, 0.3, '#6a4a35', '#46301f', 0), stub: trunk(12.4, 0.3, '#6a4a35', '#46301f', 0, 5) },
    { w: 0.24, leafM: birchM, near: crown(birchB, 68, 0.8, 15), far: crown(birchB, 28, 1.3, 16), trunk: trunk(8.6, 0.17, '#e6e0d2', '#8d857a', 0.5), stub: trunk(8.6, 0.17, '#e6e0d2', '#8d857a', 0.5, 5) },
  ];
  const fernG = (() => { const g = crown([[0, 0.35, 0, 0.5, 0.4]], 9, 0.42, 21, 0.7); return g; })(), bushG = crown([[0, 0.7, 0, 0.9, 0.7]], 22, 0.62, 22);
  const blade = (() => { const pos = [], nor = [], cl = [], ix = [], q = C.rng(8); let k = 0; for (let i = 0; i < 9; i++) { const a = q() * 6.3, d = q() * 0.28, x = Math.cos(a) * d, z = Math.sin(a) * d, b = q() * 6.3, w = 0.028, h = 0.28 + q() * 0.34, l = 0.16; pos.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.sin(b) * l, h, z + Math.cos(b) * l); for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); const t = j === 2 ? 1.25 : 0.6; cl.push(0.42 * t, 0.55 * t, 0.2 * t); } ix.push(k, k + 1, k + 2); k += 3; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); return g; })();
  const grassM = sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.09, 0.6), flower = (() => { const g = merge([new THREE.CylinderGeometry(0.012, 0.012, 0.34, 4).translate(0, 0.17, 0), new THREE.IcosahedronGeometry(0.055, 0).translate(0, 0.36, 0)]); return g; })();
  const rocks = [rockGeo(1, '#827b6d'), rockGeo(5, '#76705f')], rockM = new THREE.MeshLambertMaterial({ vertexColors: true }); rockM.onBeforeCompile = s => tinted(s); rockM.customProgramCacheKey = () => 'rock';
  const groups = [];
  const place = (list, geo, mat, shadow, get) => { if (place0 !== 'forest' && geo !== blade) list = list.filter(p => p.kind !== undefined || C.grows(p.s, p.u)); else if (place0 !== 'forest') list = list.filter(p => p.wet || (C.grows(p.s, p.u) && (place0 !== 'summit' || p.a > 4.4))); if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { Q.setFromAxisAngle(UP, p.a); m.setMatrixAt(i, M.compose(P.set(C.centre(p.s) + p.u, C.ground(p.s, p.u) - (p.sink || 0), -p.s), Q, S.setScalar(p.k))); if (p.c) m.setColorAt(i, p.c); }); m.castShadow = shadow; m.receiveShadow = !shadow || mat === rockM; m.computeBoundingSphere(); world.add(m); return m; };
  const spots = new Map();
  const dry = s => s > C.STREAM.a - 3 && s < C.STREAM.b + 3 || s > C.GAP.a - 4 && s < C.GAP.b + 4;
  for (let c0 = -50; c0 < 1130; c0 += 50) {
    const small = { grass: [], fern: [], bush: [], flower: [] };
    for (let i = 0; i < 170; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (20 + r() * 38); if (!dry(s) && s < 1074 && Math.hypot(s - 366, u - 40) > 10) small.grass.push({ s, u, a: r() * 6.3, k: 0.9 + r() * 1.2 }); }
    for (let i = 0; i < 30; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (24 + r() * 34); if (!dry(s) && s < 1074 && !C.PLACES.some(p => Math.hypot(p.s - s, p.u - u) < 9)) (r() < 0.7 ? small.fern : small.bush).push({ s, u, a: r() * 6.3, k: 0.7 + r() * 0.9 }); }
    for (let i = 0; i < 320; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (6.4 + Math.pow(r(), 1.7) * 17); if (!dry(s) && s < 1080 && !(u > 11 && u < 19 && s > 524 && s < 602) && !(u > 6 && u < 18 && ((s > 508 && s < 532) || (s > 596 && s < 616)))) small.grass.push({ s, u, a: r() * 6.3, k: 0.8 + r() * 1.1 }); }
    for (let i = 0; i < 34; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (10.6 + r() * 14); if (!dry(s) && s < 1078 && !(u > 0 && s > 508 && s < 616 && u < 19)) (r() < 0.6 ? small.fern : small.bush).push({ s, u, a: r() * 6.3, k: 0.7 + r() * 0.8 }); }
    for (let i = 0; i < 26; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (8 + r() * 9); if (!dry(s) && s < 1075) small.flower.push({ s, u, a: 0, k: 0.8 + r() * 0.6, c: col(['#f6efe0', '#e8c94f', '#b48ad0', '#e58f7a'][Math.floor(r() * 4)]) }); }
    const detail = [place(small.grass, blade, grassM, false), place(small.fern, fernG, fernM, false), place(small.bush, bushG, oakM, true), place(small.flower, flower, new THREE.MeshLambertMaterial(), false)];
    groups.push({ s: c0 + 25, c0, near: [], far: [], detail: detail.filter(Boolean) });
  }
  // trees and rocks stand somewhere else in every round
  function plant(race) {
    spots.clear(); const white = new THREE.Color('#ffffff'), woods = race.woods.map(t => ({ ...t, c: t.kind < 3 ? new THREE.Color().setHSL(0.1 + t.hue * 0.12, 0.25, 0.72 + t.tone * 0.2) : white, sink: t.kind > 2 ? 0.1 : 0 }));
    for (const g of groups) {
      for (const m of [...g.near, ...g.far]) { world.remove(m); m.dispose(); }
      const near = [], farm = [], mine = woods.filter(t => t.s >= g.c0 && t.s < g.c0 + 50);
      kinds.forEach((K, i) => { const l = mine.filter(t => t.kind === i), cr = place(l, K.near, K.leafM, true), tr = place(l, K.trunk, bark, true); near.push(cr, tr); l.forEach((t, n) => spots.set(t.id, [[cr, n, t.c], [tr, n, t.c]])); farm.push(place(l, K.far, K.leafM, false), place(l, K.stub, bark, false)); });
      rocks.forEach((R, i) => { const l = mine.filter(t => t.kind === 3 + i), m = place(l, R, rockM, true); near.push(m); l.forEach((t, n) => spots.set(t.id, [[m, n, t.c]])); });
      g.near = near.filter(Boolean); g.far = farm.filter(Boolean);
    }
  }

  // the Old Oak at the start
  const bigTree = (s, u, h, rad, seed, spread) => {
    const g = new THREE.Group(); g.position.set(C.centre(s) + u, C.ground(s, u) - 0.3, -s); world.add(g); const parts = [trunk(h, rad, '#6b5440', '#43331f', 0.6, 18)], q = C.rng(seed), blobs = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + q() * 0.4, d = rad * (2.4 + q() * 1.4); parts.push(loft([{ p: [Math.cos(a) * rad * 0.6, rad * 1.1, Math.sin(a) * rad * 0.6], r: [rad * 0.42, rad * 0.42] }, { p: [Math.cos(a) * d * 0.6, rad * 0.45, Math.sin(a) * d * 0.6], r: [rad * 0.28, rad * 0.28] }, { p: [Math.cos(a + 0.2) * d, -0.3, Math.sin(a + 0.2) * d], r: [rad * 0.1, rad * 0.1] }], barkTint('#6b5440', '#4b5a2c'), 8)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + q(), d = spread * (0.6 + q() * 0.5), y = h * (0.62 + q() * 0.3), e = V(Math.cos(a) * d, y + h * 0.28, Math.sin(a) * d); parts.push(loft([{ p: [0.3, y - h * 0.12, 0], r: [rad * 0.4, rad * 0.4] }, { p: [e.x * 0.5, y + 0.6, e.z * 0.5], r: [rad * 0.24, rad * 0.24] }, { p: [e.x, e.y, e.z], r: [rad * 0.07, rad * 0.07] }], barkTint('#6b5440', '#43331f'), 7)); blobs.push([e.x, e.y + 0.6, e.z, spread * 0.42, 0.7]); }
    blobs.push([0.6, h * 1.32, 0, spread * 0.6, 0.7]);
    const t = new THREE.Mesh(merge(parts), bark), l = new THREE.Mesh(crown(blobs, 620, 1.35, seed), oakM); t.castShadow = l.castShadow = t.receiveShadow = true; g.add(t, l); return g;
  };
  bigTree(6, -17, 13, 2.1, 31, 10); bigTree(563, 24, 17, 3, 32, 11);

  // logs, branches, bushes and the rest of the course
  const wood = barkTint('#6d5139', '#46331f'), mossy = (() => { const w = barkTint('#6d5139', '#46331f'), m = col('#64822f'), o = new THREE.Color(); return R => (x, y, z) => o.copy(w(x, y, z)).lerp(m, THREE.MathUtils.smoothstep(y + Math.sin(x * 2.1 + z) * R * 0.3, R * 0.25, R * 0.9) * 0.85); })();
  const put = (o, s, u, y) => { C.toWorld(s, u, y, o.position); world.add(o); return o; }, solid = (geo, mat = bark) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  const cross = (len, rad, tint, bend = 0.1) => { const n = Math.max(3, Math.round(len / 3)), rr = C.rng(Math.round(len * 10)); const rings = []; for (let i = 0; i <= n; i++) { const t = i / n; rings.push({ p: [(t - 0.5) * len, Math.sin(t * 9) * bend, 0], r: [rad * (1.06 - t * 0.16 + rr() * 0.08), rad * (1.06 - t * 0.16 + rr() * 0.08)] }); } return alongX(rings, tint); };
  // lofts are made along z and then turned, so that a log can lie across the path
  function alongX(rings, tint, seg = 12, sub = 3) { const g = loft(rings.map(o => ({ p: [0, o.p[1], o.p[0]], r: o.r })), (x, y, z, t) => tint(z, y, x, t), seg, sub); return g.rotateY(Math.PI / 2); }
  let look = {}, tile = [];
  const thornG = (() => { const l = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, b = a + 1.1; l.push(loft([{ p: [0, 0, 0], r: [0.05, 0.05] }, { p: [Math.cos(a) * 0.65, 0.75 + (i % 3) * 0.16, Math.sin(a) * 0.65], r: [0.034, 0.034] }, { p: [Math.cos(b) * 1.05, 0.18, Math.sin(b) * 1.05], r: [0.01, 0.01] }], barkTint('#5a2f2a', '#3a2320'), 5)); } return merge(l); })();
  const berryG = new THREE.SphereGeometry(0.07, 8, 6), redM = new THREE.MeshStandardMaterial({ color: '#d32330', roughness: 0.25 });
  const along = (p, rad, tint, squash = 1) => { const rings = [], n = Math.max(3, Math.round((p.b - p.a) / 5)); for (let i = 0; i <= n; i++) { const s = p.a + (p.b - p.a) * i / n; rings.push({ p: [C.centre(s) + p.u, C.platformTop(p, s) - rad * squash, -s], r: [rad, rad * squash] }); } return loft(rings, tint, 14, 3); };
  const topMoss = p => { const w = barkTint('#75583d', '#4c3823'), m = col('#6d8a35'), o = new THREE.Color(); return (x, y, z) => o.copy(w(x * 3, z * 2, y)).lerp(m, THREE.MathUtils.smoothstep(y - C.platformTop(p, -z) + 0.25 + Math.sin(z * 2) * 0.08, 0, 0.25) * 0.55); };
  const slab = (p, deep, wide = 1.12) => { // a block of rock that follows the bend of the path
    const n = Math.max(3, Math.round((p.b - p.a) / 1.4)), pos = [], cl = [], ix = [], a = col(L.rock), b = col(L.rock).multiplyScalar(1.35), g0 = col(L.grass), ring = [[-1, 0], [1, 0], [wide, -0.35], [wide * 1.12, -deep], [-wide * 1.12, -deep], [-wide, -0.35]];
    for (let i = 0; i <= n; i++) { const s = p.a + (p.b - p.a) * i / n; ring.forEach(([x, y], j) => { const k = y ? 0.12 * Math.sin(i * 2.3 + j * 1.7) : 0; pos.push(C.centre(s) + p.u + (x + k) * p.w, C.platformTop(p, s) + y, -s - (i === 0 ? -k : k)); tintc.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(i * 1.3 + j * 2)); if (!y) tintc.lerp(g0, 0.55); cl.push(tintc.r, tintc.g, tintc.b); }); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const q = i * 6 + j, w = i * 6 + (j + 1) % 6; ix.push(q, w, q + 6, w, w + 6, q + 6); } for (const [o, d] of [[0, 1], [n * 6, 0]]) for (let j = 1; j < 5; j++) d ? ix.push(o, o + j + 1, o + j) : ix.push(o, o + j, o + j + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const slabM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); slabM.onBeforeCompile = s => tinted(s); slabM.customProgramCacheKey = () => 'slab';
  for (const p of C.PLATFORMS) if (p.kind === 'ledge') world.add(solid(slab(p, p.rel[0] + 1.4), slabM));
    else if (p.kind === 'rope') { const N = Math.round((p.b - p.a) / 0.72), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.09, 0.5), new THREE.MeshLambertMaterial({ color: '#8a6440' }), N + 1); for (let i = 0; i <= N; i++) { const s = p.a + i * (p.b - p.a) / N; Q.setFromAxisAngle(UP, 0.05 * Math.sin(i * 3)); m.setMatrixAt(i, M.compose(C.toWorld(s, p.u, C.platformTop(p, s) - 0.04, P), Q, S.setScalar(1))); } m.castShadow = true; m.frustumCulled = false; world.add(m);
      for (const e of [-1, 1]) for (const h of [0, 1]) world.add(solid(loft([...Array(9).keys()].map(i => { const s = p.a - 0.6 + (p.b - p.a + 1.2) * i / 8; return { p: [C.centre(s) + p.u + e, C.platformTop(p, s) + h * (0.75 + 0.35 * ((i - 4) / 4) ** 2), -s], r: [0.045, 0.045] }; }), barkTint('#b79a68', '#8f7547'), 5, 2))); for (const e of [-1, 1]) for (const s of [p.a - 0.6, p.b + 0.6]) put(solid(trunk(1.5, 0.12, '#75583d', '#4c3823', 0, 7)), s, p.u + e, C.land(s, p.u) - 0.1); }
  for (const p of C.PLATFORMS.slice(0, 6)) { const m = solid(along(p, p.w, topMoss(p), p.kind === 'bridge' ? 0.55 : 0.4)); world.add(m); if (p.kind === 'high') for (let s = p.a + 14; s < p.b; s += 13) { const h = C.platformTop(p, s) - C.land(s, 0), t = solid(trunk(h, 0.5, '#5a4634', '#3d2f23', 0)); put(t, s, p.u, C.land(s, 0) - 0.4); } if (p.launch) for (const x of [p.a + 9, p.b - 2]) { const h = C.platformTop(p, x) - C.land(x, 0), t = solid(trunk(h, 0.45, '#5a4634', '#3d2f23', 0)); put(t, x, p.u, C.land(x, 0) - 0.6); } }
  // hollow root tunnel
  { const T = C.TUNNEL, rings = 26, seg = 14, pos = [], cl = [], ix = [], a0 = col('#5e4631'), b0 = col('#5f7b30'); for (const out of [1, 0]) for (let i = 0; i <= rings; i++) { const s = T.a - 1 + (T.b - T.a + 2) * i / rings, R = (out ? 2.9 : 2.35) + 0.16 * Math.sin(i * 2.1); for (let j = 0; j <= seg; j++) { const a = Math.PI * (j / seg) * 1.12 - 0.06 * Math.PI, k = R * (1 + (out ? 0.07 * Math.sin(j * 2.4 + i) : 0.03 * Math.sin(j * 3))); pos.push(C.centre(s) + T.u + Math.cos(a) * k, C.land(s, T.u) + Math.sin(a) * k * 1.05, -s); tintc.copy(a0).lerp(b0, out ? THREE.MathUtils.smoothstep(Math.sin(a) + 0.2 * Math.sin(i * 1.3), 0.5, 1) * 0.9 : 0).multiplyScalar(out ? 1 : 0.62).offsetHSL(0, 0, Math.sin(j * 2.4) * 0.03); cl.push(tintc.r, tintc.g, tintc.b); } }
    const W = seg + 1, N = (rings + 1) * W; for (const out of [0, 1]) for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = out * N + i * W + j; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } for (const i of [0, rings]) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + N; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = solid(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#4a3a26', emissiveIntensity: 0.55 })); world.add(m);
    for (const s of [T.a - 1, T.b + 1]) for (const e of [-1, 1]) { const q = solid(loft([{ p: [e * 2.5, -0.4, 0], r: [0.7, 0.7] }, { p: [e * 2.3, 1.8, 0], r: [0.42, 0.42] }, { p: [e * 0.4, 3.1, 0], r: [0.34, 0.34] }], mossy(2), 9)); put(q, s, T.u, C.land(s, T.u)); }
    for (let s = T.a + 6; s < T.b; s += 12) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#b8f28a' })); put(l, s, T.u + 1.9, C.land(s, T.u) + 1.3); } }
  // vines to swing on
  const vines = C.VINES.map(u => { const g = new THREE.Group(), l = C.VINE.len, m = solid(loft([{ p: [0, 0, 0], r: [0.09, 0.09] }, { p: [0.05, -l * 0.5, 0], r: [0.07, 0.07] }, { p: [0, -l - 1.2, 0], r: [0.085, 0.085] }], barkTint('#5f7d34', '#3f5a24'), 7)); g.add(m); const knot = solid(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#c9a24a' })); knot.position.y = -l - 1; g.add(knot); g.add(new THREE.Mesh(crown([...Array(6).keys()].map(i => [0, -1 - i * 1.8, 0, 0.35]), 26, 0.3, 50 + u), oakM)); put(g, C.VINE.s, u, C.land(C.VINE.s, 0) + C.VINE.high); g.userData.u = u; return g; });
  { const b = solid(cross(46, 0.55, wood, 0.4)); put(b, C.VINE.s, 0, C.land(C.VINE.s, 0) + C.VINE.high + 0.4); const cl = new THREE.Mesh(crown([...Array(12).keys()].map(i => [i * 3.8 - 21, 1.3, 0, 2.1, 0.6]), 190, 1, 51), oakM); cl.castShadow = true; put(cl, C.VINE.s, 0, C.land(C.VINE.s, 0) + C.VINE.high); for (const e of [-1, 1]) { const u = e * 22; const t = solid(trunk(34, 1.1, '#5a4634', '#3d2f23', 0, 12)); put(t, C.VINE.s, u, C.ground(C.VINE.s, u) - 1); } }
  // water: ripples at three sizes, the sky and mountains mirrored in it, clear shallows and a moving foam line
  const waterM = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, sun: { value: SUN }, fogc: { value: col(FOG) }, dim: { value: 1 }, ...SKY }, vertexShader: 'attribute float deep; varying float d; varying vec3 w; void main(){ d=deep; vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }',
    fragmentShader: `uniform float t,dim; uniform vec3 cSun,cLo,cMid,cHi,sun,fogc; varying float d; varying vec3 w;
      float h(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
      vec3 nd(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),v=30.*f*f*(f*(f-2.)+1.); float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),e=h(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y, v*(vec2(b-a,c-a)+(a-b-c+e)*u.yx)); }
      vec3 sky(vec3 v){ float y=max(v.y,0.); vec3 c=mix(cLo,cMid*1.15,smoothstep(0.,.28,y)); c=mix(c,cHi*1.15,smoothstep(.2,.85,y)); float a=atan(v.z,v.x); float hill=.085+.035*sin(a*5.+2.)+.022*sin(a*13.+4.)+.10*exp(-pow((a+1.83)/.42,2.)); return mix(vec3(.24,.34,.33)*dim,c,smoothstep(hill-.02,hill+.03,y)); }
      void main(){
        vec3 V=cameraPosition-w; float r=length(V); V/=r; float calm=1./(1.+r*.018);
        vec2 p=w.xz; vec3 a=nd(p*.22+vec2(t*.16,t*.11)),b=nd(p*.75+vec2(-t*.32,t*.21)),c=nd(p*2.3+vec2(t*.5,-t*.42)),e=nd(p*6.+vec2(-t*.8,-t*.6));
        vec2 g=(a.yz*.16+b.yz*.17+c.yz*.15*calm+e.yz*.10*calm*calm); vec3 n=normalize(vec3(-g.x,1.+r*.004,-g.y));
        float F=.03+.97*pow(1.-max(dot(n,V),0.),5.); vec3 R=reflect(-V,n); R.y=abs(R.y);
        float dp=max(d,0.); vec3 deepc=mix(vec3(.16,.34,.30),vec3(.022,.105,.125),smoothstep(.2,4.5,dp)); deepc+=vec3(.05,.10,.07)*(a.x-.4)*smoothstep(.3,2.,dp);
        deepc*=dim; vec3 col=mix(deepc,sky(R),clamp(F*1.05,0.,1.)); float s=max(dot(R,sun),0.); col+=cSun*(pow(s,420.)*3.2+pow(s,36.)*.16);
        float shore=dp+(b.x-.5)*.16+.07*sin(t*.9+a.x*7.); float foam=smoothstep(.24,.10,shore)*.75+smoothstep(.05,.0,abs(shore-.42-.05*sin(t*.7)))*.22*c.x; col=mix(col,vec3(.93,.94,.88)*dim,foam*smoothstep(-.02,.05,dp));
        float alpha=clamp(smoothstep(0.,1.1,dp)*.62+.34+F*.4,0.,.985)*smoothstep(-.03,.04,dp); col=mix(col,fogc,1.-exp(-pow(r/430.,2.)));
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const water = (sA, sB, uA, uB, level, ns, nu, round) => { // a sheet that knows how deep the water is below each point
    const pos = [], dp = [], ix = []; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nu; j++) { const q = i / ns, k = j / nu * 2 - 1, s = sA + (sB - sA) * q * (ns > 60 ? 0.25 + 0.75 * q : 1), u = (uA + uB) / 2 + (uB - uA) / 2 * (nu > 60 ? Math.sign(k) * (Math.abs(k) * 0.22 + Math.pow(Math.abs(k), 3) * 0.78) : k); pos.push(C.centre(s) + u, level, -s); dp.push(round ? Math.min(level - C.ground(s, u), (10.9 - Math.hypot(s - round.s, u - round.u)) * 0.6) : s > 1190 ? 9 : level - C.ground(s, u)); }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(dp, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, waterM); world.add(m); return m; };
  const POND = C.PLACES[2]; const far1 = L.left ? -19 : -90, far2 = L.right ? 19 : 90; if (L.water !== undefined) { water(38, 668, -210, -9, L.water, 92, 58); water(732, 988, -210, -9, L.water, 40, 58); }
  if (L.ford !== undefined) water(C.FORD.a + 4, C.FORD.b - 4, L.water === undefined ? -44 : -9, 34, L.ford, 30, 28); // the water across the path
  water(457, 473, far1, far2, C.land(465, 0) - 3.6, 16, 60); water(688, 710, far1, far2, C.land(699, 0) - 14.8, 16, 40); const lake = water(1080, 1560, -700, 700, C.land(1099, 0) - 0.55, 70, 84); water(POND.s - 13, POND.s + 13, POND.u - 13, POND.u + 13, C.land(POND.s, POND.u) + 1.15, 30, 30, POND);
  { // reeds and lily pads soften the edge of the lake and the pond
    const reeds = [], pads = [], q = C.rng(91), level = C.land(1099, 0) - 0.55, pl = C.land(POND.s, POND.u) + 1.15;
    for (let i = 0; i < 2600 && reeds.length < 420; i++) { const s = 1078 + q() * 46, u = (q() * 2 - 1) * 120, d = level - C.ground(s, u); if (Math.abs(u) > 13 && d > -0.15 && d < 0.8) reeds.push({ s, u, a: q() * 6.3, k: 2.2 + q() * 1.6, wet: true }); }
    if (L.water !== undefined) for (let i = 0; i < 9000 && reeds.length < 1050; i++) { const s = 60 + q() * 900, u = -12 - q() * 34, d = L.water - C.ground(s, u); if (C.swims(s, u - 4) && d > -0.15 && d < 0.9 && Math.sin(s / 14) > -0.35) reeds.push({ s, u, a: q() * 6.3, k: 2.4 + q() * 1.8, wet: true }); else if (d > 0.9 && d < 2.6 && pads.length < 60 && Math.sin(s / 19) > 0.3 && C.swims(s, u)) pads.push([s, u, L.water]); }
    for (let i = 0; i < 400; i++) { const a = q() * 6.3, d = 5 + q() * 7, s = POND.s + Math.cos(a) * d, u = POND.u + Math.sin(a) * d, dd = pl - C.ground(s, u); if (dd > -0.1 && dd < 0.45 && reeds.length < 1150) reeds.push({ s, u, a, k: 1.8 + q(), wet: true }); else if (dd > 0.6 && pads.length < 76) pads.push([s, u]); }
    const m = place(reeds, blade, grassM, false); m.frustumCulled = false; const padM = new THREE.MeshLambertMaterial({ color: '#4f8a3a', side: THREE.DoubleSide }); for (const [s, u, y = pl] of pads) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.42 + q() * 0.25, 18, 0.3, 5.7).rotateX(-Math.PI / 2), padM); l.rotation.y = q() * 6; put(l, s, u, y + 0.03); }
  }
  scenery();
  // what only this place has
  function scenery() {
    const q = C.rng(44), inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([s, u, y, sx, sy, sz, a], i) => { Q.setFromAxisAngle(UP, a); m.setMatrixAt(i, M.compose(P.set(C.centre(s) + u, y, -s), Q, S.set(sx, sy, sz))); }); m.castShadow = shadow; m.frustumCulled = false; world.add(m); return m; };
    if (place0 === 'cliffs' || place0 === 'summit') { // stone towers standing in the valley
      const tower = loft([[0, 1.25], [0.2, 1.02], [0.42, 1.06], [0.5, 0.86], [0.74, 0.92], [0.8, 0.74], [0.97, 0.7], [1, 0.3]].map(([y, r], i) => ({ p: [Math.sin(i * 2) * 0.08, y, Math.cos(i * 3) * 0.08], r: [r, r] })), (() => { const a = col(L.rock), b = col(place0 === 'cliffs' ? '#c08a62' : '#8b919c'), m = col(L.grass), o = new THREE.Color(); return (x, y, z) => o.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(y * 38 + Math.sin(x * 4))).lerp(m, y > 0.965 ? 0.85 : 0).offsetHSL(0, 0, Math.sin(Math.atan2(z, x) * 7) * 0.03); })(), 13, 2), list = [];
      for (const side of place0 === 'cliffs' ? [-1] : [-1, 1]) for (let i = 0; i < 26; i++) { const s = 60 + i * 38 + q() * 22, e = C.edge(s, side), d = e + 24 + q() * 70, r = 5 + q() * 8, base = C.land(s, 0) - 58, top = place0 === 'cliffs' ? 40 + q() * 34 : 30 + q() * 24; if (d - r > e + 9) list.push([s, side * d, base, r, top, r * (0.8 + q() * 0.4), q() * 6]); }
      inst(tower, rockM, list, false);
    }
    if (place0 === 'cliffs') { // waterfalls down the wall
      const fallM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]), vertexShader: 'varying vec2 q; varying float f; void main(){ q=uv; vec4 v=modelViewMatrix*vec4(position,1.); f=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform float t,fogNear,fogFar; uniform vec3 fogColor; varying vec2 q; varying float f; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float a=n(vec2(q.x*16.,q.y*5.+t*3.2))*.6+n(vec2(q.x*38.,q.y*11.+t*5.))*.4, e=smoothstep(0.,.22,q.x+a*.08)*smoothstep(1.,.78,q.x-a*.08); vec3 c=mix(vec3(.52,.68,.74),vec3(.97,1.,1.),a); gl_FragColor=vec4(mix(c,fogColor,smoothstep(fogNear,fogFar,f)),e*(.55+.45*a)); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace('; #include', ';\n#include') }); fallM.uniforms.t = wind;
      for (const s of [232, 432, 668, 772, 968]) { const e = C.edge(s, 1), n = 14, pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const u = e - 1 + i / n * 15, w = 2.6 + (1 - i / n) * 0.9; for (const k of [-1, 1]) { pos.push(C.centre(s) + u - 0.55, C.ground(s + k * w, u) + 0.35, -(s + k * w)); uv.push((k + 1) / 2, i / n); } if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, fallM); m.renderOrder = 1; world.add(m);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7fb0bd', roughness: 0.15, transparent: true, opacity: 0.85 })); pool.scale.set(1.9, 1, 3.6); put(pool, s, e - 1.2, Math.max(C.ground(s, e - 1.2), C.ground(s, e - 2.6), C.ground(s - 2.5, e - 1.2)) + 0.1); }
    }
    if (place0 === 'snow' || place0 === 'summit') { // ice crystals
      const ice = new THREE.MeshStandardMaterial({ color: '#a9d9f0', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86, emissive: '#2f7ea6', emissiveIntensity: 0.28, flatShading: true }), g = merge([[0, 0, 1, 0], [0.4, 0.1, 0.62, 0.35], [-0.38, 0.2, 0.7, -0.3], [0.05, -0.4, 0.5, 0.15]].map(([x, z, h, t]) => { const c = new THREE.CylinderGeometry(0.14, 0.24, h * 1.7, 6).translate(0, h * 0.85, 0), k = new THREE.ConeGeometry(0.14, 0.42, 6).translate(0, h * 1.7 + 0.21, 0); return merge([c, k]).rotateZ(-t).translate(x, -0.1, z); })), list = [];
      for (let i = 0; i < 400 && list.length < 90; i++) { const s = 40 + q() * 940, u = (q() < 0.5 ? -1 : 1) * (11.5 + q() * q() * 34), k = 0.7 + q() * 1.6; if (C.grows(s, u) && !(u > 0 && u < 21 && s > 500 && s < 622) && !C.PLACES.some(p => Math.hypot(p.s - s, p.u - u) < 5)) list.push([s, u, C.ground(s, u), k, k, k, q() * 6]); } inst(g, ice, list);
    }
    if (place0 === 'summit') { // a sea of clouds far below, cairns and flags beside the path
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(1100, 2000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]), vertexShader: 'varying vec3 w; void main(){ vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }', fragmentShader: 'uniform float t; uniform vec3 fogColor; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ vec2 p=w.xz*.022+t*.02; float a=n(p)*.5+n(p*2.1+3.)*.3+n(p*4.7)*.2; vec3 c=mix(fogColor*.78,mix(fogColor,vec3(1.),.45),smoothstep(.25,.75,a)); gl_FragColor=vec4(c,smoothstep(.12,.42,a)*.96);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); cloud.material.uniforms.t = wind; cloud.position.set(0, -24, -520); cloud.renderOrder = -1; world.add(cloud);
      const flagG = new THREE.PlaneGeometry(0.62, 0.42, 5, 1), tones = ['#d8402f', '#f0b53a', '#3f8fd0', '#f4efe2', '#4f9a55'].map(c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
      for (let s = 80, i = 0; s < 980; s += 62, i++) { if (s > 430 && s < 480 || s > 680 && s < 715) continue; const e = i % 2 ? -1 : 1, u = e * 12.6; if (e > 0 && s > 495 && s < 625) continue; const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = solid(rocks[k % 2], rockM); m.scale.set(0.75 - k * 0.15, 0.42 - k * 0.06, 0.75 - k * 0.15); m.position.y = 0.2 + k * 0.42; m.rotation.y = k * 2 + i; c.add(m); } const pole = solid(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 6), bark); pole.position.y = 2; c.add(pole); for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(flagG, tones[(i + k) % 5]); f.position.set(0.33, 3.4 - k * 0.5, 0); f.rotation.y = 0.2 * k; c.add(f); } put(c, s, u, C.ground(s, u)); }
    }
  }
  // places to discover
  const beams = {}; { const q = C.rng(17), at = (p, ds, du, o, up = 0) => put(o, p.s + ds, p.u + du, C.ground(p.s + ds, p.u + du) + up), [ring, stones, , owl, meadow, look] = C.PLACES;
    const capG = new THREE.SphereGeometry(0.42, 14, 7, 0, 6.3, 0, 1.7), capM = new THREE.MeshStandardMaterial({ color: '#c8321f', roughness: 0.45, emissive: '#5a1008', emissiveIntensity: 0.6 }), stemG = new THREE.CylinderGeometry(0.11, 0.16, 0.5, 10), stemM = new THREE.MeshLambertMaterial({ color: '#efe4cf' }), dotG = new THREE.SphereGeometry(0.055, 5, 3);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, k = 0.8 + q() * 1.1, g = new THREE.Group(), c = solid(capG, capM), st = solid(stemG, stemM); c.position.y = 0.46; st.position.y = 0.22; g.add(c, st); for (let j = 0; j < 7; j++) { const b = new THREE.Mesh(dotG, stemM), x = q() * 6.3, y = 0.25 + q() * 0.9; b.position.set(Math.sin(y) * Math.cos(x) * 0.42, 0.46 + Math.cos(y) * 0.42, Math.sin(y) * Math.sin(x) * 0.42); g.add(b); } g.scale.setScalar(k); at(ring, Math.cos(a) * 5, Math.sin(a) * 5, g); }
    for (const t of race.woods.filter(t => t.kind === 8)) { const m = solid(rocks[t.id % 2], rockM); m.scale.set(0.75, t.k * 1.9, 0.5); m.rotation.y = t.a; put(m, t.s, t.u, C.ground(t.s, t.u) + t.k * 0.9); }
    bigTree(owl.s, owl.u, 12, 1.7, 33, 8); for (let i = 0; i < 14; i++) { const a = q() * 6.3, d = 2.6 + q() * 4.5, l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd873' })); at(owl, Math.cos(a) * d, Math.sin(a) * d, l, 2.2 + q() * 4); }
    const fl = []; for (let i = 0; i < 420; i++) { const a = q() * 6.3, d = Math.sqrt(q()) * 13; fl.push({ s: meadow.s + Math.cos(a) * d, u: meadow.u + Math.sin(a) * d, a: 0, k: 1 + q() * 1.1, c: col(['#f6efe0', '#f2c83f', '#a875d6', '#ec7f6a', '#6fa8e8'][Math.floor(q() * 5)]) }); } place(fl, flower, new THREE.MeshLambertMaterial(), false);
    const flat = solid(rocks[0], rockM); flat.scale.set(2.6, 0.7, 2.6); at(look, 0, 0, flat, -0.15);
    for (const p of C.PLACES) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 26, 20, 1, true).translate(0, 13, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: wind }, vertexShader: 'varying vec2 q; varying float e; void main(){ q=uv; vec3 n=normalize(normalMatrix*normal),v=normalize((modelViewMatrix*vec4(position,1.)).xyz); e=abs(dot(n,v)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec2 q; varying float e; void main(){ gl_FragColor=vec4(1.,.80,.42,(1.-q.y)*(1.-q.y)*e*e*(.15+.04*sin(t*2.))); }' })); at(p, 0, p.id === 'owl' ? 4 : 0, b); beams[p.id] = b; }
  }
  // whatever you run into glows red for a moment
  const redS = new THREE.MeshLambertMaterial({ color: '#ff2a1a', emissive: '#e0180c', emissiveIntensity: 1 }), redL = new Map(), hits = [], RED = new THREE.Color(6, 0.25, 0.15);
  const redOf = m => { if (!m.alphaTest) return redS; if (!redL.has(m.map)) redL.set(m.map, new THREE.MeshLambertMaterial({ map: m.map, alphaTest: 0.45, side: THREE.DoubleSide, color: '#ff4030', emissive: '#c81408', emissiveIntensity: 0.9 })); return redL.get(m.map); };
  const paint = (id, c) => { for (const [m, n, own] of spots.get(id) || []) { m.setColorAt(n, c || own); m.instanceColor.needsUpdate = true; } };
  function hit(item) { const g = look[item.id]; if (!g || hits.some(h => h.g === g)) return; const old = []; g.traverse(m => { if (m.isMesh) { old.push([m, m.material]); m.material = redOf(m.material); } }); hits.push({ g, t: 2.4, end() { for (const [m, o] of old) m.material = o; } }); }
  function hitTree(t) { if (hits.some(h => h.g === t.id)) return; paint(t.id, RED); hits.push({ g: t.id, t: 1.1, end() { paint(t.id); } }); }
  const cutM = new THREE.MeshLambertMaterial({ color: '#c69d66' }), coatM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), leafM = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#2f7a1c', emissiveIntensity: 0.6, roughness: 0.4 });
  const mudM = new THREE.MeshStandardMaterial({ color: '#35261a', roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), haloG = new THREE.RingGeometry(0.5, 0.62, 28).rotateX(-Math.PI / 2), haloM = new THREE.MeshBasicMaterial({ color: '#ffd873', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  // food, one model for each kind
  const tone = (g, c) => { const n = g.attributes.position.count, k = col(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const ball = (r, c, x = 0, y = 0, z = 0, sy = 1) => tone(new THREE.SphereGeometry(r, r < 0.05 ? 5 : 10, r < 0.05 ? 4 : 8).scale(1, sy, 1).translate(x, y, z), c), stalk = (h, r, c) => tone(new THREE.CylinderGeometry(r, r * 1.2, h, 6), c), one = c => { const k = col(c); return () => k; };
  const blade2 = (a, len, wide, c, out = 0.25) => loft([{ p: [0, 0, 0], r: [wide * 0.5, 0.012] }, { p: [Math.cos(a) * out * 0.5, len * 0.55, Math.sin(a) * out * 0.5], r: [wide, 0.014] }, { p: [Math.cos(a) * out, len, Math.sin(a) * out], r: [0.004, 0.004] }], one(c), 6, 2);
  const meals = {
    berry: () => merge([[0, 0, 0], [0.15, 0.05, 0.03], [0.06, 0.16, -0.07], [-0.09, 0.1, 0.09], [-0.12, 0.02, -0.08]].map(([x, y, z]) => ball(0.12, '#d32330', x, y, z)).concat([blade2(0.4, 0.34, 0.1, '#5f9a38'), blade2(3.3, 0.32, 0.1, '#6da542')])),
    egg: () => merge([tone(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1.32, 1), '#f1e2c6'), ...[[0.15, 0.1, 0.09], [-0.1, 0.14, 0.13], [0.02, -0.06, 0.2], [-0.16, -0.05, -0.09], [0.08, 0.02, -0.18]].map(([x, y, z]) => ball(0.035, '#9a6b42', x, y, z))]),
    fish: () => merge([loft([{ p: [-0.42, 0, 0], r: [0.02, 0.05] }, { p: [-0.25, 0, 0], r: [0.05, 0.06] }, { p: [0.02, 0, 0], r: [0.09, 0.16] }, { p: [0.25, 0, 0], r: [0.08, 0.13] }, { p: [0.42, 0, 0], r: [0.02, 0.03] }].map(o => ({ p: [0, o.p[1], o.p[0]], r: o.r })), (x, y) => col(y > 0.04 ? '#4d7f96' : '#dfe9ea'), 14), loft([{ p: [0, 0, -0.38], r: [0.012, 0.03] }, { p: [0, 0, -0.56], r: [0.012, 0.19] }, { p: [0, 0, -0.6], r: [0.006, 0.17] }], one('#4d7f96'), 8), ball(0.026, '#0d0d0d', 0.07, 0.035, 0.3), ball(0.026, '#0d0d0d', -0.07, 0.035, 0.3)]),
    meat: () => merge([loft([{ p: [0, -0.02, 0], r: [0.06, 0.06] }, { p: [0, 0.08, 0], r: [0.13, 0.13] }, { p: [0, 0.26, 0], r: [0.21, 0.19] }, { p: [0, 0.44, 0], r: [0.1, 0.1] }], (x, y, z) => col('#a8402a').lerp(col('#e2937a'), 0.5 + 0.5 * Math.sin(x * 30 + y * 22)), 14).translate(0, -0.06, 0), stalk(0.32, 0.045, '#f3ead8').translate(0, -0.2, 0), ball(0.065, '#f3ead8', 0.045, -0.36, 0), ball(0.065, '#f3ead8', -0.045, -0.36, 0)]),
    grass: () => merge([...Array(16).keys()].map(i => blade2(i * 2.4, 0.42 + (i % 4) * 0.06, 0.035, ['#6fae35', '#8cc24a', '#a9cf5c', '#5b962c'][i % 4], 0.12 + (i % 5) * 0.05).translate(0, -0.24, 0)).concat([tone(new THREE.TorusGeometry(0.075, 0.028, 8, 16).rotateX(Math.PI / 2), '#d9a441')])),
    leaves: () => merge([stalk(0.6, 0.02, '#6d5139'), ...[...Array(12).keys()].map(i => blade2(0, 0.24, 0.075, i % 2 ? '#7fb93f' : '#5d9a30', 0.05).rotateZ(-1.05).rotateY(i * 2.1).translate(0, -0.24 + i * 0.045, 0))]),
    apple: () => merge([loft([{ p: [0, -0.18, 0], r: [0.07, 0.07] }, { p: [0, -0.1, 0], r: [0.18, 0.18] }, { p: [0, 0.06, 0], r: [0.22, 0.22] }, { p: [0, 0.17, 0], r: [0.12, 0.12] }, { p: [0, 0.14, 0], r: [0.02, 0.02] }], (x, y, z) => col('#c9241f').lerp(col('#e8b23c'), Math.max(0, Math.sin(Math.atan2(z, x) * 3)) * 0.45), 16), stalk(0.16, 0.015, '#5a3c22').translate(0, 0.22, 0), blade2(0.3, 0.2, 0.06, '#5f9a38', 0.16).translate(0, 0.17, 0)]),
    carrot: () => merge([loft([{ p: [0, -0.38, 0], r: [0.008, 0.008] }, { p: [0, -0.1, 0], r: [0.07, 0.07] }, { p: [0, 0.14, 0], r: [0.11, 0.11] }, { p: [0, 0.2, 0], r: [0.05, 0.05] }], (x, y) => col('#ee7a1c').offsetHSL(0, 0, Math.sin(y * 60) * 0.03), 12), ...[0, 1.3, 2.5, 3.8, 5].map(a => blade2(a, 0.32, 0.035, '#5f9a38', 0.14).translate(0, 0.17, 0))]),
    banana: () => merge([-0.5, 0, 0.5].map(a => loft([{ p: [0, 0.26, 0], r: [0.022, 0.022] }, { p: [0.09, 0.12, 0], r: [0.058, 0.058] }, { p: [0.13, -0.08, 0], r: [0.064, 0.064] }, { p: [0.05, -0.26, 0], r: [0.04, 0.04] }, { p: [0, -0.31, 0], r: [0.014, 0.014] }], (x, y) => col(y < -0.27 || y > 0.23 ? '#5b4426' : '#f2ca2f'), 10).rotateY(a))),
    melon: () => merge([loft([{ p: [0, -0.24, 0], r: [0.05, 0.05] }, { p: [0, -0.14, 0], r: [0.22, 0.22] }, { p: [0, 0.03, 0], r: [0.28, 0.28] }, { p: [0, 0.18, 0], r: [0.2, 0.2] }, { p: [0, 0.26, 0], r: [0.04, 0.04] }], (x, y, z) => col(Math.sin(Math.atan2(z, x) * 8 + Math.sin(y * 20) * 0.5) > 0.1 ? '#2f6b2a' : '#8cbf58'), 32, 2), stalk(0.12, 0.018, '#6d7a34').translate(0, 0.3, 0)]),
  }, FOOD = {};
  const toadG = merge([loft([{ p: [0, -0.1, 0], r: [0.13, 0.13] }, { p: [0, 0.12, 0], r: [0.09, 0.09] }, { p: [0, 0.38, 0], r: [0.08, 0.08] }], one('#efe4cf'), 7, 1), loft([{ p: [0, 0.3, 0], r: [0.3, 0.3] }, { p: [0, 0.36, 0], r: [0.34, 0.34] }, { p: [0, 0.5, 0], r: [0.24, 0.24] }, { p: [0, 0.58, 0], r: [0.03, 0.03] }], one('#b8482a'), 12, 2), ...[...Array(9).keys()].map(i => { const a = i * 2.4, d = 0.1 + (i % 3) * 0.085; return ball(0.032, '#f6ecd8', Math.cos(a) * d, 0.585 - d * d * 1.9, Math.sin(a) * d); })]);
  // side missions: a sign in blue light, acorns to jump for, a chick and its nest
  const beamG = new THREE.CylinderGeometry(0.5, 1.6, 22, 20, 1, true).translate(0, 11, 0), beamM = beams.ring.material.clone(); beamM.uniforms.t = wind; beamM.fragmentShader = beamM.fragmentShader.replace('vec4(1.,.80,.42', 'vec4(.30,.72,1.').replace('.15+.04', '.42+.10');
  const ringG = new THREE.RingGeometry(1.9, 2.25, 40).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const signM = new THREE.MeshLambertMaterial({ color: '#9a7446' }), acornG = merge([loft([{ p: [0, -0.3, 0], r: [0.02, 0.02] }, { p: [0, -0.2, 0], r: [0.12, 0.12] }, { p: [0, 0.02, 0], r: [0.19, 0.19] }, { p: [0, 0.12, 0], r: [0.17, 0.17] }], one('#c8842f'), 14, 2), loft([{ p: [0, 0.04, 0], r: [0.22, 0.22] }, { p: [0, 0.14, 0], r: [0.22, 0.22] }, { p: [0, 0.25, 0], r: [0.05, 0.05] }], (x, y, z) => col('#6b4526').offsetHSL(0, 0, Math.sin(x * 60) * Math.sin(z * 60) * 0.05), 14, 2), stalk(0.14, 0.02, '#4a3220').translate(0, 0.3, 0)]);
  const nestG = merge([0, 1, 2].map(i => tone(new THREE.TorusGeometry(0.62 + i * 0.06, 0.13, 6, 22).rotateX(Math.PI / 2 + 0.05 * (i - 1)).translate(0, 0.12 + i * 0.13, 0), ['#6d5139', '#8a6a45', '#7a5a3a'][i])).concat([ball(0.13, '#e9f0f2', 0.2, 0.2, 0.05, 1.3), ball(0.13, '#e9f0f2', -0.18, 0.2, 0.12, 1.3)]));
  const chick = new THREE.Group(), wings = []; { const m = (g, y = 0) => { const o = new THREE.Mesh(g, coatM); o.castShadow = true; o.position.y = y; return o; };
    chick.add(m(merge([ball(0.27, '#ffd447', 0, 0.36, 0, 0.95), ball(0.19, '#ffdf6b', 0, 0.68, 0.12), ball(0.034, '#17100e', 0.1, 0.73, 0.26), ball(0.034, '#17100e', -0.1, 0.73, 0.26), loft([{ p: [0, 0.67, 0.28], r: [0.06, 0.05] }, { p: [0, 0.65, 0.42], r: [0.006, 0.006] }], one('#ef7f22'), 7, 1), ...[-0.1, 0.1].map(x => stalk(0.18, 0.02, '#ef7f22').translate(x, 0.08, 0)), loft([{ p: [0, 0.38, -0.2], r: [0.12, 0.08] }, { p: [0, 0.52, -0.4], r: [0.01, 0.01] }], one('#f3bf30'), 7, 1)])));
    for (const x of [-1, 1]) { const w = m(loft([{ p: [0, 0, 0], r: [0.03, 0.1] }, { p: [x * 0.06, -0.1, -0.08], r: [0.03, 0.12] }, { p: [x * 0.05, -0.2, -0.2], r: [0.008, 0.02] }], one('#f3bf30'), 8, 2), 0.46); w.position.x = x * 0.25; chick.add(w); wings.push([w, x]); } chick.visible = false; world.add(chick); }
  let jobs = [];
  function setMissions(race) {
    for (const j of jobs) for (const o of j.all) world.remove(o); jobs = [];
    for (const m of race.missions) {
      const j = { m, all: [], acorns: [], chickAt: m.id === 'chick' ? [m.s + 1.5, m.u - 1] : null }, add = (o, s, u, y = 0) => { put(o, s, u, C.ground(s, u) + y); j.all.push(o); return o; };
      j.beam = add(new THREE.Mesh(beamG, beamM), m.s, m.u); j.ring = add(new THREE.Mesh(ringG, ringM), m.s, m.u, 0.14);
      const sign = new THREE.Group(), post = solid(new THREE.CylinderGeometry(0.07, 0.09, 1.7, 8), signM), board = solid(new THREE.BoxGeometry(1.15, 0.72, 0.09), signM), pic = new THREE.Mesh(m.id === 'chick' ? merge([ball(0.17, '#ffd447', 0, -0.06, 0), ball(0.12, '#ffdf6b', 0, 0.14, 0.03)]) : acornG, coatM); post.position.y = 0.85; board.position.y = 1.62; pic.position.set(0, 1.62, 0.16); sign.add(post, board, pic); add(sign, m.s + 1.2, m.u - 2.9);
      if (m.aim) { pic.geometry = badge(m.id); pic.position.y = 1.62; j.marks = m.marks.map(([s, u], i) => { const o = model(m, i), y = m.high ? C.land(s, 0) + m.high : C.ground(s, u); put(o, s, u, y); j.all.push(o); o.traverse(q => { if (q.isMesh) q.castShadow = true; }); return o; }); j.guide = add(new THREE.Mesh(beamG, beamM), ...m.marks[0]); j.extra = follower(m, j, add); }
      if (m.acorns) for (const [s, u] of m.acorns) { const a = new THREE.Group(), n = new THREE.Mesh(acornG, coatM), h = new THREE.Mesh(haloG, haloM); n.castShadow = true; n.scale.setScalar(1.7); h.position.y = -0.55; h.scale.setScalar(1.3); a.add(n, h); j.acorns.push(add(a, s, u, 2.7)); a.userData.y = a.position.y; }
      if (m.nest) { add(new THREE.Mesh(nestG, coatM), ...m.nest).castShadow = true; j.goal = add(new THREE.Mesh(beamG, beamM), ...m.nest); }
      jobs.push(j);
    }
    chick.visible = race.missions.some(m => m.id === 'chick');
  }
  // the things in the missions of the other places
  const paintM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }), goldM = paintM('#e0a83a', { metalness: 0.65, roughness: 0.3 }), redCloth = paintM('#d8402f', { side: THREE.DoubleSide }), doneCloth = paintM('#4fae3d', { side: THREE.DoubleSide }), glowM = new THREE.MeshBasicMaterial({ color: '#ffd873' }), darkM = paintM('#3a3f4a'), pearlM = paintM('#fff6fb', { roughness: 0.12, emissive: '#b9a6c8', emissiveIntensity: 0.45 });
  const eggG = tone(new THREE.SphereGeometry(0.24, 14, 10).scale(1, 1.32, 1), '#f3ead2'), bellG = merge([loft([{ p: [0, 0, 0], r: [0.46, 0.46] }, { p: [0, 0.12, 0], r: [0.4, 0.4] }, { p: [0, 0.5, 0], r: [0.27, 0.27] }, { p: [0, 0.66, 0], r: [0.05, 0.05] }], one('#ffffff'), 18, 2), new THREE.SphereGeometry(0.1, 8, 6).translate(0, -0.05, 0)]);
  const featherG = side => loft([{ p: [0, 0, 0], r: [0.05, 0.3] }, { p: [side * 1.1, 0.12, -0.08], r: [0.05, 0.4] }, { p: [side * 2.1, 0.04, -0.3], r: [0.04, 0.28] }, { p: [side * 2.9, -0.08, -0.62], r: [0.02, 0.05] }].map(o => ({ p: [o.p[2], o.p[1], o.p[0]], r: [o.r[1], o.r[0]] })), (x, y, z) => col('#5d4026').offsetHSL(0, 0, 0.05 * Math.sin(z * 9)), 10, 2).rotateY(0).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  const badge = id => ({ pearls: () => ball(0.2, '#fff6fb'), turtle: () => ball(0.24, '#4f8a3a', 0, 0, 0, 0.6), bell: () => tone(bellG.clone().scale(0.6, 0.6, 0.6).translate(0, -0.18, 0), '#e0a83a'), egg: () => eggG.clone(), lanterns: () => ball(0.18, '#ffd873'), flags: () => tone(new THREE.BoxGeometry(0.42, 0.28, 0.04), '#d8402f'), snares: () => tone(new THREE.TorusGeometry(0.2, 0.05, 6, 16), '#8b8f98'), eagle: () => merge([ball(0.18, '#5d4026', 0, -0.04, 0), ball(0.12, '#f6f1e4', 0, 0.16, 0.02)]) }[id])();
  const eagleModel = () => { const g = new THREE.Group(), body = new THREE.Mesh(merge([loft([{ p: [0, 0, -0.9], r: [0.3, 0.05] }, { p: [0, 0.02, -0.45], r: [0.17, 0.12] }, { p: [0, 0.06, 0], r: [0.29, 0.27] }, { p: [0, 0.16, 0.42], r: [0.2, 0.2] }, { p: [0, 0.3, 0.62], r: [0.12, 0.12] }], one('#5d4026'), 12), ball(0.2, '#f6f1e4', 0, 0.38, 0.72), loft([{ p: [0, 0.37, 0.86], r: [0.07, 0.07] }, { p: [0, 0.3, 1.06], r: [0.012, 0.03] }], one('#f0ac2c'), 8), ball(0.03, '#17100e', 0.13, 0.43, 0.84), ball(0.03, '#17100e', -0.13, 0.43, 0.84)]), coatM); g.add(body); g.wings = [-1, 1].map(x => { const w = new THREE.Mesh(featherG(x), coatM); w.material.side = THREE.DoubleSide; w.position.set(x * 0.2, 0.14, 0.05); g.add(w); return [w, x]; }); return g; };
  function model(m, i) {
    const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
    if (m.id === 'pearls') { for (const e of [0, 1]) { const s = add(new THREE.SphereGeometry(0.6, 14, 7, 0, 6.3, 0, 1.5), paintM(e ? '#c98fb0' : '#e6b7cc', { side: THREE.DoubleSide }), 0, 0.2, e ? -0.25 : 0); s.scale.y = 0.45; s.rotation.x = e ? -0.95 : Math.PI; } g.thing = add(new THREE.SphereGeometry(0.3, 18, 12), pearlM, 0, 0.46, 0.12); g.scale.setScalar(1.6); }
    if (m.id === 'turtle') { g.thing = new THREE.Group(); for (let k = 0; k < 9; k++) { const w = new THREE.Mesh(blade2(k * 0.7, 1.5 + (k % 3) * 0.3, 0.1, k % 2 ? '#2f7a4a' : '#4c9a54', 0.35), coatM); g.thing.add(w); } g.add(g.thing); g.position.y += 0; }
    if (m.id === 'bell') { const post = new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8); for (const x of [-0.75, 0.75]) add(post, signM, x, 1.15, 0); add(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8).rotateZ(Math.PI / 2), signM, 0, 2.2, 0); g.swing = add(bellG, goldM, 0, 1.42, 0); }
    if (m.id === 'egg') { const n = add(nestG, coatM); n.scale.setScalar(1.5); g.thing = add(eggG, coatM, 0, 0.5, 0); g.late = true; }
    if (m.id === 'lanterns') { add(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 7), signM, 0, 0.75, 0); add(new THREE.BoxGeometry(0.44, 0.08, 0.44), darkM, 0, 1.5, 0); add(new THREE.ConeGeometry(0.36, 0.26, 4).rotateY(Math.PI / 4), darkM, 0, 2.13, 0); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), darkM, x * 0.18, 1.76, z * 0.18); g.thing = add(new THREE.SphereGeometry(0.17, 12, 8), glowM, 0, 1.74, 0); g.late = true; }
    if (m.id === 'flags') for (const x of [-1.7, 1.7]) { add(new THREE.CylinderGeometry(0.04, 0.05, 2, 6), signM, x, 1, 0); const f = add(new THREE.PlaneGeometry(0.7, 0.45), redCloth, x + 0.37, 1.72, 0); (g.cloth ||= []).push(f); }
    if (m.id === 'snares') { g.thing = add(trapG, metalM); g.thing.scale.setScalar(1.35); }
    if (m.id === 'eagle') { const n = add(nestG, coatM); n.scale.setScalar(1.9); }
    return g;
  }
  function follower(m, j, add) { // the turtle, the egg you carry, or the eagle
    if (m.id === 'turtle') { const g = new THREE.Group(), body = new THREE.Mesh(merge([ball(0.75, '#5c7d34', 0, 0.2, 0, 0.55), ball(0.68, '#c9bd84', 0, 0.12, 0, 0.35), ball(0.2, '#7fa052', 0, 0.3, 0.85), ball(0.035, '#17100e', 0.12, 0.38, 0.99), ball(0.035, '#17100e', -0.12, 0.38, 0.99), ...[[-0.65, 0.5], [0.65, 0.5], [-0.6, -0.5], [0.6, -0.5]].map(([x, z]) => ball(0.24, '#7fa052', x, 0.08, z, 0.35))]), coatM); g.add(body); return add(g, 773, -26.2, 0); }
    if (m.id === 'egg') return add(new THREE.Mesh(eggG, coatM), m.s + 1, m.u, 0.4);
    if (m.id === 'eagle') { const e = eagleModel(); return add(e, m.marks[0][0], m.marks[0][1], 0.75); }
    return null;
  }
  function drawMarks(j, dt, near, race) {
    const m = j.m, p = race.player, live = m.state === 'on', next = m.marks.findIndex((_, i) => !m.got.includes(i)); j.guide.visible = near && live && next >= 0; if (next >= 0) { const [s, u] = m.marks[next]; C.toWorld(s, u, C.ground(s, u), j.guide.position); }
    j.marks.forEach((o, i) => { const got = m.got.includes(i); o.visible = near; if (o.thing) o.thing.visible = o.late ? got : !got; if (o.cloth) for (const f of o.cloth) { f.material = got ? doneCloth : redCloth; f.rotation.y = Math.sin(wind.value * 6 + i) * 0.25; } if (o.swing) o.swing.rotation.z = got ? Math.sin(wind.value * 9) * 0.5 : Math.sin(wind.value) * 0.05; if (m.id === 'turtle') { const [s, u] = m.marks[i]; o.position.y = C.S.water === undefined ? o.position.y : Math.max(C.ground(s, u), L.water - 0.9); o.thing.rotation.z = Math.sin(wind.value * 2 + i) * 0.1; } });
    const e = j.extra; if (!e) return; e.visible = near;
    if (m.id === 'turtle') { const free = m.state === 'won' ? (e.userData.go = Math.min(40, (e.userData.go || 0) + dt * 2.2)) : 0; C.toWorld(773 + free * 0.4, -26.2 - free, L.water - 0.12 + 0.05 * Math.sin(wind.value * 2), e.position); e.rotation.y = free ? -Math.PI / 2 : 2.4; e.visible = near && free < 39; }
    if (m.id === 'egg') { e.visible = near && !m.got.length && (m.state === 'open' || live); if (live) C.toWorld(p.s, p.u, p.y + 1.35 * p.size + 0.35, e.position); }
    if (m.id === 'eagle') { const fly = p.ride, gone = m.state === 'won' && !fly; if (fly) { C.toWorld(p.s + 0.2, p.u, p.y + 1.5 * p.size + 0.5, e.position); e.rotation.y = Math.PI - Math.atan(C.slope(p.s)) * -1; e.userData.out = 0; } else if (gone) { e.userData.out = (e.userData.out || 0) + dt; e.position.y += dt * 9; e.position.z -= dt * 16; } else e.rotation.y = 0.6; e.visible = near || !!fly; if (gone && e.userData.out > 4) e.visible = false; const flap = fly || gone ? Math.sin(wind.value * 9) * 0.6 : -1.15 + Math.sin(wind.value * 1.4) * 0.04; for (const [w, x] of e.wings) { w.rotation.z = x * flap; w.rotation.y = fly || gone ? 0 : x * 1.1; } }
  }
  function drawMissions(dt, cs, race) {
    for (const j of jobs) {
      const m = j.m, near = Math.abs(m.s - cs) < 160 && (m.part ?? 0) === race.part; for (const o of j.all) o.visible = near; j.beam.visible = j.ring.visible = near && m.state === 'open'; j.ring.scale.setScalar(1 + Math.sin(wind.value * 3) * 0.05); if (j.goal) j.goal.visible = near && m.state === 'on'; if (j.marks) drawMarks(j, dt, near, race);
      j.acorns.forEach((a, i) => { a.visible = near && (m.state === 'open' || m.state === 'on') && !m.got.includes(i); a.rotation.y += dt * 1.6; a.position.y = a.userData.y + Math.sin(wind.value * 2.2 + i) * 0.1; });
      if (j.chickAt) { const k = race.chick || { s: j.chickAt[0], u: j.chickAt[1], hop: 0, lost: true }, moving = !k.home && !k.lost, y = C.ground(k.s, k.u) + (k.home ? 0.3 : 0) + (moving ? Math.abs(Math.sin(k.hop)) * 0.42 : Math.max(0, Math.sin(wind.value * 5)) * 0.05); chick.visible = near; C.toWorld(k.s, k.u, y, chick.position); const to = moving ? Math.PI : Math.atan2(cam0.x - chick.position.x, cam0.z - chick.position.z); chick.rotation.y += Math.atan2(Math.sin(to - chick.rotation.y), Math.cos(to - chick.rotation.y)) * Math.min(1, dt * 8); for (const [w, x] of wings) w.rotation.z = x * (moving ? 0.5 + Math.sin(k.hop * 2) * 0.6 : 0.1); }
    }
  }
  const cam0 = V();
  // a hole: the shader looks down into a pit with earth walls, without cutting the land
  const holeM = new THREE.ShaderMaterial({ fog: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { lit: { value: 1 } }]), vertexShader: 'attribute float rad; varying float R; varying vec3 q,w; varying float vFogDepth; void main(){ R=rad; q=position; vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; vec4 v=viewMatrix*m; vFogDepth=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `varying float R,vFogDepth; varying vec3 q,w; uniform float lit,fogNear,fogFar; uniform vec3 fogColor;
      void main(){ vec3 d=normalize(w-cameraPosition); vec2 p=q.xz,e=d.xz; float a=max(dot(e,e),1e-4),b=dot(p,e),c=dot(p,p)-R*R,t=(-b+sqrt(max(b*b-a*c,0.)))/a,deep=min(-d.y*t,2.6); vec2 h=p+e*t; float n=sin(atan(h.y,h.x)*11.+deep*3.)*.5+.5,k=sin(deep*13.+n)*.5+.5;
      vec3 earth=mix(vec3(.19,.115,.062),vec3(.31,.20,.115),.5*n+.5*k)*lit; vec3 o=earth*(.55*exp(-deep*4.2)+.02); o=mix(o,fogColor,smoothstep(fogNear,fogFar,vFogDepth)); gl_FragColor=vec4(o,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const mouths = [], hoopM = new THREE.MeshStandardMaterial({ color: '#3a2a22', roughness: 0.6, metalness: 0.5, emissive: '#c23a08', emissiveIntensity: 0.55 });
  const clodG = rockGeo(3, '#6d5238', 0), dropG = new THREE.RingGeometry(1.2, 1.42, 40).rotateX(-Math.PI / 2), dropM = new THREE.MeshBasicMaterial({ color: '#ff3b22', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, depthTest: false }), shadeG = new THREE.CircleGeometry(1.2, 32).rotateX(-Math.PI / 2), shadeM = new THREE.MeshBasicMaterial({ color: '#1a0f08', transparent: true, opacity: 0.55, depthWrite: false, depthTest: false });
  const limbG = cross(2.9, 0.2, wood, 0.16), twigG = crown([[-0.9, 0.25, 0, 0.55, 0.6], [0.2, 0.3, 0.1, 0.6, 0.6], [1, 0.25, -0.1, 0.55, 0.6]], 16, 0.42, 77);
  // a flat round piece that follows the ground
  const sheetOn = (it, r, rings) => { const q = new THREE.RingGeometry(0.01, r, 40, rings).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x + C.centre(it.s - z) - C.centre(it.s), C.land(it.s - z, it.u + x) - C.land(it.s, it.u) + 0.12, z); } return q; };
  const CELLS = 'vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); } vec3 cells(vec2 x){ vec2 n=floor(x),f=fract(x),mg,mr; float md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)),r=g+h2(n+g)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } } md=8.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(float(i),float(j)),r=g+h2(n+g)-f; if(dot(mr-r,mr-r)>.00001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return vec3(md,h2(n+mg)); }';
  const flat3 = (uniforms, frag) => new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { lit: { value: 1 }, t: { value: 0 }, ...uniforms }]),
    vertexShader: 'varying vec3 q; varying float vFogDepth; void main(){ q=position; vec4 v=modelViewMatrix*vec4(position,1.); vFogDepth=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform float lit,t; varying vec3 q;\n#include <fog_pars_fragment>\n' + CELLS + frag });
  const wellM = flat3({ k: { value: 0 } }, 'uniform float k; void main(){ float r=length(q.xz)/1.875; vec3 c=cells(q.xz*1.5+3.); float line=1.-smoothstep(.02,.09,c.x), pit=1.-smoothstep(.16,.34,r); float boil=k*smoothstep(.55,1.,sin(c.y*40.+t*(9.+c.z*8.)))*(1.-smoothstep(.2,.9,r)); vec3 o=mix(vec3(.17,.15,.13),vec3(.05,.13,.17),pit); o=mix(o,vec3(.10,.42,.55)*(1.+k),line*(1.-pit)*(.5+.5*k)); o=mix(o,vec3(.85,.97,1.),max(boil*.8,pit*k*.75)); gl_FragColor=vec4(o*lit,(1.-smoothstep(.72,1.,r))*.92);\n#include <fog_fragment>\n}');
  const thinM = flat3({ k: { value: 0 }, open: { value: 0 }, size: { value: 4 }, seed: { value: 0 } }, 'uniform float k,open,size,seed; void main(){ vec2 p=q.xz; float r=length(p)/size, an=atan(p.y,p.x), rim=1.-.06*sin(an*5.+seed)-.04*sin(an*9.); if(r>rim) discard; vec3 c=cells(p*.72+seed*7.3+open*.04*sin(t*1.5)); float mid=1.-smoothstep(k*1.25-.1,k*1.25+.1,r), w=.012+.05*k*mid; float line=1.-smoothstep(w*.4,w+.02,c.x); vec3 ice=mix(vec3(.60,.83,.92),vec3(.84,.95,.99),.5+.5*sin(c.y*9.+p.x*.6))*(.88+.12*c.z); ice=mix(ice,vec3(.97,1.,1.),smoothstep(rim-.09,rim,r)); vec3 deep=vec3(.03,.16,.24)+.05*sin(p.x*3.+t*2.)*sin(p.y*4.-t*1.6); vec3 o=mix(ice,mix(vec3(.30,.55,.68),vec3(.04,.14,.20),k*mid),line*(.45+.55*k*mid)); float gap=step(c.x,open*(.13+.12*c.z)); float gone=step(.62,c.y)*step(.35,open); float hole=max(gap,gone)*step(r,rim-.05*c.z)*step(.01,open); o=mix(o,deep,hole); gl_FragColor=vec4(o*lit,.96);\n#include <fog_fragment>\n}');
  // the jet: a tube of falling and rising streaks, wide at the top where the water turns over
  const jetG = (() => { const q = new THREE.CylinderGeometry(1, 1, 1, 26, 12, true).translate(0, 0.5, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.42 + 0.12 * y + 0.55 * Math.pow(y, 5) - 0.25 * Math.max(0, y - 0.93) * 14 * 0.5; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return q; })();
  const jetM = new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { lit: { value: 1 }, t: { value: 0 } }]), vertexShader: 'uniform float t; varying vec2 v; varying float vFogDepth; void main(){ v=uv; vec3 p=position; p.xz*=1.+.10*sin(uv.x*31.+p.y*7.-t*13.)+.07*sin(uv.x*57.-t*17.); vec4 m=modelViewMatrix*vec4(p,1.); vFogDepth=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float lit,t; varying vec2 v;\n#include <fog_pars_fragment>\nfloat h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); } void main(){ vec2 a=vec2(mod(v.x*26.,26.),v.y*5.-t*7.); float k=n(a)*.6+n(a*vec2(2.,2.3)+9.)*.4; float foam=smoothstep(.42,.75,k)+smoothstep(.72,1.,v.y)*.5+(1.-smoothstep(0.,.14,v.y))*.6; vec3 o=mix(vec3(.42,.74,.90),vec3(.97,1.,1.),clamp(foam,0.,1.)); gl_FragColor=vec4(o*lit,clamp(.34+foam*.55,0.,.95)*(1.-smoothstep(.93,1.,v.y)*step(k,.6)));\n#include <fog_fragment>\n}' });
  const metalM = new THREE.MeshStandardMaterial({ color: '#8b8f98', roughness: 0.35, metalness: 0.75, emissive: '#5a1410', emissiveIntensity: 0.5 }), iceM = new THREE.MeshStandardMaterial({ color: '#a9dcf2', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), snowM = new THREE.MeshLambertMaterial({ color: '#f1f6fb', emissive: '#6b7d92', emissiveIntensity: 0.35 });
  const trapG = merge([new THREE.TorusGeometry(0.62, 0.06, 6, 20).rotateX(Math.PI / 2).translate(0, 0.08, 0), new THREE.CylinderGeometry(0.2, 0.24, 0.08, 10).translate(0, 0.06, 0), ...[...Array(14).keys()].map(i => { const a = i / 14 * 6.283; return new THREE.ConeGeometry(0.07, 0.34, 5).rotateZ(Math.cos(a) * 0.5).rotateX(-Math.sin(a) * 0.5).translate(Math.cos(a) * 0.6, 0.26, Math.sin(a) * 0.6); })]);
  const ballG = (() => { const g = new THREE.IcosahedronGeometry(1.15, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.06 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })(), stony = place0 === 'cliffs' || place0 === 'summit';
  // fire: a sheet of flames with an opening (a hoop to run through, or a gap below to slide under), and a burning ball
  const NOISE = 'float h(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const fireM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: wind }, vertexShader: 'attribute vec4 q; varying vec4 v; void main(){ v=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec4 v; ${NOISE} void main(){ // v: metres sideways from the opening, height, height of the gap below (0 = a hoop), distance to the end of the sheet
      float a=n(vec2(v.x*1.1,v.y*.8-t*3.2)),b=n(vec2(v.x*2.7+9.,v.y*1.9-t*5.4)),c=a*.62+b*.38, low=v.z; float e=low>0.?v.y-low:length(vec2(v.x,max(v.y-2.1,0.)))-${C.HOOP.toFixed(2)};
      float top=smoothstep(5.9,2.2,v.y+(c-.5)*3.4), k=smoothstep(.0,.35,e+(c-.45)*.35)*smoothstep(.2,.62,c*.75+top*.62)*top*smoothstep(0.,.7,v.w); float hot=smoothstep(.75,.0,e)*.55+c*.75;
      vec3 o=mix(vec3(.85,.10,.02),vec3(1.7,.55,.06),smoothstep(.25,.7,hot)); o=mix(o,vec3(2.3,1.6,.62),smoothstep(.72,1.15,hot)); gl_FragColor=vec4(o,k*.94);${END}` });
  const coalM = new THREE.ShaderMaterial({ uniforms: { t: wind }, vertexShader: 'varying vec3 q; varying float f; void main(){ q=position; vec4 v=modelViewMatrix*vec4(position,1.); f=dot(normalize(normalMatrix*normal),normalize(-v.xyz)); gl_Position=projectionMatrix*v; }', fragmentShader: `uniform float t; varying vec3 q; varying float f; ${NOISE} void main(){ float c=n(q.xy*3.1+q.z*2.)*.6+n(q.yz*5.3+t*1.5)*.4; vec3 o=mix(vec3(.13,.05,.03),vec3(1.9,.42,.04),smoothstep(.36,.56,c)); o=mix(o,vec3(2.4,1.7,.6),smoothstep(.6,.8,c)); o+=vec3(1.6,.45,.05)*pow(1.-max(f,0.),2.); gl_FragColor=vec4(o,1.);${END}` });
  const haloG2 = new THREE.PlaneGeometry(5.2, 5.2), blazeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: wind }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; vec4 v=modelViewMatrix*vec4(0.,.35,0.,1.); v.xy+=position.xy; gl_Position=projectionMatrix*v; }', fragmentShader: `uniform float t; varying vec2 q; ${NOISE} void main(){ float c=n(vec2(q.x*3.,q.y*2.4-t*4.5)), r=length(vec2(q.x,q.y*.82-.08)); float k=smoothstep(.95,.35,r+(c-.5)*.75); gl_FragColor=vec4(vec3(1.5,.5,.08)*k,k*.75);${END}` });
  const sheet = (s, gate, low) => { const p = [], q = [], ix = [], W = C.WIDE, n = 26, y0 = C.land(s, 0); for (let i = 0; i <= n; i++) { const u = -W + i / n * W * 2; for (let j = 0; j <= 1; j++) { const y = j ? 6 : low || -1; p.push(u, y, 0); q.push(u - gate, y + y0 - C.land(s, u) * (low ? 0 : 1) - (low ? y0 : 0), low, W - Math.abs(u)); } if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, fireM); m.renderOrder = 2; m.frustumCulled = false; return m; };
  // rock with a way through it: across the path, and where one stretch of the race leads to the next
  const caveM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); caveM.onBeforeCompile = s => tinted(s); caveM.customProgramCacheKey = () => 'cave';
  const passage = (s0, len, gate, w, high, wide, top, deep) => { // everything relative to the middle of the path at s0
    const N = 18, K = Math.max(3, Math.round(len / 3.4)), q = C.rng(Math.round(s0 * 7)), P0 = [], C0 = [], base = C.land(s0, 0), a = col(L.rock), b = col('#8d8474'), dark = col('#17120f'), o = new THREE.Color(), stops = []; let jag = [...Array(N + 1)].map(() => [...Array(K + 3)].map(() => q() - 0.5));
    const inn = i => { const t = i / N * Math.PI, c = -Math.cos(t), y = Math.sin(t); return [gate + w * Math.sign(c) * Math.pow(Math.abs(c), 0.55), high * Math.pow(y, 0.6) - 0.6]; }, out = i => { const t = i / N * 2 - 1; return [t * wide, top * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3)), 0.8) + (Math.abs(t) > 0.97 ? -9 : 0)]; };
    const at = ([u, y], k, j, out1) => { const s = s0 + k / K * len, n = jag[j][Math.min(K, k)] * (out1 ? 1.5 : 0.35); return [C.centre(s) - C.centre(s0) + u + n * 0.5, C.land(s, 0) - base + y + n, -(s - s0) + (k === 0 || k === K ? n * 0.6 : 0)]; };
    const tri = (A, B, D, shade) => { P0.push(...A, ...B, ...D); o.copy(a).lerp(b, q() * 0.55).offsetHSL(0, 0, (q() - 0.5) * 0.06); if (shade) o.lerp(dark, shade); for (let i = 0; i < 3; i++) C0.push(o.r, o.g, o.b); }, quad = (A, B, D, E, shade) => { tri(A, B, D, shade); tri(B, E, D, shade); };
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < K; k++) { const mid = Math.min(k + 0.5, K - k - 0.5) / K * 2; quad(at(inn(i), k, i), at(inn(i + 1), k, i + 1), at(inn(i), k + 1, i), at(inn(i + 1), k + 1, i + 1), deep ? Math.min(0.96, 0.3 + k / K) : 0.35 + 0.35 * mid); quad(at(out(i), k, i, 1), at(out(i + 1), k, i + 1, 1), at(out(i), k + 1, i, 1), at(out(i + 1), k + 1, i + 1, 1), 0); }
      for (const k of [0, K]) for (let m = 0; m < 3; m++) { const mix = (i, m) => { const A = at(inn(i), k, i), B = at(out(i), k, i, 1), t = m / 3, z = m === 1 || m === 2 ? jag[i][m] * 1.1 : 0; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t + z]; }; quad(mix(i, m), mix(i + 1, m), mix(i, m + 1), mix(i + 1, m + 1), m ? 0 : 0.18); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C0, 3)); g.computeVertexNormals(); const m = solid(g, caveM); m.frustumCulled = false; return m;
  };
  const nightM = new THREE.MeshBasicMaterial({ color: '#070605', side: THREE.DoubleSide, fog: false }), glimM = new THREE.MeshBasicMaterial({ color: '#8fe3ff' }), glimG = new THREE.OctahedronGeometry(0.16);
  // floating logs from bank to bank
  const floatG = (() => { const g = new THREE.CylinderGeometry(0.4, 0.44, 5.6, 9, 1).toNonIndexed(), p = g.attributes.position, c = [], a = col('#6a7a3a'), b = col('#5d4630'), o = new THREE.Color(); for (let i = 0; i < p.count; i++) { o.copy(b).lerp(a, Math.max(0, Math.min(1, 0.4 - p.getX(i) * 2))); c.push(o.r, o.g, o.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g.rotateZ(Math.PI / 2); })(), rafts = (it) => { const n = Math.round((it.u1 - it.u0) / 5.2), m = new THREE.InstancedMesh(floatG, bark, n * 2); m.userData.n = n; m.frustumCulled = false; m.castShadow = true; return m; };
  // the avalanche: a rolling wall of snow
  const flood = place0 === 'snow' ? new THREE.InstancedMesh(ballG, snowM, 70) : null; if (flood) { flood.frustumCulled = false; flood.visible = false; world.add(flood); }
  // pikes and whirlpools in the lake
  const pikeG = merge([loft([[-1.05, 0.03, 0.1], [-0.7, 0.1, 0.13], [0, 0.19, 0.22], [0.5, 0.17, 0.18], [0.85, 0.12, 0.09], [1.15, 0.05, 0.03]].map(([z, x, y]) => ({ p: [0, 0, z], r: [x, y] })), (x, y, z) => col(y > 0.02 ? '#4c6638' : '#d9dcbf').offsetHSL(0, 0, 0.05 * Math.sin(z * 22)), 12), loft([{ p: [0, 0, -0.95], r: [0.02, 0.05] }, { p: [0, 0, -1.4], r: [0.02, 0.34] }], one('#8a5a34'), 8), loft([{ p: [0, 0.12, -0.35], r: [0.02, 0.16] }, { p: [0, 0.42, -0.62], r: [0.01, 0.03] }], one('#8a5a34'), 8), ball(0.04, '#ffd23c', 0.12, 0.08, 0.75), ball(0.04, '#ffd23c', -0.12, 0.08, 0.75)]);
  const pikes = L.water === undefined ? [] : C.PIKES.map(() => { const m = new THREE.Mesh(pikeG, coatM); m.scale.setScalar(1.25); world.add(m); return m; });
  if (L.water !== undefined) { const swirl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: wind }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec2 q; void main(){ float r=length(q),a=atan(q.y,q.x); float w=sin(a*3.+log(r+.03)*7.+t*5.); float k=smoothstep(1.,.55,r); vec3 c=mix(vec3(.02,.12,.16),vec3(.92,.98,1.),smoothstep(.35,.95,w)*smoothstep(.06,.3,r)); gl_FragColor=vec4(c,k*(.35+.5*smoothstep(.3,.9,w)+.6*smoothstep(.35,.0,r))); }' }); for (const [s, u] of C.WHIRLS) put(new THREE.Mesh(new THREE.CircleGeometry(4.6, 40).rotateX(-Math.PI / 2), swirl), s, u, L.water + 0.05); }
  const shared = new Set([jetG, floatG, haloG2, glimG, thornG, toadG, haloG, trapG, ballG, clodG, dropG, shadeG, limbG, twigG, ...rocks]);
  // Put this round's obstacles, food, trees and mud in place, and take away the last round's.
  function setRound(race) {
    for (const h of hits.splice(0)) h.end();
    for (const [, g] of tile) { world.remove(g); g.traverse(m => { if (m.isMesh && !shared.has(m.geometry) && !Object.values(FOOD).includes(m.geometry) && m.geometry !== berryG) m.geometry.dispose(); }); }
    look = {}; tile = []; plant(race); setMissions(race);
    const muds = race.items.filter(i => i.type === 'mud');
    for (const c of chunks) { const mine = muds.filter(m => m.s > c.s0 - 8 && m.s < c.s0 + 58); if (!mine.length && !c.wet) continue; c.wet = mine.length > 0; c.a.array.set(c.own); for (let i = 0; i < c.pos.count && mine.length; i++) { const s = -c.pos.getZ(i), u = c.pos.getX(i) - C.centre(s); if (Math.abs(u) < 12) for (const m of mine) { const d = Math.hypot(m.s - s, m.u - u); if (d < m.r + 0.8) { tintc.fromBufferAttribute(c.a, i).lerp(place0 === 'snow' ? cIce : cMud, (place0 === 'snow' ? 0.6 : 1) * (1 - THREE.MathUtils.smoothstep(d, m.r - 0.6, m.r + 0.8))); c.a.setXYZ(i, tintc.r, tintc.g, tintc.b); } } } c.a.needsUpdate = true; }
    for (const it of race.items) {
      const g = new THREE.Group(), y = C.ground(it.s, it.u ?? 0);
      if (it.type === 'log') { const len = it.u1 - it.u0 + 1.5, m = solid(cross(len, 0.42, mossy(0.42))); m.rotation.y = C.slope(it.s) * 0; g.add(m); for (const e of [-1, 1]) { const c = solid(new THREE.CylinderGeometry(0.38, 0.4, 0.08, 14).rotateZ(Math.PI / 2), cutM); c.position.x = e * len / 2; g.add(c); } put(g, it.s, (it.u0 + it.u1) / 2, C.land(it.s, 0) + 0.34); }
      else if (it.type === 'roots') { // three arching roots
        const len = it.u1 - it.u0 + 2; for (const [z, rad, k] of [[-0.42, 0.17, 1], [0.05, 0.23, 2], [0.45, 0.15, 3]]) { const n = Math.round(len / 1.5), rings = []; for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * len; rings.push({ p: [x, 0.14 + 0.2 * Math.sin(i * 1.7 + k * 2 + it.s), 0], r: [rad, rad] }); } const m = solid(alongX(rings, mossy(rad), 7, 2)); m.position.z = z; m.rotation.y = 0.025 * (k - 2); g.add(m); }
        put(g, it.s, (it.u0 + it.u1) / 2, C.land(it.s, 0)); }
      else if (it.type === 'rock') { for (const [x, z, k, n] of [[0, 0, 0.95, 0], [0.62, 0.35, 0.5, 1], [-0.6, 0.3, 0.42, 0]]) { const m = solid(rocks[n], rockM); m.position.set(x, k * 0.42, z); m.scale.setScalar(k); m.rotation.y = it.s + x; g.add(m); } put(g, it.s, it.u, y); }
      else if (it.type === 'toadstool') { for (const [x, z, k] of [[0, 0, 1.55], [0.6, 0.25, 1], [-0.55, 0.3, 0.85], [0.1, -0.6, 0.75]]) { const t = new THREE.Mesh(toadG, coatM); t.castShadow = true; t.position.set(x, 0, z); t.scale.setScalar(k); t.rotation.set(z * 0.2, x * 9, -x * 0.2); g.add(t); } g.rotation.y = it.s; put(g, it.s, it.u, y); }
      else if (it.type === 'branch') {
        const len = it.u1 - it.u0 + 4, b = solid(cross(len, 0.2, wood, 0.12)); g.add(b); const cl = new THREE.Mesh(crown([...Array(Math.round(len / 2.6)).keys()].map(i => [(i + 0.5) * 2.6 - len / 2, 0.75, 0, 0.95, 0.5]), len * 4, 0.6, it.s), oakM); cl.castShadow = true; g.add(cl);
        for (const e of [-1, 1]) { const u = e < 0 ? it.u0 - 1.6 : it.u1 + 1.6; if (Math.abs(u) > 9.5) { const t = solid(trunk(7, 0.34, '#5a4634', '#3d2f23', 0)); t.position.set(e * len / 2 * 0.98, C.ground(it.s, u) - C.land(it.s, 0) - 1.75, 0); g.add(t); } else { const t = solid(loft([{ p: [0, -2, 0], r: [0.2, 0.2] }, { p: [0.1, -0.8, 0], r: [0.17, 0.17] }, { p: [0, 0.1, 0], r: [0.19, 0.19] }], wood, 8)); t.position.x = e * len / 2 * 0.86; g.add(t); } }
        for (let i = 0; i < len / 1.6; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), oakM); q.position.set((i + 0.5) * 1.6 - len / 2, -0.32, 0); q.rotation.y = i; g.add(q); }
        put(g, it.s, (it.u0 + it.u1) / 2, C.land(it.s, 0) + 1.75);
      } else if (it.type === 'thorn') { g.add(solid(thornG)); const q = C.rng(it.id); for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(berryG, redM), a = q() * 6.3, d = 0.35 + q() * 0.6; b.position.set(Math.cos(a) * d, 0.35 + q() * 0.6, Math.sin(a) * d); g.add(b); } const f = new THREE.Mesh(crown([[0, 0.5, 0, 0.75, 0.6]], 12, 0.32, 40), fernM); g.add(f); g.rotation.y = it.id; put(g, it.s, it.u, y); }
      else if (it.type === 'stump') { const m = solid(loft([{ p: [0, -0.3, 0], r: [0.85, 0.85] }, { p: [0, 0.15, 0], r: [0.6, 0.6] }, { p: [0, 0.72, 0], r: [0.52, 0.52] }], mossy(0.7), 12)), t = solid(new THREE.CylinderGeometry(0.5, 0.52, 0.06, 14), cutM); t.position.y = 0.74; g.add(m, t); put(g, it.s, it.u, y); }
      else if (it.type === 'food') { const m = new THREE.Mesh(FOOD[it.food] ||= meals[it.food](), coatM); m.castShadow = true; m.scale.setScalar(it.pts > 10 ? 1.7 : 1.25); g.add(m); if (it.pts > 10) { const h = new THREE.Mesh(haloG, haloM); h.position.y = -0.42; g.add(h); } put(g, it.s, it.u, C.baseY(it) + 0.62); g.userData.spin = g.position.y; }
      else if (it.type === 'leaf') { const m = new THREE.Mesh(loft([{ p: [0, -0.5, 0], r: [0.02, 0.02] }, { p: [0, -0.15, 0], r: [0.34, 0.05] }, { p: [0, 0.2, 0], r: [0.28, 0.045] }, { p: [0, 0.6, 0], r: [0.01, 0.01] }], (x, yy) => col(Math.abs(x) < 0.03 ? '#e9f5b0' : '#4fae3d'), 12), leafM); g.add(m); put(g, it.s, it.u, C.baseY(it) + 1); g.userData.spin = g.position.y; }
      else if (it.type === 'mud') { const m = new THREE.Mesh(new THREE.CircleGeometry(it.r, 44).rotateX(-Math.PI / 2), it.ice ? iceM : mudM), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const an = (i - 1) / 44 * 6.2832, k = i ? 1 + 0.11 * Math.sin(an * 3 + it.id) + 0.06 * Math.sin(an * 5) : 1, x = p.getX(i) * k, z = p.getZ(i) * k; p.setXYZ(i, x + C.centre(it.s - z) - C.centre(it.s), C.land(it.s - z, it.u + x) - C.land(it.s, it.u) + 0.13, z); } m.geometry.computeVertexNormals(); m.receiveShadow = true; g.add(m); put(g, it.s, it.u, C.land(it.s, it.u)); }
      else if (it.type === 'geyser') { // a cracked wet patch, and the jet that stands on it
        const patch = new THREE.Mesh(sheetOn(it, it.r * 1.25, 3), wellM), jet = new THREE.Mesh(jetG, jetM), foam = new THREE.Mesh(jetG, jetM); patch.onBeforeRender = () => { wellM.uniforms.k.value = it.state === 'warn' ? 0.35 + it.t * 0.7 : it.state === 'burst' ? 1 : 0; wellM.uniformsNeedUpdate = true; };
        jet.renderOrder = foam.renderOrder = 3; g.add(patch, jet, foam); g.userData.jet = [jet, foam]; put(g, it.s, it.u, C.land(it.s, it.u)); }
      else if (it.type === 'thin') { const m = new THREE.Mesh(sheetOn(it, it.r, 5), thinM); m.onBeforeRender = () => { const v = thinM.uniforms; v.k.value = it.state === 'whole' ? 0 : it.state === 'crack' ? it.t / 0.75 : 1; v.open.value = it.state === 'broken' ? Math.min(1, it.t * 2.5) : 0; v.size.value = it.r; v.seed.value = it.id; thinM.uniformsNeedUpdate = true; }; g.add(m); put(g, it.s, it.u, C.land(it.s, it.u)); }
      else if (it.type === 'hole') { const N = 40, p = [0, 0, 0], ix = [], land = (x, z) => C.land(it.s - z, it.u + x) - C.land(it.s, it.u); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, k = it.r * (1 + 0.05 * Math.sin(a * 3 + it.id) + 0.03 * Math.sin(a * 7)), x = Math.cos(a) * k, z = Math.sin(a) * k; p.push(x, land(x, z), z); if (i < N) ix.push(0, i + 2, i + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.map((v, i) => i % 3 === 1 ? v + 0.1 : v), 3)); q.setAttribute('rad', new THREE.Float32BufferAttribute(new Array(N + 2).fill(it.r * 1.08), 1)); q.setIndex(ix); g.add(new THREE.Mesh(q, holeM));
        const m = new THREE.InstancedMesh(clodG, rockM, 13); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + Math.sin(i * 5 + it.id) * 0.15, x = Math.cos(a) * it.r * 1.1, z = Math.sin(a) * it.r * 1.1; Q.setFromAxisAngle(UP, a * 3); m.setMatrixAt(i, M.compose(P.set(x, land(x, z) + 0.05, z), Q, S.set(0.3, 0.17 + 0.07 * Math.sin(i * 3), 0.24))); } m.receiveShadow = true; m.frustumCulled = false; g.add(m); put(g, it.s, it.u, C.land(it.s, it.u)); }
      else if (it.type === 'fall') { const limb = new THREE.Group(), b = stony ? solid(rocks[0], rockM) : solid(limbG), t = new THREE.Mesh(stony ? rocks[1] : twigG, stony ? rockM : oakM), ring = new THREE.Mesh(dropG, dropM), shade = new THREE.Mesh(shadeG, shadeM); if (stony) { b.scale.setScalar(0.95); t.scale.setScalar(0.5); t.position.set(0.7, 0, 0.5); } limb.add(b, t); limb.rotation.y = it.id % 3 * 0.35 - 0.35; ring.renderOrder = 2; shade.renderOrder = 1; ring.position.y = shade.position.y = 0.12; g.add(limb, ring, shade); g.userData.drop = { limb, ring, shade }; put(g, it.s, it.u, y); }
      else if (it.type === 'trap') { const m = solid(trapG, metalM); g.add(m); put(g, it.s, it.u, y); }
      else if (it.type === 'ball') { const m = solid(ballG, snowM); g.add(m); g.userData.ball = m; put(g, it.s, it.u, y); }
      else if (it.type === 'ring') { // a hoop in a wall of fire
        g.add(sheet(it.s, it.gate, 0)); const rings = [], R = C.HOOP + 0.12; for (let i = 0; i <= 20; i++) { const t = -0.32 + i / 20 * (Math.PI + 0.64), lift = C.land(it.s, it.gate) - C.land(it.s, 0) + 2.1; rings.push(new THREE.Vector3(it.gate + Math.cos(t) * R, lift + Math.sin(t) * R, 0)); } rings.unshift(new THREE.Vector3(it.gate + R, -0.5, 0)); rings.push(new THREE.Vector3(it.gate - R, -0.5, 0)); g.add(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rings), 30, 0.13, 6), hoopM)); put(g, it.s, 0, C.land(it.s, 0)); }
      else if (it.type === 'flame') { // a curtain of fire with a gap below it
        g.add(sheet(it.s, 0, 1.25)); const bar = solid(new THREE.CylinderGeometry(0.11, 0.11, C.WIDE * 2, 8).rotateZ(Math.PI / 2), hoopM); bar.position.y = 1.25; g.add(bar); for (const e of [-1, -0.36, 0.36, 1]) if (Math.abs(e) === 1) { const t = solid(new THREE.CylinderGeometry(0.2, 0.26, 7, 8), hoopM); t.position.set(e * C.WIDE, 1.5, 0); g.add(t); } put(g, it.s, 0, C.land(it.s, 0)); }
      else if (it.type === 'cave') { const W = C.CAVE; g.add(passage(it.s, it.len, it.gate, W.w, 5.2, W.wide + 2, 7.4)); const q = C.rng(it.id + 3); for (let i = 0; i < 12; i++) { const d = (i + 0.5) / 12 * it.len, side = i % 2 ? 1 : -1, m = new THREE.Mesh(glimG, glimM); m.position.set(C.centre(it.s + d) - C.centre(it.s) + it.gate + side * (W.w - 0.28), C.land(it.s + d, 0) - C.land(it.s, 0) + 0.7 + q() * 2.2, -d); m.scale.set(1, 1.8, 1); g.add(m); } put(g, it.s, 0, C.land(it.s, 0)); }
      else if (it.type === 'raft') { g.add(rafts(it)); put(g, it.s, 0, L.ford); }
      else if (it.type === 'roll') { const m = solid(ballG, coalM), b = new THREE.Mesh(haloG2, blazeM); m.scale.setScalar(1.12); b.renderOrder = 3; g.add(m, b); g.userData.come = m; g.userData.blaze = b; put(g, it.s, it.u, y); }
      look[it.id] = g; tile.push([it, g]);
    }
    for (const m of mouths.splice(0)) { world.remove(m); m.children.forEach(o => o.geometry.dispose()); }
    const mouth = (s, len, back) => { const g = new THREE.Group(); g.add(passage(s, len, 0, 9.6, 8.5, 62, 17, !back)); const w = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), nightM); const d = back ? 0.3 : len - 0.5; w.position.set(C.centre(s + d) - C.centre(s), 4, -d); g.add(w); put(g, s, 0, C.land(s, 0)); mouths.push(g); };
    if (race.ends && race.ends[race.part] < C.LENGTH) mouth(race.ends[race.part] - 8, 13); if (race.part) mouth(-13, 12, true);
  }
  // finish: two posts and a garland where the forest meets the lake
  { const g = new THREE.Group(); for (const e of [-1, 1]) { const t = solid(trunk(5.4, 0.3, '#75583d', '#4c3823', 0)); t.position.x = e * 9.6; g.add(t); } const rope = solid(alongX([{ p: [-9.6, 5.1], r: [0.1, 0.1] }, { p: [0, 4.2], r: [0.1, 0.1] }, { p: [9.6, 5.1], r: [0.1, 0.1] }], wood)); g.add(rope, new THREE.Mesh(crown([...Array(9).keys()].map(i => [(i - 4) * 2.3, 4.2 + Math.pow((i - 4) / 4, 2) * 0.9, 0, 0.7]), 90, 0.42, 60), birchM)); put(g, C.LENGTH, 0, C.land(C.LENGTH, 0)); }
  // small moving lights: seeds drifting in the sun
  const motes = (() => { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = r() * 50 - 25; p[i * 3 + 1] = r() * 12; p[i * 3 + 2] = r() * 50 - 25; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffeec2', size: 0.07, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; scene.add(m); return m; })();
  const dot = canvas(32, 32, g => { const k = g.createRadialGradient(16, 16, 1, 16, 16, 15); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 32, 32); });
  motes.material.map = dot; motes.material.size = 0.13;
  // dust and splashes
  const bits = (() => { const n = 160, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-999), c = new Float32Array(n * 3), life = new Float32Array(n), vel = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 0.26, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false })); m.frustumCulled = false; scene.add(m); let at = 0;
    return { burst(pos, tone, count, power) { const k = col(tone); for (let i = 0; i < count; i++) { at = (at + 1) % n; p.set([pos.x + (Math.random() - 0.5) * 0.5, pos.y + 0.1, pos.z + (Math.random() - 0.5) * 0.5], at * 3); vel.set([(Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.5) * power], at * 3); c.set([k.r, k.g, k.b], at * 3); life[at] = 0.5 + Math.random() * 0.5; } g.attributes.color.needsUpdate = true; },
      update(dt) { for (let i = 0; i < n; i++) if (life[i] > 0) { life[i] -= dt; vel[i * 3 + 1] -= 7 * dt; for (let k = 0; k < 3; k++) p[i * 3 + k] += vel[i * 3 + k] * dt; if (life[i] <= 0) p[i * 3 + 1] = -999; } g.attributes.position.needsUpdate = true; } }; })();

  // rain and snow fall in a box that moves with the camera
  const weather = (kind, n) => {
    const g = new THREE.BufferGeometry(), q = C.rng(kind.length), k = kind === 'rain' ? 2 : 1, p = new Float32Array(n * k * 3), e = new Float32Array(n * k * 2);
    for (let i = 0; i < n; i++) { const a = [q() * 40, q() * 22, q() * 40], z = q(); for (let j = 0; j < k; j++) { p.set(a, (i * k + j) * 3); e.set([j, z], (i * k + j) * 2); } } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 2));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: wind, cam: { value: V() }, gust: { value: 0 }, tone: { value: new THREE.Color('#ffffff') }, px: { value: 600 } },
      vertexShader: `attribute vec2 e; uniform float t,gust,px; uniform vec3 cam; varying float a; void main(){ vec3 b=vec3(40.,22.,40.),v=${kind === 'rain' ? 'vec3(gust*5.,-(21.+e.y*7.),2.)' : 'vec3(gust*6.+.6,-(1.5+e.y*1.4+gust),gust*3.)'};
        vec3 p=position+v*t${kind === 'rain' ? '' : '+vec3(sin(t*1.3+e.y*40.),0.,cos(t*1.1+e.y*70.))*.5'}; p=mod(p-cam,b)-b*vec3(.5,.42,.5)+cam; ${kind === 'rain' ? 'p-=v*.042*e.x;' : ''} vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; a=smoothstep(${kind === 'rain' ? '.8,2.5' : '.6,1.6'},d)*smoothstep(21.,13.,d)${kind === 'rain' ? '*(.5+.5*e.x)' : ''}; gl_Position=projectionMatrix*m; ${kind === 'rain' ? '' : 'gl_PointSize=clamp(px*(.07+.09*e.y)/d,2.,18.);'} }`,
      fragmentShader: `uniform vec3 tone; varying float a; void main(){ ${kind === 'rain' ? 'gl_FragColor=vec4(tone,a*.75);' : 'float r=length(gl_PointCoord-.5); gl_FragColor=vec4(tone,a*smoothstep(.5,.12,r)*.95);'} }` });
    const m = kind === 'rain' ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.userData.n = n * k; scene.add(m); return m;
  }, rain = weather('rain', 3600), snow = weather('snow', 3200), calmLevel = { rain: 0, snow: 0, wind: 0.3, view: 1 };
  // As the race gets tight: the light grows hotter and harder, the haze closes in, the wind picks up and leaves fly past.
  const HEAT = { green: '#ff8a3a', white: '#ffb27a', sky: '#ffb050', sunset: '#ff5a3c', night: '#7f8cff' }, plain = { sun: new THREE.Color(), sunI: 1, fog: new THREE.Color(), near: 38, far: 230 }, heat = new THREE.Color(), dim = new THREE.Color(); let tense = 0;
  const streaks = (() => {
    const n = 90, q = C.rng(77), p = new Float32Array(n * 6), e = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = q() * 6.283, d = 2.6 + q() * 5, z = q() * 40, w = q(); for (let j = 0; j < 2; j++) { p.set([Math.cos(a) * d, Math.sin(a) * d * 0.7, z], (i * 2 + j) * 3); e.set([j, w], (i * 2 + j) * 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 2));
    const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: wind, k: { value: 0 }, tone: { value: new THREE.Color('#fff4d8') } }, vertexShader: 'attribute vec2 e; uniform float t,k; varying float a; void main(){ vec3 q=position; q.z=mod(q.z+t*(26.+e.y*16.),40.)-34.-e.x*(1.2+2.6*k); vec4 m=modelViewMatrix*vec4(q,1.); a=k*(1.-e.x)*smoothstep(-34.,-20.,q.z)*(.35+.65*e.y); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 tone; varying float a; void main(){ gl_FragColor=vec4(tone,a*.6); }' }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m); return m; })();
  const flying = (() => {
    const n = 46, white = place0 === 'snow' || place0 === 'summit', g = white ? new THREE.IcosahedronGeometry(0.06, 0) : loft([{ p: [0, 0, -0.15], r: [0.008, 0.008] }, { p: [0, 0.02, 0], r: [0.075, 0.008] }, { p: [0, 0, 0.16], r: [0.004, 0.004] }], one('#ffffff'), 6, 1), m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }), n), q = C.rng(31), l = [];
    for (let i = 0; i < n; i++) { l.push({ x: q() * 22 - 11, y: 0.3 + q() * 5, z: q() * 36, v: 0.7 + q() * 0.7, r: q() * 6 }); m.setColorAt(i, white ? tintc.set('#ffffff') : tintc.set(['#e0a93a', '#c9682a', '#a8b84a', '#d9c25a'][i % 4])); }
    m.frustumCulled = false; m.visible = false; scene.add(m); return { m, l }; })();
  function feel(k, dt, cam, at, s) {
    tense = k; const u = waterM.uniforms.fogc.value; sun.color.copy(plain.sun).lerp(heat, Math.min(0.75, k * 0.95)); sun.intensity = plain.sunI * (1 + 0.45 * k); if (!(flashT > 0)) hemi.intensity = hemiI * (1 - 0.3 * k);
    scene0.fog.color.copy(plain.fog).lerp(dim, k * 0.42); u.copy(scene0.fog.color); scene0.fog.near = plain.near * (1 - 0.3 * k); scene0.fog.far = plain.far * (1 - 0.28 * k);
    const go = still ? 0 : Math.min(1, Math.max(0, (k - 0.25) / 0.55)); streaks.visible = go > 0.02; if (go > 0.02) { streaks.material.uniforms.k.value = go; streaks.position.set(cam.x, cam.y, cam.z); streaks.rotation.y = -Math.atan(C.slope(s)); }
    flying.m.visible = go > 0.02; if (go > 0.02) { for (const [i, o] of flying.l.entries()) { o.z += dt * o.v * (6 + 12 * k); o.x += dt * o.v * 2.4; if (o.z > 36) { o.z -= 36; o.x = Math.random() * 22 - 11; } if (o.x > 12) o.x -= 24; Q.setFromEuler(turn.set(wind.value * 4 * o.v + o.r, o.r + wind.value * 3, wind.value * 2)); const big = Math.min(1, go * 3 - i / 46 * 2 + 0.4); flying.m.setMatrixAt(i, M.compose(P.set(at.x + o.x, at.y + o.y + Math.sin(wind.value * 2 + o.r) * 0.5, at.z - 30 + o.z), Q, S.setScalar(Math.max(0.001, big) * 1.3))); } flying.m.instanceMatrix.needsUpdate = true; }
  }
  const turn = new THREE.Euler();
  let now = calmLevel, flashT = 0, nextFlash = 5, hemiI = 2.5;
  // grey clouds for rain, white land for snow, less far to see
  function setWeather(id, lv) {
    now = lv; const wet = Math.min(1, lv.rain) * 0.72, white = Math.min(1, lv.snow * 1.2), dark = id === 'night' ? 0.16 : id === 'sunset' ? 0.62 : 1, grey = (u, a, k) => u.value.lerp(tintc.setRGB(...a.map(v => v * dark)), k);
    for (const [k, a, b] of [['cLo', [.42, .46, .47], [.80, .84, .88]], ['cMid', [.27, .31, .33], [.62, .69, .76]], ['cHi', [.16, .19, .21], [.42, .51, .60]], ['cCl', [.34, .37, .39], [.88, .91, .94]]]) { grey(SKY[k], a, wet); grey(SKY[k], b, white * 0.75); }
    SKY.cSun.value.multiplyScalar(1 - wet * 0.9 - white * 0.25); tintc.setRGB(...(white ? [.74, .79, .84] : [.36, .40, .41]).map(v => v * dark)); scene0.fog.color.lerp(tintc, Math.max(wet, white * 0.8)); waterM.uniforms.fogc.value.copy(scene0.fog.color);
    sun.intensity *= 1 - wet * 0.72 - white * 0.3; hemi.intensity *= 1 - wet * 0.12; hemiI = hemi.intensity; scene0.fog.near = 38 * lv.view; scene0.fog.far = 230 * lv.view; far.visible = lv.view > 0.7;
    if (white) { TINT.uT.value.set(id === 'night' ? '#8fa6cc' : '#f4f9ff'); TINT.uA.value = 0.62 + white * 0.33; TINT.uP.value = 0.45 + white * 0.4; }
    rain.visible = lv.rain > 0; rain.geometry.setDrawRange(0, Math.round(rain.userData.n * Math.min(1, lv.rain) / 2) * 2); snow.visible = lv.snow > 0; snow.geometry.setDrawRange(0, Math.round(snow.userData.n * Math.min(1, lv.snow / 1.3))); rain.material.uniforms.gust.value = snow.material.uniforms.gust.value = lv.wind - 0.3;
    rain.material.uniforms.tone.value.set(id === 'night' ? '#7f95c0' : '#dbe6ea'); snow.material.uniforms.tone.value.set(id === 'night' ? '#b9c8ea' : '#ffffff'); holeM.uniforms.lit.value = dark * (1 - wet * 0.4); wellM.uniforms.lit.value = thinM.uniforms.lit.value = jetM.uniforms.lit.value = 0.25 + dark * 0.75; motes.visible = !lv.rain && !lv.snow; flashT = 0; nextFlash = 4;
  }
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function blow(dt, cam, onFlash) {
    if (rain.visible) rain.material.uniforms.cam.value.copy(cam); if (snow.visible) { snow.material.uniforms.cam.value.copy(cam); snow.material.uniforms.px.value = innerHeight; }
    if (!now.storm) return; if (flashT > 0) { flashT = Math.max(0, flashT - dt); hemi.intensity = hemiI + (still ? 0 : 5 * (flashT / 0.35) ** 2); } else if ((nextFlash -= dt) <= 0) { flashT = 0.35; nextFlash = 9 + Math.random() * 11; onFlash?.(); }
  }
  function setTheme(id, lv = calmLevel) {
    const T = THEMES[id] || THEMES.green, set = (u, a) => u.value.setRGB(...a);
    set(SKY.cLo, T.lo); set(SKY.cMid, T.mid); set(SKY.cHi, T.hi); set(SKY.cCl, T.cloud); SKY.cSun.value.set(T.sun).multiplyScalar(id === 'night' ? 0.55 : 1);
    scene0.fog.color.set(T.fog); waterM.uniforms.fogc.value.set(T.fog); waterM.uniforms.dim.value = id === 'night' ? 0.3 : 1;
    sun.color.set(T.sun); sun.intensity = T.sunI; hemi.color.set(T.sky); hemi.groundColor.set(T.earth); hemi.intensity = T.skyI;
    TINT.uT.value.set(T.tint); TINT.uA.value = T.amt; TINT.uP.value = T.path; far.traverse(m => m.material?.color.set(T.far)); motes.material.color.set(T.mote); motes.material.size = id === 'white' ? 0.2 : 0.13;
    setWeather(id, lv); plain.sun.copy(sun.color); plain.sunI = sun.intensity; plain.fog.copy(scene0.fog.color); plain.near = scene0.fog.near; plain.far = scene0.fog.far; heat.set(HEAT[id] || HEAT.green); dim.copy(heat).multiplyScalar(0.55);
  }
  setRound(race);
  let low = 0; // 0 = full detail, 1 and 2 are for slower computers
  return {
    place: place0, dispose() { scene0.remove(scene); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } o.dispose?.(); }); sun.shadow.map?.dispose(); },
    sun, bits, get look() { return look; }, setRound, setTheme, hit, hitTree, setQuality(q) { low = q; sun.shadow.mapSize.setScalar(q ? 1024 : 2048); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.castShadow = q < 2; }, get quality() { return low; },
    storm: null, waterM,
    get tense() { return tense; },
    update(dt, cam, at, race, back, k = 0) {
      blow(dt, cam, this.storm); feel(k, dt, cam, at, race.player.s);
      wind.value += dt * (1 + 0.5 * k); waterM.uniforms.t.value += dt; wellM.uniforms.t.value = thinM.uniforms.t.value = jetM.uniforms.t.value = wind.value; sky.position.copy(cam); far.position.set(cam.x, 0, cam.z);
      sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN, 70);
      motes.position.set(cam.x, at.y - 1, cam.z); motes.rotation.y += dt * 0.02;
      for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].t -= dt) <= 0) { hits[i].end(); hits.splice(i, 1); }
      redS.emissiveIntensity = 0.75 + 0.45 * Math.sin(wind.value * 14); for (const m of redL.values()) m.emissiveIntensity = redS.emissiveIntensity; for (const k in beams) beams[k].visible = !race.found.includes(k);
      const cs = -cam.z, nearD = low > 2 ? 24 : low ? 34 : 38, high = Math.max(0, cam.y - at.y - 12);
      lake.visible = cs > 640; // farther away it is lost in the haze
      for (const g of groups) { const d = Math.abs(g.s - cs), show = g.s > cs - (back ? 200 : 60) && d < 270 - Math.min(low, 2) * 50, close = d + high < nearD; for (const m of g.near) m.visible = show && close; for (const m of g.far) m.visible = show && !close; for (const m of g.detail) m.visible = show && d + high * 1.5 < (low > 1 ? 30 : low ? 40 : 53); }
      for (const [it, g] of tile) { const d = it.s - cs; g.visible = !it.gone && d > (back ? -120 : -30) && d < (it.type === 'food' || it.type === 'hole' ? 95 : it.type === 'geyser' || it.type === 'thin' ? 130 : it.type === 'log' || it.type === 'branch' || it.type === 'raft' || C.GATES.includes(it.type) || it.type === 'fall' ? 200 : 105) + high; if (g.userData.spin) { g.rotation.y += dt * 1.8; g.position.y = g.userData.spin + Math.sin(wind.value * 2.4 + it.s) * 0.09; } }
      for (const [it, g] of tile) {
        if (g.userData.jet) { const [a, b] = g.userData.jet, on = it.h > 0.05; a.visible = on; b.visible = on || it.state === 'warn'; if (g.visible) { a.scale.set(1.5, Math.max(0.1, it.h), 1.5); const low2 = it.state === 'warn' ? 0.3 + 0.15 * Math.sin(wind.value * 30) : it.h * 0.38; b.scale.set(on ? 2.3 : 0.8, Math.max(0.05, low2), on ? 2.3 : 0.8); if (dt && on && Math.random() < 0.5) bits.burst(P.copy(g.position).add({ x: 0, y: it.h, z: 0 }), '#e8f8ff', 2, 4); } }
        if (g.userData.ball) { g.visible = !it.gone && it.state === 'roll'; if (g.visible) { C.toWorld(it.s, it.u, Math.max(C.ground(it.s, it.u), C.land(it.s, 0) - 3) + 1.05, g.position); g.userData.ball.rotation.z = it.roll / 1.15; if (Math.random() < 0.3) bits.burst(g.position, '#ffffff', 2, 3); } }
        if (it.type === 'roll') { g.visible = !it.gone && it.state === 'roll' && it.s > cs - 6; if (g.visible) { C.toWorld(it.s, it.u, Math.max(C.ground(it.s, it.u), C.land(it.s, 0) - 3) + 1.2, g.position); const b = g.userData.come; b.rotation.x = it.roll / 1.3; b.material = it.hot ? coalM : snowM; g.userData.blaze.visible = !!it.hot; if (dt && Math.random() < 0.5) bits.burst(P.copy(g.position), it.hot ? '#ff8a2a' : '#ffffff', 2, 3.5); } }
        if (it.type === 'raft' && g.visible) { const m = g.children[0], n = m.userData.n, w = wind.value; for (let i = 0; i < n * 2; i++) { const k = i % n, row = i < n ? 0 : 1, u = it.u0 + (k + 0.5 + row * 0.35) * 5.2; Q.setFromEuler(turn.set(Math.sin(w * 0.9 + i) * 0.1, 0.04 * Math.sin(i * 3), 0.035 * Math.sin(w * 1.3 + i * 1.7))); m.setMatrixAt(i, M.compose(P.set(u, 0.1 + 0.07 * Math.sin(w * 1.5 + k * 0.8), row ? -0.45 : 0.42), Q, S.setScalar(1))); } m.instanceMatrix.needsUpdate = true; }
        if (it.flat && g.scale.y > 0.2) g.scale.y = Math.max(0.2, g.scale.y - dt * 5); const f = g.userData.drop; if (!f || !g.visible) continue;
        const up = it.state === 'up', air = it.state === 'warn' || it.state === 'falling'; f.limb.visible = !up; f.ring.visible = f.shade.visible = air; if (up) continue; C.toWorld(it.s, it.u, C.ground(it.s, it.u), g.position);
        f.limb.position.y = it.state === 'warn' ? 13 - it.t * 0.6 : it.state === 'falling' ? 0.25 + (it.h ?? 13) : 0.25; f.limb.rotation.z = it.state === 'warn' ? Math.sin(it.t * 40) * 0.06 : it.state === 'falling' ? it.t * 1.2 : 0.05; f.ring.scale.setScalar(1 + 0.08 * Math.sin(wind.value * 16)); f.shade.scale.setScalar(it.state === 'warn' ? 0.35 + it.t * 0.4 : 1);
      }
      race.pikes.forEach((k, i) => { const m = pikes[i]; if (!m) return; m.visible = Math.abs(k.s - cs) < 130; C.toWorld(k.s, k.u, L.water - 0.28 + 0.06 * Math.sin(wind.value * 3 + i), m.position); m.rotation.y = Math.PI - k.face + Math.sin(wind.value * (k.hunt ? 16 : 6)) * 0.16; });
      if (flood) { const v = race.slideDown; flood.visible = !!v?.on; if (v?.on) { for (let i = 0; i < 70; i++) { const u = -17 + (i % 14) * 2.6 + Math.sin(i * 7) * 0.8, row = Math.floor(i / 14), t = wind.value * 5 + i * 2.1, s = v.s - row * 2 - 1.2 + Math.sin(t) * 0.7, k = 1 + 0.5 * Math.sin(i * 3.3) + row * 0.35; Q.setFromAxisAngle(P.set(1, 0, 0), -wind.value * 6 - i); S.setScalar(k); flood.setMatrixAt(i, M.compose(C.toWorld(s, u, C.land(s, 0) + 0.6 + row * 0.95 + Math.abs(Math.cos(t)) * 0.7, P), Q, S)); } flood.instanceMatrix.needsUpdate = true; if (dt) bits.burst(C.toWorld(v.s + 1, Math.random() * 24 - 12, C.land(v.s, 0) + 1.5, P), '#ffffff', 4, 7); } }
      cam0.copy(cam); drawMissions(dt, cs, race);
      for (const v of vines) { const on = race.all.find(a => a.swing && a.swing.u === v.userData.u), want = on ? on.swing.th : Math.sin(wind.value * 0.8 + v.userData.u) * 0.05; v.rotation.x += (-want - v.rotation.x) * Math.min(1, dt * (on ? 30 : 3)); }
      bits.update(dt);
    },
  };
}
