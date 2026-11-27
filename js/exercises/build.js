// Word Bank, Escuta, Digitar, Lacuna e Sequência.

import { h, raw } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { speechPrompt, createTileBoard, createTextInput, createBlankChoice } from './common.js';

export function mountWordBank(root, ex, ctx) {
  const board = createTileBoard(ex.tiles, ctx, { lang: ex.targetLang });
  root.append(speechPrompt(ex.prompt, { speakText: ex.speak, ctx, key: 'wordbank' }), ...board.els);
  if (ex.speak) ctx.autoSpeak(ex.speak);
  return {
    isReady: board.isReady,
    getAnswer: board.getText,
    onKey: board.onKey,
    reveal: (res) => board.lock(res),
  };
}

export function mountType(root, ex, ctx) {
  const input = createTextInput(ctx, {
    placeholder: ex.targetLang === 'en' ? 'Digite em inglês' : 'Digite em português',
    lang: ex.targetLang === 'en' ? 'en' : 'pt-BR',
  });
  root.append(speechPrompt(ex.prompt, { speakText: ex.speak, ctx, key: 'type' }), input.el);
  if (ex.speak) ctx.autoSpeak(ex.speak);
  input.focus();
  return {
    isReady: input.isReady,
    getAnswer: input.getText,
    onKey: () => false,
    reveal: () => input.lock(),
  };
}

export function mountListen(root, ex, ctx) {
  const play = (slow) => ctx.speak(ex.speak, slow);
  const buttons = h('div', { class: 'listen-buttons' },
    h('button', { class: 'listen-btn', type: 'button', 'aria-label': 'Ouvir de novo', onClick: () => play(false) }, raw(icons.speaker)),
    h('button', { class: 'listen-btn is-slow', type: 'button', 'aria-label': 'Ouvir devagar', onClick: () => play(true) }, raw(icons.turtle)),
  );
  root.append(buttons);
  if (!ctx.canSpeak) root.append(h('p', { class: 'no-voice' }, 'Seu navegador não tem voz em inglês. Pule este exercício.'));
  ctx.autoSpeak(ex.speak);

  if (ex.mode === 'tiles') {
    const board = createTileBoard(ex.tiles, { ...ctx, speak: () => {} }, { lang: 'en' });
    root.append(...board.els);
    return { isReady: board.isReady, getAnswer: board.getText, onKey: board.onKey, reveal: (res) => board.lock(res) };
  }
  const input = createTextInput(ctx, { placeholder: 'Digite em inglês', lang: 'en' });
  root.append(input.el);
  input.focus();
  return { isReady: input.isReady, getAnswer: input.getText, onKey: () => false, reveal: () => input.lock() };
}

export function mountFill(root, ex, ctx) {
  const choice = createBlankChoice(ex.options, ctx, { lang: 'en' });
  const [before, blank, after] = ex.parts;
  const sentence = h('div', { class: 'sentence', lang: 'en' },
    before.text ? h('span', null, before.text) : null,
    blank.pre ? h('span', null, blank.pre) : null,
    choice.slot,
    blank.post ? h('span', { class: 'blank-post' }, blank.post) : null,
    after.text ? h('span', null, after.text) : null,
  );
  root.append(sentence, ex.hint ? h('p', { class: 'hint' }, ex.hint) : null, choice.bank);
  return {
    isReady: choice.isReady,
    getAnswer: choice.getAnswer,
    onKey: choice.onKey,
    reveal: (res) => choice.lock(res, ex.answer),
  };
}

export function mountSequence(root, ex, ctx) {
  const choice = createBlankChoice(ex.options, ctx, { lang: 'en' });
  const row = h('div', { class: 'sequence', lang: 'en' });
  ex.items.forEach((item, i) => {
    if (i > 0) row.append(h('span', { class: 'seq-arrow', 'aria-hidden': 'true' }, '→'));
    row.append(item === null ? choice.slot : h('span', { class: 'seq-item' }, item));
  });
  root.append(row, ex.hint ? h('p', { class: 'hint' }, ex.hint) : null, choice.bank);
  return {
    isReady: choice.isReady,
    getAnswer: choice.getAnswer,
    onKey: choice.onKey,
    reveal: (res) => choice.lock(res, ex.answer),
  };
}
