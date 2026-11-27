// Teacher Dede — sprites recortados de assets/character/dede.png (tools/cut_sprites.py).
// Cada situação do app tem pose(s), movimento, efeitos e entrada próprios.
// Ela está sempre animada.

const SPRITES = 'assets/character/sprites';

export const POSES = [
  'idle', 'wave', 'thumbs-up', 'peace', 'idea', 'present',
  'laugh', 'wink', 'smile', 'kiss', 'heart', 'excited',
  'think', 'shrug', 'surprised', 'confused', 'lean', 'hi',
  'serious', 'angry', 'whistle', 'sad', 'cry', 'sleepy',
  'walk', 'run', 'jump', 'dance', 'sit', 'kneel',
  'confident', 'cheer', 'shy', 'watch', 'point', 'fist',
];

/** Movimentos (classes dede--<nome> em css/dede.css). */
export const MOTIONS = ['float', 'sway', 'hop', 'bounce', 'jumpspin', 'spin', 'walk', 'run', 'shake', 'heartbeat', 'drift', 'flutter'];

/** Efeitos sobrepostos (classes dede-fx--<nome>). */
export const EFFECTS = ['sparkles', 'stars', 'hearts', 'rain', 'snow', 'question', 'exclaim', 'idea', 'notes', 'dust', 'embers', 'zzz', 'confetti', 'rays', 'shine'];

/** Entradas (classes dede--in-<nome>). */
export const ENTRANCES = ['pop', 'drop', 'rise', 'twirl'];

/**
 * Situações. Campos:
 *  pose    string | string[] (lista = sorteia uma)
 *  frames  string[]  animação quadro a quadro entre poses
 *  fps     quadros por segundo (padrão 2.5)
 *  motion  movimento · fx: efeitos · enter: entrada
 *  variants  sub-situações escolhidas por `key`
 */
export const SCENES = {
  welcome: { frames: ['wave', 'hi'], fps: 2.2, motion: 'float', fx: ['sparkles', 'shine'], enter: 'drop' },
  askName: { frames: ['present', 'idea'], fps: 1.2, motion: 'sway', fx: ['question'] },
  askAvatar: { frames: ['wink', 'smile'], fps: 1.4, motion: 'bounce', fx: ['hearts'] },
  askGoal: { pose: 'watch', motion: 'sway', fx: ['sparkles'] },
  prompt: {
    variants: {
      mc: { pose: 'smile', motion: 'float', fx: ['sparkles'] },
      wordbank: { pose: 'present', motion: 'sway', fx: ['sparkles'] },
      type: { pose: 'think', motion: 'flutter', fx: ['question'] },
      default: { pose: 'smile', motion: 'float', fx: ['sparkles'] },
    },
  },
  correct: { pose: ['thumbs-up', 'peace', 'laugh', 'excited', 'wink'], motion: 'hop', fx: ['stars'], enter: 'rise' },
  combo: { frames: ['jump', 'dance', 'cheer'], fps: 3, motion: 'jumpspin', fx: ['embers', 'stars'], enter: 'twirl' },
  almost: { pose: 'idea', motion: 'bounce', fx: ['idea'], enter: 'rise' },
  wrong: {
    variants: {
      confused: { pose: 'confused', motion: 'sway', fx: ['question'], enter: 'rise' },
      shrug: { pose: 'shrug', motion: 'shake', fx: ['question'], enter: 'rise' },
      sad: { pose: 'sad', motion: 'float', fx: ['rain'], enter: 'rise' },
    },
    random: true,
  },
  skipped: { pose: 'shrug', motion: 'sway', fx: ['question'], enter: 'rise' },
  loading: { pose: 'run', motion: 'run', fx: ['dust'] },
  noHearts: { pose: 'cry', motion: 'shake', fx: ['rain'] },
  quit: { pose: 'sad', motion: 'float', fx: ['rain'] },
  endLesson: { frames: ['cheer', 'jump'], fps: 2.5, motion: 'hop', fx: ['confetti', 'sparkles'], enter: 'drop' },
  endPerfect: { frames: ['jump', 'dance', 'cheer'], fps: 3, motion: 'jumpspin', fx: ['rays', 'stars', 'shine'], enter: 'twirl' },
  endPractice: { frames: ['dance', 'whistle'], fps: 2, motion: 'bounce', fx: ['notes', 'sparkles'], enter: 'drop' },
  streak: { frames: ['fist', 'confident'], fps: 1.6, motion: 'hop', fx: ['embers', 'rays'], enter: 'drop' },
  streakLost: { pose: 'cry', motion: 'shake', fx: ['rain'] },
  goalMet: { frames: ['excited', 'heart'], fps: 1.5, motion: 'bounce', fx: ['hearts'] },
  goalPending: { pose: 'watch', motion: 'sway', fx: [] },
  pathCurrent: { frames: ['walk', 'run'], fps: 3, motion: 'walk', fx: ['dust'] },
  pathDone: { frames: ['kneel', 'thumbs-up'], fps: 1.2, motion: 'float', fx: ['stars', 'shine'] },
  pathLocked: { pose: 'sit', motion: 'flutter', fx: ['zzz'] },
  courseDone: { frames: ['cheer', 'jump', 'dance'], fps: 3, motion: 'jumpspin', fx: ['rays', 'confetti'], enter: 'twirl' },
  practice: { pose: 'idea', motion: 'bounce', fx: ['idea'] },
  practiceClean: { frames: ['smile', 'wink'], fps: 1, motion: 'float', fx: ['sparkles', 'shine'] },
  practiceEmpty: { pose: 'point', motion: 'sway', fx: ['exclaim'] },
  quests: { frames: ['confident', 'fist'], fps: 1.2, motion: 'drift', fx: ['sparkles', 'shine'] },
  questsDone: { frames: ['cheer', 'jump'], fps: 2.5, motion: 'hop', fx: ['confetti', 'stars'] },
  hearts: { frames: ['heart', 'kiss'], fps: 1.2, motion: 'heartbeat', fx: ['hearts'] },
  shopHearts: { frames: ['heart', 'kiss'], fps: 1.1, motion: 'heartbeat', fx: ['hearts', 'sparkles'] },
  shopFreeze: { frames: ['serious', 'shy'], fps: 0.9, motion: 'shake', fx: ['snow'] },
  reset: { pose: 'surprised', motion: 'shake', fx: ['exclaim'] },
  invalid: { pose: 'confused', motion: 'sway', fx: ['question'] },
  error: { pose: 'shrug', motion: 'sway', fx: ['question'] },
};

// efeitos que acompanham os pés (andam e viram junto com ela)
const FX_WITH_BODY = new Set(['dust']);
// quantidade de partículas por efeito
const FX_COUNT = { sparkles: 5, stars: 8, hearts: 5, rain: 6, snow: 9, question: 3, exclaim: 1, idea: 1, notes: 4, dust: 4, embers: 8, zzz: 3, confetti: 12, rays: 1, shine: 1 };
const FX_GLYPH = { snow: '❄', hearts: '♥', question: '?', exclaim: '!', idea: '💡', notes: ['♪', '♫'], zzz: 'z' };
const CONFETTI = ['#E5E145', '#FF9F1C', '#FF5A5F', '#3BA7F5', '#2FBF71', '#F5F5F7'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.random() * (b - a);

/** Resolve uma situação (ou pose direta) para {poses, fps, motion, fx, enter}. */
export function resolveScene(scene, key) {
  let s = SCENES[scene];
  if (!s) s = POSES.includes(scene) ? { pose: scene } : { pose: 'idle' };
  if (s.variants) s = s.random || !key ? (s.variants[key] ?? pick(Object.values(s.variants))) : (s.variants[key] ?? s.variants.default);
  const poses = s.frames ?? [Array.isArray(s.pose) ? pick(s.pose) : s.pose];
  return {
    poses: poses.filter((p) => POSES.includes(p)),
    fps: s.fps ?? 2.5,
    motion: s.motion ?? 'float',
    fx: s.fx ?? ['sparkles'],
    enter: s.enter === undefined ? pick(['pop', 'rise', 'twirl']) : s.enter,
  };
}

export const spriteUrl = (pose) => `${SPRITES}/${pose}.webp`;

function fxLayer(type) {
  const layer = document.createElement('span');
  layer.className = `dede-fx dede-fx--${type}`;
  layer.setAttribute('aria-hidden', 'true');
  const n = FX_COUNT[type] ?? 4;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const glyph = FX_GLYPH[type];
    if (glyph) p.textContent = Array.isArray(glyph) ? glyph[i % glyph.length] : glyph;
    p.style.setProperty('--i', i);
    p.style.setProperty('--r', rand(0, 1).toFixed(3));
    p.style.setProperty('--a', `${Math.round((360 / n) * i + rand(-12, 12))}deg`);
    if (type === 'confetti') p.style.setProperty('--c', CONFETTI[i % CONFETTI.length]);
    layer.append(p);
  }
  return layer;
}

/**
 * Cria a Teacher Dede animada.
 * @param {string} scene  situação (SCENES) ou pose direta
 * @param {object} [o]
 * @param {string} [o.key]         variante da situação (ex.: tipo de exercício)
 * @param {string} [o.motion]      força um movimento
 * @param {string[]} [o.fx]        força efeitos
 * @param {string|false} [o.enter] força uma entrada (false = sem entrada)
 * @param {boolean} [o.effects=true] false desliga brilho e efeitos (ícones pequenos)
 * @param {boolean} [o.pop=true]   false = sem animação de entrada
 * @param {string} [o.className]
 */
export function dede(scene = 'idle', o = {}) {
  const r = resolveScene(scene, o.key);
  const motion = o.motion ?? r.motion;
  const fx = o.effects === false ? [] : (o.fx ?? r.fx);
  const enter = o.pop === false || o.enter === false ? null : (o.enter ?? r.enter);
  const poses = r.poses.length ? r.poses : ['idle'];

  const el = document.createElement('span');
  el.className = ['dede', `dede--${motion}`, enter && `dede--in-${enter}`, o.className].filter(Boolean).join(' ');
  el.dataset.pose = poses.join(',');
  el.style.setProperty('--delay', `${(-Math.random() * 4).toFixed(2)}s`);

  // quadros: todas as poses empilhadas; cada uma aparece na sua vez
  const n = poses.length;
  const frameDur = 1 / (r.fps || 2.5);
  const frames = poses.map((pose, i) => {
    const delay = n > 1 ? -(((n - i) % n) * frameDur) : 0;
    const style = n > 1 ? ` style="animation: dede-frame-${n} ${(n * frameDur).toFixed(3)}s steps(1, end) infinite ${delay.toFixed(3)}s"` : '';
    return `<img class="dede-img" src="${spriteUrl(pose)}" alt="${i === 0 ? 'Teacher Dede' : ''}" draggable="false" decoding="async"${style}>`;
  }).join('');
  const shine = fx.includes('shine')
    ? `<span class="dede-shine" style="-webkit-mask-image:url(${spriteUrl(poses[0])});mask-image:url(${spriteUrl(poses[0])})"></span>`
    : '';

  el.innerHTML = `${o.effects === false ? '' : '<span class="dede-glow" aria-hidden="true"></span>'}
    <span class="dede-stage">
      <span class="dede-shadow" aria-hidden="true"></span>
      <span class="dede-turn"><span class="dede-body">${frames}${shine}</span></span>
    </span>`;

  const stage = el.querySelector('.dede-stage');
  for (const type of fx) {
    if (type === 'shine') continue;
    if (type === 'rays') el.prepend(fxLayer(type));
    else if (FX_WITH_BODY.has(type)) stage.append(fxLayer(type));
    else el.append(fxLayer(type));
  }
  return el;
}

const preloaded = new Set();
/** Baixa as imagens das situações antes de precisar (evita "piscar"). */
export function preloadPoses(scenes) {
  for (const sc of scenes) {
    const s = SCENES[sc];
    const all = !s ? [sc] : s.variants ? Object.values(s.variants).flatMap((v) => v.frames ?? [v.pose].flat()) : s.frames ?? [s.pose].flat();
    for (const pose of all) {
      if (!POSES.includes(pose) || preloaded.has(pose)) continue;
      preloaded.add(pose);
      const img = new Image();
      img.decoding = 'async';
      img.src = spriteUrl(pose);
    }
  }
}
