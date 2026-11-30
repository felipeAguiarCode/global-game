// Convite periódico para continuar no English 4 Tech (modal com a Dede).
// A regra de quando mostrar está em core/promo.js.

import { getState, update } from '../store.js';
import { dayKey } from '../core/dates.js';
import { PROMO_URL, shouldShowPromo, recordActivity, recordShown, pickPromo, fillPromo } from '../core/promo.js';
import { h, raw } from './dom.js';
import { icons } from './icons.js';
import { openModal, isModalOpen } from './modal.js';
import { sfx } from './sfx.js';

/**
 * Chame ao fim de uma atividade. Decide se mostra o convite (e conta a atividade).
 * @param {'lesson'|'review'|'practice'|'rush'|'bughunt'|'chest'|'streak'} trigger
 * @param {{streak?: number, record?: boolean, delay?: number}} [ctx]
 */
export function maybePromo(trigger, ctx = {}) {
  const s = getState();
  if (!s) return false;
  const now = Date.now();
  const today = dayKey(now);
  const special = trigger === 'review' || trigger === 'streak' || !!ctx.record;
  const p = s.promo ?? {};
  if (isModalOpen() || !shouldShowPromo(p, { now, today, special })) {
    update((st) => { st.promo = recordActivity(st.promo); }, { silent: true });
    return false;
  }
  const v = pickPromo(trigger, p.lastId);
  update((st) => { st.promo = recordShown(st.promo, { now, today, id: v.id }); }, { silent: true });
  const info = { name: s.profile.name, streak: ctx.streak ?? s.streak.current };
  setTimeout(() => {
    if (isModalOpen()) return;
    showPromo(v, info);
  }, ctx.delay ?? 500);
  return true;
}

/** Abre o modal de um convite específico (também usado pela galeria). */
export function showPromo(v, info = {}) {
  sfx('chest');
  openModal({
    className: 'modal--promo',
    mood: v.scene,
    icon: h('span', { class: 'promo-badge' }, raw(icons.logo, 'promo-logo'), 'English 4 Tech · DIO'),
    title: fillPromo(v.title, info),
    body: h('p', { class: 'promo-text' }, fillPromo(v.text, info)),
    actions: [
      {
        label: h('span', { class: 'promo-cta' }, v.cta, raw(icons.external, 'btn-ext')),
        onClick: () => {
          update((st) => { st.promo = { ...st.promo, clicks: (st.promo?.clicks ?? 0) + 1 }; }, { silent: true });
          window.open(PROMO_URL, '_blank', 'noopener,noreferrer');
        },
      },
      { label: 'Continuar aqui', variant: 'btn-ghost' },
    ],
  });
}
