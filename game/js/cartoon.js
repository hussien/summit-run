// Turns the part of a photo inside the oval into a cartoon face. Everything happens here in the browser: nothing is sent anywhere.
const N = 192, step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// Read a picture file and make it small enough to work with. Phones store the turn of a photo beside it, so the browser is asked to apply it.
export async function readPhoto(file) {
  let pic; try { pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { const url = URL.createObjectURL(file); try { pic = new Image(); pic.src = url; await pic.decode(); } finally { URL.revokeObjectURL(url); } }
  const w = pic.width, h = pic.height, k = Math.min(1, 900 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); cv.getContext('2d').drawImage(pic, 0, 0, cv.width, cv.height); pic.close?.(); return cv;
}

// A first guess of where the face is: the largest patch in the colours skin can have. The player corrects it by hand.
export function guess(photo) {
  const W = photo.width, H = photo.height, k = 72 / Math.max(W, H), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(photo, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const r = d[i * 4], G = d[i * 4 + 1], b = d[i * 4 + 2], cb = 128 - 0.169 * r - 0.331 * G + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * G - 0.081 * b; on[i] = r > 40 && r > G && G > b * 0.85 && r - b < r * 0.62 && cb > 85 && cb < 127 && cr > 134 && cr < 166 ? 1 : 0; }
  let best = null; for (let i = 0; i < w * h; i++) if (on[i] === 1) { const q = [i]; on[i] = 2; let mx = 0, mw = 0, n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; while (q.length) { const j = q.pop(), x = j % w, y = (j - x) / w, l = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) ** 3; n++; mx += x * l; mw += l; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < w && b < h && on[b * w + a] === 1) { on[b * w + a] = 2; q.push(b * w + a); } } const c = { n, mid: mx / mw, x0, x1, y0, y1, worth: n * (1.3 - (y0 + y1) / 2 / h) }; if (!best || c.worth > best.worth) best = c; } // faces are usually in the upper half
  if (!best || best.n < w * h * 0.02 || best.n > w * h * 0.75) return { x: W / 2, y: H * 0.45, size: Math.min(W, H) * 0.75 };
  const bw = best.x1 - best.x0 + 1, tall = Math.min(best.y1 - best.y0 + 1, bw * 1.4); return { x: (best.mid + 0.5) / k, y: (best.y0 + tall / 2) / k, size: Math.max(bw / 0.74, tall / 0.96) / k * 0.72 };
}

// Smooth flat patches with crisp borders: every point takes the calmest of the four squares around it.
function patches(src, rad) {
  const out = new Float32Array(src.length);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let low = 1e9, R = 0, G = 0, B = 0;
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - rad), x1 = Math.min(N - 1, q & 1 ? x + rad : x), y0 = Math.max(0, q & 2 ? y : y - rad), y1 = Math.min(N - 1, q & 2 ? y + rad : y); let n = 0, r = 0, g = 0, b = 0, l2 = 0;
      for (let j = y0; j <= y1; j++) for (let i = x0, k = (j * N + x0) * 3; i <= x1; i++, k += 3) { const a = src[k], c = src[k + 1], e = src[k + 2], l = a + c + e; r += a; g += c; b += e; l2 += l * l; n++; }
      const m = (r + g + b) / n, v = l2 / n - m * m; if (v < low) { low = v; R = r / n; G = g / n; B = b / n; }
    }
    const k = (y * N + x) * 3; out[k] = R; out[k + 1] = G; out[k + 2] = B;
  }
  return out;
}
function blur(src, s) { // soft copy of a grey picture
  const r = Math.ceil(s * 2.5), w = []; let t = 0; for (let i = -r; i <= r; i++) t += w[i + r] = Math.exp(-i * i / 2 / s / s); const a = new Float32Array(N * N), b = new Float32Array(N * N), c = v => v < 0 ? 0 : v > N - 1 ? N - 1 : v;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let i = -r; i <= r; i++) v += src[y * N + c(x + i)] * w[i + r]; a[y * N + x] = v / t; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let i = -r; i <= r; i++) v += a[c(y + i) * N + x] * w[i + r]; b[y * N + x] = v / t; } return b;
}

// view: the middle (x, y) and the side (size) of the square to use, in points of the photo.
export function cartoon(photo, view) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#b9a28f'; g.fillRect(0, 0, N, N); g.imageSmoothingQuality = 'high'; const k = N / view.size; g.drawImage(photo, N / 2 - view.x * k, N / 2 - view.y * k, photo.width * k, photo.height * k);
  const img = g.getImageData(0, 0, N, N), d = img.data, oval = (x, y) => Math.hypot((x / N - 0.5) / 0.4, (y / N - 0.5) / 0.49), grey = new Float32Array(N * N), inside = [];
  for (let i = 0; i < N * N; i++) { grey[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255; if (oval(i % N, Math.floor(i / N)) < 0.85) inside.push(grey[i]); }
  inside.sort((a, b) => a - b); const lo = inside[Math.floor(inside.length * 0.03)], hi = inside[Math.floor(inside.length * 0.97)], gain = Math.min(1.9, 0.86 / Math.max(0.12, hi - lo)), base = lo * 0.75; // dark or pale photos get their light back
  const px = new Float32Array(N * N * 3); for (let i = 0; i < N * N; i++) { for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.max(0, Math.min(1, (d[i * 4 + c] / 255 - base) * (1 + (gain - 1) * 0.6) + 0.03)); grey[i] = Math.max(0, Math.min(1, (grey[i] - lo) * gain)); }
  const flatP = patches(patches(px, 4), 3), near = blur(grey, 1.1), wide = blur(grey, 2.6), STEPS = 6;
  for (let i = 0; i < N * N; i++) {
    let r = flatP[i * 3], G = flatP[i * 3 + 1], b = flatP[i * 3 + 2]; const l = 0.3 * r + 0.59 * G + 0.11 * b, t = l * STEPS, f = Math.floor(t), q = (f + step(0.3, 0.7, t - f)) / STEPS, m = (l * 0.4 + q * 0.6) / Math.max(0.02, l);
    const ink = 1 - 0.82 * step(0.02, 0.085, wide[i] - near[i]), sat = 1.32; [r, G, b] = [r, G, b].map(v => Math.max(0, Math.min(1, (l + (v - l) * sat) * m * ink)));
    d[i * 4] = r * 240; d[i * 4 + 1] = G * 234; d[i * 4 + 2] = b * 226; d[i * 4 + 3] = 255 * (1 - step(0.82, 1, oval(i % N, Math.floor(i / N))));
  }
  // the colour of the skin, from the cheeks, the forehead and the nose: the middle value, so that hair and shadows do not count
  const pick = [[], [], []]; for (const [x, y] of [[0.3, 0.6], [0.7, 0.6], [0.5, 0.26], [0.5, 0.56]]) for (let j = -7; j <= 7; j += 2) for (let i = -7; i <= 7; i += 2) { const o = (Math.round(y * N + j) * N + Math.round(x * N + i)) * 4; for (let c = 0; c < 3; c++) pick[c].push(d[o + c]); }
  const skin = pick.map(l => l.sort((a, b) => a - b)[Math.floor(l.length * 0.45)]), lit = (skin[0] * 0.3 + skin[1] * 0.59 + skin[2] * 0.11) || 1, calm = Math.min(1, 178 / lit); // sunlight in the game would turn a pale tone white
  for (let i = 0; i < N * N * 4; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, k = step(0.5, 0.72, l / lit) * 0.6, m = Math.max(0.72, Math.min(1.1, l / lit)); for (let c = 0; c < 3; c++) d[i + c] += (Math.min(255, skin[c] * m) - d[i + c]) * k; } // calmer, more even skin, while eyes, brows and lips keep their colour
  g.putImageData(img, 0, 0); return { face: cv, tone: '#' + skin.map((v, i) => Math.round(Math.min(255, v * calm * [1.06, 0.98, 0.9][i])).toString(16).padStart(2, '0')).join('') };
}
