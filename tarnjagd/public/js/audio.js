// Kleine Sound-Effekte, direkt im Browser erzeugt (keine Dateien nötig).
let ctx = null, noiseBuf = null;

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { return; }
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}

function noise(dur, vol, freq = 1200) {
  if (!ctx) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + dur);
}

export const sfx = {
  shot: (vol = 1) => { noise(0.12, 0.35 * vol, 2500); tone(140, 0.08, 'square', 0.08 * vol, -60); },
  hit: () => tone(1100, 0.07, 'square', 0.12),
  kill: () => { tone(700, 0.12, 'triangle', 0.2); setTimeout(() => tone(1050, 0.2, 'triangle', 0.2), 90); },
  hurt: () => tone(160, 0.18, 'sawtooth', 0.18, -60),
  item: () => { tone(660, 0.12, 'triangle', 0.15); setTimeout(() => tone(990, 0.18, 'triangle', 0.15), 100); },
  use: () => tone(500, 0.25, 'sine', 0.2, 400),
  transform: () => { noise(0.25, 0.15, 900); tone(300, 0.25, 'sine', 0.12, 500); },
  empty: () => tone(220, 0.05, 'square', 0.08),
  refill: () => { tone(400, 0.08, 'square', 0.1); setTimeout(() => tone(600, 0.1, 'square', 0.1), 80); },
  tp: () => tone(300, 0.4, 'sine', 0.2, 900),
  start: () => { tone(440, 0.15, 'triangle', 0.2); setTimeout(() => tone(660, 0.3, 'triangle', 0.2), 160); },
};
