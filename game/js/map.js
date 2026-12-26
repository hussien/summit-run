// The small map at the top: the next 45 metres of the path, seen from above. You are at the bottom.
import * as C from './course.js';
const AHEAD = 45, WIDE = 11, JUMP = '#ff9d2e', SLIDE = '#58bdf5', ROUND = '#ff5a45', GO = '#6fe07a';
export const MAP = { GO, JUMP, SLIDE, ROUND };
export function drawMap(cv, race, tones, clock) {
  const g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
  const p = race.player, mid = Math.abs(p.u) > 8 ? p.u - Math.sign(p.u) * 8 : 0, foot = 13, sy = (h - foot) / AHEAD, sx = w / 2 / WIDE, X = u => w / 2 + (u - mid) * sx, Y = s => h - foot - (s - p.s) * sy;
  const band = (a, b, c) => { const y = Y(b), z = Y(a); if (z > 0 && y < h) { g.fillStyle = c; g.fillRect(0, y, w, z - y); } }, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = '#3f5530'; g.fillRect(0, 0, w, h); const sides = [C.S.water !== undefined ? '#3d8fb0' : C.S.left ? '#17120e' : null, C.S.right ? '#17120e' : C.S.wall ? '#6e4f3c' : null]; sides.forEach((c, i) => { if (c && p.s > 40 && p.s < 1000) { g.fillStyle = c; const x = X(i ? 10.4 : -10.4); g.fillRect(i ? x : 0, 0, i ? w - x : x, h); } }); g.fillStyle = '#8f7350'; g.fillRect(X(-8.6), 0, 17.2 * sx, h);
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; g.setLineDash([5, 6]); for (const u of [-3, 3]) { g.beginPath(); g.moveTo(X(u), 0); g.lineTo(X(u), h); g.stroke(); } g.setLineDash([]);
  if (C.S.ford !== undefined) band(C.FORD.from, C.FORD.to, '#3d8fb0'); const end = race.ends[race.part]; if (end < C.LENGTH) band(end - 8, end + 99, '#120c08');
  band(C.STREAM.a, C.STREAM.b, '#3d8fb0'); band(C.GAP.a, C.GAP.b, '#17120e'); if (end === C.LENGTH) band(C.LENGTH, C.LENGTH + 99, '#4a9fc4');
  for (const f of C.PLATFORMS) if (f.b > p.s - 8 && f.a < p.s + AHEAD) { g.fillStyle = '#c79a5f'; g.fillRect(X(f.u - f.w), Y(f.b), f.w * 2 * sx, (f.b - f.a) * sy); }
  if (C.TUNNEL.a < p.s + AHEAD && C.TUNNEL.b > p.s) { g.fillStyle = '#241a11'; g.fillRect(X(C.TUNNEL.u - 2), Y(C.TUNNEL.b), 4 * sx, (C.TUNNEL.b - C.TUNNEL.a) * sy); }
  for (const u of C.VINES) { const y = Y(C.VINE.s - 9); if (y > 0 && y < h) disc(X(u), y, 4, '#a9e06a'); }
  const seen = race.items.filter(i => !i.gone && i.s > p.s - 5 && i.s < p.s + AHEAD + 3);
  for (const i of seen) { const x = X(i.u), y = Y(i.s); if (i.type === 'mud') { g.fillStyle = i.ice ? '#a9dcf2' : '#4a3422'; g.beginPath(); g.ellipse(x, y, i.r * sx, i.r * sy, 0, 0, 7); g.fill(); } if (i.type === 'food') disc(x, y, i.pts > 10 ? 3 : 2, '#ffe487'); if (i.type === 'leaf') disc(x, y, 3.5, '#8dff7a'); if ((i.type === 'thorn' || i.type === 'toadstool') && !i.flat) disc(x, y, 3.5, '#5f8f3c'); }
  for (const i of seen) {
    const x = X(i.u), y = Y(i.s);
    if (i.type === 'ring' || i.type === 'cave') { const t = Math.max(6, (i.len || 0) * sy), top = Y(i.s + (i.len || 0)) - (i.len ? 0 : 3), wide = i.len ? C.CAVE.w : C.HOOP; g.fillStyle = i.len ? '#5b554c' : ROUND; g.fillRect(0, top, w, t); g.fillStyle = GO; g.fillRect(X(i.gate - wide), top - 2, wide * 2 * sx, t + 4); }
    else if (C.SWEEP[i.type]) { g.fillStyle = 'rgba(255,90,60,.3)'; g.fillRect(X(-C.SWEEP[i.type].wide - 1), y - 3, (C.SWEEP[i.type].wide * 2 + 2) * sx, 6); disc(x, y, 9, ROUND); disc(x, y, 6, i.type === 'pend' ? '#b98a5a' : '#f2f8ff'); }
    else if (i.type === 'bolt') { if (i.state !== 'up') { disc(x, y, 9 + (i.state === 'warn' ? Math.sin(clock * 16) * 2 : 0), ROUND); disc(x, y, 6, i.state === 'warn' ? '#fff27a' : '#ff8a2a'); } }
    else if (i.type === 'geyser') { disc(x, y, 7.5, ROUND); disc(x, y, i.state === 'burst' ? 6 : i.state === 'warn' ? 4.5 : 3, i.state === 'still' ? '#3d8fb0' : '#d8f3ff'); }
    else if (i.type === 'thin') { g.fillStyle = i.state === 'broken' ? '#1d5f80' : '#cdeefb'; g.strokeStyle = ROUND; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, i.r * sx, i.r * sy, 0, 0, 7); g.fill(); g.stroke(); }
    else if (i.type === 'side') { g.fillStyle = ROUND; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4.5, y + 4); g.lineTo(x - 4.5, y + 4); g.closePath(); g.fill(); }
    else if (i.type === 'raft') { g.fillStyle = SLIDE; g.fillRect(0, y - 3, w, 6); }
    else if (i.type === 'roll') { if (i.state === 'roll') { disc(x, y, 9, ROUND); disc(x, y, 6, i.hot ? '#ffb13d' : '#fff'); } }
    else if (C.CROSS.includes(i.type)) { g.fillStyle = 'rgba(20,14,8,.55)'; g.fillRect(X(i.u0) - 1, y - 4.5, (i.u1 - i.u0) * sx + 2, 9); g.fillStyle = i.type === 'branch' || i.type === 'flame' ? SLIDE : JUMP; g.fillRect(X(i.u0), y - 3, (i.u1 - i.u0) * sx, 6); }
    else if (i.type === 'rock' || i.type === 'stump' || i.type === 'trap') { disc(x, y, 7, 'rgba(20,14,8,.55)'); disc(x, y, 5.5, ROUND); }
    else if (i.type === 'ball') { if (i.state === 'roll') { disc(x, y, 8, ROUND); disc(x, y, 5.5, '#fff'); } } else if (i.type === 'hole') { disc(x, y, 9, ROUND); disc(x, y, 6.5, '#120c08'); }
    else if (i.type === 'fall' && i.state !== 'up') { if (i.state === 'down') { disc(x, y, 7.5, 'rgba(20,14,8,.55)'); disc(x, y, 6, JUMP); } else { g.strokeStyle = ROUND; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 9 + Math.sin(clock * 12) * 2, 0, 7); g.stroke(); } }
  }
  for (const t of race.trials) if (t.part === race.part && t.s < p.s + AHEAD && t.s + t.len > p.s - 4) { // the animal's own challenge
    const bar = (s, a, b, c, r = 3) => { g.fillStyle = c; g.fillRect(X(a), Y(s) - r, (b - a) * sx, r * 2); }; if (t.state === 'open') { bar(t.s, -t.wide, t.wide, '#b98bff', 2); }
    if (t.pool) band(t.pool.a, t.pool.b, '#3d8fb0'); if (t.pit) { g.fillStyle = '#120c08'; g.fillRect(X(-t.pit.w), Y(t.pit.b), t.pit.w * 2 * sx, (t.pit.b - t.pit.a) * sy); } for (const f of t.forms) if (['ledge', 'beam', 'crown', 'top', 'flow'].includes(f.kind)) { g.fillStyle = f.kind === 'flow' ? '#3d8fb0' : '#c79a5f'; g.fillRect(X(f.u - f.w), Y(f.b), f.w * 2 * sx, (f.b - f.a) * sy); }
    if (t.state === 'open' || t.state === 'on') { for (const w of t.walls || []) if (!w.gone) { bar(w.s, w.u0, w.u1, w.kind === 'gate' ? JUMP : ROUND); if (w.gap !== undefined) bar(w.s, w.gap - w.gw, w.gap + w.gw, GO, 4); } for (const b of t.beams || []) bar(b, t.lane.u - 2, t.lane.u + 2, SLIDE); for (const r of t.rails || []) if (!r.past) bar(r.s, -5.6, 5.6, JUMP); for (const r of t.rocks || []) disc(X(r.u), Y(r.s), 5, ROUND); (t.marks || []).forEach((m, i) => { if (!t.got.includes(i)) disc(X(m.u), Y(m.s), 4.5, '#ffd45c'); }); for (const a of t.mates || []) disc(X(a.u), Y(a.s), 4.5, ROUND); }
  }
  for (const m of race.missions) if (m.state === 'on') for (const [n, [s, u]] of (m.marks || m.acorns || []).entries()) if (!m.got.includes(n)) disc(X(u), Y(s), 4, '#7fd0ff');
  for (const m of race.missions) if (m.state === 'open' && m.part === race.part) { const y = Y(m.s); if (y > 0 && y < h) { g.strokeStyle = '#7fd0ff'; g.lineWidth = 3; g.beginPath(); g.arc(X(m.u), y, 6, 0, 7); g.stroke(); } }
  for (const r of race.rivals) if (r.part === race.part && r.s > p.s - 6 && r.s < p.s + AHEAD && !r.tunnel) { const x = X(r.u), y = Y(r.s); disc(x, y, 5.5, '#1b140d'); disc(x, y, 4, tones[r.id] || '#fff'); }
  const x = X(p.u), y = Y(p.s); g.fillStyle = '#fff'; g.strokeStyle = '#1b140d'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 7, y + 7); g.lineTo(x, y + 3); g.lineTo(x - 7, y + 7); g.closePath(); g.stroke(); g.fill();
}
