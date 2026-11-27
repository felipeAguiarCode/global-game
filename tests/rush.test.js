import { test } from 'node:test';
import assert from 'node:assert/strict';

import { RUSH_LEVELS, zoneAt, pointsFor, comboBonus, rushXp, pickLane, matchWord, targetsFor } from '../js/core/rush.js';
import { seededRng } from '../js/core/rng.js';

test('3 dificuldades: mais rápido e zona verde menor conforme sobe', () => {
  const { easy, medium, hard } = RUSH_LEVELS;
  assert.ok(easy.fall > medium.fall && medium.fall > hard.fall);
  assert.ok(easy.zones[0] > medium.zones[0] && medium.zones[0] > hard.zones[0]);
  for (const l of [easy, medium, hard]) assert.ok(Math.abs(l.zones.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('zona pela posição: verde no topo, vermelha embaixo, -1 depois do fim', () => {
  const z = RUSH_LEVELS.medium.zones; // 0.32 / 0.33 / 0.35
  assert.equal(zoneAt(0, z), 0);
  assert.equal(zoneAt(0.31, z), 0);
  assert.equal(zoneAt(0.5, z), 1);
  assert.equal(zoneAt(0.9, z), 2);
  assert.equal(zoneAt(1, z), -1);
});

test('pontos: multiplicador da zona e bônus de combo', () => {
  assert.equal(pointsFor(0, 0), 30);
  assert.equal(pointsFor(1, 0), 20);
  assert.equal(pointsFor(2, 0), 10);
  assert.equal(comboBonus(5), 1.5);
  assert.equal(pointsFor(0, 10), 60);
  assert.equal(rushXp(0), 2);
  assert.equal(rushXp(10000), 20);
});

test('pista livre e palavra atingida', () => {
  const words = [
    { id: 1, lane: 0, y: 0.1, answers: ['bug', 'erro'] },
    { id: 2, lane: 1, y: 0.7, answers: ['tela'] },
    { id: 3, lane: 2, y: 0.4, answers: ['erro'] },
  ];
  assert.equal(pickLane(words, 3, seededRng(1)), 1);
  assert.equal(pickLane([], 3, () => 0), 0);
  assert.equal(matchWord(words, 'Erro')?.id, 3); // a mais baixa entre as que batem
  assert.equal(matchWord(words, 'tela')?.id, 2);
  assert.equal(matchWord(words, 'xyz'), null);
  assert.deepEqual([...targetsFor(words, 'er')].sort(), [1, 3]);
  assert.equal(targetsFor(words, '').size, 0);
});
