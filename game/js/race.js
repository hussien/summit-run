// The rules of the race. No drawing here, so it can also be tested without a screen.
import { setTrack } from './track.js';
import * as C from './course.js';
import { LEVELS, MODES } from './levels.js';
import * as P from './powers.js';

const base = { run: 9.3, sprint: 13.6, jump: 9.2, mud: 0.6, grab: 2.4, ai: 9.2, tire: 1, start: 1, reach: 1, rough: 0.82, eat: 1.5, size: 1 };
const animal = o => ({ ...base, ...o });
// food: [everyday, treat]
export const ANIMALS = {
  rusk:  animal({ name: 'Rusk',  kind: 'fox',      sprint: 15.2, mud: 0.55, ai: 9.7, food: ['berry', 'egg'],     strength: 'Fastest sprint', why: 'To prove that a fox can be trusted' }),
  nilo:  animal({ name: 'Nilo',  kind: 'otter',    jump: 9.0, mud: 0.9, ai: 9.0,     food: ['fish', 'egg'],      strength: 'Mud barely slows it, best in water', why: 'Its home river is almost gone' }),
  pira:  animal({ name: 'Pira',  kind: 'goat',     jump: 10.6,                       food: ['grass', 'apple'],   strength: 'Highest jump, best on cliffs', why: 'To protect the mountain, its home' }),
  tiko:  animal({ name: 'Tiko',  kind: 'monkey',   sprint: 13.9, jump: 9.4, mud: 0.55, grab: 4.2, ai: 9.5, food: ['banana', 'berry'], strength: 'Grabs vines from farther away', why: 'The fruit trees are dying' }),
  roan:  animal({ name: 'Roan',  kind: 'horse',    sprint: 14.2, tire: 0.6, size: 1.2, room: 50,  food: ['carrot', 'apple'],  strength: 'Sprints longest before it tires', why: 'The meadows have dried out' }),
  kesh:  animal({ name: 'Kesh',  kind: 'tiger',    sprint: 14.2, start: 1.9, size: 1.08, food: ['meat', 'fish'],    strength: 'Quickest to reach full speed', why: 'To find water for its cubs' }),
  oren:  animal({ name: 'Oren',  kind: 'lion',     reach: 1.6, size: 1.1,               food: ['meat', 'fish'],     strength: 'Kicks reach farthest', why: 'To lead by helping, not by fear' }),
  moke:  animal({ name: 'Moke',  kind: 'donkey',   rough: 1, mud: 0.75, size: 1.05,     food: ['grass', 'carrot'],  strength: 'Never slowed by forest undergrowth', why: 'Nobody believed it could finish' }),
  tembo: animal({ name: 'Tembo', kind: 'elephant', sprint: 12.8, jump: 8.9, size: 1.32, heavy: true, food: ['melon', 'banana'], strength: 'Kicks break even big rocks', why: 'It remembers where the old spring was' }),
  twiga: animal({ name: 'Twiga', kind: 'giraffe',  sprint: 13.8, eat: 3, size: 1.4,     food: ['leaves', 'apple'],  strength: 'Reaches food from far away', why: 'The tallest trees are losing their leaves' }),
  dash:  animal({ name: 'Dash',  kind: 'hare', sprint: 14, jump: 10 }),
  brakk: animal({ name: 'Brakk', kind: 'boar', sprint: 13, jump: 9, mud: 0.75, grab: 3, ai: 9.5 }),
};
export const PLAYABLE = ['rusk', 'nilo', 'pira', 'tiko', 'roan', 'kesh', 'oren', 'moke', 'tembo', 'twiga'];
const RUNNERS = ['rusk', 'pira', 'tiko', 'nilo']; // three of these race against you
export const rosterFor = (who, n) => ['brakk', ...RUNNERS.filter(a => a !== who).slice(0, 3), 'dash'].slice(0, n);
const SIDE = 5; // points for touching something at the side of the path
const HOP = new Set(['log', 'roots']), SPOT = new Set([...C.SPOTS, 'trap']), SOFT = new Set(['thorn', 'toadstool']); // small plants cost points, never a life
const G = 24, TAU = Math.PI * 2;
const near = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
export const COST = 20, LIFE = 50; // points that fire, snow and falling things cost, and how many lost points cost a life
export const JET = { warn: 1.9, burst: 2.8, all: 4.1, high: 5 }, THIN = 0.75; // a fountain: when it bubbles, when it bursts, when it starts again (seconds), how high; how long thin ice holds you
export const MOST = 9, FAST = 1.17; // most lives you can have; how much faster the second sprint speed is
export const RISE = { from: 0.84, to: 1.16 }; // rivals get faster along the way: their speed at the start and at the finish, 1 is their usual speed. The player's speed is only up to the keys
export const CLEAR = 10; // points for a jump over an obstacle, or a slide under one
const HALF = { log: 0.75, roots: 0.75, branch: 0.55, flame: 0.5 }; // how deep the things across the path are
const NONE = () => ({ fwd: false, back: false, left: false, right: false, sprint: false, duck: false });

export class Race {
  constructor(who, { seed = Math.floor(Math.random() * 1e9), lives, level = LEVELS[0], mode = MODES.mid, roster, practice = false, missions = true, trials = true, emit = () => {} } = {}) {
    C.setScene(level.scene); setTrack(level.track); this.level = level; this.mode = mode; lives ??= mode.lives;
    this.practice = practice; // practice: no rivals, no side missions, and lives are not counted
    this.rand = C.rng(seed); this.emit = emit; this.who = who;
    this.seed = seed; this.ends = practice ? [C.LENGTH] : C.ENDS; this.total = this.ends.reduce((a, b) => a + b, 0); this.part = 0; this.courses = []; this.points = 0; this.owed = 0; this.earned = 0; this.goal = practice ? 0 : mode.goal;
    this.recipe = { gap: Math.max(level.gap * mode.gap, mode.close || 0), holes: Math.round(level.holes * mode.danger * 0.75), falls: Math.round(level.falls * mode.danger * 0.75), mud: level.mud, traps: (level.traps || 0) * mode.danger * 0.75, balls: Math.round((level.balls || 0) * mode.danger), rolls: Math.round((2 + LEVELS.indexOf(level) * 0.5) * mode.danger), gates: Math.min(0.9, mode.gates * (level.gates || 1)), odd: level.odd || 0, kinds: level.kinds, bolts: Math.round((level.bolts || 0) * (0.5 + mode.danger / 2)), sway: level.sway || 0, jets: Math.round((level.jets || 0) * (0.5 + mode.danger / 2)), thin: Math.round((level.thin || 0) * (0.5 + mode.danger / 2)), sides: Math.round((level.sides || 0) * (0.5 + mode.danger / 2)), ...(ANIMALS[who].room ? { room: ANIMALS[who].room, soft: ANIMALS[who].room - 5 } : {}) }; this.found = []; this.player0 = ANIMALS[who]; this.most = MOST; this.trial = null; this.trials = trials ? P.plan(this, C.rng(seed + 4242)) : []; this.eaten = 0; this.enter(0);
    // one side mission in the first stretch, the other in the second
    this.missions = (practice || !missions ? [] : C.MISSIONS).map((m, i) => ({ ...m, part: i, state: 'open', t: 0, got: [], rivalTime: m.time + mode.spare + this.rand() * 2, rivalId: m.rival[who] || m.rival.default })); this.time = 0; this.over = null; this.finished = [];
    this.gust = level.gusts ? { state: 'still', t: 9, dir: 1 } : null;
    this.intensity = 0; this.mood = 'calm';
    const order = roster || rosterFor(who, level.rivals);
    const spots = [-7.5, -4.5, -1.5, 1.5, 7.5];
    this.rivals = (practice ? [] : order).map((id, i) => this.actor(id, 2, spots[i]));
    this.player = this.actor(who, 2, 4.5);
    Object.assign(this.player, { isPlayer: true, lives, energy: 100, shield: false, safe: 0, stun: 0, slide: 0, checkpoint: 0, bump: 0, lost: 0, won: 0 });
    for (const r of this.rivals) { this.plan(r); r.kickCool = 7; } // nobody kicks in the first seconds
    this.all = [this.player, ...this.rivals];
  }
  // The course of one stretch: made when somebody first gets there.
  course(n) {
    if (this.courses[n]) return this.courses[n]; const seed = this.seed + n * 7717, end = this.ends[n], woods = C.makeWoods(seed + 1), items = C.makeItems(seed, ANIMALS[this.who].food, woods, { ...this.recipe, end, clear: this.trials.filter(t => t.part === n).map(P.zone) }), near = new Map();
    for (const t of woods) if (t.r) for (let b = Math.floor((t.s - t.r) / 10); b <= Math.floor((t.s + t.r) / 10); b++) (near.get(b) || near.set(b, []).get(b)).push(t);
    return this.courses[n] = { woods, items, near, caves: items.filter(i => i.type === 'cave') };
  }
  use(n) { Object.assign(this, this.course(n)); const own = this.trials.filter(t => t.part === n); C.setLoose(own.flatMap(t => t.forms), own.find(t => t.pool)?.pool); }
  enter(n) { // the player comes to a new stretch
    this.part = n; this.use(n); this.end_ = this.ends[n];
    this.chick = null; this.slideDown = this.level.avalanche ? { on: false, s: 0 } : null; // slideDown: the avalanche
    this.pikes = C.S.water === undefined ? [] : C.PIKES.map(([s, u]) => ({ s, u, home: [s, u], scared: 0, face: 0, hunt: false }));
  }
  far(a) { let d = a.s; for (let i = 0; i < a.part; i++) d += this.ends[i]; return d; } // metres from the very start
  gap(a) { return this.far(a) - this.far(this.player); }
  rise(r) { return RISE.from + (RISE.to - RISE.from) * Math.max(0, Math.min(1, this.far(r) / this.total)); } // how fast a rival is by now, by the way it has come
  here(a) { return a.part === this.part; }
  onward(a) { // through the cave at the end of a stretch
    a.s = 2 + Math.max(0, a.s - this.ends[a.part]); a.part++; a.u = Math.max(-7, Math.min(7, a.u)); a.y = C.ground(a.s, a.u); a.vy = 0; a.grounded = true; a.on = null; a.swing = null; a.tunnel = false; a.passed = null;
    if (a.isPlayer) { a.checkpoint = 0; this.enter(a.part); this.emit('part', a.part); } else { a.ai_.wait = 0; a.ai_.next = 0; }
  }
  rival(r, dt, quiet) { // one step of one rival, on the stretch where it is
    const away = !this.here(r); if (away) this.use(r.part); const c = this.think(r, dt, quiet); P.rivalMove(this, r, dt, quiet || away); this.move(r, c, c.press, dt, quiet || away); if (!quiet) this.rivalTouches(r);
    if (away) this.use(this.part); if (r.s >= this.ends[r.part] && r.part < this.ends.length - 1) this.onward(r);
  }
  actor(id, s, u) {
    return { id, part: 0, ...ANIMALS[id], s, u, y: C.ground(s, u), vs: 0, vu: 0, vy: 0, grounded: true, duck: false, swing: null, tunnel: false, down: 0, slow: 0, kick: 0, kickCool: 0, wind: 0, stride: 0, on: null, energy: 100, done: 0 };
  }
  plan(r) {
    const p = (a, b) => this.rand() < (r.id === a || r.id === b ? 0.8 : 0.25);
    r.ai_ = { u: r.u, next: 0, stumble: 0, sleepy: 0, angry: 0, brave: this.rand(),
      tunnel: p('rusk', 'nilo'), ramp: p('tiko', 'pira'), high: p('tiko', 'pira'), bridge: C.VINES[Math.floor(this.rand() * 3)], vine: C.VINES[Math.floor(this.rand() * 3)], release: 2.2 + this.rand() * 0.6 };
    if (r.id === 'brakk') Object.assign(r.ai_, { tunnel: false, ramp: false, high: false, bridge: 0 });
    if (r.id === 'dash') Object.assign(r.ai_, { ramp: false, bridge: 0 });
  }

  // Every life holds 50 points. Each 50 lost take a life, and at zero the level is lost. Food counts separately, towards a new life.
  get store() { return Math.max(0, this.player.lives * LIFE - this.owed); }
  lose(cost) {
    const p = this.player; if (this.practice) { this.points = Math.max(0, this.points - cost); return; } this.owed += cost; if (this.owed < LIFE) return;
    this.owed -= LIFE; p.lost++; p.lives--; this.emit('debt', p);
    if (p.lives <= 0) { this.over = { place: 0, dead: true, why: 'You have no points left. Keep away from fire, snow, fountains, falling things and the sides', time: this.time }; this.emit('over', this.over); }
  }
  // Points you win first fill up what you lost, and the rest counts towards a new life.
  gain(n) { const back = this.practice ? 0 : Math.min(this.owed, n); this.owed -= back; this.points += n - back; this.earned += n; }
  // Points for every obstacle you jump over or slide under without touching it, once for each.
  clears() {
    const p = this.player, air = p.leapt && !p.grounded;
    for (const it of this.items) {
      const kind = it.type, half = HALF[kind] ?? (it.r + 0.25); if (it.gone || it.cleared || !(kind in HALF || SPOT.has(kind) || ['hole', 'thin', 'side', 'ball', 'roll'].includes(kind) || kind === 'pend' || (kind === 'fall' && it.state === 'down') || (kind === 'bolt' && it.state === 'burn'))) continue;
      const d = it.s - p.s, was = it.d; it.d = d; if (Math.abs(d) > 5 || was === undefined || was - d > 2 || was < d) { it.how = null; continue; }
      if (was > 0 && d <= 0 && (it.u === undefined ? p.u > (it.u0 ?? -C.WIDE) && p.u < (it.u1 ?? C.WIDE) : Math.abs(it.u - p.u) < it.r)) it.how = air ? 'jump' : p.duck && (kind === 'branch' || kind === 'flame') ? 'slide' : null;
      if (!it.how) continue;
      if (this.touches(p, it) || (it.how === 'jump' && p.grounded)) it.how = null; // landed on it, or a shield took the hit
      else if (d <= -half) { it.how = null; it.cleared = true; this.gain(CLEAR); this.emit('clear', { it, pts: CLEAR }); }
    }
  }
  // What fell or rolled breaks, and you run on.
  knock(it) { const p = this.player; it.gone = true; p.vs *= 0.6; this.emit('knock', { it, cost: COST }); this.lose(COST); }
  burn(it) { const p = this.player; if (p.shield) { p.shield = false; p.safe = 1.5; this.emit('shield', it); return; } p.safe = Math.max(p.safe, 1.2); p.vs *= 0.5; this.emit('burn', { it, cost: COST }); this.lose(COST); }
  // Branches crack and fall far ahead of you, so there is time to go around. Afterwards they lie on the path.
  drops(dt) {
    const p = this.player, warn = this.mode.warn, quiet = this.busy() || this.missions.some(m => m.state === 'on');
    for (const it of this.items) {
      if (it.type !== 'fall' || it.gone || it.state === 'down') continue;
      const d = it.s - p.s;
      if (it.state === 'up') { if (d < Math.max(p.vs, 13) * (warn + 0.54) + this.mode.ahead && d > 1 && !p.stun && !p.tunnel && !p.ride && !quiet) { it.state = 'warn'; it.t = 0; this.emit('crack', it); } continue; }
      it.t += dt;
      if (it.state === 'warn') { if (it.t > warn) { it.state = 'falling'; it.t = 0; } continue; }
      it.h = Math.max(0, 13 - 0.5 * 90 * it.t * it.t);
      if (it.h < 2.3) { if (!p.stun && Math.hypot(p.s - it.s, p.u - it.u) < it.r + 0.2) this.knock(it); for (const r of this.rivals) if (this.here(r) && Math.hypot(r.s - it.s, r.u - it.u) < it.r) { r.slow = 0.8; r.passed = it.id; } }
      if (!it.h) { it.state = 'down'; this.emit('thud', it); }
    }
  }
  // Snowballs, gusts of wind, the avalanche, pikes and whirlpools.
  dangers(dt) {
    const p = this.player, busy = p.stun > 0 || p.done || p.ride, job = this.busy() || this.missions.some(m => m.state === 'on');
    for (const it of this.items) if (it.type === 'ball' && !it.gone && it.state !== 'over') {
      const d = it.s - p.s; if (it.state === 'up') { if (d > 0 && d < Math.max(9, p.vs * 2.9) && !busy && !job) { it.state = 'roll'; this.emit('rumble', it); } continue; }
      it.u -= 8.5 * dt; it.roll += 8.5 * dt; if (it.u < -30) { it.state = 'over'; it.gone = true; continue; }
      const hit = a => Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.2 && a.y - C.ground(it.s, it.u) < 1.5;
      if (!busy && hit(p)) { this.knock(it); }
      for (const r of this.rivals) if (this.here(r) && r.slow <= 0 && hit(r)) { r.slow = 0.8; it.gone = true; this.emit('smash', it); }
    }
    for (const it of this.items) if (it.type === 'roll' && !it.gone) { // fire or snow rolling towards you
      const d = it.s - p.s; if (it.state === 'up') { if (d > 30 && d < 58 && !busy && !job && !p.swing) { it.state = 'roll'; it.hot = C.scene !== 'snow' && C.scene !== 'summit'; this.emit('rolling', it); } continue; }
      const v = 8.5 * this.mode.pace * dt; it.s -= v; it.roll += v; if (d > 13) it.u = near(it.u, Math.max(-7.5, Math.min(7.5, p.u)), 1.1 * dt); // it leans towards you, but not at the last moment
      if (d < -14 || this.caves.some(c => it.s < c.s + c.len + 1.4 && it.s > c.s)) { it.gone = true; if (d > -5) this.emit('smash', it); continue; }
      const hit = a => Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.25 && a.y - C.ground(it.s, it.u) < 2;
      if (!busy && !p.tunnel && p.safe <= 0 && hit(p)) this.knock(it); else for (const r of this.rivals) if (this.here(r) && !r.tunnel && r.slow <= 0 && hit(r)) { r.slow = 0.8; it.gone = true; this.emit('smash', it); break; }
    }
    const g = this.gust; if (g) {
      g.t -= dt; if (g.t <= 0) { if (g.state === 'still' && (job || p.nearGate)) g.t = 1; else if (g.state === 'still') { g.state = 'warn'; g.t = this.mode.warn + 0.2; g.dir = this.rand() < 0.5 ? -1 : 1; this.emit('gust', g); } else if (g.state === 'warn') { g.state = 'blow'; g.t = 1.7; } else { g.state = 'still'; g.t = 8 + this.rand() * 7; } }
      if (g.state === 'blow' && !busy && !p.tunnel && !p.swing) p.u += g.dir * (p.grounded ? p.duck ? 0.8 : 2.8 : 4.2) * dt;
    }
    const v = this.slideDown; if (v) {
      if (!v.on && p.s > 822 && p.s < 950 && !busy && !job) { v.on = true; v.s = p.s - 42; this.emit('avalanche', v); }
      if (v.on) { v.s += (v.s > 985 ? 0 : p.stun > 0 ? 0 : 8.7 * this.mode.pace) * dt; if (p.s - v.s > 48) v.s = p.s - 48; if (v.s > 985) v.on = false; else if (!busy && p.s < v.s) { this.loseLife('The avalanche caught you. Sprint with {sprint} to stay ahead', true); v.on = false; } }
    }
    for (const k of this.pikes) {
      k.scared = Math.max(0, k.scared - dt); const near1 = Math.hypot(k.home[0] - p.s, k.home[1] - p.u) < 24; k.hunt = !!p.swim && !busy && near1 && k.scared <= 0 && p.safe <= 0;
      const [ts, tu] = k.hunt ? [p.s, p.u] : [k.home[0] + 5 * Math.sin(this.time * 0.5 + k.home[0]), k.home[1] + 4 * Math.cos(this.time * 0.5 + k.home[0])], d = Math.hypot(ts - k.s, tu - k.u), sp = Math.min(d / dt, k.hunt ? 5.6 : 3) * dt, ns = k.s + (ts - k.s) / (d || 1) * sp, nu = k.u + (tu - k.u) / (d || 1) * sp;
      if (C.swims(ns, nu)) { k.s = ns; k.u = nu; if (d > 0.2) k.face = Math.atan2(tu - k.u, ts - k.s); }
      if (k.hunt && d < 1.2) { k.scared = 6; this.loseLife('A pike bit you. Kick it with {kick} or leave the water'); }
    }
    if (p.swim && !busy) for (const [s, u] of C.WHIRLS) { const d = Math.hypot(s - p.s, u - p.u); if (d < 6.5) { const k = 4.6 * (1 - d / 8) * dt / Math.max(d, 0.3); p.s += (s - p.s) * k - (u - p.u) * k * 0.5; p.u += (u - p.u) * k + (s - p.s) * k * 0.5; if (d < 0.9 && p.safe <= 0) this.loseLife('A whirlpool pulled you down. Swim around it', true); } }
    // air
    if (p.swim && (p.deep || 0) > 0.7) { p.air = Math.max(0, (p.air ?? 100) - (p.kind === 'otter' ? 6 : 10) * dt); if (!p.air && !busy) { p.air = 100; this.loseLife('You ran out of air. Come up with {jump} in time', true); } } else p.air = Math.min(100, (p.air ?? 100) + 55 * dt);
  }
  // After the summit: logs on ropes and whirlwinds sweep over the path, fire hoops move, and lightning aims at you.
  sweeps(dt) {
    const p = this.player, off = p.stun > 0 || p.done || p.ride || p.tunnel || p.swing, quiet = off || this.busy() || this.missions.some(m => m.state === 'on');
    for (const it of this.items) {
      if (it.gone) continue; if (it.sway) { it.gate = C.gateAt(it, this.time); continue; }
      if (C.SWEEP[it.type]) {
        const was = it.u; it.u = C.sweepU(it, this.time); it.s = C.sweepS(it, this.time); it.dir = Math.sign(it.u - was); if (it.type === 'pend') { it.h = C.SWEEP.pend.rope * (1 - Math.cos(Math.asin(it.u / C.SWEEP.pend.rope))); if (was * it.u < 0 && Math.abs(it.s - p.s) < 32) this.emit('whoosh', it); }
        for (const r of this.rivals) if (this.here(r) && r.slow <= 0 && !r.down && !r.tunnel && !r.swing && this.touches(r, it)) { r.slow = 0.8; r.vu = it.dir * 5; if (it.type === 'twist') { r.vy = 7; r.grounded = false; } }
      } else if (it.type === 'bolt') {
        const d = it.s - p.s; if (it.state === 'up') { if (!quiet && d > 9 && d < Math.max(p.vs, 9) * (this.mode.warn + 0.7) + 5) { it.state = 'warn'; it.t = 0; it.u = Math.max(-7, Math.min(7, p.u)); this.emit('bolt', it); } continue; }
        it.t += dt; if (it.state === 'warn' && it.t > this.mode.warn) { it.state = 'burn'; it.t = 0; this.emit('strike', it); } else if (it.state === 'burn' && it.t > 5) it.gone = true;
      } else continue;
      if (!off && p.safe <= 0 && this.touches(p, it)) this.bash(it);
    }
  }
  bash(it) { // hit by one of them: you are thrown aside or up, and run on
    const p = this.player; if (p.shield) { p.shield = false; p.safe = 1.5; this.emit('shield', it); return; }
    p.safe = 1.3; p.slide = 0; if (it.type === 'twist') { p.vy = 10.5; p.grounded = p.leapt = false; p.on = null; p.vs *= 0.4; } else { p.vs *= 0.4; if (it.type === 'pend') p.vu = it.dir * 9; }
    this.emit('bash', { it, cost: COST }); this.lose(COST);
  }
  // Fountains burst out of the ground in turn: still, then bubbling as a warning, then a jet of water. Thin ice cracks under you and breaks.
  springs(dt) {
    const p = this.player, off = p.stun > 0 || p.done || p.ride || p.tunnel || p.swing;
    for (const it of this.items) if (it.type === 'geyser') {
      const t = (this.time + it.beat) % JET.all, was = it.state; it.state = t < JET.warn ? 'still' : t < JET.burst ? 'warn' : 'burst'; it.t = it.state === 'still' ? t : it.state === 'warn' ? t - JET.warn : t - JET.burst;
      it.h = it.state === 'burst' ? JET.high * Math.min(1, it.t * 5, (JET.all - t) * 3) : 0; if (it.state !== was && it.state !== 'still' && it.s - p.s > -8 && it.s - p.s < 42) this.emit(it.state === 'warn' ? 'gurgle' : 'gush', it);
      const wet = a => it.h > 0.6 && Math.hypot(a.s - it.s, a.u - it.u) < it.r && a.y - C.ground(it.s, it.u) < it.h;
      if (!off && p.safe <= 0 && wet(p)) { p.safe = 1.3; p.vy = 10; p.vs *= 0.5; p.grounded = p.leapt = false; p.on = null; p.slide = 0; this.emit('soak', { it, cost: COST }); this.lose(COST); }
      for (const r of this.rivals) if (this.here(r) && r.slow <= 0 && !r.down && wet(r)) { r.slow = 0.9; r.vy = 7; r.grounded = false; }
    } else if (it.type === 'thin') {
      const on = !off && p.grounded && !p.on && Math.hypot(p.s - it.s, p.u - it.u) < it.r;
      if (it.state === 'whole' && on) { it.state = 'crack'; it.t = 0; this.emit('cracking', it); }
      if (it.state === 'crack' && (it.t += dt) > THIN) { it.state = 'broken'; it.t = 0; this.emit('icebreak', it); }
      if (it.state === 'broken') { it.t += dt; if (on && p.safe <= 0 && Math.hypot(p.s - it.s, p.u - it.u) < it.r - 0.3) { p.safe = 1.3; p.vy = 9.5; p.vs = Math.min(p.vs, 5); p.grounded = p.leapt = false; p.slide = 0; this.emit('dunk', { it, cost: COST }); this.lose(COST); } }
    }
  }
  busy() { const p = this.player; return !!this.trial || this.trials.some(t => t.state === 'open' && t.part === this.part && t.s > p.s && t.s - p.s < 45); } // a challenge is on, or comes up
  hole(a, quiet) { // true when the animal has just stepped into a hole
    for (const h of this.items) if (h.type === 'hole' && !h.gone && Math.hypot(h.s - a.s, h.u - a.u) < h.r - 0.15) {
      a.pit = h; a.vy = -2; a.grounded = false; if (!quiet) this.emit('fall', a);
      if (a.isPlayer) { a.vs = 0; this.loseLife('You fell into a hole. Jump over it with {jump} or go around', true); } else { a.down = 1.8; a.back = h.s + h.r + 1; a.vs = a.vu = 0; }
      return true;
    }
    return false;
  }

  // One step of the race. press holds keys that went down since the last step.
  step(dt, input = NONE(), press = {}) {
    if (this.over) return;
    this.time += dt;
    const p = this.player;
    p.safe = Math.max(0, p.safe - dt); p.nearGate = !!this.trial || this.items.some(i => (i.type === 'ring' || i.type === 'cave') && i.s + (i.len || 0) > p.s && i.s - p.s < 45);
    if (p.stun > 0) { // just after a hit: you see what you ran into, then return to the checkpoint
      p.stun -= dt; p.vu = 0; p.vs = p.fell ? 0 : near(p.vs, 0, 12 * dt);
      if (p.fell) { p.vy -= G * dt; p.y = Math.max(p.y + p.vy * dt, C.ground(p.s, p.u) - (p.pit ? 3.2 : 0.5)); if (p.pit) { p.s = near(p.s, p.pit.s, 3 * dt); p.u = near(p.u, p.pit.u, 3 * dt); } } else { p.s += p.vs * dt; p.y = near(p.y, C.surface(p.s, p.u, p.y).y, 6 * dt); }
      if (p.stun <= 0) { this.respawn(); if (this.over) return; }
      press = {};
    } else { const s = p.s, u = p.u; press = P.moves(this, input, press, dt); this.move(p, input, press, dt); if (this.trials.length && !p.done) P.play(this, input, press, dt, s, u); if (!p.done) { this.playerTouches(dt); if (!p.stun && !p.ride && !p.tunnel && !p.swing) this.clears(); this.explore(); } }
    if (p.s >= this.end_ && p.part < this.ends.length - 1 && !p.stun) this.onward(p);
    for (const r of this.rivals) if (!r.done) this.rival(r, dt);
    this.drops(dt); this.dangers(dt); this.springs(dt); this.sweeps(dt); this.lives(); if (this.over) return;
    this.apart(dt); this.kicks(dt, press, input); this.runMissions(dt); this.feel(dt);
    for (const a of this.all) if (!a.done && a.part === this.ends.length - 1 && a.s >= C.LENGTH) { a.done = this.time; this.finished.push(a.id); this.emit('finish', a); }
    if (this.practice) { if (p.done) { this.over = { place: 1, time: p.done }; this.emit('over', this.over); } }
    else if (p.done) this.end(this.finished.indexOf(p.id) + 1);
    else if (this.finished.length === this.all.length - 1) this.end(this.all.length);
  }
  end(place) {
    const N = this.all.length;
    if (place < N) for (let i = 0; i < 24000 && this.finished.length < N; i++) { // let the others run in to see who is last
      this.time += 1 / 60;
      for (const r of this.rivals) if (!r.done) { this.rival(r, 1 / 60, true); if (r.part === this.ends.length - 1 && r.s >= C.LENGTH) { r.done = this.time; this.finished.push(r.id); } }
    }
    let order = [...this.finished, ...this.all.filter(a => !this.finished.includes(a.id)).sort((a, b) => this.far(b) - this.far(a)).map(a => a.id)];
    if (N > 2 && order[N - 1] === 'brakk' && order[N - 2] !== this.who) [order[N - 2], order[N - 1]] = [order[N - 1], order[N - 2]];
    this.over = { place, last: place === N, order, out: order[N - 1], time: this.player.done || this.time };
    this.emit('over', this.over);
  }

  move(a, input, press, dt, quiet) {
    a.munch = Math.max(0, (a.munch || 0) - dt); if (!a.isPlayer) a.slide = Math.max(0, (a.slide || 0) - dt); a.slow = Math.max(0, a.slow - dt); a.kick = Math.max(0, a.kick - dt); a.kickCool = Math.max(0, a.kickCool - dt);
    if (a.down > 0) { // in the water or the gap, on the way back
      a.down -= dt; a.vy -= G * dt; a.y = Math.max(a.y + a.vy * dt, C.ground(a.s, a.u) + (a.pit ? -2.6 : 0.2));
      if (a.down <= 0) { a.s = a.back; a.y = C.surface(a.s, a.u, 99).y; a.y = C.ground(a.s, a.u); a.pit = null; a.vs = a.vy = 0; a.grounded = true; }
      return;
    }
    if (a.swing) return this.swinging(a, press, dt, input);
    if (a.ride) { // the eagle carries you
      a.vs = near(a.vs, 21, 20 * dt); a.vu = 0; a.s += a.vs * dt; a.u = near(a.u, 0, 4 * dt); a.y = near(a.y, C.land(a.s, 0) + 7, 7 * dt); a.grounded = false; a.duck = false; if (a.s > a.ride.to) { a.ride = null; a.vy = 0; a.vs = 10; a.safe = 2; this.emit('release', a); } return;
    }
    if (a.tunnel) {
      a.vs = near(a.vs, 17, 30 * dt); a.s += a.vs * dt; a.u = near(a.u, C.TUNNEL.u, 5 * dt); a.vu = 0; a.y = C.ground(a.s, a.u); a.duck = true; a.grounded = true; a.vy = 0;
      if (a.s > C.TUNNEL.b) { a.tunnel = false; a.duck = false; this.emit('tunnelOut', a); }
      this.stride(a, dt, quiet); return;
    }
    const mud = a.grounded && this.items.some(m => m.type === 'mud' && Math.hypot(m.s - a.s, m.u - a.u) < m.r);
    a.inMud = mud;
    let top = a.top || a.run;
    a.sprinting = false;
    if (a.isPlayer) {
      a.fast = false; if (input.sprint && input.fwd && a.energy > 0 && !a.tired) { a.fast = input.sprint === 2; top = a.sprint * (a.fast ? FAST : 1); a.sprinting = true; a.energy = Math.max(0, a.energy - (a.fast ? 34 : 24) * a.tire * dt); if (!a.energy) a.tired = true; }
      else { a.energy = Math.min(100, a.energy + 10 * dt); if (a.energy > 22) a.tired = false; }
    }
    a.swim = C.swims(a.s, a.u) && a.y < C.level(a.s, a.u); if (a.swim) { top *= a.kind === 'otter' ? 1.05 : 0.68; a.slide = 0; const most = C.level(a.s, a.u) - 0.75 - C.ground(a.s, a.u) - 0.15; a.deep = near(a.deep || 0, input.duck ? Math.max(0, most) : 0, (input.duck ? 3.6 : input.jump ? 4.5 : 1.1) * dt); if (a.deep > 0.1) press = { ...press, jump: false }; } else a.deep = 0;
    a.onIce = mud && a.isPlayer && this.items.some(m => m.ice && Math.hypot(m.s - a.s, m.u - a.u) < m.r); if (mud && C.scene !== 'snow') top *= a.mud;
    if (a.slow > 0) top *= 0.4; if (a.boost > 0) top *= 1.35; if (a.isPlayer) top *= (a.drag || 1) * (a.kind === 'giraffe' && a.inCave ? 0.6 : 1);
    if (a.isPlayer) {
      a.slide = Math.max(0, a.slide - dt); a.slideCool = Math.max(0, (a.slideCool || 0) - dt);
      if ((press.slide || a.wantSlide > 0) && a.grounded && !a.slideCool && Math.abs(a.vs) + Math.abs(a.vu) > 3) { const fast = input.sprint && input.fwd && a.energy > 0 && !a.tired; a.wantSlide = 0; a.slide = fast ? 1.2 : 0.85; a.slideCool = a.slide + 0.3; a.vs = a.vs > 3 ? Math.min(fast ? 18 : 16, a.vs + (fast ? 4 : 3)) : a.vs; this.emit('slide', a); }
      if (Math.abs(a.u) > 11) top *= a.rough; // undergrowth
    }
    a.duck = (!!input.duck || a.slide > 0 || (a.isPlayer && !!input.slide)) && a.grounded && !a.swim;
    if (a.slide > 0) top = Math.max(top, a.vs - (a.slide > 0.85 ? 0.8 : 2.2) * dt * 10); else if (a.duck) top *= a.isPlayer ? 0.6 : 0.88;
    if (a.rush > 0) top = Math.max(top, a.rushV);
    a.held = input.back && Math.abs(a.vs) < 0.3 ? (a.held || 0) + dt : input.back ? a.held || 0 : 0; if (a.held > 0.3) a.backing = true; if (!input.back) a.backing = false; // Down stops first, then walks back
    if (input.back) a.downT = (a.downT || 0) + dt; else a.downT = 0;
    const grip = a.isPlayer && a.grounded ? (this.trial ? 1 : a.onIce ? 0.16 : this.nearGate ? Math.max(0.8, this.level.grip) : this.level.grip) : 1; // the ground is dry in front of fire and rock
    const braking = input.back && !(a.downT < 0.2 && a.vs > 3); // a quick tap, as for a back kick, does not stop you
    const want = braking ? (a.backing && !input.fwd ? -top * 0.7 : 0) : input.fwd ? top : 0;
    const rate = braking ? 22 : want > a.vs ? 13 * a.start : a.vs > top ? 9 : 11;
    if (a.grounded) { a.leap = a.leapt = false; a.landed = (a.landed ?? 1) + dt; } else a.landed = 0;
    if ((a.grounded || input.fwd || input.back) && !(a.leap && input.fwd && a.vs > want)) a.vs = near(a.vs, want, (a.grounded ? rate * (want < a.vs ? grip : 0.5 + grip / 2) : rate * 0.35) * dt);
    const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    a.vu = near(a.vu, side * (input.side ?? (input.fwd && Math.abs(a.u) < 10 ? 7 : top * (input.fwd ? 0.8 : 1))), (a.grounded ? 45 * grip * grip : 22) * dt);
    if (a.isPlayer) { // a jump or slide pressed just before landing still counts, and two keys pressed together both do
      a.wantJump = press.jump ? 0.15 : Math.max(0, (a.wantJump || 0) - dt); a.wantSlide = press.slide && !a.grounded ? 0.3 : Math.max(0, (a.wantSlide || 0) - dt);
      if (press.down && !a.grounded && !a.on) a.vy = Math.min(a.vy, -15); // move down in the air: drop quickly
    }
    if ((a.isPlayer ? a.wantJump > 0 : press.jump && !a.duck) && a.grounded) { a.wantJump = 0; a.slide = 0; a.duck = false; a.vy = a.hop || (a.swim ? 6 : a.isPlayer ? a.jump * 1.37 : a.jump); /* only a small hop out of the water */ a.grounded = false; a.leapt = !a.on && !a.swim; a.leap = a.isPlayer && input.fwd && !a.hop; if (a.leap && !(a.landed < 0.6)) // no extra push when hopping without a pause
      a.vs = Math.max(a.vs, Math.min(a.vs + 3, 18.5));  if (!quiet) this.emit('jump', a); }
    a.reachUp = press.grab ? 0.25 : Math.max(0, (a.reachUp || 0) - dt);
    if ((press.grab || (a.isPlayer && a.reachUp > 0)) && !a.swing) {
      for (const u of C.VINES) if (a.s > C.VINE.grabFrom && a.s < C.VINE.grabTo + a.grab - 2 && Math.abs(a.u - u) < a.grab) { a.reachUp = 0; a.swing = { u, at: u, t: 0, from: [a.s, a.y] }; a.grounded = false; if (!quiet) this.emit('grab', a); return; }
    }
    if (a.isPlayer && !this.practice && a.part < this.ends.length - 1 && a.s > this.ends[a.part] - 9 && Math.abs(a.u) > 8) { a.u -= Math.sign(a.u) * 30 * dt; if (Math.abs(a.u) > 12) a.vs = Math.min(a.vs, 2); } // into the cave
    if (a.isPlayer && press.down && a.on && a.on.kind !== 'bridge' && !C.LOOSE.includes(a.on)) { a.u = a.on.u + (a.u < a.on.u ? -1 : 1) * (a.on.w + 0.4); a.grounded = false; a.vy = -1; } // Z drops from the high path
    const [lo, hi] = C.limits(a.s, a.isPlayer);
    const before = a.s, wasU = a.u;
    a.s = Math.max(a.isPlayer ? -34 : 0.5, a.s + a.vs * dt); a.u += a.vu * dt;
    a.u = a.u > hi ? Math.max(hi, a.u - 12 * dt) : Math.max(lo, a.u);
    if (before < C.TUNNEL.a && a.s >= C.TUNNEL.a && a.u > 9.4 && a.u < 18.4) {
      if (Math.abs(a.u - C.TUNNEL.u) < 2.3 && a.y < C.ground(a.s, a.u) + 2) { a.tunnel = true; if (!quiet) this.emit('tunnelIn', a); return; }
      a.s = before; a.vs = 0; a.u += (a.u < C.TUNNEL.u ? -6 : 6) * dt * (a.isPlayer ? 1 : -1); // bark beside the opening; rivals feel their way in
    } else if (a.isPlayer && a.s > C.TUNNEL.a && a.s < C.TUNNEL.b + 1 && Math.abs(a.u - C.TUNNEL.u) < 3.4) { if (before >= C.TUNNEL.b + 1) { a.s = C.TUNNEL.b + 1.01; a.vs = 0; } else a.u = C.TUNNEL.u + (a.u < C.TUNNEL.u ? -3.4 : 3.4); }
    if (a.s > C.FORD.from && a.s < C.FORD.to && a.y < C.level(a.s, a.u) + 2.5) for (const f of this.items) if (f.type === 'raft' && !f.gone && Math.abs(a.s - f.s) < 1 && a.u > f.u0 && a.u < f.u1) { // floating logs: dive under them
      if ((a.deep || 0) >= 0.8) { if (input.duck !== true) a.deep = Math.max(a.deep, 0.95); } else if (Math.abs(before - f.s) >= 1) { a.s = before; a.vs = 0; if (a.isPlayer && !(a.bump > 0)) { a.bump = 1.2; this.emit('wall', f); } }
    }
    if (this.caves.length) this.rock(a, before, wasU, dt);
    if (a.isPlayer) for (const f of C.LOOSE.length ? [...C.PLATFORMS, ...C.LOOSE] : C.PLATFORMS) if (f.kind === 'ledge' && a.s > f.a - 0.3 && a.s < f.b + 0.3 && Math.abs(a.u - f.u) < f.w + 0.3 && a.y < C.platformTop(f, a.s) - 0.7) { a.s = before; if (Math.abs(wasU - f.u) >= f.w + 0.3) { a.u = wasU; a.vu = 0; a.s += a.vs * dt; } else a.vs = Math.min(a.vs, 1); } // the side of a ledge
    if (a.isPlayer && Math.abs(a.u) > 12 && C.scene !== 'forest') { // a rock wall is too steep to walk up
      const up = C.ground(a.s, a.u) - C.ground(before, wasU), far = Math.hypot(a.s - before, a.u - wasU); if (up > far * 1.7 + 0.01 && a.y < C.ground(a.s, a.u) - 0.05 && a.y < C.ground(a.s, a.u) + 0.3) { a.s = before; a.u = wasU; a.vs *= 0.5; a.vu = 0; }
    }
    if (a.isPlayer && Math.abs(a.u) > 9) this.trunks(a, dt);
    a.vy -= (a.isPlayer ? 21 : G) * dt; a.y += a.vy * dt; if (a.inCave && a.y > C.ground(a.s, a.u) + C.CAVE.high) { a.y = C.ground(a.s, a.u) + C.CAVE.high; a.vy = Math.min(0, a.vy); } // your own jump is higher and longer than a rival's
    const f = C.surface(a.s, a.u, a.y - Math.min(0, a.vy * dt));
    if (a.swim && a.deep) f.y -= a.deep;
    if (a.y <= f.y || (a.grounded && a.vy <= 0 && a.y - f.y < 0.45)) {
      if (!a.grounded && !quiet) this.emit('land', a);
      a.y = f.y; a.vy = 0; a.grounded = true; a.on = f.on;
    } else { a.grounded = false; a.on = null; }
    if (a.on?.launch && a.s > a.on.b - 2 && a.vs > 3) { a.vy = 13; a.vs = Math.max(a.vs, 13.6); a.grounded = false; a.on = null; if (!quiet) this.emit('launch', a); }
    if (a.grounded && !a.on && Math.abs(a.u) < 10 && this.level.holes && this.hole(a, quiet)) return;
    const pit = C.inTrench(a.s);
    if (a.isPlayer && (C.S.left || C.S.right) && Math.abs(a.u) > 12 && a.y < C.land(a.s, 0) - 7) return this.fall(a, 'cliff', quiet);
    if (pit && a.y < C.land(a.s, 0) - 2.4) this.fall(a, pit, quiet);
    this.stride(a, dt, quiet);
  }
  rock(a, before, wasU, dt) { // rock tunnels: only the opening lets you in, and it is too low for a jump
    a.inCave = false; for (const c of this.caves) {
      if (c.gone || a.s < c.s - 2 || a.s > c.s + c.len + 2) continue; const W = C.CAVE, open = u => Math.abs(u - c.gate) < W.w - 0.35, high = a.y - C.ground(a.s, a.u) > W.high + 0.2, full = (s, u) => s > c.s && s < c.s + c.len && Math.abs(u) < W.wide && !(open(u) && (!high || (before > c.s && before < c.s + c.len)));
      if (full(a.s, a.u)) {
        if (!full(a.s, wasU)) { a.u = wasU; a.vu = 0; } else { const v = a.vs; a.s = before; a.vs = 0; if (a.isPlayer && Math.abs(v) > 5 && !(a.bump > 0)) { a.bump = 0.8; this.emit('wall', c); } if (!open(a.u)) a.u += Math.sign(c.gate - a.u) * 5 * dt; } // stopped at the rock, you slip sideways to the opening
      }
      a.inCave = a.s > c.s && a.s < c.s + c.len && open(a.u);
    }
    if (a.isPlayer && Math.abs(a.u) <= 9) a.bump = Math.max(0, (a.bump || 0) - dt);
  }
  trunks(a, dt) { // slide around trees and big rocks; running into one hard stops you for a moment
    a.bump = Math.max(0, a.bump - dt);
    for (const t of this.near.get(Math.floor(a.s / 10)) || []) {
      const ds = a.s - t.s, du = a.u - t.u, d = Math.hypot(ds, du), r = t.r + 0.25;
      if (d >= r || (t.kind >= 3 && t.kind < 5 && a.y > C.ground(t.s, t.u) + t.k * 0.72)) continue;
      const ns = d ? ds / d : -1, nu = d ? du / d : 0, into = -(a.vs * ns + a.vu * nu);
      a.s = t.s + ns * r; a.u = t.u + nu * r;
      if (into > 5 && !a.bump) { a.bump = 0.8; a.vs *= 0.25; a.vu *= 0.25; this.emit('bump', t); }
    }
  }
  explore() {
    const p = this.player;
    for (const q of C.PLACES) if (!this.found.includes(q.id) && Math.hypot(p.s - q.s, p.u - q.u) < 9) { this.found.push(q.id); this.emit('found', q); }
  }
  stride(a, dt, quiet) {
    if (!a.grounded) return;
    const b = a.stride; if (a.slide > 0) return; a.stride += Math.hypot(a.vs, a.vu) * dt / 2.6;
    if (!quiet && Math.floor(b * 2) !== Math.floor(a.stride * 2)) this.emit('step', a);
  }
  swinging(a, press, dt, input) {
    const w = a.swing, V = C.VINE; w.t += dt;
    if (a.isPlayer) w.at = near(w.at, w.u + ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 2.4, 3.5 * dt); // steer the swing
    const ph = w.t * Math.PI / V.half, th = -V.swing * Math.cos(ph), om = V.swing * Math.sin(ph) * Math.PI / V.half;
    const s = V.s + V.len * Math.sin(th), y = C.land(V.s, 0) + V.high - V.len * Math.cos(th), k = Math.min(1, w.t / 0.3);
    a.s = w.from[0] + (s - w.from[0]) * k; a.y = w.from[1] + (y - w.from[1]) * k; a.u = near(a.u, w.at, 6 * dt); w.th = th;
    if ((press.grab || press.jump || press.down) && w.t > 0.25) {
      a.swing = null; a.vs = V.len * Math.cos(th) * om; a.vs = a.vs >= 0 ? Math.min(14, Math.max(6, a.vs)) : a.vs * 0.5; a.vy = Math.max(-2, Math.min(7, V.len * Math.sin(th) * om)) + 1.5; if (a.isPlayer) { a.vu = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 4; if (press.jump) { a.vs = Math.max(1, a.vs + 2.5); a.vy += 3; } a.wantJump = 0; } // leap off with jump
      this.emit('release', a);
    }
  }
  fall(a, pit, quiet) {
    if (!quiet) this.emit(pit === 'stream' ? 'splash' : 'fall', a);
    if (a.isPlayer) return this.loseLife(pit === 'cliff' ? 'You fell off the cliff. Stay on the path side of the edge' : pit === 'stream' ? 'You fell into the stream' : 'You fell into the gap', true);
    a.down = 2.4; a.back = pit === 'stream' ? C.STREAM.b + 3 : C.GAP.b + 3;
  }

  loseLife(why, always, item) {
    const p = this.player;
    if (!always && p.safe > 0) return false;
    if (!always && p.shield) { p.shield = false; p.safe = 1.5; this.emit('shield', item); return false; }
    if (!this.practice) p.lives--;
    p.lost++; this.emit('hurt', { why, lives: p.lives, item }); p.why = why; p.fell = !!always; if (!always) p.pit = null; p.stun = always ? 0.7 : 1.25; p.slide = 0; p.swing = null;
    if (!always) p.vs = -3.5;
    p.deep = 0; p.ride = null;
    for (const m of this.missions) if (m.state === 'on') this.endMission(m, false, 'hit');
    return true;
  }
  respawn() {
    const p = this.player, why = p.why, s = p.checkpoint;
    Object.assign(p, { s: Math.max(2, s), u: 0, vs: 0, vu: 0, vy: 0, swing: null, tunnel: false, grounded: true, pit: null, safe: this.mode.safe, duck: false, slow: 0, on: null, stun: 0 });
    p.y = C.ground(p.s, 0); this.emit('respawn', p);
    if (p.lives <= 0) { this.over = { place: 0, dead: true, why, time: this.time }; this.emit('over', this.over); }
  }
  // Enough points win a life, and the points start again.
  lives() {
    const p = this.player; if (!this.goal || p.done || this.points < this.goal) return;
    if (p.lives >= MOST || p.lives <= 0) { this.points = this.goal; return; } // full: the points wait until there is room
    p.lives++; this.points = 0; this.emit('life', p);
  }
  touches(a, it) {
    const g = C.ground(it.s, a.u), y = a.y - g;
    if (it.type === 'side') return Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.35 && y < 1;
    if (it.type === 'cave' || it.type === 'roll' || it.type === 'raft' || it.type === 'geyser' || it.type === 'thin') return false;
    if (it.type === 'pend') { const c = C.ground(it.s, it.u) + 1.25 + (it.h || 0) - a.y; return Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.25 && c > -1.1 && c < 2.2; }
    if (it.type === 'twist') return Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.2 && y < 6;
    if (it.type === 'bolt') return it.state === 'burn' && Math.hypot(a.s - it.s, a.u - it.u) < it.r && y < 0.9;
    if (it.type === 'ring') return Math.abs(a.s - it.s) < 0.5 && Math.abs(a.u) < C.WIDE && !(Math.abs(a.u - it.gate) < C.HOOP - 0.3 && y < 3.9);
    if (it.type === 'flame') return Math.abs(a.s - it.s) < 0.5 && Math.abs(a.u) < C.WIDE && !a.duck;
    if (HOP.has(it.type) && a.kind === 'giraffe') return false; // long legs step over what lies low
    if (HOP.has(it.type)) return Math.abs(a.s - it.s) < 0.75 && a.u > it.u0 && a.u < it.u1 && y < 0.72;
    if (it.type === 'hole' || it.type === 'ball') return false;
    if (it.type === 'fall') return it.state === 'down' && Math.hypot(a.s - it.s, a.u - it.u) < it.r && y < 0.8;
    if (it.type === 'branch') return Math.abs(a.s - it.s) < 0.55 && a.u > it.u0 && a.u < it.u1 && !a.duck && y < 2.1;
    return Math.hypot(a.s - it.s, a.u - it.u) < it.r + 0.25 && y < 0.8;
  }
  playerTouches() {
    const p = this.player;
    for (const c of C.CHECKPOINTS) if (p.s >= c && c > p.checkpoint) { p.checkpoint = c; this.emit('checkpoint', c); }
    if (p.ride) return;
    if (p.tunnel || p.swing) { for (const it of this.items) if (it.type === 'leaf' && !it.gone && Math.abs(it.s - p.s) < 1.2 && Math.abs(it.u - p.u) < 2) this.take(it); return; }
    for (const it of this.items) {
      if (it.gone || Math.abs(it.s - p.s) > 4 || ['mud', 'geyser', 'thin', 'pend', 'twist', 'bolt'].includes(it.type)) continue;
      if (it.type === 'food' || it.type === 'leaf') { if (Math.hypot(it.s - p.s, it.u - p.u) < p.eat && Math.abs(C.baseY(it) - p.y) < (p.eat > 2 ? 3 : 1.8)) this.take(it); }
      else if (it.type === 'fall') { if (this.touches(p, it)) this.knock(it); }
      else if (it.type === 'side') { const on = this.touches(p, it); if (on && !it.on && p.safe <= 0) { const cost = this.practice ? Math.min(SIDE, this.points) : SIDE; p.vs *= 0.85; p.safe = 0.35; this.emit('side', { it, cost }); if (cost) this.lose(cost); } it.on = on; } // each new touch costs again
      else if (SOFT.has(it.type)) { if (!it.flat && this.touches(p, it)) { it.flat = true; const cost = this.practice ? Math.min(5, this.points) : 5; p.vs *= 0.88; this.emit('plant', { it, cost }); if (cost) this.lose(cost); } }
      else if (it.type === 'ring' || it.type === 'flame') { if (p.safe <= 0 && this.touches(p, it)) this.burn(it); }
      else if ((p.charge > 0 || p.heavy) && P.breaks(p, it)) { if (Math.abs(it.s - p.s) < 1.6 && this.touches(p, it)) { it.gone = true; this.emit('smash', { ...it, u: it.u ?? p.u }); } }
      else if (p.safe <= 0 && this.touches(p, it)) {
        const why = { trap: "You stepped into one of Brakk's traps. Kick it with {kick} or jump over it", log: 'You ran into a log. Jump with {jump}', branch: 'You hit a low branch. Slide with {slide}, or jump over it with {jump}', roots: 'You tripped over roots. Jump with {jump}', stump: 'You hit a stump. Kick it with {kick} or go around', rock: p.heavy ? 'You hit a rock. Kick it with {kick} or go around' : 'You hit a rock. Steer around it or jump' }[it.type];
        this.loseLife(why, false, it); return;
      }
    }
  }
  take(it) {
    const p = this.player; it.gone = true;
    if (it.type === 'food') { p.energy = Math.min(100, p.energy + 14); p.munch = 0.45; this.points += it.pts; this.earned += it.pts; this.eaten++; } else p.shield = true;
    this.emit(it.type, it);
  }
  rivalTouches(r) {
    if (r.tunnel || r.swing || r.down > 0 || r.slow > 0) return;
    for (const it of this.items) if (!it.gone && (SPOT.has(it.type) || C.CROSS.includes(it.type)) && Math.abs(it.s - r.s) < 1.5 && !(r.passed === it.id) && this.touches(r, it)) { r.passed = it.id; r.slow = SOFT.has(it.type) ? 0.2 : 0.7; this.emit('stumble', r); }
  }
  apart(dt) {
    for (let i = 0; i < this.all.length; i++) for (let j = i + 1; j < this.all.length; j++) {
      const a = this.all[i], b = this.all[j];
      if (a.part !== b.part || a.inCave || b.inCave || a.done || b.done || a.tunnel || b.tunnel || a.swing || b.swing || a.down > 0 || b.down > 0 || a.on || b.on) continue;
      if (Math.abs(a.s - b.s) < 1.8 && Math.abs(a.u - b.u) < 1.3 && Math.abs(a.y - b.y) < 1.2) { const d = (a.u < b.u ? -1 : 1) * 2.2 * dt; if (!a.isPlayer) a.u += d; b.u -= d; }
    }
  }

  kicks(dt, press, input) {
    const p = this.player;
    p.wake = press.grab ? 0.3 : Math.max(0, (p.wake || 0) - dt);
    if (press.kick && !p.stun && p.kickCool <= 0 && !p.swing && !p.tunnel) {
      // F alone kicks ahead; with an arrow it kicks to that side or behind
      p.kickDir = input.left ? 'left' : input.right ? 'right' : input.back ? 'back' : 'front';
      const v = Math.hypot(p.vs, p.vu), [ks, ku] = p.kickDir === 'left' ? [0, -1] : p.kickDir === 'right' ? [0, 1] : p.kickDir === 'back' ? [-1, 0] : v > 1 ? [p.vs / v, p.vu / v] : [1, 0];
      const reach = (o, far) => { const ds = o.s - p.s, du = o.u - p.u, along = ds * ks + du * ku, off = Math.abs(ds * ku - du * ks); return along > -0.5 && along < far * p.reach && off < 1.6; };
      const how = p.slide > 0 ? 'low' : !p.grounded ? 'air' : p.sprinting ? 'strong' : 'plain', hold = { low: 1.8, strong: 1.6, air: 1.2, plain: 1 }[how];
      p.kick = 0.35; p.kickCool = 0.6; p.kickHow = how; this.emit('kick', p); P.kicked(this); const weak = p.kind === 'fox' ? 0.7 : 1; // a fox is light
      for (const r of this.rivals) if (this.here(r) && !r.done && !r.tunnel && reach(r, 3) && Math.abs(r.y - p.y) < (how === 'air' ? 3.2 : 1.5)) { r.slow = hold * weak; r.vs *= how === 'plain' ? 0.4 : 0.2; r.trip = how === 'low' ? 0.8 : 0; r.vu = ku * 6; r.wind = 0; r.kickCool = Math.max(r.kickCool, 2); if (r.id !== 'brakk') r.ai_.angry = 7; this.emit('kicked', r); }
      for (const k of this.pikes) if (reach(k, 3.4) || (p.swim && Math.hypot(k.s - p.s, k.u - p.u) < 2.6)) { k.scared = 7; this.emit('splash', p); }
      for (const m of this.missions) if (m.state === 'on' && m.aim === 'break') m.marks.forEach((q, i) => { if (!m.got.includes(i) && Math.hypot(q[0] - p.s, q[1] - p.u) < 3.6 && true) { m.got.push(i); this.emit('acorn', { s: q[0], u: q[1], y: 0.5 }); } });
      for (const it of this.items) if (!it.gone && (SPOT.has(it.type) || (it.type === 'fall' && it.state === 'down')) && (it.type !== 'rock' || p.heavy) && reach(it, 3.4)) { it.gone = true; this.emit('smash', it); }
    }
    for (const r of this.rivals) {
      r.ai_.angry = Math.max(0, r.ai_.angry - dt);
      if (!this.here(r) || r.done || r.tunnel || r.swing || r.down > 0) { r.wind = 0; continue; }
      const close = (d, w) => Math.abs(r.s - p.s) < d && Math.abs(r.u - p.u) < w && Math.abs(r.y - p.y) < 1.3;
      if (r.wind > 0) {
        r.wind -= dt;
        if (r.wind <= 0) { r.wind = 0; r.kick = 0.35; r.kickCool = this.mode.cool + (r.id === 'brakk' ? 0 : 3); this.emit('kick', r); if (close(2.5, 1.9) && !p.tunnel && !p.swing && !p.done) this.loseLife(`${r.name} kicked you. Move aside when you hear the snort`); }
      } else if (r.kickCool <= 0 && r.slow <= 0 && !this.trial && (r.id === 'brakk' || r.ai_.angry > 0) && p.safe <= 0 && close(3.4, 2.6)) { r.wind = 0.85; this.emit('snort', r); }
    }
    if (this.practice) return;
    const d = this.rivals.find(r => r.id === 'dash'), b = this.rivals[0]; // Brakk kicks Dash off the log bridge
    if (d && !this.dashDown && !d.part && !b.part && d.s > 463 && d.s < 470 && Math.abs(b.s - d.s) < 3.5 && !d.swing) { this.dashDown = true; b.kick = 0.35; this.emit('kick', b); this.emit('dashDown', d); d.vs = 2; d.vy = 4; d.vu = 9; d.u += 2.4; d.grounded = false; d.on = null; }
  }

  // What a rival wants to do right now, as if it pressed keys.
  think(r, dt, quiet) {
    const A = r.ai_, p = this.player, c = { fwd: true, back: false, left: false, right: false, sprint: false, duck: false, press: {} };
    let speed = r.ai * 1.07; const pace = this.level.pace * this.mode.pace;
    if (r.id === 'dash') { A.sleepy += dt; const t = A.sleepy % 21; speed = this.time < 14 ? 12.6 : t < 13 ? 10.4 : 7; if (!r.part && r.s > 459 && r.s < 466 && !this.dashDown && !this.rivals[0].part && this.rivals[0].s < r.s && r.s - this.rivals[0].s < 45) speed = 2.2; }
    if (r.id === 'brakk') {
      if (this.time < 45) speed = 10.6;
      const gap = this.gap(r);
      if (r.s > 476 && r.s < 484 && gap > 0 && gap < 60 && (A.wait = (A.wait || 0) + dt) < 6) speed = 1.5; // waits past the bridge
      else if (gap > 25 && gap < 90) speed = 8.3; else if (gap < -10) speed = 10.4;
      if (this.rivals.length > 1 && this.rivals.filter(o => o !== r && this.far(o) < this.far(r)).length < 1) speed = Math.max(speed, 11.4);
    } else if (this.gap(r) > (this.level.near ?? 28) && !quiet) speed *= this.mode.wait * (this.gap(r) > 90 ? 0.88 : 1); // round 1: rivals wait a little
    speed *= pace * this.rise(r);
    if (r.wind > 0) speed = Math.max(2, Math.min(12, p.vs + (p.s - r.s) * 0.8)); // stays beside you to kick
    r.top = near(r.top || speed, speed, (r.wind > 0 ? 40 : 6) * dt);
    if (r.wind > 0 && r.vs > speed + 1) c.fwd = false, c.back = true;

    A.next -= dt;
    if (A.next <= 0) { A.next = 1.8 + this.rand() * 2.6; A.u = -8 + this.rand() * 16;
      const o = this.rand() < 0.6 && this.items.find(i => !i.gone && i.s - r.s > 11 && i.s - r.s < 34 && (SPOT.has(i.type) || i.type === 'hole' || HOP.has(i.type) || i.type === 'branch') && (i.u === undefined || Math.abs(i.u) < 8)); // often they head for what is in the way and leap over it, as you do
      if (o) { A.u = o.u ?? Math.max(o.u0 + 1, Math.min(o.u1 - 1, A.u)); A.next = Math.max(A.next, (o.s - r.s) / Math.max(r.vs, 6) + 0.3); } }
    let u = A.u;
    if (r.id === 'brakk' && Math.abs(this.gap(r)) < 9 && r.kickCool <= 0 && p.safe <= 0) u = p.u + (r.u > p.u ? 1.2 : -1.2);
    if (A.ramp && r.s > 420 && r.s < 460) u = 8.4;
    else if (r.s > 436 && r.s < 474) u = A.bridge;
    if (A.tunnel && r.s > 498 && r.s < C.TUNNEL.a) { u = C.TUNNEL.u; if (r.s < 514) u = 9; }
    if (r.s > 664 && r.s < 692) u = A.vine;
    if (A.high && r.s > 848 && r.s < 963) u = 6;
    if (r.swim && this.items.some(i => i.type === 'raft' && i.s - r.s < 6 && i.s - r.s > -1.1)) c.duck = true;
    const gate = this.items.find(i => (i.type === 'ring' || i.type === 'cave') && i.s + (i.len || 0) > r.s && i.s - r.s < 26); if (gate) u = C.gateAt(gate, this.time + Math.max(0, gate.s - r.s) / Math.max(r.vs, 5));
    const fixed = (!!gate && gate.s - r.s < 16.5) || (r.s > 436 && r.s < 474) || (r.s > 664 && r.s < 714) || (A.high && r.s > 848 && r.s < 963) || (A.tunnel && r.s > 498 && r.s < C.TUNNEL.a);
    const beside = this.trials.find(t => t.part === r.part && t.wide < 6 && r.s > t.s - 14 && r.s < t.s + t.len + 2); if (beside && !fixed) u = C.limits(r.s)[0] > -7 || r.u > 0 ? 7.7 : -7.7; // past somebody's challenge
    let dodge = 0;
    for (const it of this.items) {
      const d = it.s - r.s;
      if (it.gone || d < -1 || d > 11) continue;
      if ((SPOT.has(it.type) || it.type === 'hole' || it.type === 'geyser' || (['fall', 'bolt'].includes(it.type) && it.state !== 'up')) && !fixed && Math.abs(it.u - r.u) < (it.type === 'hole' ? 2.6 : 2) && d > -0.6) {
        const wide = it.type === 'geyser' ? 9 : it.r + 0.25, hop = r.vs * 1.7 * r.jump / G; // they jump too, if the leap is long enough and nothing stands where they land
        if (it.type !== 'geyser' && hop > wide * 2 + 1.2 && !r.swim && !this.items.some(o => o !== it && !o.gone && (SPOT.has(o.type) || o.type === 'hole' || C.CROSS.includes(o.type)) && o.s - it.s > wide && o.s - it.s < hop + 1 && (o.u === undefined || Math.abs(o.u - r.u) < 2.2))) { if (d > wide && d < wide + Math.max(1, r.vs * 0.14)) c.press.jump = true; continue; }
        dodge = it.u > 6.5 ? -1 : it.u < -6.5 ? 1 : r.u < it.u ? -1 : 1;
      }
      const lane = r.u > it.u0 - 0.6 && r.u < it.u1 + 0.6, up = r.on?.kind === 'high' && r.y > C.land(r.s, 0) + 2.2;
      if (HOP.has(it.type) && lane && !up && d > 0.9 && d < Math.max(2, r.vs * 0.3)) c.press.jump = true;
      if ((it.type === 'branch' || it.type === 'flame') && (lane || it.type === 'flame') && !up && d < 3 && d > -0.9) { c.duck = true; if (r.grounded) r.slide = 0.12; }
    }
    const e = dodge ? dodge * 3 : u - r.u;
    c.side = Math.min(6, Math.max(1.5, Math.abs(e) * 3)); c.right = e > 0.12; c.left = e < -0.12;
    if (r.s > 686 && r.s < 692 && Math.abs(r.u - A.vine) < 2.3) c.press.grab = true;
    else if (r.s > 685 && r.s < 690 && r.grounded) c.fwd = false, c.back = r.vs > 1;
    if (r.swing && r.swing.t * Math.PI / C.VINE.half > A.release) c.press.grab = true; else if (r.swing) c.press = {};
    return c;
  }

  runMissions(dt) {
    const p = this.player;
    for (const m of this.missions) {
      if (m.part !== this.part) continue;
      if (m.state === 'open' && Math.hypot(p.s - m.s, p.u - m.u) < 2.3) {
        m.state = 'on'; m.t = 0; this.emit('mission', m);
        if (m.id === 'chick') this.chick = { s: m.s + 1, u: m.u - 1, home: false, hop: 0 };
      }
      if (m.state !== 'on') continue;
      m.t += dt;
      if (m.aim) {
        const on = (q, r = 1.9) => Math.hypot(p.s - q[0], p.u - q[1]) < r, get = i => { m.got.push(i); this.emit('acorn', { s: m.marks[i][0], u: m.marks[i][1], y: m.high || (m.deep ? 0.6 : 1) }); };
        m.marks.forEach((q, i) => {
          if (m.got.includes(i)) return;
          if (m.aim === 'collect' && on(q) && (!m.high || p.y > C.land(q[0], 0) + m.high - 0.4) && (!m.deep || p.y < C.ground(q[0], q[1]) + 1.7)) get(i);
          if (m.aim === 'slide' && p.slide > 0 && on(q, 2.4)) get(i);
          if (m.aim === 'carry' && on(q) && p.y > C.land(q[0], 0) + m.high - 0.4) get(i);
          if (m.aim === 'wake' && on(q, 3.2) && p.wake > 0) get(i);
          if (m.sharp && !p.safe && !p.stun && on(q, 0.9) && p.y < C.ground(q[0], q[1]) + 0.7) this.loseLife("You stepped into one of Brakk's traps. Kick it with {kick} from a step away");
        });
        if (m.state !== 'on') continue;
        if (m.got.length === m.marks.length) { this.endMission(m, true); if (m.aim === 'wake') { p.ride = { to: 862 }; p.swing = null; this.emit('eagle', p); } }
        else if (p.s > m.marks.at(-1)[0] + 25) this.endMission(m, false, 'missed');
      } else if (m.id === 'acorns') {
        m.acorns.forEach(([s, u], i) => { if (!m.got.includes(i) && Math.hypot(p.s - s, p.u - u) < 1.9 && p.y - C.ground(s, u) > 0.55 && p.y - C.ground(s, u) < 4.5) { m.got.push(i); this.emit('acorn', { s, u }); } });
        if (m.got.length === m.acorns.length) this.endMission(m, true);
        else if (p.s > m.acorns.at(-1)[0] + 25) this.endMission(m, false, 'missed');
      } else {
        const k = this.chick, [ns, nu] = m.nest, d = Math.hypot(ns - k.s, nu - k.u);
        if (p.s - k.s < 11 && k.s - p.s < 7) { const v = 8.8 * dt / Math.max(d, 0.01); k.s += (ns - k.s) * v; k.u += (nu - k.u) * v; k.hop += dt * 9; k.lost = false; } else k.lost = true;
        if (d < 0.6) { k.home = true; this.endMission(m, true); }
      }
      if (m.state === 'on' && m.t > m.rivalTime) this.endMission(m, false, 'time');
    }
  }
  endMission(m, won, why) {
    m.state = won ? 'won' : 'lost'; m.why = why;
    if (won) { m.by = m.rivalTime - m.t; this.player.won++; m.gave = this.player.lives < MOST; if (m.gave) this.player.lives++; }
    if (m.id === 'chick' && this.chick && !won) this.chick.lost = true;
    this.emit('missionEnd', m);
  }
  feel(dt) { // how tense the race is, from 0 to 1
    const p = this.player, live = this.rivals.filter(r => !r.done && this.here(r)), b = this.rivals[0], left = this.total - this.far(p);
    let x = 0;
    if (live.some(r => Math.abs(r.s - p.s) < 9)) x += 0.38;
    if (b && this.here(b) && Math.abs(b.s - p.s) < 7 && !b.done) x += 0.36;
    if (left < 160) x += 0.75 - left / 640; else if (p.lives === 1) x += 0.4;
    if (this.items.some(i => !i.gone && C.CROSS.includes(i.type) && i.s - p.s > 0 && i.s - p.s < 14) || (p.s > 440 && p.s < 474) || (p.s > 672 && p.s < 710)) x += 0.2;
    if (this.items.some(i => i.type === 'roll' && i.state === 'roll' && !i.gone && i.s > p.s)) x += 0.3;
    if (p.s < 25 && !p.part) x = 0;
    this.intensity += (Math.min(1, x) - this.intensity) * Math.min(1, dt * 1.4);
    const level = this.intensity > 0.68 ? 'intense' : this.intensity > 0.3 ? 'tense' : 'calm';
    if (level !== this.mood) { this.mood = level; this.emit('level', level); }
  }
  place() { const p = this.player; return 1 + this.rivals.filter(r => r.done || this.gap(r) > 0).length; }
}

// A simple automatic player, used only by the tests.
export function autopilot(race, opt = {}) {
  const p = race.player, i = { ...NONE(), fwd: true, sprint: opt.sprint !== false && p.energy > 45 && (opt.fast ? 2 : true) }, press = {};
  let u = opt.u ?? 0, dodge = 0;
  const m0 = race.missions[0], m1 = race.missions[1];
  if (opt.missions && m0?.id === 'acorns') {
    if (m0.state === 'open' && !p.part && p.s > 290 && p.s < 326) { u = m0.u; i.sprint = false; }
    if (m0.state === 'on') { i.sprint = false; const n = m0.acorns.findIndex((a, k) => !m0.got.includes(k) && a[0] > p.s - 1); if (n >= 0) { u = m0.acorns[n][1]; const d = m0.acorns[n][0] - p.s; if (d < 3 && d > 0) press.jump = true; } }
    if (m1.state === 'open' && p.part === 1 && p.s > 712 && p.s < 726) u = m1.u;
    if (m1.state === 'on') { u = -5; i.sprint = false; if (p.s - race.chick.s > 7) { i.fwd = false; i.back = p.vs > 1; } }
  }
  if (p.s > (opt.ramp ? 412 : 436) && p.s < 475) u = opt.ramp ? 8.4 : 0;
  if (p.s > 664 && p.s < 712) u = 0;
  if (opt.tunnel && p.s > 498 && p.s < 529) { u = p.s < 514 ? 9 : 15; i.sprint = false; }
  if (opt.high && p.s > 848 && p.s < 963) u = 6;
  const gate = race.items.find(i => (i.type === 'ring' || i.type === 'cave') && i.s + (i.len || 0) > p.s && i.s - p.s < 34); if (gate) u = C.gateAt(gate, race.time + Math.max(0, gate.s - p.s) / Math.max(p.vs, 5));
  const fixed = (!!gate && gate.s - p.s < 16.5) || (p.s > 436 && p.s < 475);
  for (const it of race.items) {
    const d = it.s - p.s; if (it.gone || d < -1 || d > 13) continue;
    if (it.type === 'ball' && it.state === 'roll' && Math.abs(it.u - p.u - (it.u > p.u ? 2.2 : 0)) < 2.4 && Math.abs(d) < 3 + p.vs * 0.1) press.jump = true;
    const lane = p.u > it.u0 - 0.8 && p.u < it.u1 + 0.8, up = p.y > C.land(p.s, 0) + 2.2;
    if (HOP.has(it.type) && lane && !up && d > 1 && d < Math.max(2, p.vs * 0.3)) press.jump = true;
    if ((it.type === 'branch' || it.type === 'flame') && lane && !up && d < 3.4 && d > -0.9) i.duck = true;
  }
  const ball = race.items.find(o => o.type === 'roll' && o.state === 'roll' && !o.gone && o.s > p.s - 1 && o.s - p.s < 24 && Math.abs(o.u - p.u) < 2.4); if (ball && !fixed) { u = ball.u > 3 ? ball.u - 4 : ball.u < -3 ? ball.u + 4 : p.u < ball.u ? ball.u - 4 : ball.u + 4; } else
  if (!fixed) { // steer for the clearest lane near the wanted one
    const pan = race.items.find(o => o.type === 'thin' && o.s + o.r > p.s && o.s - o.r - p.s < 16), quick = !!pan && opt.sprint !== false && p.energy > 24 && !p.tired; if (quick) i.sprint = opt.fast ? 2 : true; // thin ice holds whoever is fast enough
    const ahead = o => ({ ...o, u: C.sweepU(o, race.time + Math.max(0, o.s - p.s) / Math.max(p.vs, 4)), r: o.r + 1.5 }), spots = race.items.filter(o => !o.gone && !(quick && o === pan) && (C.SWEEP[o.type] || o.type === 'bolt' && o.state !== 'up' || SPOT.has(o.type) || ['hole', 'geyser', 'thin'].includes(o.type) || (o.type === 'fall' && o.state !== 'up')) && o.s > p.s - 1 && o.s - (o.type === 'thin' ? o.r : 0) < p.s + (C.SWEEP[o.type] ? 17 : 13)).map(o => C.SWEEP[o.type] ? ahead(o) : o), wanted = u; let best = 1e9;
    if (spots.length) for (let x = -8.5; x <= 8.5; x += 0.5) { let cost = Math.abs(x - wanted) * 0.2 + Math.abs(x - p.u) * 0.5; for (const o of spots) { const t = Math.max(0, o.s - p.s - 1.2) / Math.max(p.vs, 4), at = p.u + Math.sign(x - p.u) * Math.min(Math.abs(x - p.u), t * 6); const wide = ['hole', 'geyser', 'thin', 'bolt', 'pend', 'twist'].includes(o.type) ? o.r - 0.9 : 0; if (Math.abs(at - o.u) < 1.6 + wide) cost += 30; else if (Math.abs(at - o.u) < 2 + wide) cost += 3; } if (cost < best) { best = cost; u = x; } }
  }
  const lead = race.trials?.length ? P.guide(race, i, press, opt.trials) : null; if (lead !== null && lead !== undefined) u = lead;
  const b = race.rivals[0];
  if (b && b.wind > 0 && !fixed) dodge = p.u < b.u ? (p.u < -7 ? 1 : -1) : (p.u > 7 ? -1 : 1);
  if (i.duck && !race.trial) { i.duck = false; press.slide = true; }
  if (p.swim && race.items.some(o => o.type === 'raft' && o.s - p.s < 7 && o.s - p.s > -1.1)) i.duck = true;
  const e = dodge ? dodge * 3 : u - p.u;
  const lean = e - p.vu * 0.12 * (gate || race.trial ? 1 : 0), slack = i.tight ? 0.1 : 0.25; i.right = lean > slack; i.left = lean < -slack; delete i.aim;
  if (p.s > 685 && p.s < 692 && !p.swing) press.grab = true;
  if (p.swing && p.swing.t * Math.PI / C.VINE.half > 2.4) press.grab = true;
  return [i, press];
}
