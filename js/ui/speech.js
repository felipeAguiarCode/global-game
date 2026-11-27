// Voz em inglês via speechSynthesis (vozes instaladas no aparelho/navegador).

let voice = null;
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function chooseVoice() {
  if (!supported) return;
  const all = window.speechSynthesis.getVoices();
  const en = all.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const us = en.filter((v) => /en[-_]US/i.test(v.lang));
  const nice = /(Google|Natural|Neural|Samantha|Aria|Jenny|Guy|Zira|Alex)/i;
  voice = us.find((v) => nice.test(v.name)) ?? us[0] ?? en.find((v) => nice.test(v.name)) ?? en[0] ?? null;
}

/** Resolve `true` se houver alguma voz em inglês. */
export function initSpeech() {
  return new Promise((resolve) => {
    if (!supported) return resolve(false);
    chooseVoice();
    if (voice) return resolve(true);
    const done = () => {
      chooseVoice();
      resolve(!!voice);
    };
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

export function hasVoice() {
  return !!voice;
}

export function speak(text, { slow = false } = {}) {
  if (!voice || !text) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = slow ? 0.55 : 0.92;
  synth.speak(u);
}

export function stopSpeaking() {
  if (supported) window.speechSynthesis.cancel();
}
