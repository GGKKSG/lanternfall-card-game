// Synthesized sound only — no audio files, no network. A tiny WebAudio lantern chime kit.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.18, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
const SCALE = { gold: [523.25, 587.33, 659.25, 783.99, 880], azure: [440, 523.25, 587.33, 659.25, 783.99], crimson: [392, 466.16, 523.25, 622.25, 739.99] };
export const sfx = {
  play(colour, chain) { const s = SCALE[colour] || SCALE.gold; tone(s[Math.min(chain - 1, 4)], 0.22, 'triangle', 0.14); tone(s[Math.min(chain - 1, 4)] * 2, 0.12, 'sine', 0.05); },
  chain(chain) { for (let i = 0; i < Math.min(chain, 5); i++) tone(660 + i * 110, 0.16, 'sine', 0.09, i * 0.05); },
  hit() { tone(160, 0.16, 'sawtooth', 0.07, 0, -70); },
  banish() { tone(880, 0.3, 'sine', 0.1); tone(1174.66, 0.4, 'sine', 0.08, 0.08); },
  hurt() { tone(110, 0.3, 'square', 0.08, 0, -40); },
  turn() { tone(329.63, 0.15, 'triangle', 0.08); },
  market() { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.07)); },
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.12)); },
  loss() { [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, i * 0.16)); },
  denied() { tone(185, 0.12, 'square', 0.05); },
};
