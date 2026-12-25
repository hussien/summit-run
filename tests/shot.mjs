// Opens the game in a headless Chrome for the tests. On its own, node tests/shot.mjs, it saves pictures of places along the course.
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { chromium } from 'playwright';
const root = fileURLToPath(new URL('../game', import.meta.url)), T = { '.html': 'text/html', '.js': 'text/javascript' };
export const serve = () => new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); a.end(d); }); }).listen(0, () => r([s, `http://localhost:${s.address().port}/`])); });
export async function open(w = 1280, h = 720, phone) { const [s, url] = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: w, height: h }, ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2.6, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' } : {}) }), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/fonts|ERR_|GPU stall|GL Driver/.test(m.text()) && errs.push(m.text())); await p.goto(url); await p.waitForFunction(() => window.SummitRun, null, { timeout: 60000 }).catch(() => {}); return { p, errs, close: async () => { await b.close(); s.close(); } }; }
if (process.argv[1].endsWith('shot.mjs')) {
  const { p, errs, close } = await open(); console.log('errors', errs.slice(0, 6)); if (!(await p.evaluate(() => !!window.SummitRun))) { await close(); process.exit(1); }
  await p.evaluate(() => SummitRun.stop());
  const snap = async n => { await p.screenshot({ path: path.join(os.tmpdir(), `summit-${n}.jpg`), type: 'jpeg', quality: 80 }); };
  await p.evaluate(() => { SummitRun.draw(0.016); }); await snap('choose');
  for (const id of ['nilo', 'pira', 'tiko']) { await p.click('#pick-' + id); await p.evaluate(() => { for (let i = 0; i < 3; i++) SummitRun.draw(0.016); }); await snap('c-' + id); }
  const spots = (process.argv[2] || '20,105,200,452,520,560,686,900,1070').split(',').map(Number);
  await p.evaluate(() => { SummitRun.start('rusk'); SummitRun.step(200); });
  for (const s of spots) { const i = await p.evaluate(s => { const G = SummitRun, P = G.race.player; P.s = s; P.u = 0; P.vs = 9; if (s === 560) { P.tunnel = true; P.u = 15; } if (s === 520) P.u = 10; if (s === 900) { P.u = 6; P.y = G.C.land(900, 0) + 3.4; } else P.y = G.C.surface(s, P.u, 99).y; for (let k = 0; k < 12; k++) { G.race.step(1 / 60, { fwd: true }, {}); if (G.race.player.s > s + 3) break; } for (let k = 0; k < 20; k++) G.draw.length; for (let k = 0; k < 6; k++) G.draw(0.05); return { s: P.s, tris: G.renderer.info.render.triangles, calls: G.renderer.info.render.calls }; }, s); console.log(i); await snap(s); }
  console.log('errors', errs.slice(0, 6)); await close();
}
