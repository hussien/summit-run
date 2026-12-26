// The voice of the game. It says the race messages and the story in the language in use.
// voice/<language>.mp3 holds all recordings one after the other, and voice/<language>.json says where each one is: { line: [first byte, bytes] }.
// A line without a recording is read by the voice of the device, if it has one for that language.
const PITCH = { brakk: 0.93, tumo: 0.95 };
// Some places that keep files put a label (ID3) in front of an MP3. The index counts from behind it.
const label = buffer => { const b = new Uint8Array(buffer, 0, 10); return b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0; };
export function makeVoice(volume, sound) {
  const packs = {}; let lang = 'en', turn = 0, until = 0, urgent = false, sources = [], reading = false; const now = () => performance.now() / 1000;
  const load = code => packs[code] ||= Promise.all([fetch(`voice/${code}.json`).then(r => r.ok ? r.json() : Promise.reject()), fetch(`voice/${code}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject())]).then(([index, bytes]) => ({ index, bytes: bytes.slice(label(bytes)), ready: {} })).catch(() => { delete packs[code]; return { index: {}, bytes: null, ready: {} }; });
  const silent = () => !volume.on || !volume.voice || !(volume.all ?? 0.8);
  function stop() { turn++; until = 0; urgent = false; for (const s of sources) try { s.stop(); } catch {} sources = []; if (reading) { reading = false; speechSynthesis.cancel(); } }
  function device(text, then) { // the voice that the device itself has
    const S = window.speechSynthesis, want = { ar: 'ar-EG', fr: 'fr-FR', en: 'en-US' }[lang], all = S?.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang)) || [], v = all.find(v => v.lang.replace('_', '-') === want) || all[0]; if (!v) return then();
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.volume = volume.voice * (volume.all ?? 0.8); u.onend = u.onerror = () => { reading = false; then(); }; reading = true; until = now() + 1.5 + text.length * 0.09; S.speak(u);
  }
  const api = {
    said: [], played: null, // for the tests: the last lines asked for, and the last recording heard
    get busy() { return now() < until && !!sound.ctx && (sound.ctx.state === 'running' || reading); }, stop, load, silent,
    use(code) { stop(); lang = code; if (!silent()) load(code); },
    // lines: [{ id, text, who }]. A line that matters (`now`) is not cut off by one that matters less.
    async say(lines, important = false) {
      if (!lines.length) return; api.said.push(...lines.map(l => l.id)); if (api.said.length > 40) api.said.splice(0, api.said.length - 40);
      if (silent() || sound.ctx?.state !== 'running' || (urgent && !important && api.busy)) return; stop(); const mine = turn, code = lang; urgent = important; until = now() + 3; const pack = await load(code); if (mine !== turn) return;
      const next = async i => {
        if (mine !== turn) return; const l = lines[i], ctx = sound.ctx; if (!l) { until = 0; urgent = false; return; } const at = pack.index[l.id]; if (!at) return device(l.text, () => next(i + 1));
        let b = pack.ready[l.id]; if (!b) try { b = await ctx.decodeAudioData(pack.bytes.slice(at[0], at[0] + at[1])); if (at[1] < 20000) pack.ready[l.id] = b; } catch { return next(i + 1); } if (mine !== turn) return;
        const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = PITCH[l.who] || 1; s.connect(sound.voice); s.onended = () => next(i + 1); sources = [s]; api.played = { lang: code, id: l.id }; until = now() + b.duration / s.playbackRate.value + 0.4; s.start();
      }; next(0);
    },
  };
  return api;
}
