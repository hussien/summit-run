// Walks to every hidden place in every scene, and checks walls, edges and swimming, without a screen.
import { Race } from '../game/js/race.js'; import { LEVELS } from '../game/js/levels.js'; import * as C from '../game/js/course.js'; let bad = 0;
for (const li of [0, 2, 4, 6, 8]) {
  const reach = [], r = new Race('rusk', { practice: true, seed: 3, level: LEVELS[li] }), q = r.player;
  for (const t of C.PLACES) { let best = 99; Object.assign(q, { s: t.s, u: Math.sign(t.u) * 9, vs: 0, vu: 0, vy: 0, stun: 0, lost: 0, grounded: true, swing: null }); q.y = C.ground(q.s, q.u); r.items = []; for (let i = 0; i < 2400 && !r.found.includes(t.id); i++) { const e = t.s - q.s; r.step(1 / 60, { right: t.u > 0, left: t.u < 0, fwd: e > 0.5 || i % 120 > 100 }, {}); best = Math.min(best, Math.hypot(t.s - q.s, t.u - q.u)); } if (!r.found.includes(t.id) || q.lost) { reach.push(`${t.id} ${best.toFixed(0)} lost ${q.lost}`); bad++; } }
  const push = (s, dir) => { Object.assign(q, { s, u: dir * 9, vs: 0, vu: 0, vy: 0, stun: 0, safe: 0, lost: 0, grounded: true }); q.y = C.ground(s, q.u); let swam = false, high = 0; for (let i = 0; i < 500 && !q.lost; i++) { r.step(1 / 60, { left: dir < 0, right: dir > 0 }, {}); swam ||= q.swim; high = Math.max(high, q.y - C.land(s, 0)); } return `u ${q.u.toFixed(0)} lost ${q.lost} swam ${!!swam} high ${high.toFixed(0)}`; };
  console.log(C.scene, reach.length ? 'NOT REACHED ' + reach : 'all six places', '| left:', push(200, -1), '| right:', push(450, 1));
}
process.exit(bad);
