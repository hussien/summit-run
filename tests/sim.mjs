// Races without a screen. node tests/sim.mjs layouts : many random rounds in practice mode; node tests/sim.mjs race : full races with rivals
import { Race, autopilot, PLAYABLE } from '../game/js/race.js'; import * as C from '../game/js/course.js';
const job = process.argv[2] || 'layouts'; let bad = 0; const n0 = +(process.argv[3] || 60);
if (job === 'layouts') {
  const seen = new Set(), stuck = [], hits = {}, counts = {};
  for (let k = 0; k < n0; k++) {
    const who = PLAYABLE[k % 10], r = new Race(who, { seed: k * 101 + 3, practice: true, emit: (t, d) => { if (t === 'hurt' && d.item) hits[d.item.type] = (hits[d.item.type] || 0) + 1; } }); let n = 0;
    for (const i of r.items) counts[i.type] = (counts[i.type] || 0) + 1; seen.add(r.items.filter(i => i.type !== 'food').map(i => i.type + i.s.toFixed(0)).join());
    while (!r.over && n++ < 60 * 260) r.step(1 / 60, ...autopilot(r, { sprint: k % 2 === 0, tunnel: k % 3 === 0, high: k % 4 === 0 }));
    if (!r.over) stuck.push(`${who} seed ${r.seed} at ${r.player.s.toFixed(0)} m, hits ${r.player.lost}`);
  }
  console.log('rounds', n0, 'different', seen.size, 'stuck', stuck.length, stuck.slice(0, 6)); console.log('hits', hits, 'items per round', Object.fromEntries(Object.entries(counts).map(([a, b]) => [a, +(b / n0).toFixed(1)]))); bad = stuck.length > n0 / 100 || seen.size < n0;
} else for (const who of PLAYABLE) for (let k = 0; k < 4; k++) { const r = new Race(who, { seed: k * 7 + 1 }); let n = 0; while (!r.over && n++ < 60 * 300) r.step(1 / 60, ...autopilot(r, { sprint: k % 2 === 0, missions: k > 1 })); console.log(who, k, 'place', r.over?.place, 'time', r.over?.time?.toFixed(0), 'lives', r.player.lives, r.missions.map(m => m.state).join()); }
process.exit(bad ? 1 : 0);
