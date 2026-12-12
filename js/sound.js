// Little synth sounds, made in code (no audio files), like SPC and beeSmart.

let ctx = null;
let enabled = true;

export const setSoundEnabled = (on) => { enabled = on; };

// Call from a tap so the iPad allows sound.
export function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
  try {
    if (!ctx || ctx.state === 'closed') ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    g.gain.value = 0; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.01);
  } catch (e) { /* no audio */ }
}

function tone(freq, ms, vol = 0.25, delay = 0, type = 'square', toFreq) {
  if (!enabled || !ctx) return;
  try {
    const t = ctx.currentTime + delay / 1000;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + ms / 1000);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch (e) { /* ignore */ }
}

function noise(ms, vol = 0.3, delay = 0) {
  if (!enabled || !ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * ms / 1000);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    // Crunchy 8-bit style noise: hold each random value for a few samples.
    let v = 0;
    for (let i = 0; i < len; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / len) ** 2; }
    const s = ctx.createBufferSource(); const g = ctx.createGain();
    s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(ctx.destination);
    s.start(ctx.currentTime + delay / 1000);
  } catch (e) { /* ignore */ }
}

const note = (semi) => 440 * 2 ** (semi / 12);

export const sfx = {
  tap: () => tone(660, 40, 0.08, 0, 'square'),
  key: (i) => tone(note(3 + i * 4), 60, 0.12, 0, 'square'),
  zap: () => tone(1600, 160, 0.14, 0, 'sawtooth', 220),
  boom: () => { noise(320, 0.35, 80); tone(160, 220, 0.2, 80, 'triangle', 50); },
  coin: () => { tone(note(14), 70, 0.12, 120); tone(note(19), 160, 0.12, 190); },
  miss: () => { tone(note(-5), 140, 0.14, 0, 'square'); tone(note(-9), 220, 0.14, 130, 'square'); },
  bossHit: () => { noise(200, 0.4, 60); tone(90, 300, 0.25, 60, 'square', 40); },
  star: (i) => [0, 4, 7, 12].forEach((s, j) => tone(note(s + i * 3), 140, 0.13, j * 60, 'square')),
  fanfare: () => [0, 4, 7, 12, 7, 12, 16].forEach((s, j) => tone(note(s), j === 6 ? 500 : 140, 0.13, j * 120, 'square')),
  unlock: () => [12, 16, 19, 24].forEach((s, j) => tone(note(s), 120, 0.12, j * 90, 'triangle')),
  draw: () => { tone(note(7), 90, 0.14, 0, 'square'); tone(note(12), 160, 0.14, 100, 'square'); },
  bang: () => { noise(260, 0.5, 0); tone(220, 120, 0.2, 0, 'square', 60); },
  hatch: () => { noise(80, 0.25, 0); [12, 16, 19].forEach((s, j) => tone(note(s), 90, 0.12, 80 + j * 70, 'square')); },
  meow: () => { tone(700, 260, 0.12, 0, 'triangle', 500); },
};
