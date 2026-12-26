// The voice of the game. It says the race messages and the story in the language in use.
// voice/<language>.mp3 holds all recordings one after the other, and voice/<language>.json says where each one is: { line: [first byte, bytes] }.
// A line without a recording is read by the voice of the device, if it has one for that language.
// Recordings of the player (mine.js) come before all of these.
import { inLatin, isArabic } from './names.js';
const PITCH = { brakk: 0.93, tumo: 0.95 };
// Some places that keep files put a label (ID3) in front of an MP3. The index counts from behind it.
const label = async file => { const b = new Uint8Array(await file.slice(0, 10).arrayBuffer()); return b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0; };
// Makes a recording faster (above 1) or slower (below 1) and keeps the pitch: it lays short overlapping pieces closer together or
// further apart, and moves each piece a little to where the sound wave fits the one before.
export function stretch(x, speed, rate) {
  const half = Math.round(rate * 0.014), size = half * 2, reach = Math.round(rate * 0.009), frames = Math.max(1, Math.ceil(x.length / speed / half)), out = new Float32Array((frames + 1) * half), at = i => x[i] || 0; let from = 0;
  for (let k = 0; k < frames; k++) {
    const want = Math.round(k * half * speed); let best = want;
    if (k) { const go = from + half; let top = -Infinity; for (let d = -reach; d <= reach; d += 3) { let sum = 0, power = 1e-6; for (let i = 0; i < half; i += 4) { const v = at(want + d + i); sum += v * at(go + i); power += v * v; } const fit = sum / Math.sqrt(power); if (fit > top) { top = fit; best = want + d; } } }
    for (let i = 0; i < size; i++) { const w = 0.5 - 0.5 * Math.cos(Math.PI * (i + 0.5) / half); out[k * half + i] += at(best + i) * (k === 0 && i < half ? 1 : w); }
    from = best;
  }
  return out.subarray(0, Math.max(1, Math.min(out.length, Math.round(x.length / speed))));
}
export const SPEEDS = { min: 0.7, max: 1.5 };
export function makeVoice(volume, sound, tapes) {
  const packs = {}, KEEP = 12; let lang = 'en', turn = 0, until = 0, urgent = false, sources = [], reading = false; const now = () => performance.now() / 1000;
  const load = code => packs[code] ||= Promise.all([fetch(`voice/${code}.json`).then(r => r.ok ? r.json() : Promise.reject()), fetch(`voice/${code}.mp3`).then(r => r.ok ? r.blob() : Promise.reject())]).then(async ([index, file]) => ({ index, file: file.slice(await label(file)), ready: new Map() })).catch(() => { delete packs[code]; return { index: {}, file: null, ready: new Map() }; });
  const silent = () => !volume.on || !volume.voice || !(volume.all ?? 0.8);
  function stop() { turn++; until = 0; urgent = false; for (const s of sources) try { s.stop(); } catch {} sources = []; if (reading) { reading = false; speechSynthesis.cancel(); } }
  const S = window.speechSynthesis; S?.getVoices(); // the first question only makes the browser look for them
  const deviceVoice = (code, near) => { const want = { ar: 'ar-EG', fr: 'fr-FR', en: 'en-US' }[code], all = S?.getVoices().filter(v => v.lang.replace('_', '-').startsWith(code) && (!near || v.localService)) || []; return all.find(v => v.lang.replace('_', '-') === want) || all[0]; };
  // Who reads a typed name, and how it is written for that voice. Some browsers send the text for a voice to a server. A name goes only to a voice that works on the device.
  function reader(name) { if (!name) return null; const codes = isArabic(name) ? ['ar', 'en', 'fr'] : ['en', 'fr', 'ar']; for (const c of codes) { const v = deviceVoice(c, true); if (v) return { v, text: c === 'ar' ? name : inLatin(name) }; } return null; }
  function device(l, then) { // the voice that the device itself has
    const { v, text } = l.id === 'name' ? reader(l.name) || {} : { v: deviceVoice(lang), text: l.text }; if (!v) return then();
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.volume = volume.voice * (volume.all ?? 0.8); u.rate = volume.speed; if (l.id === 'name') u.pitch = 1.15; u.onend = u.onerror = () => { reading = false; then(); }; reading = true; until = now() + 1.5 + text.length * 0.09 / volume.speed; S.speak(u);
  }
  const api = {
    said: [], played: null, // for the tests: the last lines asked for, and the last recording heard
    canRead: name => !!reader(name), get busy() { return now() < until && !!sound.ctx && (sound.ctx.state === 'running' || reading); }, stop, load, silent,
    use(code) { stop(); lang = code; for (const k in packs) if (k !== code) delete packs[k]; if (!silent()) load(code); },
    play(clip) { // one recording of the player, to check it
      const ctx = sound.ctx; if (!ctx || !clip) return; stop(); const s = ctx.createBufferSource(), b = ctx.createBuffer(1, clip.data.length, clip.rate); b.copyToChannel(Float32Array.from(clip.data, v => v / 32768), 0); s.buffer = b; s.connect(sound.voice); s.start(); sources = [s]; until = now() + b.duration;
    },
    // lines: [{ id, text, who }], or { id: 'name', name } for the name of the rider. A line that matters (`now`) is not cut off by one that matters less.
    async say(lines, important = false) {
      if (!lines.length) return; api.said.push(...lines.map(l => l.id)); if (api.said.length > 40) api.said.splice(0, api.said.length - 40);
      if (silent() || sound.ctx?.state !== 'running' || (urgent && !important && api.busy)) return; stop(); const mine = turn, code = lang; urgent = important; until = now() + 3; const pack = await load(code); if (mine !== turn) return;
      const next = async i => {
        if (mine !== turn) return; const l = lines[i], ctx = sound.ctx; if (!l) { until = 0; urgent = false; return; } const own = l.who ? null : tapes.get(l.id === 'name' ? 'name' : `${code}/${l.id}`), at = pack.index[l.id]; let b = null;
        if (own && (l.id !== 'name' || own.name === l.name)) { b = ctx.createBuffer(1, own.data.length, own.rate); b.copyToChannel(Float32Array.from(own.data, v => v / 32768), 0); }
        else if (!at) return device(l, () => next(i + 1));
        else { b = pack.ready.get(l.id); if (!b) try { b = await ctx.decodeAudioData(await pack.file.slice(at[0], at[0] + at[1]).arrayBuffer()); } catch { return next(i + 1); } pack.ready.delete(l.id); pack.ready.set(l.id, b); if (pack.ready.size > KEEP) pack.ready.delete(pack.ready.keys().next().value); // a line takes about 20 times more memory when it is ready to play, so only the last ones stay
        }
        if (mine !== turn) return;
        if (Math.abs(volume.speed - 1) > 0.01) { const y = stretch(b.getChannelData(0), volume.speed, b.sampleRate); b = ctx.createBuffer(1, y.length, b.sampleRate); b.copyToChannel(y, 0); }
        const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = PITCH[l.who] || 1; s.connect(sound.voice); s.onended = () => next(i + 1); sources = [s]; api.played = { lang: code, id: l.id, sec: b.duration, own: !!own }; until = now() + b.duration / s.playbackRate.value + 0.4; s.start();
      }; next(0);
    },
  };
  return api;
}
