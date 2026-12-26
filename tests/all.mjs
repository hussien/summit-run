// Runs every test, one after the other: npm test. Only some groups in Chrome: npm test -- move rules
import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const GROUPS = 'move rules finish new race missions settings screen levels combos sound places jobs map feel story sprint touch rider files gates mouse powers tracks beyond clear lang mine live'.split(' ');
const only = process.argv.slice(2), jobs = [...(only.length ? [] : [['texts.mjs'], ['jumps.mjs'], ['places.mjs'], ['missions.mjs'], ['trials.mjs'], ['sim.mjs', 'layouts']]), ...(only.length ? only : GROUPS).map(g => ['controls.mjs', g])], bad = [];
for (const [file, ...args] of jobs) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), ...args], { encoding: 'utf8' }), name = [file, ...args].join(' ');
  console.log(r.status ? 'FAIL' : 'ok  ', name); if (r.status) { bad.push(name); console.log((r.stdout + r.stderr).split('\n').filter(l => /FAIL|Error|NOT /.test(l)).slice(0, 12).join('\n')); }
}
console.log(bad.length ? `${bad.length} of ${jobs.length} failed: ${bad.join(', ')}` : `All ${jobs.length} passed`); process.exit(bad.length ? 1 : 0);
