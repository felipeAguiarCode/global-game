import { addDays, diffDays } from './dates.js';

export function createStreak() {
  return { current: 0, best: 0, lastGoalDay: null, freezes: 0, goalDays: [], frozenDays: [] };
}

/**
 * Aplica dias perdidos desde a última meta batida: cada dia perdido consome
 * 1 freeze; sem freeze, o streak zera. Puro: devolve um novo objeto.
 */
export function rolloverStreak(streak, today) {
  const s = { ...streak, goalDays: [...streak.goalDays], frozenDays: [...streak.frozenDays] };
  const result = { streak: s, freezesUsed: 0, lost: false, lostValue: 0 };
  if (!s.lastGoalDay || s.current === 0) return result;

  const gap = diffDays(s.lastGoalDay, today);
  if (gap <= 1) return result;

  const start = s.lastGoalDay;
  for (let i = 1; i < gap; i++) {
    const missed = addDays(start, i);
    if (s.freezes > 0) {
      s.freezes -= 1;
      s.frozenDays.push(missed);
      s.lastGoalDay = missed;
      result.freezesUsed += 1;
    } else {
      result.lost = true;
      result.lostValue = s.current;
      s.current = 0;
      break;
    }
  }
  return result;
}

/** Registra a meta do dia batida. Chamar depois de rolloverStreak. */
export function registerGoalMet(streak, today) {
  if (streak.lastGoalDay === today) return { streak, increased: false };
  const s = { ...streak, goalDays: [...streak.goalDays, today].slice(-400), frozenDays: [...streak.frozenDays].slice(-100) };
  const continues = s.current > 0 && s.lastGoalDay && diffDays(s.lastGoalDay, today) === 1;
  s.current = continues ? s.current + 1 : 1;
  s.best = Math.max(s.best, s.current);
  s.lastGoalDay = today;
  return { streak: s, increased: true };
}

/** Streak ativo mas a meta de hoje ainda não foi batida. */
export function isStreakAtRisk(streak, today) {
  return streak.current > 0 && streak.lastGoalDay !== today;
}
