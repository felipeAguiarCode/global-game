import { h } from './dom.js';

export function toast(text, { icon = null, duration = 3200 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = h('div', { class: 'toast', role: 'status' }, icon ? h('span', { class: 'toast-icon' }, icon) : null, h('span', null, text));
  host.append(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  }, duration);
}
