// The course map: the whole course from above, which you can drag and zoom while the race waits.
// Map coordinates are metres, x to the right and y down. onMap() gives the place of every point of the course: see track.js.
import * as C from './course.js';
import { MAP } from './map.js';
import { onMap, setTrack, track } from './track.js';
import { T, L, rtl } from './i18n.js';
const WEST = -40, EAST = 1150, SIDE = 80, W = EAST - WEST, H = SIDE * 2, FINE = 1.5; // the land is measured once a metre, and drawn with FINE dots a metre
const LAND = {
  forest: { grass: [92, 124, 62], path: [168, 137, 94], rock: [122, 116, 100], sea: [70, 150, 180] },
  lake:   { grass: [112, 138, 74], path: [184, 158, 112], rock: [140, 130, 108], sea: [58, 142, 178] },
  cliffs: { grass: [128, 124, 82], path: [178, 146, 108], rock: [126, 96, 76], sea: [70, 150, 180] },
  snow:   { grass: [216, 226, 236], path: [184, 196, 210], rock: [136, 146, 160], sea: [110, 170, 200] },
  summit: { grass: [196, 208, 222], path: [176, 178, 184], rock: [124, 124, 138], sea: [110, 170, 200] },
};
let base = null, baseOf = '', box = { x0: 0, y0: 0, x1: 1, y1: 1 };
// The land itself, lit from the top left so that hills and cliffs show: first as if the path were straight, then laid along its shape.
function land() {
  const of = C.scene + track.id; if (baseOf === of) return base; baseOf = of;
  const T = LAND[C.scene], water = C.S.water, hgt = new Float32Array(W * H), flat = new Uint8Array(W * H * 3);
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) hgt[j * W + i] = C.ground(WEST + i, j - SIDE);
  for (let i = 0; i < W; i++) { const s = WEST + i; for (let j = 0; j < H; j++) {
    const u = j - SIDE, a = Math.abs(u), k = j * W + i, h = hgt[k], dx = hgt[k + (i < W - 1 ? 1 : 0)] - hgt[k - (i ? 1 : 0)], dy = hgt[k + (j < H - 1 ? W : 0)] - hgt[k - (j ? W : 0)];
    const steep = Math.hypot(dx, dy) / 2, rock = Math.min(1, Math.max(0, (steep - 0.5) / 0.7)), path = Math.min(1, Math.max(0, (9 - a) / 2)), pit = C.inTrench(s);
    let r = [0, 1, 2].map(n => T.grass[n] + (T.path[n] - T.grass[n]) * path), light = 1 + Math.max(-0.42, Math.min(0.36, (dx + dy) * 0.16));
    r = r.map((v, n) => v + (T.rock[n] - v) * rock); if (C.S.left && u < 0 || C.S.right && u > 0) light *= 1 - Math.min(0.6, Math.max(0, C.land(s, 0) - h - 3) / 40);
    if ((water !== undefined && u < -10 && h < water) || (C.S.ford !== undefined && s > C.FORD.a && s < C.FORD.b && h < C.S.ford) || (pit === 'stream' && h < C.land(s, u) - 1.5) || s > 1096 && !track.loop) { r = T.sea; light = 1 - Math.min(0.35, Math.max(0, (water ?? h) - h) * 0.05); }
    else if (pit === 'gap' && h < C.land(s, u) - 1.5) { r = [30, 24, 20]; light = 1; }
    if (a > C.EDGE) light *= 0.72;
    for (let n = 0; n < 3; n++) flat[k * 3 + n] = Math.min(255, r[n] * light);
  } }
  const from = track.loop ? -8 : WEST, to = track.loop ? 1045 : EAST - 1, b = box = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (let s = from; s < to; s += 3) for (const u of [-SIDE, SIDE - 1]) { const p = onMap(s, u); b.x0 = Math.min(b.x0, p.x); b.x1 = Math.max(b.x1, p.x); b.y0 = Math.min(b.y0, p.y); b.y1 = Math.max(b.y1, p.y); }
  const w = Math.ceil((b.x1 - b.x0) * FINE) + 2, h = Math.ceil((b.y1 - b.y0) * FINE) + 2, near = new Uint8Array(w * h).fill(255); base = document.createElement('canvas'); base.width = w; base.height = h;
  const g = base.getContext('2d'), img = g.createImageData(w, h), at = new Float32Array(H * 3 + 3);
  for (let j = 0; j < H * 3; j++) at[j] = j / 3 - SIDE;
  for (let s = from; s < to; s += 0.17) { const o = onMap(s, 0), x0 = o.x, y0 = o.y, c = Math.cos(o.h), n = Math.sin(o.h), mr = onMap(s, 1).m, ml = onMap(s, -1).m, i = Math.floor(s - WEST);
    for (let j = 0; j < H * 3; j++) { const u = at[j], m = u > 0 ? mr : ml, v = m > 900 ? u : m * Math.tanh(u / m), px = Math.round((x0 - n * v - b.x0) * FINE), py = Math.round((y0 + c * v - b.y0) * FINE), q = py * w + px, d = Math.abs(u); if (px < 0 || px >= w || q < 0 || d >= near[q]) continue; // where two parts meet, the nearer path wins
      near[q] = d; const k = (Math.floor(j / 3) * W + i) * 3; img.data[q * 4] = flat[k]; img.data[q * 4 + 1] = flat[k + 1]; img.data[q * 4 + 2] = flat[k + 2]; img.data[q * 4 + 3] = 255; } }
  g.putImageData(img, 0, 0); return base;
}

export function makeChart(cv) {
  const view = { x: 0, y: 0, k: 1 }, fit = () => { land(); return Math.max(0.2, Math.min(cv.clientWidth / (box.x1 - box.x0 + 30), cv.clientHeight / (box.y1 - box.y0 + 10))); }, max = 14;
  function clamp() { view.k = Math.max(fit(), Math.min(max, view.k)); const hx = cv.clientWidth / 2 / view.k, hy = cv.clientHeight / 2 / view.k, mid = (a, b, h, v) => b - a < 2 * h ? (a + b) / 2 : Math.max(a + h, Math.min(b - h, v)); view.x = mid(box.x0, box.x1, hx, view.x); view.y = mid(box.y0, box.y1, hy, view.y); }
  const chart = {
    view, get least() { return fit(); },
    whole() { view.k = fit(); clamp(); },
    find(race) { const p = onMap(race.player.s, race.player.u); view.k = 6; view.x = p.x + 20 * Math.cos(p.h); view.y = p.y + 20 * Math.sin(p.h); clamp(); },
    pan(dx, dy) { view.x -= dx / view.k; view.y -= dy / view.k; clamp(); },
    zoom(f, px = cv.clientWidth / 2, py = cv.clientHeight / 2) { const ox = (px - cv.clientWidth / 2) / view.k, oy = (py - cv.clientHeight / 2) / view.k, x = view.x + ox, y = view.y + oy, k = view.k; view.k = Math.max(fit(), Math.min(max, k * f)); view.x = x - ox * k / view.k; view.y = y - oy * k / view.k; clamp(); },
    draw(race, tones) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; setTrack(race.level.track); const d = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d');
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      clamp(); const k = view.k, at = (s, u) => { const p = onMap(s, u); return [w / 2 + (p.x - view.x) * k, h / 2 + (p.y - view.y) * k]; }, line = (s, u0, u1, wide, c) => { g.strokeStyle = c; g.lineWidth = wide; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...at(s, u0)); g.lineTo(...at(s, u1)); g.stroke(); }, m = v => v * k, on = (x, y, r = 20) => x > -r && x < w + r && y > -r && y < h + r;
      g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#1a2416'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const pic = land(); g.drawImage(pic, w / 2 + (box.x0 - view.x) * k, h / 2 + (box.y0 - view.y) * k, pic.width / FINE * k, pic.height / FINE * k);
      const disc = (x, y, r, c, rim) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (rim) { g.strokeStyle = rim; g.lineWidth = 3; g.stroke(); } g.fillStyle = c; g.fill(); };
      const strip = (a, b, u, wide, c) => { g.strokeStyle = c; g.lineWidth = Math.max(2.5, m(wide)); g.lineCap = 'butt'; g.beginPath(); for (let s = a; s <= b; s += Math.max(1, (b - a) / 40)) s === a ? g.moveTo(...at(s, u)) : g.lineTo(...at(s, u)); g.lineTo(...at(b, u)); g.stroke(); };
      const white = C.scene === 'snow' || C.scene === 'summit';
      if (k > 0.9) for (const t of race.woods) { const [x, y] = at(t.s, t.u); if (on(x, y)) disc(x, y, Math.max(1.2, m(t.kind < 3 ? [2.4, 1.9, 1.5][t.kind] * t.k : t.k * 0.9)), t.kind > 2 ? '#8b8576' : white ? ['#7f8f86', '#3f5e55', '#8d9a8c'][t.kind] : ['#5c7a30', '#33553a', '#8a9d42'][t.kind], k > 4 ? 'rgba(20,30,14,.35)' : null); }
      for (const p of C.PLATFORMS) strip(p.a, p.b, p.u, p.w * 2, '#d9b47c'); strip(C.TUNNEL.a, C.TUNNEL.b, C.TUNNEL.u, 3.4, 'rgba(36,26,17,.8)');
      if (C.scene === 'lake') for (const [s, u] of C.WHIRLS) { const [x, y] = at(s, u); g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.5; for (const r of [1.5, 3]) { g.beginPath(); g.arc(x, y, Math.max(2 * r, m(r)), r, r + 5); g.stroke(); } }
      // obstacles only show when you are close enough to tell them apart
      if (k > 2.2) for (const i of race.items) { const [x, y] = at(i.s, i.u ?? 0); if (i.gone || !on(x, y, 90)) continue;
        if (i.type === 'ring' || i.type === 'cave') { const t = Math.max(3, m(i.len || 0.9)), W = i.len ? C.CAVE.wide : C.WIDE, v = i.len ? C.CAVE.w : C.HOOP, mid = i.s + (i.len || 0) / 2; line(mid, -W, W, t, i.len ? '#6f685d' : MAP.ROUND); line(mid, i.gate - v, i.gate + v, t, MAP.GO); }
        else if (C.SWEEP[i.type]) { line(i.s, -C.SWEEP[i.type].wide, C.SWEEP[i.type].wide, 2, 'rgba(255,90,60,.6)'); disc(x, y, Math.max(4, m(i.r)), i.type === 'pend' ? '#b98a5a' : '#f2f8ff', MAP.ROUND); } else if (i.type === 'bolt') { if (i.state === 'burn') disc(x, y, Math.max(3, m(i.r)), '#ff8a2a', MAP.ROUND); }
        else if (i.type === 'raft') line(i.s, -20, 20, 4, MAP.SLIDE);
        else if (C.CROSS.includes(i.type)) line(i.s, i.u0, i.u1, Math.max(3, m(0.9)), i.type === 'branch' || i.type === 'flame' ? MAP.SLIDE : MAP.JUMP);
        else if (i.type === 'side') { const t = Math.max(3, m(0.9)); g.fillStyle = MAP.ROUND; g.beginPath(); g.moveTo(x, y - t); g.lineTo(x + t, y + t * 0.8); g.lineTo(x - t, y + t * 0.8); g.closePath(); g.fill(); }
        else if (i.type === 'mud') disc(x, y, m(i.r), i.ice ? '#a9dcf2' : '#5a4128'); else if (i.type === 'hole') disc(x, y, m(i.r), '#120c08', MAP.ROUND); else if (i.type === 'geyser') disc(x, y, Math.max(3, m(i.r)), '#7fd0ee', MAP.ROUND); else if (i.type === 'thin') disc(x, y, m(i.r), '#cdeefb', MAP.ROUND); else if (i.type === 'food') disc(x, y, Math.max(2, m(i.pts > 10 ? 0.7 : 0.45)), '#ffe487', 'rgba(60,40,10,.5)'); else if (i.type === 'leaf') disc(x, y, Math.max(3, m(0.7)), '#8dff7a', '#1b3a14');
        else if (['rock', 'stump', 'trap'].includes(i.type)) disc(x, y, Math.max(3, m(0.95)), MAP.ROUND, 'rgba(20,14,8,.6)'); else if (i.type === 'fall' && i.state === 'down') disc(x, y, Math.max(3, m(0.95)), MAP.JUMP, 'rgba(20,14,8,.6)'); else if (i.type === 'thorn' || i.type === 'toadstool') disc(x, y, Math.max(2, m(0.7)), '#5f8f3c'); }
      const p = race.player, post = (s, c) => line(s, -11, 11, 3, c);
      if (k > 1.8) for (const s of C.CHECKPOINTS) if (s) post(s, s <= p.checkpoint ? '#ffffffd0' : '#ffffff70'); post(0, '#ffffff'); post(race.end_, '#ffc65c');
      // names, most important first; one that would cover another is left out until you zoom in
      const taken = [], names = []; const name = (text, x, y, tone, up = 1) => names.push([text, x, y, tone, up]);
      const label = ([text, x, y, tone, up]) => { if (!text) return; g.direction = rtl() ? 'rtl' : 'ltr'; g.textAlign = 'left'; g.font = "700 15px 'Alegreya Sans',Cairo,system-ui,sans-serif"; const tw = g.measureText(text).width + 14, bx = Math.max(4, Math.min(w - tw - 4, x - tw / 2)); for (const by of up > 0 ? [y - 36, y + 13] : [y + 13, y - 36]) { if (x < -8 || x > w + 8 || by < 0 || by + 24 > h || taken.some(t => bx < t[0] + t[2] && bx + tw > t[0] && by < t[1] + 24 && by + 24 > t[1])) continue; taken.push([bx, by, tw]); g.fillStyle = 'rgba(20,26,16,.86)'; g.beginPath(); g.roundRect(bx, by, tw, 24, 7); g.fill(); g.fillStyle = tone; g.textBaseline = 'middle'; g.fillText(text, bx + 7, by + 12.5); return; } };
      for (const r of race.rivals) { if (r.part !== race.part) continue; const [x, y] = at(r.s, r.u); disc(x, y, 7, tones[r.id] || '#fff', '#1b140d'); name(T(r.name), x, y, '#fff', -1); }
      for (const t of race.trials) if (t.part === race.part) disc(...at(t.s, 0), 8, t.state === 'won' ? '#8fe07a' : t.state === 'open' || t.state === 'on' ? '#b98bff' : '#6a5a80', '#2a1a48');
      for (const q of race.missions) { if (q.part !== race.part) continue; const [x, y] = at(q.s, q.u); if (q.state === 'on') for (const [n, [s, u]] of (q.marks || q.acorns || []).entries()) if (!q.got.includes(n)) disc(...at(s, u), 5, '#7fd0ff', '#123'); disc(x, y, 8, q.state === 'won' ? '#8fe07a' : q.state === 'lost' ? '#9a9a90' : '#7fd0ff', '#10222e'); name(q.state === 'won' ? L`${q.name}, won` : q.state === 'lost' ? L`${q.name}, over` : T(q.name), x, y, '#a9e0ff'); }
      for (const q of C.PLACES) { const [x, y] = at(q.s, q.u), got = race.found.includes(q.id); disc(x, y, 9, got ? '#ffc65c' : '#3a321e', '#ffc65c'); if (got) name(T(q.name), x, y, '#ffd685', q.u < 0 ? 1 : -1); else { g.fillStyle = '#ffd685'; g.font = "800 14px Alegreya,serif"; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('?', x, y + 0.5); g.textAlign = 'left'; } }
      name(race.part ? track.loop ? L`Start of lap ${race.part + 1}` : T('Out of the cave') : T('Start'), ...at(0, -10), '#fff'); name(race.end_ === C.LENGTH ? T('Finish') : track.loop ? '' : L`Cave to part ${race.part + 2}`, ...at(race.end_, -10), '#fff'); if (C.S.ford !== undefined) name(T('Water with floating logs'), ...at(196, 12), '#c6e8f4', -1); name(T('Stream'), ...at(465, 12), '#c6e8f4', -1); name(T('Gap with vines'), ...at(699, 12), '#e8d9c4', -1); name(T('Root tunnel'), ...at(563, 16), '#e8d9c4', -1); name(T('High path'), ...at(905, 7), '#e8d9c4', -1);
      if (C.scene === 'summit') name(T('Rope bridge'), ...at(699, 14), '#e8d9c4', -1);
      const [x, y] = at(p.s, p.u), r = 11; taken.push([x - r - 2, y - r - 2, 2 * r + 4]); g.fillStyle = '#fff'; g.strokeStyle = '#1b140d'; g.lineWidth = 3; g.save(); g.translate(x, y); g.rotate(onMap(p.s, p.u).h); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.8, -r * 0.8); g.lineTo(-r * 0.35, 0); g.lineTo(-r * 0.8, r * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore();
      label([T('You'), x, y, '#fff', 1]); names.forEach(label); chart.names = taken.length;
    },
  };
  return chart;
}
