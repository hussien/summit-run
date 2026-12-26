// Lists every line the game can say, in each language, for tools/voices.py.  node tools/lines.mjs > lines.json
import { open } from '../tests/shot.mjs';
const { p, close } = await open(640, 360); await p.evaluate(() => SummitRun.stop()); const all = {};
for (const code of ['en', 'ar', 'fr']) all[code] = await p.evaluate(code => { SummitRun.useLanguage(code); return SummitRun.lines().map(l => ({ id: l.id, text: l.text, who: l.who || '' })); }, code);
console.log(JSON.stringify(all)); await close();
