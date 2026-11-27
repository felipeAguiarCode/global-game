import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { completedLessonIds } from '../content.js';
import { h } from '../ui/dom.js';
import { dede } from '../ui/dede.js';
import { navigate } from '../router.js';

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
        h('h2', null, 'Nada para praticar ainda'),
        h('p', null, 'Complete sua primeira lição para liberar a prática.'),
        h('a', { class: 'btn btn-block', href: '#/learn' }, 'Ir para as lições'),
      );

  root.replaceChildren(h('div', { class: 'page' },
    h('h1', { class: 'page-title' }, 'Praticar'),
    h('p', { class: 'page-subtitle' }, 'Reforce o que você errou e recupere corações sem risco.'),
    card,
  ));
}
