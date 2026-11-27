import { h } from './dom.js';
import { dede } from './dede.js';

let openCount = 0;

/**
 * Abre um modal. `actions`: [{label, variant, onClick, disabled}].
 * Devolve a função que fecha o modal.
 */
export function openModal({ title, body, mood, icon, actions = [], dismissable = true, onClose, className = '' } = {}) {
  const previous = document.activeElement;
  let closed = false;

  /** Fecha o modal; `action` é o botão clicado (undefined para Esc/fundo). */
  const close = (action) => {
    if (closed) return;
    closed = true;
    openCount--;
    document.removeEventListener('keydown', onKey, true);
    overlay.remove();
    onClose?.(action);
    if (previous && document.contains(previous)) previous.focus?.();
  };

  const onKey = (e) => {
    if (e.key === 'Escape' && dismissable) {
      e.stopPropagation();
      close();
    }
    // impede que atalhos da lição disparem com o modal aberto
    if (e.key === 'Enter' || /^[0-9]$/.test(e.key) || e.key === 'Backspace') e.stopPropagation();
  };

  const buttons = actions.map((a) =>
    h('button', {
      class: `btn ${a.variant ?? 'btn-primary'} btn-block`,
      disabled: a.disabled,
      onClick: () => {
        close(a);
        a.onClick?.();
      },
    }, a.label),
  );

  const box = h('div', { class: `modal ${className}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-label': title ?? '' },
    mood ? h('div', { class: 'modal-mascot' }, dede(mood)) : null,
    icon ?? null,
    title ? h('h2', null, title) : null,
    body == null ? null : typeof body === 'string' ? h('p', null, body) : body,
    buttons.length ? h('div', { class: 'modal-actions' }, buttons) : null,
  );

  const overlay = h('div', { class: 'modal-overlay', onClick: (e) => e.target === overlay && dismissable && close() }, box);
  document.body.append(overlay);
  document.addEventListener('keydown', onKey, true);
  openCount++;
  (buttons.find((b) => !b.disabled) ?? box).focus?.();
  return close;
}

export function confirmModal({ title, body, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, mood }) {
  return new Promise((resolve) => {
    openModal({
      title, body, mood,
      // só confirma se o botão de confirmar foi clicado; Esc, fundo ou cancelar = false
      onClose: (action) => resolve(action?.confirm === true),
      actions: [
        { label: confirmLabel, variant: danger ? 'btn-danger' : 'btn-primary', confirm: true },
        { label: cancelLabel, variant: 'btn-ghost' },
      ],
    });
  });
}

export function isModalOpen() {
  return openCount > 0;
}
