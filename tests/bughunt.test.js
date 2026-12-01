import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BUG_LEVELS, prepareBug, speedZone, linePoints, bugXp, buildBugDeck } from '../js/core/bughunt.js';
import { seededRng } from '../js/core/rng.js';

const pack = JSON.parse(readFileSync(new URL('../data/bug-hunt.json', import.meta.url), 'utf8'));

test('prepareBug acha o bug e monta a frase corrigida mantendo a pontuação', () => {
  const a = prepareBug({ id: 't1', text: "She don't like long meetings.", bug: "don't", fix: "doesn't" });
  assert.equal(a.bugIndex, 1);
  assert.equal(a.fixed, "She doesn't like long meetings.");
  assert.equal(a.key, 'bug:t1');
  const b = prepareBug({ id: 't2', text: 'We deploy in Fridays.', bug: 'in', fix: 'on' });
  assert.equal(b.fixed, 'We deploy on Fridays.');
  const c = prepareBug({ id: 't3', text: 'Can you send the informations?', bug: 'informations', fix: 'information' });
  assert.equal(c.fixed, 'Can you send the information?');
});

test('zona de velocidade e pontos por frase', () => {
  assert.equal(speedZone(0, 9000), 0);
  assert.equal(speedZone(3500, 9000), 1);
  assert.equal(speedZone(8999, 9000), 2);
  assert.equal(linePoints(0, 0), 40);
  assert.equal(linePoints(1, 0), 30);
  assert.equal(linePoints(2, 0), 20);
  assert.equal(linePoints(0, 5), 60);
  assert.equal(linePoints(0, 10), 80);
  assert.equal(bugXp(0), 2);
  assert.equal(bugXp(100000), 20);
});

test('dificuldades: menos tempo e mais frases conforme sobe', () => {
  const { easy, medium, hard } = BUG_LEVELS;
  assert.ok(easy.time > medium.time && medium.time > hard.time);
  assert.ok(easy.rounds < medium.rounds && medium.rounds < hard.rounds);
});

test('baralho: tema, tamanho, sem repetir e puxando o que não caiu antes', () => {
  const items = pack.items;
  for (let seed = 0; seed < 10; seed++) {
    const deck = buildBugDeck(items, 10, { rng: seededRng(`d${seed}`) });
    assert.equal(deck.length, 10);
    assert.equal(new Set(deck.map((d) => d.id)).size, 10);
    for (const d of deck) assert.deepEqual([...d.options].sort(), [...items.find((x) => x.id === d.id).options].sort());
  }
  const grammar = buildBugDeck(items, 12, { theme: 'grammar', rng: seededRng(1) });
  assert.ok(grammar.every((d) => d.cat === 'grammar'));
  const first = buildBugDeck(items, 12, { theme: 'dev', rng: seededRng(2) });
  const second = buildBugDeck(items, 12, { theme: 'dev', rng: seededRng(3), recent: first.map((d) => d.key) });
  assert.equal(second.filter((d) => first.some((f) => f.id === d.id)).length, 0);
});

test('pacote do Bug Hunt: 4 temas grandes e cada frase com um bug que uma troca conserta', () => {
  assert.deepEqual(Object.keys(pack.categories).sort(), ['dev', 'false-friends', 'grammar', 'prepositions']);
  const ids = new Set();
  const texts = new Set();
  for (const it of pack.items) {
    const tag = `${it.id} "${it.text}"`;
    assert.ok(!ids.has(it.id), `id repetido: ${it.id}`);
    ids.add(it.id);
    assert.ok(!texts.has(it.text.toLowerCase()), `frase repetida: ${tag}`);
    texts.add(it.text.toLowerCase());
    assert.ok(pack.categories[it.cat], `${tag}: tema ${it.cat}`);
    assert.ok(it.pt && it.why, `${tag}: falta pt ou why`);
    const p = prepareBug(it);
    assert.ok(p.bugIndex >= 0, `${tag}: bug "${it.bug}" não encontrado`);
    assert.equal(p.tokens.filter((t) => t.core === it.bug).length, 1, `${tag}: bug aparece mais de uma vez`);
    assert.notEqual(p.fixed, it.text, `${tag}: correção não muda a frase`);
    assert.equal(it.options.length, 3, `${tag}: 3 opções`);
    assert.ok(it.options.includes(it.fix), `${tag}: correção fora das opções`);
    assert.ok(!it.options.some((o) => o.toLowerCase() === it.bug.toLowerCase()), `${tag}: o bug não pode ser opção`);
    assert.equal(new Set(it.options.map((o) => o.toLowerCase())).size, 3, `${tag}: opções repetidas`);
  }
  for (const cat of Object.keys(pack.categories)) {
    assert.ok(pack.items.filter((it) => it.cat === cat).length >= 150, `tema ${cat} pequeno`);
  }
});
