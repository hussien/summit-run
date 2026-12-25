// Takes the pictures for the README: node tools/pictures.mjs
import { open } from '../tests/shot.mjs';
const to = n => new URL(`../docs/images/${n}.jpg`, import.meta.url).pathname, save = (p, n) => p.screenshot({ path: to(n), type: 'jpeg', quality: 84 });
const { p, close } = await open(1280, 720);
await p.evaluate(() => { SummitRun.stop(); for (const k of ['forest', 'lake', 'cliffs', 'snow', 'summit', 'final']) SummitRun.seen[k] = 1; for (let i = 0; i < 20; i++) SummitRun.draw(0.05); });
await save(p, 'start');
// A race that the test player runs, stopped at a chosen moment. want: returns true when the picture is good.
const race = async (page, name, id, level, seed, want, o = {}) => {
  const r = await page.evaluate(([id, level, seed, want, o]) => {
    const G = SummitRun, good = new Function('R', 'q', 'G', `return ${want}`); G.stop(); G.plain = !!o.plain; G.start(id, seed, 'race', level, 'mid'); G.step(185); const R = G.race; let n = 0;
    while (n++ < 60 * 200 && !R.over && !good(R, R.player, G)) { const part = R.part; R.step(1 / 60, ...G.auto(R, { trials: true, sprint: o.sprint ?? true })); if (R.player.lives < 4) R.player.lives = 4; if (R.part !== part) G.lay(); }
    for (let i = 0; i < 30; i++) { R.step(1 / 60, ...G.auto(R, { trials: true })); G.draw(1 / 60); } document.getElementById('msg').classList.remove('on'); document.getElementById('alert').classList.remove('on'); document.getElementById('bubbles').hidden = true; document.getElementById('bubbles').style.display = 'none'; return [n, R.part, R.player.s | 0, R.trial?.id]; }, [id, level, seed, want, o]);
  console.log(name, JSON.stringify(r)); await page.waitForTimeout(300); await save(page, name);
};
await race(p, 'forest', 'kesh', 0, 7, "q.s>24", { plain: true, sprint: false });
await race(p, 'fountain', 'rusk', 2, 5, "R.items.some(i=>i.type==='geyser'&&i.state==='warn'&&i.t>.6&&i.s-q.s>13&&i.s-q.s<19)", { plain: true });
await race(p, 'ice', 'tiko', 6, 5, "R.items.some(i=>i.type==='thin'&&i.s-q.s>8&&i.s-q.s<12)", { plain: true });
await race(p, 'hoop', 'oren', 0, 9, "R.items.some(i=>i.type==='ring'&&i.s-q.s>14&&i.s-q.s<18)", { plain: true });
await race(p, 'treetops', 'tiko', 0, 8, "R.trial && R.trial.id==='treetops' && q.s>R.trial.s+7");
await p.click('#gear'); await p.waitForTimeout(200); await save(p, 'settings');
await race(p, 'sides', 'kesh', 4, 5, "R.items.some(i=>i.type==='side'&&i.look==='fire'&&i.s-q.s>9&&i.s-q.s<12)&&q.s>60", { plain: true, sprint: false });
await p.evaluate(() => { const G = SummitRun; G.start('kesh', 5, 'race', 2, 'mid'); G.step(185); const R = G.race; for (let i = 0; i < 1500; i++) R.step(1 / 60, ...G.auto(R, { sprint: true })); G.draw(1 / 60); document.getElementById('mapb').click(); }); await p.waitForTimeout(400); await save(p, 'track'); await p.click('#cclose'); await close();
const m = await open(915, 412, true); await m.p.evaluate(() => { SummitRun.stop(); for (const k of ['forest', 'lake', 'cliffs', 'snow', 'summit', 'final']) SummitRun.seen[k] = 1; }); await m.p.touchscreen.tap(450, 200);
await race(m.p, 'phone', 'twiga', 2, 5, "q.s>24", { plain: true, sprint: false }); await m.close();
