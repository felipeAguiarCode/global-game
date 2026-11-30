import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { completedLessonIds } from '../content.js';
import { h } from '../ui/dom.js';
import { dede } from '../ui/dede.js';
import { navigate } from '../router.js';
import { RUSH_LEVELS, RUSH_ZONES } from '../core/rush.js';
import { rushBest, bugBest } from '../game.js';
import { BUG_LEVELS } from '../core/bughunt.js';

/** Atividades do English 4 Tech, para quem ainda não tem o que praticar aqui. */
const PRACTICE_URL = 'https://web.dio.me/english-4-tech/6c3c7a47-c219-43ed-acca-7ec6950ef053/activities/94afee94-5df6-49a1-b346-b4ec0b5e9d36';

/** Cartão do mini-game Word Rush. */
function rushCard() {
  const best = Math.max(0, ...Object.keys(RUSH_LEVELS).map((id) => rushBest(id)));
  return h('div', { class: 'card game-card' },
    h('div', { class: 'game-card-dede' }, dede('rushMenu', { enter: false })),
    h('div', { class: 'game-card-body' },
      h('div', { class: 'game-card-title' }, h('h2', null, 'Word Rush'), h('span', { class: 'e4t-badge' }, 'MINI-GAME')),
      h('p', null, 'As palavras caem pelas pistas como notas musicais. Digite a tradução e aperte Enter: quanto antes, maior o multiplicador.'),
      h('div', { class: 'chips game-card-chips' },
        RUSH_ZONES.map((z) => h('span', { class: `rush-chip is-${z.id}` }, z.label)),
        h('span', { class: 'chip' }, '3 dificuldades'),
        best ? h('span', { class: 'chip' }, `🏆 ${best} pts`) : null,
      ),
    ),
    h('button', { class: 'btn', onClick: () => navigate('/practice/rush') }, 'Jogar'),
  );
}

/** Cartão do mini-game Bug Hunt. */
function bugCard() {
  const best = Math.max(0, ...Object.keys(BUG_LEVELS).map((id) => bugBest(id)));
  return h('div', { class: 'card game-card' },
    h('div', { class: 'game-card-dede' }, dede('bugMenu', { enter: false })),
    h('div', { class: 'game-card-body' },
      h('div', { class: 'game-card-title' }, h('h2', null, 'Bug Hunt'), h('span', { class: 'e4t-badge' }, 'MINI-GAME')),
      h('p', null, 'Code review de inglês: cada frase tem uma palavra errada. Ache o bug antes do tempo acabar, escolha a correção e aprenda o porquê.'),
      h('div', { class: 'chips game-card-chips' },
        ['Gramática', 'Falsos cognatos', 'Preposições', 'Inglês de dev'].map((t) => h('span', { class: 'chip' }, t)),
        best ? h('span', { class: 'chip' }, `🏆 ${best} pts`) : null,
      ),
    ),
    h('button', { class: 'btn', onClick: () => navigate('/practice/bugs') }, 'Jogar'),
  );
}

export function renderPractice(root) {
  const s = getState();
  const lessons = completedLessonIds(s).length;
  const mistakes = s.mistakes.length;
  const heartsFull = s.hearts.count >= CONFIG.HEARTS_MAX;

  const card = lessons
    ? h('div', { class: 'card practice-card' },
        dede(mistakes ? 'practice' : 'practiceClean'),
        h('h2', null, mistakes ? 'Revise seus erros' : 'Pratique o que já aprendeu'),
        h('p', null, mistakes
          ? `Você tem ${mistakes} ${mistakes === 1 ? 'item' : 'itens'} para reforçar. A prática começa por eles.`
          : 'Nenhum erro pendente. A prática mistura conteúdo das lições que você já fez.'),
        h('div', { class: 'chips' },
          h('span', { class: 'chip' }, `${CONFIG.SIZES.practice} exercícios`),
          h('span', { class: 'chip' }, `+${CONFIG.XP.practice} XP`),
          h('span', { class: 'chip' }, heartsFull ? '❤️ corações cheios' : '+1 ❤️'),
          h('span', { class: 'chip' }, 'não gasta corações'),
        ),
        h('button', { class: 'btn btn-block', onClick: () => navigate('/practice/go') }, 'Começar prática'),
      )
    : h('div', { class: 'card practice-card' },
        dede('practiceEmpty'),
        h('h2', null, 'Continue praticando no DIO Global'),
        h('p', null, 'Siga com as atividades do English 4 Tech. A prática daqui libera quando você concluir sua primeira lição.'),
        h('a', { class: 'btn btn-block', href: PRACTICE_URL, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Continue praticando no DIO Global (abre em nova aba)' },
          'Continue praticando no DIO Global'),
      );

  root.replaceChildren(h('div', { class: 'page' },
    h('h1', { class: 'page-title' }, 'Praticar'),
    h('p', { class: 'page-subtitle' }, 'Reforce o que você errou e recupere corações sem risco.'),
    card,
    h('h2', { class: 'section-title' }, 'Mini-games'),
    rushCard(),
    bugCard(),
  ));
}
