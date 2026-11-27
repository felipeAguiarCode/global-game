// Efeitos sonoros sintetizados com Web Audio (nenhum arquivo de áudio).

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', vol = 0.14, slideTo = null } = {}) {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SOUNDS = {
  tap: () => tone(620, 0, 0.06, { type: 'triangle', vol: 0.05 }),
  correct: () => {
    tone(784, 0, 0.12, { vol: 0.12 });
    tone(1175, 0.09, 0.26, { vol: 0.12 });
  },
  wrong: () => {
    tone(196, 0, 0.16, { type: 'square', vol: 0.045 });
    tone(147, 0.13, 0.26, { type: 'square', vol: 0.045 });
  },
  match: () => tone(988, 0, 0.1, { type: 'triangle', vol: 0.08 }),
  complete: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.3, { type: 'triangle', vol: 0.12 })),
  chest: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.22, { vol: 0.1 })),
  coin: () => {
    tone(988, 0, 0.08, { type: 'square', vol: 0.04 });
    tone(1319, 0.07, 0.2, { type: 'square', vol: 0.04 });
  },
  heart: () => tone(330, 0, 0.3, { type: 'sine', vol: 0.1, slideTo: 660 }),
};

export function sfx(name) {
  if (muted) return;
  try {
    SOUNDS[name]?.();
  } catch {
    /* áudio indisponível: segue em silêncio */
  }
}
