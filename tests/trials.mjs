// Can every challenge be won? A test player does each one in every place, at every difficulty. node tests/trials.mjs [challenge] [verbose]
import { Race, autopilot, ANIMALS, PLAYABLE } from '../game/js/race.js'; import { TRIALS } from '../game/js/powers.js'; import { LEVELS, MODES } from '../game/js/levels.js';
const only = process.argv[2]; let bad = 0;
for (const [id, D] of Object.entries(TRIALS)) {
  if (only && only !== 'all' && only !== id) continue; const who = PLAYABLE.find(w => ANIMALS[w].kind === D.kind), sum = {};
  for (const [m, mode] of Object.entries(MODES)) { let won = 0, n = 0; const why = {};
    LEVELS.forEach((level, l) => { for (let seed = 1; seed <= 3; seed++) {
      const r = new Race(who, { seed: seed * 97 + l * 7, level, mode }), t = r.trials.find(t => t.id === id); while (r.part < t.part) { r.player.part = r.part + 1; r.enter(r.part + 1); } r.missions.length = 0;
      Object.assign(r.player, { s: t.s - 22, u: 0, vs: 9, checkpoint: t.s - 30 }); r.player.y = 99; r.step(1 / 60, {}, {}); r.player.y = -99; for (const o of r.rivals) o.part = t.part, o.s = 2;
      let k = 0; while (t.state !== 'won' && t.state !== 'lost' && t.state !== 'missed' && k++ < 60 * 30) r.step(1 / 60, ...autopilot(r, { trials: true, sprint: false })); n++; if (t.state === 'won') won++; else { const w = t.why || t.state; why[w] = (why[w] || 0) + 1; } if (process.argv[3]) console.log(m, l + 1, seed, t.state, t.why, t.t.toFixed(1), '/', t.time, 's', (r.player.s - t.s).toFixed(1), 'got', t.got.length, 'n', t.count);
    } }); sum[m] = `${won}/${n} ${Object.keys(why).length ? JSON.stringify(why) : ''}`; if (won < n * 0.9) bad++; }
  console.log(id.padEnd(10), D.kind.padEnd(9), Object.entries(sum).map(([m, x]) => `${m} ${x}`).join('   '));
}
process.exit(bad ? 1 : 0);
