import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { prepareLesson, mergeLessons, generateExercises, checkExercise, tokenize } from '../js/core/generator.js';
import { seededRng } from '../js/core/rng.js';
import { flattenCourse } from '../js/core/progress.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const course = read('data/course.json');
const flat = flattenCourse(course);
const lessons = Object.fromEntries(
  flat.filter((n) => n.type === 'lesson').map((n) => [n.lesson, prepareLesson(read(`data/lessons/${n.lesson}.json`))]),
);

function assertValid(ex, label) {
  for (const e of ex) {
    let answer = e.solution;
    if (['mc', 'emoji', 'fill', 'sequence'].includes(e.type)) {
      answer = e.answer;
      assert.ok(answer >= 0 && answer < e.options.length, `${label}: índice de resposta inválido (${e.type})`);
      assert.equal(new Set(e.options.map((o) => (typeof o === 'string' ? o.toLowerCase() : o.text))).size, e.options.length, `${label}: opções repetidas`);
    }
    assert.equal(checkExercise(e, answer).correct, true, `${label}: ${e.type} → ${e.solution}`);
    if (e.tiles) {
      const bag = [...e.tiles];
      for (const w of tokenize(e.solution).map((t) => t.core).filter(Boolean)) {
        const i = bag.indexOf(w);
        assert.ok(i >= 0, `${label}: bloco ausente "${w}" em "${e.solution}"`);
        bag.splice(i, 1);
      }
    }
  }
}

test('curso: 2 seções de 5 unidades, cada uma com 4 lições, 1 baú e 1 revisão', () => {
  assert.equal(course.sections.length, 2);
  for (const section of course.sections) {
    assert.equal(section.units.length, 5, section.id);
    section.units.forEach((u, i) => {
      assert.equal(u.number, i + 1, `${u.id}: número dentro da seção`);
      assert.equal(u.nodes.filter((n) => n.type === 'lesson').length, 4);
      assert.equal(u.nodes.filter((n) => n.type === 'chest').length, 1);
      assert.equal(u.nodes.at(-1).type, 'review');
    });
  }
  assert.equal(new Set(flat.map((n) => n.id)).size, flat.length);
  assert.equal(new Set(course.sections.flatMap((s) => s.units.map((u) => u.id))).size, 10);
});

test('seção 2: palavras novas, sem repetir a seção 1 nem entre as lições', () => {
  const s1 = new Set(flat.filter((n) => n.type === 'lesson' && n.sectionId === 's1').flatMap((n) => lessons[n.lesson].words.map((w) => w.key)));
  const seen = new Map();
  for (const n of flat.filter((x) => x.type === 'lesson' && x.sectionId === 's2')) {
    for (const w of lessons[n.lesson].words) {
      assert.ok(!s1.has(w.key), `${n.lesson}: "${w.en}" já está na seção 1`);
      assert.ok(!seen.has(w.key), `${n.lesson}: "${w.en}" repete ${seen.get(w.key)}`);
      seen.set(w.key, n.lesson);
    }
  }
});

test('itens escritos à mão têm a resposta entre as opções', () => {
  for (const l of Object.values(lessons)) {
    for (const c of l.custom) {
      assert.ok(c.options.includes(c.answer), `${l.id}: ${c.answer}`);
      assert.equal(new Set(c.options.map((o) => o.toLowerCase())).size, c.options.length, `${l.id}: opções repetidas (${c.answer})`);
      if (c.type === 'fill') assert.equal(c.en.split('___').length, 2, `${l.id}: lacuna única`);
      if (c.type === 'sequence') assert.equal(c.items.filter((x) => x === '___').length, 1);
      if (c.type === 'mc') assert.ok(c.prompt && c.instruction && ['en', 'pt'].includes(c.promptLang) && ['en', 'pt'].includes(c.optionLang), `${l.id}: mc incompleto (${c.answer})`);
    }
  }
});

test('cada lição tem um leque grande de itens para sortear (maior na seção 2)', () => {
  const sectionOf = Object.fromEntries(flat.filter((n) => n.type === 'lesson').map((n) => [n.lesson, n.sectionId]));
  for (const l of Object.values(lessons)) {
    const min = sectionOf[l.id] === 's2' ? { words: 16, sentences: 24, custom: 12, mc: 4 } : { words: 11, sentences: 14, custom: 7, mc: 2 };
    assert.ok(l.words.length >= min.words, `${l.id}: só ${l.words.length} palavras`);
    assert.ok(l.sentences.length >= min.sentences, `${l.id}: só ${l.sentences.length} frases`);
    assert.ok(l.custom.length >= min.custom, `${l.id}: só ${l.custom.length} itens escritos à mão`);
    assert.ok(l.custom.filter((c) => c.type === 'mc').length >= min.mc, `${l.id}: poucas situações (mc)`);
    const emojis = l.words.map((w) => w.emoji).filter(Boolean);
    assert.equal(new Set(emojis).size, emojis.length, `${l.id}: emoji repetido`);
    assert.equal(new Set(l.sentences.map((s) => s.en.toLowerCase())).size, l.sentences.length, `${l.id}: frase repetida`);
  }
});

test('toda lição gera 10 exercícios válidos em muitas sementes', () => {
  for (const l of Object.values(lessons)) {
    const unitLessons = Object.values(lessons).filter((x) => x.id.split('-')[0] === l.id.split('-')[0]);
    for (let seed = 0; seed < 40; seed++) {
      const ex = generateExercises({ pool: l, distractors: mergeLessons(unitLessons), size: 10, rng: seededRng(`${l.id}:${seed}`), hasVoice: seed % 2 === 0 });
      assert.equal(ex.length, 10, `${l.id} seed ${seed}`);
      assertValid(ex, `${l.id}#${seed}`);
    }
  }
});

test('revisão de cada unidade gera 15 exercícios válidos', () => {
  for (const node of flat.filter((n) => n.type === 'review')) {
    const pool = mergeLessons(node.lessons.map((id) => lessons[id]));
    for (let seed = 0; seed < 20; seed++) {
      const ex = generateExercises({ pool, size: 15, rng: seededRng(`${node.id}:${seed}`), hasVoice: true, customLimit: 3, matchCount: 2 });
      assert.equal(ex.length, 15);
      assertValid(ex, `${node.id}#${seed}`);
    }
  }
});

test('termos iguais nos dois idiomas não viram pares nem múltipla escolha de palavra', () => {
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  for (const l of Object.values(lessons)) {
    const unitLessons = Object.values(lessons).filter((x) => x.id.split('-')[0] === l.id.split('-')[0]);
    for (let seed = 0; seed < 25; seed++) {
      const ex = generateExercises({ pool: l, distractors: mergeLessons(unitLessons), size: 10, rng: seededRng(`loan:${l.id}:${seed}`), hasVoice: true });
      for (const e of ex) {
        if (e.type === 'match') for (const p of e.pairs) assert.ok(!same(p.en, p.pt), `${l.id}: par ${p.en} ↔ ${p.pt}`);
        if (e.type === 'mc' && typeof e.prompt === 'string') assert.ok(!e.options.some((o) => same(o, e.prompt)), `${l.id}: opção igual ao enunciado "${e.prompt}"`);
        if (e.type === 'type' && e.answers) assert.ok(!same(e.prompt, e.answers[0]), `${l.id}: digitar "${e.prompt}"`);
      }
    }
  }
});

test('pacote do Word Rush: grande, sem repetidas e sem termos iguais nos dois idiomas', () => {
  const pack = read('data/rush-words.json');
  assert.ok(pack.words.length >= 1000, `só ${pack.words.length} palavras`);
  const seen = new Set();
  for (const w of pack.words) {
    assert.ok(pack.categories[w.cat], `tema desconhecido: ${w.cat}`);
    assert.ok(w.en && w.pt, JSON.stringify(w));
    assert.notEqual(w.en.toLowerCase(), w.pt.toLowerCase(), w.en);
    assert.ok(!seen.has(w.en.toLowerCase()), `repetida: ${w.en}`);
    seen.add(w.en.toLowerCase());
  }
  for (const cat of Object.keys(pack.categories)) assert.ok(pack.words.filter((w) => w.cat === cat).length >= 250, cat);
});
