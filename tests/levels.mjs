// Plays every level at every difficulty without a screen. A player who overlooks some obstacles shows how hard a level is.
import { Race, autopilot, PLAYABLE } from '../game/js/race.js'; import { LEVELS, MODES } from '../game/js/levels.js';
const only = process.argv[2], miss = +(process.argv[3] ?? 0.04), N = +(process.argv[4] || 20), pick = process.argv[6]?.split(',').map(Number); let bad = 0;
for (const [id, mode] of Object.entries(MODES)) if (!only || only === id) LEVELS.forEach((level, li) => {
  if (pick && !pick.includes(li + 1)) return;
  const why = {}; let passed = 0, dead = 0, last = 0, first = 0, t = 0, stuck = 0;
  for (let k = 0; k < N; k++) {
    let q = k * 7919 + li * 31 + 1; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, skip = new Set();
    const r = new Race(PLAYABLE[k % 10], { seed: k * 13 + 5 + li, level, mode, emit: (e, d) => { if (e === 'hurt') { if (d.item) skip.delete(d.item); else for (const i of skip) if (i.type === 'hole') skip.delete(i); const w = d.why.split(/[ .]/).slice(0, 6).join(' '); why[w] = (why[w] || 0) + 1; } } });
    let n = 0, part = -1, all; while (!r.over && n++ < 60 * 800) { if (r.part !== part) { part = r.part; all = r.items; skip.clear(); for (const i of all) if (rnd() < miss && i.type !== 'raft') skip.add(i); }
      r.items = skip.size ? all.filter(i => !skip.has(i)) : all; const a = autopilot(r, { sprint: k % 3 > 0, fast: k % 3 > 1, missions: k % 2 === 0 }); r.items = all; r.step(1 / 60, ...a); }
    if (!r.over) stuck++; else if (r.over.dead) dead++; else if (r.over.last) last++; else passed++; if (r.over?.place === 1) first++; t += r.player.done || 0;
  }
  bad += stuck; console.log(id.padEnd(5), String(li + 1).padStart(2), `passed ${passed}/${N}, first ${first}, last ${last}, no lives ${dead}, stuck ${stuck}`, process.argv[5] ? JSON.stringify(why) : '');
});
process.exit(bad ? 1 : 0);
