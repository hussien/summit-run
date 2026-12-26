// Round 1, Old Oak Forest: the shape of the course and everything placed on it.
// The race runs along s (metres from the start); u is metres left (-) or right (+) of the path centre.
export const LENGTH = 1100;
// A race has three stretches. The first two end in a cave that leads to the next; the last one ends at the lake.
export const ENDS = [1030, 1030, LENGTH], TOTAL = ENDS[0] + ENDS[1] + ENDS[2];
export const STREAM = { a: 459, b: 471, depth: 5 };
export const GAP = { a: 690, b: 708, depth: 16 };
export const TUNNEL = { a: 528, b: 598, u: 15 };
export const VINES = [-5, 0, 5];
export const VINE = { s: 699, len: 11, high: 11.5, swing: 1.05, half: 1.5, grabFrom: 681, grabTo: 692 };
export const CHECKPOINTS = [0, 90, 150, 235, 306, 408, 446, 500, 604, 632, 674, 712, 784, 834, 890, 965, 1018];

const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Everything is built on a straight course. Curves and corners are added when it is drawn: see track.js and bend.js.
export const toWorld = (s, u, y, out) => out.set(u, y, -s);

// The five places. The path itself is the same everywhere; the land beside it, the plants and the light change.
export const SCENES = {
  forest: { ford: -5.5, trees: [0.42, 0.34], many: 1, grass: '#5d7f34', grass2: '#87994a', path: '#8b6a45', path2: '#a5835a', rock: '#6b6253' },
  lake: { water: -5.5, ford: -5.5, trees: [0.2, 0.25], many: 0.8, grass: '#4f8548', grass2: '#7fa85c', path: '#a08a62', path2: '#bda67a', rock: '#6f7468' },
  cliffs: { left: true, wall: true, trees: [0, 0.75], many: 0.5, grass: '#7c8047', grass2: '#a3985a', path: '#a06f4c', path2: '#bd8a60', rock: '#9a6a4c' },
  snow: { slopes: true, trees: [0, 1], many: 0.8, grass: '#64805a', grass2: '#84987a', path: '#84725f', path2: '#9c8a76', rock: '#6d7480' },
  summit: { left: true, right: true, trees: [0, 1], many: 0.05, grass: '#7d8468', grass2: '#969a80', path: '#83786c', path2: '#a09486', rock: '#666b76' },
};
export let scene = 'forest', S = SCENES.forest;
export function setScene(id = 'forest') { scene = id; S = SCENES[id]; PLATFORMS.length = 6; PLATFORMS.push(...(EXTRA[id] || [])); MISSIONS = JOBS[id]; }
const stretch = s => smooth(25, 75, s) * (1 - smooth(985, 1040, s)); // where cliffs and slopes stand beside the path
const wet = s => smooth(40, 95, s) * (1 - smooth(610, 665, s)) + smooth(735, 780, s) * (1 - smooth(935, 985, s));
const beside = (s, side) => PLACES.reduce((k, p) => Math.sign(p.u) === side ? Math.max(k, 1 - smooth(16, 44, Math.abs(p.s - s))) : k, 0);
export const edge = (s, side) => 18 + 2.5 * Math.sin(s / 23 + side) + 34 * beside(s, side) + (side > 0 ? 11 * smooth(480, 505, s) * (1 - smooth(615, 645, s)) : 0); // how far out the cliff begins
// How much the land beside the path differs from the forest's gentle bank.
function shape(s, u, bank) {
  const a = Math.abs(u), side = Math.sign(u); if (a < 10 || scene === 'forest') return bank;
  if (S.water !== undefined) { if (side > 0) return bank; const k = wet(s) * smooth(11, 25, a), bed = S.water - 1.6 - 2.6 * smooth(25, 60, a) - 3.4 * smooth(17, 25, a) * (1 - smooth(44, 54, a)) * smooth(322, 338, s) * (1 - smooth(392, 408, s)) + 0.4 * Math.sin(s / 9 + u * 0.3); return bank + (bed - hills(s) - bank) * k; }
  const k = stretch(s);
  if (S.slopes) return bank + k * (side > 0 ? 0.5 * Math.max(0, a - 17) : -bank * 0.8 - 0.42 * Math.max(0, a - 17)) + k * 0.8 * Math.sin(s / 13 + u / 9) * smooth(14, 24, a);
  const e = edge(s, side), over = smooth(e, e + 5, a);
  if (side < 0 ? S.left : S.right) return bank * (1 - 0.85 * k) - k * over * (46 + 5 * Math.sin(s / 17));
  return bank * (1 - 0.6 * k) + k * (over * (17 + 4 * Math.sin(s / 31)) + smooth(e + 7, e + 12, a) * (13 + 5 * Math.sin(s / 19 + 2)));
}
export const beyond = (s, u) => { const a = Math.abs(u); return scene === 'lake' && u < 0 ? Math.min(45, Math.max(0, a - 145) * 0.4) * (1 - shoreline(s)) : (u < 0 ? S.left || S.slopes : S.right) ? 0 : a > 55 ? Math.min(30, (a - 55) * 0.3 * (1 - shoreline(s))) : 0; };
// Where the path runs through water: everyone swims, and floating logs from bank to bank make you dive.
export const FORD = { a: 146, b: 246, from: 166, to: 227, rafts: [197, 211], left: -36, right: 30 };
const forded = (s, u) => S.ford === undefined ? 0 : smooth(FORD.a, 176, s) * (1 - smooth(216, FORD.b, s)) * (u > 0 ? 1 - smooth(16, 29, u) : S.water === undefined ? 1 - smooth(24, 38, -u) : 1);
// Things that belong to a challenge: they change with every race, so the drawing of the land does not know them.
export const LOOSE = []; let pool = null;
export function setLoose(forms, water) { LOOSE.length = 0; LOOSE.push(...forms); pool = water || null; }
const pooled = (s, u) => !!pool && s > pool.a && s < pool.b && Math.abs(u) < pool.w;
export const level = (s, u) => s !== undefined && pooled(s, u) ? pool.level : S.water ?? S.ford; // height of the water beside or across the path
const afloat = (s, u) => (S.water !== undefined && u < -10 && wet(s) > 0.02) || (s > FORD.a && s < FORD.b && forded(s, u) > 0.02);
export const swims = (s, u) => pooled(s, u) || (afloat(s, u) && ground(s, u) < level() - 0.75);
export const steep = (s, u) => Math.hypot(ground(s + 0.6, u) - ground(s - 0.6, u), ground(s, u + 0.6) - ground(s, u - 0.6)) / 1.2;
export const grows = (s, u) => scene === 'forest' ? forded(s, u) < 0.35 : (steep(s, u) < 0.9 && !(afloat(s, u) && ground(s, u) < level() + 0.35) && ground(s, u) > hills(s) - 14);

const hills = s => 2.6 * Math.sin(s / 70) + 1.2 * Math.sin(s / 33) - 9 * smooth(985, 1095, s);
const rightWidth = s => 10 + 9 * smooth(500, 512, s) * (1 - smooth(612, 624, s));

// Places to find away from the path.
export const PLACES = [
  { id: 'ring', name: 'The mushroom ring', s: 150, u: 34 },
  { id: 'stones', name: 'The standing stones', s: 262, u: -37 },
  { id: 'pond', name: 'The quiet pond', s: 366, u: 40 },
  { id: 'owl', name: 'The lantern tree', s: 798, u: -37 },
  { id: 'meadow', name: 'The hidden meadow', s: 884, u: 41 },
  { id: 'lookout', name: 'The lookout', s: 1022, u: -37 },
];
export const shoreline = s => smooth(1030, 1085, s);
export const EDGE = 62; // how far from the path you can explore
export const LAKE = { s: 1098 };

// Height of the land, ignoring the stream and the gap.
export function land(s, u) {
  let h = plain(s, u);
  const P = PLACES[2], L = PLACES[5], d = Math.hypot(s - P.s, u - P.u);
  if (d < 20) { const c = plain(P.s, P.u), k = 1 - smooth(10, 20, d); h += (c - 1.5 * (1 - smooth(3, 11, d)) - h) * k; }
  if (S.water !== undefined) for (const q of [PLACES[1], PLACES[3]]) { const f = Math.hypot(s - q.s, u - q.u); if (f < 21) h += (S.water + 1.3 - h) * (1 - smooth(10, 21, f)); } // islands
  const k = s > FORD.a && s < FORD.b ? forded(s, u) : 0; if (k) h += Math.min(0, S.ford - 3.5 + 0.25 * Math.sin(s / 5 + u * 0.4) - h) * k;
  const e = Math.hypot(s - L.s, u - L.u); if (e < 26) h += 7.5 * (1 - smooth(3, 25, e));
  return h;
}
function plain(s, u) {
  const w = u > 0 ? rightWidth(s) : 10;
  const out = Math.max(0, Math.abs(u) - w);
  const shore = 1 - smooth(1046 + 6 * Math.sin(u * 0.06), 1094 + 9 * Math.sin(u * 0.045 + 1), s), bed = -7 * smooth(1104 + 7 * Math.sin(u * 0.05), 1165, s);
  const bank = shape(s, u, 7 * (1 - Math.exp(-out / 9)) + 1.3 * Math.sin(s / 11 + u * 0.3) * smooth(2, 14, out)) * shore;
  return hills(Math.min(s, 1100)) + bank + bed + 0.07 * Math.sin(s * 1.3) * Math.sin(u * 1.7);
}
const trench = (t, s, u) => {
  const wob = Math.abs(u) > 11 ? 0.8 * Math.sin(u * 0.7) : 0;
  return t.depth * smooth(t.a - 0.7 + wob, t.a + 0.5 + wob, s) * (1 - smooth(t.b - 0.5 + wob, t.b + 0.7 + wob, s));
};
export const ground = (s, u) => land(s, u) - trench(STREAM, s, u) - trench(GAP, s, u);
export const inTrench = s => (s > STREAM.a && s < STREAM.b) ? 'stream' : (s > GAP.a && s < GAP.b) ? 'gap' : null;

// Surfaces above the ground. rel is the height over the land at each end.
export const PLATFORMS = [
  { kind: 'bridge', a: 456.5, b: 473.5, u: -5, w: 1.5, rel: [0.12, 0.12] },
  { kind: 'bridge', a: 456.5, b: 473.5, u: 0, w: 1.7, rel: [0.12, 0.12] },
  { kind: 'bridge', a: 456.5, b: 473.5, u: 5, w: 1.3, rel: [0.12, 0.12] },
  { kind: 'ramp', a: 438, b: 457, u: 8.4, w: 1.4, rel: [0, 2.7], launch: true },
  { kind: 'high', a: 866, b: 880, u: 6, w: 1.4, rel: [0, 3.4] },
  { kind: 'high', a: 880, b: 962, u: 6, w: 1.4, rel: [3.4, 3.4] },
];
// Ledges to climb and a rope bridge, only in some places.
const EXTRA = {
  cliffs: [[340, 350, 1.9], [356, 366, 3.8], [372, 382, 5.6], [756, 766, 1.9], [772, 782, 3.8], [788, 799, 5.6]].map(([a, b, h]) => ({ kind: 'ledge', a, b, u: -8.4, w: 1.9, rel: [h, h] })),
  summit: [{ kind: 'rope', a: 688.5, b: 709.5, u: 8.2, w: 0.9, rel: [0.12, 0.12] }],
};
export const platformTop = (p, s) => land(s, 0) + p.rel[0] + (p.rel[1] - p.rel[0]) * clamp01((s - p.a) / (p.b - p.a));
export function surface(s, u, y) {
  let g = ground(s, u), on = null;
  for (const l of [PLATFORMS, LOOSE]) for (const p of l) if (s >= p.a && s <= p.b && Math.abs(u - p.u) <= p.w) {
    const t = platformTop(p, s);
    if (t > g && t <= y + 0.7) { g = t; on = p; }
  }
  if (swims(s, u)) g = level(s, u) - 0.75; // the animal floats
  return { y: g, on };
}
// How far left and right a runner may go.
export function limits(s, free) {
  if (free) return [-EDGE, EDGE];
  const open = (s > 512 && s < TUNNEL.a) || (s > TUNNEL.b - 1 && s < 616);
  const closing = s >= 604 && s < 616 ? 17.5 - (s - 604) * 0.67 : 17.5;
  return [S.wall && PLATFORMS.some(p => p.kind === 'ledge' && s > p.a - 5 && s < p.b + 1) ? -5.6 : -9.4, open ? closing : 9.4];
}

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// What each food looks like is in world.js; which animal eats what is in race.js.
// Gates cannot be jumped: run through the hoop, duck under the fire, find the way into the tunnel.
export const GATES = ['ring', 'flame', 'cave'], CROSS = ['log', 'roots', 'branch', ...GATES], WIDE = 13, HOOP = 2.1, CAVE = { len: 13, w: 2.5, wide: 17, high: 2.6 };
// What stands along both sides of the path. Touching one costs points and never a life.
export const SIDES = { forest: ['fire', 'bramble', 'stakes', 'rock'], lake: ['stakes', 'fire', 'rock', 'bramble'], cliffs: ['rock', 'fire', 'stakes', 'iron'], snow: ['ice', 'stakes', 'fire', 'rock'], summit: ['iron', 'fire', 'ice', 'rock'] };
// What sweeps over the path: a log on ropes, and a whirlwind. wide: metres to each side; time: seconds there and back; along: metres it moves up and down the path
export const SWEEP = { pend: { r: 1.15, wide: 5.6, time: 4.2, along: 0, rope: 9 }, twist: { r: 1.5, wide: 6.2, time: 7.5, along: 3 } }, SWAY = { wide: 3.2, time: 6.5 };
const turn = (t, time) => Math.sin(t / time * Math.PI * 2);
export const sweepU = (it, t) => SWEEP[it.type].wide * turn(t + it.beat, SWEEP[it.type].time);
export const sweepS = (it, t) => it.s0 + SWEEP[it.type].along * turn(t + it.beat, 4.7);
export const gateAt = (it, t) => it.sway ? it.sway.mid + SWAY.wide * turn(t + it.sway.beat, SWAY.time) : it.gate;
export const SPOTS = ['thorn', 'stump', 'toadstool', 'rock'];
const within = (s, list) => list.some(([a, b]) => s > a && s < b);
// How high a thing on the course floats or stands: on the high path or on the land.
export const baseY = it => it.high ? land(it.s, 0) + it.high : ground(it.s, it.u ?? 0);

// The longest jump at top speed is about 28 m. After something that lies across the path, the next one is at least
// ROOM away: enough to land and still have over half a second to act. Until SOFT metres the middle stays free of single obstacles.
export const ROOM = 40, SOFT = 34, MIDDLE = 4;

// Every round gets its own course: other obstacles, in other places, chosen from the seed.
export function makeItems(seed, diet = ['berry', 'egg'], woods = [], lv = {}) {
  const { gap = 1, holes = 0, falls = 0, mud = 1, traps = 0, balls = 0, rolls = 0, gates = 0, jets = 0, thin = 0, sides = 0, odd = 0, kinds: odds = [], bolts = 0, sway = 0, end = LENGTH, room = ROOM, soft = SOFT, clear = [] } = lv, items = [], r = rng(seed), pick = l => l[Math.floor(r() * l.length)], cross = [];
  const far = (s, l, d) => l.every(o => Math.abs((o.s ?? o) - s) > d);
  // across the path: jump over logs and roots, slide under branches
  const jumps = 0.25 + r() * 0.5; let run = 0, prev = '';
  const ford = S.ford === undefined ? [] : [[FORD.a - 8, FORD.b]];
  for (let s = 100 + r() * 14; s < 1062;) {
    if (within(s, ford) || within(s, [[321, 397], [424, 494], [597, 618], [655, 736], [860, 884]]) || !far(s, CHECKPOINTS, 5)) { s += 1 + r() * 3; continue; }
    if (odd && end - s > 45 && !within(s, ford.map(([a, b]) => [a - 14, b])) && !within(s, [[300, 400], [428, 482], [494, 628], [655, 806], [846, 972]]) && r() < odd) { // a swinging log or a whirlwind
      const type = pick(odds); cross.push({ type, s, s0: s, u: 0, r: SWEEP[type].r, beat: r() * 9 }); prev = ''; run = 0; s += room + r() * Math.max(6, 78 * (gap - 0.55)); continue;
    }
    if (r() < gates && end - s > 45 && !within(s, ford.map(([a, b]) => [a - 16, b])) && !within(s, [[300, 400], [406, 500], [496, 640], [640, 744], [706, 812], [838, 976], [1030, 1100]])) { // a gate, in the parts of the path where nothing else leads around it
      const n = r(), type = cross.at(-1)?.type === 'cave' ? 'ring' : n < 0.4 ? 'ring' : n < 0.72 ? 'flame' : 'cave', o = { type, s, u0: -WIDE, u1: WIDE, gate: -5 + r() * 10 }; if (type === 'cave') o.len = CAVE.len; cross.push(o); prev = ''; run = 0; s += room + (o.len || 0) + r() * Math.max(6, 78 * (gap - 0.55)); continue;
    }
    let type = r() < 0.45 ? 'branch' : r() < jumps ? 'log' : 'roots';
    run = (type === 'branch') === (prev === 'branch') ? run + 1 : 1; if (run > 2) { type = type === 'branch' ? 'log' : 'branch'; run = 1; } prev = type;
    let u0 = -10, u1 = 10; const q = r();
    if (s > 716 && s < 802) u0 = 0;                 // the chick's way home stays open
    else if (s > 503 && s < 528) u1 = 5; else if (s >= 528 && s < 598) u1 = 9;
    else if (s > 860 && s < 965) { if (type === 'branch') u1 = 3.8; }
    else if (q < 0.17) u1 = 2; else if (q < 0.34) u0 = -2;
    cross.push({ type, s, u0, u1 }); s += room + r() * Math.max(6, 78 * (gap - 0.55));
  }
  if (sway) for (const o of cross) if (o.type === 'ring' && r() < sway) o.sway = { mid: Math.max(-3, Math.min(3, o.gate)), beat: r() * 9 }; // hoops that move from side to side
  const landing = (s, u, rad = 1) => (Math.abs(u) - rad < MIDDLE && cross.some(o => s > o.s && s < o.s + soft)) || cross.some(o => GATES.includes(o.type) && s > o.s - 16 && s < o.s + (o.len || 0) + 7); // nothing stands in front of a gate or in a tunnel
  items.push(...cross);
  // single obstacles: three of the four kinds in any one round
  const kinds = [...SPOTS]; kinds.splice(Math.floor(r() * 4), 1); const spots = [];
  for (let s = 62; s < 1075; s += (8 + r() * 6) * (0.4 + 0.6 * gap)) {
    const u = -8 + r() * 16;
    if (!far(s, cross, 8) || landing(s, u) || within(s, [[322, 394], [432, 484], [504, 526], [598, 616], [668, 722]]) || (s > 720 && s < 800 && u < -3) || (s > 860 && s < 965 && Math.abs(u - 6) < 2.6) || (Math.abs(u) < 3 && CHECKPOINTS.some(c => s > c - 4 && s < c + 16))) continue;
    spots.push({ type: pick(kinds), s, u, r: 0.95 });
  }
  for (const o of spots) if (r() < traps) { o.type = 'trap'; o.r = 0.75; } // Brakk's snares
  items.push(...spots);
  for (let s = 130 + r() * 40; s < 1080; s += (70 + r() * 90) / mud) if (!within(s, [[425, 490], [500, 530], [595, 618], [655, 726], [860, 884]])) items.push({ type: 'mud', ice: scene === 'snow', s, u: (r() < 0.5 ? -1 : 1) * (2.5 + r() * 3), r: 3 + r() });
  // holes, and places where a branch can break off above the path
  const pits = [], calm = (s, u) => !within(s, [[316, 400], [434, 480], [500, 532], [594, 622], [664, 726], [856, 886]]) && !(s > 716 && s < 802 && u < -2) && !(s > 856 && s < 968 && u > 3) && !(Math.abs(u) < 4.5 && CHECKPOINTS.some(c => s > c - 5 && s < c + 15));
  for (let i = 0; i < 900 && pits.length < holes; i++) { const s = 100 + r() * 960, u = -7.6 + r() * 15.2, rad = 1.35 + r() * 0.65; if (calm(s, u) && !landing(s, u, rad) && far(s, cross, 5) && far(s, pits, 14) && spots.every(o => Math.hypot(o.s - s, o.u - u) > 4.5) && !items.some(o => o.type === 'mud' && Math.hypot(o.s - s, o.u - u) < o.r + 2.5)) pits.push({ type: 'hole', s, u, r: rad }); }
  items.push(...pits);
  const drops = []; for (let i = 0; i < 900 && drops.length < falls; i++) { const s = 90 + r() * 960; if (calm(s, 9) && far(s, drops, 22) && far(s, cross, 6) && far(s, pits, 5)) drops.push({ type: 'fall', s, u: -6 + r() * 12, aim: (r() - 0.5) * 2.4, r: 1.35, state: 'up', t: 0 }); }
  items.push(...drops);
  // lightning: three strikes in a row, each aimed at you when you come near
  const sky = []; for (let i = 0; i < 1500 && sky.length < bolts * 3; i++) { const s = 90 + r() * 930, row = [s, s + 13, s + 26]; if (row.every(q => q < end - 40 && calm(q, 9) && !within(q, ford) && !within(q, [[708, 806], [846, 972]]) && !cross.some(o => GATES.includes(o.type) && q > o.s - 22 && q < o.s + (o.len || 0) + 6) && far(q, cross, 5) && far(q, drops, 9)) && far(s, sky, 45)) sky.push(...row.map(q => ({ type: 'bolt', s: q, u: 0, r: 1.7, state: 'up', t: 0 }))); }
  items.push(...sky);
  const across = []; for (let i = 0; i < 900 && across.length < balls; i++) { const s = 130 + r() * 700; if (calm(s, 9) && far(s, across, 38) && far(s, cross, 5) && far(s, drops, 20) && far(s, pits, 5)) across.push({ type: 'ball', s, u: 26, r: 1.15, state: 'up', roll: 0 }); }
  items.push(...across);
  // fire or snow that rolls towards you: it starts about 58 m ahead and meets you 12 to 34 m before its own place
  const come = []; for (let i = 0; i < 900 && come.length < rolls; i++) { const s = 150 + r() * (end - 200); if (far(s, come, 60) && !within(s, [[330, 440], [440, 520], [520, 650], [668, 760], [716, 830]]) && cross.every(o => !(GATES.includes(o.type) || SWEEP[o.type]) || o.s + (o.len || 0) < s - 40 || o.s > s + 4)) come.push({ type: 'roll', s, u: -6 + r() * 12, r: 1.3, state: 'up', roll: 0 }); }
  items.push(...come);
  if (odd) for (let i = items.length - 1; i >= 0; i--) if (['fall', 'ball', 'hole', 'trap'].includes(items[i].type) && cross.some(o => SWEEP[o.type] && Math.abs(o.s - items[i].s) < (items[i].type === 'fall' || items[i].type === 'ball' ? 16 : 7))) items.splice(i, 1); // one thing at a time beside a swinging log or a whirlwind
  // food: 10 points on the path, 25 for a treat, 50 at a hidden place or at the end of the high path
  const free = (s, u) => far(s, cross, 2.4) && spots.every(o => Math.hypot(o.s - s, o.u - u) > 2.3) && pits.every(o => Math.hypot(o.s - s, o.u - u) > o.r + 0.6);
  const food = (s, u, pts, high = 0) => items.push({ type: 'food', food: diet[pts > 10 ? 1 : 0], s, u, pts, high });
  for (let s = 28 + r() * 10; s < 1070; s += 34 + r() * 26) {
    if (within(s, [[322, 392], [436, 474], [686, 710], [858, 966]])) continue;
    const u = -7 + r() * 14, lean = (r() - 0.5) * 1.8; for (let i = 0; i < 3; i++) { const x = s + i * 1.9, y = Math.max(-8.5, Math.min(8.5, u + lean * i)); if (free(x, y)) food(x, y, 10); }
  }
  for (let i = 0; i < 6; i++) food(890 + i * 11, 6, i < 5 ? 10 : 50, 3.4);
  for (const p of PLACES) { const e = Math.sign(p.u); food(p.s + 2, p.u - e * (p.id === 'pond' ? 13 : 5.5), 50); }
  for (let i = 0, n = 0; i < 200 && n < 14; i++) { // treats out in the forest
    const s = 30 + r() * 1020, u = (r() < 0.5 ? -1 : 1) * (12 + r() * 26);
    if (within(s, [[452, 478], [500, 620], [682, 716]]) || !far(s, items.filter(o => o.pts === 25), 26) || woods.some(t => Math.hypot(t.s - s, t.u - u) < t.r + 1.3) || !grows(s, u)) continue;
    food(s, u, 25); n++;
  }
  items.push({ type: 'leaf', s: 566, u: 15, high: 0 }, { type: 'leaf', s: 906 + r() * 40, u: 6, high: 3.4 });
  for (let i = 0; i < 60; i++) { const s = 190 + r() * 110, u = (r() < 0.5 ? -1 : 1) * (7.5 + r()); if (free(s, u)) { items.push({ type: 'leaf', s, u, high: 0 }); break; } }
  // fountains: a row of two or three jets that burst out of the ground in turn, always with room to pass between or beside them
  const rows = []; for (let i = 0; i < 1500 && rows.length < jets; i++) {
    const s = 95 + r() * (end - 140), shift = -1.5 + r() * 3, line = [-5.6, 0, 5.6].map(u => u + shift).filter(u => calm(s, u) && !landing(s, u, 1.5) && spots.every(o => Math.hypot(o.s - s, o.u - u) > 4) && pits.every(o => Math.hypot(o.s - s, o.u - u) > 5));
    if (line.length < 2 || !far(s, cross, 9) || !far(s, rows, 45)) continue; rows.push(s); const beat = r() * 4; line.forEach((u, k) => items.push({ type: 'geyser', s, u, r: 1.5, beat: beat + k * 1.35, state: 'still', h: 0 }));
  }
  // thin ice: it cracks when you step on it and breaks a moment later, so you have to be quick, jump, or go around
  const pans = []; for (let i = 0; i < 1500 && pans.length < thin; i++) {
    const s = 95 + r() * (end - 140), u = -4.5 + r() * 9, rad = 4 + r() * 0.8;
    if (calm(s, u) && far(s, cross, rad + 6) && far(s, pans, 40) && far(s, rows, 14) && spots.every(o => Math.hypot(o.s - s, o.u - u) > rad + 1.2) && pits.every(o => Math.hypot(o.s - s, o.u - u) > rad + o.r + 1) && !items.some(o => o.type === 'mud' && Math.hypot(o.s - s, o.u - u) < rad + o.r)) { pans.push(s); items.push({ type: 'thin', s, u, r: rad, state: 'whole', t: 0 }); }
  }
  // harmful things along both sides, spread evenly, never where the way into the forest or onto a platform begins
  const shut = (s, u) => within(s, [[320, 336], [434, 480], [660, 720]]) || (u > 0 ? within(s, [[500, 626], [856, 970]]) : within(s, [[336, 386], [716, 804]])) || PLACES.some(p => p.u * u > 0 && Math.abs(p.s - s) < 11) || MISSIONS.some(m => m.u * u > 0 && Math.abs(m.u) > 5 && Math.abs(m.s - s) < 9);
  for (const e of [-1, 1]) { const n = e < 0 ? Math.floor(sides / 2) : Math.ceil(sides / 2), first = 34, step = (end - first - 30) / Math.max(1, n); let last = 0; for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
    const s = first + (i + r()) * step, u = e * (9.9 + r() * 0.9); if (s - last < 5 || shut(s, u) || swims(s, u) || inTrench(s) || !far(s, cross, 3.5) || cross.some(o => o.len && s > o.s - 4 && s < o.s + o.len + 4) || pits.some(o => Math.hypot(o.s - s, o.u - u) < o.r + 1.4)) continue;
    last = s; items.push({ type: 'side', look: pick(SIDES[scene]), s, u, r: 0.85 }); break;
  } }
  const inside = it => it.u !== undefined && PLATFORMS.some(p => p.kind === 'ledge' && it.s > p.a - 1.5 && it.s < p.b + 1.5 && Math.abs(it.u - p.u) < p.w + 1.2); for (let i = items.length - 1; i >= 0; i--) if (inside(items[i])) items.splice(i, 1);
  if (ford.length) { // the water has its own things: floating logs to dive under, and food on the ground below
    for (let i = items.length - 1; i >= 0; i--) if (within(items[i].s, ford) && Math.abs(items[i].u ?? 0) < 34) items.splice(i, 1);
    for (const s of FORD.rafts) items.push({ type: 'raft', s: s - 1 + r() * 2, u0: FORD.left, u1: FORD.right });
    const u = -4 + r() * 8; for (const s of [201.5, 204, 206.5]) food(s, u, 10);
  }
  for (const [a, b] of clear) for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; if (o.s + (o.len || o.r || 0) > a && o.s < b + (o.type === 'roll' ? 60 : 0) && !(Math.abs(o.u ?? 0) > 13 && o.type === 'food')) items.splice(i, 1); } // room for the animal's own challenge
  if (end < LENGTH) for (let i = items.length - 1; i >= 0; i--) if (items[i].s > end - 24) items.splice(i, 1); // the cave at the end of a stretch
  items.forEach((it, i) => { it.id = i; it.gone = false; });
  return items;
}

// Trees and big rocks. They stand in the way, so the rules need them as well as the drawing.
export function makeWoods(seed = 5) {
  const r = rng(seed), list = [];
  const dry = s => (s > STREAM.a - 3 && s < STREAM.b + 3) || (s > GAP.a - 4 && s < GAP.b + 4);
  for (let c0 = -50; c0 < 1100; c0 += 50) {
    for (let i = 0; i < 46; i++) {
      const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (12.6 + Math.pow(r(), 1.2) * 50), q = r(), a = r() * 6.3, k = 0.8 + r() * 0.75, hue = r(), tone = r();
      if (dry(s) || s > 1078 || (u > 0 && u < 24 && s > 500 && s < 622) || Math.hypot(s - 6, u + 17) < 9 || Math.hypot(s - 563, u - 24) < 10 || PLACES.some(p => Math.hypot(p.s - s, p.u - u) < (p.id === 'meadow' ? 15 : 11))) continue;
      list.push({ kind: q < 0.42 ? 0 : q < 0.76 ? 1 : 2, s, u, a, k, hue, tone, r: [0.5, 0.42, 0.28][q < 0.42 ? 0 : q < 0.76 ? 1 : 2] * k + 0.3 });
    }
    for (let i = 0; i < 13; i++) { const s = c0 + r() * 50, u = (r() < 0.5 ? -1 : 1) * (10.8 + r() * 44), k = 0.35 + r() * r() * 1.9, a = r() * 6.3; if (!(u > 0 && s > 505 && s < 620 && u < 20) && !dry(s) && !PLACES.some(p => Math.hypot(p.s - s, p.u - u) < 8)) list.push({ kind: 3 + i % 2, s, u, a, k, r: k > 0.8 ? k * 0.85 + 0.2 : 0 }); }
  }
  if (scene === 'forest') { const keep = list.filter(t => grows(t.s, t.u)); list.length = 0; list.push(...keep); }
  if (scene !== 'forest') { // other trees, fewer of them, and none on cliffs or in the water
    const q = rng(seed + 9), [oak, pine] = S.trees; const keep = list.filter(t => { const c = q(), n = q(); if (t.kind < 3) { t.kind = c < oak ? 0 : c < oak + pine ? 1 : 2; t.r = [0.5, 0.42, 0.28][t.kind] * t.k + 0.3; } return grows(t.s, t.u) && !MISSIONS.some(m => (m.marks || []).some(([a, b]) => Math.hypot(a - t.s, b - t.u) < 5)) && (t.kind > 2 || n < S.many); }); list.length = 0; list.push(...keep);
  }
  for (const [s, u, rad] of [[6, -17, 3], [563, 24, 4.2], [VINE.s, -22, 1.6], [VINE.s, 22, 1.6], [798, -37, 2.4]]) list.push({ kind: 9, s, u, r: rad });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; list.push({ kind: 8, s: 262 + Math.cos(a) * 6, u: -37 + Math.sin(a) * 6, a: -a, k: 1.3 + (i * 37 % 10) / 14, r: 1 }); }
  list.forEach((t, i) => { t.id = i; });
  return list;
}

const forestJobs = [
  { id: 'acorns', name: 'Acorns', goal: 'Jump for 5 acorns', s: 325, u: -5, rival: { default: 'tiko', tiko: 'rusk' }, time: 9.5,
    acorns: [[339, -5], [351, -1], [363, 3], [375, 0], [387, -4]] },
  { id: 'chick', name: 'Lost chick', goal: 'Lead the chick to its nest', s: 724, u: -6, rival: { default: 'pira', pira: 'rusk' }, time: 11, nest: [792, -7.5] },
];

// Two side missions in each place. marks are the points to reach; aim says what to do there.
const job = (id, name, goal, label, aim, s, time, marks, o = {}) => ({ id, name, goal, label, aim, s, u: s < 500 ? -5 : -6, time, marks, rival: s < 500 ? { default: 'tiko', tiko: 'rusk' } : { default: 'pira', pira: 'rusk' }, ...o });
const JOBS = {
  forest: forestJobs,
  lake: [job('pearls', 'Pearls', 'Dive for 3 pearls with {duck}, come up with {jump}', 'Pearls', 'collect', 325, 21, [[346, -29], [361, -34], [376, -28]], { deep: true }),
    job('turtle', 'Turtle in the weeds', 'Kick the 3 weeds with {kick} to free the turtle', 'Weeds', 'break', 724, 16, [[769, -25], [773, -28], [777, -25]])],
  cliffs: [job('bell', 'The bell', 'Jump up the ledges and ring the bell', 'Bell', 'collect', 325, 9.5, [[379, -8.4]], { high: 5.6 }),
    job('egg', "The eagle's egg", 'Carry the egg up the ledges to the nest', 'Egg', 'carry', 724, 11.5, [[796, -8.4]], { high: 5.6 })],
  snow: [job('lanterns', 'Lanterns', 'Light 3 lanterns before the wind returns', 'Lanterns', 'collect', 325, 13.5, [[345, 5.5], [363, -6], [381, 5]]),
    job('flags', 'Flags', 'Slide through 6 flags with {slide}', 'Flags', 'slide', 724, 13, [[736, -5.5], [749, -5.5], [762, -5.5], [775, -5.5], [788, -5.5], [801, -5.5]])],
  summit: [job('snares', "Brakk's traps", 'Kick 3 of the traps with {kick} without stepping in', 'Traps', 'break', 325, 10.5, [[345, -3], [361, 4], [378, -4]], { sharp: true }),
    job('eagle', 'The sleeping eagle', 'Reach the eagle and wake it with {grab}', 'Eagle', 'wake', 724, 8, [[776, -6.5]])],
};
export let MISSIONS = JOBS.forest;
// Animals and currents in the lake.
export const PIKES = [[100, -38], [560, -32], [865, -32]], WHIRLS = [[130, -36], [420, -36], [600, -38], [905, -36]];
