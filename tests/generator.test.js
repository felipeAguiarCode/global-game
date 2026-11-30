import { test } from 'node:test';
import assert from 'node:assert/strict';

import { prepareLesson, mergeLessons, generateExercises, checkExercise, tokenize } from '../js/core/generator.js';
import { seededRng } from '../js/core/rng.js';

const lesson = prepareLesson({
  id: 't1',
  words: [
    { en: 'hello', pt: 'olá', emoji: '👋', acceptEn: ['hi'], acceptPt: ['oi'] },
    { en: 'hi', pt: 'oi', emoji: '🙋', acceptEn: ['hello'], acceptPt: ['olá'] },
    { en: 'apple', pt: 'maçã', emoji: '🍎' },
    { en: 'water', pt: 'água', emoji: '💧' },
    { en: 'coffee', pt: 'café', emoji: '☕' },
    { en: 'dog', pt: 'cachorro', emoji: '🐶' },
  ],
  sentences: [
    { en: 'Hello, Ana!', pt: 'Olá, Ana!', acceptPt: ['Oi, Ana!'] },
    { en: 'I drink water.', pt: 'Eu bebo água.', acceptPt: ['Bebo água.'] },
    { en: 'I like coffee.', pt: 'Eu gosto de café.' },
    { en: 'The dog is big.', pt: 'O cachorro é grande.' },
  ],
  custom: [
    { type: 'sequence', items: ['one', 'two', '___'], answer: 'three', options: ['three', 'five', 'one'] },
    { type: 'fill', en: '___, Ana! Good morning!', pt: 'Olá, Ana! Bom dia!', answer: 'Hello', options: ['Hello', 'Bye', 'No'] },
  ],
});

test('tokenize separa pontuação do miolo da palavra', () => {
  const t = tokenize('Hello, Ana!');
  assert.deepEqual(t.map((x) => [x.pre, x.core, x.post]), [['', 'Hello', ','], ['', 'Ana', '!']]);
});

test('gera a quantidade pedida, com ids únicos e um exercício de pares', () => {
  for (let seed = 0; seed < 30; seed++) {
    const ex = generateExercises({ pool: lesson, size: 10, rng: seededRng(seed), hasVoice: true });
    assert.equal(ex.length, 10);
    assert.equal(new Set(ex.map((e) => e.id)).size, 10);
    assert.equal(ex.filter((e) => e.type === 'match').length, 1);
  }
});

test('sem voz não gera escuta', () => {
  for (let seed = 0; seed < 30; seed++) {
    const ex = generateExercises({ pool: lesson, size: 10, rng: seededRng(seed), hasVoice: false });
    assert.ok(ex.every((e) => e.type !== 'listen'));
  }
});

test('múltipla escolha nunca traz um distrator equivalente à resposta', () => {
  for (let seed = 0; seed < 200; seed++) {
    const ex = generateExercises({ pool: lesson, size: 10, rng: seededRng(`mc${seed}`) });
    for (const e of ex.filter((x) => x.type === 'mc')) {
      const opts = e.options.map((o) => o.toLowerCase());
      if (e.prompt === 'olá' || e.prompt === 'oi') assert.ok(!(opts.includes('hello') && opts.includes('hi')));
      if (e.prompt === 'hello' || e.prompt === 'hi') assert.ok(!(opts.includes('olá') && opts.includes('oi')));
      assert.equal(new Set(opts).size, opts.length);
    }
    for (const e of ex.filter((x) => x.type === 'match')) {
      const ens = e.pairs.map((p) => p.en);
      assert.ok(!(ens.includes('hello') && ens.includes('hi')));
    }
  }
});

test('as respostas corretas geradas passam no checkExercise', () => {
  for (let seed = 0; seed < 100; seed++) {
    const ex = generateExercises({ pool: lesson, size: 10, rng: seededRng(`ok${seed}`), hasVoice: true });
    for (const e of ex) {
      let answer;
      if (['mc', 'emoji', 'fill', 'sequence'].includes(e.type)) answer = e.answer;
      else if (e.type === 'match') answer = null;
      else answer = e.solution;
      assert.equal(checkExercise(e, answer).correct, true, `${e.type} ${e.solution}`);
      if (e.tiles) {
        // a solução pode ser montada com os blocos disponíveis
        const bag = [...e.tiles];
        for (const w of tokenize(e.solution).map((t) => t.core).filter(Boolean)) {
          const i = bag.indexOf(w);
          assert.ok(i >= 0, `bloco ausente: ${w}`);
          bag.splice(i, 1);
        }
      }
      if (e.type === 'fill') assert.ok(e.options[e.answer]);
    }
  }
});

test('lacuna escrita à mão preserva a pontuação após a lacuna', () => {
  const ex = generateExercises({ pool: { words: [], sentences: [], custom: [lesson.custom[1]] }, size: 1, rng: seededRng(1), matchCount: 0 });
  assert.equal(ex[0].type, 'fill');
  assert.deepEqual(ex[0].parts, [{ text: '' }, { blank: true, pre: '', post: ',' }, { text: 'Ana! Good morning!' }]);
  assert.equal(ex[0].solution, 'Hello, Ana! Good morning!');
});

test('itens escritos à mão que caíram nas últimas sessões ficam para depois', () => {
  const custom = ['one', 'two', 'three', 'four'].map((w, i) => ({ type: 'sequence', items: ['zero', '___'], answer: w, options: [w, 'x', 'y'], i }));
  const big = prepareLesson({ id: 'c4', words: lesson.words, sentences: lesson.sentences, custom });
  const seen = [big.custom[0].key, big.custom[1].key];
  for (let seed = 0; seed < 30; seed++) {
    const ex = generateExercises({ pool: big, size: 10, rng: seededRng(`rc${seed}`), customLimit: 2, recent: seen });
    const keys = ex.filter((e) => e.type === 'sequence').map((e) => e.keys[0]);
    assert.deepEqual(keys.sort(), [big.custom[2].key, big.custom[3].key].sort());
  }
});

test('com o histórico, a sessão seguinte repete bem menos itens', () => {
  const n = 24;
  const big = prepareLesson({
    id: 'big',
    words: Array.from({ length: n }, (_, i) => ({ en: `word${i}`, pt: `palavra${i}`, emoji: String.fromCodePoint(0x1f600 + i) })),
    sentences: Array.from({ length: n }, (_, i) => ({ en: `I like word${i} today.`, pt: `Eu gosto de palavra${i} hoje.` })),
  });
  const overlap = (a, b) => {
    const ka = new Set(a.flatMap((e) => e.keys));
    return b.flatMap((e) => e.keys).filter((k) => ka.has(k)).length;
  };
  let plain = 0;
  let fresh = 0;
  for (let seed = 0; seed < 40; seed++) {
    const first = generateExercises({ pool: big, size: 10, rng: seededRng(`h${seed}`) });
    const recent = first.flatMap((e) => e.keys);
    plain += overlap(first, generateExercises({ pool: big, size: 10, rng: seededRng(`h2${seed}`) }));
    fresh += overlap(first, generateExercises({ pool: big, size: 10, rng: seededRng(`h2${seed}`), recent }));
  }
  assert.ok(fresh < plain * 0.25, `repetições: ${fresh} com histórico vs ${plain} sem`);
});

test('múltipla escolha escrita à mão com enunciado em inglês é lida em voz alta', () => {
  const c = { type: 'mc', instruction: 'Qual é a melhor resposta?', prompt: 'How are you?', promptLang: 'en', optionLang: 'en', answer: "I'm fine, thanks!", options: ["I'm fine, thanks!", 'Bye!', 'Monday'] };
  const pool = prepareLesson({ id: 'mc1', words: [], sentences: [], custom: [c, { ...c, promptLang: 'pt', prompt: 'Alguém pergunta como você está.' }] });
  const ex = generateExercises({ pool, size: 2, rng: seededRng(1), matchCount: 0 });
  assert.equal(ex.find((e) => e.prompt === 'How are you?').speak, 'How are you?');
  assert.equal(ex.find((e) => e.promptLang === 'pt').speak, null);
  for (const e of ex) assert.equal(checkExercise(e, e.answer).correct, true);
});

test('mergeLessons remove palavras repetidas entre lições', () => {
  const other = prepareLesson({ id: 't2', words: [{ en: 'hello', pt: 'olá' }], sentences: [] });
  const pool = mergeLessons([lesson, other]);
  assert.equal(pool.words.filter((w) => w.en === 'hello').length, 1);
});
