// Galeria da Teacher Dede: todas as situações, movimentos, efeitos, entradas e poses.

import { h } from '../ui/dom.js';
import { dede, SCENES, POSES, MOTIONS, EFFECTS, ENTRANCES, resolveScene } from '../ui/dede.js';
import { PROMO_VARIANTS } from '../core/promo.js';
import { showPromo } from '../ui/promo.js';
import { getState } from '../store.js';

const SCENE_LABEL = {
  avatar: 'Reação ao avatar',
  coach: 'Dede em cena no exercício',
  chest: 'Baú aberto',
  e4t: 'Caixa English 4 Tech',
  homeStats: 'Home: exercícios feitos',
  profile: 'Perfil: recordes',
  rushMenu: 'Word Rush: menu',
  rushIdle: 'Word Rush: jogando',
  rushGreen: 'Word Rush: acerto na verde',
  rushYellow: 'Word Rush: acerto na amarela',
  rushRed: 'Word Rush: acerto na vermelha',
  rushMiss: 'Word Rush: palavra perdida',
  rushTypo: 'Word Rush: digitou algo que não existe',
  rushCombo: 'Word Rush: combo de 5',
  rushDanger: 'Word Rush: última vida',
  bugMenu: 'Bug Hunt: menu',
  bugHunt: 'Bug Hunt: procurando o bug',
  bugFound: 'Bug Hunt: achou o bug',
  bugFixed: 'Bug Hunt: bug corrigido',
  bugWrong: 'Bug Hunt: errou',
  bugTimeout: 'Bug Hunt: acabou o tempo',
  bugCombo: 'Bug Hunt: combo de 5',
  bugDanger: 'Bug Hunt: última vida',
  bugWin: 'Bug Hunt: review aprovado',
  bugLose: 'Bug Hunt: fim de jogo',
  promoBug: 'Convite: Bug Hunt',
  moduleBanner: 'Banner do módulo',
  lessonPop: 'Popover da lição',
  promoCode: 'Convite: subir de nível', promoHabit: 'Convite: hábito', promoCareer: 'Convite: carreira',
  promoAdventure: 'Convite: aventura', promoUnlock: 'Convite: desbloquear', promoMeetings: 'Convite: reuniões',
  promoGlobal: 'Convite: time global', promoProud: 'Convite: orgulho', promoStudy: 'Convite: estudo',
  promoParty: 'Convite: comemoração', promoStreak: 'Convite: streak', promoRush: 'Convite: Word Rush',
  promoGift: 'Convite: presente',
  rushWin: 'Word Rush: vitória',
  rushLose: 'Word Rush: fim de jogo',
  pondering: 'Pensando na resposta',
  welcome: 'Boas-vindas', askName: 'Pergunta o nome', askAvatar: 'Escolha do avatar',
  askGoal: 'Meta diária', prompt: 'Enunciado', correct: 'Acertou', combo: 'Combo (5+ seguidas)',
  almost: 'Quase (acento ou digitação)', wrong: 'Errou', skipped: 'Pulou', loading: 'Carregando',
  noHearts: 'Sem corações', quit: 'Quer sair?', endLesson: 'Fim da lição', endPerfect: 'Lição perfeita',
  endPractice: 'Fim da prática', streak: 'Streak subiu', streakLost: 'Streak perdido', goalMet: 'Meta batida',
  goalPending: 'Meta pendente', pathCurrent: 'Caminho: unidade atual', pathDone: 'Caminho: unidade concluída',
  pathLocked: 'Caminho: unidade bloqueada', courseDone: 'Curso concluído', practice: 'Praticar erros',
  practiceClean: 'Praticar sem erros pendentes', practiceEmpty: 'Praticar (nada liberado)', quests: 'Quests',
  questsDone: 'Quests concluídas', hearts: 'Corações', shopHearts: 'Loja: recarga de corações', homeMet: 'Home: meta batida', homePending: 'Home: streak em risco', homeStart: 'Home: começar streak', shopFreeze: 'Loja: streak freeze', reset: 'Resetar progresso', invalid: 'Arquivo inválido',
  error: 'Erro',
};

const VARIANT_LABEL = {
  mc: 'múltipla escolha', wordbank: 'montar frase', type: 'digitar', default: 'padrão', emoji: 'emoji', fill: 'lacuna',
  sequence: 'sequência', match: 'pares', listen: 'escuta', u1: 'unidade 1 (primeiro dia)', u2: 'unidade 2 (daily)',
  u3: 'unidade 3 (reuniões)', u4: 'unidade 4 (código e bugs)', u5: 'unidade 5 (prazos)', u6: 'unidade 6 (retrospectiva)', u7: 'unidade 7 (code review)', u8: 'unidade 8 (incidentes)', u9: 'unidade 9 (roadmap)', u10: 'unidade 10 (entrevista)', think: 'pensando', look: 'olhando',
  read: 'lendo', magnify: 'lupa', party: 'festa', lemon: 'limão', tangle: 'cabo embolado', run: 'correndo', box: 'carregando caixa', thumbs: 'joinha', laugh: 'rindo', proud: 'orgulhosa', confused: 'confusa', shrug: 'ombros', sad: 'triste', facepalm: 'mão na testa', headache: 'dor de cabeça', no: 'não', fox: '🦊 raposa', panda: '🐼 panda', koala: '🐨 coala',
  frog: '🐸 sapo', tiger: '🐯 tigre', octopus: '🐙 polvo', lion: '🦁 leão', penguin: '🐧 pinguim',
  duck: 'pato de borracha', approve: 'aprovado', conflict: 'conflito de merge', hotfix: 'incêndio em produção',
  terminal: 'terminal', review: 'revisão', chest: 'baú', gamepad: 'videogame', typing: 'digitando', coffee: 'café',
  deploy: 'deploy', juggle: 'malabares', flex: 'músculo', music: 'música', code: 'código', sheepish: 'sem graça',
  phew: 'ufa', perf: 'no limite', sleepy: 'dormindo', bug: 'bug', diff: 'diff', tumble: 'cambalhota',
  rocket: 'foguete', panic: 'botão de pânico', fire: 'fogo', cry: 'chorando', sleep: 'dormindo no teclado',
};

/** Rótulo da variante; ids de lição (u1-l2) viram "unidade 1, lição 2". */
function variantLabel(key) {
  const m = /^u(\d+)-l(\d+)$/.exec(key);
  return m ? `unidade ${m[1]}, lição ${m[2]}` : VARIANT_LABEL[key] ?? key;
}

const MOTION_LABEL = {
  float: 'Flutuar + virar papel', sway: 'Balançar', hop: 'Pulinhos', bounce: 'Quicar', jumpspin: 'Pirueta no pulo',
  spin: 'Giro de papel', walk: 'Andar e virar', run: 'Correr e virar', shake: 'Tremidinha', heartbeat: 'Coração batendo',
  drift: 'Deriva em 8', flutter: 'Esvoaçar', nod: 'Concordar', wiggle: 'Rebolado', rock: 'Cadeira de balanço',
  tumble: 'Estrela no ar', fold: 'Dobrar papel', wavy: 'Papel ao vento', pushup: 'Flexão', creep: 'Rastejar',
  peek: 'Surgir do chão', sip: 'Tomar um gole', bob: 'Quique de ioiô', shimmy: 'Chacoalhar',
  typing: 'Digitando', launch: 'Decolar', panic: 'Pânico',
};
const MOTION_POSE = {
  walk: 'walk', run: 'run', hop: 'cheer', jumpspin: 'jump', heartbeat: 'heart', shake: 'cry', flutter: 'sit', spin: 'peace',
  nod: 'read', wiggle: 'giggle', rock: 'hug-knees', tumble: 'balance', fold: 'facepalm', wavy: 'headache', pushup: 'plank',
  creep: 'crawl', peek: 'kneel-look', sip: 'coffee', drift: 'lookout', bounce: 'ok', sway: 'offer', float: 'proud',
  bob: 'yoyo', shimmy: 'maracas', typing: 'keyboard', launch: 'deploy', panic: 'panic-button',
};

const FX_LABEL = {
  sparkles: 'Faíscas', stars: 'Estrelas', hearts: 'Corações', rain: 'Nuvem de chuva', snow: 'Neve', question: 'Interrogação',
  exclaim: 'Exclamação', idea: 'Lâmpada', notes: 'Notas musicais', dust: 'Poeira', embers: 'Brasas', zzz: 'Zzz',
  confetti: 'Confete', rays: 'Raios', shine: 'Brilho recortado', letters: 'Letras', pages: 'Folhas voando',
  steam: 'Vapor', code: 'Código', sweat: 'Suor', cross: 'X de erro', check: 'Check', speed: 'Velocidade',
  sound: 'Ondas de som', pixels: 'Pixels 8 bits', bubbles: 'Bolhas de sabão', binary: 'Zeros e uns',
  gears: 'Engrenagens', fire: 'Fogo',
};
const FX_POSE = {
  sparkles: ['smile', 'float'], stars: ['thumbs-up', 'hop'], hearts: ['heart', 'heartbeat'], rain: ['sad', 'float'], snow: ['serious', 'shake'],
  question: ['confused', 'sway'], exclaim: ['surprised', 'shake'], idea: ['idea', 'bounce'], notes: ['dance', 'bounce'],
  dust: ['run', 'run'], embers: ['fist', 'hop'], zzz: ['sit', 'flutter'], confetti: ['cheer', 'hop'],
  rays: ['confident', 'float'], shine: ['wink', 'float'], letters: ['write', 'nod'], pages: ['read', 'nod'],
  steam: ['coffee', 'sip'], code: ['laptop', 'nod'], sweat: ['push', 'shake'], cross: ['no', 'shake'], check: ['ok', 'bounce'],
  speed: ['dash', 'run'], sound: ['shush', 'sway'], pixels: ['gamepad', 'wiggle'], bubbles: ['bubbles', 'bob'],
  binary: ['terminal', 'typing'], gears: ['server-fix', 'nod'], fire: ['hotfix', 'panic'],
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

  const scenes = Object.entries(SCENES).flatMap(([name, sc]) => {
    const keys = sc.variants ? Object.keys(sc.variants) : [undefined];
    return keys.map((key) => {
      const r = resolveScene(name, key);
      const sub = `${r.poses.join(' → ')} · ${r.motion}${r.fx.length ? ` · ${r.fx.join(', ')}` : ''}`;
      const title = `${SCENE_LABEL[name] ?? name}${key ? ` · ${variantLabel(key)}` : ''}`;
      return card(title, dede(name, { key }), sub);
    });
  });

  // efeitos/movimentos sem rótulo ainda aparecem com o nome técnico (não quebra a galeria)
  const motions = MOTIONS.map((m) => card(MOTION_LABEL[m] ?? m, dede(MOTION_POSE[m] ?? 'idle', { motion: m, fx: [], enter: 'pop' }), m));
  const effects = EFFECTS.map((fx) => {
    const [pose, motion] = FX_POSE[fx] ?? ['smile', 'float'];
    return card(FX_LABEL[fx] ?? fx, dede(pose, { motion, fx: [fx], enter: 'pop' }), fx);
  });
  const moods = ['float', 'sway', 'bounce', 'flutter', 'nod', 'wiggle', 'rock', 'drift'];
  const poses = POSES.map((p, i) => card(p, dede(p, { motion: moods[i % moods.length], fx: ['sparkles'], enter: 'pop' })));

  // vitrine dos convites do English 4 Tech: clique para abrir o modal como ele aparece no app
  const st = getState();
  const info = { name: st?.profile?.name ?? 'dev', streak: st?.streak?.current ?? 0 };
  const promos = PROMO_VARIANTS.map((v) => h('button', { class: 'gallery-card gallery-card--btn', onClick: () => showPromo(v, info) },
    dede(v.scene, { pop: false }), h('strong', null, v.title.replace('{name}', info.name).replace('{streak}', String(info.streak))), h('small', null, `${v.id} · ${v.scene}`)));

  root.replaceChildren(h('div', { class: 'page page--wide' },
    h('div', { class: 'hero' },
      h('div', { style: { flex: '1' } },
        h('h1', null, 'Galeria da Teacher Dede'),
        h('p', null, 'Todas as poses, movimentos e efeitos usados no app. Cada situação combina pose (ou quadros), movimento, efeitos e entrada.'),
      ),
      dede('welcome'),
    ),
    section('Situações do app', 'Onde cada combinação aparece durante o jogo.', h('div', { class: 'gallery-grid' }, scenes)),
    section('Convites do English 4 Tech', 'Aparecem de tempos em tempos depois das atividades. Clique para ver o modal.', h('div', { class: 'gallery-grid' }, promos)),
    section('Movimentos', 'Ela nunca fica parada: todo sprite tem pelo menos um movimento.', h('div', { class: 'gallery-grid' }, motions)),
    section('Efeitos', 'Partículas e brilhos que se somam ao movimento.', h('div', { class: 'gallery-grid' }, effects)),
    h('section', { class: 'gallery-section' },
      h('div', { class: 'row' },
        h('h2', { class: 'section-title' }, 'Entradas'),
        h('button', { class: 'btn btn-secondary btn-sm', onClick: drawEntrances }, 'Repetir'),
      ),
      entrances,
    ),
    section(`As ${POSES.length} poses`, 'Recortadas das 4 folhas em assets/character/.', h('div', { class: 'gallery-grid gallery-grid--poses' }, poses)),
  ));
}
