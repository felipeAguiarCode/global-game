// Learn path: unidades com nós em zigue-zague.

import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { getCourse, getFlat } from '../content.js';
import { nodeStatuses, isCourseComplete } from '../core/progress.js';
import { openChest } from '../game.js';
import { h, raw } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede } from '../ui/dede.js';
import { openModal } from '../ui/modal.js';
import { confetti } from '../ui/confetti.js';
import { sfx } from '../ui/sfx.js';
import { toast } from '../ui/toast.js';
import { navigate } from '../router.js';
import { showHeartsModal } from './chrome.js';
import { maybePromo } from '../ui/promo.js';

const OFFSETS = [0, -48, -76, -48, 0, 48, 76, 48];
const NODE_ICON = { lesson: icons.star, chest: icons.chest, review: icons.trophy };

export function renderLearn(root) {
  let popover = null;
  const closePopover = () => {
    popover?.parentElement?.classList.remove('has-pop');
    popover?.remove();
    popover = null;
  };
  const onDocClick = (e) => {
    if (popover && !e.target.closest('.path-row')) closePopover();
  };
  document.addEventListener('click', onDocClick);

  function draw() {
    closePopover();
    const s = getState();
    const course = getCourse();
    const flat = getFlat();
    const status = nodeStatuses(flat, s.progress.completedNodes);
    const page = h('div', { class: 'page learn' });

    course.sections.forEach((section, si) => {
      if (si > 0) {
        const [label, ...rest] = section.title.split('·');
        page.append(h('div', { class: 'section-divider', role: 'separator' },
          h('span', null, h('strong', null, label.trim()), rest.length ? ` · ${rest.join('·').trim()}` : '')));
      }
      section.units.forEach((unit, ui) => {
        const lessons = unit.nodes.filter((n) => n.type === 'lesson');
        const doneCount = unit.nodes.filter((n) => status[n.id] === 'done').length;
        const mirrored = ui % 2 === 1;
        const path = h('div', { class: 'path' });

        unit.nodes.forEach((node, i) => {
          const st = status[node.id];
          const x = OFFSETS[i % OFFSETS.length] * (mirrored ? -1 : 1);
          const lessonIndex = lessons.indexOf(node) + 1;
          const btn = h('button', {
            class: `node is-${node.type} is-${st}`,
            'aria-label': `${node.title}${st === 'locked' ? ' (bloqueado)' : st === 'done' ? ' (concluído)' : ''}`,
          },
            raw(st === 'locked' && node.type === 'lesson' ? icons.lock : NODE_ICON[node.type]),
            st === 'done' && node.type !== 'chest' ? h('span', { class: 'node-badge' }, raw(icons.check)) : null,
          );
          const row = h('div', { class: `path-row${st === 'current' ? ' is-current-row' : ''}`, style: { '--x': `${x}px` }, 'data-node': node.id },
            st === 'current' ? h('div', { class: 'node-tooltip' }, node.type === 'chest' ? 'ABRIR' : 'COMEÇAR') : null,
            btn,
          );
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            onNodeClick(node, st, row, lessonIndex, lessons.length, unit.id);
          });
          path.append(row);
        });

        const unitDone = doneCount === unit.nodes.length;
        const unitCurrent = unit.nodes.some((n) => status[n.id] === 'current');
        path.append(h('div', { class: `path-mascot ${mirrored ? 'is-left' : 'is-right'}` },
          dede(unitDone ? 'pathDone' : unitCurrent ? 'pathCurrent' : 'pathLocked', { pop: false, key: unit.id })));

        page.append(h('section', { class: 'unit', style: { '--unit': unit.color, '--unit-shadow': unit.shadow } },
          h('header', { class: 'unit-banner' },
            h('div', null,
              h('p', { class: 'unit-kicker' }, `${section.title.split('·')[0].trim()}, Unidade ${unit.number}`),
              h('h2', null, unit.title),
              h('p', null, unit.subtitle),
            ),
            h('div', { class: 'unit-side' },
              h('span', { class: 'unit-progress' }, `${doneCount}/${unit.nodes.length}`),
              h('span', { class: 'unit-dede' }, dede('moduleBanner', { key: unit.id, pop: false, effects: true })),
            ),
          ),
          path,
        ));
      });
    });

    if (isCourseComplete(flat, s.progress.completedNodes)) {
      page.append(h('div', { class: 'course-end card' }, dede('courseDone'),
        h('h2', null, `Você completou a ${course.sections.at(-1).title.split('·')[0].trim()}!`),
        h('p', { class: 'muted' }, 'Novas unidades vêm aí. Enquanto isso, pratique para manter tudo fresco.'),
        h('a', { class: 'btn', href: '#/practice', style: { marginTop: '14px' } }, 'Praticar')));
    }

    root.replaceChildren(page);
    requestAnimationFrame(() => {
      const current = root.querySelector('.node.is-current');
      current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }

  function onNodeClick(node, st, row, lessonIndex, lessonCount, unitId) {
    const wasOpen = popover && popover.parentElement === row;
    closePopover();
    if (node.type === 'chest' && st === 'current') return doOpenChest(node);
    if (wasOpen) return;
    sfx('tap');

    let title = node.title;
    let text;
    let action = null;
    if (st === 'locked') {
      text = 'Complete todos os níveis acima para desbloquear este!';
    } else if (node.type === 'chest') {
      text = 'Você já abriu este baú.';
    } else if (node.type === 'review') {
      text = st === 'done' ? 'Revise a unidade inteira de novo.' : `${CONFIG.SIZES.review} exercícios com tudo da unidade.`;
      action = { label: `${st === 'done' ? 'Revisar de novo' : 'Começar'} +${CONFIG.XP.review} XP`, go: () => startNode(node) };
    } else {
      title = `${node.title}`;
      text = `Lição ${lessonIndex} de ${lessonCount}`;
      action = { label: `${st === 'done' ? 'Praticar de novo' : 'Começar'} +${CONFIG.XP.lesson} XP`, go: () => startNode(node) };
    }

    const popKey = node.type === 'lesson' ? node.id : node.type;
    popover = h('div', { class: `node-pop${st === 'locked' ? ' is-locked' : ''}`, onClick: (e) => e.stopPropagation() },
      h('div', { class: 'node-pop-head' },
        h('span', { class: 'node-pop-dede' }, dede(st === 'locked' ? 'pathLocked' : 'lessonPop', { key: st === 'locked' ? unitId : popKey, enter: 'pop' })),
        h('div', null, h('h3', null, title), h('p', null, text)),
      ),
      action
        ? h('button', { class: 'btn', onClick: action.go }, action.label)
        : h('button', { class: 'btn', disabled: true }, st === 'locked' ? 'Bloqueado' : 'Aberto'),
    );
    row.append(popover);
    row.classList.add('has-pop');
    popover.querySelector('.btn:not(:disabled)')?.focus({ preventScroll: true });
  }

  function startNode(node) {
    if (getState().hearts.count <= 0) {
      closePopover();
      showHeartsModal({ reason: 'Você está sem corações! Pratique para ganhar um, recarregue com moedas ou espere a regeneração.' });
      return;
    }
    navigate(`/lesson/${node.id}`);
  }

  function doOpenChest(node) {
    const amount = openChest(node.id);
    sfx('chest');
    confetti({ count: 90 });
    openModal({
      title: 'Baú aberto!',
      mood: 'chest',
      body: h('div', null,
        h('div', { class: 'chest-amount' }, `+${amount}`, raw(icons.coin)),
        h('p', null, 'Use suas moedas na Loja para recarregar corações ou comprar streak freeze.'),
      ),
      actions: [{ label: 'Pegar moedas', onClick: () => sfx('coin') }],
      onClose: () => {
        draw();
        toast(`+${amount} moedas`, { icon: '🪙' });
        maybePromo('chest', { delay: 700 });
      },
    });
  }

  draw();
  return () => {
    document.removeEventListener('click', onDocClick);
  };
}
