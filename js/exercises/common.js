// Peças compartilhadas pelos exercícios.

import { h, raw } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede } from '../ui/dede.js';

/** '1'..'9' → 0..8, '0' → 9; outras teclas → null. */
export function keyDigit(key) {
  if (!/^[0-9]$/.test(key)) return null;
  return key === '0' ? 9 : Number(key) - 1;
}

/** Teacher Dede + balão de fala com o enunciado (e botão de ouvir quando é inglês). */
export function speechPrompt(text, { speakText = null, ctx, key = 'default' } = {}) {
  const canSpeak = speakText && ctx.canSpeak;
  return h('div', { class: 'speech' },
    dede('prompt', { key }),
    h('div', { class: 'speech-bubble' },
      canSpeak ? h('button', { class: 'speak-btn', type: 'button', 'aria-label': 'Ouvir', onClick: () => ctx.speak(speakText) }, raw(icons.speaker)) : null,
      h('span', { class: canSpeak ? 'speak-text' : null, lang: speakText ? 'en' : 'pt-BR' }, text),
    ),
  );
}

/** Área de resposta + banco de blocos (Word Bank / escuta). */
export function createTileBoard(tiles, ctx, { lang = 'en' } = {}) {
  const answer = h('div', { class: 'answer-area', 'aria-label': 'Sua resposta', lang });
  const bank = h('div', { class: 'bank', lang });
  const placed = [];
  let locked = false;

  const bankBtns = tiles.map((t, i) => {
    const b = h('button', { class: 'tile', type: 'button', onClick: () => place(i) }, t);
    bank.append(b);
    return b;
  });

  function renderAnswer() {
    answer.replaceChildren(
      ...placed.map((i, pos) => h('button', { class: 'tile', type: 'button', disabled: locked, onClick: () => remove(pos) }, tiles[i])),
    );
  }

  function place(i) {
    if (locked || placed.includes(i)) return;
    placed.push(i);
    bankBtns[i].classList.add('is-ghost');
    bankBtns[i].disabled = true;
    ctx.sfx('tap');
    if (lang === 'en') ctx.speak(tiles[i]);
    renderAnswer();
    ctx.onChange();
  }

  function remove(pos) {
    if (locked) return;
    const [i] = placed.splice(pos, 1);
    bankBtns[i].classList.remove('is-ghost');
    bankBtns[i].disabled = false;
    ctx.sfx('tap');
    renderAnswer();
    ctx.onChange();
  }

  return {
    els: [answer, bank],
    getText: () => placed.map((i) => tiles[i]).join(' '),
    isReady: () => placed.length > 0,
    onKey(e) {
      if (e.key === 'Backspace') {
        if (placed.length) remove(placed.length - 1);
        return true;
      }
      const n = keyDigit(e.key);
      if (n !== null && n < tiles.length) {
        place(n);
        return true;
      }
      return false;
    },
    lock(result) {
      locked = true;
      answer.classList.add(result.correct ? 'is-correct' : 'is-wrong');
      bankBtns.forEach((b) => (b.disabled = true));
      renderAnswer();
    },
  };
}

/** Campo de digitação livre. */
export function createTextInput(ctx, { placeholder, lang }) {
  const ta = h('textarea', {
    class: 'type-input',
    placeholder,
    lang,
    rows: '3',
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    'aria-label': placeholder,
  });
  ta.addEventListener('input', () => ctx.onChange());
  return {
    el: ta,
    getText: () => ta.value,
    isReady: () => ta.value.trim().length > 0,
    focus: () => setTimeout(() => ta.focus({ preventScroll: true }), 50),
    lock: () => (ta.disabled = true),
  };
}

/** Lacuna + opções em blocos (Fill in the Blank e Sequência). */
export function createBlankChoice(options, ctx, { lang = 'en' } = {}) {
  const slot = h('span', { class: 'blank', 'aria-label': 'lacuna' });
  const bank = h('div', { class: 'bank', lang });
  let selected = null;
  let locked = false;

  const btns = options.map((opt, i) => {
    const b = h('button', { class: 'tile', type: 'button', onClick: () => choose(i) }, opt);
    bank.append(b);
    return b;
  });

  function render() {
    btns.forEach((b, i) => {
      b.classList.toggle('is-ghost', i === selected);
      b.disabled = locked || i === selected;
    });
    slot.replaceChildren(
      selected === null ? '' : h('button', { class: 'tile', type: 'button', disabled: locked, onClick: () => choose(null) }, options[selected]),
    );
  }

  function choose(i) {
    if (locked) return;
    selected = i;
    ctx.sfx('tap');
    if (i !== null && lang === 'en') ctx.speak(options[i]);
    render();
    ctx.onChange();
  }

  return {
    slot,
    bank,
    getAnswer: () => selected,
    isReady: () => selected !== null,
    onKey(e) {
      if (e.key === 'Backspace') {
        choose(null);
        return true;
      }
      const n = keyDigit(e.key);
      if (n !== null && n < options.length) {
        choose(n);
        return true;
      }
      return false;
    },
    lock(result, correctIndex) {
      locked = true;
      render();
      const tile = slot.querySelector('.tile');
      if (tile) tile.classList.add(result.correct ? 'is-correct' : 'is-wrong');
      if (tile) tile.style.borderColor = result.correct ? 'var(--green)' : 'var(--red)';
      if (!result.correct) btns[correctIndex]?.classList.add('is-correct');
    },
  };
}
