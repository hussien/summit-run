// What makes each animal different: its special move and its two challenges. Only the rules; trials.js draws them.
import * as C from './course.js';

const near = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PRICE = 25, REST = 1.2; // energy a special move takes, and seconds before the next one
// how: the keys that do it. The Special key does it as well.
export const MOVES = {
  fox: { name: 'Zigzag dash', short: 'Dash', how: '{slide}, then {left} or {right}', brief: 'Slide, then lean', what: 'a quick jump of five metres to the side' },
  otter: { name: 'Torpedo roll', short: 'Roll', how: '{slide} with {duck} in the water', brief: 'Move down + Slide', what: 'shoots ahead, fastest in the water' },
  goat: { name: 'Wall bounce', short: 'Bounce', how: '{jump}, then {jump} again near a rock, log or tree', brief: 'Jump twice at a rock', what: 'a second jump in the air' },
  monkey: { name: 'Vine chain', short: 'Vine', how: '{jump}, then {grab} with {left} or {right}', brief: 'Jump, then Grab', what: 'catches a vine in the air and flies on' },
  horse: { name: 'Gallop leap', short: 'Leap', how: 'very fast {sprint} with {jump}', brief: 'Very fast + Jump', what: 'the longest jump of all' },
  tiger: { name: 'Pounce', short: 'Pounce', how: 'hold {duck}, then {jump}', brief: 'Hold Down, then Jump', what: 'a jump over anything, from a crouch' },
  lion: { name: 'Roar', short: 'Roar', how: '{duck} with {kick}', brief: 'Move down + Kick', what: 'slows every rival nearby' },
  donkey: { name: 'Double back kick', short: 'Kick x2', how: '{back} with {kick}', brief: 'Stick down + Kick', what: 'the hardest kick, behind and ahead' },
  elephant: { name: 'Charge', short: 'Charge', how: '{sprint} with {kick}', brief: 'Sprint + Kick', what: 'smashes logs, branches and rocks' },
  giraffe: { name: 'Neck sweep', short: 'Sweep', how: '{grab} with {kick}', brief: 'Grab + Kick', what: 'clears branches ahead and picks food all around' },
};

// ---- special moves
const solid = (race, p, d = 3.5) => race.items.some(i => !i.gone && ((['rock', 'stump', 'log', 'roots', 'trap'].includes(i.type) || (i.type === 'fall' && i.state === 'down')) && Math.abs(i.s - p.s) < d && (i.u === undefined ? p.u > i.u0 - 1 && p.u < i.u1 + 1 : Math.abs(i.u - p.u) < d)) || (i.type === 'cave' && i.s - p.s < d && p.s < i.s + i.len + d))
  || [Math.floor(p.s / 10), Math.floor((p.s + d) / 10)].some(b => (race.near.get(b) || []).some(t => Math.hypot(t.s - p.s, t.u - p.u) < t.r + d))
  || [...C.PLATFORMS, ...C.LOOSE].some(f => f.kind === 'ledge' && p.s > f.a - d && p.s < f.b + d && Math.abs(p.u - f.u) < f.w + d) || !!race.trial?.walls?.some(w => !w.gone && Math.abs(w.s - p.s) < d);
// Runs just before the animal moves. Sees whether the keys ask for the special move, and does it. Returns the keys that are left for everything else.
export function moves(race, input, press, dt) {
  const p = race.player, side = (input.right ? 1 : 0) - (input.left ? 1 : 0), edge = side && side !== p.wasSide; p.wasSide = side;
  p.powerCool = Math.max(0, (p.powerCool || 0) - dt); p.charge = Math.max(0, (p.charge || 0) - dt); p.rush = Math.max(0, (p.rush || 0) - dt); p.sweep = Math.max(0, (p.sweep || 0) - dt); p.roar = Math.max(0, (p.roar || 0) - dt); p.vine = Math.max(0, (p.vine || 0) - dt);
  if (p.dash > 0) { p.dash -= dt; p.u += p.dashDir * 18 * dt; }
  const low = p.low || 0; p.low = input.duck && p.grounded && !p.swim ? low + dt : press.jump ? low : 0; p.grabT = press.grab ? 0.3 : Math.max(0, (p.grabT || 0) - dt); p.kickT = press.kick ? 0.3 : Math.max(0, (p.kickT || 0) - dt);
  if (p.tunnel || p.swing || p.ride || p.stun > 0 || p.done) return press;
  const vine = p.s > C.VINE.grabFrom - 3 && p.s < C.VINE.grabTo + 4, asked = {
    fox: p.slide > 0 && edge, otter: p.swim && input.duck && press.slide, goat: !p.grounded && press.jump && !p.swim && solid(race, p), monkey: !p.grounded && press.grab && !vine, horse: p.grounded && press.jump && input.sprint === 2 && input.fwd && !p.tired && !p.swim,
    tiger: p.grounded && press.jump && low > 0.35, lion: input.duck && press.kick, donkey: input.back && press.kick, elephant: p.sprinting && press.kick, giraffe: (press.kick || press.grab) && p.grabT > 0 && p.kickT > 0,
  }[p.kind];
  if (!press.power && !asked) return press;
  if (press.power && p.kind === 'goat' && !p.grounded && !solid(race, p)) { race.emit('weary', { why: 'rock' }); return press; }
  if (p.energy < PRICE || p.powerCool > 0) { if (press.power && p.energy < PRICE) race.emit('weary', { why: 'energy' }); return press; }
  p.energy -= PRICE; p.powerCool = REST; race.used = (race.used || 0) + 1; const rest = { ...press }, up = (vy, vs) => { p.leapt = !p.on && !p.swim && (p.grounded || !!p.leapt); p.vy = vy; p.vs = Math.max(p.vs, Math.min(vs, p.vs + 9)); p.grounded = false; p.on = null; p.duck = false; p.slide = 0; p.leap = true; p.wantJump = 0; p.low = 0; rest.jump = false; };
  if (p.kind === 'fox') { p.dash = 0.28; p.dashDir = side || -(p.dashDir || -1); if (p.grounded) p.slide = Math.max(p.slide, 0.45); }
  if (p.kind === 'otter') { p.rush = p.swim ? 1.1 : 0.8; p.rushV = p.swim ? 16.5 : 17; p.vs = Math.max(p.vs, p.rushV); if (!p.swim) p.slide = 0.8; rest.slide = false; }
  if (p.kind === 'goat') up(p.grounded ? p.jump * 1.6 : p.jump * 1.3, 15);
  if (p.kind === 'monkey') { up(p.grounded ? 12.5 : 9.5, 15); p.vu = side * 8; p.vine = 0.7; rest.grab = false; p.grabT = 0; }
  if (p.kind === 'horse') up(15.5, 22.5);
  if (p.kind === 'tiger') up(16, 16);
  if (p.kind === 'lion') { p.roar = 0.9; rest.kick = false; p.kickCool = 0.4; for (const r of race.rivals) if (race.here(r) && !r.done && !r.tunnel && Math.hypot(r.s - p.s, r.u - p.u) < 15) { r.slow = 1.9; r.vs *= 0.35; r.wind = 0; r.kickCool = Math.max(r.kickCool, 4); race.emit('kicked', r); } for (const k of race.pikes) if (Math.hypot(k.s - p.s, k.u - p.u) < 15) k.scared = 8; }
  if (p.kind === 'donkey') { p.kick = 0.35; p.kickDir = 'back'; p.kickCool = 0.7; p.kickHow = 'double'; rest.kick = false; for (const r of race.rivals) if (race.here(r) && !r.done && !r.tunnel && Math.abs(r.s - p.s) < 5 && Math.abs(r.u - p.u) < 2.4) { r.slow = 2.6; r.vs *= 0.1; r.trip = 0.8; r.wind = 0; r.kickCool = Math.max(r.kickCool, 4); race.emit('kicked', r); } smash(race, i => Math.abs(i.s - p.s) < 5 && Math.abs(i.u - p.u) < 1.8); }
  if (p.kind === 'elephant') { p.charge = p.rush = 1.25; p.rushV = 17; p.vs = Math.max(p.vs, 14); rest.kick = false; }
  if (p.kind === 'giraffe') { p.sweep = 0.6; p.kickT = p.grabT = 0; rest.kick = rest.grab = false; p.kick = 0.35; p.kickDir = side < 0 ? 'left' : side > 0 ? 'right' : 'front'; p.kickCool = 0.6; for (const i of race.items) if (!i.gone && i.type === 'branch' && i.s - p.s > -1 && i.s - p.s < 14 && p.u > i.u0 - 1 && p.u < i.u1 + 1) { i.gone = true; race.emit('smash', { ...i, u: p.u }); } for (const i of race.items) if (!i.gone && i.type === 'food' && Math.hypot(i.s - p.s, i.u - p.u) < 6) race.take(i); for (const r of race.rivals) if (race.here(r) && !r.done && Math.hypot(r.s - p.s, r.u - p.u) < 3.4) { r.slow = 1; r.vs *= 0.4; race.emit('kicked', r); } }
  race.emit('power', p); if (race.trial) TRIALS[race.trial.id].power?.(race, race.trial, p);
  return rest;
}
function smash(race, test) { for (const i of race.items) if (!i.gone && i.u !== undefined && (C.SPOTS.includes(i.type) || i.type === 'trap' || (i.type === 'fall' && i.state === 'down')) && test(i)) { i.gone = true; race.emit('smash', i); } }
// Running into something: a charging elephant goes straight through, and at a sprint it also breaks stumps and rocks.
export function breaks(p, it) { return (p.charge > 0 && !C.GATES.includes(it.type)) || (p.heavy && p.sprinting && (it.type === 'stump' || it.type === 'rock')); }

// Rivals use a move of their own now and then, on mid and hard.
const LIKE = { fox: 'burst', otter: 'roll', goat: 'leap', monkey: 'leap', hare: 'leap', boar: 'burst' };
export function rivalMove(race, r, dt, quiet) {
  r.boost = Math.max(0, (r.boost || 0) - dt); if (race.mode === undefined || race.mode.moves === 0) return; r.moveCool = (r.moveCool ?? 8 + race.rand() * 12) - dt;
  if (r.moveCool > 0 || !r.grounded || r.swim || r.on || r.slow > 0 || r.wind > 0 || r.down > 0 || r.tunnel || r.inCave) return;
  if (race.items.some(i => !i.gone && C.CROSS.includes(i.type) && i.s - r.s > -3 && i.s - r.s < 24) || [C.STREAM.a, C.GAP.a, C.TUNNEL.a, race.ends[r.part]].some(s => s - r.s > -4 && s - r.s < 26) || (r.s > C.STREAM.a - 4 && r.s < C.TUNNEL.b) || (r.s > C.GAP.a - 26 && r.s < C.GAP.b + 2)) return; // not where it could go wrong
  r.moveCool = race.mode.moves + race.rand() * 8; r.boost = 1.2; const how = LIKE[r.kind]; if (how === 'leap') { r.vy = r.jump; r.grounded = false; } if (!quiet) race.emit('rivalMove', r);
}

// ---- challenges
// Where a challenge fits: [from, to, parts of the race where nothing else happens there]
const SLOTS = [[256, 318, [0, 1, 2]], [331, 396, [1, 2]], [736, 801, [0, 2]], [805, 856, [0, 1, 2]]];
export const WIDE = 5.6; // a challenge fills the middle of the path; rivals pass beside it
export function plan(race, r) {
  const own = Object.keys(TRIALS).filter(id => TRIALS[id].kind === race.player0.kind), k = race.level.hard * 0.6 + race.mode.hard; if (r() < 0.5) own.reverse();
  const parts = race.practice ? [0, 0] : (() => { const l = [0, 1, 2]; l.splice(Math.floor(r() * 3), 1); return l; })(), taken = [];
  return own.map((id, n) => {
    const D = TRIALS[id], fit = SLOTS.filter(q => (race.practice || q[2].includes(parts[n])) && q[1] - q[0] >= D.len && !taken.includes(q)), q = fit[Math.floor(r() * fit.length)]; if (race.practice) taken.push(q);
    const s = q[0] + r() * (q[1] - q[0] - D.len), t = { id, part: parts[n], s, len: D.len, name: D.name, state: 'open', t: 0, k, got: [], forms: [], wide: D.wide ?? WIDE, count: 0, seed: r() };
    D.make(t, k, r); return t;
  });
}
export const zone = t => [t.s - 16, t.s + t.len + 12];
const land = s => C.land(s, 0), wall = (s, o = {}) => ({ s, u0: -WIDE, u1: WIDE, h: 9, hp: 0, ...o });
const mates = list => list.map(([kind, s, u, o]) => ({ kind, s, u, y: C.ground(s, u), vs: 0, vu: 0, vy: 0, stride: 0, grounded: true, slide: 0, kick: 0, duck: false, home: [s, u], ...o })), go = (a, vs, vu, dt) => { a.vs = vs; a.vu = vu; a.s += vs * dt; a.u += vu * dt; a.y = C.surface(a.s, a.u, C.ground(a.s, a.u) + 9).y; a.stride += Math.hypot(vs, vu) * dt / 2.6; };
const get = (race, t, i, q) => { t.got.push(i); race.emit('acorn', { s: q.s, u: q.u, y: q.h ?? 1 }); };

// make: what stands where. step: true for won, a word for lost. solve: how the test player does it.
export const TRIALS = {
  maze: { kind: 'fox', name: 'Thorn maze', len: 50, goal: 'Weave through the gaps in the thorns', brief: 'Weave through the thorns', tip: 'fox',
    make(t, k, r) { let g = r() < 0.5 ? -3.4 : 3.4; t.time = 11 - 2.6 * k; t.walls = [0, 1, 2, 3, 4].map(i => { const w = wall(t.s + 8 + i * 9, { gap: g, gw: 1.75 - 0.35 * k, h: 3.6, kind: 'hedge' }); g = -Math.sign(g) * (1.4 + r() * 2.3); return w; }); },
    step: (race, t, p) => p.s > t.s + 46,
    solve(race, t, p, i) { const w = t.walls.find(w => w.s > p.s - 0.7); i.aim = w ? w.gap : p.u; i.sprint = false; if (w && w.s - p.s < 4 && Math.abs(w.gap - p.u) > w.gw - 0.4) i.fwd = false; } },
  burrow: { kind: 'fox', name: 'Collapsing burrow', len: 50, goal: 'Get out before the roof falls. Slide under the beams with {slide}', brief: 'Get out! Slide under beams', tip: null,
    make(t, k, r) { t.gate = -2 + r() * 4; t.walls = [wall(t.s + 8, { gap: t.gate, gw: 1.9, kind: 'mouth' })]; t.lane = { a: t.s + 8, b: t.s + 47, u: t.gate, w: 1.75, high: 2.3 }; t.beams = [19, 30, 40].map(d => t.s + d + r() * 2); t.v = 9.4 + 2.2 * k; t.front = t.s - 2; },
    step(race, t, p, i, press, dt, was) { const v = p.stun ? 0 : t.v; if (p.s > t.s + 7) t.front += v * dt; for (const b of t.beams) if (p.s > b - 0.5 && p.s < b + 0.5 && !p.duck) { p.s = Math.min(was, b - 0.5); if (p.vs > 3) race.emit('wall', t); p.vs = Math.min(p.vs, 1.5); } if (t.front > p.s - 0.6 && p.s > t.lane.a) { p.slow = 1; return 'roof'; } return p.s > t.lane.b; },
    solve(race, t, p, i, press) { i.aim = t.gate; i.sprint = 1; if (t.beams.some(b => b - p.s > -0.7 && b - p.s < 4)) { i.duck = true; } } },
  rapids: { kind: 'otter', name: 'Against the current', len: 50, wide: 9.6, goal: 'Dive with {duck} through the hoops under water', brief: 'Dive through the hoops', tip: 'otter',
    make(t, k, r) { const a = t.s + 7, b = t.s + 42; let top = -99; for (let s = a; s <= b; s++) top = Math.max(top, land(s)); t.pool = { a, b, w: 10, level: top + 2.6 }; const rel = (s, y) => y - land(s); t.forms = [{ kind: 'rim', a: t.s, b: a, u: 0, w: 10, rel: [0, rel(a, t.pool.level - 0.2)] }, { kind: 'rim', a: b, b: b + 1.5, u: 0, w: 10, rel: [rel(b, t.pool.level - 0.8), rel(b + 1.5, t.pool.level + 0.1)] }, { kind: 'rim', a: b + 1.5, b: t.s + 50, u: 0, w: 10, rel: [rel(b + 1.5, t.pool.level + 0.1), 0] }]; t.flow = 2 + 1.6 * k; t.time = 17 - 3 * k; let g = r() < 0.5 ? -1 : 1; t.marks = [0, 1, 2, 3].map(i => { g = -g; return { s: a + 7.5 + i * 8, u: g * (0.5 + r() * 1.5) }; }); t.need = 3; },
    step(race, t, p, i, press, dt, was) { if (p.swim && p.s > t.pool.a && p.s < t.pool.b) p.s -= t.flow * dt; t.marks.forEach((m, n) => { if (!t.got.includes(n) && was < m.s && p.s >= m.s && Math.abs(p.u - m.u) < 1.6 && (p.deep || 0) > 0.75) get(race, t, n, { ...m, h: 0.8 }); }); if (p.s > t.pool.b + 1) return t.got.length >= t.need || 'missed'; },
    solve(race, t, p, i, press) { const m = t.marks.find(m => m.s > p.s); i.aim = m ? m.u : 0; i.duck = p.s < t.pool.b - 4 && p.swim; if (p.swim && p.energy > 60 && !p.powerCool) press.power = true; } },
  waterfall: { kind: 'otter', name: 'Waterfall ride', len: 58, goal: 'Slide down the waterfall between the rocks', brief: 'Steer between the rocks', tip: null,
    make(t, k, r) { const a = t.s + 12; t.forms = [{ kind: 'rim', a: t.s, b: a, u: 0, w: WIDE, rel: [0, 5.6] }, { kind: 'flow', a, b: t.s + 56, u: 0, w: WIDE, rel: [5.6, 0] }]; t.v = 11.5 + 2.5 * k; t.may = k < 0.35 ? 2 : 1; let g = r() * 7 - 3.5; t.rocks = []; for (let i = 0; i < 5; i++) { const s = a + 8 + i * 7.4; g = clamp(g + (r() < 0.5 ? -1 : 1) * (1 + r() * 1.7), -3.6, 3.6); for (const u of [-4.4, -1.5, 1.5, 4.4]) if (Math.abs(u - g) > 1.85) t.rocks.push({ s: s + r() * 0.6, u, hit: false }); } },
    step(race, t, p, i, press, dt) { if (p.s > t.s + 11) { p.vs = near(p.vs, t.v, 26 * dt); p.u = clamp(p.u, -WIDE + 0.5, WIDE - 0.5); if (p.y > C.surface(p.s, p.u, 99).y + 0.4) p.vy -= 25 * dt; } for (const q of t.rocks) if (!q.hit && Math.hypot(q.s - p.s, q.u - p.u) < 1.25) { q.hit = true; t.count++; p.vs *= 0.45; race.emit('wall', t); } if (t.count > t.may) return 'rocks'; return p.s > t.s + 55; },
    solve(race, t, p, i) { let best = 1e9; for (let x = -4.6; x <= 4.6; x += 0.2) { let c = Math.abs(x - p.u) * 0.2; for (const q of t.rocks) { const d = q.s - p.s; if (d > -1 && d < 9) c += Math.max(0, 1.75 - Math.abs(q.u - x)) * (d < 6.5 ? 30 : 6); } if (c < best) { best = c; i.aim = x; } } } },
  ledges: { kind: 'goat', name: 'Cliff ledges', len: 50, goal: 'Jump up the ledges to the flag', brief: 'Jump up to the flag', tip: 'goat',
    make(t, k, r) { const h = 2.7 + 0.5 * k; let g = r() < 0.5 ? -1 : 1; t.time = 13 - 3 * k; t.forms = [0, 1, 2].map(i => { g = -g; return { kind: 'ledge', a: t.s + 10 + i * 13, b: t.s + 19 + i * 13, u: g * 1.9, w: 2.4, rel: [h * (i + 1), h * (i + 1)] }; }); const f = t.forms[2]; t.flag = { s: f.b - 2, u: f.u, h: f.rel[0] }; },
    step: (race, t, p) => p.on === t.forms[2] || p.y > land(p.s) + t.flag.h - 0.3 && Math.hypot(p.s - t.flag.s, p.u - t.flag.u) < 3 ? true : p.s > t.forms[2].b + 1 ? 'missed' : false,
    solve(race, t, p, i, press) { const n = t.forms.indexOf(p.on); if (n >= 0) t.at = n; else if (p.grounded) t.at = -1; const f = t.forms[(t.at ?? -1) + 1]; i.sprint = false; if (!f) return; const d = f.a - p.s; i.aim = f.u; if (p.grounded) { if (p.on) i.aim = clamp(f.u, p.on.u - 1.7, p.on.u + 1.7); if (d < 5 && d > 0.8) press.jump = true; if (d < 0.8) { i.fwd = false; i.back = true; } } else if (p.s > f.a + 1.5) { i.fwd = false; i.back = true; } } },
  beam: { kind: 'goat', name: 'Beam in the wind', len: 50, goal: 'Cross the narrow beam and lean against the wind', brief: 'Lean against the wind', tip: null,
    make(t, k, r) { t.u = -2 + r() * 4; t.forms = [{ kind: 'rim', a: t.s + 4, b: t.s + 11, u: t.u, w: 1.7, rel: [0, 2.8] }, { kind: 'beam', a: t.s + 11, b: t.s + 47, u: t.u, w: 0.85 - 0.15 * k, rel: [2.8, 2.8] }]; t.push = 2 + 1.8 * k; t.wind = 0; t.blow = 1.2; t.dir = r() < 0.5 ? -1 : 1; },
    step(race, t, p, i, press, dt) { if (p.on === t.forms[1] || t.crossed) { t.crossed = true; t.blow -= dt; if (t.blow <= 0) { t.wind = t.wind ? 0 : t.dir; if (!t.wind) t.dir = -t.dir; else race.emit('puff', t); t.blow = t.wind ? 1.1 : 0.9; } p.u += t.wind * t.push * dt; if (p.y < land(p.s) + 1.6 && p.s < t.s + 46.5) return 'fell'; } else if (p.s > t.s + 14 && p.y < land(p.s) + 1.6) return 'fell'; return p.s > t.s + 46.5; },
    solve(race, t, p, i) { i.aim = t.u - (t.wind || 0) * 0.3; i.sprint = false; i.tight = true; if (p.s < t.s + 5 && Math.abs(p.u - t.u) > 1.2) i.fwd = p.s < t.s + 1.5; } },
  treetops: { kind: 'monkey', name: 'Treetops', len: 60, goal: 'Cross the treetops and never touch the ground', brief: 'Stay off the ground!', tip: 'monkey',
    make(t, k, r) { let g = r() < 0.5 ? -1 : 1, s = t.s + 9; const gap = 7.4 + 1.6 * k; t.forms = [{ kind: 'rim', a: t.s + 1, b: s, u: 0, w: 2.6, rel: [0, 3.6] }]; for (let i = 0; i < 4; i++) { t.forms.push({ kind: 'crown', a: s, b: s + 6.4, u: i ? g * 1.5 : 0, w: 2.6, rel: [3.6, 3.6] }); s += 6.4 + gap; g = -g; } t.out = s - gap; },
    step(race, t, p) { if (p.on?.kind === 'crown') t.up = true; if (t.up ? p.y < land(p.s) + 1.2 : p.s > t.s + 13) return 'fell'; return p.on === t.forms[4]; },
    solve(race, t, p, i, press) { const n = t.forms.findIndex(f => p.s < f.b - 0.2 && f.kind !== 'rim'), f = t.forms[n], on = t.forms.find(f => p.s >= f.a && p.s <= f.b); i.sprint = false; i.aim = p.grounded ? (t.forms[t.forms.indexOf(on) + 1] || on || f)?.u ?? 0 : f ? f.u : p.u; if (p.s < t.s + 9) i.aim = 0; if (on && on.kind === 'crown' && p.grounded) { i.aim = clamp(i.aim, on.u - 1.8, on.u + 1.8); if (on.b - p.s < 1.4) press.jump = true; } if (!p.grounded && f && p.s > f.a + 1.5) i.fwd = false, i.back = p.vs > 7; } },
  fruit: { kind: 'monkey', name: 'Swinging fruit', len: 60, goal: 'Jump and catch the swinging fruit', brief: 'Jump and catch the fruit', tip: null,
    make(t, k, r) { t.marks = [0, 1, 2, 3, 4].map(i => ({ s: t.s + 11 + i * 11, u: 0, h: 3.1, w: r() * 6.3 })); t.fast = 1.2 + 0.9 * k; t.need = k < 0.4 ? 3 : 4; },
    step(race, t, p, i, press, dt) { t.t2 = (t.t2 || 0) + dt; t.marks.forEach((m, n) => { m.u = 3.4 * Math.sin(t.t2 * t.fast + m.w); if (!t.got.includes(n) && !p.grounded && Math.abs(m.s - p.s) < 1.7 && Math.abs(m.u - p.u) < 1.9 && Math.abs(p.y + 0.8 - land(m.s) - m.h) < 1.9) { get(race, t, n, m); race.gain(5); } }); return t.got.length >= t.need || (p.s > t.s + 58 ? 'missed' : false); },
    solve(race, t, p, i, press) { const n = t.marks.findIndex((m, n) => !t.got.includes(n) && m.s > p.s - 0.5), m = t.marks[n]; i.sprint = false; if (!m) return; const d = m.s - p.s, when = d / Math.max(p.vs, 6); i.aim = 3.4 * Math.sin(((t.t2 || 0) + when) * t.fast + m.w); if (p.grounded && d < 5.2 && d > 2.5) press.jump = true; } },
  canyon: { kind: 'horse', name: 'Wide canyon', len: 60, goal: 'Too wide for a normal jump. Sprint very fast and leap', brief: 'Very fast, then Jump', tip: 'horse',
    make(t, k) { const w = 25 + 4.5 * k; t.pit = { a: t.s + 24, b: t.s + 24 + w, w: WIDE }; },
    step(race, t, p) { if (p.s > t.pit.a && p.s < t.pit.b && Math.abs(p.u) < WIDE + 0.4 && p.y < land(p.s) + 0.15) { race.emit('fall', p); Object.assign(p, { down: 1.5, back: t.pit.b + 1.5, pit: t.pit, vs: 0, vu: 0, vy: -3, grounded: false }); return 'canyon'; } return p.s > t.pit.b && p.grounded; },
    solve(race, t, p, i, press) { i.aim = 0; i.sprint = 2; const d = t.pit.a - p.s; if (p.grounded && d < 1.6 && d > 0) press.jump = true; } },
  stampede: { kind: 'horse', name: 'Stampede', len: 62, goal: 'The herd is right behind you. Outrun it with {sprint}', brief: 'Outrun the herd: sprint!', tip: null,
    make(t, k, r) { t.v = 11.8 + 1.7 * k; t.mates = mates([0, 1, 2, 3, 4].map(i => ['boar', t.s - 11 - (i % 2) * 2.2, -4.4 + i * 2.2, { sway: r() * 6 }])); },
    step(race, t, p, i, press, dt) { let front = -99; for (const a of t.mates) { go(a, t.v + Math.sin(t.t * 2 + a.sway) * 0.5, Math.cos(t.t * 1.7 + a.sway) * 0.7, dt); front = Math.max(front, a.s); } t.gap = p.s - front; if (t.gap < 1.2 && p.y < land(p.s) + 1.6) { p.slow = 1.2; p.vs *= 0.4; return 'herd'; } return p.s > t.s + 60; },
    after(t, dt, p) { for (const a of t.mates) if (a.s < t.s + 90) go(a, t.v * 0.8, Math.sign(a.u || 1) * 2, dt); else a.hidden = true; }, solve(race, t, p, i) { i.sprint = 2; i.aim = 0; } },
  sneak: { kind: 'tiger', name: 'Sleeping guards', len: 50, goal: 'Creep past with {duck}, then pounce over the gate', brief: 'Hold Down, creep past', tip: 'tiger',
    make(t, k, r) { const g = r() < 0.5 ? -1 : 1; t.time = 22 - 5 * k; t.loud = 0; t.ear = 0.1 + 0.05 * k; t.mates = mates([0, 1, 2].map(i => ['boar', t.s + 12 + i * 9, (i % 2 ? -g : g) * 2.7, { duck: true, asleep: true, yaw: r() * 6 }])); t.walls = [wall(t.s + 41, { h: 4.3, kind: 'gate' })]; },
    step(race, t, p, i, press, dt) { const v = Math.hypot(p.vs, p.vu), close = t.mates.some(a => Math.abs(a.s - p.s) < 10); t.loud = clamp(t.loud + (close && !p.duck && v > 1 ? t.ear * v * (p.sprinting ? 1.6 : 1) : -0.3) * dt, 0, 1); if (t.mates.some(a => Math.hypot(a.s - p.s, a.u - p.u) < 1.2)) t.loud = 1; if (t.loud >= 1) { for (const a of t.mates) { a.asleep = a.duck = false; race.emit('snort', a); } return 'woke'; } return p.s > t.walls[0].s + 1; },
    solve(race, t, p, i, press) { const a = t.mates.find(a => a.s > p.s - 1.5); i.aim = a ? -Math.sign(a.u) * 1.6 : 0; const d = t.walls[0].s - p.s; i.sprint = false; i.duck = true; if (d < 7 && d > 3 && p.low > 0.4 && p.grounded) press.jump = true; if (!p.grounded) i.duck = false; if (d < 3 && p.grounded) { i.fwd = false; i.back = true; } } },
  thief: { kind: 'tiger', name: 'Catch the thief', len: 62, goal: 'The thief took your meat. Run it down', brief: 'Catch the thief!', tip: null,
    make(t, k, r) { t.v = 10.2 + 1.5 * k; t.turn = 1.1 + 0.8 * k; t.ph = r() * 6; t.mates = mates([['hare', t.s + 9, 0, { loot: true }]]); },
    step(race, t, p, i, press, dt) { const a = t.mates[0], u = 3.8 * Math.sin(t.t * t.turn + t.ph); go(a, t.v, clamp((u - a.u) * 5, -7, 7), dt); if (Math.hypot(a.s - p.s, a.u - p.u) < 2) { a.caught = true; a.vs = a.vu = 0; race.emit('kicked', a); return true; } return a.s > t.s + 74 ? 'gone' : false; },
    after(t, dt) { const a = t.mates[0]; if (!a.caught && a.s < t.s + 95) go(a, t.v * 1.2, 5, dt); }, solve(race, t, p, i) { i.aim = t.mates[0].u + t.mates[0].vu * 0.2; i.sprint = 2; } },
  hyenas: { kind: 'lion', name: 'Hyena pack', len: 50, goal: 'Hyenas block the path. Come close and roar', brief: 'Come close and roar', tip: 'lion',
    make(t, k) { const rows = k > 0.45 ? [24, 41] : [27]; t.time = 15 - 3 * k; t.mates = mates(rows.flatMap((d, n) => [-4, 0, 4].map((u, i) => ['hyena', t.s + d + (i % 2) * 0.8, u, { row: n, back: true }]))); t.walls = rows.map((d, n) => wall(t.s + d - 1, { kind: 'pack', row: n, h: 4.6 })); },
    power(race, t, p) { for (const w of t.walls) if (!w.gone && w.s - p.s < 13 && w.s - p.s > -3) { w.gone = true; for (const a of t.mates) if (a.row === w.row) a.scared = true; return; } },
    step(race, t, p, i, press, dt) { this.after(t, dt); return t.walls.every(w => w.gone) && p.s > t.walls.at(-1).s + 2; },
    after(t, dt) { for (const a of t.mates) if (a.scared && Math.abs(a.u) < 30) { a.back = false; go(a, 5, Math.sign(a.u) * 8, dt); } }, solve(race, t, p, i, press) { const w = t.walls.find(w => !w.gone); i.aim = 0; i.sprint = false; if (w && w.s - p.s < 11 && !p.powerCool && p.energy >= PRICE) { i.duck = true; press.kick = true; } } },
  hilltop: { kind: 'lion', name: 'Hold the hilltop', len: 50, goal: 'Stay on the hilltop. Kick or roar at whoever comes', brief: 'Stay on top! Kick or roar', tip: null,
    make(t, k) { t.forms = [{ kind: 'rim', a: t.s + 13, b: t.s + 20, u: 0, w: WIDE, rel: [0, 2] }, { kind: 'top', a: t.s + 20, b: t.s + 31, u: 0, w: WIDE, rel: [2, 2] }, { kind: 'rim', a: t.s + 31, b: t.s + 38, u: 0, w: WIDE, rel: [2, 0] }]; t.held = 0; t.hold = 4.5 + 2 * k; t.time = 17; t.v = 4.5 + 2 * k; t.mates = mates([[-1, 6], [1, 9], [0, 14]].map(([x, d], i) => ['boar', t.s + 25.5 + (x ? 0 : 12), x * 9, { wait: i * 1.3 + 0.4 }])); },
    power(race, t, p) { this.scare(race, t, p, 14); }, kick(race, t, p) { this.scare(race, t, p, 3.8); }, scare(race, t, p, d) { for (const a of t.mates) if (Math.hypot(a.s - p.s, a.u - p.u) < d && !a.flee) { a.flee = 3; race.emit('kicked', a); } },
    step(race, t, p, i, press, dt) { const on = p.s > t.s + 19.5 && p.s < t.s + 31.5 && Math.abs(p.u) < WIDE; if (on) t.held += dt; if (on || t.held) for (const a of t.mates) { if (a.wait > 0) { a.wait -= dt; continue; } const f = a.flee > 0; if (f) { a.flee -= dt; if (a.flee <= 0) a.wait = 0.8; } const ds = (f ? a.home[0] : p.s) - a.s, du = (f ? a.home[1] : p.u) - a.u, d = Math.hypot(ds, du) || 1, v = Math.min(f ? 8 : t.v, d / dt); if (f ? d > 0.3 : d > 1.2) go(a, ds / d * v, du / d * v, dt); else if (!f) { p.u += du / d * 5 * dt; p.s += ds / d * 5 * dt; p.vs *= 0.9; } } if (t.held >= t.hold) return true; return p.s > t.s + 40 ? 'missed' : false; },
    after(t, dt) { for (const a of t.mates) if (Math.abs(a.u) < 24) go(a, 0, Math.sign(a.u || 1) * 7, dt); }, solve(race, t, p, i, press) { const mid = t.s + 25.5; i.sprint = false; i.aim = 0; i.fwd = p.s < mid - 0.8; if (p.s > mid + 0.8) i.back = true; const a = t.mates.find(a => !a.flee && Math.hypot(a.s - p.s, a.u - p.u) < 3); if (a && !p.kickCool && p.kick <= 0) press.kick = true; } },
  rockwall: { kind: 'donkey', name: 'Break the rock wall', len: 50, goal: 'Kick through the rock with a load on your back', brief: 'Kick through the rock', tip: 'donkey',
    make(t, k) { t.time = 14 - 3 * k; t.slow = 0.82; t.load = true; t.walls = (k > 0.4 ? [22, 39] : [26]).map(d => wall(t.s + d, { kind: 'rock', hp: 3 })); },
    power(race, t, p) { this.kick(race, t, p, 3); }, kick(race, t, p, n = 1) { for (const w of t.walls) if (!w.gone && Math.abs(w.s - p.s) < 4) chip(race, w, p, n); },
    step: (race, t, p) => p.s > t.s + 46, solve(race, t, p, i, press) { const w = t.walls.find(w => !w.gone); i.sprint = false; i.aim = 0; if (w && w.s - p.s < 3.5) { i.back = true; press.kick = true; } } },
  cart: { kind: 'donkey', name: 'Cart up the slope', len: 52, goal: 'Pull the cart up. Tap {kick} again and again to push', brief: 'Tap Kick to pull the cart', tip: null,
    make(t, k) { t.forms = [{ kind: 'rim', a: t.s + 6, b: t.s + 42, u: 0, w: 4, rel: [0, 5] }, { kind: 'top', a: t.s + 42, b: t.s + 52, u: 0, w: 4, rel: [5, 5] }]; t.cart = t.s + 2.5; t.pull = 0.4; t.tap = 0; t.time = 15 - 3 * k; t.tire = 0.42 + 0.12 * k; },
    step(race, t, p, i, press, dt, was) { t.tap -= dt; if (press.kick && t.tap <= 0) { t.tap = 0.28; t.pull = Math.min(1, t.pull + 0.3); p.kick = 0.25; p.kickDir = 'back'; } t.pull = Math.max(0, t.pull - t.tire * dt); const v = p.s > t.s + 5 ? -1.5 + 9.5 * t.pull : 5; p.s = Math.max(t.s - 2, was + Math.min(p.vs, v) * dt); p.vs = Math.min(p.vs, Math.max(0.8, v)); p.u = clamp(p.u, -3.4, 3.4); if (p.y > C.surface(p.s, p.u, 99).y + 0.1) p.vy = Math.min(p.vy, 0); t.cart = p.s - 3.2; return p.s > t.s + 42.5; },
    solve(race, t, p, i, press) { i.sprint = false; i.aim = 0; press.kick = t.tap <= 0; } },
  road: { kind: 'elephant', name: 'Clear the road', len: 56, goal: 'Smash the four log piles before time runs out', brief: 'Smash the log piles', tip: 'elephant',
    make(t, k) { t.time = 13.5 - 3 * k; t.walls = [14, 25, 37, 48].map(d => wall(t.s + d, { kind: 'pile', hp: 2 })); }, kick(race, t, p) { for (const w of t.walls) if (!w.gone && w.s - p.s > -1 && w.s - p.s < 4) { chip(race, w, p, 1); return; } },
    step: (race, t, p) => p.s > t.s + 50, solve(race, t, p, i, press) { const w = t.walls.find(w => !w.gone); i.aim = 0; i.sprint = 1; if (w && w.s - p.s < 7 && p.charge <= 0 && p.sprinting && p.energy >= PRICE && !p.powerCool) press.kick = true; else if (w && w.s - p.s < 3 && p.charge <= 0) press.kick = p.kickCool <= 0; } },
  fires: { kind: 'elephant', name: 'Put out the fires', len: 54, goal: 'Hold {grab} to spray water on the four fires', brief: 'Hold Grab to spray water', tip: null,
    make(t, k, r) { let g = r() < 0.5 ? -1 : 1; t.time = 16 - 3.5 * k; t.marks = [0, 1, 2, 3].map(i => { g = -g; return { s: t.s + 11 + i * 11, u: g * (1.2 + r() * 2.4), heat: 1 }; }); },
    step(race, t, p, i, press, dt) { t.spray = !!i.grab; t.marks.forEach((m, n) => { const d = Math.hypot(m.s - p.s, m.u - p.u); if (t.got.includes(n)) return; if (t.spray && d < 6.5 && m.s > p.s - 2.5) { t.aimAt = m; m.heat -= dt / 0.75; if (m.heat <= 0) get(race, t, n, m); } else m.heat = Math.min(1, m.heat + dt * 0.25); if (d < 1.5) { p.s = Math.min(p.s, m.s - Math.sqrt(Math.max(0, 2.25 - (m.u - p.u) ** 2))); p.vs = Math.min(p.vs, 2); } }); if (t.got.length === 4) return true; return p.s > t.s + 52 ? 'missed' : false; },
    solve(race, t, p, i) { const n = t.marks.findIndex((m, n) => !t.got.includes(n)), m = t.marks[n]; if (!m) return; i.sprint = false; i.aim = m.u * 0.5; i.grab = true; if (m.s - p.s < 4) { i.fwd = false; i.back = p.vs > 1 || m.s - p.s < 1; } } },
  harvest: { kind: 'giraffe', name: 'Fruit of the tall trees', len: 60, goal: 'Reach up with {grab} for the highest fruit, or sweep', brief: 'Grab the highest fruit', tip: 'giraffe',
    make(t, k, r) { t.time = 13 - 2.5 * k; t.need = k < 0.4 ? 4 : 5; let g = r() < 0.5 ? -1 : 1; t.marks = [0, 1, 2, 3, 4].map(i => { g = -g; return { s: t.s + 10 + i * 11, u: g * (1 + r() * 3), h: 5.3 }; }); t.arm = 0; },
    reach(race, t, p, d) { t.marks.forEach((m, n) => { if (!t.got.includes(n) && Math.hypot(m.s - p.s, m.u - p.u) < d) { get(race, t, n, m); race.gain(5); } }); }, power(race, t, p) { this.reach(race, t, p, 7); },
    step(race, t, p, i, press, dt) { t.arm = press.grab ? 0.25 : Math.max(0, t.arm - dt); if (t.arm > 0) this.reach(race, t, p, 3); return t.got.length >= t.need || (p.s > t.s + 58 ? 'missed' : false); },
    solve(race, t, p, i, press) { const n = t.marks.findIndex((m, n) => !t.got.includes(n) && m.s > p.s - 2.5), m = t.marks[n]; i.sprint = false; if (!m) return; i.aim = m.u * 0.8; if (Math.hypot(m.s - p.s, m.u - p.u) < 2.7) press.grab = true; } },
  rails: { kind: 'giraffe', name: 'Field of low logs', len: 58, goal: 'Step over every log with {jump}, one after the other', brief: 'Tap Jump at every log', tip: null,
    make(t, k, r) { t.rails = [0, 1, 2, 3, 4, 5, 6].map(i => ({ s: t.s + 9 + i * 7 + r() * 0.8 * k, hit: false })); t.may = k < 0.35 ? 2 : 1; t.hop = 6.4; },
    step(race, t, p, i, press, dt, was) { for (const q of t.rails) if (!q.past && was < q.s && p.s >= q.s) { q.past = true; if (p.y < land(q.s) + 0.5) { q.hit = true; t.count++; p.vs *= 0.6; race.emit('wall', t); } } if (t.count > t.may) return 'logs'; return p.s > t.s + 53; },
    solve(race, t, p, i, press) { const q = t.rails.find(q => q.s > p.s); i.sprint = false; i.aim = 0; if (q && p.grounded && q.s - p.s < 2.7 && q.s - p.s > 0.8) press.jump = true; } },
};
function chip(race, w, p, n) { w.hp -= n; w.shaken = 0.4; race.emit('chip', { s: w.s, u: p.u, w }); if (w.hp <= 0) { w.gone = true; race.emit('smash', { s: w.s, u: p.u, type: w.kind }); } }

export const NEEDS = t => t.need || t.marks?.length || 0;
export function kicked(race) { const t = race.trial; if (t) TRIALS[t.id].kick?.(race, t, race.player); }
// Runs right after the player has moved: starts, plays and ends the challenges of this part.
export function play(race, input, press, dt, was, wasU) {
  const p = race.player; p.drag = 1; p.hop = 0;
  for (const t of race.trials) { if (t.part !== race.part || (t.state !== 'won' && t.state !== 'lost')) continue; TRIALS[t.id].after?.(t, dt, p); t.since = (t.since || 0) + dt; }
  if (!race.trial) for (const t of race.trials) if (t.state === 'open' && t.part === race.part && was < t.s && p.s >= t.s) {
    if (p.stun || p.tunnel || p.swing || Math.abs(p.u) > Math.max(6.6, t.wide) || p.s > t.s + 6 || race.missions.some(m => m.state === 'on')) { t.state = 'missed'; continue; }
    t.state = 'on'; t.t = 0; race.trial = t; p.energy = 100; p.tired = false; race.emit('trial', t);
  }
  const t = race.trial; if (!t) return; const D = TRIALS[t.id]; t.t += dt;
  if (p.stun > 0) return finish(race, t, 'hit');
  if (t.slow) p.drag = t.slow; if (t.hop) p.hop = t.hop;
  if (t.lane && p.s > t.lane.a && p.s < t.lane.b) { p.u = clamp(p.u, t.lane.u - t.lane.w, t.lane.u + t.lane.w); const roof = C.ground(p.s, p.u) + t.lane.high; if (p.y > roof) { p.y = roof; p.vy = Math.min(0, p.vy); } }
  for (const w of t.walls || []) {
    if (w.shaken > 0) w.shaken -= dt; if (w.gone || p.u < w.u0 - 0.4 || p.u > w.u1 + 0.4 || p.y > land(w.s) + w.h || (w.gap !== undefined && Math.abs(p.u - w.gap) < w.gw - 0.15)) continue;
    if (Math.abs(p.s - w.s) < 0.8 || (was < w.s && p.s >= w.s)) {
      if (p.charge > 0 && w.hp) { chip(race, w, p, 9); continue; }
      const back = was < w.s ? -0.8 : 0.8; if (Math.abs(was - w.s) < 0.8 && Math.abs(wasU - p.u) > 0 && w.gap !== undefined && Math.abs(wasU - w.gap) < w.gw - 0.15) { p.u = wasU; p.vu = 0; continue; } // the side of a gap
      const hard = Math.abs(p.vs); p.s = w.s + back; p.vs = 0; if (hard > 5 && !(p.bump > 0)) { p.bump = 0.8; race.emit('wall', t); if (w.gap !== undefined) t.count++; }
    }
  }
  const end = D.step(race, t, p, input, press, dt, was) || (t.time && t.t > t.time ? 'time' : Math.abs(p.u) > t.wide + 1.6 || p.s < t.s - 14 ? 'around' : false);
  if (end) finish(race, t, end === true ? '' : end);
}
export function finish(race, t, why) {
  const p = race.player; t.state = why ? 'lost' : 'won'; t.why = why; t.spray = false; t.wind = 0; race.trial = null; p.drag = 1; p.hop = 0;
  if (!why) { race.beaten = (race.beaten || 0) + 1; t.gave = p.lives < race.most; if (t.gave && !race.practice) p.lives++; }
  race.emit('trialEnd', t);
}
// The test player: do the challenge that is on, or keep to the side of it.
export function guide(race, i, press, want) {
  const p = race.player, t = race.trial || race.trials.find(t => t.part === race.part && t.s + t.len + 1 > p.s && t.s - p.s < 30); if (!t) return null;
  if (!want) return t.wide > 6 ? null : 7.9;
  if (t !== race.trial) return t.state !== 'open' ? t.wide > 6 ? null : 7.9 : t.s - p.s < 14 ? 0 : null; i.aim = 0; TRIALS[t.id].solve(race, t, p, i, press); return i.aim;
}
