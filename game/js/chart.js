// The course map: the whole course from above, which you can drag and zoom while the race waits.
// Map coordinates are metres: x along the course, y across it (right of the path is down).
import * as C from './course.js';
import { MAP } from './map.js';
const WEST = -40, EAST = 1150, TOP = -92, LOW = 78, W = EAST - WEST, H = LOW - TOP;
const LAND = {
  forest: { grass: [92, 124, 62], path: [168, 137, 94], rock: [122, 116, 100], sea: [70, 150, 180] },
  lake:   { grass: [112, 138, 74], path: [184, 158, 112], rock: [140, 130, 108], sea: [58, 142, 178] },
  cliffs: { grass: [128, 124, 82], path: [178, 146, 108], rock: [126, 96, 76], sea: [70, 150, 180] },
  snow:   { grass: [216, 226, 236], path: [184, 196, 210], rock: [136, 146, 160], sea: [110, 170, 200] },
  summit: { grass: [196, 208, 222], path: [176, 178, 184], rock: [124, 124, 138], sea: [110, 170, 200] },
};
let base = null, baseOf = '';
// The land itself: one dot per square metre, lit from the top left so that hills and cliffs show.
function land() {
  if (baseOf === C.scene) return base;
  base = document.createElement('canvas'); base.width = W; base.height = H; baseOf = C.scene;
  const g = base.getContext('2d'), img = g.createImageData(W, H), T = LAND[C.scene], water = C.S.water, hgt = new Float32Array(W * H);
  for (let i = 0; i < W; i++) { const s = WEST + i, c = C.centre(s); for (let j = 0; j < H; j++) hgt[j * W + i] = C.ground(s, TOP + j - c); }
  for (let i = 0; i < W; i++) { const s = WEST + i, c = C.centre(s); for (let j = 0; j < H; j++) {
    const u = TOP + j - c, a = Math.abs(u), k = j * W + i, h = hgt[k], dx = hgt[k + (i < W - 1 ? 1 : 0)] - hgt[k - (i ? 1 : 0)], dy = hgt[k + (j < H - 1 ? W : 0)] - hgt[k - (j ? W : 0)];
    const steep = Math.hypot(dx, dy) / 2, rock = Math.min(1, Math.max(0, (steep - 0.5) / 0.7)), path = Math.min(1, Math.max(0, (9 - a) / 2)), pit = C.inTrench(s);
    let r = [0, 1, 2].map(n => T.grass[n] + (T.path[n] - T.grass[n]) * path), light = 1 + Math.max(-0.42, Math.min(0.36, (dx + dy) * 0.16));
    r = r.map((v, n) => v + (T.rock[n] - v) * rock); if (C.S.left && u < 0 || C.S.right && u > 0) light *= 1 - Math.min(0.6, Math.max(0, C.land(s, 0) - h - 3) / 40);
    if ((water !== undefined && u < -10 && h < water) || (C.S.ford !== undefined && s > C.FORD.a && s < C.FORD.b && h < C.S.ford) || (pit === 'stream' && h < C.land(s, u) - 1.5) || s > 1096) { r = T.sea; light = 1 - Math.min(0.35, Math.max(0, (water ?? h) - h) * 0.05); }
    else if (pit === 'gap' && h < C.land(s, u) - 1.5) { r = [30, 24, 20]; light = 1; }
    if (a > C.EDGE) light *= 0.72;
    img.data.set([r[0] * light, r[1] * light, r[2] * light, 255], k * 4);
  } }
  g.putImageData(img, 0, 0); return base;
}

export function makeChart(cv) {
  const view = { x: 550, y: -7, k: 1 }, fit = () => Math.max(0.2, Math.min(cv.clientWidth / (W + 30), cv.clientHeight / H)), max = 14;
  function clamp() { view.k = Math.max(fit(), Math.min(max, view.k)); const hx = cv.clientWidth / 2 / view.k, hy = cv.clientHeight / 2 / view.k, mid = (a, b, h, v) => b - a < 2 * h ? (a + b) / 2 : Math.max(a + h, Math.min(b - h, v)); view.x = mid(WEST, EAST, hx, view.x); view.y = mid(TOP, LOW, hy, view.y); }
  const chart = {
    view, get least() { return fit(); },
    whole() { view.k = fit(); clamp(); },
    find(race) { const p = race.player; view.k = 6; view.x = p.s + 20; view.y = C.centre(p.s) + p.u; clamp(); },
    pan(dx, dy) { view.x -= dx / view.k; view.y -= dy / view.k; clamp(); },
    zoom(f, px = cv.clientWidth / 2, py = cv.clientHeight / 2) { const ox = (px - cv.clientWidth / 2) / view.k, oy = (py - cv.clientHeight / 2) / view.k, x = view.x + ox, y = view.y + oy, k = view.k; view.k = Math.max(fit(), Math.min(max, k * f)); view.x = x - ox * k / view.k; view.y = y - oy * k / view.k; clamp(); },
    draw(race, tones) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d');
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      clamp(); const k = view.k, X = s => w / 2 + (s - view.x) * k, Y = (s, u) => h / 2 + (C.centre(s) + u - view.y) * k, m = v => v * k, on = (x, y, r = 20) => x > -r && x < w + r && y > -r && y < h + r;
      g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#1a2416'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(land(), X(WEST), h / 2 + (TOP - view.y) * k, W * k, H * k);
      const disc = (x, y, r, c, rim) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (rim) { g.strokeStyle = rim; g.lineWidth = 3; g.stroke(); } g.fillStyle = c; g.fill(); };
      const strip = (a, b, u, wide, c) => { g.strokeStyle = c; g.lineWidth = Math.max(2.5, m(wide)); g.lineCap = 'butt'; g.beginPath(); for (let s = a; s <= b; s += Math.max(1, (b - a) / 40)) s === a ? g.moveTo(X(s), Y(s, u)) : g.lineTo(X(s), Y(s, u)); g.lineTo(X(b), Y(b, u)); g.stroke(); };
      const white = C.scene === 'snow' || C.scene === 'summit';
      if (k > 0.9) for (const t of race.woods) { const x = X(t.s), y = Y(t.s, t.u); if (on(x, y)) disc(x, y, Math.max(1.2, m(t.kind < 3 ? [2.4, 1.9, 1.5][t.kind] * t.k : t.k * 0.9)), t.kind > 2 ? '#8b8576' : white ? ['#7f8f86', '#3f5e55', '#8d9a8c'][t.kind] : ['#5c7a30', '#33553a', '#8a9d42'][t.kind], k > 4 ? 'rgba(20,30,14,.35)' : null); }
      for (const p of C.PLATFORMS) strip(p.a, p.b, p.u, p.w * 2, '#d9b47c'); strip(C.TUNNEL.a, C.TUNNEL.b, C.TUNNEL.u, 3.4, 'rgba(36,26,17,.8)');
      if (C.scene === 'lake') for (const [s, u] of C.WHIRLS) { const x = X(s), y = Y(s, u); g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.5; for (const r of [1.5, 3]) { g.beginPath(); g.arc(x, y, Math.max(2 * r, m(r)), r, r + 5); g.stroke(); } }
      // obstacles only show when you are close enough to tell them apart
      if (k > 2.2) for (const i of race.items) { const x = X(i.s), y = Y(i.s, i.u ?? 0); if (i.gone || !on(x, y, 90)) continue;
        if (i.type === 'ring' || i.type === 'cave') { const t = Math.max(3, m(i.len || 0.9)), W = i.len ? C.CAVE.wide : C.WIDE, v = i.len ? C.CAVE.w : C.HOOP, bar = (a, b, c) => { g.fillStyle = c; g.fillRect(x - (i.len ? 0 : t / 2), Y(i.s, a), t, Y(i.s, b) - Y(i.s, a)); }; bar(-W, W, i.len ? '#6f685d' : MAP.ROUND); bar(i.gate - v, i.gate + v, MAP.GO); }
        else if (i.type === 'raft') { g.fillStyle = MAP.SLIDE; g.fillRect(x - 2, Y(i.s, -20), 4, Y(i.s, 20) - Y(i.s, -20)); }
        else if (C.CROSS.includes(i.type)) { g.fillStyle = i.type === 'branch' || i.type === 'flame' ? MAP.SLIDE : MAP.JUMP; const a = Y(i.s, i.u0), b = Y(i.s, i.u1), t = Math.max(3, m(0.9)); g.fillRect(x - t / 2, a, t, b - a); }
        else if (i.type === 'mud') disc(x, y, m(i.r), i.ice ? '#a9dcf2' : '#5a4128'); else if (i.type === 'hole') disc(x, y, m(i.r), '#120c08', MAP.ROUND); else if (i.type === 'geyser') disc(x, y, Math.max(3, m(i.r)), '#7fd0ee', MAP.ROUND); else if (i.type === 'thin') disc(x, y, m(i.r), '#cdeefb', MAP.ROUND); else if (i.type === 'food') disc(x, y, Math.max(2, m(i.pts > 10 ? 0.7 : 0.45)), '#ffe487', 'rgba(60,40,10,.5)'); else if (i.type === 'leaf') disc(x, y, Math.max(3, m(0.7)), '#8dff7a', '#1b3a14');
        else if (['rock', 'stump', 'trap'].includes(i.type)) disc(x, y, Math.max(3, m(0.95)), MAP.ROUND, 'rgba(20,14,8,.6)'); else if (i.type === 'fall' && i.state === 'down') disc(x, y, Math.max(3, m(0.95)), MAP.JUMP, 'rgba(20,14,8,.6)'); else if (i.type === 'thorn' || i.type === 'toadstool') disc(x, y, Math.max(2, m(0.7)), '#5f8f3c'); }
      const p = race.player, post = (s, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(X(s), Y(s, -11)); g.lineTo(X(s), Y(s, 11)); g.stroke(); };
      if (k > 1.8) for (const s of C.CHECKPOINTS) if (s) post(s, s <= p.checkpoint ? '#ffffffd0' : '#ffffff70'); post(0, '#ffffff'); post(race.end_, '#ffc65c');
      // names, most important first; one that would cover another is left out until you zoom in
      const taken = [], names = []; const name = (text, x, y, tone, up = 1) => names.push([text, x, y, tone, up]);
      const label = ([text, x, y, tone, up]) => { g.font = "700 15px 'Alegreya Sans',system-ui,sans-serif"; const tw = g.measureText(text).width + 14, bx = Math.max(4, Math.min(w - tw - 4, x - tw / 2)); for (const by of up > 0 ? [y - 36, y + 13] : [y + 13, y - 36]) { if (x < -8 || x > w + 8 || by < 0 || by + 24 > h || taken.some(t => bx < t[0] + t[2] && bx + tw > t[0] && by < t[1] + 24 && by + 24 > t[1])) continue; taken.push([bx, by, tw]); g.fillStyle = 'rgba(20,26,16,.86)'; g.beginPath(); g.roundRect(bx, by, tw, 24, 7); g.fill(); g.fillStyle = tone; g.textBaseline = 'middle'; g.fillText(text, bx + 7, by + 12.5); return; } };
      for (const r of race.rivals) { if (r.part !== race.part) continue; const x = X(r.s), y = Y(r.s, r.u); disc(x, y, 7, tones[r.id] || '#fff', '#1b140d'); name(r.name, x, y, '#fff', -1); }
      for (const t of race.trials) if (t.part === race.part) disc(X(t.s), Y(t.s, 0), 8, t.state === 'won' ? '#8fe07a' : t.state === 'open' || t.state === 'on' ? '#b98bff' : '#6a5a80', '#2a1a48');
      for (const q of race.missions) { if (q.part !== race.part) continue; const x = X(q.s), y = Y(q.s, q.u); if (q.state === 'on') for (const [n, [s, u]] of (q.marks || q.acorns || []).entries()) if (!q.got.includes(n)) disc(X(s), Y(s, u), 5, '#7fd0ff', '#123'); disc(x, y, 8, q.state === 'won' ? '#8fe07a' : q.state === 'lost' ? '#9a9a90' : '#7fd0ff', '#10222e'); name(q.name + (q.state === 'won' ? ', won' : q.state === 'lost' ? ', over' : ''), x, y, '#a9e0ff'); }
      for (const q of C.PLACES) { const x = X(q.s), y = Y(q.s, q.u), got = race.found.includes(q.id); disc(x, y, 9, got ? '#ffc65c' : '#3a321e', '#ffc65c'); if (got) name(q.name, x, y, '#ffd685', q.u < 0 ? 1 : -1); else { g.fillStyle = '#ffd685'; g.font = "800 14px Alegreya,serif"; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('?', x, y + 0.5); g.textAlign = 'left'; } }
      name(race.part ? 'Out of the cave' : 'Start', X(0), Y(0, -10), '#fff'); name(race.end_ === C.LENGTH ? 'Finish' : `Cave to part ${race.part + 2}`, X(race.end_), Y(race.end_, -10), '#fff'); if (C.S.ford !== undefined) name('Water with floating logs', X(196), Y(196, 12), '#c6e8f4', -1); name('Stream', X(465), Y(465, 12), '#c6e8f4', -1); name('Gap with vines', X(699), Y(699, 12), '#e8d9c4', -1); name('Root tunnel', X(563), Y(563, 16), '#e8d9c4', -1); name('High path', X(905), Y(905, 7), '#e8d9c4', -1);
      if (C.scene === 'summit') name('Rope bridge', X(699), Y(699, 14), '#e8d9c4', -1);
      const x = X(p.s), y = Y(p.s, p.u), r = 11; taken.push([x - r - 2, y - r - 2, 2 * r + 4]); g.fillStyle = '#fff'; g.strokeStyle = '#1b140d'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x - r * 0.8, y - r * 0.8); g.lineTo(x - r * 0.35, y); g.lineTo(x - r * 0.8, y + r * 0.8); g.closePath(); g.stroke(); g.fill();
      label(['You', x, y, '#fff', 1]); names.forEach(label); chart.names = taken.length;
    },
  };
  return chart;
}
