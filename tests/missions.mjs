// A simple player tries every side mission, to check that each can be won and by how much.
import { Race } from '../game/js/race.js'; import { LEVELS } from '../game/js/levels.js'; import * as C from '../game/js/course.js'; let bad = 0;
const off = { fwd: false, back: false, left: false, right: false, sprint: false, duck: false };
for (const li of [0, 2, 4, 6, 8]) for (const n of [0, 1]) for (const who of ['rusk', 'tembo']) {
  const r = new Race(who, { seed: 5, level: LEVELS[li], trials: false }), p = r.player, m = r.missions[n]; let why = ''; r.emit = (e, d) => { if (e === 'hurt') why += d.why + '; '; };
  while (r.part < m.part) { p.part = r.part + 1; r.enter(p.part); } // the second mission is in the second part of the race
  for (const x of r.rivals) x.s = 1000; r.finished = []; Object.assign(p, { s: m.s - 4, u: m.u, vs: 9 }); p.y = C.ground(p.s, p.u); let wait = 0;
  for (let i = 0; i < 60 * 30 && (m.state === 'open' || m.state === 'on') && !r.over; i++) {
    for (const x of r.rivals) x.s = 1000; const k = { ...off }, q = {}, live = m.state === 'on';
    let t = [m.s, m.u]; if (live) t = m.aim ? m.marks[m.marks.findIndex((_, j) => !m.got.includes(j))] : m.id === 'acorns' ? m.acorns[m.got.length] : [p.s + 5, -5];
    const ds = t[0] - p.s, du = t[1] - p.u, near = m.aim === 'break' ? 2.6 : 0.8; k.right = du > 0.4; k.left = du < -0.4; k.fwd = ds > near && !(Math.abs(ds) < 12 && Math.abs(du) > ds * 1.2 + 1); k.back = ds < -1.2;
    if (m.id === 'chick' && live && p.s - r.chick.s > 7) { k.fwd = false; k.back = p.vs > 1; }
    if (m.id === 'acorns' && live && ds < 3 && ds > 0) q.jump = true; if (m.deep && live && Math.hypot(ds, du) < 7) k.duck = true;
    if (m.aim === 'slide') q.slide = ds < 6 && ds > 0; if (m.aim === 'break' && Math.hypot(ds, du) < 3.4) q.kick = true; if (m.aim === 'wake') q.grab = true;
    if (live && (m.id === 'bell' || m.id === 'egg')) { k.right = p.u < -8.8; k.left = p.u > -8; const l = C.PLATFORMS.find(f => f.kind === 'ledge' && f.a > p.s && f.a - p.s < 30); k.fwd = !(p.u > -7 && l && l.a - p.s < 6); if (l && l.a - p.s < 7.5 && p.u < -6.8 && (p.on || p.s < l.a - 5)) q.jump = true; }
    r.step(1 / 60, k, q);
  }
  const ok = m.state === 'won'; if (!ok) bad++; console.log(ok ? 'won ' : 'LOST', C.scene.padEnd(7), m.id.padEnd(9), who.padEnd(6), `you ${m.t.toFixed(1)} rival ${m.time}`, why, m.got.length, ok ? '' : `s ${p.s.toFixed(0)} u ${p.u.toFixed(0)} air ${p.air | 0}`);
}
process.exit(bad);
