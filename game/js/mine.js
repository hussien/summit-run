// Recordings that the player makes: the name of the rider, and cheers in each language. They stay in this browser (IndexedDB) and are never sent.
// A clip is { rate, data: Int16Array, name }. The keys are 'name' and '<language>/<line>', with the lines of OWN.
import { OWN } from './lines.js';
const RATE = 24000, LONGEST = 5, base = () => new Promise((yes, no) => { const q = indexedDB.open('summit-run-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('clips'); q.onsuccess = () => yes(q.result); q.onerror = q.onblocked = () => no(q.error); });
const ask = async (mode, f) => { const db = await base(); try { return await new Promise((yes, no) => { const t = db.transaction('clips', mode), q = f(t.objectStore('clips')); t.oncomplete = () => yes(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
// Cuts the silence at both ends and evens the loudness, like the recordings of the game. Nothing comes back when there is no voice in it.
export function tidy(x, rate) {
  const step = Math.round(rate / 100), loud = []; for (let i = 0; i + step <= x.length; i += step) { let s = 0; for (let k = 0; k < step; k++) s += x[i + k] ** 2; loud.push(Math.sqrt(s / step)); }
  const top = Math.max(0, ...loud), quiet = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.1)] || 0, line = Math.max(top * 0.09, Math.min(quiet * 2.5, top * 0.4)); if (top < 0.006) return null;
  const on = loud.map(v => v > line), from = on.findIndex((v, i) => v && on[i + 1] && on[i + 2]); if (from < 0) return null; const to = on.lastIndexOf(true), a = Math.max(0, (from - 4) * step), b = Math.min(x.length, (to + 9) * step), voiced = loud.filter((v, i) => on[i]);
  const level = Math.sqrt(voiced.reduce((s, v) => s + v * v, 0) / voiced.length), out = new Int16Array(b - a), edge = Math.round(rate * 0.01); for (let i = a; i < b; i++) out[i - a] = Math.tanh(x[i] * 0.17 / level) * 32000 * Math.min(1, (i - a) / edge, (b - 1 - i) / edge); return out;
}
export function makeMine() {
  const clips = new Map(); let live = null;
  const api = {
    kept: true, // false: this browser keeps nothing, so the recordings last until the page is closed
    ready: (async () => { try { const [keys, all] = await Promise.all([ask('readonly', s => s.getAllKeys()), ask('readonly', s => s.getAll())]); keys.forEach((k, i) => { if (!clips.has(k) && all[i]?.data instanceof Int16Array) clips.set(k, all[i]); }); } catch { api.kept = false; } })(),
    get: key => clips.get(key), has: key => clips.has(key), get live() { return !!live; },
    async put(key, clip) { clips.set(key, clip); try { await ask('readwrite', s => s.put(clip, key)); } catch { api.kept = false; } },
    async drop(key) { clips.delete(key); try { await ask('readwrite', s => s.delete(key)); } catch {} },
    // Any sound the browser can read becomes a clip.
    async read(blob) {
      const far = new OfflineAudioContext(1, 1, RATE), b = await far.decodeAudioData(await blob.arrayBuffer()), n = Math.min(b.length, RATE * 20), x = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / b.numberOfChannels; }
      const data = tidy(x, RATE); return data && { rate: RATE, data: data.slice(0, RATE * LONGEST) };
    },
    // Starts the microphone. The promise gives the recording when `stop` is called, or after some seconds.
    async record(started) {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new DOMException('no microphone', 'NotFoundError');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), off = () => { for (const t of stream.getTracks()) t.stop(); };
      try { const r = new MediaRecorder(stream), parts = []; r.ondataavailable = e => parts.push(e.data); const done = new Promise((yes, no) => { r.onstop = () => yes(new Blob(parts, { type: r.mimeType })); r.onerror = () => no(new Error('recorder')); }); live = r; r.start(); started(); const limit = setTimeout(() => api.stop(), LONGEST * 1000); try { return await done; } finally { clearTimeout(limit); } } finally { live = null; off(); }
    },
    stop() { if (live && live.state !== 'inactive') live.stop(); },
    lines: lang => OWN.filter(l => clips.has(`${lang}/${l}`)),
  };
  return api;
}
