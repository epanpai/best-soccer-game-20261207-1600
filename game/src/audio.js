// Harbor Lights Derby — all sounds are synthesized with WebAudio.
// No audio files, no network requests. Created lazily on the first gesture.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audio();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  kick(power = 1) {
    noiseBurst(0.09, 0.25 * power, 900);
    tone(140, 0.08, 'sine', 0.3 * power, 60);
  },
  bounce() {
    tone(220, 0.06, 'sine', 0.12, 140);
  },
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => tone(2350, 0.28, 'square', 0.08), i * 340);
    }
  },
  goalCheer() {
    noiseBurst(1.4, 0.35, 2400);
    tone(523, 0.5, 'triangle', 0.12);
    tone(659, 0.5, 'triangle', 0.12);
    tone(784, 0.7, 'triangle', 0.14);
  },
  click() {
    tone(660, 0.05, 'square', 0.08);
  },
  save() {
    tone(330, 0.12, 'triangle', 0.18, 520);
    noiseBurst(0.12, 0.2, 1200);
  },
};
