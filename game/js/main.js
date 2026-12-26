// Summit Run, round 1: keyboard, camera, screens and what you see of the race.
import * as THREE from 'three';
import { bend, unbend, icon, TRACKS } from './track.js'; import { aimBend } from './bend.js';
import * as C from './course.js';
import { Race, ANIMALS, PLAYABLE, autopilot } from './race.js';
import { makeAnimal, letGo, warmth, glow } from './animals.js';
import { makeWorld, THEMES } from './world.js';
import { makeTrials } from './trials.js';
import { MOVES, NEEDS, PRICE, TRIALS } from './powers.js';
import { LEVELS, MODES, STORY } from './levels.js';
import { makeSound } from './sound.js';
import { drawMap } from './map.js';
import { makeChart } from './chart.js';
import { makeStory, scenes, tip } from './story.js';
import { makeRider, paintFace, SKINS, HAIRS } from './rider.js';
import { readPhoto, guess, cartoon } from './cartoon.js';
import { T, L, raw, low, low1, LANGS, BOOKS, language, rtl, setLanguage, readPage, writePage, misses } from './i18n.js';
import { makeVoice, SPEEDS } from './voice.js'; import { CALLS, CHEERS, OWN } from './lines.js'; import { makeMine } from './mine.js';

const $ = id => document.getElementById(id), V = () => new THREE.Vector3();
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
// A shader that is linked is not needed any more, but its long text stays in memory as long as it is attached. Three.js only marks it as deleted.
{ const gl = renderer.getContext(), of = new WeakMap(), { attachShader, deleteShader } = Object.getPrototypeOf(gl); gl.attachShader = (p, s) => { of.set(s, p); attachShader.call(gl, p, s); }; gl.deleteShader = s => { if (of.has(s) && gl.isProgram(of.get(s))) gl.detachShader(of.get(s), s); deleteShader.call(gl, s); }; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.1, 700);

let race = new Race('rusk', { practice: true, emit: heard }), world = makeWorld(scene, race), pet = null, state = 'choose', chosen = 'rusk', mode = 'race';
const pets = {}, held = new Set(); let press = {}, zoom = 0.12, zoomTo = 0.12, countdown = 0, tips = {}, shake = 0, clock = 0, pads = 0;
const at = V(), camAt = V(), camLook = V(), camS = { s: 0, u: 0, y: 0 };

// each place has its own land, so going there builds a new one
const stage = makeTrials(scene), lay = () => { world.setRound(race); stage.setRound(race); };
function travel() { if (world.place === C.scene) { stage.setRound(race); return; } const q = world.quality; world.dispose(); world = makeWorld(scene, race); stage.setRound(race); world.storm = () => sound.thunder(); if (q) world.setQuality(q); }
function dress(id) { if (pet) pet.root.visible = false; pet = pets[id] ||= (() => { const p = makeAnimal(ANIMALS[id].kind, { outline: true }); scene.add(p.root); const move = p.animate; p.animate = (a, dt) => { move(a, dt); p.rider?.pose(a, dt); }; return p; })(); pet.root.visible = true; mount(); }

// Rivals: lighter models without the glowing outline, each with a name tag and a colour on the progress bar.
const TONES = { rusk: '#ff8a3c', nilo: '#a9764c', pira: '#f3ecdc', tiko: '#c98a4e', dash: '#d9bd8b', brakk: '#e0402c' }, crowd = {}; let runners = [];
const rival = id => crowd[id] ||= (() => { const m = makeAnimal(ANIMALS[id].kind, { light: true }); scene.add(m.root); m.tag = document.createElement('div'); m.tag.className = 'tag'; m.tag.hidden = true; $('tags').append(m.tag); m.meshes = []; m.root.traverse(o => { if (o.isMesh) m.meshes.push(o); }); return m; })();
function lineUp() {
  for (const k in crowd) { crowd[k].root.visible = false; crowd[k].tag.hidden = true; } $('dots').textContent = '';
  runners = race.rivals.map(a => { const m = rival(a.id); m.root.scale.setScalar(1); m.yaw = Math.PI; m.root.rotation.x = 0; const d = document.createElement('i'); d.style.background = TONES[a.id]; d.title = T(a.name); $('dots').append(d); m.dot = d; return [a, m]; });
  // rivals that this race does not need
  for (const k in crowd) if (!runners.some(([, m]) => m === crowd[k])) { letGo(crowd[k]); crowd[k].tag.remove(); delete crowd[k]; }
  const me = document.createElement('i'); me.className = 'me'; $('dots').append(me); $('dots').hidden = !runners.length;
}
const tv = V();
function drawRivals(dt) {
  for (const [a, m] of runners) {
    const d = Math.hypot(a.s - race.player.s, a.u - race.player.u), shown = !race.practice && a.part === race.part && d < 150 && !(a.down > 0 && a.down < 1.3); m.root.visible = shown;
    if (shown) { stand(a, m, dt); const near = d < 14; if (m.near !== near) { m.near = near; for (const o of m.meshes) o.castShadow = near; } }
    tv.copy(m.root.position); tv.y += m.high + 0.75; bend(tv); const away = tv.distanceTo(camera.position); tv.project(camera);
    const on = shown && !a.tunnel && !a.done && tv.z < 1 && away < 60 && state !== 'done' && state !== 'settings'; m.tag.hidden = !on;
    if (on) { m.tag.style.transform = `translate(-50%,-100%) translate(${((tv.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tv.y) / 2 * innerHeight).toFixed(1)}px) scale(${Math.max(0.7, Math.min(1.1, 14 / away)).toFixed(2)})`; m.tag.classList.toggle('warn', a.wind > 0); m.tag.textContent = a.wind > 0 ? L`${a.name} is about to kick!` : T(a.name); }
  }
}

// ---- keyboard
const ACTIONS = [['fwd', 'Run', 'ArrowUp'], ['back', 'Stop, walk back', 'ArrowDown'], ['left', 'Left', 'ArrowLeft'], ['right', 'Right', 'ArrowRight'], ['jump', 'Jump', 'a'], ['sprint', 'Sprint: fast, very fast, off', 's'], ['duck', 'Move down', 'z'], ['slide', 'Slide', 'x'], ['grab', 'Grab, let go', 'e'], ['kick', 'Kick', 'f'], ['pause', 'Pause', 'p'], ['full', 'Full screen', 'g'], ['map', 'Course map', 'm'], ['shot', 'Screenshot', 'c'], ['mute', 'Sound on, off', 'n'], ['power', 'Special move', 'q']];
const saved = (() => { try { return JSON.parse(localStorage.getItem('summit-run')) || {}; } catch { return {}; } })();
const bind = Object.fromEntries(ACTIONS.map(([k, , d]) => [k, typeof saved.keys?.[k] === 'string' ? saved.keys[k] : d])); const newcomers = has => { for (const n of ['map', 'shot', 'mute', 'power']) if (!has[n] && Object.entries(bind).some(([k, c]) => k !== n && c === bind[n])) bind[n] = [...'mnbvcqtyuiohjkl'].find(c => !Object.values(bind).includes(c)); }; if (saved.keys) newcomers(saved.keys); // these came later than the other keys
// What the mouse can do. A preset sets the keys and the mouse together; anything you change yourself becomes Custom, which is remembered beside the presets.
const CLICKS = [['left', 'Left click'], ['left2', 'Double left click'], ['right', 'Right click'], ['right2', 'Double right click'], ['up', 'Wheel forward'], ['down', 'Wheel backward']], MOUSE = { left: 'jump', left2: 'power', right: 'slide', right2: 'kick', up: 'faster', down: 'slower' }, ZOOM = { left: 'none', left2: 'none', right: 'none', right2: 'none', up: 'closer', down: 'wider' };
const DOES = { none: 'Nothing', faster: 'Sprint faster', slower: 'Slow down', closer: 'Zoom in', wider: 'Zoom out', ...Object.fromEntries(ACTIONS.map(([k, n]) => [k, n])) }, FIRST = Object.fromEntries(ACTIONS.map(([k, , d]) => [k, d])), PRESETS = { mouse: ['Mouse and keyboard', MOUSE], keyboard: ['Keyboard', ZOOM], custom: ['Custom'] };
const cleanMouse = o => Object.fromEntries(CLICKS.map(([c]) => [c, Object.hasOwn(DOES, o?.[c]) ? o[c] : MOUSE[c]])), usual = keys => ACTIONS.every(([k, , d]) => keys[k] === d); // usual: the keys the game starts with
let preset = PRESETS[saved.preset] ? saved.preset : usual(bind) ? 'mouse' : 'custom', own = null; const mice = preset === 'keyboard' ? { ...ZOOM } : preset === 'mouse' ? { ...MOUSE } : cleanMouse(saved.mouse);
let KEYS = {}, look = THEMES[saved.look] ? saved.look : 'green', keep = true;
if (new Set(Object.values(bind)).size < ACTIONS.length) Object.assign(bind, FIRST); if (saved.own?.keys && ACTIONS.every(([k]) => typeof saved.own.keys[k] === 'string')) own = { keys: Object.fromEntries(ACTIONS.map(([k]) => [k, saved.own.keys[k]])), mouse: cleanMouse(saved.own.mouse) };
const keepOwn = () => { preset = 'custom'; own = { keys: { ...bind }, mouse: { ...mice } }; }; if (preset === 'custom') keepOwn();
function usePreset(n) { preset = n; if (n === 'custom') { if (own) { Object.assign(bind, own.keys); Object.assign(mice, own.mouse); } keepOwn(); } else { Object.assign(bind, FIRST); Object.assign(mice, PRESETS[n][1]); } }
const volume = { on: true, all: 0.8, back: 0.7, fx: 0.8, voice: 0.9, speed: 1, ...saved.volume }, best = saved.best || {}, seen = saved.seen || {}, times = saved.runs || {}; let lv = LEVELS[saved.level] ? saved.level : 0, hard = MODES[saved.hard] ? saved.hard : 'mid', left = null; // left: who is still in the race after earlier levels
const sound = makeSound(volume), mine = makeMine(), voice = makeVoice(volume, sound, mine), sceneLook = () => race.level.look || look;
// ---- the language: the one chosen before, or the language of the browser where the game has it
readPage(document.body); let chosenLang = Object.hasOwn(LANGS, saved.lang) ? saved.lang : null; setLanguage(chosenLang || [...(navigator.languages || [])].map(l => l.slice(0, 2)).find(l => Object.hasOwn(LANGS, l)) || 'en'); const pageLang = () => { Object.assign(document.documentElement, { lang: language() === 'ar' ? 'ar-EG' : language(), dir: LANGS[language()].dir }); document.title = T('Summit Run'); writePage(); for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === language()); }; pageLang();
// Say lines aloud. A line is a text from lines.js, or [id, the text in the language in use] where the text has a number or a name in it.
const speak = (lines, important) => voice.say([lines || []].flat(3).map(l => typeof l === 'string' ? { id: l, text: T(l) } : l), important), line = (id, text) => ({ id, text });
// Cheers: short words of a friend, for many moments. They never cut off a message, and leave some seconds of rest between them.
const cheers = { last: {}, at: {}, any: -99, place: 0, run: 0, still: 0 }; // Every second cheer calls the rider by name: with the player's own recording of it, or else with the voice of the device.
const riderName = () => { const name = kid.name.trim(); return kid.kind !== 'none' && (mine.get('name')?.name === name || voice.canRead(name)) ? { id: 'name', name } : null; };
function cheerLine(moment) {
  const all = CHEERS[moment], taped = all.filter(c => mine.has(`${language()}/${c}`)), from = taped.length && Math.random() < 0.7 ? taped : all, k = from.filter(c => c !== cheers.last[moment]), c = (k.length ? k : from)[Math.floor(Math.random() * (k.length || from.length))];
  cheers.last[moment] = c; cheers.at[moment] = cheers.any = clock; const name = riderName(); return name && (cheers.named = !cheers.named) ? [c, name] : c;
}
function cheer(moment, rest = 12, gap = 4.5) { if (state !== 'run' || voice.busy || clock - cheers.any < gap || clock - (cheers.at[moment] ?? -99) < rest) return false; speak(cheerLine(moment)); return true; }
function cheerOn(dt) { // looks at the race and finds something to say
  const p = race.player; if (p.done || p.stun > 0 || race.trial) return; const near = race.items.some(i => i.type === 'hole' && !i.gone && i.s - p.s > 5 && i.s - p.s < 20 && Math.abs(i.u - p.u) < i.r + 1.2), edge = C.scene === 'cliffs' && p.s > 40 && p.s < 1000 && p.u < -8.3 && p.u > -14 && p.grounded;
  if (edge) cheer('cliff', 9, 2); else if (near && p.vs > 3) cheer('edge', 14, 3);
  else if (p.vs > 5 && tips.cheer && race.items.some(i => !i.gone && ['ring', 'flame', 'geyser', 'thin', 'trap', 'cave', 'pend', 'twist'].includes(i.type) && tips[newsOf(i)] && i.s - p.s > 12 && i.s - p.s < 24)) cheer('care', 26);
  if (!race.practice) { const n = race.place(); if (cheers.place && n !== cheers.place && race.time > 8) { if (clock - cheers.at.place > 2.5 || cheers.at.place === undefined) { cheers.at.place = clock; if (n < cheers.place) n === 1 ? cheer('first', 20) : cheer('ahead', 16); else cheer('behind', 16); } } cheers.place = n; }
  cheers.still = Math.hypot(p.vs, p.vu) < 0.6 && !p.swim && !p.swing ? cheers.still + dt : 0; if (cheers.still > 6) { cheers.still = -8; cheer('idle', 15); }
  if (sprintOn && p.tired) cheer('tired', 40); if (race.total - race.far(p) < 130) cheer('close', 60);
}
const lifeLeft = n => n <= 0 ? T('No lives left') : n === 1 ? L`1 life left` : L`${n} lives left`, livesAloud = n => n <= 0 ? 'No lives left' : line(`lives-${n}`, lifeLeft(n));
for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => sound.wake(), true); // a phone only allows sound once the finger is lifted
// Phones and tablets: a stick and buttons on the screen. A touch on a computer with a touch screen turns them on as well.
let touch = matchMedia('(pointer:coarse)').matches;
// ---- the rider. What you choose stays in this browser; of a photo only the finished cartoon face is kept.
const okHex = c => /^#[0-9a-f]{6}$/i.test(c), kid = { kind: 'none', name: '', skin: SKINS[1], hair: HAIRS[1], tone: '', face: '' }; { const r = saved.rider || {}; if (['none', 'boy', 'girl'].includes(r.kind)) kid.kind = r.kind; if (typeof r.name === 'string') kid.name = r.name.slice(0, 14); for (const k of ['skin', 'hair', 'tone']) if (okHex(r[k])) kid[k] = r[k]; if (/^data:image\/(png|webp);base64,/.test(r.face)) kid.face = r.face; }
let facePic = null, photo = null, view = null, riderOf = ''; const picture = document.createElement('canvas'), called = () => kid.kind === 'none' ? '' : kid.name.trim();
function mount(fresh) { // put the rider on the animal in use
  const key = kid.kind === 'none' ? '' : [chosen, kid.kind, kid.skin, kid.hair].join(); if (pet.rider && !fresh && riderOf === key) return; for (const k in pets) if (pets[k].rider) { pets[k].rider.dispose(); pets[k].rider = null; } riderOf = key; if (!key) return;
  paintFace(picture, kid, facePic); picture.photo = !!facePic; pet.rider = makeRider(kid, pet.seat, picture); pet.body.add(pet.rider.root); snap = true;
}
const tall = () => Math.max(pet.high, pet.rider?.high || 0);
const store = () => { try { localStorage.setItem('summit-run', JSON.stringify({ rider: kid, keys: bind, mouse: mice, preset, own, look, volume, best, runs: times, level: lv, hard, seen, lang: chosenLang || undefined })); keep = true; } catch { keep = false; } };
const SIGN = { ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Backquote: '`' };
const keyName = c => SIGN[c] ? T(SIGN[c]) : c.length === 1 ? c.toUpperCase() : /^Numpad/.test(c) ? L`Pad ${c.slice(6)}` : T(c.replace(/^Digit/, ''));
const BUTTON = { jump: 'the Jump button', sprint: 'the Sprint button', slide: 'the Slide button', kick: 'the Kick button', grab: 'the Grab button', duck: 'the Move down button', power: 'the violet button', fwd: 'the stick up', back: 'the stick down', left: 'the stick left', right: 'the stick right' };
const named = k => { const m = CLICKS.find(([c]) => mice[c] === k || (k === 'sprint' && mice[c] === 'faster')); return m ? L`${keyName(bind[k])} or ${low(T(m[1]))}` : keyName(bind[k]); }; // the key, and the mouse action where there is one
const words = text => { const t = text.replace(/\{(\w+)\}/g, (_, k) => touch ? T(BUTTON[k]) : named(k)); return t[0] ? t[0].toUpperCase() + t.slice(1) : t; }; // {jump} in a text becomes the key you chose
const comma = () => language() === 'ar' ? '، ' : ', ';
const extra = () => { const l = [['ShiftLeft', 'sprint', 'Left Shift also sprints'], ['Space', 'jump', 'Space also jumps'], ['w', 'fwd', 'W also runs']].filter(([c, k]) => KEYS[c] === k && bind[k] !== c).map(x => x[2]); return l.length ? ' ' + l.map(k => T(k)).join(comma()) + '.' : ''; };
function useKeys() {
  KEYS = Object.fromEntries(Object.entries(bind).map(([k, c]) => [c, k])); for (const [c, k] of [['Space', 'jump'], ['ShiftLeft', 'sprint'], ['w', 'fwd']]) if (!KEYS[c]) KEYS[c] = k; // second keys, for keyboards that cannot send some combinations
  for (const e of document.querySelectorAll('.key')) e.querySelector('b').textContent = keyName(bind[e.dataset.k]);
  $('howto').textContent = touch ? T('Hold the stick on the left to run and steer. The buttons on the right jump, slide, sprint and kick, and the violet one does the special move of your animal. Drag to look around, and pinch to zoom.') : words(L`Move with ${['fwd', 'back', 'left', 'right'].map(k => keyName(bind[k])).join(' ')}. {jump} jumps, {sprint} sprints (once for fast, twice for very fast, a third time to stop), {duck} moves down, {slide} slides, {kick} kicks, {power} does the special move of your animal. Use several at once.`); $('combo').textContent = T('Keys work together: sprint and jump for the longest leap, or slide for a long slide, kick while sliding to trip a rival. If your keyboard drops a key when you hold three, use the second keys.') + extra();
  $('paneKeys').innerHTML = `<div id="presets" role="group" aria-label="${T('Quick setting')}">${Object.entries(PRESETS).map(([k, [n]]) => `<button id="preset-${k}" aria-pressed="${k === preset}">${T(n)}</button>`).join('')}</div><h3>${T('Mouse')}</h3>` + CLICKS.map(([c, n]) => `<label class="bind"><span>${T(n)}</span><select id="mouse-${c}">${Object.entries(DOES).map(([k, t]) => `<option value="${k}"${mice[c] === k ? ' selected' : ''}>${T(t)}</option>`).join('')}</select></label>`).join('') + `<p class="fine">${T('Hold the left button and drag to look around. Keys + and \u2212 and the slider on the right also zoom.')}</p><h3>${T('Keys')}</h3>` + ACTIONS.map(([k, n]) => `<button class="bind" id="bind-${k}"><span>${T(n)}</span><kbd></kbd></button>`).join('');
  for (const k in PRESETS) $('preset-' + k).onclick = () => { stopAsk(); usePreset(k); store(); useKeys(); $('preset-' + k).focus(); $('setnote').textContent = T({ mouse: 'Left click jumps, right click slides, and the wheel changes your speed. The keys work as well.', keyboard: 'Only the keys control the animal. The wheel zooms.', custom: 'Your own controls. Change anything below.' }[k]); };
  for (const [c, n] of CLICKS) $('mouse-' + c).onchange = e => { mice[c] = e.target.value; keepOwn(); store(); useKeys(); $('mouse-' + c).focus(); $('setnote').textContent = L`${n}: ${low(T(DOES[mice[c]]))}. This is now your Custom setting.`; };
  for (const [k] of ACTIONS) { const b = $('bind-' + k); b.querySelector('kbd').textContent = keyName(bind[k]); b.onclick = () => ask(k); }
}
let asking = null; const forgets = () => keep ? '' : ' ' + T('Your browser does not let the game remember this for next time.');
function ask(k) { stopAsk(); asking = k; const b = $('bind-' + k); b.classList.add('wait'); b.querySelector('kbd').textContent = T('Press a key'); $('setnote').textContent = T('Press the key you want. Esc cancels.'); }
function stopAsk() { if (!asking) return; const b = $('bind-' + asking); b.classList.remove('wait'); b.querySelector('kbd').textContent = keyName(bind[asking]); asking = null; $('setnote').textContent = ''; }
function assign(c) {
  const k = asking, label = a => ACTIONS.find(x => x[0] === a)[1];
  if (!/^([a-z]|Arrow\w+|Digit\d|Numpad\d|Shift\w+|Space|Enter|Semicolon|Quote|Comma|Period|Slash|Backslash|Bracket\w+|Backquote)$/.test(c)) { $('setnote').textContent = T('That key is used by the browser or the game. Choose another one.'); return; }
  const other = Object.keys(bind).find(a => a !== k && bind[a] === c), old = bind[k]; bind[k] = c; if (other) bind[other] = old; asking = null; keepOwn(); store(); useKeys(); $('bind-' + k).focus();
  $('setnote').textContent = (other ? L`${label(k)} is now ${keyName(c)}, and ${label(other)} moved to ${keyName(old)}.` : L`${label(k)} is now ${keyName(c)}.`) + forgets();
}
function useLook(id) { look = id; document.documentElement.dataset.look = id; world.setTheme(sceneLook(), race.level); for (const b of document.querySelectorAll('.look')) b.setAttribute('aria-pressed', b.dataset.id === id); }
$('paneLook').innerHTML = Object.entries(THEMES).map(([id, T]) => `<button class="look" id="look-${id}" data-id="${id}"><i style="background:linear-gradient(120deg,${T.chips[1]} 0 34%,${T.chips[0]} 34% 74%,${T.chips[2]} 74%)"></i><span></span></button>`).join('');
for (const b of document.querySelectorAll('.look')) b.onclick = () => { useLook(b.dataset.id); store(); $('setnote').textContent = forgets().trim(); };
let before = 'choose';
function openSettings() { if (state === 'run' || state === 'count') pause(); before = state; state = 'settings'; $('setnote').textContent = ''; show('settings'); }
function closeSettings() { stopAsk(); state = before; show(before); }
function tab(n) { stopAsk(); $('setnote').textContent = ''; for (const t of ['Keys', 'Look', 'Sound', 'File']) { $('pane' + t).hidden = t !== n; $('tab' + t).setAttribute('aria-selected', t === n); } $('keyreset').hidden = $('combo').hidden = n !== 'Keys'; }
for (const t of ['Keys', 'Look', 'Sound', 'File']) $('tab' + t).onclick = () => tab(t);
const narration = () => { $('nvoice').textContent = volume.voice ? `${Math.round(volume.voice * 100)}%` : T('Off'); $('nspeed').textContent = `${Math.round(volume.speed * 100)}%`; };
function volumes() { $('mute').textContent = T(volume.on ? 'Sound is on' : 'Sound is off'); $('mute').setAttribute('aria-pressed', volume.on); $('vback').value = volume.back; $('vfx').value = volume.fx; $('vvoice').value = volume.voice; $('vspeed').value = volume.speed; narration(); $('vback').disabled = $('vfx').disabled = $('vvoice').disabled = $('vspeed').disabled = !volume.on; sound.level(); if (voice.silent()) voice.stop();
  const n = volume.on ? Math.round(volume.all * 10) : 0; for (const e of document.querySelectorAll('.vall')) e.value = volume.all; for (const e of document.querySelectorAll('.vnum')) e.textContent = volume.on ? n * 10 + '%' : T('off');
  for (const b of document.querySelectorAll('.mute')) { b.setAttribute('aria-pressed', !n); b.setAttribute('aria-label', T(n ? 'Turn the sound off' : 'Turn the sound on')); b.title = b.getAttribute('aria-label'); b.classList.toggle('off', !n); }
  document.querySelectorAll('#vbars i').forEach((e, i) => e.classList.toggle('on', n > i * 2)); }
const muting = () => { volume.on = !volume.on || !volume.all; if (volume.on && !volume.all) volume.all = 0.5; volumes(); store(); }, louder = d => { if (!volume.on) { volume.on = true; if (d < 0) d = 0; } volume.all = Math.max(0, Math.min(1, Math.round((volume.all + d) * 10) / 10)); volumes(); store(); sound.play('food', { pts: 10 }, race, race.level); };
for (const b of document.querySelectorAll('.mute')) b.onclick = e => { muting(); e.currentTarget.blur(); }; for (const e of document.querySelectorAll('.vall')) { e.oninput = () => { volume.all = +e.value; volume.on = volume.all > 0; volumes(); }; e.onchange = () => { store(); sound.play('food', { pts: 10 }, race, race.level); }; }
$('vdown').onclick = e => { louder(-0.1); e.currentTarget.blur(); }; $('vup').onclick = e => { louder(0.1); e.currentTarget.blur(); };
$('mute').onclick = muting; for (const [id, k] of [['vvoice', 'voice'], ['vspeed', 'speed']]) { $(id).oninput = e => { volume[k] = +e.target.value; sound.level(); narration(); }; $(id).onchange = () => { store(); if (volume.voice) speak(['Welcome to Summit Run!', "Let's go fast!"], true); else voice.stop(); }; } for (const [id, k] of [['vback', 'back'], ['vfx', 'fx']]) { $(id).oninput = e => { volume[k] = +e.target.value; sound.level(); }; $(id).onchange = () => { store(); if (k === 'fx') sound.play('food', { pts: 10 }, race, race.level); }; }
volumes(); $('gear').onclick = () => state === 'settings' ? closeSettings() : openSettings(); $('setdone').onclick = closeSettings;
$('keyreset').onclick = () => { stopAsk(); own = null; usePreset('mouse'); store(); useKeys(); $('setnote').textContent = T('The controls are back to the way they started.'); };
// Letters go by what is printed on the key, so this also works on keyboards with another layout.
const letter = e => /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.code;
const NOW = { jump: 'jump', grab: 'grab', kick: 'kick', slide: 'slide', duck: 'down', power: 'power' };
addEventListener('keydown', e => {
  if (e.target.matches?.('input:not([type=range])')) return; // typing a name
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (asking) { e.preventDefault(); if (e.code === 'Escape') stopAsk(); else if (!e.repeat) assign(letter(e)); return; }
  const c = letter(e), k = KEYS[c];
  if (k === 'shot') { e.preventDefault(); if (!e.repeat) screenshot(); return; }
  if (k === 'mute' && state !== 'settings') { if (!e.repeat) { muting(); note(T(volume.on ? 'Sound on' : 'Sound off'), 1.2); } return; }
  if (!$('mine').hidden) { if (e.code === 'Escape') closeMine(); return; }
  if (state === 'settings') { if (e.code === 'Escape') closeSettings(); return; }
  if (state === 'choose' && !$('rider').hidden) { if (e.code === 'Escape') closeRider(); return; }
  if (state === 'story') { if (e.code === 'Escape') story.skip(); else if (k === 'full') { if (!e.repeat) fullscreen(); } else if (['Enter', 'Space', 'ArrowRight'].includes(e.code) || k === 'jump') { e.preventDefault(); if (!e.repeat) story.next(); } return; }
  if (k === 'full') { if (!e.repeat) fullscreen(); return; }
  if (k === 'map') { if (!e.repeat) mapOpen ? closeMap() : openMap(); return; }
  if (mapOpen) { const pan = { left: [90, 0], right: [-90, 0], fwd: [0, 70], back: [0, -70] }[k] || { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.code]; if (pan) { e.preventDefault(); chart.pan(...pan); } else if (/^(\+|=)$/.test(e.key) || e.code === 'NumpadAdd') chart.zoom(1.35); else if (/^(-|_)$/.test(e.key) || e.code === 'NumpadSubtract') chart.zoom(1 / 1.35); else if (k === 'pause' || e.code === 'Escape') { if (!e.repeat) closeMap(); } return; }
  if (k === 'pause' || e.code === 'Escape') { if (!e.repeat) { if (state === 'run' || state === 'count') pause(); else if (state === 'pause') resume(); } return; }
  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') { setZoom(zoomTo - 0.07); return; }
  if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') { setZoom(zoomTo + 0.07); return; }
  if (!k || (state !== 'run' && state !== 'count')) return;
  e.preventDefault();
  if (k === 'sprint') { if (!e.repeat) setSprint((sprintOn + 1) % 3); return; }
  if (!e.repeat) { held.add(k); if (state === 'run' && NOW[k]) press[NOW[k]] = true; light(k, true); }
});
addEventListener('keyup', e => { const k = KEYS[letter(e)]; if (k) { held.delete(k); light(k, false); } });
// Sprint is a switch with two speeds: the first press is fast, the second very fast, the third turns it off. It stays on through a pause and while the animal rests.
let sprintOn = 0; const sprintKey = document.querySelector('.key[data-k=sprint]'), sprintWord = sprintKey.querySelector('small');
function setSprint(n) { if (+n > sprintOn && race.time > 3) cheer('fast', 18, 3); sprintOn = +n; sprintKey.classList.toggle('lit', n > 0); sprintKey.classList.toggle('max', n === 2); showSprint(); }
function showSprint() { const rest = sprintOn > 0 && !!race.player.tired, text = T(rest ? 'Resting' : ['Sprint', 'Fast', 'Very fast'][sprintOn]); sprintKey.classList.toggle('rest', rest); if (sprintWord.textContent !== text) sprintWord.textContent = text; }
sprintKey.onclick = () => { if (touch) return; if (state === 'run' || state === 'count') setSprint((sprintOn + 1) % 3); };
const powerKey = document.querySelector('.key[data-k=power]'), powerWord = powerKey.querySelector('small');
const nameMove = () => { const m = MOVES[race.player.kind]; powerWord.textContent = T(touch ? m.short : m.name); };
const drop = () => { held.clear(); for (const b in mouseHeld) delete mouseHeld[b]; knob.style.transform = ''; press = {}; document.querySelectorAll('.key.on').forEach(k => k.classList.remove('on')); };
const light = (k, on) => document.querySelectorAll(`[data-k="${k}"]`).forEach(e => e.classList.toggle('on', on));
const setZoom = z => { zoomTo = Math.max(0, Math.min(1, z)); $('zoom').value = zoomTo; };
// ---- touch: the stick holds the four directions, the buttons do the rest. Every finger counts on its own.
const zone = $('stickzone'), stick = $('stick'), knob = stick.firstElementChild, REACH = 44; let thumb = null, sx = 0, sy = 0;
const hold = (k, on) => { if (held.has(k) === on) return; if (on) held.add(k); else held.delete(k); light(k, on); };
const centreStick = () => { stick.style.left = stick.style.top = ''; knob.style.transform = ''; };
function aim(e) {
  let dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy) || 1; const far = d - REACH * 1.4;
  if (far > 0) { sx += dx / d * far; sy += dy / d * far; dx = e.clientX - sx; dy = e.clientY - sy; d = REACH * 1.4; } // the stick follows a thumb that wanders off
  const r = zone.getBoundingClientRect(), k = Math.min(1, REACH / d), x = dx / d, y = dy / d, on = d > 13;
  stick.style.left = sx - r.left + 'px'; stick.style.top = sy - r.top + 'px'; knob.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`;
  hold('left', on && x < -0.38); hold('right', on && x > 0.38); hold('fwd', on && y < -0.38); hold('back', on && y > 0.38);
}
zone.addEventListener('pointerdown', e => { if (thumb !== null) return; thumb = e.pointerId; try { zone.setPointerCapture(thumb); } catch {} sx = e.clientX; sy = e.clientY; aim(e); });
zone.addEventListener('pointermove', e => { if (e.pointerId === thumb) aim(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, e => { if (e.pointerId !== thumb) return; thumb = null; centreStick(); for (const k of ['left', 'right', 'fwd', 'back']) hold(k, false); });
for (const b of document.querySelectorAll('.act .key')) {
  const k = b.dataset.k; let finger = null;
  b.addEventListener('pointerdown', e => { if (!touch || finger !== null || (state !== 'run' && state !== 'count')) return; if (k === 'sprint') { setSprint((sprintOn + 1) % 3); return; } finger = e.pointerId; try { b.setPointerCapture(finger); } catch {} hold(k, true); if (state === 'run' && NOW[k]) press[NOW[k]] = true; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; hold(k, false); } });
}
addEventListener('contextmenu', e => { if (touch || (e.target === canvas && state !== 'choose')) e.preventDefault(); });
const touchWords = () => { if (touch) $('cuse').textContent = T('Drag to move, pinch to zoom. The race waits.'); };
function useTouch() { touch = true; document.body.classList.add('touch'); $('tabKeys').hidden = true; tab('Look'); touchWords(); useKeys(); nameMove(); if (!world.quality) { world.setQuality(1); size(); } }
addEventListener('pointerdown', e => { if (!touch && e.pointerType === 'touch') useTouch(); }, true);
// On a phone a race fills the screen, sideways where the browser allows it. Leaving full screen with its button switches that off.
let fill = true;
const PAGE = document.documentElement, fullNow = () => document.fullscreenElement || document.webkitFullscreenElement || null, leaveFull = async () => (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
async function goFull() { // some Android browsers only know the older name, and some refuse the option
  const ask = PAGE.requestFullscreen || PAGE.webkitRequestFullscreen; if (!ask) throw Error('no full screen here');
  try { await ask.call(PAGE, { navigationUI: 'hide' }); } catch (e) { if (fullNow()) return; await ask.call(PAGE); }
  screen.orientation?.lock?.('landscape')?.catch?.(() => {});
}
let toldFull = false;
function fillScreen() { if (!touch || !fill || fullNow()) return; goFull().then(() => { wantFull = true; }).catch(() => { if (!toldFull) { toldFull = true; note(T('For full screen, open the game in Chrome'), 3.5); } }); }
// Drag to look around. The view turns back by itself when you run on. Two fingers zoom.
let yaw = 0, tilt = 0, drag = null; const looks = new Map(); let spread = 0; const apart2 = () => { const [a, b] = [...looks.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
canvas.addEventListener('pointerdown', e => { if (state === 'run') { looks.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch {} drag = [e.clientX, e.clientY]; if (looks.size === 2) spread = apart2(); } });
canvas.addEventListener('pointermove', e => { if (!looks.has(e.pointerId)) return; looks.set(e.pointerId, [e.clientX, e.clientY]); if (looks.size > 1) { const n = apart2(); setZoom(zoomTo - Math.log(n / spread) * 0.45); spread = n; return; } if (drag) { yaw -= (e.clientX - drag[0]) * 0.006; tilt = Math.max(-0.35, Math.min(1, tilt + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { looks.delete(e.pointerId); drag = looks.size ? [...looks.values()][0] : null; if (drag) return; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); });
// The mouse. A left click waits a moment, so that a drag can still turn the view; a second click close after the first is a double click.
const mouseHeld = {}; let click = { b: -1, t: 0 }, waiting = null;
function mouseDo(k, b) { // b: the button, for actions that last while it is down
  if (k === 'none') return; if (k === 'shot') return screenshot(); if (k === 'mute') { muting(); return note(T(volume.on ? 'Sound on' : 'Sound off'), 1.2); } if (k === 'full') return fullscreen(); if (k === 'map') return openMap(); if (k === 'pause') return pause();
  if (k === 'closer' || k === 'wider') return setZoom(zoomTo + (k === 'closer' ? -0.05 : 0.05)); if (k === 'sprint') return setSprint((sprintOn + 1) % 3); if (k === 'faster') return setSprint(Math.min(2, sprintOn + 1));
  if (k === 'slower') { if (sprintOn) setSprint(sprintOn - 1); else { hold('back', true); clearTimeout(brake); brake = setTimeout(() => hold('back', false), 380); } return; }
  if (state === 'run' && NOW[k]) press[NOW[k]] = true; hold(k, true); if (b === undefined || mouseHeld[b] === undefined) setTimeout(() => hold(k, false), 90); else mouseHeld[b] = k;
}
let brake = 0; const playing = () => state === 'run' || state === 'count', fire = () => { if (!waiting) return; const w = waiting; waiting = null; clearTimeout(w.timer); if (playing()) mouseDo(w.k, w.b); };
canvas.addEventListener('mousedown', e => {
  if (touch || !playing() || mapOpen || (e.button !== 0 && e.button !== 2)) return; const b = e.button, n = b ? 'right' : 'left', now = performance.now(), twice = click.b === b && now - click.t < 320 && mice[n + '2'] !== 'none'; click = twice ? { b: -1, t: 0 } : { b, t: now };
  const k = mice[twice ? n + '2' : n]; mouseHeld[b] = null; if (b || twice) return mouseDo(k, b); if (k !== 'none') { fire(); waiting = { k, b, x: e.clientX, y: e.clientY, timer: setTimeout(fire, 90) }; }
});
addEventListener('mousemove', e => { if (waiting && Math.hypot(e.clientX - waiting.x, e.clientY - waiting.y) > 7) { clearTimeout(waiting.timer); waiting = null; click.b = -1; } });
addEventListener('mouseup', e => { fire(); const k = mouseHeld[e.button]; if (k) { delete mouseHeld[e.button]; setTimeout(() => { if (!Object.values(mouseHeld).includes(k)) hold(k, false); }, 50); } else delete mouseHeld[e.button]; });
// One notch of the wheel is one step. A trackpad sends many small moves, so they are added up, with a short rest after each step.
let turned = 0, turnT = 0, restT = 0; canvas.addEventListener('wheel', e => {
  e.preventDefault(); if (state !== 'run' && state !== 'count') return; const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1), way = d < 0 ? 'up' : 'down', k = mice[way]; if (e.ctrlKey || e.shiftKey || k === 'closer' || k === 'wider') return setZoom(zoomTo + (k === 'closer' ? -0.05 : k === 'wider' ? 0.05 : Math.sign(e.deltaY) * 0.05));
  if (now - turnT > 220 || Math.sign(d) !== Math.sign(turned)) { if (Math.sign(d) !== Math.sign(turned)) restT = 0; turned = 0; } turnT = now; if (now < restT) return; turned += d; if (Math.abs(turned) < 40) return; turned = 0; restT = now + 150; mouseDo(k);
}, { passive: false });
$('zoom').addEventListener('input', e => { setZoom(+e.target.value); }); $('zoom').addEventListener('change', e => e.target.blur());
$('zin').onclick = e => { setZoom(zoomTo - 0.1); e.currentTarget.blur(); }; $('zout').onclick = e => { setZoom(zoomTo + 0.1); e.currentTarget.blur(); };

// ---- full screen. The browser itself uses Esc to leave it, so leaving also pauses.
let wantFull = false; const fullWords = () => { $('full').textContent = $('pfull').textContent = T(fullNow() ? 'Leave full screen' : 'Full screen'); };
async function fullscreen() {
  try { if (fullNow()) { wantFull = fill = false; await leaveFull(); } else { if (touch) await goFull(); else await (PAGE.requestFullscreen || PAGE.webkitRequestFullscreen).call(PAGE); wantFull = fill = true; } }
  catch { note(T(touch ? 'For full screen, open the game in Chrome' : 'This window does not allow full screen. Open the game in its own browser tab and try again.'), 5); }
}
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { const on = !!fullNow(); fullWords(); document.body.classList.toggle('full', on); if (!on && wantFull && (state === 'run' || state === 'count')) pause(); wantFull = on; });
$('pfull').onclick = e => { fullscreen(); e.currentTarget.blur(); };
$('full').onclick = e => { fullscreen(); e.currentTarget.blur(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'run' || state === 'count')) pause(); });
addEventListener('blur', () => { drop(); });

// ---- files: a screenshot, and a save file with settings and progress
let noteT = 0; function note(text, sec = 4) { $('note').textContent = text; $('note').hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { $('note').hidden = true; }, sec * 1000); }
// On claude.ai a page may only save through the page's download permission; the copy of the game on a computer uses an ordinary download.
let files = null; const filesReady = window.claude?.use ? claude.use('downloads').then(d => { files = d; }).catch(() => {}) : Promise.resolve(); const plainSave = { async save({ filename, data }) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data])); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 9000); return { status: 'saved' }; } };
let saving = false;
async function keepFile(filename, data, done) { // call this straight from a click or a key
  if (saving) return; const to = files || (window.claude?.use ? null : plainSave); if (!to) { note(T('This view cannot save files. Open the game on claude.ai in a browser and try again.'), 6); return; }
  saving = true; const slow = setTimeout(() => { if (state === 'run' || state === 'count') pause(); if (fullNow()) leaveFull().catch(() => {}); note(T('Confirm the download to save the file.'), 8); }, 900); // a question from the browser may be waiting behind the full screen
  try { await to.save({ filename, data }); note(T(done)); }
  catch (e) { note(T({ declined: 'The file was not saved.', rate_limited: 'Please wait a moment, then try again.', host_unavailable: 'This app cannot save files. Open the game in Chrome to save it.' }[e?.code] || 'The file could not be saved here. Open the game on claude.ai in a browser and try again.'), 6); }
  finally { clearTimeout(slow); saving = false; }
}
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`; };
const whoRuns = id => called() ? L`${raw(called())} on ${ANIMALS[id].name}` : T(ANIMALS[id].name), levelWords = () => L`Level ${lv + 1}, ${MODES[hard].name}`;
function snapshot() { // the picture itself, with a line below it that says what was going on
  if (!mapOpen) draw(0); const src = mapOpen ? $('land') : canvas, fit = Math.min(1, 1600 / src.width), W = Math.round(src.width * fit), H = Math.round(src.height * fit), bar = Math.round(Math.max(34, H * 0.065)), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H + bar; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H); // small files can be saved without a question from claude.ai
  g.fillStyle = '#1d2a18'; g.fillRect(0, H, W, bar); g.fillStyle = '#fbf4e2'; g.textBaseline = 'middle'; const f = n => { g.font = `700 ${n}px 'Alegreya Sans',Cairo,system-ui,sans-serif`; }, playing = !['choose', 'story'].includes(state === 'settings' ? before : state), who = whoRuns(chosen);
  const text = [T('Summit Run'), who, levelWords(), ...(playing ? [...(race.practice ? [] : [L`${NTH[race.player.done ? race.finished.indexOf(race.player.id) + 1 : race.place()]} place`]), time(race.time), L`${race.earned} points`] : [])].join('   '); let n = bar * 0.56; f(n); const wide = g.measureText(text).width; if (wide > W * 0.96) f(n *= W * 0.96 / wide); g.direction = rtl() ? 'rtl' : 'ltr'; g.textAlign = rtl() ? 'right' : 'left'; g.fillText(text, W * (rtl() ? 0.98 : 0.02), H + bar / 2);
  return cv;
}
function screenshot() { const b = atob(snapshot().toDataURL('image/jpeg', 0.85).split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); keepFile(`summit-run-${stamp()}.jpg`, a, 'Screenshot saved.'); }
for (const b of document.querySelectorAll('.shot')) b.onclick = e => { e.currentTarget.blur(); screenshot(); };
const saveText = () => JSON.stringify({ game: 'Summit Run', version: 2, saved: new Date().toISOString(), settings: { language: language(), keys: bind, mouse: mice, controls: preset, theme: look, volume, level: lv + 1, difficulty: hard }, progress: { stars: best, bestTimes: times, storySeen: seen }, rider: { kind: kid.kind, name: kid.name, skin: kid.skin, hair: kid.hair } }, null, 2);
$('savefile').onclick = () => keepFile(`summit-run-save-${stamp()}.json`, saveText(), 'Your save file is ready. Keep it somewhere safe.');
// Check everything in a file before anything changes. Returns a clean copy, or throws a message for the player.
const KEYOK = /^([a-z]|Arrow\w+|Digit\d|Numpad\d|Shift\w+|Space|Enter|Semicolon|Quote|Comma|Period|Slash|Backslash|Bracket\w+|Backquote)$/;
function readSave(text) {
  const wrong = 'This is not a Summit Run save file. Nothing was changed.', hurt = 'This save file is damaged. Nothing was changed.', obj = o => o !== null && typeof o === 'object' && !Array.isArray(o), own = (o, k) => Object.hasOwn(o, k); let d; try { d = JSON.parse(text); } catch { throw text.includes('"Summit Run"') ? hurt : wrong; }
  if (!obj(d) || d.game !== 'Summit Run') throw wrong; if (![1, 2].includes(d.version)) throw 'This save file comes from a newer version of the game. Reload the page and try again.'; const { settings: S, progress: P, rider: R } = d; if (!obj(S) || !obj(P) || !obj(R) || !obj(S.keys) || !obj(S.volume) || !obj(P.stars) || !obj(P.bestTimes) || !obj(P.storySeen)) throw hurt;
  const need = c => { if (!c) throw hurt; }, keys = {}; for (const [k] of ACTIONS) if (own(S.keys, k)) { need(typeof S.keys[k] === 'string' && KEYOK.test(S.keys[k])); keys[k] = S.keys[k]; } need(new Set(Object.values(keys)).size === Object.keys(keys).length);
  if (S.mouse !== undefined) need(obj(S.mouse) && CLICKS.every(([c]) => own(S.mouse, c) && typeof S.mouse[c] === 'string' && own(DOES, S.mouse[c])));
  need(own(THEMES, S.theme) && own(MODES, S.difficulty) && Number.isInteger(S.level) && S.level >= 1 && S.level <= LEVELS.length && typeof S.volume.on === 'boolean' && (S.language === undefined || typeof S.language === 'string') && [S.volume.back, S.volume.fx, S.volume.all ?? 0.8, S.volume.voice ?? 0.9].every(v => typeof v === 'number' && v >= 0 && v <= 1) && (S.volume.speed === undefined || (S.volume.speed >= SPEEDS.min && S.volume.speed <= SPEEDS.max)));
  const grid = (o, ok) => { const out = {}; for (const m in MODES) if (own(o, m)) { need(obj(o[m])); out[m] = {}; for (let i = 0; i < LEVELS.length; i++) if (own(o[m], i)) { need(ok(o[m][i])); out[m][i] = o[m][i]; } } return out; }, stars = grid(P.stars, v => Number.isInteger(v) && v >= 0 && v <= 3), timed = grid(P.bestTimes, v => typeof v === 'number' && v > 0 && v < 36000), bestTimes = d.version === 1 ? {} : timed; // in version 1 the races were shorter
  need(['none', 'boy', 'girl'].includes(R.kind) && typeof R.name === 'string' && okHex(R.skin) && okHex(R.hair)); return { keys, mouse: S.mouse && cleanMouse(S.mouse), controls: ['mouse', 'keyboard', 'custom'].includes(S.controls) ? S.controls : undefined, look: S.theme, volume: { on: S.volume.on, all: S.volume.all ?? 0.8, back: S.volume.back, fx: S.volume.fx, voice: S.volume.voice ?? 0.9, speed: S.volume.speed ?? 1 }, lang: own(LANGS, S.language) ? S.language : undefined, level: S.level - 1, hard: S.difficulty, stars, times: bestTimes, seen: Object.keys(P.storySeen).filter(k => Object.hasOwn(HOME, k) || ['final', 'beyond', 'crown'].includes(k)), rider: { kind: R.kind, name: R.name.slice(0, 14), skin: R.skin, hair: R.hair } };
}
function useSave(d) { // settings come from the file; of the levels won the better result of the two is kept
  Object.assign(bind, d.keys); for (const [k, , c] of ACTIONS) if (!d.keys[k]) bind[k] = c; newcomers(d.keys); if (new Set(Object.values(bind)).size < ACTIONS.length) for (const [k, , c] of ACTIONS) bind[k] = c; if (usual(bind) && ['mouse', 'keyboard'].includes(d.controls)) usePreset(d.controls); else if (usual(bind) && !d.mouse) usePreset('mouse'); else { if (d.mouse) Object.assign(mice, d.mouse); keepOwn(); } Object.assign(volume, d.volume); Object.assign(kid, d.rider);
  for (const m in d.stars) for (const i in d.stars[m]) (best[m] ||= {})[i] = Math.max(best[m][i] || 0, d.stars[m][i]); for (const m in d.times) for (const i in d.times[m]) (times[m] ||= {})[i] = Math.min(times[m][i] || 1e9, d.times[m][i]); for (const k of d.seen) seen[k] = 1;
  $('kidname').value = kid.name; useKeys(); useLook(d.look); volumes(); if (before === 'choose') useLevel(d.level, d.hard); useRider(); if (d.lang) useLanguage(d.lang); store();
}
$('loadfile').onclick = () => $('savepick').click();
$('savepick').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 1e6) throw 'This is not a Summit Run save file. Nothing was changed.'; const d = readSave(await f.text()); useSave(d); const n = Object.values(best).reduce((a, m) => a + Object.keys(m).length, 0); $('setnote').textContent = (n === 1 ? L`Loaded. 1 level won.` : L`Loaded. ${n} levels won.`) + forgets(); } catch (x) { $('setnote').textContent = T(typeof x === 'string' ? x : 'This file could not be read. Nothing was changed.'); } };

// ---- screens
function show(name) { mine.stop(); for (const s of ['choose', 'rider', 'mine', 'pause', 'done', 'settings', 'chart', 'story']) $(s).hidden = s !== name; document.body.classList.toggle('playing', !name); sound.hold(name === 'pause' || name === 'chart'); if (name) $(name).querySelector('.main')?.focus({ preventScroll: true }); }
function pause() { voice.stop(); state = 'pause'; drop(); show('pause'); $('ptime').textContent = time(race.time); }
// ---- the course map. The race waits while it is open.
const chart = makeChart($('land')); let mapOpen = false, mapFrom = 'run';
function openMap() { if (state !== 'run' && state !== 'count' && state !== 'pause') return; mapFrom = state; pause(); mapOpen = true; show('chart'); $('cname').textContent = L`Level ${lv + 1}, ${race.level.name}`; chart.whole(); chart.draw(race, TONES); }
function closeMap() { mapOpen = false; if (mapFrom === 'pause') show('pause'); else resume(); }
{ const cv = $('land'), on = new Map(); let wide = 0; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, apart = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointerdown', e => { on.set(e.pointerId, at(e)); try { cv.setPointerCapture(e.pointerId); } catch {} if (on.size === 2) wide = apart(); });
  cv.addEventListener('pointermove', e => { const was = on.get(e.pointerId); if (!was) return; const q = at(e); on.set(e.pointerId, q); if (on.size === 1) chart.pan(q[0] - was[0], q[1] - was[1]); else { const n = apart(), [a, b] = [...on.values()]; chart.zoom(n / wide, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); wide = n; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => on.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); chart.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.003), ...at(e)); }, { passive: false }); }
$('mapb').onclick = $('pmap').onclick = openMap; $('cclose').onclick = closeMap; $('cin').onclick = () => chart.zoom(1.6); $('cout').onclick = () => chart.zoom(1 / 1.6); $('call').onclick = () => chart.whole(); $('cme').onclick = () => chart.find(race);
function resume() { ticks = 4; show(null); canvas.focus(); state = 'count'; countdown = 3; }
function start(id, seed, how = mode, level = lv, diff = hard) { // every start is a new round with its own course
  chosen = id; mode = how; lv = level; hard = diff; const lvl = LEVELS[lv], roster = left && left.who === id && left.level === lv && left.hard === hard ? left.ids : undefined; race = new Race(id, { practice: mode === 'practice', trials: !window.SummitRun?.plain, emit: heard, seed, level: lvl, mode: MODES[hard], roster }); $('field').textContent = race.all.length; $('lname').textContent = levelWords(); ticks = 4; document.body.classList.toggle('racing', mode === 'race'); lineUp(); if (world.place === C.scene) lay(); else travel(); world.setTheme(sceneLook(), lvl); clearBubbles(); nameMove(); swoosh.visible = false; tips = {}; hints = HINTS(); Object.assign(cheers, { at: {}, any: -99, place: 0, run: 0, still: 0 }); dark = 0; held.clear(); press = {}; setSprint(false); yaw = tilt = 0;
  dress(id); for (const k in pets) if (k !== id) { letGo(pets[k]); delete pets[k]; } follow(1); show(null); canvas.focus(); state = 'count'; countdown = 3; $('who').textContent = whoRuns(id); { const t = L`Level ${lv + 1}: ${lvl.name}`; say(T(lvl.news), 5.5, t, line(`level-${lv + 1}`, t)); }
}
// ---- choosing a level and how hard it is
let ticks = 0;
$('modes').innerHTML = Object.entries(MODES).map(([k, m]) => `<button id="mode-${k}"></button>`).join(''); $('levels').innerHTML = LEVELS.map((l, i) => `<button class="level" id="level-${i + 1}"><b>${i + 1}</b><small></small></button>`).join('');
function useLevel(i, h = hard) {
  lv = i; hard = h; race = new Race(chosen, { practice: true, trials: false, emit: heard, level: LEVELS[lv], mode: MODES[hard] }); lineUp(); travel(); world.setTheme(sceneLook(), race.level); levelTexts();
}
function levelTexts() {
  const l = LEVELS[lv], k = MODES[hard].lives;
  for (const k in MODES) { $('mode-' + k).textContent = T(MODES[k].name); $('mode-' + k).setAttribute('aria-pressed', k === hard); } LEVELS.forEach((l, n) => { const b = $('level-' + (n + 1)), s = best[hard]?.[n]; b.setAttribute('aria-pressed', n === lv); b.title = T(l.name); b.setAttribute('aria-label', s === undefined ? L`Level ${n + 1}, ${l.name}` : L`Level ${n + 1}, ${l.name}, passed with ${s} stars`); b.lastChild.textContent = s === undefined ? '' : '\u2605'.repeat(s) || '\u2713'; });
  $('shape').innerHTML = icon(l.track, 52); const shape = low(T(TRACKS[l.track].name)); $('lnews').textContent = `${lv + 1}. ${T(l.name)}. ${T(l.news)}. ${TRACKS[l.track].loop ? L`Track: ${shape}, three laps.` : L`Track: ${shape}.`} ${l.rivals === 1 ? L`${k} lives, 1 rival.` : L`${k} lives, ${l.rivals} rivals.`}${times[hard]?.[lv] ? ' ' + L`Your best time is ${time(times[hard][lv])}.` : ''}`;
}
for (const k in MODES) $('mode-' + k).onclick = () => { useLevel(lv, k); store(); }; LEVELS.forEach((l, i) => $('level-' + (i + 1)).onclick = () => { useLevel(i); store(); });
// ---- the story: a scene before each new place, one before the last race and one at the end
const story = makeStory({ scene, camera, get: () => ({ race, world }), model: rival, own: id => { dress(id); return pet; }, hush() { if (pet) pet.root.visible = false; for (const k in crowd) { crowd[k].root.visible = false; crowd[k].tag.hidden = true; } swoosh.visible = false; } });
const HOME = { forest: 0, lake: 2, cliffs: 4, snow: 6, summit: 8 }, sky = s => ({ ...LEVELS[0], scene: undefined, snow: s.snow || 0, look: s.look });
story.setup = (place, s) => { race = new Race(chosen, { practice: true, trials: false, seed: 11, emit: heard, level: { ...sky(s), scene: place } }); race.items = []; runners = []; if (world.place === C.scene) lay(); else travel(); story.dress(s); };
story.dress = s => { race.level = { ...sky(s), scene: C.scene }; world.setTheme(s.look, race.level); };
story.sound = type => sound.play(type === 'win' ? 'missionEnd' : type, type === 'win' ? { state: 'won' } : { ...race.player }, race, race.level);
story.onshot = q => { $('tsay').textContent = q.say || ''; $('twho').textContent = q.who || ''; $('twho').hidden = !q.who; $('tnext').textContent = story.shot === story.count - 1 ? T(after || 'Go on') : T('Next'); $('tnum').textContent = L`${story.shot + 1} of ${story.count}`; if (q.lines) speak(q.lines.map(l => ({ id: l, text: T(l), who: q.voice })), true); };
story.speaking = () => voice.busy; // the picture waits until the voice has finished
const chapter = (i, any) => i === STORY - 1 ? 'final' : i >= STORY ? i === STORY || any ? 'beyond' : null : any || i % 2 === 0 ? LEVELS[i].scene : null; let after = '';
function cast() { // who is still running, and who went out last
  const all = new Race(chosen, { practice: false, level: { ...LEVELS[0], scene: C.scene }, seed: 1 }).rivals.map(r => r.id), fair = all.filter(i => i !== 'brakk'), order = ['dash', ...fair.filter(i => i !== 'dash')], gone = left && left.who === chosen && left.ids ? fair.filter(i => !left.ids.includes(i)) : order.slice(0, Math.floor(lv / 2)); if (left?.out && gone.includes(left.out)) gone.push(...gone.splice(gone.indexOf(left.out), 1));
  return { me: chosen, rivals: all, friends: gone, left: fair.filter(i => !gone.includes(i)) };
}
// The voice knows its lines by their English text, so the scenes are built in English too.
function tell(name, then, label = '') {
  const now = language(), all = () => [].concat(name).flatMap(n => scenes(who)[n]), who = cast(); setLanguage('en'); const english = all(); setLanguage(now); const list = all(); list.forEach((q, i) => { q.lines = q.aloud || [english[i].say]; }); after = label; clearBubbles(); $('msg').classList.remove('on'); sayT = 0; drop(); for (const i of ['ahead', 'mission', 'under', 'air', 'gust']) $(i).hidden = true; show('story'); state = 'story'; document.body.classList.add('telling'); canvas.focus({ preventScroll: true });
  story.play(list, chosen, () => { document.body.classList.remove('telling'); fade(0); voice.stop(); for (const n of [].concat(name)) seen[n] = 1; store(); then(); });
}
function begin(level) { const c = chapter(level); lv = level; if (c && !seen[c]) tell(c, () => start(chosen, undefined, 'race', level), 'Race'); else start(chosen, undefined, 'race', level); }
$('tnext').onclick = e => { e.currentTarget.blur(); story.next(); }; $('tskip').onclick = () => story.skip();
const EATS = { berry: 'berries', egg: 'eggs', fish: 'fish', meat: 'meat', grass: 'grass', leaves: 'leaves', apple: 'apples', carrot: 'carrots', banana: 'bananas', melon: 'melons' };
$('cards').innerHTML = PLAYABLE.map(id => `<button class="card" id="pick-${id}"><b></b><span></span></button>`).join('');
// ---- choosing the rider
const chips = (id, list, key) => { $(id).innerHTML = list.map((c, i) => `<button class="chip" style="background:${c}"></button>`).join(''); [...$(id).children].forEach((b, i) => { b.onclick = () => { kid[key] = list[i]; useRider(); }; }); };
chips('skins', SKINS, 'skin'); chips('hairs', HAIRS, 'hair');
function useRider(keepIt = true) {
  mount(true); for (const k of ['none', 'boy', 'girl']) $('kid-' + k).setAttribute('aria-pressed', kid.kind === k); for (const [id, l, k] of [['skins', SKINS, 'skin'], ['hairs', HAIRS, 'hair']]) [...$(id).children].forEach((b, i) => { b.setAttribute('aria-pressed', kid[k] === l[i]); b.setAttribute('aria-label', k === 'skin' ? L`Skin colour ${i + 1}` : L`Hair colour ${i + 1}`); });
  $('kidmore').hidden = kid.kind === 'none'; $('skinrow').hidden = !!facePic; $('unphoto').hidden = !facePic; $('crop').hidden = !photo; $('ride').textContent = kid.kind === 'none' ? T('Add a rider') : L`Rider: ${raw(kid.name.trim() || T(kid.kind === 'boy' ? 'boy' : 'girl'))}`; if (keepIt) store();
}
function openRider() { $('namenote').textContent = ''; show('rider'); useRider(false); }
function closeRider() { if (photo) $('photonote').textContent = ''; photo = view = null; useRider(); show('choose'); }
$('ride').onclick = openRider; $('riderdone').onclick = closeRider; for (const k of ['none', 'boy', 'girl']) $('kid-' + k).onclick = () => { kid.kind = k; useRider(); };
$('kidname').value = kid.name; $('kidname').oninput = e => { kid.name = e.target.value; useRider(); }; $('kidname').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('sayname').onclick = () => { const n = riderName(); $('namenote').textContent = !kid.name.trim() && !n ? T('Type a name first.') : n ? '' : T('This device has no voice that can read the name. Record it with your own voice.'); if (n) { sound.wake(); speak(["Let's go fast!", n], true); } };
// The player's own recordings: the name of the rider, and the cheers of OWN in each language.
let mineFrom = 'rider', mineLang = 'en', taking = null; // taking: the key that is being recorded
function openMine() { mineFrom = $('rider').hidden ? 'settings' : 'rider'; mineLang = language(); $('minenote').textContent = ''; $('minepick').hidden = true; show('mine'); takes(); mine.ready.then(takes); }
function closeMine() { voice.stop(); show(mineFrom); if (mineFrom === 'rider') useRider(false); }
function takeRow(key, text, lang) {
  const row = document.createElement('div'), label = document.createElement('span'), clip = mine.get(key), kept = clip && (key !== 'name' || clip.name === kid.name.trim()); row.className = 'take'; label.textContent = text; label.dir = 'auto'; if (lang) label.lang = lang; row.append(label);
  const add = (name, f, off) => { const b = document.createElement('button'); b.textContent = T(name); b.setAttribute('aria-label', `${T(name)}: ${text}`); b.onclick = f; b.disabled = !!off; row.append(b); return b; };
  const r = add(taking === key ? 'Stop' : 'Record', () => taking === key ? mine.stop() : take(key), taking && taking !== key); r.dataset.take = key; if (taking === key) r.className = 'live';
  if (kept) { add('Listen', () => { voice.stop(); sound.wake(); voice.play(mine.get(key)); }, taking); add('Delete', async () => { voice.stop(); await mine.drop(key); $('minenote').textContent = T('Deleted'); takes(); }, taking); } return row;
}
function takes() {
  const name = kid.name.trim(); $('takename').replaceChildren(...(kid.kind === 'none' ? [] : [takeRow('name', name || T('Name of your rider'))])); $('takes').replaceChildren(...OWN.map(l => takeRow(`${mineLang}/${l}`, mineLang === 'en' ? l : BOOKS[mineLang][l], mineLang)));
  for (const b of document.querySelectorAll('[data-mine]')) { b.setAttribute('aria-pressed', b.dataset.mine === mineLang); b.disabled = !!taking; }
}
async function keepClip(key, blob) { // blob: what the microphone or a file gave
  let clip = null; try { clip = await mine.read(blob); } catch { $('minenote').textContent = T('This file cannot be played. Choose another one.'); return; }
  if (!clip) { $('minenote').textContent = T('No voice was heard. Try again, closer to the microphone.'); return; }
  if (key === 'name') clip.name = kid.name.trim(); await mine.put(key, clip); $('minenote').textContent = T(mine.kept ? 'Saved' : 'Saved until you close the game. This browser keeps no recordings.'); sound.wake(); voice.play(clip);
}
let wanted = null; // wanted: the key that a chosen file is for
async function take(key) {
  voice.stop(); taking = wanted = key; $('minenote').textContent = ''; $('minepick').hidden = true; takes(); sound.hold(true); let blob = null;
  try { blob = await mine.record(() => { $('minenote').textContent = T('Speak now, then press Stop.'); }); }
  catch (e) { $('minenote').textContent = T(/^NotAllowed/.test(e?.name) ? 'The microphone is not allowed here. If you have just allowed it, press Record again. Or choose a sound file.' : 'No microphone was found. You can choose a sound file.'); $('minepick').hidden = false; }
  sound.hold(false); taking = null; if (blob && !$('mine').hidden) await keepClip(key, blob); takes(); if (!$('mine').hidden) document.querySelector(`[data-take="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}
for (const b of document.querySelectorAll('.tomine')) b.onclick = openMine; $('minedone').onclick = closeMine; for (const b of document.querySelectorAll('[data-mine]')) b.onclick = () => { mineLang = b.dataset.mine; $('minenote').textContent = ''; $('minepick').hidden = true; takes(); };
$('minepick').onclick = () => $('minefile').click(); $('minefile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f && wanted) { await keepClip(wanted, f); takes(); } };
$('pickphoto').onclick = () => $('photofile').click(); $('takephoto').onclick = () => $('photocam').click();
for (const id of ['photofile', 'photocam']) $(id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('photonote').textContent = T('Drawing the face'); try { photo = await readPhoto(f); } catch { photo = null; $('photonote').textContent = T('This picture could not be opened. Try a JPG or PNG photo.'); $('crop').hidden = true; return; } view = guess(photo); $('photonote').textContent = T('Drag and zoom until the face fills the oval.'); redraw(); $('crop').scrollIntoView({ block: 'end' }); };
$('unphoto').onclick = () => { photo = view = facePic = null; kid.face = kid.tone = ''; $('photonote').textContent = T('The photo and its cartoon face are removed.'); useRider(); };
let drawing = 0; const redraw = () => { drawing ||= requestAnimationFrame(() => { drawing = 0; if (!photo) return; showCrop(); const c = cartoon(photo, view); facePic = c.face; kid.tone = c.tone; kid.face = c.face.toDataURL('image/webp', 0.9); useRider(); }); };
function showCrop() { const cv = $('cropper'), g = cv.getContext('2d'), n = cv.width, k = n / view.size; g.fillStyle = '#10160c'; g.fillRect(0, 0, n, n); g.drawImage(photo, n / 2 - view.x * k, n / 2 - view.y * k, photo.width * k, photo.height * k); g.fillStyle = 'rgba(10,16,8,.55)'; g.beginPath(); g.rect(0, 0, n, n); g.moveTo(n * 0.88, n / 2); g.ellipse(n / 2, n / 2, n * 0.38, n * 0.47, 0, 0, 7, true); g.fill('evenodd'); g.strokeStyle = '#ffc65c'; g.lineWidth = 5; g.beginPath(); g.ellipse(n / 2, n / 2, n * 0.38, n * 0.47, 0, 0, 7); g.stroke(); }
function frameFace(dx, dy, f = 1) { const most = Math.max(photo.width, photo.height) * 1.3; view.size = Math.max(40, Math.min(most, view.size / f)); const m = view.size / $('cropper').clientWidth; view.x = Math.max(0, Math.min(photo.width, view.x - dx * m)); view.y = Math.max(0, Math.min(photo.height, view.y - dy * m)); redraw(); }
{ const cv = $('cropper'), on = new Map(); let wide = 0; const apart = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  cv.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} if (on.size === 2) wide = apart(); });
  cv.addEventListener('pointermove', e => { const was = on.get(e.pointerId); if (!was || !photo) return; on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 1) frameFace(e.clientX - was[0], e.clientY - was[1]); else { const n = apart(); frameFace(0, 0, n / wide); wide = n; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => on.delete(e.pointerId)); cv.addEventListener('wheel', e => { e.preventDefault(); if (photo) frameFace(0, 0, Math.exp(-e.deltaY * 0.0015)); }, { passive: false }); }
$('facein').onclick = () => photo && frameFace(0, 0, 1.12); $('faceout').onclick = () => photo && frameFace(0, 0, 1 / 1.12); $('cropdone').onclick = () => { photo = view = null; $('photonote').textContent = ''; useRider(); };
if (kid.face) { const i = new Image(); i.onload = () => { if (facePic || !kid.face) return; facePic = i; useRider(false); }; i.onerror = () => { kid.face = kid.tone = ''; }; i.src = kid.face; }
// the rider's name and face, over the head at the start of a race
const badge = document.createElement('div'); badge.className = 'tag mine'; badge.hidden = true; badge.append(document.createElement('canvas'), document.createElement('span')); badge.lastChild.dir = 'auto'; $('tags').append(badge); let badgeOf = '';
function portrait(cv) { cv.width = cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = kid.hair; g.beginPath(); g.arc(48, 48, 48, 0, 7); g.fill(); g.save(); g.beginPath(); g.ellipse(48, 54, 37, 42, 0, 0, 7); g.clip(); g.drawImage(picture, 4, 4, 88, 96); g.restore(); }
function drawBadge() { const on = !!called() && !!pet.rider && (state === 'count' || (state === 'run' && race.time < 4)); badge.hidden = !on; if (!on) { badgeOf = ''; return; } if (badgeOf !== riderOf + kid.name) { badgeOf = riderOf + kid.name; portrait(badge.firstChild); badge.lastChild.textContent = called(); } tv.copy(at); tv.y += tall() + 0.3; tv.project(camera); badge.style.transform = `translate(-50%,-100%) translate(${((tv.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tv.y) / 2 * innerHeight).toFixed(1)}px)`; }
function pick(id) { chosen = id; dress(id); for (const q of PLAYABLE) $('pick-' + q).setAttribute('aria-pressed', q === id); aboutPet(); }
function aboutPet() { const A = ANIMALS[chosen], M = MOVES[A.kind]; $('go').textContent = L`Race as ${A.name}`; $('about').textContent = `${T(A.strength)}. ${L`Eats ${EATS[A.food[0]]} and ${EATS[A.food[1]]}.`} ${L`Special move: ${low(T(M.name))}, ${M.what}.`}`; }
for (const id of PLAYABLE) $('pick-' + id).onclick = () => pick(id);
$('go').onclick = () => { fillScreen(); begin(lv); }; $('tale').onclick = () => tell(chapter(lv, true), () => { state = 'choose'; useLevel(lv); dress(chosen); show('choose'); }); $('practice').onclick = () => { fillScreen(); start(chosen, undefined, 'practice'); };
$('restart').onclick = () => start(chosen); $('again').onclick = () => mode === 'race' ? begin(nextUp) : start(chosen, undefined, mode, nextUp); $('replay').onclick = () => start(chosen);
let nextUp = 0;
$('resume').onclick = () => { fillScreen(); resume(); };
for (const b of ['swap', 'swap2']) $(b).onclick = () => { state = 'choose'; useLevel(lv); clearBubbles(); dress(chosen); show('choose'); };
$('pauseb').onclick = () => { if (state === 'run' || state === 'count') pause(); };
const time = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
// Points float up in a bubble above the animal and are gone after three seconds.
const bubbles = []; const bv = V();
function bubble(pts) { const e = document.createElement('div'); e.className = pts > 10 ? 'bubble rich' : pts < 0 ? 'bubble minus' : 'bubble'; e.textContent = pts < 0 ? '\u2212' + -pts : '+' + pts; $('bubbles').append(e); const n = bubbles.length ? (bubbles.at(-1).n + 1) % 4 : 0; bubbles.push({ e, t: 0, n }); }
function clearBubbles() { for (const b of bubbles.splice(0)) b.e.remove(); }
function floatBubbles() { for (const b of bubbles) { const k = b.t / 3; bv.copy(at); bv.y += tall() + 0.35; bend(bv); bv.project(camera); const x = (bv.x + 1) / 2 * innerWidth + [-46, 46, -84, 84][b.n] * (0.5 + k * 0.6) + Math.sin(b.t * 3 + b.n) * 7, y = (1 - bv.y) / 2 * innerHeight - k * innerHeight * 0.26; b.e.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${Math.min(1, 0.4 + b.t * 4).toFixed(2)})`; b.e.style.opacity = Math.min(1, (3 - b.t) * 1.6); } }
// A bright arc shows where the tail swings.
const swoosh = new THREE.Mesh(new THREE.RingGeometry(0.8, 2.3, 28, 1, 0, Math.PI * 0.75).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, dir: { value: 1 } }, vertexShader: 'varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; varying vec3 q; void main(){ float r=length(q.xz),a=atan(-q.z,q.x)/2.356; float band=smoothstep(.8,1.9,r)*(1.-smoothstep(2.1,2.3,r)); float tail=smoothstep(k-.75,k,a)*(1.-step(k,a)); gl_FragColor=vec4(1.,.93,.70,band*tail*.75*(1.-smoothstep(.8,1.3,k))); }' }));
swoosh.visible = false; swoosh.renderOrder = 3; scene.add(swoosh); let swT = 0, swDir = 1;
function sweep(dt) { if (!swoosh.visible) return; swT += dt; swoosh.material.uniforms.k.value = swT / 0.3; swoosh.position.copy(at); swoosh.position.y += 0.55; swoosh.rotation.y = pet.yaw + Math.PI / 2; swoosh.scale.set(1, 1, 1); swoosh.scale.z = swDir; if (swT > 0.42) swoosh.visible = false; }
let sayT = 0; function say(text, sec = 2.6, brief = text, aloud = null, important = false) { if (aloud) speak(aloud, important); $('msg').textContent = words(touch ? brief : text); $('msg').classList.add('on'); sayT = touch ? Math.min(2, sec) : sec; } // brief: a few words for the small screen of a phone
const JOB = { acorns: 'Jump for 5 acorns', chick: 'Lead the chick home', pearls: 'Dive for 3 pearls', turtle: 'Kick the 3 weeds', bell: 'Ring the bell', egg: 'Carry the egg up', lanterns: 'Light 3 lanterns', flags: 'Slide through 6 flags', snares: 'Kick 3 traps', eagle: 'Wake the eagle' };
// What the dangers after the summit say when they hit: long, short, and aloud.
const BASH = { pend: ['The swinging log hit you and cost 20 points. Pass when it has just gone by', 'Log: \u221220 points', 'The log hit you!'], twist: ['The whirlwind threw you up and cost 20 points. Run around it', 'Whirlwind: \u221220 points', 'Whirlwind!'], bolt: ['The lightning fire cost 20 points. Go around it, or jump over it', 'Lightning: \u221220 points', 'Lightning!'] };
const FAIL = { time: ['Time is up', 'Time is up'], around: ['You went around it', 'You went around'], roof: ['The roof came down', 'The roof came down'], missed: ['You did not finish it', 'Not finished'], rocks: ['Too many rocks', 'Too many rocks'], fell: ['You fell off', 'You fell off'], canyon: ['You fell short and climbed out', 'Too short!'], herd: ['The herd ran over you', 'The herd got you'], woke: ['The guards woke up', 'They woke up!'], gone: ['The thief got away', 'The thief got away'], logs: ['You touched too many logs', 'Too many touched'] };
const OUCH = [[/trap/i, 'Trap'], [/kicked you/i, 'Kicked'], [/fire/i, 'Fire'], [/hole/i, 'Hole'], [/avalanche|snow/i, 'Avalanche'], [/branch/i, 'Branch'], [/root/i, 'Roots'], [/log/i, 'Log'], [/rock/i, 'Rock'], [/stump/i, 'Stump'], [/pike/i, 'Pike'], [/\bair\b/i, 'No air'], [/fell/i, 'You fell']], ouch = why => (OUCH.find(([r]) => r.test(why.split('.')[0])) || [0, 'Ouch'])[1];

// ---- what happened in the race
function heard(type, d) {
  if (!world || (d?.isPlayer === false && d.part !== race.part && type !== 'finish')) return;
  const p = race.player, w = (a = p) => C.toWorld(a.s, a.u, a.y, V()), white = race.level.snow; sound.play(type, d, race, race.level);
  if (type === 'side') { const [what, dust] = SIDE_WORDS[d.it.look]; world.bits.burst(C.toWorld(d.it.s, d.it.u, C.ground(d.it.s, d.it.u) + 0.6, V()), dust, 18, 4.5); shake = 0.25; world.hit(d.it); if (d.cost) bubble(-d.cost); if (!tips['side-' + d.it.look]) { tips['side-' + d.it.look] = 1; say(L`${what} at the side of the path: ${d.cost} points lost`, 2.2, L`${what}: \u2212${d.cost} points`, what + '!'); } }
  if (type === 'plant') { world.bits.burst(C.toWorld(d.it.s, d.it.u, C.ground(d.it.s, d.it.u) + 0.4, V()), d.it.type === 'thorn' ? '#5f8f3c' : '#e8d9c0', 16, 3.5); if (d.cost) bubble(-d.cost); }
  if (type === 'knock') { world.bits.burst(C.toWorld(d.it.s, d.it.u, C.ground(d.it.s, d.it.u) + 0.6, V()), d.it.type === 'ball' || (d.it.type === 'roll' && !d.it.hot) ? '#ffffff' : d.it.type === 'roll' ? '#ff8a2a' : '#8a6a45', 30, 5); shake = 0.35; if (d.cost) bubble(-d.cost); const how = d.it.type === 'fall' ? 'Go around the red circle' : 'Move out of its way'; say(L`That cost ${d.cost} points. ${how}`, 2.4, L`\u2212${d.cost} points`, how); }
  if (type === 'bolt' && !tips.bolt) { tips.bolt = 1; say(T('Lightning aims at you. Leave the bright circle at once'), 3, T('Lightning! Move aside'), 'Lightning! Move aside'); }
  if (type === 'strike') { world.strike(); world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 0.4, V()), '#e6f2ff', 34, 8); shake = Math.max(shake, 0.35); }
  if (type === 'bash') { const [long, brief, aloud] = BASH[d.it.type]; world.bits.burst(w(), d.it.type === 'twist' ? '#ffffff' : d.it.type === 'bolt' ? '#ff8a2a' : '#a07a50', 36, 6); shake = 0.5; bubble(-d.cost); say(T(long), 2.8, T(brief), aloud); }
  if (type === 'gush') { world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 0.5, V()), '#e4f6ff', 14, 6); if (Math.abs(d.s - p.s) < 9) shake = Math.max(shake, 0.12); }
  if (type === 'soak') { world.bits.burst(w(), '#dff4ff', 40, 7); shake = 0.4; bubble(-d.cost); say(L`The fountain cost ${d.cost} points. Pass when it is still, or go around`, 2.6, L`Fountain: \u2212${d.cost} points`, 'Fountain!'); }
  if (type === 'cracking') { world.bits.burst(w(), '#eaf8ff', 12, 3); if (!tips.cracking) { tips.cracking = 1; say(T('The ice is cracking. Get off it, fast!'), 2, T('It cracks! Run!'), 'It cracks! Run!'); } }
  if (type === 'icebreak') { world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 0.4, V()), '#d5efff', 30, 5); if (Math.abs(d.s - p.s) < 12) shake = Math.max(shake, 0.3); }
  if (type === 'dunk') { world.bits.burst(w(), '#bfe4f5', 36, 6); shake = 0.45; bubble(-d.cost); say(L`You fell through the ice. It cost ${d.cost} points. Sprint or jump over it`, 2.8, L`Cold water: \u2212${d.cost} points`, 'Cold water!'); }
  if (type === 'burn') { world.hit(d.it); world.bits.burst(w(), '#ff8a2a', 34, 5); shake = 0.45; bubble(-d.cost); say(d.it.type === 'ring' ? L`The fire cost ${d.cost} points. Go through the hoop, a jump is not high enough` : L`The fire cost ${d.cost} points. Slide under it with {slide}, a jump is not high enough`, 3, L`Fire: \u2212${d.cost} points`, 'Fire!'); }
  if (type === 'debt') { const n = p.lives; say(`${T('50 points lost, so you lose a life')}. ${lifeLeft(n)}`, 4, lifeLeft(n), ['You lose a life', livesAloud(n)], true); pulse(); shake = 0.8; const a = $('alert'); a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); }
  if (type === 'rolling' && !tips.rolling) { tips.rolling = 1; const s = d.hot ? 'Fireball! Move aside' : 'Snowball! Move aside'; say(T(d.hot ? 'A ball of fire is rolling at you. Move to the side' : 'A snowball is rolling at you. Move to the side'), 3.2, T(s), s); }
  if (type === 'power') { const m = MOVES[p.kind]; world.bits.burst(w(), '#c79bff', 22, 5); if (p.kind === 'elephant' || p.kind === 'lion') shake = 0.45; if (!tips.power) { tips.power = 1; say(L`${m.name}! It takes ${PRICE} energy`, 2.6, L`${m.name}!`, line('move-' + p.kind, L`${m.name}!`)); } }
  if (type === 'weary') { const s = d.why === 'rock' ? 'Nothing to bounce off' : 'Not enough energy'; say(d.why === 'rock' ? T('Nothing here to bounce off. Get close to a rock, a log or a tree') : L`The ${low(T(MOVES[p.kind].name))} needs ${PRICE} energy. Rest a little or eat`, 2.4, T(s), s); }
  if (type === 'rivalMove') { world.bits.burst(w(d), '#c79bff', 14, 4); if (Math.abs(d.s - p.s) < 30 && !tips['move-' + d.id]) { tips['move-' + d.id] = 1; say(L`${d.name} uses a special move`, 2.4, L`${d.name}: special move`, 'A rival uses a special move'); } }
  if (type === 'trial') { say(`${T(d.name)}. ${T(TRIALS[d.id].goal)}`, 4.6, T(TRIALS[d.id].brief), TRIALS[d.id].brief); world.bits.burst(w(), '#c79bff', 34, 6); }
  if (type === 'trialEnd') { if (d.state === 'won') { const s = race.practice || !d.gave ? 'Challenge won!' : 'Won! One more life'; say(L`${d.name}: you did it! ${race.practice ? 'In a race this wins a life' : d.gave ? 'You win a life' : 'You already have as many lives as you can carry'}`, 4.5, T(s), s, true); world.bits.burst(w(), '#ffd873', 60, 8); if (d.gave) pulse(); } else if (d.why !== 'hit') { const [long, brief] = FAIL[d.why] || FAIL.missed; say(L`${long}. No life this time, run on`, 3.4, T(brief), brief); } }
  if (type === 'chip') { world.bits.burst(C.toWorld(d.s - 0.8, d.u, C.ground(d.s, d.u) + 1.2, V()), d.w.kind === 'pile' ? '#8a6a45' : '#a29a8c', 20, 5); shake = 0.3; }
  if (type === 'puff') shake = Math.max(shake, 0.15);
  if (type === 'wall' && TRIALS[d.id]) { shake = 0.3; world.bits.burst(w(), ['maze', 'treetops'].includes(d.id) ? '#5f8f3c' : '#9a9080', 14, 3.5); } else if (type === 'wall') { shake = 0.3; world.bits.burst(w(), d.type === 'raft' ? '#cfe6e6' : '#9a9080', 14, 3.5); if (d.type === 'raft') say(T('Floating logs block the way. Hold {duck} to dive under them'), 3.2, T('Hold Down to dive'), 'Dive under the logs!'); else say(T('Solid rock. Find the opening and run through it'), 3, T('Go to the opening'), 'Go to the opening'); }
  if (type === 'life') { say(L`${race.goal} bonus points win you a life. It adds 50 points`, 3.6, T('New life!'), 'New life!', true); world.bits.burst(w(), '#ff8a70', 40, 6); pulse(); }
  if (type === 'part') { lay(); dark = 1; snap = true; yaw = tilt = 0; hints = HINTS(); swoosh.visible = false; const lap = TRACKS[race.level.track]?.loop, end = d === race.ends.length - 1, n = race.ends.length, short = end ? T(lap ? 'Last lap!' : 'Last part!') : lap ? L`Lap ${d + 1} of ${n}` : L`Part ${d + 1} of ${n}`; say(end ? T(lap ? 'The last lap. The finish is at the lake' : 'The last part. The finish is at the lake') : short, 3, short, line(`${lap ? 'lap' : 'part'}-${end ? 'last' : d + 1}`, short)); }
  if (type === 'gust') { $('gust').textContent = T(d.dir < 0 ? '\u2190 Wind' : 'Wind \u2192'); $('gust').hidden = false; }
  if (type === 'avalanche') { say(T('Avalanche behind you! Press {sprint} to sprint'), 4, T('Avalanche! Sprint!'), 'Avalanche! Sprint!', true); shake = 0.8; }
  if (type === 'rumble' && !tips.ball) { tips.ball = 1; say(T('A snowball is rolling down from the right. Jump it with {jump}'), 3.5, T('Snowball! Jump!'), 'Snowball! Jump!'); }
  if (type === 'eagle') say(T('The eagle carries you ahead!'), 3.5, T('The eagle carries you'), 'The eagle carries you');
  if (type === 'crack') world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 11, V()), '#8a6a45', 14, 4);
  if (type === 'thud') { world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 0.3, V()), white ? '#ffffff' : '#a98c63', 26, 5); if (Math.abs(d.s - p.s) < 14) shake = Math.max(shake, 0.25); }
  if (d && d.id && d !== p && Math.abs(d.s - p.s) < 60) {
    if (type === 'splash') world.bits.burst(w(d), '#cfe6e6', 30, 7);
    if (type === 'kicked') { world.bits.burst(w(d), '#ffe2a0', 16, 4); say(L`You slowed ${d.name} down`, 2.6, L`${d.name} is slowed`, 'You slowed a rival down'); }
    if (type === 'snort' || type === 'tunnelOut') world.bits.burst(w(d), '#d9cdb8', 10, 2.5);
    if (type === 'dashDown') say(T('Brakk kicked Dash off the log!'), 3, T('Dash is down'), 'Dash is down');
  }
  if (type === 'step' && d.isPlayer) world.bits.burst(w(), d.inMud ? '#3a2a1c' : white ? '#ffffff' : race.level.rain ? '#cfdde2' : '#a98c63', (d.sprinting ? 4 : 2) + Math.round(heat * 4), (d.inMud ? 3 : 1.8) + heat);
  if (type === 'land') world.bits.burst(w(), white ? '#ffffff' : '#a98c63', 9, 2.6);
  if (type === 'clear') { world.bits.burst(w(), '#b8f28a', 12, 3.5); bubble(d.pts); cheers.run++; if (tips.clear) cheers.run % 5 === 0 ? cheer('streak', 20) : cheer('clean', 9); if (!tips.clear) { tips.clear = 1; say(L`Obstacle cleared: ${d.pts} points. Every clean jump or slide earns them`, 2.8, L`Cleared: +${d.pts} points`, 'Well done!'); } }
  if (type === 'snort' && Math.abs(d.s - p.s) < 12) cheer('kicker', 12, 1.5);
  if (type === 'food' && d.pts > 10) cheer('food', 45);
  if (type === 'food') { world.bits.burst(w(), d.pts > 10 ? '#ffd873' : '#fff0c0', d.pts > 10 ? 16 : 7, 3); bubble(d.pts); }
  if (type === 'mission') { say(L`${d.goal} before ${ANIMALS[d.rivalId].name}'s time runs out`, 3.4, T(JOB[d.id]), JOB[d.id]); world.bits.burst(w(), '#8fd8ff', 26, 5); }
  if (type === 'acorn') world.bits.burst(C.toWorld(d.s, d.u, (race.missions.find(m => m.state === 'on')?.high ? p.y : C.ground(d.s, d.u)) + (d.y ?? 2.7), V()), '#ffc65c', 16, 4);
  if (type === 'missionEnd') { const r = ANIMALS[d.rivalId].name; if (d.state === 'won') { const s = d.gave ? 'You win a life!' : 'Mission won!'; say(L`You beat ${r} by ${d.by.toFixed(1)} seconds. ${d.gave ? 'You win a life' : 'You already have as many lives as you can carry'}`, 4.5, T(s), s, true); world.bits.burst(w(), '#ff8a70', 40, 6); pulse(); } else if (d.why !== 'hit') say(d.why === 'time' ? L`${r} was faster. No life this time` : T('You ran on, so the mission is over'), 3.6, T('Mission lost'), 'Mission lost'); }
  if (type === 'leaf') say(T('Leaf shield: it takes the next hit for you'), 2.6, T('Shield on'), 'Shield on');
  if (type === 'kick' && d.isPlayer) { world.bits.burst(w(), '#a98c63', 8, 3); if (d.kickDir === 'left' || d.kickDir === 'right') { swDir = d.kickDir === 'left' ? -1 : 1; swT = 0; swoosh.visible = true; } }
  if (type === 'smash') world.bits.burst(C.toWorld(d.s, d.u, C.ground(d.s, d.u) + 0.4, V()), d.type === 'roll' ? d.hot ? '#ff8a2a' : '#ffffff' : '#8a6a45', 26, 5);
  if (type === 'splash' && d === p) world.bits.burst(w(), '#cfe6e6', 34, 7);
  if (type === 'shield') { say(T('The leaf shield took the hit'), 2.6, T('Shield used'), 'Shield used'); if (d) world.hit(d); shake = 0.4; }
  if (type === 'hurt') { const o = ouch(d.why), cry = L`${o}!`, left = lifeLeft(d.lives); say(race.practice ? T(d.why) : `${T(d.why)}. ${left}`, 3.6, race.practice ? cry : `${cry} ${left}`, [line('ouch-' + o, cry), ...(race.practice ? [] : [livesAloud(d.lives)]), ...(d.lives > 0 || race.practice ? [cheerLine('hit')] : [])], true); cheers.run = 0; pulse(); shake = 0.6; $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on'); if (d.item) { world.hit(d.item); world.bits.burst(w(), '#ff5a40', 16, 4); } }
  if (type === 'respawn') { snap = true; yaw = tilt = 0; }
  if (type === 'bump') { world.hitTree(d); shake = 0.25; world.bits.burst(w(), '#8a6a45', 10, 3); }
  if (type === 'slide') world.bits.burst(w(), '#a98c63', 14, 3);
  if (type === 'found') { say(L`You found ${low1(T(d.name))}. ${race.found.length} of ${C.PLACES.length} places`, 4.5, L`Found ${race.found.length} of ${C.PLACES.length} places`, 'You found a hidden place!'); world.bits.burst(w(), '#ffd873', 40, 6); }
  if (type === 'launch') world.bits.burst(w(), '#7fa03f', 18, 4);
  if (type === 'over') finish(d);
}
const pulse = () => { $('lives').classList.remove('lost'); void $('lives').offsetWidth; $('lives').classList.add('lost'); };
const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
let ended = null;
function finish(d, again = false) { // again: only write the result once more, in another language
  ended = d; const was = state, p = race.player, last = d.dead || d.last, lvl = race.level, more = !last && !race.practice && lv < LEVELS.length - 1, top = lv === STORY - 1; nextUp = more ? lv + 1 : lv; state = 'done'; drop(); clearBubbles(); $('dtime').textContent = time(d.time); $('dhits').textContent = p.lost; $('dpts').textContent = race.earned; $('order').innerHTML = ''; $('stars').hidden = race.practice || last; const won = race.missions.filter(m => m.state === 'won').length; $('stars').innerHTML = [[d.place === 1, T('First place')], [won === 2, L`${won} of 2 missions`], [!p.lost, T(p.lost ? 'Lives lost' : 'No life lost')]].map(([on, t]) => `<li class="${on ? 'on' : ''}"><b aria-hidden="true">&#9733;</b>${t}<span class="sr">, ${T(on ? 'star earned' : 'no star')}</span></li>`).join('');
  $('dtip').textContent = '';
  if (race.practice) { $('dhead').textContent = T('You reached the finish'); $('dnote').textContent = ''; $('replay').hidden = true; $('again').textContent = T('Practise again'); }
  else {
    $('dhead').textContent = d.dead ? T('No lives left') : d.place === 1 ? L`You won level ${lv + 1}` : d.last ? T('You finished last') : L`You finished ${NTH[d.place]}`;
    $('dnote').textContent = d.dead ? `${words(T(d.why))}. ${T('Play the level again, on a new course.')}` : d.last ? T(top ? 'Brakk reached the dam first. The water stays blocked, and the sky over Highwood turns grey.' : 'The last runner does not go on, so you play this level again.') : !more ? L`You passed all fifteen levels on ${MODES[hard].name}.` : `${top ? L`You passed all ten levels on ${MODES[hard].name}.` + ' ' + T('Five harder races wait beyond the summit.') + ' ' : lv % 2 ? L`${ANIMALS[d.out].name} came last and is out of the race.` + ' ' : ''}${L`Next is level ${lv + 2}, ${LEVELS[lv + 1].name}.`} ${T(LEVELS[lv + 1].news)}.`;
    if (!last) { const o = times[hard] ||= {}; if (!o[lv] || d.time < o[lv]) o[lv] = Math.round(d.time * 10) / 10; const s = (d.place === 1) + (won === 2) + !p.lost; (best[hard] ||= {})[lv] = Math.max(best[hard][lv] || 0, s); if (more) { const ids = race.rivals.map(r => r.id); left = top ? null : { who: p.id, hard, level: lv + 1, out: d.out, ids: lv % 2 ? ids.filter(i => i !== d.out) : ids }; } store(); }
    $('again').textContent = T(last ? 'Try again' : more ? 'Next level' : 'Race again'); $('replay').hidden = !more; if (d.order) $('order').innerHTML = d.order.map(id => `<li${id === p.id ? ' class="me"' : ''}>${L`${ANIMALS[id].name} the ${ANIMALS[id].kind}`}</li>`).join('');
  }
  $('dface').hidden = !pet.rider; $('dname').textContent = ''; if (pet.rider) { portrait($('dpic')); $('dname').textContent = called() ? whoRuns(p.id) : ''; } // the name is typed by the player, so it only ever goes in as text
  if (last) { $('dtip').textContent = L`Tumo says: \u201c${words(tip(d.why, d))}\u201d`; if (top && d.last) world.setTheme('green', { ...lvl, rain: 0.35, storm: false, view: 0.7 }); }
  if (again) { state = was; return; }
  speak(race.practice ? 'You reached the finish' : last ? [d.dead ? 'No lives left' : 'You finished last', cheerLine('lost')] : d.place === 1 ? ['You won!', cheerLine('won')] : line(`place-${d.place}`, L`You finished ${NTH[d.place]}`), true);
  if (!race.practice && !last && (top || !more)) { const run = race, stars = LEVELS.slice(0, STORY).reduce((a, _, i) => a + (best[hard][i] || 0), 0); show(null); tell(!top ? ['crown'] : stars === STORY * 3 ? ['ending', 'extra'] : ['ending'], () => { race = run; travel(); lay(); lineUp(); dress(run.player.id); world.setTheme('sky', { ...lvl, rain: 0, storm: false, view: 1.2 }); state = 'done'; snap = true; show('done'); }, 'See your result'); return; }
  show('done');
}
// [where, key to light up, what to show, the same in a few words for a phone, what the voice says, which part of the race]
const HINTS = () => {
  const first = f => race.items.find(f)?.s ?? 9999, j = first(i => i.type === 'log' || i.type === 'roots'), b = first(i => i.type === 'branch'), jobs = race.missions;
  const move = MOVES[race.player.kind], name = low(T(move.name)), t = (s, key, text, brief, aloud = brief, part = 0) => [s, key, T(text), T(brief), aloud, part];
  return [t(4, 'fwd', 'Hold {fwd} to run', 'Stick up to run', 'Run!'), t(30, 'left', '{left} and {right} steer. You can leave the path and explore', 'Lean the stick to steer', 'Steer left and right'), t(Math.max(36, j - 17), 'jump', 'Something lies across the path: press {jump} to jump', 'Jump!'), t(126, 'right', 'A golden light between the trees marks a place to find', 'Gold light: a place to find'), t(Math.max(36, b - 17), 'slide', 'Low branch ahead: press {slide} to slide under it, or jump over', 'Slide or jump!'),
    t(78, 'sprint', 'Press {sprint} to sprint fast, again for very fast, and once more to stop', 'Sprint: tap once or twice', 'Now sprint!'), [100, 'power', L`Your special move is the ${name}: ${move.how}. Or press {power}`, L`Violet button: ${name}`, 'Try your special move!', 0], ...(race.practice ? [] : [[52, 'left', L`Each life holds 50 points. ${race.goal} bonus points from food, jumps and slides win a new life`, L`Bonus: ${race.goal} = 1 life`, 'Bonus points win a new life', 0], t(296, 'left', 'Blue light marks a side mission. Win it to gain a life', 'Blue light: side mission'), ...jobs.slice(1).map(m => [704, 'left', L`The next blue light: ${low1(T(m.name))}`, T('Blue light: side mission'), 'Blue light: side mission', 1])]),
    t(398, 'kick', '{kick} kicks ahead. With {left} or {right} it swings the tail, with {back} it kicks back', 'Kick also hits rivals'), t(418, 'fwd', 'Jump the stream, stay on a log, or take the ramp on the right', 'Jump the stream'), t(500, 'right', 'There is a root tunnel on the right. Can you find it?', 'Tunnel on the right'), t(664, 'grab', C.scene === 'summit' ? 'Gap ahead: press {grab} near a vine to grab it. A sprinting jump can clear it too, and there is a rope bridge on the right' : 'Gap ahead: press {grab} near a vine to grab it. A sprinting jump can clear it too', 'Grab a vine!'), t(848, 'right', 'Climb the log on the right for the high path', 'High path on the right')].filter(h => h[5] === race.part);
};
// The first time something new comes up ahead, in any part of the race.
const SIDE_WORDS = { fire: ['Fire', '#ff8a2a'], rock: ['Sharp rocks', '#a89a88'], stakes: ['Sharp stakes', '#b98a5a'], bramble: ['Thorns', '#7a3a34'], ice: ['Sharp ice', '#dff4ff'], iron: ['Iron spikes', '#c9ced8'] };
const NEWS = { side: ['fwd', 'Fire and sharp things stand along the sides. Each hit costs 5 points', 'Sides hurt: \u22125 each', 'The sides hurt!'], ring: ['fwd', 'Fire ahead, too high to jump. Run through the hoop', 'Run through the hoop'], flame: ['slide', 'Fire ahead, too high to jump. Press {slide} to slide under it', 'Slide under the fire'], cave: ['fwd', 'Rock ahead. Run through the tunnel', 'Run through the tunnel'], geyser: ['fwd', 'Water bursts out of the ground. Run past when it is still, or go around', 'Fountain! Go around'], thin: ['sprint', 'Thin ice ahead. Cross it fast, jump over it, or go around', 'Thin ice! Be fast'], raft: ['duck', 'Swim across. Hold {duck} to dive under the floating logs', 'Hold Down to dive', 'Dive under the logs!'],
  pend: ['fwd', 'A heavy log swings across the path. Wait for it to pass, then run behind it', 'Swinging log! Pass behind it'], twist: ['fwd', 'A whirlwind wanders over the path. Run around it, it is too tall to jump', 'Whirlwind! Go around'], sway: ['fwd', 'This fire hoop moves from side to side. Move with it and run through', 'The hoop moves! Follow it'] };
const newsOf = o => o.sway ? 'sway' : o.type;

// ---- camera
let hints = [], dark = 0; let snap = true; const off = V();
function follow(dt) {
  const p = race.player, k = zoom, inside = p.tunnel || race.caves.some(c => p.s > c.s + 0.5 && p.s < c.s + c.len + 7 && Math.abs(p.u - c.gate) < 4), big = ANIMALS[p.id].size, dist = inside ? 4.2 * big : 5.2 * big + k * k * 46 + k * 7, high = inside ? 1.5 : (pet.rider ? 0.35 : 0) + 2.5 * big + k * 8 + k * k * 52, r = snap ? 1 : Math.min(1, dt * 7);
  camS.s = p.s; camS.u += ((inside ? p.u : Math.abs(p.u) > 9.5 ? p.u - Math.sign(p.u) * 9.5 * (0.25 + k * 0.5) : p.u * (0.75 - k * 0.5)) - camS.u) * r; camS.y += (p.y - camS.y) * (snap ? 1 : Math.min(1, dt * (p.swing ? 3 : 6)));
  const bs = p.s - dist, base = Math.max(camS.y, C.ground(bs, camS.u) - (C.inTrench(bs) ? 0 : 1.2));
  aimBend(p.s, p.u, race.level.track); const wide = 1 - k * 0.6; camAt.set(camS.u, base + high, -bs); bend(camAt); camAt.x = camAt.x * wide + camS.u * (1 - wide);
  const ahead = 5 + k * 9; camLook.set(camS.u, camS.y + 1.1 - k * 1.5, -(p.s + ahead * (1 - k * 0.6))); bend(camLook); camLook.x = camLook.x * 0.85 + camS.u * 0.15;
  if (!drag && Math.hypot(p.vs, p.vu) > 2) { const f = Math.exp(-dt * 1.6); yaw *= f; tilt *= f; }
  if (Math.abs(yaw) > 0.002 || Math.abs(tilt) > 0.002) { off.copy(camAt).sub(at); const c = Math.cos(yaw), n = Math.sin(yaw); camAt.set(at.x + off.x * c + off.z * n, at.y + off.y + tilt * dist, at.z - off.x * n + off.z * c); camLook.lerp(off.copy(at).add({ x: 0, y: 1.1, z: 0 }), Math.min(1, Math.abs(yaw) * 1.5 + Math.abs(tilt))); }
  if (!inside) { const c = unbend(off.copy(camAt)), gy = C.land(-c.z, c.x) + 1; if (camAt.y < gy) camAt.y = gy; }
  if ((p.deep || 0) > 0.6) { camAt.y = Math.min(camAt.y, C.level(p.s, p.u) - 0.45, camS.y + 1.6); camAt.y = Math.max(camAt.y, C.ground(-off.z, off.x) + 0.5); camLook.y = camS.y + 0.5; }
  if (shake > 0) { shake -= dt; camAt.x += Math.sin(clock * 61) * shake * 0.22; camAt.y += Math.sin(clock * 53) * shake * 0.18; }
  if (heat > 0.5 && !still && dt) { const j = (heat - 0.5) * 0.09 * Math.min(1, p.vs / 9); camAt.x += Math.sin(clock * 23) * j; camAt.y += Math.sin(clock * 31) * j; } // the ground shakes a little
  camera.position.copy(camAt); camera.lookAt(camLook); if (heat > 0.5 && !still) camera.rotateZ(Math.sin(clock * 1.7) * 0.012 * heat); snap = false;
  const fov = 58 + (p.sprinting ? 9 : p.slide > 0 ? 6 : 0) + (still ? 0 : heat * 6); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
}
function stand(p, m, dt) { // put an animal on the ground, facing the way it runs
  const o = m.root; C.toWorld(p.s, p.u, p.y, o.position); o.position.y += 0.05; m.yaw ??= Math.PI;
  const back = p.stun > 0 || p.kick > 0, wx = p.vu, face = Math.hypot(p.vs, p.vu) > 0.6 && !back ? Math.atan2(wx, -p.vs) : m.yaw; m.yaw += Math.atan2(Math.sin(face - m.yaw), Math.cos(face - m.yaw)) * Math.min(1, dt * 11); o.rotation.order = 'YXZ'; o.rotation.y = m.yaw;
  const c = Math.cos(m.yaw) * 0.6, n = Math.sin(m.yaw) * 0.6, lean = p.grounded && !p.swing ? Math.atan((C.surface(p.s - c, p.u + n, p.y + 0.4).y - C.surface(p.s + c, p.u - n, p.y + 0.4).y) / 1.2) : 0; o.rotation.x += (-Math.max(-0.5, Math.min(0.5, lean)) - o.rotation.x) * Math.min(1, dt * 10);
  if (p.swing) o.position.y -= 0.9;
  m.warm.value += (warmth(p.stun > 0 ? 0 : Math.hypot(p.vs, p.vu)) - m.warm.value) * Math.min(1, dt * 2.5); // redder with speed
  m.animate(p, dt);
}
function placePet(dt) {
  const p = race.player; C.toWorld(p.s, p.u, p.y, at); stand(p, pet, dt); pet.root.visible = !(p.safe > 0 && !p.stun && state === 'run' && Math.sin(clock * 26) > 0.55);
  glow.power.value = 1 + (p.sprinting ? 0.35 : 0) + heat * (0.25 + 0.4 * throb);
}

// ---- main loop
function tick(dt) {
  clock += dt; glow.time.value += dt; zoom += (zoomTo - zoom) * Math.min(1, dt * 6);
  if (state === 'count') { countdown -= dt; const n = Math.max(0, Math.ceil(countdown)); if (n !== ticks) { ticks = n; sound.play('count', n, race, race.level); } $('count').textContent = countdown > 0 ? Math.ceil(countdown) : ''; if (countdown <= 0) { state = 'run'; if (race.time < 1) speak('Go!'); } } else $('count').textContent = '';
  if (state === 'story') story.step(dt);
  if (state === 'run') {
    const i = {}; for (const k of held) i[k] = true; i.sprint = sprintOn; race.step(dt, i, press); press = {}; if (race.time > 15) tips.cheer = 1; if (state === 'run') cheerOn(dt);
    const s = race.player.s, soon = race.trials.find(t => t.part === race.part && t.state === 'open' && t.s > s && t.s - s < 34), fresh = race.items.find(o => NEWS[newsOf(o)] && !tips[newsOf(o)] && (o.type !== 'side' || o.u * race.player.u > 45) && o.s > s && o.s - s < (o.type === 'raft' ? 26 : 38)), told = [...hints]; if (fresh) { const [key, text, brief, aloud = brief] = NEWS[newsOf(fresh)]; told.unshift([0, key, T(text), T(brief), aloud, race.part, newsOf(fresh)]); } if (soon) { const m = MOVES[race.player.kind]; const own = TRIALS[soon.id].tip; told.unshift([0, 'power', L`Violet flags ahead: ${low1(T(soon.name))}.` + ' ' + (own ? L`Use your ${low(T(m.name))}: ${m.how}, or {power}` : T('Run between them to win a life')), T(own ? m.brief : 'Go between the violet flags'), own ? 'Violet flags! Use your special move' : 'Go between the violet flags', race.part, 'trial-' + soon.id]); }
    for (const [hs, key, text, brief, aloud, , id = text] of told) if ((id !== text || (s >= hs && s < hs + 40)) && !tips[id]) { tips[id] = 1; say(text, 4.5, brief, aloud); document.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); stick.classList.toggle('hint', !NOW[key] && key !== 'sprint'); document.querySelectorAll(`[data-k="${key}"]`).forEach(e => e.classList.add('hint')); break; }
  }
  if (state !== 'pause' && state !== 'settings') for (let i = bubbles.length - 1; i >= 0; i--) if ((bubbles[i].t += dt) >= 3) { bubbles[i].e.remove(); bubbles.splice(i, 1); }
  if (sayT > 0 && state !== 'pause' && state !== 'settings') { sayT -= dt; if (sayT <= 0) { $('msg').classList.remove('on'); document.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); } }
}
let frames = 0; const clampS = (p, T) => Math.max(0, Math.min(1, (p.s - T.s) / T.len));
function hud() { const p = race.player; showSprint(); const wet = (p.deep || 0) > 0.6; $('under').hidden = !wet; $('air').hidden = !(state === 'run' && (p.swim && (p.air ?? 100) < 99.5)); $('airbar').style.width = (p.air ?? 100) + '%'; if (!race.gust || race.gust.state === 'still' || state !== 'run') $('gust').hidden = true; else $('gust').classList.toggle('blow', race.gust.state === 'blow'); if (mapOpen) chart.draw(race, TONES); else if (state !== 'choose' && frames++ % 2 === 0) drawMap($('lanes'), race, TONES, clock); $('ahead').hidden = state === 'choose' || state === 'settings' || state === 'done' || state === 'pause'; $('clock').textContent = time(race.time); $('energy').style.width = p.energy + '%'; $('energy').classList.toggle('tired', !!p.tired); $('speed').textContent = Math.round(Math.hypot(p.vs, p.vu) * 3.6); $('dist').textContent = Math.max(0, Math.round(race.total - race.far(p))); $('bar').style.width = Math.min(100, race.far(p) / race.total * 100) + '%'; $('shield').hidden = !p.shield; $('found').textContent = race.found.length; $('pts').textContent = race.practice ? race.points : race.store; $('pts').parentNode.classList.toggle('low', !race.practice && race.store <= 50); $('food').hidden = race.practice; $('food').textContent = touch ? L`Bonus ${race.points} of ${race.goal}` : L`Bonus ${race.points} of ${race.goal} for a new life`;
  const job = race.missions.find(m => m.state === 'on'), tr = race.trial; powerKey.classList.toggle('rest', p.energy < PRICE || p.powerCool > 0); $('mission').classList.toggle('trial', !!tr); $('mission').hidden = (!job && !tr) || state === 'done' || state === 'settings' || state === 'pause';
  if (tr) { const n = NEEDS(tr), w = tr.wind; if (w && state === 'run') { $('gust').hidden = false; $('gust').textContent = T(w < 0 ? '\u2190 Wind' : 'Wind \u2192'); $('gust').classList.add('blow'); }
    const [text, k] = tr.loud !== undefined ? [T('Noise'), tr.loud] : tr.hold ? [L`Hold on: ${Math.max(0, tr.hold - tr.held).toFixed(1)} s`, tr.held / tr.hold] : tr.pull !== undefined ? [T('Strength'), tr.pull] : tr.front !== undefined ? [L`The roof is ${Math.max(0, Math.round(p.s - tr.front))} m behind`, (p.s - tr.front) / 14] : tr.gap !== undefined ? [L`The herd is ${Math.max(0, Math.round(tr.gap))} m behind`, tr.gap / 14] : n ? [L`${tr.got.length} of ${n}`, 0] : tr.may ? [L`Hits ${tr.count}, ${tr.may} allowed`, 1 - tr.count / (tr.may + 1)] : ['', 0], left = tr.time ? Math.max(0, tr.time - tr.t) : 0;
    $('mname').textContent = T(tr.name); $('mtime').textContent = [text, left ? L`${left.toFixed(1)} s left` : ''].filter(Boolean).join(comma()); $('mbar').style.width = Math.max(0, Math.min(1, tr.loud !== undefined || !left ? k || clampS(p, tr) : left / tr.time)) * 100 + '%'; $('mission').classList.toggle('late', tr.loud > 0.6 || (left > 0 && left < 3)); }
  else if (job) { $('mname').textContent = job.aim ? L`${job.label} ${job.got.length} of ${job.marks.length}` : job.id === 'acorns' ? L`Acorns ${job.got.length} of 5` : race.chick.lost ? T('The chick is waiting for you') : L`Chick: ${Math.max(0, Math.round(job.nest[0] - race.chick.s))} m to the nest`; $('mtime').textContent = L`You ${job.t.toFixed(1)} s, ${ANIMALS[job.rivalId].name} ${job.rivalTime.toFixed(1)} s`; $('mbar').style.width = Math.max(0, 100 - job.t / job.rivalTime * 100) + '%'; $('mission').classList.toggle('late', job.rivalTime - job.t < 3); }
  if (race.practice) return; $('place').textContent = T(NTH[p.done ? race.finished.indexOf(p.id) + 1 : race.place()]); if ($('lives').dataset.n != p.lives + hard) { $('lives').dataset.n = p.lives + hard; $('lives').innerHTML = p.lives > 5 ? `<i>&#9829;</i> &times; ${p.lives}` : '<i>&#9829;</i>'.repeat(Math.max(0, p.lives)) + '<i class="gone">&#9829;</i>'.repeat(Math.max(0, race.mode.lives - p.lives)); $('lives').setAttribute('aria-label', L`${p.lives} lives`); }
  const x = v => Math.min(100, Math.max(0, v / race.total * 100)) + '%'; for (const [a, m] of runners) { m.dot.style.left = x(race.far(a)); m.dot.style.opacity = a.tunnel ? 0.35 : 1; } $('dots').lastChild.style.left = x(race.far(p)); }
function choosing(dt) { // the animal stands in the light and the camera walks around it
  const p = race.player, close = pet.rider && !$('rider').hidden, way = rtl() ? -1 : 1; // the text is on the right in Arabic, so the animal stands on the left
  if (pet.rider) { pet.rider.wave = !close || !photo; pet.rider.turn = Math.PI * 0.18 + Math.sin(clock * 0.25) * 0.55 - 0.25; } p.s = 14; p.u = 0; p.vs = 0; aimBend(14, 0, race.level.track); p.y = C.ground(14, 0); placePet(dt); const a = Math.PI * 0.18 + Math.sin(clock * 0.25) * 0.55, narrow = innerWidth < 760 && innerHeight > innerWidth, high = tall(), d = (narrow ? 4.4 : 3.5) * Math.max(1, high / 1.15 * 0.95, ANIMALS[chosen].size * 1.12); pet.root.rotation.y = 0.25; pet.yaw = Math.PI;
  camera.position.set(at.x + Math.sin(a) * d, at.y + 0.65 + high * 0.55, at.z + Math.cos(a) * d); camera.fov = 46; camera.updateProjectionMatrix(); camera.lookAt(at.x - (narrow ? 0 : way * 0.27 * d * Math.cos(a)), at.y + (narrow ? high * 0.75 - d / 4.4 : high * 0.55), at.z + (narrow ? 0 : way * 0.27 * d * Math.sin(a))); snap = true;
  if (close) { const e = narrow ? 2.6 : 2, y = at.y + pet.rider.high - 0.28, b = 0.55 + Math.sin(clock * 0.4) * 0.3, z = pet.seat.z; pet.rider.turn = b - 0.25; camera.position.set(at.x + z * 0.25 + Math.sin(b) * e, y + 0.18, at.z + z + Math.cos(b) * e); camera.lookAt(at.x + z * 0.25 - (narrow ? 0 : way * 0.3 * e * Math.cos(b)), y - (narrow ? e * 0.26 : 0), at.z + z + (narrow ? 0 : way * 0.3 * e * Math.sin(b))); } // near enough to see the face you are making
}
// How tight the race is, from 0 to 1, for everything you see: light, wind, leaves, camera and the edges of the screen.
const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let heat = 0, throb = 0;
// The red edges are drawn into the picture. As an element over the page they would need the memory of a whole screen.
const edges = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: 'varying vec2 p; uniform float k; void main(){ float t=length(vec2(p.x/1.4142,(p.y+.04)/1.4708)); gl_FragColor=k*mix(vec4(.353,.071,.024,1.)*.651*smoothT(t,.48,.82),vec4(.165,.024,.008,1.)*.851,smoothT(t,.82,1.)); }'.replace('void main', 'float smoothT(float t,float a,float b){ return clamp((t-a)/(b-a),0.,1.); } void main') }));
edges.material.userData.flat = true; edges.frustumCulled = false; edges.renderOrder = 1000; edges.visible = false; scene.add(edges);
function warm(dt) {
  const to = state === 'choose' || state === 'done' || state === 'story' ? 0 : race.intensity; heat += (to - heat) * Math.min(1, dt * 1.6); throb = still ? 0.5 : Math.pow(0.5 + 0.5 * Math.sin(clock * (heat > 0.68 ? 8.3 : 5.2)), 3);
  edges.visible = (edges.material.uniforms.k.value = state === 'run' || state === 'count' ? heat * (0.62 + 0.38 * throb) : 0) > 0.004; const m = heat > 0.68 ? 'intense' : heat > 0.3 ? 'tense' : 'calm'; if (document.body.dataset.mood !== m) document.body.dataset.mood = m;
}
// Three.js throws a shader program away with the last material that uses it. A new place has new materials but needs the same programs, and making
// them again takes time and leaves tens of megabytes of text behind. So these programs stay, except those of a ShaderMaterial, which get a new number each time.
let kept = 0; function keepPrograms() { const list = renderer.info.programs; if (list.length === kept) return; for (const p of list) if (!p.kept && !/^\d/.test(p.cacheKey)) { p.kept = true; p.usedTimes++; } kept = list.length; }
function fade(v) { const f = $('fade').style; f.opacity = v.toFixed(3); f.visibility = v > 0.002 ? 'visible' : 'hidden'; } // an element that only cannot be seen still takes the memory of a whole screen
function draw(dt) {
  if (state !== 'story') { if (state !== 'pause' && state !== 'settings') dark = Math.max(0, dark - dt * 1.5); fade(Math.min(1, dark * 1.4)); }
  warm(state === 'pause' || state === 'settings' ? 0 : dt);
  const at0 = state === 'settings' ? before : state;
  stage.hide(state === 'story'); if (state === 'story') { story.draw(dt, still); aimBend(-story.look.z, story.look.x, 'straight'); camera.updateMatrixWorld(); world.update(dt, camera.position, story.look, race, true, 0); sound.update(dt, race, race.level, race.level.look === 'night', false); renderer.info.reset(); renderer.render(scene, camera); fade(story.dark); $('tbar').style.width = story.progress * 100 + '%'; return; }
  if (at0 === 'choose') choosing(dt); else { if (pet.rider) pet.rider.wave = false; placePet(at0 === 'pause' || at0 === 'done' ? 0 : dt); follow(at0 === 'pause' ? 0 : dt); }
  camera.updateMatrixWorld(); drawRivals(at0 === 'pause' || at0 === 'done' ? 0 : dt);
  world.update(at0 === 'pause' ? 0 : dt, camera.position, at, race, Math.abs(yaw) > 0.7, heat); sound.update(dt, race, race.level, sceneLook() === 'night', state === 'run'); renderer.info.reset(); sweep(at0 === 'pause' ? 0 : dt); stage.update(at0 === 'pause' || at0 === 'settings' ? 0 : dt, race, pet, at); renderer.render(scene, camera); keepPrograms(); hud(); floatBubbles(); drawBadge();
}
const PIXELS = 1920 * 1080 * 1.02; // The picture takes about 45 bytes for each point, so this is where most of the memory goes. A larger screen shows it enlarged.
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, [1.75, 1.25, 1, 0.75][world.quality], Math.sqrt(PIXELS / (w * h)))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', size);
let last = 0, rest = 0, slow = 0, manual = false;
function frame(now) {
  if (manual) return; requestAnimationFrame(frame);
  const real = Math.min(0.25, (now - last) / 1000 || 0.016); last = now; rest = Math.min(0.1, rest + real);
  while (rest >= 1 / 60) { tick(1 / 60); rest -= 1 / 60; }
  draw(Math.min(0.05, real));
  slow = real > 0.03 ? slow + real : Math.max(0, slow - real * 0.5); // below about 33 frames a second for 3 seconds: simplify
  if (slow > 3 && world.quality < (touch ? 3 : 2) && state === 'run') { world.setQuality(world.quality + 1); size(); slow = 0; }
}
// Everything that is written by the code, in the language in use. The texts in index.html are written by pageLang.
function allWords() {
  pageLang(); useKeys(); volumes(); showSprint(); nameMove(); fullWords(); touchWords(); for (const b of document.querySelectorAll('.look')) b.lastChild.textContent = T(THEMES[b.dataset.id].name);
  for (const id of PLAYABLE) { $('pick-' + id).firstChild.textContent = T(ANIMALS[id].name); $('pick-' + id).lastChild.textContent = T(ANIMALS[id].kind); }
  aboutPet(); useRider(false); levelTexts(); $('lives').dataset.n = ''; $('lname').textContent = levelWords(); $('who').textContent = whoRuns(race.player.id); hints = HINTS(); sayT = 0; $('msg').classList.remove('on'); badgeOf = '';
}
function useLanguage(code) { stopAsk(); setLanguage(code); chosenLang = language(); voice.use(chosenLang); $('setnote').textContent = ''; allWords(); if (state === 'done' || (state === 'settings' && before === 'done')) finish(ended, true); }
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => { useLanguage(b.dataset.lang); store(); speak('Welcome to Summit Run!', true); };
voice.use(language());
// One empty picture with only the lights in it. Without it, the first picture does not know the light yet, and every shadow program is made a second time in the next one.
scene.traverse(o => { if (o.isLight) o.layers.enable(31); }); camera.layers.set(31); renderer.render(scene, camera); camera.layers.set(0);
useKeys(); useLook(look); pick('rusk'); useLevel(lv); world.storm = () => sound.thunder(); size(); if (touch) useTouch(); useRider(false); allWords(); show('choose'); $('load').remove(); requestAnimationFrame(frame);

// For the automatic tests: step the game by hand instead of in real time.
window.SummitRun = { auto: autopilot, cheerLine, mine, riderName, stage, lay, get race() { return race; }, get state() { return state; }, get zoom() { return zoom; }, get sprint() { return sprintOn; }, set sprint(on) { setSprint(+on); }, chart, story, tell, begin, seen, get heat() { return heat; }, get edge() { return edges.material.uniforms.k.value; }, get warm() { return pet.warm.value; }, get mapOpen() { return mapOpen; }, get touch() { return touch; }, held, kid, times, saveText, readSave, snapshot, set files(f) { files = f; },  get pet() { return pet; }, get view() { return view; }, get photo() { return photo; }, useRider, camera, renderer, scene, get world() { return world; }, autopilot, C, toPart(n) { for (const a of race.all) a.part = n; race.enter(n); heard('part', n); }, stop() { manual = true; }, go() { manual = false; last = performance.now(); requestAnimationFrame(frame); }, step(n = 1) { for (let i = 0; i < n; i++) tick(1 / 60); }, draw, start: (id, seed, how = 'practice', level = 0, diff = 'mid') => start(id, seed, how, level, diff), pick, useLevel, sound, volume, best, LEVELS, bubbles, crowd, useLook, bind, voice, useLanguage, misses, get language() { return language(); },
  lines() { // every line the voice can say, in the language in use: tools/voices.py records them
    const all = [...CALLS, ...Object.values(CHEERS).flat()].map(l => line(l, T(l))), add = (id, text, who) => { if (!all.some(l => l.id === id)) all.push({ id, text, who }); };
    for (let n = 1; n < 10; n++) add(`lives-${n}`, lifeLeft(n)); LEVELS.forEach((l, i) => add(`level-${i + 1}`, L`Level ${i + 1}: ${l.name}`)); for (const k in MOVES) add('move-' + k, L`${MOVES[k].name}!`); for (const o of [...OUCH.map(o => o[1]), 'Ouch']) add('ouch-' + o, L`${o}!`);
    for (const l of [...Object.values(TRIALS).map(t => t.brief), ...Object.values(JOB), ...Object.values(FAIL).map(f => f[1])]) add(l, T(l)); for (const n of [1, 2]) { add('lap-' + n, L`Lap ${n} of ${3}`); add('part-' + n, L`Part ${n} of ${3}`); } add('lap-last', T('Last lap!')); add('part-last', T('Last part!')); for (const n of [2, 3, 4, 5, 6]) add('place-' + n, L`You finished ${NTH[n]}`);
    const now = language(), who = { me: 'rusk', rivals: ['dash', 'nilo', 'pira', 'tiko', 'brakk'], friends: ['dash'], left: ['nilo'] }; setLanguage('en'); const told = Object.values(scenes(who)).flat().flatMap(q => (q.aloud || [q.say]).map(l => [l, q.voice])); setLanguage(now); for (const [l, w] of told) add(l, T(l), w); for (const id of PLAYABLE) add(ANIMALS[id].why, T(ANIMALS[id].why)); return all;
  } };
