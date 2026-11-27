// Teacher Dede — sprites recortados de assets/character/dede*.png (tools/cut_sprites.py).
// Cada situação do app tem pose(s), movimento, efeitos e entrada próprios.
// Ela está sempre animada, no estilo "personagem de papel".

const SPRITES = 'assets/character/sprites';

export const POSES = [
  // folha 1
  'idle', 'wave', 'thumbs-up', 'peace', 'idea', 'present',
  'laugh', 'wink', 'smile', 'kiss', 'heart', 'excited',
  'think', 'shrug', 'surprised', 'confused', 'lean', 'hi',
  'serious', 'angry', 'whistle', 'sad', 'cry', 'sleepy',
  'walk', 'run', 'jump', 'dance', 'sit', 'kneel',
  'confident', 'cheer', 'shy', 'watch', 'point', 'fist',
  // folha 2
  'shush', 'ok', 'stop', 'offer', 'pray', 'no',
  'facepalm', 'sheepish', 'yuck', 'lol', 'headache', 'meh',
  'read', 'write', 'coffee', 'laptop', 'tablet', 'gamepad',
  'back', 'balance', 'crawl', 'push', 'sit-legs', 'squat',
  'hug-knees', 'meditate', 'plank', 'lie-dream', 'tie-shoe', 'proud',
  'dash', 'kneel-look', 'flex', 'lookout', 'ready', 'giggle',
  // folha 3 (objetos)
  'magnify', 'binoculars', 'flashlight', 'key', 'measure', 'compass',
  'origami', 'sew', 'cut-star', 'paint', 'pottery', 'tangle',
  'icecream', 'lemon', 'soup', 'toast', 'noodles', 'orange-head',
  'yoyo', 'juggle', 'paper-plane', 'spin-top', 'bubbles', 'snowglobe',
  'harmonica', 'maracas', 'triangle', 'tambourine', 'sing', 'party-horn',
  'water-plant', 'sweep', 'box', 'cable', 'padlock', 'gift',
];

/** Movimentos (classes dede--<nome> em css/dede.css). */
export const MOTIONS = [
  'float', 'sway', 'hop', 'bounce', 'jumpspin', 'spin', 'walk', 'run', 'shake', 'heartbeat', 'drift', 'flutter',
  'nod', 'wiggle', 'rock', 'tumble', 'fold', 'wavy', 'pushup', 'creep', 'peek', 'sip', 'bob', 'shimmy',
];

/** Efeitos sobrepostos (classes dede-fx--<nome>). */
export const EFFECTS = [
  'sparkles', 'stars', 'hearts', 'rain', 'snow', 'question', 'exclaim', 'idea', 'notes', 'dust', 'embers', 'zzz',
  'confetti', 'rays', 'shine', 'letters', 'pages', 'steam', 'code', 'sweat', 'cross', 'check', 'speed', 'sound', 'pixels',
  'bubbles',
];

/** Entradas (classes dede--in-<nome>). */
export const ENTRANCES = ['pop', 'drop', 'rise', 'twirl'];

/**
 * Situações. Campos:
 *  pose    string | string[] (lista = sorteia uma)
 *  frames  string[]  animação quadro a quadro entre poses (até 4)
 *  fps     quadros por segundo (padrão 2.5)
 *  motion  movimento · fx: efeitos · enter: entrada
 *  variants  sub-situações escolhidas por `key` (ou sorteadas se random)
 */
export const SCENES = {
  // onboarding
  welcome: { frames: ['wave', 'hi'], fps: 2.2, motion: 'float', fx: ['sparkles', 'shine'], enter: 'drop' },
  askName: { frames: ['present', 'offer'], fps: 1.2, motion: 'sway', fx: ['question'] },
  askAvatar: { frames: ['wink', 'ok'], fps: 1.4, motion: 'bounce', fx: ['hearts'] },
  askGoal: { frames: ['watch', 'compass'], fps: 1, motion: 'sway', fx: ['sparkles'] },
  // reação a cada avatar escolhido no onboarding
  avatar: {
    variants: {
      fox: { frames: ['magnify', 'wink'], fps: 1.2, motion: 'wiggle', fx: ['sparkles', 'shine'] },
      panda: { frames: ['noodles', 'meditate'], fps: 0.9, motion: 'rock', fx: ['steam', 'sparkles'] },
      koala: { frames: ['water-plant', 'sleepy'], fps: 0.8, motion: 'flutter', fx: ['zzz'] },
      frog: { frames: ['bubbles', 'jump'], fps: 1.4, motion: 'hop', fx: ['bubbles'] },
      tiger: { frames: ['ready', 'push'], fps: 1.6, motion: 'shake', fx: ['embers'] },
      octopus: { frames: ['juggle', 'dance'], fps: 1.6, motion: 'wavy', fx: ['notes'] },
      lion: { frames: ['proud', 'confident'], fps: 1, motion: 'bounce', fx: ['rays', 'shine'] },
      penguin: { frames: ['snowglobe', 'icecream'], fps: 1, motion: 'wiggle', fx: ['snow'] },
    },
  },

  // enunciados com balão (mc, wordbank, type)
  prompt: {
    variants: {
      mc: { frames: ['smile', 'offer'], fps: 1, motion: 'float', fx: ['sparkles'] },
      wordbank: { frames: ['present', 'origami'], fps: 1, motion: 'sway', fx: ['letters'] },
      type: { pose: 'laptop', motion: 'nod', fx: ['code', 'letters'] },
      default: { pose: 'smile', motion: 'float', fx: ['sparkles'] },
    },
  },
  // Dede em cena nas atividades sem balão próprio
  coach: {
    variants: {
      emoji: { frames: ['binoculars', 'magnify', 'lookout'], fps: 0.9, motion: 'sway', fx: ['sparkles'] },
      fill: { frames: ['write', 'read'], fps: 0.8, motion: 'nod', fx: ['pages'] },
      sequence: { frames: ['headache', 'idea'], fps: 0.9, motion: 'flutter', fx: ['question'] },
      match: { frames: ['gamepad', 'juggle'], fps: 1, motion: 'wiggle', fx: ['pixels'] },
      listen: { frames: ['shush', 'harmonica'], fps: 0.8, motion: 'sway', fx: ['sound'] },
      default: { pose: 'smile', motion: 'float', fx: ['sparkles'] },
    },
  },
  // pensando enquanto você responde (já escolheu algo, ainda não verificou)
  pondering: {
    random: true,
    variants: {
      think: { frames: ['think', 'idea'], fps: 1.2, motion: 'flutter', fx: ['question'], enter: 'pop' },
      look: { frames: ['lookout', 'shush'], fps: 1, motion: 'sway', fx: ['sparkles'], enter: 'pop' },
      read: { pose: 'read', motion: 'nod', fx: ['pages'], enter: 'pop' },
      magnify: { pose: 'magnify', motion: 'bob', fx: ['question'], enter: 'pop' },
    },
  },

  // reações às respostas
  correct: {
    random: true,
    variants: {
      thumbs: { pose: ['thumbs-up', 'peace', 'ok'], motion: 'hop', fx: ['stars'], enter: 'rise' },
      laugh: { pose: ['laugh', 'giggle', 'lol'], motion: 'wiggle', fx: ['check', 'sparkles'], enter: 'rise' },
      proud: { pose: ['excited', 'proud', 'wink'], motion: 'bounce', fx: ['sparkles', 'shine'], enter: 'twirl' },
      party: { pose: ['party-horn', 'tambourine'], motion: 'shimmy', fx: ['confetti'], enter: 'drop' },
    },
  },
  combo: { frames: ['juggle', 'flex', 'jump'], fps: 3, motion: 'tumble', fx: ['embers', 'stars'], enter: 'twirl' },
  almost: { pose: 'ok', motion: 'bounce', fx: ['check', 'idea'], enter: 'rise' },
  wrong: {
    random: true,
    variants: {
      confused: { pose: 'confused', motion: 'sway', fx: ['question'], enter: 'rise' },
      shrug: { pose: 'shrug', motion: 'shake', fx: ['question'], enter: 'rise' },
      sad: { pose: 'sad', motion: 'float', fx: ['rain'], enter: 'rise' },
      facepalm: { pose: 'facepalm', motion: 'fold', fx: ['sweat'], enter: 'rise' },
      headache: { pose: 'headache', motion: 'wavy', fx: ['sweat', 'question'], enter: 'rise' },
      no: { pose: 'no', motion: 'shake', fx: ['cross'], enter: 'rise' },
      lemon: { pose: 'lemon', motion: 'shake', fx: ['sweat'], enter: 'rise' },
      tangle: { pose: 'cable', motion: 'wavy', fx: ['question'], enter: 'rise' },
    },
  },
  skipped: { frames: ['sheepish', 'paper-plane'], fps: 1.2, motion: 'wiggle', fx: ['sweat'], enter: 'rise' },

  // lição: carregando, corações, sair, fim
  loading: {
    random: true,
    variants: {
      run: { frames: ['run', 'dash'], fps: 4, motion: 'run', fx: ['dust', 'speed'] },
      box: { pose: 'box', motion: 'shake', fx: ['sweat'] },
    },
  },
  noHearts: { frames: ['cry', 'hug-knees'], fps: 0.8, motion: 'shake', fx: ['rain'] },
  quit: { frames: ['pray', 'sad'], fps: 1, motion: 'sway', fx: ['rain'] },
  endLesson: { frames: ['cheer', 'party-horn', 'jump'], fps: 2.5, motion: 'hop', fx: ['confetti', 'sparkles'], enter: 'drop' },
  endPerfect: { frames: ['jump', 'party-horn', 'flex', 'cheer'], fps: 3, motion: 'jumpspin', fx: ['rays', 'stars', 'shine'], enter: 'twirl' },
  endPractice: { frames: ['maracas', 'tambourine', 'dance'], fps: 2, motion: 'shimmy', fx: ['notes', 'sparkles'], enter: 'drop' },
  streak: { frames: ['fist', 'flex'], fps: 1.6, motion: 'hop', fx: ['embers', 'rays'], enter: 'drop' },
  streakLost: { frames: ['cry', 'facepalm'], fps: 0.8, motion: 'shake', fx: ['rain'] },

  // meta, caminho, páginas
  goalMet: { frames: ['excited', 'heart'], fps: 1.5, motion: 'bounce', fx: ['hearts'] },
  goalPending: { frames: ['watch', 'lookout'], fps: 0.8, motion: 'sway', fx: [] },
  pathCurrent: { frames: ['walk', 'run'], fps: 3, motion: 'walk', fx: ['dust'] },
  pathDone: { frames: ['kneel', 'water-plant', 'proud'], fps: 1.2, motion: 'float', fx: ['stars', 'shine'] },
  // unidades ainda não iniciadas: cada uma com sua cena, ligada ao tema
  pathLocked: {
    variants: {
      u1: { frames: ['water-plant', 'meditate'], fps: 0.6, motion: 'rock', fx: ['sparkles'] },
      u2: { frames: ['coffee', 'read', 'write'], fps: 0.8, motion: 'sip', fx: ['steam', 'pages'] },
      u3: { frames: ['sing', 'laptop', 'shush'], fps: 0.8, motion: 'sway', fx: ['sound'] },
      u4: { frames: ['magnify', 'cable', 'laptop'], fps: 0.8, motion: 'nod', fx: ['code', 'sweat'] },
      u5: { frames: ['measure', 'watch', 'compass'], fps: 0.8, motion: 'bob', fx: ['sparkles'] },
      default: { frames: ['sit', 'meditate'], fps: 0.7, motion: 'peek', fx: ['zzz'] },
    },
  },
  courseDone: { frames: ['cheer', 'party-horn', 'dance', 'flex'], fps: 3, motion: 'jumpspin', fx: ['rays', 'confetti'], enter: 'twirl' },
  chest: { frames: ['gift', 'excited'], fps: 1.4, motion: 'hop', fx: ['confetti', 'stars'], enter: 'drop' },
  practice: { frames: ['magnify', 'read', 'write'], fps: 0.8, motion: 'nod', fx: ['pages', 'idea'] },
  practiceClean: { frames: ['coffee', 'toast'], fps: 0.7, motion: 'sip', fx: ['steam', 'sparkles'] },
  practiceEmpty: { frames: ['offer', 'point'], fps: 1, motion: 'sway', fx: ['exclaim'] },
  quests: { frames: ['binoculars', 'compass', 'ready'], fps: 1, motion: 'drift', fx: ['sparkles', 'shine'] },
  questsDone: { frames: ['gift', 'cheer'], fps: 1.6, motion: 'hop', fx: ['confetti', 'stars'] },
  hearts: { frames: ['heart', 'kiss'], fps: 1.2, motion: 'heartbeat', fx: ['hearts'] },
  homeMet: { frames: ['flex', 'fist', 'party-horn'], fps: 1.4, motion: 'hop', fx: ['embers', 'rays'], enter: 'drop' },
  homePending: { frames: ['watch', 'ready'], fps: 1, motion: 'sway', fx: ['exclaim'], enter: 'rise' },
  homeStart: { frames: ['wave', 'compass'], fps: 1.2, motion: 'sway', fx: ['sparkles'], enter: 'drop' },
  homeStats: { frames: ['write', 'measure'], fps: 0.8, motion: 'nod', fx: ['pages'] },
  e4t: { frames: ['laptop', 'paper-plane'], fps: 0.8, motion: 'nod', fx: ['code'] },
  profile: { frames: ['proud', 'paint'], fps: 0.8, motion: 'float', fx: ['shine', 'sparkles'] },
  shopHearts: { frames: ['heart', 'kiss'], fps: 1.1, motion: 'heartbeat', fx: ['hearts', 'sparkles'] },
  shopFreeze: { frames: ['snowglobe', 'serious', 'shy'], fps: 0.9, motion: 'shake', fx: ['snow'] },
  reset: { frames: ['sweep', 'stop'], fps: 1, motion: 'shake', fx: ['exclaim'] },
  invalid: { frames: ['padlock', 'no'], fps: 1, motion: 'shake', fx: ['cross'] },
  error: { frames: ['cable', 'facepalm', 'shrug'], fps: 0.9, motion: 'wavy', fx: ['sweat', 'question'] },

  // mini-game Word Rush
  rushMenu: { frames: ['juggle', 'yoyo', 'gamepad'], fps: 1.1, motion: 'bob', fx: ['pixels', 'sparkles'], enter: 'drop' },
  rushIdle: { frames: ['gamepad', 'yoyo'], fps: 1, motion: 'wiggle', fx: ['pixels'] },
  rushGreen: { frames: ['party-horn', 'cheer'], fps: 2.5, motion: 'hop', fx: ['confetti', 'stars'], enter: 'pop' },
  rushYellow: { pose: ['thumbs-up', 'ok', 'tambourine'], motion: 'bounce', fx: ['stars'], enter: 'pop' },
  rushRed: { pose: ['sheepish', 'spin-top'], motion: 'wiggle', fx: ['sweat'], enter: 'pop' },
  rushMiss: { pose: ['lemon', 'facepalm'], motion: 'shake', fx: ['cross'], enter: 'pop' },
  rushWin: { frames: ['party-horn', 'juggle', 'cheer', 'maracas'], fps: 2.5, motion: 'jumpspin', fx: ['rays', 'confetti'], enter: 'twirl' },
  rushLose: { frames: ['cry', 'lemon'], fps: 0.9, motion: 'shake', fx: ['rain'], enter: 'drop' },
};

// efeitos que acompanham o corpo (andam e viram junto com ela)
const FX_WITH_BODY = new Set(['dust', 'speed']);
// quantidade de partículas por efeito
const FX_COUNT = {
  sparkles: 5, stars: 8, hearts: 5, rain: 6, snow: 9, question: 3, exclaim: 1, idea: 1, notes: 4, dust: 4,
  embers: 8, zzz: 3, confetti: 12, rays: 1, shine: 1, letters: 5, pages: 4, steam: 3, code: 4, sweat: 4,
  cross: 1, check: 3, speed: 5, sound: 3, pixels: 7, bubbles: 6,
};
const FX_GLYPH = {
  snow: '❄', hearts: '♥', question: '?', exclaim: '!', idea: '💡', notes: ['♪', '♫'], zzz: 'z',
  letters: ['A', 'b', 'C', 'd', 'E'], code: ['</>', '{ }', '( )', ';'], cross: '✕', check: '✓',
};
const COLORS = ['#E5E145', '#FF9F1C', '#FF5A5F', '#3BA7F5', '#2FBF71', '#F5F5F7', '#9B6BDB'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.random() * (b - a);

/** Resolve uma situação (ou pose direta) para {poses, fps, motion, fx, enter}. */
export function resolveScene(scene, key) {
  let s = SCENES[scene];
  if (!s) s = POSES.includes(scene) ? { pose: scene } : { pose: 'idle' };
  if (s.variants) s = s.variants[key] ?? (s.random ? pick(Object.values(s.variants)) : s.variants.default ?? pick(Object.values(s.variants)));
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
    p.style.setProperty('--c', COLORS[i % COLORS.length]);
    layer.append(p);
  }
  return layer;
}

/**
 * Cria a Teacher Dede animada.
 * @param {string} scene  situação (SCENES) ou pose direta
 * @param {object} [o]
 * @param {string} [o.key]         variante da situação (ex.: tipo de exercício, unidade)
 * @param {string} [o.motion]      força um movimento
 * @param {string[]} [o.fx]        força efeitos
 * @param {string|false} [o.enter] força uma entrada (false = sem entrada)
 * @param {boolean} [o.effects=true] false desliga brilho e efeitos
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
    else if (FX_WITH_BODY.has(type)) stage.prepend(fxLayer(type));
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
