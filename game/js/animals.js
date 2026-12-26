// The animals, built from smooth lofted shapes with moving legs, head and tail.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const col = h => new THREE.Color(h);

// A closed tube through rings {p:[x,y,z], r:[rx,ry]}. tint(x,y,z,t) gives each point its colour.
let detail = 1; // rivals are built with fewer triangles than your own animal
export function loft(rings, tint, seg = 14, sub = 3) {
  if (detail < 1) { seg = Math.max(5, Math.round(seg * detail)); sub = Math.max(1, Math.round(sub * detail)); }
  const P = new THREE.CatmullRomCurve3(rings.map(r => V(...r.p)), false, 'centripetal'), n = (rings.length - 1) * sub;
  const pos = [], cols = [], idx = [], c = new THREE.Color(), side = V(1, 0, 0), up = V(), tan = V(), q = V();
  const rad = (t, k) => { const x = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(x)), f = x - i, g = j => rings[Math.max(0, Math.min(rings.length - 1, j))].r[k];
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); return Math.max(0.002, 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f)); };
  const put = (v, t) => { pos.push(v.x, v.y, v.z); c.copy(tint(v.x, v.y, v.z, t)); cols.push(c.r, c.g, c.b); };
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = P.getPoint(t); P.getTangent(t, tan); up.crossVectors(tan, side).normalize();
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; q.copy(p).addScaledVector(side, Math.cos(a) * rad(t, 0)).addScaledVector(up, Math.sin(a) * rad(t, 1)); put(q, t); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const end of [0, n]) { const o = pos.length / 3; put(P.getPoint(end / n), end / n); for (let j = 0; j < seg; j++) { const a = end * seg + j, b = end * seg + (j + 1) % seg; end ? idx.push(o, a, b) : idx.push(o, b, a); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the surface faces outwards
  const nor = g.attributes.normal, mid = P.getPoint(0.5), k = Math.floor(n / 2) * seg;
  if ((pos[k * 3] - mid.x) * nor.getX(k) + (pos[k * 3 + 1] - mid.y) * nor.getY(k) + (pos[k * 3 + 2] - mid.z) * nor.getZ(k) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

const noise = (x, y, z) => Math.sin(x * 37 + y * 21) * Math.sin(y * 43 + z * 29) * Math.sin(z * 31 + x * 17);
const fur = (base, belly, line = 0.35, extra) => { const a = col(base), b = col(belly), o = new THREE.Color(); return (x, y, z, t) => { o.copy(a).lerp(b, THREE.MathUtils.smoothstep(-y, line - 0.16, line + 0.1)); if (extra) extra(o, x, y, z, t); return o.offsetHSL(0, 0, noise(x, y, z) * 0.03); }; };
export const flat = h => { const a = col(h), o = new THREE.Color(); return (x, y, z) => o.copy(a).offsetHSL(0, 0, noise(x, y, z) * 0.02); };

// All sizes in metres; animals are a little larger than life so they read well on screen.
const KINDS = {
  fox: { leg: 0.62, len: 1.05, coat: '#c4561b', belly: '#f1e2cf', line: 0.12, body: [[0.13, 0.15], [0.2, 0.22], [0.2, 0.21], [0.22, 0.25], [0.2, 0.24], [0.13, 0.16]], thin: 0.062, foot: '#1d1614', sock: 0.75,
    neck: 0.3, lift: 0.28, head: { w: 0.17, len: 0.42, snout: 0.05, nose: 0.035 }, face: '#f4e8d8', ear: 'point', earIn: '#2a1c18', eye: '#5a3208', tail: { n: 4, len: 0.27, r: [0.06, 0.14, 0.17, 0.12, 0.03], tip: '#f6ecdf', rise: 0.05 } },
  otter: { leg: 0.36, len: 1.3, coat: '#4f3524', belly: '#a98a6b', line: 0.1, body: [[0.13, 0.13], [0.22, 0.2], [0.23, 0.2], [0.21, 0.19], [0.19, 0.18], [0.14, 0.15]], thin: 0.075, foot: '#38261a', sock: 0.7,
    neck: 0.2, lift: 0.16, head: { w: 0.17, len: 0.3, snout: 0.095, nose: 0.045 }, face: '#c0a486', ear: 'tiny', earIn: '#3a271b', eye: '#120c08', tail: { n: 4, len: 0.26, r: [0.13, 0.11, 0.085, 0.055, 0.015], tip: '#4f3524', rise: -0.03 } },
  goat: { leg: 0.78, len: 1.05, coat: '#d9d2c4', belly: '#f3efe6', line: 0.16, body: [[0.15, 0.17], [0.24, 0.27], [0.27, 0.3], [0.26, 0.31], [0.22, 0.3], [0.14, 0.19]], thin: 0.062, foot: '#2f2a26', sock: 0.86,
    neck: 0.36, lift: 0.42, head: { w: 0.145, len: 0.42, snout: 0.08, nose: 0.045 }, face: '#ece6da', ear: 'side', earIn: '#c9a99a', eye: '#b98a2a', horns: true, beard: true, tail: { n: 2, len: 0.12, r: [0.05, 0.06, 0.02], tip: '#f3efe6', rise: 0.09 } },
  monkey: { leg: 0.62, len: 0.82, coat: '#6b4a30', belly: '#c3a27c', line: 0.12, body: [[0.13, 0.14], [0.2, 0.21], [0.18, 0.19], [0.2, 0.21], [0.21, 0.22], [0.13, 0.15]], thin: 0.066, foot: '#3a2a20', sock: 0.85,
    neck: 0.16, lift: 0.3, head: { w: 0.19, len: 0.21, snout: 0.1, nose: 0.026, tip: '#8a5a3c' }, face: '#e0b793', ear: 'round', earIn: '#e0b793', eye: '#3b2110', tail: { n: 6, len: 0.22, r: [0.045, 0.045, 0.042, 0.04, 0.037, 0.034, 0.02], tip: '#5a3d27', rise: 0.16, curl: true } },
  horse: { leg: 0.98, len: 1.25, coat: '#7d4524', belly: '#6b3a1f', line: 0.2, body: [[0.17, 0.2], [0.27, 0.31], [0.26, 0.31], [0.28, 0.33], [0.25, 0.32], [0.17, 0.24]], thin: 0.07, foot: '#1e1a18', sock: 0.62, hoof: true, bow: 1,
    neck: 0.5, lift: 0.66, deep: 1.45, head: { w: 0.15, len: 0.56, snout: 0.1, nose: 0.05, tip: '#33211a' }, face: '#5b3320', ear: 'point', earK: 0.72, earIn: '#2a1a12', eye: '#1d0f08', mane: { tint: '#1f1613', h: 0.17, fore: true }, tail: { n: 4, len: 0.23, r: [0.05, 0.08, 0.1, 0.075, 0.02], tip: '#1f1613', all: '#1f1613', rise: -0.09 } },
  donkey: { leg: 0.76, len: 1.08, coat: '#8d877f', belly: '#ddd6ca', line: 0.12, body: [[0.16, 0.18], [0.25, 0.28], [0.25, 0.29], [0.26, 0.3], [0.23, 0.28], [0.15, 0.2]], thin: 0.064, foot: '#2f2a27', sock: 0.86, hoof: true, bow: 0.8,
    neck: 0.38, lift: 0.46, deep: 1.35, head: { w: 0.155, len: 0.5, snout: 0.105, nose: 0.05, tip: '#4a433d' }, face: '#ebe5da', ear: 'long', earIn: '#d8c6b6', eye: '#1d1510', mane: { tint: '#3b3531', h: 0.09 }, tail: { n: 4, len: 0.17, r: [0.045, 0.032, 0.028, 0.075, 0.015], tip: '#3b3531', rise: -0.07 } },
  tiger: { leg: 0.66, len: 1.3, coat: '#d9741c', belly: '#f5ebda', line: 0.13, body: [[0.16, 0.18], [0.25, 0.28], [0.25, 0.27], [0.27, 0.3], [0.26, 0.31], [0.17, 0.22]], thin: 0.085, foot: '#f0dcc0', sock: 0.88, pattern: 'stripes', whisk: true,
    neck: 0.3, lift: 0.25, head: { w: 0.215, len: 0.33, snout: 0.115, nose: 0.045, tip: '#b5605a' }, face: '#f7efe2', ear: 'round', earK: 0.85, earUp: true, earIn: '#f2e4d2', eye: '#c98a1e', tail: { n: 5, len: 0.24, r: [0.06, 0.055, 0.052, 0.05, 0.048, 0.02], tip: '#1c1512', rise: 0.05 } },
  lion: { leg: 0.7, len: 1.28, coat: '#cf9a50', belly: '#ecd6ac', line: 0.13, body: [[0.16, 0.18], [0.24, 0.27], [0.24, 0.27], [0.27, 0.31], [0.27, 0.32], [0.18, 0.23]], thin: 0.085, foot: '#c08c48', sock: 0.9, whisk: true,
    neck: 0.3, lift: 0.3, head: { w: 0.215, len: 0.37, snout: 0.12, nose: 0.05, tip: '#5a3a34' }, face: '#efdcb6', ear: 'round', earK: 0.8, earUp: true, earIn: '#ecd2a4', eye: '#b9791c', ruff: ['#7a4418', '#3a2010'], tail: { n: 5, len: 0.23, r: [0.05, 0.036, 0.032, 0.03, 0.1, 0.015], tip: '#3a2010', rise: 0.02 } },
  hare: { leg: 0.55, len: 0.72, coat: '#a98b63', belly: '#f1e8d8', line: 0.08, body: [[0.12, 0.14], [0.2, 0.23], [0.18, 0.2], [0.16, 0.18], [0.14, 0.17], [0.1, 0.12]], thin: 0.052, foot: '#cbb391', sock: 0.8, whisk: true,
    neck: 0.2, lift: 0.24, head: { w: 0.14, len: 0.27, snout: 0.07, nose: 0.028, tip: '#8c5b52' }, face: '#e9dcc4', ear: 'long', earK: 1.05, earIn: '#dba999', eye: '#5a3714', tail: { n: 1, len: 0.12, r: [0.1, 0.03], tip: '#fbf6ec', rise: 0.09 } },
  boar: { leg: 0.56, len: 1.2, coat: '#4b3a30', belly: '#6d5848', line: 0.16, body: [[0.16, 0.18], [0.25, 0.28], [0.27, 0.31], [0.3, 0.37], [0.3, 0.38], [0.2, 0.26]], thin: 0.08, foot: '#1c1512', sock: 0.72, hoof: true,
    neck: 0.32, lift: 0.06, deep: 1.25, head: { w: 0.215, len: 0.56, snout: 0.115, nose: 0.085, tip: '#8a5f55' }, face: '#5e4a3d', ear: 'point', earK: 0.85, earIn: '#2a1f19', eye: '#a3281a', tusks: true, mane: { tint: '#1d1613', h: 0.17 }, tail: { n: 3, len: 0.12, r: [0.035, 0.026, 0.024, 0.045], tip: '#1d1613', rise: -0.04 } },
  hyena: { leg: 0.68, len: 1.0, coat: '#a08a66', belly: '#cbb98f', line: 0.14, body: [[0.12, 0.14], [0.19, 0.2], [0.21, 0.24], [0.24, 0.29], [0.23, 0.3], [0.16, 0.21]], thin: 0.07, foot: '#4a3b2c', sock: 0.8, pattern: 'patches',
    neck: 0.32, lift: 0.26, head: { w: 0.17, len: 0.38, snout: 0.095, nose: 0.045, tip: '#1c1512' }, face: '#6b5842', ear: 'round', earK: 0.95, earUp: true, earIn: '#4a3b2c', eye: '#c96a1e', mane: { tint: '#4a3b2c', h: 0.12 }, tail: { n: 3, len: 0.14, r: [0.045, 0.05, 0.06, 0.015], tip: '#2c221a', rise: -0.05 } },
  elephant: { leg: 0.98, len: 1.45, coat: '#8f8b8a', belly: '#a19b96', line: 0.3, body: [[0.26, 0.3], [0.45, 0.5], [0.5, 0.55], [0.48, 0.55], [0.42, 0.5], [0.28, 0.34]], thin: 0.15, foot: '#77726f', sock: 0.82, hoof: true, bow: 0.3,
    neck: 0.3, lift: 0.2, head: { w: 0.33, len: 0.36, snout: 0.15, nose: 0.01 }, face: '#96918f', ear: 'flap', earIn: '#b39c94', eye: '#2a1a10', trunk: true, tail: { n: 4, len: 0.16, r: [0.05, 0.035, 0.03, 0.055, 0.012], tip: '#2c2826', rise: -0.1 } },
  giraffe: { leg: 1.28, len: 1.1, coat: '#a8642c', belly: '#ecdcb8', line: 0.24, body: [[0.17, 0.2], [0.25, 0.3], [0.26, 0.32], [0.28, 0.36], [0.25, 0.36], [0.17, 0.26]], thin: 0.072, foot: '#ecdcb8', sock: 0.3, hoof: true, pattern: 'patches', bow: 1.25,
    neck: 0.72, lift: 1.42, deep: 1.25, head: { w: 0.135, len: 0.46, snout: 0.085, nose: 0.035, tip: '#4a342a' }, face: '#e6d2a8', ear: 'side', earIn: '#d8b48c', eye: '#1d1008', knobs: true, mane: { tint: '#6d3a1a', h: 0.08 }, tail: { n: 4, len: 0.2, r: [0.045, 0.03, 0.025, 0.07, 0.012], tip: '#2a1a12', rise: -0.1 } },
};
function join(list) { // several shapes in one, so that they are drawn together
  const pos = [], nor = [], cl = [], ix = []; let o = 0;
  for (const g of list) { for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (const v of g.attributes.color.array) cl.push(v); for (const i of g.index.array) ix.push(i + o); o += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); return g;
}
// Stripes and patches are painted by the graphics card, only where the coat has its main colour.
const PATTERN = {
  stripes: `float w=sin(p.z*27.+p.y*9.+sin(p.y*15.+p.x*7.)*1.1); float m=smoothstep(.35,.62,w); c=mix(c,vec3(.018,.012,.01),m*k);`,
  patches: `vec3 q=p*6.2,i=floor(q),f=fract(q); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),h=fract(sin(vec3(dot(i+g,vec3(127.1,311.7,74.7)),dot(i+g,vec3(269.5,183.3,246.1)),dot(i+g,vec3(113.5,271.9,124.6))))*43758.5453); float d=length(g+h*.8-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } c=mix(c,vec3(.80,.66,.42),(1.-smoothstep(.07,.15,b-a))*k);`,
};
// The faster an animal runs, the redder its coat: warm is 0 when it stands or trots and 1 at the fastest sprint.
export const warmth = v => Math.max(0, Math.min(1, (v - 6) / 13));
function paint(mat, K, warm) {
  const c = col(K.coat);
  mat.onBeforeCompile = s => { s.uniforms.warm = warm; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = 'varying vec3 vP; uniform float warm;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c=diffuseColor.rgb,p=vP; float k=1.-smoothstep(.10,.26,distance(vColor.rgb,vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4))}))); ${PATTERN[K.pattern] || ''} float l=dot(c,vec3(.3,.6,.1)); diffuseColor.rgb=mix(c,vec3(.95,.035,.015)*(.3+.7*sqrt(l)),warm*.85); }`); };
  mat.customProgramCacheKey = () => 'coat-' + (K.pattern || '');
}

const ramp = `
  vec3 band(float x){ x=fract(x); vec3 a=vec3(1.0,.25,.12),b=vec3(1.0,.82,.08),c=vec3(.1,1.0,.75),d=vec3(.35,.45,1.0),e=vec3(1.0,.2,.85);
    float k=x*5.0; return k<1.0?mix(a,b,k):k<2.0?mix(b,c,k-1.0):k<3.0?mix(c,d,k-2.0):k<4.0?mix(d,e,k-3.0):mix(e,a,k-4.0); }`;
export const glow = { time: { value: 0 }, width: { value: 0.045 }, power: { value: 1 } };
const hull = through => new THREE.ShaderMaterial({
  uniforms: { t: glow.time, w: glow.width, k: glow.power }, side: through ? THREE.FrontSide : THREE.BackSide, transparent: true, depthWrite: false, depthFunc: through ? THREE.GreaterDepth : THREE.LessEqualDepth,
  vertexShader: `uniform float t,w; varying float h; void main(){ vec4 m=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); vec4 v=viewMatrix*m; float d=clamp(-v.z/9.,1.,6.); m.xyz+=n*w*${through ? '0.' : 'd'}; h=m.y*.55+m.z*.35+m.x*.2-t*.45; gl_Position=projectionMatrix*viewMatrix*m; }`,
  fragmentShader: `uniform float k; varying float h; ${ramp} void main(){ gl_FragColor=vec4(band(h)*${through ? '1.' : '1.25*k'},${through ? '.5' : '1.'}); }` });
export const HULL = hull(false), GHOST = hull(true);

export function makeAnimal(kind, opt = {}) { detail = opt.light ? 0.5 : 1; const a = build(kind, opt); detail = 1; return a; }
// Takes a model out of the scene and out of the memory of the graphics card.
export function letGo(m) { m.rider?.dispose(); m.rider = null; m.root.removeFromParent(); m.root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material !== HULL && o.material !== GHOST) o.material.dispose(); }); }
function build(kind, { outline = false } = {}) {
  const K = KINDS[kind], root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = K.leg;
  const coat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, transparent: outline }), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, transparent: outline }), warm = { value: 0 };
  paint(coat, K, warm);
  const add = (parent, geo, mat = coat, rim = true) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m);
    if (outline) { m.renderOrder = 6; if (rim) { const a = new THREE.Mesh(geo, GHOST), b = new THREE.Mesh(geo, HULL); a.renderOrder = 4; b.renderOrder = 5; m.add(a, b); } }
    return m;
  };
  const L = K.len, n = K.body.length, skin = fur(K.coat, K.belly, K.line);
  const arch = kind === 'otter' ? 0.05 : 0.02;
  add(body, loft(K.body.map((r, i) => { const t = i / (n - 1); return { p: [0, Math.sin(t * Math.PI) * arch, (t - 0.5) * (L + 0.22)], r }; }), skin, 16));
  // neck and head
  const neck = new THREE.Group(); neck.position.set(0, 0.06, L / 2 - 0.06); body.add(neck);
  const nr = K.body[n - 2], H = K.head;
  const neckCoat = fur(K.coat, K.belly, 0.02, (o, x, y, z) => { if (z > 0.1 && y < K.lift * 0.35 && kind === 'fox') o.lerp(col(K.belly), 0.6); });
  add(neck, loft([{ p: [0, -0.05, -0.12], r: [nr[0] * 0.8, nr[1] * 0.75] }, { p: [0, K.lift * 0.45, K.neck * 0.42], r: [H.w * 0.86, H.w * 0.95 * (K.deep || 1)] }, { p: [0, K.lift, K.neck], r: [H.w * 0.75, H.w * 0.8] }], neckCoat, 14));
  const head = new THREE.Group(); head.position.set(0, K.lift + 0.03, K.neck + 0.02); neck.add(head);
  const cf = col(K.face), faceTint = fur(K.coat, K.face, 0.02, (o, x, y, z) => { if (kind === 'monkey' && z > H.len * 0.32) o.copy(cf); else if (kind !== 'goat' && !K.trunk && z > H.len * 0.45 && y < 0.03) o.lerp(cf, 0.85); });
  add(head, loft([{ p: [0, 0, -H.w * 0.8], r: [H.w * 0.5, H.w * 0.55] }, { p: [0, 0.02, -H.w * 0.2], r: [H.w, H.w * 0.95] }, { p: [0, 0.01, H.len * 0.3], r: [H.w * 0.86, H.w * 0.8] }, { p: [0, -0.035, H.len * 0.62], r: [H.snout * 1.25, H.snout * 1.15] }, { p: [0, -0.055, H.len], r: [H.snout * 0.72, H.snout * 0.7] }], faceTint, 16, 4));
  const trunkParts = extras(K, add, neck, head, H);
  const ball = (r, c, w = 10) => { const g = new THREE.SphereGeometry(r, w, w - 2), k = col(c), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(k.r, k.g, k.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };
  const nose = add(head, ball(H.nose, H.tip || '#17100e'), gloss, false); nose.position.set(0, -0.035, H.len + 0.005); nose.scale.set(1.15, 0.8, 0.8);
  const ears = [];
  for (const x of [-1, 1]) {
    const flatFace = kind === 'monkey';
    const e = add(head, ball(0.034, K.eye), gloss, false); e.position.set(x * H.w * (flatFace ? 0.42 : 0.68), H.w * (flatFace ? 0.3 : 0.38), H.len * (flatFace ? 0.6 : 0.36));
    const pu = add(head, ball(0.02, '#050303', 8), gloss, false); pu.position.copy(e.position).add(V(x * 0.012, 0.004, 0.019));
    const sh = add(head, ball(0.007, '#ffffff', 6), gloss, false); sh.position.copy(pu.position).add(V(x * 0.004, 0.012, 0.014));
    const ear = new THREE.Group(); head.add(ear);
    if (K.ear === 'point') {
      ear.position.set(x * H.w * 0.6, H.w * 0.72, -0.02); ear.rotation.set(-0.1, 0, -x * 0.22); ear.scale.setScalar(K.earK || 1);
      add(ear, loft([{ p: [0, -0.04, 0], r: [0.085, 0.04] }, { p: [0, 0.09, 0], r: [0.062, 0.028] }, { p: [0, 0.22, -0.01], r: [0.006, 0.006] }], (px, py) => col(py > 0.13 ? K.earIn : K.coat), 10));
      add(ear, loft([{ p: [0, 0, 0.022], r: [0.05, 0.02] }, { p: [0, 0.08, 0.018], r: [0.036, 0.014] }, { p: [0, 0.16, 0.004], r: [0.004, 0.004] }], flat(K.face), 8), coat, false);
    } else if (K.ear === 'side') {
      ear.position.set(x * H.w * 0.85, H.w * 0.35, -0.03); ear.rotation.set(0, 0, -x * 1.75);
      add(ear, loft([{ p: [0, -0.02, 0], r: [0.03, 0.03] }, { p: [0, 0.1, 0], r: [0.055, 0.022] }, { p: [0, 0.21, 0], r: [0.008, 0.006] }], flat(K.face), 10));
    } else if (K.ear === 'long') {
      ear.position.set(x * H.w * 0.5, H.w * 0.75, -0.04); ear.rotation.set(-0.12, 0, -x * 0.3); ear.scale.setScalar(K.earK || 1);
      add(ear, loft([{ p: [0, -0.04, 0], r: [0.04, 0.035] }, { p: [0, 0.13, 0], r: [0.068, 0.034] }, { p: [0, 0.29, 0], r: [0.046, 0.022] }, { p: [0, 0.4, -0.01], r: [0.006, 0.006] }], (px, py) => col(py > 0.32 ? '#3b3531' : K.coat), 10));
      add(ear, loft([{ p: [0, 0.03, 0.026], r: [0.03, 0.014] }, { p: [0, 0.15, 0.026], r: [0.044, 0.014] }, { p: [0, 0.3, 0.012], r: [0.006, 0.006] }], flat(K.earIn), 8), coat, false);
    } else if (K.ear === 'flap') {
      ear.position.set(x * H.w * 0.85, 0.06, -0.06); ear.rotation.set(0, x * 0.5, 0); ears.push([ear, x]);
      add(ear, loft([{ p: [0, 0.2, 0], r: [0.06, 0.02] }, { p: [x * 0.17, 0.2, 0], r: [0.19, 0.03] }, { p: [x * 0.2, 0, 0], r: [0.27, 0.032] }, { p: [x * 0.16, -0.22, 0], r: [0.17, 0.026] }, { p: [x * 0.1, -0.4, 0], r: [0.02, 0.01] }], fur(K.coat, K.coat, 9), 14));
    } else {
      const r = (K.ear === 'round' ? 0.085 : 0.042) * (K.earK || 1); ear.position.set(x * (K.earUp ? H.w * 0.72 : H.w + r * 0.35), K.earUp ? H.w * 0.82 : K.ear === 'round' ? 0.03 : H.w * 0.5, -0.03);
      const o = add(ear, ball(r, K.coat, 12)); o.scale.set(0.8, 1, 0.4); if (K.ear === 'round') { const q = add(ear, ball(r * 0.7, K.earIn, 10), coat, false); q.scale.set(0.8, 1, 0.4); q.position.z = 0.022; }
    }
    if (K.horns) add(head, loft([{ p: [x * 0.055, 0.1, -0.02], r: [0.036, 0.042] }, { p: [x * 0.075, 0.26, -0.07], r: [0.032, 0.036] }, { p: [x * 0.1, 0.39, -0.21], r: [0.024, 0.026] }, { p: [x * 0.13, 0.41, -0.37], r: [0.006, 0.007] }], (px, py, pz, t) => col('#6d6152').offsetHSL(0, 0, Math.sin(t * 60) * 0.05), 10, 5));
    if (kind === 'otter' || kind === 'fox' || K.whisk) for (let i = 0; i < 3; i++) { const w = add(head, loft([{ p: [0, 0, 0], r: [0.0035, 0.0035] }, { p: [0, 0.17, 0], r: [0.001, 0.001] }], flat('#efe6d8'), 4, 1), coat, false); w.position.set(x * H.snout * 0.8, -0.05, H.len * 0.85); w.rotation.z = -x * (1.35 + i * 0.2); w.rotation.x = -0.25; }
  }
  if (K.beard) add(head, loft([{ p: [0, -0.1, H.len * 0.7], r: [0.035, 0.04] }, { p: [0, -0.2, H.len * 0.68], r: [0.028, 0.03] }, { p: [0, -0.31, H.len * 0.62], r: [0.004, 0.004] }], flat('#f3efe6'), 8));
  // legs: hip, then knee
  const legs = [], up = K.leg * 0.52, lo = K.leg * 0.5, w = K.thin;
  const legTint = fur(K.coat, K.coat, 9, (o, x, y) => { if (kind === 'fox' ? y < -0.02 : y < -lo * K.sock) o.copy(col(K.foot)); });
  for (const front of [1, 0]) for (const x of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(x * (K.body[front ? 4 : 1][0] * 0.72), -0.02, front ? L * 0.36 : -L * 0.38); body.add(hip);
    const th = front ? 1.35 : 1.9;
    add(hip, loft([{ p: [0, 0.1, 0], r: [w * 0.9, w * th] }, { p: [0, -0.02, 0], r: [w * 1.35, w * th * 1.15] }, { p: [0, -up * 0.6, front ? -0.01 : 0.03], r: [w * 1.05, w * 1.15] }, { p: [0, -up, front ? -0.02 : 0], r: [w * 0.8, w * 0.85] }], fur(K.coat, K.coat, 9), 10));
    const knee = new THREE.Group(); knee.position.set(0, -up, front ? -0.02 : 0); hip.add(knee);
    const pw = kind === 'goat' || K.hoof ? 1.05 : 1.35;
    add(knee, loft([{ p: [0, 0.03, 0], r: [w * 0.78, w * 0.85] }, { p: [0, -lo * 0.45, front ? 0.005 : -0.03], r: [w * 0.6, w * 0.62] }, { p: [0, -lo * 0.86, 0], r: [w * 0.66, w * 0.7] }, { p: [0, -lo * 0.97, 0.03], r: [w * pw, w * 0.7] }, { p: [0, -lo, 0.09], r: [w * pw * 0.8, w * 0.35] }], legTint, 10));
    legs.push({ hip, knee, front, x });
  }
  // tail
  const T = K.tail, tail = []; let at = body, z = -L / 2 - 0.08, y = 0.05;
  for (let i = 0; i < T.n; i++) {
    const j = new THREE.Group(); j.position.set(0, y, z); at.add(j); tail.push(j); at = j; y = T.rise; z = -T.len;
    const a = T.r[i], b = T.r[i + 1] ?? a, tipped = i >= T.n - 1;
    add(j, loft([{ p: [0, -T.rise * 0.1, T.len * 0.1], r: [a, a] }, { p: [0, T.rise * 0.5, -T.len * 0.5], r: [(a + b) / 2, (a + b) / 2] }, { p: [0, T.rise * 1.02, -T.len * 1.04], r: [b, b] }], tipped ? flat(T.tip) : T.all ? flat(T.all) : fur(K.coat, K.coat, 9), 12));
  }
  const tip = new THREE.Group(); tip.position.set(0, T.rise, -T.len); at.add(tip); tip.userData = { tailTip: true, root };
  const pose = { pitch: 0, low: 0, head: 0, lie: 0 };
  const ease = (o, k, v, r) => { o[k] += (v - o[k]) * r; };
  let clock = Math.random() * 9;
  // Move the legs, head and tail to match what the animal is doing.
  function animate(a, dt) {
    clock += dt; const v = Math.hypot(a.vs, a.vu), slide = a.slide > 0, run = Math.min(1, v / 8), f = a.stride * Math.PI * 2, r = Math.min(1, dt * 12), air = !a.grounded && !a.swing;
    ease(pose, 'low', a.duck ? 1 : 0, r); ease(pose, 'lie', a.swing ? 1 : 0, r); ease(pose, 'pitch', slide ? -0.16 : air ? Math.max(-0.5, Math.min(0.45, -a.vy * 0.05)) : 0, r);
    const kick = a.kick > 0 ? Math.sin((1 - a.kick / 0.35) * Math.PI) : 0;
    const whip = a.isPlayer && kick ? (a.kickDir === 'left' ? 1 : a.kickDir === 'right' ? -1 : 0) * kick : 0; // side kicks are done with the tail
    legs.forEach((l, i) => {
      const gallop = l.front ? f + (l.x > 0 ? 0.55 : 0) : f + Math.PI * 0.95 + (l.x > 0 ? 0.45 : 0), walk = f * 1 + ((i === 0 || i === 3) ? 0 : Math.PI);
      const ph = run > 0.6 ? gallop : walk, sw = Math.sin(ph) * (0.25 + run * 0.62) * Math.min(1, v), lift = Math.max(0, Math.cos(ph)) * (0.4 + run * 0.9) * Math.min(1, v);
      let h = -sw, k = l.front ? -lift * 0 + lift * 1.1 : lift * 1.0;
      if (air) { h = l.front ? -0.95 : 0.8; k = l.front ? 0.75 : 0.5; }
      if (a.swing) { h = l.front ? -2.75 : -0.35 + Math.sin(clock * 5 + i) * 0.15; k = l.front ? 0.1 : 0.7; }
      if (a.duck) { h += l.front ? -0.95 : -0.75; k += 1.5; }
      if (slide) { h = l.front ? -1.35 : 1.15; k = l.front ? 0.15 : 0.35; }
      if (kick) {
        const d = a.isPlayer ? a.kickDir : 'front', out = d === 'left' ? 1 : -1; // which way the leg swings out
        if (d === 'back' && !l.front) { h = 1.45 * kick; k = 0.15; } else if (d === 'front' && l.front) { h = -1.7 * kick; k = 0.1; }
        l.hip.rotation.z = (d === 'left' || d === 'right') && !l.front && T.n < 3 ? (l.x === out ? out * 1.4 : out * 0.3) * kick : 0; // a very short tail gets help from the leg
      } else l.hip.rotation.z = 0;
      l.hip.rotation.x += (h - l.hip.rotation.x) * Math.min(1, dt * 26); l.knee.rotation.x += (k - l.knee.rotation.x) * Math.min(1, dt * 26);
    });
    const beat = Math.sin(f + 0.6) * run;
    body.position.y = K.leg * (1 - pose.low * 0.5) + (a.grounded ? Math.abs(Math.sin(f)) * 0.07 * run : 0) + pose.lie * 0.1 + Math.sin(clock * 2) * 0.006;
    body.rotation.x = beat * 0.07 + pose.pitch - pose.lie * 0.95 + (kick && a.isPlayer && a.kickDir === 'back' ? 0.45 : kick && !(a.kickDir === 'left' || a.kickDir === 'right') ? -0.42 : 0) * kick;
    body.rotation.z = whip * -0.14; body.rotation.y = whip * -0.6;
    const munch = a.munch > 0 ? Math.sin(a.munch / 0.45 * Math.PI) : 0;
    neck.rotation.x = -beat * 0.09 - pose.pitch * 0.5 + pose.low * (K.bow || 0.55) + munch * 0.4 + pose.lie * 0.6 - (1 - run) * 0.08; head.rotation.x = 0.1 - pose.low * (K.bow > 0.7 ? K.bow * 0.8 : 0.35) + Math.sin(clock * 1.3) * 0.02;
    head.rotation.y = v < 0.5 ? Math.sin(clock * 0.7) * 0.35 : 0;
    tail.forEach((j, i) => { j.rotation.y = Math.sin(clock * (2 + run * 4) - i * 0.7) * (0.12 - run * 0.04) * (1 - Math.abs(whip)) - whip * 1.7 / T.n; j.scale.setScalar(1 + (i ? 0 : 0.45 * Math.abs(whip))); j.rotation.x = (T.curl ? 0.12 + i * 0.1 : 0) * (1 - run * 0.6) + Math.sin(f - i * 0.6) * 0.09 * run + (air ? 0.12 : 0) + (T.rise < -0.04 ? Math.abs(whip) * 0.5 / T.n + (run * 0.5 / T.n) : 0); });
    trunkParts.forEach((j, i) => { j.rotation.x = (i ? 0.08 : 0.05) + Math.sin(clock * 1.6 - i * 0.7) * 0.07 + beat * 0.05 - munch * 0.45 - (air ? 0.2 : 0); j.rotation.z = Math.sin(clock * 1.1 - i * 0.5) * 0.06; });
    for (const [e, x] of ears) e.rotation.y = x * (0.5 + Math.sin(clock * 2.1) * 0.16 + run * 0.25 * Math.sin(f));
  }
  return { root, body, animate, warm, kind, high: K.leg + K.lift, seat: { w: K.body[2][0], top: K.body[2][1] + arch, z: -L * 0.06, leg: K.leg, size: Math.max(0.86, Math.min(1.08, 0.62 + 0.3 * L)) } };
}

// Manes, a lion's ruff, a trunk with tusks and a giraffe's knobs. Returns the joints of the trunk.
function extras(K, add, neck, head, H) {
  if (K.mane) { // a row of tufts along the back of the neck
    const l = [], n = 11, t0 = flat(K.mane.tint), P = [V(0, -0.05, -0.12), V(0, K.lift * 0.45, K.neck * 0.42), V(0, K.lift, K.neck)], c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), off = [K.body[4][1] * 0.72, H.w * 0.92 * (K.deep || 1), H.w * 0.8];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = c.getPoint(t), d = c.getTangent(t), o = t < 0.5 ? off[0] + (off[1] - off[0]) * t * 2 : off[1] + (off[2] - off[1]) * (t * 2 - 1), nx = V(0, d.z, -d.y).normalize(), b = p.clone().addScaledVector(nx, o - 0.05), e = p.clone().addScaledVector(nx, o + K.mane.h * (0.8 + 0.3 * Math.sin(i * 2.4))).addScaledVector(d, -K.mane.h * 0.4); l.push(loft([{ p: b.toArray(), r: [0.03, 0.09] }, { p: b.clone().lerp(e, 0.6).toArray(), r: [0.028, 0.075] }, { p: e.toArray(), r: [0.006, 0.02] }], t0, 7, 2)); }
    add(neck, join(l));
    if (K.mane.fore) add(head, loft([{ p: [0, H.w * 0.9, -0.08], r: [0.05, 0.04] }, { p: [0, H.w * 0.95, 0.07], r: [0.05, 0.028] }, { p: [0.01, H.w * 0.5, 0.24], r: [0.008, 0.008] }], t0, 8));
  }
  if (K.ruff) {
    const a = col(K.ruff[0]), b = col(K.ruff[1]), o = new THREE.Color(), l = [];
    l.push(loft([{ p: [0, -0.1, -0.16], r: [0.2, 0.24] }, { p: [0, K.lift * 0.4, 0.06], r: [0.3, 0.33] }, { p: [0, K.lift * 0.95, K.neck * 0.8], r: [0.29, 0.31] }, { p: [0, K.lift + 0.04, K.neck + 0.06], r: [0.2, 0.21] }], (x, y, z) => o.copy(b).lerp(a, 0.35 + 0.35 * noise(x, y, z)), 16));
    for (let k = 0; k < 4; k++) for (let i = 0; i < 15; i++) { const g = (i + k * 0.5) / 15 * 6.283, R = [0.18, 0.25, 0.27, 0.22][k], z = K.neck + 0.04 - k * 0.11, y = K.lift - k * 0.085 + 0.02, cx = Math.cos(g), cy = Math.sin(g), len = (0.15 + 0.03 * Math.sin(i * 5 + k)) * (cy < -0.3 ? 1.35 : 1); l.push(loft([{ p: [cx * R * 0.8, y + cy * R * 0.8, z], r: [0.055, 0.055] }, { p: [cx * (R + len * 0.6), y + cy * (R + len * 0.6), z - 0.05], r: [0.05, 0.05] }, { p: [cx * (R + len), y + cy * (R + len) - 0.02, z - 0.13], r: [0.006, 0.006] }], (x, yy, zz, t) => o.copy(a).lerp(b, Math.min(1, k * 0.28 + t * 0.35)), 5, 1)); }
    add(neck, join(l));
  }
  if (K.tusks) for (const x of [-1, 1]) add(head, loft([{ p: [x * 0.09, -0.1, H.len * 0.78], r: [0.028, 0.028] }, { p: [x * 0.16, -0.07, H.len * 0.86], r: [0.025, 0.025] }, { p: [x * 0.18, 0.06, H.len * 0.84], r: [0.005, 0.005] }], flat('#f3ead2'), 8));
  if (K.knobs) for (const x of [-1, 1]) add(head, loft([{ p: [x * 0.05, H.w * 0.7, -0.06], r: [0.026, 0.026] }, { p: [x * 0.062, H.w * 0.7 + 0.13, -0.09], r: [0.022, 0.022] }, { p: [x * 0.066, H.w * 0.7 + 0.2, -0.1], r: [0.034, 0.034] }], (px, py) => col(py > H.w * 0.7 + 0.14 ? '#2a1a12' : K.face), 8));
  const J = []; if (!K.trunk) return J;
  for (const x of [-1, 1]) add(head, loft([{ p: [x * 0.13, -0.13, 0.26], r: [0.04, 0.04] }, { p: [x * 0.17, -0.27, 0.42], r: [0.036, 0.036] }, { p: [x * 0.16, -0.28, 0.6], r: [0.026, 0.026] }, { p: [x * 0.13, -0.21, 0.72], r: [0.006, 0.006] }], flat('#f1e8d2'), 9));
  let at = head, y = -0.05, z = H.len * 0.9; const R = [0.13, 0.112, 0.095, 0.08, 0.066, 0.054];
  for (let i = 0; i < 5; i++) { const j = new THREE.Group(); j.position.set(0, y, z); at.add(j); at = j; J.push(j); y = -0.19; z = i < 1 ? 0.07 : 0.015; add(j, loft([{ p: [0, 0.03, i ? 0 : -0.06], r: [R[i], R[i]] }, { p: [0, y * 0.5, z * 0.5], r: [(R[i] + R[i + 1]) / 2 * 1.02, (R[i] + R[i + 1]) / 2 * 1.02] }, { p: [0, y * 1.08, z * 1.08], r: [R[i + 1], R[i + 1]] }], (px, py, pz, t) => col(K.coat).offsetHSL(0, 0, Math.sin(t * 19) * 0.025), 11)); }
  return J;
}
