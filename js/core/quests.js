import { seededRng, shuffle } from './rng.js';

// event: o tipo de evento que faz a quest progredir.
// mode 'max': progresso = maior valor visto (ex.: combo); senão soma.
export const QUEST_POOL = [
  // fáceis — 20 moedas
  { id: 'xp20', tier: 1, event: 'xp', target: 20, title: 'Ganhe 20 XP', icon: '⚡' },
  { id: 'lesson1', tier: 1, event: 'lesson', target: 1, title: 'Complete 1 lição', icon: '📘' },
  { id: 'correct10', tier: 1, event: 'correct', target: 10, title: 'Acerte 10 exercícios', icon: '✅' },
  { id: 'combo5', tier: 1, event: 'combo', target: 5, mode: 'max', title: 'Acerte 5 seguidas', icon: '🔥' },
  { id: 'goal', tier: 1, event: 'goal', target: 1, title: 'Bata sua meta diária', icon: '🎯' },
  // médias — 30 moedas
  { id: 'xp40', tier: 2, event: 'xp', target: 40, title: 'Ganhe 40 XP', icon: '⚡' },
  { id: 'lesson2', tier: 2, event: 'lesson', target: 2, title: 'Complete 2 lições', icon: '📘' },
  { id: 'correct20', tier: 2, event: 'correct', target: 20, title: 'Acerte 20 exercícios', icon: '✅' },
  { id: 'perfect1', tier: 2, event: 'perfect', target: 1, title: 'Faça 1 lição sem erros', icon: '💎' },
  { id: 'listen3', tier: 2, event: 'listen', target: 3, title: 'Acerte 3 exercícios de escuta', icon: '🎧', needsVoice: true },
  { id: 'practice1', tier: 2, event: 'practice', target: 1, title: 'Complete 1 prática', icon: '💪' },
  // difíceis — 40 moedas
  { id: 'xp60', tier: 3, event: 'xp', target: 60, title: 'Ganhe 60 XP', icon: '⚡' },
  { id: 'lesson3', tier: 3, event: 'lesson', target: 3, title: 'Complete 3 lições', icon: '📘' },
  { id: 'combo10', tier: 3, event: 'combo', target: 10, mode: 'max', title: 'Acerte 10 seguidas', icon: '🔥' },
  { id: 'perfect2', tier: 3, event: 'perfect', target: 2, title: 'Faça 2 lições sem erros', icon: '💎' },
  { id: 'correct40', tier: 3, event: 'correct', target: 40, title: 'Acerte 40 exercícios', icon: '✅' },
];

export const TIER_REWARD = { 1: 20, 2: 30, 3: 40 };

export function questDef(id) {
  return QUEST_POOL.find((q) => q.id === id);
}

/** Sorteia 1 quest de cada nível, de forma determinística para o dia. */
export function pickDailyQuests(day, { hasVoice = true } = {}) {
  const rng = seededRng(`quests:${day}`);
  return [1, 2, 3].map((tier) => {
    const options = QUEST_POOL.filter((q) => q.tier === tier && (hasVoice || !q.needsVoice));
    const def = shuffle(options, rng)[0];
    return { id: def.id, progress: 0, done: false };
  });
}

export function createQuestState(day, month, opts) {
  return { day, daily: pickDailyQuests(day, opts), month, monthly: { progress: 0, done: false } };
}

/** Renova as diárias/mensal se o dia ou o mês mudou. Puro. */
export function refreshQuests(q, day, month, opts) {
  let next = q;
  if (!q || q.day !== day) next = { ...(q ?? {}), day, daily: pickDailyQuests(day, opts) };
  if (!next.month || next.month !== month) next = { ...next, month, monthly: { progress: 0, done: false } };
  return next;
}

/**
 * Aplica eventos de sessão ({event: valor}) às quests diárias.
 * @returns {{quests, completed: Array<{id, title, reward}>, monthlyCompleted: boolean}}
 */
export function applyQuestEvents(q, events, monthlyTarget) {
  const completed = [];
  const daily = q.daily.map((item) => {
    const def = questDef(item.id);
    if (!def || item.done || !(def.event in events)) return item;
    const value = events[def.event];
    const progress = def.mode === 'max' ? Math.max(item.progress, value) : item.progress + value;
    const done = progress >= def.target;
    if (done) completed.push({ id: def.id, title: def.title, reward: TIER_REWARD[def.tier] });
    return { ...item, progress: Math.min(progress, def.target), done };
  });

  let monthly = q.monthly;
  let monthlyCompleted = false;
  if (completed.length && !monthly.done) {
    const progress = Math.min(monthlyTarget, monthly.progress + completed.length);
    monthlyCompleted = progress >= monthlyTarget;
    monthly = { progress, done: monthlyCompleted };
  }
  return { quests: { ...q, daily, monthly }, completed, monthlyCompleted };
}
