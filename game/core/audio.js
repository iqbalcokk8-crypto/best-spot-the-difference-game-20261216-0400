// FIELDNOTES sound: tiny procedural WebAudio chimes, no audio files.
let context = null;

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, delay, length, type = 'sine', gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

export const sfx = {
  found(streak) {
    const base = 660 + Math.min(streak, 8) * 45;
    tone(base, 0, 0.22, 'triangle', 0.16);
    tone(base * 1.5, 0.07, 0.3, 'triangle', 0.14);
  },
  wrong() {
    tone(196, 0, 0.25, 'square', 0.06);
    tone(147, 0.09, 0.3, 'square', 0.05);
  },
  hint() {
    tone(880, 0, 0.18, 'sine', 0.1);
    tone(1174, 0.1, 0.24, 'sine', 0.09);
  },
  complete() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.15));
  },
  tick() {
    tone(1046, 0, 0.07, 'sine', 0.05);
  },
};
