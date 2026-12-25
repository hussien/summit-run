// The rider: a boy or a girl on the animal's back. The face is painted, or made from a photo by cartoon.js.
import * as THREE from 'three';
import { loft, flat, HULL, GHOST } from './animals.js';

export const SKINS = ['#f6d3b5', '#e8b88f', '#c98d5e', '#9a6238', '#5f3a22'], HAIRS = ['#1d1512', '#5a3520', '#a4602c', '#e2b65a', '#c2452a'];
const HEAD = 0.175, FACE = 256;

// The painted front of the head. face: a cartoon picture with a soft oval edge, or nothing for the drawn face.
export function paintFace(cv, look, face) {
  cv.width = cv.height = FACE; const g = cv.getContext('2d'), F = FACE; g.fillStyle = (face && look.tone) || look.skin; g.fillRect(0, 0, F, F);
  if (face) { g.drawImage(face, F * -0.04, F * 0.04, F * 1.08, F * 1.02); return cv; }
  const line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); f(); g.stroke(); }, dot = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const girl = look.kind === 'girl', dark = new THREE.Color(look.hair).multiplyScalar(0.7).getStyle();
  for (const x of [-1, 1]) {
    const X = F / 2 + x * 41; dot(X + x * 20, 176, 19, 12, 'rgba(226,92,72,.28)');
    dot(X, 138, 18, 22, '#fff'); dot(X - x * 2, 141, 12, 16, '#4a2c17'); dot(X - x * 2, 142, 7, 10, '#0d0806'); dot(X + 3, 134, 4.5, 5.5, '#fff');
    line('#1a100b', girl ? 6 : 4, () => g.arc(X, 141, 21, Math.PI * 1.12, Math.PI * 1.88)); if (girl) for (const k of [0, 9]) line('#1a100b', 3.5, () => { g.moveTo(X + x * (15 + k * 0.4), 128 + k); g.lineTo(X + x * (23 + k * 0.4), 121 + k); });
    line(dark, 7, () => g.arc(X, 126, 25, Math.PI * 1.27, Math.PI * 1.73));
  }
  line('rgba(90,40,20,.55)', 5, () => g.arc(F / 2, 164, 7, 0.3, Math.PI - 0.3));
  g.fillStyle = '#8c2c2a'; g.beginPath(); g.moveTo(F / 2 - 27, 187); g.quadraticCurveTo(F / 2, 197, F / 2 + 27, 187); g.quadraticCurveTo(F / 2, 226, F / 2 - 27, 187); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(F / 2 - 21, 190); g.quadraticCurveTo(F / 2, 198, F / 2 + 21, 190); g.quadraticCurveTo(F / 2, 206, F / 2 - 21, 190); g.fill();
  return cv;
}

export function makeRider(look, seat, picture) {
  const root = new THREE.Group(), body = new THREE.Group(), girl = look.kind === 'girl', k = seat.size, cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, transparent: true });
  const map = new THREE.CanvasTexture(picture); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const plain = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, transparent: true }), skinM = plain((picture.photo && look.tone) || look.skin), hairM = plain(look.hair), faceM = new THREE.MeshStandardMaterial({ map, roughness: 0.75, transparent: true });
  const add = (to, geo, mat = cloth, rim = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.renderOrder = 6; if (rim) { const a = new THREE.Mesh(geo, GHOST), b = new THREE.Mesh(geo, HULL); a.renderOrder = 4; b.renderOrder = 5; m.add(a, b); } to.add(m); return m; };
  root.position.set(0, seat.top - 0.05, seat.z); root.scale.setScalar(k);
  const w = seat.w / k, drop = seat.top / k, top = flat(girl ? '#d8476f' : '#2f78c4'), trim = flat(girl ? '#ffd2dd' : '#ffd45c'), legs = flat(girl ? '#4b3f86' : '#3c4a63'), shoe = flat('#f2efe6');
  for (const x of [-1, 1]) { // legs on both sides of the back
    add(root, loft([{ p: [x * 0.05, 0.05, -0.02], r: [0.085, 0.085] }, { p: [x * (w * 0.7 + 0.04), 0.045, 0.12], r: [0.07, 0.07] }, { p: [x * (w + 0.06), -drop * 0.35, 0.2], r: [0.058, 0.06] }, { p: [x * (w + 0.06), -drop * 0.35 - 0.24, 0.1], r: [0.045, 0.05] }], legs, 10));
    add(root, loft([{ p: [x * (w + 0.06), -drop * 0.35 - 0.26, 0.05], r: [0.045, 0.045] }, { p: [x * (w + 0.065), -drop * 0.35 - 0.275, 0.14], r: [0.05, 0.042] }, { p: [x * (w + 0.07), -drop * 0.35 - 0.285, 0.23], r: [0.03, 0.025] }], shoe, 9));
  }
  root.add(body); body.position.y = 0.05;
  add(body, loft([{ p: [0, -0.03, -0.01], r: [0.115, 0.095] }, { p: [0, 0.14, -0.01], r: [0.12, 0.095] }, { p: [0, 0.29, 0], r: [0.125, 0.085] }, { p: [0, 0.36, 0], r: [0.05, 0.05] }], (x, y, z) => (y > 0.12 && y < 0.19 ? trim : top)(x, y, z), 14));
  const arms = [-1, 1].map(x => { const a = new THREE.Group(); a.position.set(x * 0.12, 0.29, 0); a.rotation.order = 'ZXY'; body.add(a);
    add(a, loft([{ p: [0, 0.01, 0], r: [0.05, 0.05] }, { p: [x * 0.05, -0.12, 0.06], r: [0.042, 0.042] }, { p: [-x * 0.01, -0.17, 0.21], r: [0.034, 0.034] }], top, 9)); const h = add(a, new THREE.SphereGeometry(0.043, 9, 7), skinM, false); h.position.set(-x * 0.02, -0.175, 0.245); return a; });
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.015); body.add(head);
  // the face is laid on the front of the head as if projected from ahead, so a photo is not bent
  const geo = new THREE.SphereGeometry(HEAD, 26, 20), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / HEAD * 0.5 + 0.5, p.getY(i) / HEAD * 0.5 + 0.5); p.setXYZ(i, p.getX(i) * 0.96, p.getY(i) * 1.1, p.getZ(i)); } geo.computeVertexNormals(); add(head, geo, faceM);
  for (const x of [-1, 1]) add(head, new THREE.SphereGeometry(0.04, 8, 7), skinM, false).position.set(x * HEAD * 0.95, -0.015, -0.01);
  // hair: a cap that stays off the face
  const cap = new THREE.SphereGeometry(HEAD * 1.09, 26, 20), q = cap.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / HEAD, y = q.getY(i) / HEAD, z = q.getZ(i) / HEAD, edge = 0.56 + (girl ? 0.16 * Math.abs(x) : 0.09 * Math.sin(x * 9)) - x * x * 0.35, on = y > edge || z < (girl ? 0.05 : -0.05) - (y < -0.2 ? (girl ? 0.1 : 0.7) : 0), s = on ? 1 + 0.03 * Math.sin(x * 14 + z * 9) : 0.86; q.setXYZ(i, x * HEAD * s * 0.98, y * HEAD * s * 1.1 + (on && y > 0.5 ? 0.012 : 0), z * HEAD * s); } cap.computeVertexNormals(); add(head, cap, hairM);
  const tails = []; if (girl) for (const x of [-1, 1]) { const t = new THREE.Group(); t.position.set(x * 0.165, 0.05, -0.07); head.add(t); tails.push([t, x]); add(t, loft([{ p: [0, 0, 0], r: [0.03, 0.03] }, { p: [x * 0.06, -0.05, -0.02], r: [0.055, 0.055] }, { p: [x * 0.07, -0.17, -0.03], r: [0.046, 0.046] }, { p: [x * 0.05, -0.28, -0.02], r: [0.008, 0.008] }], flat(look.hair), 9)); add(t, new THREE.SphereGeometry(0.036, 8, 6), plain('#ffd45c'), false); }
  let lean = 0.1, clock = 0; const rider = {
    root, wave: false, turn: 0, high: seat.leg + seat.top + 0.85 * k,
    pose(a, dt) { // sit up, lean into a sprint, lie flat under a branch
      clock += dt; const v = Math.hypot(a.vs, a.vu), run = Math.min(1, v / 8), f = a.stride * Math.PI * 2, r = Math.min(1, dt * 11), flatOut = a.duck || a.slide > 0 || a.tunnel;
      lean += ((flatOut ? 1.2 : a.swing ? 0.75 : !a.grounded ? 0.5 : a.sprinting ? 0.42 : 0.06 + run * 0.14) - lean) * r; body.rotation.x = lean + Math.sin(f) * 0.05 * run; body.position.y = 0.05 + Math.abs(Math.sin(f)) * 0.025 * run; head.rotation.x = -lean * 0.72 + Math.sin(f + 0.8) * 0.04 * run; head.rotation.y = rider.wave ? Math.max(-1, Math.min(1, rider.turn)) : v < 0.5 ? Math.sin(clock * 0.6) * 0.16 : 0;
      const hi = rider.wave && v < 0.5; arms.forEach((m, i) => { m.rotation.x += ((hi && i ? -2.3 : -lean * 0.45) - m.rotation.x) * r; m.rotation.z = hi && i ? -0.45 + Math.sin(clock * 7) * 0.3 : 0; });
      for (const [t, x] of tails) { t.rotation.x = run * 0.55 + Math.sin(f) * 0.2 * run; t.rotation.z = x * Math.sin(clock * 2) * 0.05; }
    },
    dispose() { root.removeFromParent(); root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material !== HULL && o.material !== GHOST) o.material.dispose(); }); map.dispose(); },
  };
  return rider;
}
