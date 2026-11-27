// Galeria da Teacher Dede: todas as situações, movimentos, efeitos, entradas e poses.

import { h } from '../ui/dom.js';
import { dede, SCENES, POSES, MOTIONS, EFFECTS, ENTRANCES, resolveScene } from '../ui/dede.js';

const SCENE_LABEL = {
  welcome: 'Boas-vindas', askName: 'Pergunta o nome', askAvatar: 'Escolha do avatar',
  askGoal: 'Meta diária', prompt: 'Enunciado', correct: 'Acertou', combo: 'Combo (5+ seguidas)',
  almost: 'Quase (acento ou digitação)', wrong: 'Errou', skipped: 'Pulou', loading: 'Carregando',
  noHearts: 'Sem corações', quit: 'Quer sair?', endLesson: 'Fim da lição', endPerfect: 'Lição perfeita',
  endPractice: 'Fim da prática', streak: 'Streak subiu', streakLost: 'Streak perdido', goalMet: 'Meta batida',
  goalPending: 'Meta pendente', pathCurrent: 'Caminho: unidade atual', pathDone: 'Caminho: unidade concluída',
  pathLocked: 'Caminho: unidade bloqueada', courseDone: 'Curso concluído', practice: 'Praticar erros',
  practiceClean: 'Praticar sem erros pendentes', practiceEmpty: 'Praticar (nada liberado)', quests: 'Quests',
  questsDone: 'Quests concluídas', hearts: 'Corações', shopHearts: 'Loja: recarga de corações', shopFreeze: 'Loja: streak freeze', reset: 'Resetar progresso', invalid: 'Arquivo inválido',
  error: 'Erro',
};

const MOTION_LABEL = {
  float: 'Flutuar + virar papel', sway: 'Balançar', hop: 'Pulinhos', bounce: 'Quicar', jumpspin: 'Pirueta no pulo',
  spin: 'Giro de papel', walk: 'Andar e virar', run: 'Correr e virar', shake: 'Tremidinha', heartbeat: 'Coração batendo',
  drift: 'Deriva em 8', flutter: 'Esvoaçar',
};
const MOTION_POSE = { walk: 'walk', run: 'run', hop: 'cheer', jumpspin: 'jump', heartbeat: 'heart', shake: 'cry', flutter: 'sit', spin: 'peace' };

const FX_LABEL = {
  sparkles: 'Faíscas', stars: 'Estrelas', hearts: 'Corações', rain: 'Nuvem de chuva', snow: 'Neve', question: 'Interrogação',
  exclaim: 'Exclamação', idea: 'Lâmpada', notes: 'Notas musicais', dust: 'Poeira', embers: 'Brasas', zzz: 'Zzz',
  confetti: 'Confete', rays: 'Raios', shine: 'Brilho recortado',
};
const FX_POSE = {
  sparkles: ['smile', 'float'], stars: ['thumbs-up', 'hop'], hearts: ['heart', 'heartbeat'], rain: ['sad', 'float'], snow: ['serious', 'shake'],
  question: ['confused', 'sway'], exclaim: ['surprised', 'shake'], idea: ['idea', 'bounce'], notes: ['dance', 'bounce'],
  dust: ['run', 'run'], embers: ['fist', 'hop'], zzz: ['sit', 'flutter'], confetti: ['cheer', 'hop'],
  rays: ['confident', 'float'], shine: ['wink', 'float'],
};

const ENTER_LABEL = { pop: 'Papel virando', drop: 'Cai do alto', rise: 'Livro pop-up', twirl: 'Giro de entrada' };

function card(title, figure, sub) {
  return h('div', { class: 'gallery-card' }, figure, h('strong', null, title), sub ? h('small', null, sub) : null);
}

function section(title, desc, grid) {
  return h('section', { class: 'gallery-section' },
    h('h2', { class: 'section-title' }, title),
    desc ? h('p', { class: 'muted gallery-desc' }, desc) : null,
    grid,
  );
}

export function renderGallery(root) {
  const entrances = h('div', { class: 'gallery-grid' });
  const drawEntrances = () =>
    entrances.replaceChildren(...ENTRANCES.map((e) => card(ENTER_LABEL[e], dede('wave', { motion: 'float', fx: ['sparkles'], enter: e }), e)));
  drawEntrances();

  const scenes = Object.keys(SCENES).map((name) => {
    const r = resolveScene(name);
    const sub = `${r.poses.join(' → ')} · ${r.motion}${r.fx.length ? ` · ${r.fx.join(', ')}` : ''}`;
    return card(SCENE_LABEL[name] ?? name, dede(name), sub);
  });

  const motions = MOTIONS.map((m) => card(MOTION_LABEL[m], dede(MOTION_POSE[m] ?? 'idle', { motion: m, fx: [], enter: 'pop' }), m));
  const effects = EFFECTS.map((fx) => {
    const [pose, motion] = FX_POSE[fx];
    return card(FX_LABEL[fx], dede(pose, { motion, fx: [fx], enter: 'pop' }), fx);
  });
  const moods = ['float', 'sway', 'bounce', 'flutter', 'heartbeat', 'drift'];
  const poses = POSES.map((p, i) => card(p, dede(p, { motion: moods[i % moods.length], fx: ['sparkles'], enter: 'pop' })));

  root.replaceChildren(h('div', { class: 'page page--wide' },
    h('div', { class: 'hero' },
      h('div', { style: { flex: '1' } },
        h('h1', null, 'Galeria da Teacher Dede'),
        h('p', null, 'Todas as poses, movimentos e efeitos usados no app. Cada situação combina pose (ou quadros), movimento, efeitos e entrada.'),
      ),
      dede('welcome'),
    ),
    section('Situações do app', 'Onde cada combinação aparece durante o jogo.', h('div', { class: 'gallery-grid' }, scenes)),
    section('Movimentos', 'Ela nunca fica parada: todo sprite tem pelo menos um movimento.', h('div', { class: 'gallery-grid' }, motions)),
    section('Efeitos', 'Partículas e brilhos que se somam ao movimento.', h('div', { class: 'gallery-grid' }, effects)),
    h('section', { class: 'gallery-section' },
      h('div', { class: 'row' },
        h('h2', { class: 'section-title' }, 'Entradas'),
        h('button', { class: 'btn btn-secondary btn-sm', onClick: drawEntrances }, 'Repetir'),
      ),
      entrances,
    ),
    section(`As ${POSES.length} poses`, 'Recortadas de assets/character/dede.png.', h('div', { class: 'gallery-grid gallery-grid--poses' }, poses)),
  ));
}
