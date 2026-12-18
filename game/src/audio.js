// Emberfall Duel — every sound is synthesized with WebAudio oscillators.
// No audio files, no network: card snaps, hits, guards, heals and fanfares.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.12, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cardSnap() { noise(0.09, 0.14); tone(620, 0.08, 'triangle', 0.08, 340); },
  draw() { noise(0.06, 0.07); },
  denied() { tone(150, 0.16, 'square', 0.07, 110); },
  hit(big = false) {
    tone(big ? 130 : 190, 0.22, 'sawtooth', 0.16, 55);
    noise(0.16, big ? 0.2 : 0.12);
    if (big) tone(880, 0.3, 'triangle', 0.1, 1320, 0.03);
  },
  guard() { tone(340, 0.18, 'triangle', 0.14, 520); tone(680, 0.22, 'sine', 0.08, null, 0.04); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.24, 'sine', 0.1, null, i * 0.07)); },
  burn() { noise(0.3, 0.1); tone(220, 0.3, 'sawtooth', 0.05, 90); },
  hurt() { tone(240, 0.25, 'square', 0.1, 90); noise(0.12, 0.1); },
  charge() { tone(110, 0.55, 'sawtooth', 0.09, 440); },
  turn() { tone(440, 0.1, 'triangle', 0.08); tone(660, 0.12, 'triangle', 0.08, null, 0.08); },
  draft() { [659, 784, 988].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.06)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'sine', 0.12, null, i * 0.16)); },
};
