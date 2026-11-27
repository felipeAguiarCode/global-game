// Multiple Choice (tradução) e "Escolha o emoji".

import { h } from '../ui/dom.js';
import { keyDigit, speechPrompt } from './common.js';

function optionsApi(buttons, ex, ctx, onSelect) {
  let selected = null;
  let locked = false;
  const select = (i) => {
    if (locked) return;
    selected = i;
    buttons.forEach((b, j) => b.classList.toggle('is-selected', j === i));
    ctx.sfx('tap');
    onSelect?.(i);
    ctx.onChange();
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => select(i)));
  return {
    isReady: () => selected !== null,
    getAnswer: () => selected,
    onKey(e) {
      const n = keyDigit(e.key);
      if (n !== null && n < buttons.length) {
        select(n);
        return true;
      }
      return false;
    },
    reveal(res) {
      locked = true;
      buttons.forEach((b, j) => {
        b.disabled = true;
        b.classList.remove('is-selected');
        if (j === ex.answer) b.classList.add('is-correct');
        else if (j === selected && !res.correct) b.classList.add('is-wrong');
      });
    },
  };
}

export function mountMultipleChoice(root, ex, ctx) {
  const buttons = ex.options.map((opt, i) =>
    h('button', { class: 'option', type: 'button', lang: ex.optionLang === 'en' ? 'en' : 'pt-BR' },
      h('span', { class: 'option-key' }, i + 1), h('span', null, opt)),
  );
  // opções curtas viram cards lado a lado no desktop; frases ficam em lista
  const short = ex.options.every((o) => o.length <= 22);
  root.append(
    ex.prompt ? speechPrompt(ex.prompt, { speakText: ex.speak, ctx, key: 'mc' }) : null,
    h('div', { class: `options${short ? ' options--list' : ''}`, style: short ? { '--cols': String(ex.options.length) } : null }, buttons),
  );
  if (ex.speak) ctx.autoSpeak(ex.speak);
  return optionsApi(buttons, ex, ctx, (i) => ex.optionLang === 'en' && ctx.speak(ex.options[i]));
}

export function mountEmoji(root, ex, ctx) {
  const buttons = ex.options.map((opt, i) =>
    h('button', { class: 'option option--card', type: 'button', lang: 'en' },
      h('span', { class: 'option-emoji', 'aria-hidden': 'true' }, opt.emoji),
      h('span', { class: 'option-foot' }, h('span', null, opt.text), h('span', { class: 'option-key' }, i + 1)),
    ),
  );
  root.append(h('div', { class: `options options--grid has-${buttons.length}` }, buttons));
  return optionsApi(buttons, ex, ctx, (i) => ctx.speak(ex.options[i].text));
}
