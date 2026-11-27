// Match Pairs: ligar inglês ↔ português. Termina sozinho quando todos casam.

import { h } from '../ui/dom.js';
import { shuffle } from '../core/rng.js';
import { keyDigit } from './common.js';

export function mountMatch(root, ex, ctx) {
  const left = shuffle(ex.pairs);
  const right = shuffle(ex.pairs);
  const n = ex.pairs.length;
  const sel = { L: null, R: null };
  const matched = new Set();
  let busy = false;

  const mk = (side, pair, i) =>
    h('button', { class: 'option', type: 'button', lang: side === 'L' ? 'en' : 'pt-BR', onClick: () => pick(side, i) },
      h('span', { class: 'option-key' }, side === 'L' ? i + 1 : (n + i + 1) % 10),
      h('span', null, side === 'L' ? pair.en : pair.pt),
    );
  const leftBtns = left.map((p, i) => mk('L', p, i));
  const rightBtns = right.map((p, i) => mk('R', p, i));

  root.append(h('div', { class: 'match' }, h('div', { class: 'match-col' }, leftBtns), h('div', { class: 'match-col' }, rightBtns)));

  function paint() {
    leftBtns.forEach((b, i) => b.classList.toggle('is-selected', sel.L === i));
    rightBtns.forEach((b, i) => b.classList.toggle('is-selected', sel.R === i));
  }

  function pick(side, i) {
    const pair = side === 'L' ? left[i] : right[i];
    if (busy || matched.has(pair.key)) return;
    sel[side] = sel[side] === i ? null : i;
    if (side === 'L' && sel.L !== null) ctx.speak(pair.en);
    else ctx.sfx('tap');
    paint();
    if (sel.L === null || sel.R === null) return;

    const lb = leftBtns[sel.L];
    const rb = rightBtns[sel.R];
    if (left[sel.L].key === right[sel.R].key) {
      matched.add(left[sel.L].key);
      ctx.sfx('match');
      [lb, rb].forEach((b) => {
        b.classList.remove('is-selected');
        b.classList.add('is-flash');
        setTimeout(() => {
          b.classList.remove('is-flash');
          b.classList.add('is-matched');
          b.disabled = true;
        }, 300);
      });
      sel.L = sel.R = null;
      if (matched.size === n) setTimeout(() => ctx.complete(), 450);
    } else {
      ctx.sfx('wrong');
      busy = true;
      [lb, rb].forEach((b) => {
        b.classList.remove('is-selected');
        b.classList.add('is-wrong');
      });
      setTimeout(() => {
        [lb, rb].forEach((b) => b.classList.remove('is-wrong'));
        sel.L = sel.R = null;
        busy = false;
        paint();
      }, 450);
    }
  }

  return {
    auto: true,
    isReady: () => false,
    getAnswer: () => null,
    onKey(e) {
      const d = keyDigit(e.key);
      if (d === null) return false;
      if (d < n) pick('L', d);
      else if (d < 2 * n) pick('R', d - n);
      return true;
    },
    reveal() {},
  };
}
