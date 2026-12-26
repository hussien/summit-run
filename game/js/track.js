// The shape of the track, seen from above. The rules know nothing about it: for them a course is always s metres along and
// u metres to the side. Only what is drawn is bent: on the screen by bend.js, and on the course map by chart.js.
// Map directions: x to the right, y down. A heading of 0 points along x, and turning right makes it grow.
const LAP = 1030, FROM = -160, COUNT = 1480, NEAR = 330; // one lap; the table reaches from FROM, one entry for each metre; how far along two places can be seen together
const deg = Math.PI / 180;

// A shape is a list of [metres, turn in degrees]. Turn 0 is straight, and a positive turn goes right.
export const TRACKS = {
  straight: { name: 'Straight', make: () => [[LAP, 0]] },
  curved: { name: 'Curved', make: () => [[65, 0], [90, 55], [180, -110], [180, 110], [180, -110], [180, 110], [90, -55], [65, 0]] },
  circle: { name: 'Circle', loop: true, make: () => [[LAP, -360]] },
  oval: { name: 'Oval', loop: true, make: () => [[110, 0], [295, -180], [220, 0], [295, -180], [110, 0]] },
  zigzag: { name: 'Zigzag', make: () => [[66, 0], [32, 55], ...[-110, 110, -110, 110, -110].flatMap(a => [[110, 0], [62, a]]), [40, 55], [32, 0]] },
  rectangle: { name: 'Rectangle', loop: true, make: () => [[120, 0], [60, 90], [155, 0], [60, 90], [240, 0], [60, 90], [155, 0], [60, 90], [120, 0]] },
  // the last four put shapes together
  zigcircle: { name: 'Zigzag and circle', make: () => [[50, 0], [32, 55], [90, 0], [62, -110], [90, 0], [62, 110], [90, 0], [40, -55], [30, 0], [440, -360], [44, 0]] },
  ovalrect: { name: 'Oval and rectangle', make: () => [[60, 0], [220, -180], [100, 0], [60, 90], [120, 0], [60, 90], [100, 0], [220, -180], [90, 0]] },
  circurve: { name: 'Circle, rectangle and curves', make: () => [[40, 0], [420, 360], [60, 0], [60, -90], [110, 0], [60, 90], [60, 0], [110, 60], [110, -60]] },
  all: { name: 'Zigzag, oval, rectangle and circle', make: () => [[25, 0], [28, 50], [64, 0], [52, -100], [64, 0], [28, 50], [25, 0], [170, -180], [44, 0], [54, 90], [34, 0], [54, 90], [16, 0], [356, -360], [16, 0]] },
  // after the summit
  hairpins: { name: 'Hairpin bends', make: () => [[40, 0], [55, 90], [40, 0], ...[-180, 180, -180, 180].flatMap(a => [[110, a], [70, 0]]), [30, 0], [55, -90], [90, 0]] },
  eight: { name: 'Figure eight', loop: true, make: () => [[76.7, 0], [361.6, 270], [153.4, 0], [361.6, -270], [76.7, 0]] },
  clover: { name: 'Four-leaf clover', loop: true, make: () => [0, 1, 2, 3].flatMap(() => [[34.25, 0], [126, 180], [63, -90], [34.25, 0]]) },
  winding: { name: 'Bends that get tighter', make: () => [[40, 0], [200, 100], [180, -140], [160, 160], [140, -170], [120, 170], [100, -120], [90, 0]] },
  grand: { name: 'Hairpins, clover and circle', make: () => [[24, 0], [50, 90], [20, 0], [100, -180], [40, 0], [100, 180], [20, 0], [50, -90], [34, 0], [120, 180], [62, -90], [30, 0], [360, -360], [20, 0]] },
};

// For every metre: place, heading, and how far the land reaches on each side before it would run into itself
const made = {};
function build(id) {
  const turn = new Float64Array(COUNT); let at = 0;
  for (const [len, a] of TRACKS[id].make()) { for (let i = Math.round(at); i < Math.round(at + len); i++) if (i - FROM < COUNT) turn[i - FROM] = a * deg / (Math.round(at + len) - Math.round(at)); at += len; }
  let soft = turn; for (let k = 0; k < 2; k++) { const t = soft; soft = t.map((_, i) => { let v = 0; for (let j = -7; j <= 7; j++) v += t[i + j] || 0; return v / 15; }); } // a curve begins gently
  const x = new Float64Array(COUNT), y = new Float64Array(COUNT), h = new Float64Array(COUNT), right = new Float64Array(COUNT), left = new Float64Array(COUNT), zero = -FROM;
  for (let i = zero + 1; i < COUNT; i++) { h[i] = h[i - 1] + soft[i]; const m = (h[i] + h[i - 1]) / 2; x[i] = x[i - 1] + Math.cos(m); y[i] = y[i - 1] + Math.sin(m); }
  for (let i = zero - 1; i >= 0; i--) { h[i] = h[i + 1] - soft[i + 1]; const m = (h[i] + h[i + 1]) / 2; x[i] = x[i + 1] - Math.cos(m); y[i] = y[i + 1] - Math.sin(m); }
  const bent = soft.some(v => v); for (let i = 0; i < COUNT; i++) { // the largest circle that touches the path here and no other part of it
    let r = 4000, l = 4000; if (bent) { const nx = -Math.sin(h[i]), ny = Math.cos(h[i]); for (let j = Math.max(0, i - NEAR); j < Math.min(COUNT, i + NEAR); j += 2) { const dx = x[j] - x[i], dy = y[j] - y[i], b = dx * nx + dy * ny, q = dx * dx + dy * dy; if (q < 9) continue; if (b > 0.01) r = Math.min(r, q / (2 * b)); else if (b < -0.01) l = Math.min(l, -q / (2 * b)); } }
    right[i] = r * 0.96; left[i] = l * 0.96;
  }
  return { id, ...TRACKS[id], x, y, h, right, left };
}
export let track = null;
export function setTrack(id = 'straight') { if (track?.id !== id) track = made[id] ||= build(id); return track; }

const lerp = (a, i, f) => a[i] + (a[i + 1] - a[i]) * f, squeeze = (u, m) => m * Math.tanh(u / m);
const spot = { x: 0, y: 0, h: 0, m: 0 };
// Where a place of the course is on the map. The result is used again by the next call.
export function onMap(s, u = 0) {
  const T = track, q = Math.max(0, Math.min(COUNT - 1.001, s - FROM)), i = Math.floor(q), f = q - i, more = s - FROM - q, h = lerp(T.h, i, f), m = lerp(u > 0 ? T.right : T.left, i, f), w = squeeze(u, m), c = Math.cos(h), n = Math.sin(h);
  spot.x = lerp(T.x, i, f) + c * more - n * w; spot.y = lerp(T.y, i, f) + n * more + c * w; spot.h = h; spot.m = m; return spot;
}
// The picture is bent around one place, the anchor: there everything keeps its place and direction.
export const anchor = { s: 0, x: 0, y: 0, h: 0, c: 1, n: 0, off: 0 };
export function setAnchor(s, u) { const p = onMap(s, 0), { x, y, h } = p; Object.assign(anchor, { s, x, y, h, c: Math.cos(h), n: Math.sin(h) }); anchor.off = u - squeeze(u, onMap(s, u).m); }
// From the straight course (x is u, z is -s) to where it is drawn, and back
export function bend(v) { const p = onMap(-v.z, v.x), dx = p.x - anchor.x, dy = p.y - anchor.y; v.x = -dx * anchor.n + dy * anchor.c + anchor.off; v.z = -anchor.s - (dx * anchor.c + dy * anchor.n); return v; }
export function unbend(v) {
  const a = -v.z - anchor.s, b = v.x - anchor.off, X = anchor.x + a * anchor.c - b * anchor.n, Y = anchor.y + a * anchor.n + b * anchor.c; let s = -v.z, u = v.x;
  for (let k = 0; k < 8; k++) { const p = onMap(s, 0), dx = X - p.x, dy = Y - p.y, c = Math.cos(p.h), n = Math.sin(p.h); s += (dx * c + dy * n) * 0.9; u = dy * c - dx * n; }
  const m = onMap(s, u).m; v.x = m * Math.atanh(Math.max(-0.99, Math.min(0.99, u / m))); v.z = -s; return v;
}
// The table for the graphics card: two rows of COUNT entries with four numbers each
export const table = { from: FROM, count: COUNT, fill(out) { const T = track; for (let i = 0; i < COUNT; i++) { out[i * 4] = T.x[i]; out[i * 4 + 1] = T.y[i]; out[i * 4 + 2] = T.h[i]; const k = (COUNT + i) * 4; out[k] = T.right[i]; out[k + 1] = T.left[i]; } } };
// A small drawing of the shape for the start screen
export function icon(id, size = 60) {
  const T = made[id] ||= build(id), l = []; for (let s = 0; s <= LAP; s += 10) l.push([T.x[s - FROM], T.y[s - FROM]]); const xs = l.map(p => p[0]), ys = l.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = (size - 12) / Math.max(w, h), X = x => (6 + (x - x0 + (Math.max(w, h) - w) / 2) * k).toFixed(1), Y = y => (6 + (y - y0 + (Math.max(w, h) - h) / 2) * k).toFixed(1);
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path d="M${l.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(l[0][0])}" cy="${Y(l[0][1])}" r="5" fill="var(--sun)" stroke="currentColor" stroke-width="1.5"/></svg>`;
}
setTrack();
