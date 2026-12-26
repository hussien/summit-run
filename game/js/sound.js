// Every sound is made in the browser from noise and simple tones, so nothing has to be downloaded.
// Background: wind, leaves, water, rain, birds, crickets, thunder, and drums that follow how tense the race is.
import * as C from './course.js';

export function makeSound(volume) { // volume: { on, all, back, fx, voice }
  let ctx = null, back, fx, talk, noise, layers, birdT = 1, beatT = 0, beat = 0, boomT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function open() {
    if (ctx) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); api.out = out;
    back = ctx.createGain(); fx = ctx.createGain(); talk = ctx.createGain(); back.connect(out); fx.connect(out); talk.connect(out); level();
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const layer = (type, freq, q, drift, speed) => { // a steady rush of noise whose pitch moves slowly
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = rnd(0.9, 1.1); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; l.frequency.value = speed; lg.gain.value = drift; l.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); g.connect(back); s.start(0, Math.random() * 2); l.start(); return g.gain;
    };
    layers = { wind: layer('lowpass', 380, 1.2, 190, 0.11), leaves: layer('bandpass', 3100, 0.6, 900, 0.17), water: layer('bandpass', 850, 0.7, 260, 0.6), rain: layer('highpass', 2100, 0.3, 200, 0.2), roof: layer('lowpass', 900, 0.2, 100, 0.3) };
  }
  function level() { if (ctx) { back.gain.setTargetAtTime(volume.on ? volume.back * 1.125 * (volume.all ?? 0.8) : 0, ctx.currentTime, 0.08); fx.gain.setTargetAtTime(volume.on ? volume.fx * 1.125 * (volume.all ?? 0.8) : 0, ctx.currentTime, 0.05); talk.gain.setTargetAtTime(volume.on ? (volume.voice ?? 0.9) * 1.6 * (volume.all ?? 0.8) : 0, ctx.currentTime, 0.05); } }
  const env = (g, t, peak, attack, fall) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + fall); };
  function hiss(to, { t = ctx.currentTime, type = 'bandpass', from = 800, till = from, q = 1, peak = 0.3, attack = 0.005, fall = 0.15 }) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + attack + fall); env(g, t, peak, attack, fall); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 2); s.stop(t + attack + fall + 0.05);
  }
  function tone(to, { t = ctx.currentTime, type = 'sine', from = 440, till = from, peak = 0.2, attack = 0.005, fall = 0.15 }) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(till, t + attack + fall); env(g, t, peak, attack, fall); o.connect(g); g.connect(to); o.start(t); o.stop(t + attack + fall + 0.05);
  }
  const drum = (t, f, peak) => { tone(back, { t, from: f * 1.7, till: f, peak, attack: 0.004, fall: 0.34 }); hiss(back, { t, type: 'lowpass', from: 420, peak: peak * 0.3, fall: 0.05 }); };
  const tune = (notes, gap, peak = 0.16) => notes.forEach((f, i) => { const t = ctx.currentTime + i * gap; tone(fx, { t, type: 'triangle', from: f, peak, attack: 0.01, fall: 0.35 }); tone(fx, { t, from: f * 2, peak: peak * 0.3, attack: 0.01, fall: 0.25 }); });
  function bird() { // short whistles, different every time
    const base = rnd(2300, 4300), n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5, peak = rnd(0.012, 0.045); for (let i = 0; i < n; i++) tone(back, { t: ctx.currentTime + i * rnd(0.11, 0.17), from: base * (up ? 0.85 : 1.2), till: base * (up ? 1.2 : 0.85), peak, attack: 0.02, fall: 0.08 });
  }
  const cricket = () => { for (let i = 0; i < 4; i++) tone(back, { t: ctx.currentTime + i * 0.055, from: 4300, peak: 0.013, attack: 0.01, fall: 0.03 }); };
  const near = (r, a) => Math.max(0, 1 - Math.hypot(a.s - r.s, a.u - r.u) / 40);

  const api = {
    get ctx() { return ctx; }, get layers() { return layers; }, get voice() { return talk; }, level,
    wake() { try { open(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); } catch { ctx = null; } }, // browsers allow sound only after a click or a key
    hold(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); },
    thunder() { if (!ctx) return; const t = ctx.currentTime + rnd(0.5, 1.4); hiss(back, { t, type: 'lowpass', from: 900, till: 70, peak: 0.85, attack: 0.05, fall: 2.8 }); hiss(back, { t: t + 0.35, type: 'lowpass', from: 300, till: 50, peak: 0.6, attack: 0.2, fall: 3.2 }); },
    update(dt, race, lv, night, running) {
      if (!ctx || ctx.state !== 'running') return;
      const p = race.player, t = ctx.currentTime, set = (k, v) => layers[k].setTargetAtTime(v, t, 0.5), hush = lv.snow ? 0.4 : 1, inside = p.tunnel || p.inCave ? 0.35 : 1, x = race.intensity || 0;
      const water = Math.max(0, 1 - Math.abs(p.s - 465) / 42, C.S.ford === undefined ? 0 : 1 - Math.max(0, Math.abs(p.s - 196) - 24) / 30, (1 - Math.abs(p.s - 699) / 34) * 0.4, (p.s - 960) / 180, 1 - Math.hypot(p.s - C.PLACES[2].s, p.u - C.PLACES[2].u) / 28);
      const lapping = C.S.water !== undefined ? Math.max(0, 0.75 - (p.u + 12) / 45) : 0, falls = C.scene === 'cliffs' ? Math.max(...[232, 432, 668, 772, 968].map(s => 1 - Math.abs(p.s - s) / 60)) : 0, high = C.scene === 'cliffs' || C.scene === 'summit' ? 0.1 : 0;
      set('wind', (high + 0.10 + 0.24 * lv.wind + (p.s > 660 && p.s < 730 ? 0.12 : 0)) * inside); set('leaves', (0.012 + 0.03 * lv.wind) * hush * inside); set('water', Math.min(1, Math.max(water, lapping, falls)) * 0.22 * inside); set('rain', lv.rain * 0.085 * inside); set('roof', lv.rain * 0.13);
      birdT -= dt; if (birdT <= 0) { if (night) { cricket(); birdT = rnd(0.35, 0.8); } else { if (!lv.storm && lv.snow < 0.7) bird(); birdT = rnd(0.7, 3.2) * (lv.rain || lv.snow ? 3 : 1) * (1 + x * 2); } }
      // drums: silent when calm, a slow pulse when tense, a fast pattern when the race is tight
      if (running && x > 0.3) { if (beatT < t) beatT = t + 0.05; while (beatT < t + 0.12) { const hot = x > 0.68, at = beat++ % 8, k = Math.min(1, x) * 0.42; if (hot ? [0, 3, 4, 6].includes(at) : at === 0 || at === 1) drum(beatT, at === 0 ? 62 : at === 4 ? 70 : 88, k * (at === 0 ? 1 : 0.65)); beatT += hot ? 0.19 : 0.3; } } else beat = 0;
    },
    play(type, d, race, lv) {
      if (!ctx || ctx.state !== 'running') return;
      const p = race.player, mine = d === p || d?.isPlayer, far = d && !mine && d.kind && d.s !== undefined ? near(p, d) : 1, now = ctx.currentTime; if (far <= 0) return;
      const big = (d?.size || p.size) > 1.15 ? 0.7 : 1;
      if (type === 'step') { if (!mine && far < 0.6) return; const k = (mine ? 0.14 : 0.05 * far); if (d.inMud) hiss(fx, { from: 500, till: 160, q: 2, peak: k * 1.6, fall: 0.12 }); else if (lv.snow) { hiss(fx, { from: 2600, till: 1100, q: 1.4, peak: k * 0.9, fall: 0.09 }); hiss(fx, { t: now + 0.035, from: 3200, q: 2, peak: k * 0.5, fall: 0.05 }); } else { hiss(fx, { type: 'lowpass', from: rnd(500, 700) * big, till: 140, peak: k * 1.7, fall: 0.07 }); if (Math.abs(d.u) > 9) hiss(fx, { from: 3400, q: 0.8, peak: k * 0.35, fall: 0.08 }); if (lv.rain) hiss(fx, { from: 1500, till: 700, q: 1, peak: k * 0.5, fall: 0.09 }); } }
      if (type === 'rolling') { hiss(fx, { type: 'lowpass', from: 160, till: 520, q: 1.2, peak: 0.5, attack: 0.6, fall: 1.7 }); if (d.hot) hiss(fx, { from: 900, till: 2600, q: 0.7, peak: 0.16, attack: 0.5, fall: 1.6 }); }
      if (type === 'wall') { tone(fx, { from: 150, till: 60, peak: 0.36, fall: 0.14 }); if (d.type === 'raft') hiss(fx, { from: 900, till: 300, peak: 0.2, fall: 0.25 }); }
      if (type === 'life') tune([523, 659, 784, 1047], 0.09, 0.2);
      if (type === 'part') { hiss(fx, { type: 'lowpass', from: 300, till: 1400, peak: 0.24, attack: 0.3, fall: 0.9 }); tune([392, 523], 0.16, 0.12); }
      if (type === 'jump' && mine) hiss(fx, { from: 500, till: 1500, q: 0.8, peak: 0.14, attack: 0.03, fall: 0.2 });
      if (type === 'land' && mine) { tone(fx, { from: 130 * big, till: 55, peak: 0.34, fall: 0.13 }); hiss(fx, { type: 'lowpass', from: 700, till: 200, peak: 0.22, fall: 0.1 }); }
      if (type === 'slide') hiss(fx, { from: 1300, till: 500, q: 0.6, peak: 0.22, attack: 0.03, fall: 0.6 });
      if (type === 'kick') hiss(fx, { from: 700, till: 2200, q: 1.2, peak: 0.24 * far, attack: 0.02, fall: 0.12 });
      if (type === 'kicked') tone(fx, { from: 170, till: 60, peak: 0.42 * far, fall: 0.14 });
      if (type === 'smash' || type === 'thud') { hiss(fx, { from: 1900, till: 350, q: 0.8, peak: 0.42, fall: 0.2 }); tone(fx, { from: 120, till: 45, peak: 0.42, fall: 0.22 }); }
      if (type === 'crack') for (const o of [0, 0.07, 0.19]) hiss(fx, { t: now + o, type: 'highpass', from: 1700, peak: 0.42, attack: 0.002, fall: 0.045 });
      if (type === 'side') { const hot = d.it.look === 'fire'; hiss(fx, hot ? { from: 1500, till: 500, q: 0.6, peak: 0.4, attack: 0.01, fall: 0.4 } : { from: 4200, till: 1800, q: 1.2, peak: 0.35, attack: 0.005, fall: 0.14 }); tone(fx, { from: 300, till: 170, type: 'triangle', peak: 0.16, fall: 0.18 }); }
      if (type === 'plant') { hiss(fx, { from: 3800, till: 2300, q: 0.7, peak: 0.24, attack: 0.02, fall: 0.22 }); if (d.cost) tone(fx, { from: 330, till: 235, type: 'triangle', peak: 0.09, fall: 0.16 }); }
      if (type === 'gust') hiss(back, { from: 260, till: 1100, q: 1.4, peak: 0.75, attack: 1.3, fall: 1.7 });
      if (type === 'avalanche') { hiss(back, { type: 'lowpass', from: 240, till: 90, peak: 0.9, attack: 0.8, fall: 9 }); }
      if (type === 'rumble') hiss(fx, { type: 'lowpass', from: 190, till: 90, peak: 0.5, attack: 0.5, fall: 2.2 });
      if (type === 'eagle') for (const o of [0, 0.35]) tone(fx, { t: now + o, type: 'sawtooth', from: 2300, till: 1300, peak: 0.06, attack: 0.03, fall: 0.3 });
      if (type === 'knock') { tone(fx, { from: 150, till: 55, peak: 0.45, fall: 0.18 }); hiss(fx, { from: 1900, till: 400, q: 0.8, peak: 0.35, fall: 0.2 }); }
      if (type === 'power') { const k = p.kind; if (k === 'lion') { tone(fx, { type: 'sawtooth', from: 150, till: 62, peak: 0.34, attack: 0.08, fall: 1.1 }); hiss(fx, { type: 'lowpass', from: 700, till: 180, q: 1.6, peak: 0.6, attack: 0.08, fall: 1.1 }); } else if (k === 'elephant') { for (const [f, o] of [[520, 0], [780, 0.12]]) tone(fx, { t: now + o, type: 'sawtooth', from: f * 0.7, till: f, peak: 0.13, attack: 0.05, fall: 0.5 }); hiss(fx, { type: 'lowpass', from: 300, till: 120, peak: 0.5, attack: 0.05, fall: 0.9 }); } else if (k === 'otter') hiss(fx, { from: 600, till: 2600, q: 0.8, peak: 0.42, attack: 0.05, fall: 0.8 }); else if (k === 'donkey') { tone(fx, { from: 190, till: 55, peak: 0.5, fall: 0.2 }); tone(fx, { t: now + 0.1, from: 170, till: 50, peak: 0.5, fall: 0.2 }); } else if (k === 'horse') { tone(fx, { type: 'sawtooth', from: 900, till: 480, peak: 0.07, attack: 0.03, fall: 0.6 }); hiss(fx, { from: 500, till: 1800, q: 0.7, peak: 0.25, attack: 0.06, fall: 0.6 }); } else if (k === 'tiger') { tone(fx, { type: 'sawtooth', from: 240, till: 110, peak: 0.16, attack: 0.03, fall: 0.35 }); hiss(fx, { from: 900, till: 300, q: 1.4, peak: 0.36, attack: 0.03, fall: 0.35 }); } else hiss(fx, { from: 700, till: 3000, q: 0.9, peak: 0.36, attack: 0.03, fall: 0.35 }); }
      if (type === 'weary') tone(fx, { from: 260, till: 190, type: 'triangle', peak: 0.1, fall: 0.18 }); if (type === 'rivalMove') hiss(fx, { from: 600, till: 2000, q: 1, peak: 0.2 * far, attack: 0.04, fall: 0.3 });
      if (type === 'chip') { tone(fx, { from: 210, till: 70, peak: 0.45, fall: 0.14 }); hiss(fx, { from: 2400, till: 700, q: 1, peak: 0.3, fall: 0.1 }); } if (type === 'puff') hiss(fx, { from: 400, till: 1300, q: 1.2, peak: 0.34, attack: 0.25, fall: 0.8 });
      if (type === 'trial') tune([392, 523, 659, 784], 0.08, 0.13); if (type === 'trialEnd') tune(d.state === 'won' ? [523, 659, 784, 1047, 1319] : [392, 330], 0.1, 0.17);
      if (type === 'whoosh') hiss(fx, { type: 'lowpass', from: 260, till: 620, peak: 0.42 * far, attack: 0.18, fall: 0.35 });
      if (type === 'bolt') for (const o of [0, 0.12, 0.24, 0.36]) tone(fx, { t: now + o, type: 'square', from: 900 + o * 1600, till: 1100 + o * 1600, peak: 0.05, attack: 0.005, fall: 0.07 });
      if (type === 'strike') { hiss(fx, { type: 'highpass', from: 2400, till: 500, peak: 0.6, attack: 0.002, fall: 0.22 }); hiss(back, { type: 'lowpass', from: 1100, till: 60, peak: 0.9, attack: 0.01, fall: 1.9 }); tone(fx, { from: 140, till: 38, peak: 0.55, fall: 0.35 }); }
      if (type === 'bash') { if (d.it.type === 'twist') hiss(fx, { from: 500, till: 2200, q: 1.4, peak: 0.55, attack: 0.08, fall: 0.9 }); else { tone(fx, { from: 130, till: 42, peak: 0.6, fall: 0.28 }); hiss(fx, { from: 1500, till: 300, q: 0.8, peak: 0.4, fall: 0.2 }); } }
      if (type === 'gurgle') for (const o of [0, 0.16, 0.3, 0.42, 0.52]) tone(fx, { t: now + o, from: 150 + o * 200, till: 260 + o * 300, peak: 0.13 * far, attack: 0.02, fall: 0.1 });
      if (type === 'gush') hiss(fx, { from: 700, till: 2300, q: 0.4, peak: 0.42 * far, attack: 0.05, fall: 1.2 });
      if (type === 'soak' || type === 'dunk') { hiss(fx, { from: 900, till: 2600, q: 0.5, peak: 0.6, attack: 0.02, fall: 0.6 }); tone(fx, { from: 180, till: 60, peak: 0.35, fall: 0.2 }); }
      if (type === 'cracking') for (const o of [0, 0.09, 0.2, 0.42, 0.6]) { hiss(fx, { t: now + o, type: 'highpass', from: 2600, peak: 0.36, attack: 0.002, fall: 0.05 }); tone(fx, { t: now + o, type: 'triangle', from: 1500, till: 500, peak: 0.1, attack: 0.002, fall: 0.07 }); }
      if (type === 'icebreak') { hiss(fx, { from: 3200, till: 600, q: 0.7, peak: 0.5, attack: 0.004, fall: 0.35 }); tone(fx, { from: 160, till: 50, peak: 0.4, fall: 0.25 }); }
      if (type === 'burn') { hiss(fx, { from: 700, till: 2400, q: 0.6, peak: 0.42, attack: 0.03, fall: 0.5 }); tone(fx, { from: 200, till: 80, peak: 0.36, fall: 0.2 }); }
      if (type === 'debt') for (const o of [0, 0.32, 0.64]) { tone(fx, { t: now + o, type: 'square', from: 620, till: 440, peak: 0.13, attack: 0.01, fall: 0.24 }); tone(fx, { t: now + o, from: 110, till: 60, peak: 0.5, fall: 0.26 }); }
      if (type === 'bump') { tone(fx, { from: 140, till: 60, peak: 0.42, fall: 0.14 }); hiss(fx, { from: 3000, q: 0.7, peak: 0.14, attack: 0.03, fall: 0.35 }); }
      if (type === 'hurt') { tone(fx, { from: 190, till: 48, peak: 0.6, fall: 0.3 }); tone(fx, { t: now + 0.12, type: 'triangle', from: 300, till: 150, peak: 0.16, fall: 0.35 }); }
      if (type === 'shield') tune([660, 520], 0.08);
      if (type === 'splash') hiss(fx, { from: 900, till: 2600, q: 0.5, peak: 0.55 * far, attack: 0.02, fall: 0.6 });
      if (type === 'fall') hiss(fx, { from: 1300, till: 200, q: 1, peak: 0.26 * far, attack: 0.05, fall: 0.6 });
      if (type === 'snort' && far > 0.5) for (const o of [0, 0.16]) hiss(fx, { t: now + o, from: 420, till: 230, q: 3, peak: 0.75, attack: 0.02, fall: 0.12 });
      if (type === 'clear') tune([587, 880], 0.06, 0.08);
      if (type === 'food') { for (const o of [0, 0.09]) hiss(fx, { t: now + o, from: 1700, till: 900, q: 1.5, peak: 0.16, fall: 0.045 }); tune(d.pts > 25 ? [659, 784, 1047] : d.pts > 10 ? [659, 880] : [784], 0.07, 0.09); }
      if (type === 'acorn') tune([880, 1175], 0.06, 0.12); if (type === 'leaf' || type === 'found') tune([523, 659, 784], 0.1);
      if (type === 'checkpoint' && d > 5) tune([587, 784], 0.1, 0.08); if (type === 'mission') tune([440, 587, 740], 0.11);
      if (type === 'missionEnd') tune(d.state === 'won' ? [523, 659, 784, 1047] : [440, 370], 0.12);
      if (type === 'grab' && mine) hiss(fx, { from: 1500, till: 800, q: 2, peak: 0.24, fall: 0.12 }); if ((type === 'release' && mine) || type === 'launch') hiss(fx, { from: 400, till: 1700, q: 0.8, peak: 0.22, attack: 0.06, fall: 0.3 });
      if (type === 'over') tune(d.dead || d.last ? [440, 392, 330, 262] : [523, 659, 784, 1047, 1319], 0.16, 0.18);
      if (type === 'count') tone(fx, { type: 'triangle', from: d ? 440 : 880, peak: 0.16, attack: 0.01, fall: d ? 0.18 : 0.5 });
    },
  };
  return api;
}
