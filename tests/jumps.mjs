// Is there room to land? Every animal takes the longest jump at top speed over every log, root and branch, on every level and difficulty,
// and must be back on the ground with time to act before the next one. node tests/jumps.mjs [seeds]
import { Race, FAST, PLAYABLE, ANIMALS } from '../game/js/race.js'; import * as C from '../game/js/course.js'; import { LEVELS, MODES } from '../game/js/levels.js';
const seeds = +(process.argv[2] || 2); let bad = 0, jumps = 0, least = 99, far = 0, soon = 0, where = '';
for (const mode of Object.values(MODES)) for (const [l, level] of LEVELS.entries()) for (const id of PLAYABLE) for (let seed = 1; seed <= seeds; seed++) {
  const r = new Race(id, { practice: true, level: { ...level, gusts: false, avalanche: false }, mode, seed: seed * 101 + l }), q = r.player, top = ANIMALS[id].sprint * FAST, all = r.items, list = all.filter(i => C.CROSS.includes(i.type)).sort((a, b) => a.s - b.s);
  list.forEach((o, n) => {
    const to = list[n + 1]; if (!to || C.GATES.includes(o.type) || C.inTrench(o.s + 20)) return; r.items = [];
    Object.assign(q, { s: o.s - 1.8, u: 0, vs: top, vu: 0, vy: 0, energy: 100, tired: false, grounded: true, swing: null, tunnel: false, landed: 9, stun: 0, safe: 0, slide: 0, wantJump: 0 }); q.y = C.ground(q.s, 0); const s0 = q.s;
    r.step(1 / 60, { fwd: true, sprint: 2 }, { jump: true }); for (let k = 0; k < 200 && !q.grounded; k++) { q.energy = 100; r.step(1 / 60, { fwd: true, sprint: 2 }, {}); }
    const left = (to.s - q.s) / top; jumps++; far = Math.max(far, q.s - s0); if (left < least) { least = left; where = `${mode.name} level ${l + 1}, ${id}`; } if (left < 0.6) bad++;
    if (all.some(i => ['stump', 'rock', 'trap', 'hole'].includes(i.type) && Math.abs(i.u) - i.r < 3.5 && Math.abs(i.s - q.s) < 3)) soon++;
  });
}
console.log(`${jumps} jumps, longest ${far.toFixed(1)} m, least time left after landing ${least.toFixed(2)} s (${where}), too close ${bad}, landed on something ${soon}`); process.exit(bad || soon ? 1 : 0);
