// Regras do jogo aplicadas ao estado (ponte entre core/ e store).

import { CONFIG } from './config.js';
import { getState, update } from './store.js';
import { dayKey, monthKey } from './core/dates.js';
import { rolloverStreak, registerGoalMet } from './core/streak.js';
import { regenHearts, loseHeart, addHearts } from './core/hearts.js';
import { refreshQuests, applyQuestEvents } from './core/quests.js';
import { recordMistake, resolveMistake } from './core/progress.js';
import { randInt } from './core/rng.js';
import { hasVoice } from './ui/speech.js';
import { MONTHS } from './ui/dom.js';

const { HEARTS_MAX, HEART_REGEN_MS } = CONFIG;

/**
 * Atualiza o que depende do relógio: regeneração de corações, dias perdidos
 * (streak/freeze) e renovação das quests. Devolve avisos para a interface.
 */
export function tick(now = Date.now()) {
  const s = getState();
  if (!s) return [];
  const today = dayKey(now);
  const notices = [];

  const hearts = regenHearts(s.hearts, now, HEARTS_MAX, HEART_REGEN_MS);
  const roll = rolloverStreak(s.streak, today);
  const quests = refreshQuests(s.quests, today, monthKey(now), { hasVoice: hasVoice() });

  if (roll.freezesUsed) notices.push({ type: 'freezeUsed', count: roll.freezesUsed });
  if (roll.lost) notices.push({ type: 'streakLost', value: roll.lostValue });

  const changed =
    hearts.count !== s.hearts.count ||
    (hearts.count < HEARTS_MAX && hearts.lastRegenAt !== s.hearts.lastRegenAt) ||
    roll.freezesUsed > 0 || roll.lost || quests !== s.quests;

  if (changed) {
    update((st) => {
      st.hearts = hearts;
      st.streak = roll.streak;
      st.quests = quests;
    });
  }
  return notices;
}

export function xpToday(s = getState(), now = Date.now()) {
  return s.xp.byDay[dayKey(now)] ?? 0;
}

export function goalMetToday(s = getState(), now = Date.now()) {
  return s.streak.lastGoalDay === dayKey(now);
}

// ---------- corações ----------

export function spendHeart(now = Date.now()) {
  update((s) => {
    s.hearts = loseHeart(regenHearts(s.hearts, now, HEARTS_MAX, HEART_REGEN_MS), now, HEARTS_MAX);
  });
  return getState().hearts.count;
}

export function canRefill(s = getState()) {
  return s.hearts.count < HEARTS_MAX && s.coins >= CONFIG.PRICES.heartRefill;
}

export function buyRefill(now = Date.now()) {
  if (!canRefill()) return false;
  update((s) => {
    s.coins -= CONFIG.PRICES.heartRefill;
    s.hearts = { count: HEARTS_MAX, lastRegenAt: now };
  });
  return true;
}

export function canBuyFreeze(s = getState()) {
  return s.streak.freezes < CONFIG.MAX_FREEZES && s.coins >= CONFIG.PRICES.streakFreeze;
}

export function buyFreeze() {
  if (!canBuyFreeze()) return false;
  update((s) => {
    s.coins -= CONFIG.PRICES.streakFreeze;
    s.streak = { ...s.streak, freezes: s.streak.freezes + 1 };
  });
  return true;
}

// ---------- respostas ----------

export function recordWrong(key, now = Date.now()) {
  if (!key) return;
  update((s) => {
    s.mistakes = recordMistake(s.mistakes, key, now, CONFIG.MAX_MISTAKES);
  }, { silent: true });
}

// ---------- baú ----------

export function openChest(nodeId) {
  const amount = randInt(Math.random, CONFIG.COINS.chestMin, CONFIG.COINS.chestMax);
  update((s) => {
    if (s.progress.completedNodes.includes(nodeId)) return;
    s.coins += amount;
    s.progress.completedNodes.push(nodeId);
  });
  return amount;
}

// ---------- fim de sessão ----------

function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} de ${y}`;
}

/**
 * @param {object} sum resumo da sessão
 * @param {'lesson'|'review'|'practice'} sum.mode
 * @param {string|null} sum.nodeId
 * @param {number} sum.mistakes  erros na sessão
 * @param {number} sum.correct   acertos
 * @param {number} sum.answered  respostas dadas
 * @param {number} sum.maxCombo
 * @param {number} sum.listenCorrect
 * @param {string[]} sum.wordKeys       palavras aprendidas (lição)
 * @param {string[]} sum.practicedKeys  itens acertados (prática)
 * @param {number} sum.durationMs
 */
export function completeSession(sum, now = Date.now()) {
  const today = dayKey(now);
  const isPractice = sum.mode === 'practice';
  const perfect = !isPractice && sum.mistakes === 0;
  // mini-games informam o XP pela pontuação; lições usam o valor fixo
  const xp = sum.xp ?? CONFIG.XP[sum.mode] + (perfect ? CONFIG.XP.perfectBonus : 0);
  const coins = CONFIG.COINS[sum.mode] ?? 0;
  const result = { xp, coins, perfect, goalReached: false, streakIncreased: false, streak: 0, quests: [], questCoins: 0, medal: null, heartGained: false };

  update((s) => {
    // XP e meta
    s.xp.byDay[today] = (s.xp.byDay[today] ?? 0) + xp;
    s.xp.total += xp;
    if (s.streak.lastGoalDay !== today && s.xp.byDay[today] >= s.profile.dailyGoal) {
      s.streak = rolloverStreak(s.streak, today).streak;
      const r = registerGoalMet(s.streak, today);
      s.streak = r.streak;
      result.goalReached = true;
      result.streakIncreased = r.increased;
    }
    result.streak = s.streak.current;

    // moedas, progresso e corações
    s.coins += coins;
    if (!isPractice && sum.nodeId && !s.progress.completedNodes.includes(sum.nodeId)) s.progress.completedNodes.push(sum.nodeId);
    if (isPractice) {
      result.heartGained = s.hearts.count < HEARTS_MAX;
      s.hearts = addHearts(regenHearts(s.hearts, now, HEARTS_MAX, HEART_REGEN_MS), 1, now, HEARTS_MAX);
      for (const k of sum.practicedKeys ?? []) s.mistakes = resolveMistake(s.mistakes, k);
    }

    // estatísticas
    if (isPractice) s.stats.practices += 1;
    else s.stats.lessons += 1;
    s.stats.correct += sum.correct;
    s.stats.answered += sum.answered;
    s.stats.timeMs += sum.durationMs ?? 0;
    if (sum.wordKeys?.length) s.stats.wordsLearned = [...new Set([...s.stats.wordsLearned, ...sum.wordKeys])];

    // quests
    s.quests = refreshQuests(s.quests, today, monthKey(now), { hasVoice: hasVoice() });
    const events = {
      xp,
      correct: sum.correct,
      combo: sum.maxCombo,
      listen: sum.listenCorrect,
      lesson: isPractice ? 0 : 1,
      perfect: perfect ? 1 : 0,
      practice: isPractice ? 1 : 0,
      goal: result.goalReached ? 1 : 0,
    };
    const q = applyQuestEvents(s.quests, events, CONFIG.MONTHLY_TARGET);
    s.quests = q.quests;
    result.quests = q.completed;
    result.questCoins = q.completed.reduce((acc, c) => acc + c.reward, 0);
    s.coins += result.questCoins;
    if (q.monthlyCompleted && !s.medals.some((m) => m.id === s.quests.month)) {
      result.medal = { id: s.quests.month, title: `Medalha de ${monthLabel(s.quests.month)}`, earnedAt: now };
      s.medals.push(result.medal);
    }
  });
  return result;
}

// ---------- perfil ----------

export function setDailyGoal(xp, now = Date.now()) {
  update((s) => {
    s.profile.dailyGoal = xp;
    const today = dayKey(now);
    if (s.streak.lastGoalDay !== today && (s.xp.byDay[today] ?? 0) >= xp) {
      s.streak = registerGoalMet(rolloverStreak(s.streak, today).streak, today).streak;
    }
  });
}

export function updateProfile(patch) {
  update((s) => {
    Object.assign(s.profile, patch);
  });
}

export function setMutedSetting(muted) {
  update((s) => {
    s.settings.muted = muted;
  });
}

export function monthName(month) {
  return monthLabel(month);
}

// ---------- mini-games ----------

// ---------- variedade entre sessões ----------

const SEEN_SESSIONS = 2; // quantas sessões anteriores de cada lição/revisão ficam na memória

/** Chaves dos itens que caíram nas últimas sessões de `poolId` (lição, revisão ou 'practice'). */
export function recentKeys(poolId, s = getState()) {
  return (s?.recent?.[poolId] ?? []).flat();
}

/** Registra os itens de uma sessão recém-gerada para a próxima puxar outros primeiro. */
export function rememberSeen(poolId, exercises) {
  const keys = [...new Set(exercises.flatMap((ex) => ex.keys ?? []))];
  if (!poolId || !keys.length) return;
  update((s) => {
    const prev = s.recent?.[poolId] ?? [];
    s.recent = { ...(s.recent ?? {}), [poolId]: [keys, ...prev].slice(0, SEEN_SESSIONS) };
  }, { silent: true });
}

/** Guarda o recorde do Word Rush por dificuldade. Devolve true se foi recorde. */
export function recordRushScore(level, score) {
  const best = getState().stats.rushBest?.[level] ?? 0;
  if (score <= best) return false;
  update((s) => {
    s.stats.rushBest = { ...(s.stats.rushBest ?? {}), [level]: score };
  });
  return true;
}

export function rushBest(level, s = getState()) {
  return s.stats.rushBest?.[level] ?? 0;
}

/** Guarda o recorde do Bug Hunt por dificuldade. Devolve true se foi recorde. */
export function recordBugScore(level, score) {
  const best = getState().stats.bugBest?.[level] ?? 0;
  if (score <= best) return false;
  update((s) => {
    s.stats.bugBest = { ...(s.stats.bugBest ?? {}), [level]: score };
  });
  return true;
}

export function bugBest(level, s = getState()) {
  return s.stats.bugBest?.[level] ?? 0;
}
