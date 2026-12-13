// Sound, made in the browser with Web Audio: paper rustles from filtered noise, a soft thud for a
// hit, a wooden tap for Block, and a slow pentatonic music box that plays between rooms. Nothing is
// loaded from a file. M toggles all sound.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let noiseBuffer = null;

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noise(duration, freq, q, gain, when = 0) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + when;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.6, t + duration);
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter).connect(g).connect(master);
  src.start(t, Math.random() * 0.3, duration);
}

function tone(freq, duration, type, gain, when = 0, slideTo = null) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

export const sound = {
  play: () => noise(0.16, 2600, 1.2, 0.5),
  flip: () => { noise(0.07, 4200, 2, 0.35); noise(0.08, 3000, 2, 0.3, 0.07); },
  hit: () => { tone(150, 0.22, 'sine', 0.6, 0, 60); noise(0.08, 900, 1, 0.4); },
  bigHit: () => { tone(110, 0.35, 'sine', 0.8, 0, 45); noise(0.18, 600, 0.8, 0.6); },
  block: () => { tone(520, 0.09, 'triangle', 0.3); tone(780, 0.12, 'triangle', 0.18, 0.03); },
  draw: () => noise(0.06, 3400, 3, 0.18),
  buff: () => { tone(392, 0.18, 'triangle', 0.22); tone(523, 0.22, 'triangle', 0.2, 0.08); },
  debuff: () => { tone(330, 0.24, 'triangle', 0.22, 0, 250); },
  turn: () => { tone(659, 0.3, 'sine', 0.18); tone(880, 0.4, 'sine', 0.12, 0.05); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.25, i * 0.12)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.6, 'sine', 0.25, i * 0.22)),
  click: () => tone(880, 0.05, 'square', 0.06),
};

const SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

/** A sparse music box: one pentatonic note every 0.6 to 1.4 seconds, now and then a two-note chord. */
export function startMusic() {
  if (musicTimer || muted) return;
  const step = () => {
    if (!ctx || muted) { musicTimer = null; return; }
    const note = SCALE[Math.floor(Math.random() * SCALE.length)];
    tone(note, 1.6, 'sine', 0.06);
    if (Math.random() < 0.25) tone(note * 1.5, 1.4, 'sine', 0.035, 0.02);
    musicTimer = setTimeout(step, 600 + Math.random() * 800);
  };
  if (ensure()) step();
}

export function toggleMute() {
  muted = !muted;
  if (muted && musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function unlockAudio() {
  ensure();
  startMusic();
}
