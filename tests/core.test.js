import { test } from 'node:test';
import assert from 'node:assert/strict';

import { dayKey, diffDays, addDays, lastNDays, monthKey, daysInMonth } from '../js/core/dates.js';
import { createStreak, rolloverStreak, registerGoalMet, isStreakAtRisk } from '../js/core/streak.js';
import { createHearts, regenHearts, loseHeart, addHearts, msToNextHeart } from '../js/core/hearts.js';
import { normalize, checkAnswer } from '../js/core/normalize.js';
import { pickDailyQuests, applyQuestEvents, createQuestState, refreshQuests } from '../js/core/quests.js';
import { flattenCourse, nodeStatuses, recordMistake, resolveMistake, prioritizedMistakes } from '../js/core/progress.js';

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();

// ---------- datas ----------
test('dayKey usa a data local', () => {
  assert.equal(dayKey(at(2026, 11, 27, 0)), '2026-11-27');
  assert.equal(dayKey(at(2026, 11, 27, 23)), '2026-11-27');
  assert.equal(monthKey(at(2026, 1, 5)), '2026-01');
});

test('diffDays e addDays atravessam meses e anos', () => {
  assert.equal(diffDays('2026-11-30', '2026-12-01'), 1);
  assert.equal(diffDays('2026-12-31', '2027-01-02'), 2);
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.deepEqual(lastNDays('2026-11-27', 3), ['2026-11-25', '2026-11-26', '2026-11-27']);
  assert.equal(daysInMonth('2028-02'), 29);
});

// ---------- streak ----------
test('streak sobe em dias consecutivos e não conta duas vezes no mesmo dia', () => {
  let s = createStreak();
  s = registerGoalMet(s, '2026-11-25').streak;
  s = registerGoalMet(s, '2026-11-26').streak;
  const again = registerGoalMet(s, '2026-11-26');
  assert.equal(again.increased, false);
  assert.equal(s.current, 2);
  assert.equal(s.best, 2);
});

test('dia perdido sem freeze zera o streak', () => {
  let s = { ...createStreak(), current: 5, best: 5, lastGoalDay: '2026-11-24' };
  const r = rolloverStreak(s, '2026-11-26');
  assert.equal(r.lost, true);
  assert.equal(r.lostValue, 5);
  assert.equal(r.streak.current, 0);
  assert.equal(r.streak.best, 5);
  s = registerGoalMet(r.streak, '2026-11-26').streak;
  assert.equal(s.current, 1);
});

test('freeze cobre dias perdidos e mantém o streak', () => {
  const s = { ...createStreak(), current: 3, best: 3, lastGoalDay: '2026-11-23', freezes: 2 };
  const r = rolloverStreak(s, '2026-11-26'); // perdeu 24 e 25
  assert.equal(r.lost, false);
  assert.equal(r.freezesUsed, 2);
  assert.equal(r.streak.freezes, 0);
  assert.deepEqual(r.streak.frozenDays, ['2026-11-24', '2026-11-25']);
  const after = registerGoalMet(r.streak, '2026-11-26').streak;
  assert.equal(after.current, 4);
});

test('freeze insuficiente: usa o que tem e depois zera', () => {
  const s = { ...createStreak(), current: 3, lastGoalDay: '2026-11-20', freezes: 1 };
  const r = rolloverStreak(s, '2026-11-26');
  assert.equal(r.freezesUsed, 1);
  assert.equal(r.lost, true);
  assert.equal(r.streak.current, 0);
});

test('ontem batido não perde nada e hoje fica em risco', () => {
  const s = { ...createStreak(), current: 2, lastGoalDay: '2026-11-26' };
  const r = rolloverStreak(s, '2026-11-27');
  assert.equal(r.lost, false);
  assert.equal(r.streak.current, 2);
  assert.equal(isStreakAtRisk(r.streak, '2026-11-27'), true);
});

// ---------- corações ----------
const MAX = 5;
const REGEN = 15 * 60 * 1000;

test('perder coração inicia o relógio e regenera 1 a cada 15 min', () => {
  const t0 = at(2026, 11, 27, 10);
  let h = createHearts(MAX, t0);
  h = loseHeart(h, t0, MAX);
  h = loseHeart(h, t0 + 1000, MAX);
  assert.equal(h.count, 3);
  assert.equal(h.lastRegenAt, t0);
  h = regenHearts(h, t0 + REGEN + 5000, MAX, REGEN);
  assert.equal(h.count, 4);
  assert.equal(h.lastRegenAt, t0 + REGEN);
  assert.equal(msToNextHeart(h, t0 + REGEN + 5000, MAX, REGEN), REGEN - 5000);
  h = regenHearts(h, t0 + 10 * REGEN, MAX, REGEN);
  assert.equal(h.count, MAX);
});

test('corações não passam do máximo nem ficam negativos', () => {
  const t0 = 0;
  let h = { count: 0, lastRegenAt: t0 };
  assert.equal(loseHeart(h, t0, MAX).count, 0);
  h = addHearts(h, 10, t0, MAX);
  assert.equal(h.count, MAX);
});

// ---------- normalização ----------
test('normalize ignora caixa, pontuação, espaços e expande contrações', () => {
  assert.equal(normalize('  Hello,   Ana!  '), 'hello ana');
  assert.equal(normalize("I'm fine"), normalize('I am fine'));
  assert.equal(normalize('I’m fine'), 'i am fine');
  assert.equal(normalize('Bem-vindo'), 'bem vindo');
});

test('checkAnswer aceita alternativas, acentos e um erro de digitação', () => {
  assert.equal(checkAnswer('hello ana', ['Hello, Ana!']).correct, true);
  assert.equal(checkAnswer("you're a teacher", ['You are a teacher.']).correct, true);
  const accent = checkAnswer('voce e professora', ['Você é professora.']);
  assert.equal(accent.correct, true);
  assert.equal(accent.note, 'accent');
  const typo = checkAnswer('I have a brothr', ['I have a brother.']);
  assert.equal(typo.correct, true);
  assert.equal(typo.note, 'typo');
  assert.equal(checkAnswer('she is a boy', ['He is a boy.']).correct, false);
  assert.equal(checkAnswer('I have a brothers', ['I have a brother.']).correct, false);
  assert.equal(checkAnswer('', ['Hello']).correct, false);
});

test('números por extenso valem o mesmo que em algarismos', () => {
  assert.equal(checkAnswer('Are you free at 3?', ['Are you free at three?']).correct, true);
  assert.equal(checkAnswer('look at line ten', ['Look at line 10.']).correct, true);
  assert.equal(checkAnswer('Leva 2 dias.', ['Leva dois dias.']).correct, true);
  assert.equal(checkAnswer('leva tres dias', ['Leva três dias.']).correct, true);
  assert.equal(checkAnswer('Are you free at 4?', ['Are you free at three?']).correct, false);
  assert.equal(normalize('Eu tenho uma tarefa'), 'eu tenho uma tarefa'); // "uma" é artigo, não vira 1
  assert.equal(normalize('three', { numbers: false }), 'three');
});

// ---------- quests ----------
test('quests do dia são determinísticas e uma por nível', () => {
  const a = pickDailyQuests('2026-11-27');
  const b = pickDailyQuests('2026-11-27');
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  const noVoice = pickDailyQuests('2026-11-27', { hasVoice: false });
  assert.ok(noVoice.every((q) => q.id !== 'listen3'));
});

test('eventos completam quests e avançam o desafio mensal', () => {
  let q = createQuestState('2026-11-27', '2026-11');
  q = { ...q, daily: [{ id: 'xp20', progress: 0, done: false }, { id: 'combo5', progress: 0, done: false }, { id: 'lesson3', progress: 0, done: false }] };
  let r = applyQuestEvents(q, { xp: 15, combo: 3, lesson: 1 }, 2);
  assert.equal(r.completed.length, 0);
  r = applyQuestEvents(r.quests, { xp: 10, combo: 6, lesson: 1 }, 2);
  assert.deepEqual(r.completed.map((c) => c.id), ['xp20', 'combo5']);
  assert.equal(r.quests.monthly.progress, 2);
  assert.equal(r.monthlyCompleted, true);
  assert.equal(r.quests.daily[1].progress, 5);
});

test('refreshQuests renova no dia seguinte e zera o mensal no mês seguinte', () => {
  const q = { ...createQuestState('2026-11-30', '2026-11'), monthly: { progress: 7, done: false } };
  const sameDay = refreshQuests(q, '2026-11-30', '2026-11');
  assert.equal(sameDay, q);
  const next = refreshQuests(q, '2026-12-01', '2026-12');
  assert.equal(next.day, '2026-12-01');
  assert.equal(next.monthly.progress, 0);
});

// ---------- progresso ----------
test('nós lineares: concluídos, atual e bloqueados', () => {
  const course = { sections: [{ id: 's1', units: [{ id: 'u1', nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }] }] };
  const flat = flattenCourse(course);
  assert.deepEqual(nodeStatuses(flat, ['a']), { a: 'done', b: 'current', c: 'locked' });
});

test('fila de erros prioriza os mais errados e sai ao acertar', () => {
  let m = [];
  m = recordMistake(m, 'w:a', 1, 10);
  m = recordMistake(m, 'w:b', 2, 10);
  m = recordMistake(m, 'w:b', 3, 10);
  assert.deepEqual(prioritizedMistakes(m, 2), ['w:b', 'w:a']);
  m = resolveMistake(m, 'w:a');
  assert.deepEqual(m.map((x) => x.key), ['w:b']);
});
