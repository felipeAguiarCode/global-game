// Regras do mini-game Bug Hunt (puro, testável no Node).
// Um "code review" de inglês: cada frase tem uma palavra errada (o bug).
// Toque no bug antes do tempo acabar e escolha a correção. Quanto mais rápido
// você acha o bug, maior o multiplicador (mesmas zonas do Word Rush).

import { tokenize } from './generator.js';
import { shuffle } from './rng.js';
import { RUSH_ZONES, comboBonus } from './rush.js';

export const BUG_LEVELS = {
  easy: { label: 'Fácil', desc: '20 segundos por frase.', time: 20000, rounds: 8 },
  medium: { label: 'Médio', desc: '13 segundos por frase.', time: 13000, rounds: 10 },
  hard: { label: 'Difícil', desc: '8 segundos por frase.', time: 8000, rounds: 12 },
};

export const BUG_LIVES = 3;
export const BUG_FIND = 10; // base por achar o bug (× zona de velocidade)
export const BUG_FIX = 10; // por escolher a correção certa

/** Separa a frase em palavras tocáveis e localiza o bug. */
export function prepareBug(item) {
  const tokens = tokenize(item.text);
  const bugIndex = tokens.findIndex((t) => t.core === item.bug);
  const fixed = tokens.map((t, i) => (i === bugIndex ? `${t.pre}${item.fix}${t.post}` : t.raw)).join(' ');
  return { ...item, key: `bug:${item.id}`, tokens, bugIndex, fixed };
}

/** Zona de velocidade (0 verde ×3, 1 amarela ×2, 2 vermelha ×1) pelo tempo gasto. */
export function speedZone(elapsed, total) {
  const f = elapsed / total;
  return f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
}

/** Pontos de uma frase consertada: achar (× zona) + corrigir, com o combo atual. */
export function linePoints(zone, combo) {
  return Math.round((BUG_FIND * RUSH_ZONES[zone].mult + BUG_FIX) * comboBonus(combo));
}

/** XP da partida (entra na meta diária e no streak). */
export function bugXp(score) {
  return Math.max(2, Math.min(20, Math.round(score / 45)));
}

/**
 * Sorteia `n` frases do tema, puxando primeiro as que não caíram nas últimas
 * partidas (`recent` = chaves vistas, com repetição) e sem repetir na partida.
 */
export function buildBugDeck(items, n, { theme = 'all', recent = [], rng = Math.random } = {}) {
  const seen = new Map();
  for (const k of recent) seen.set(k, (seen.get(k) ?? 0) + 1);
  const pool = items
    .filter((it) => theme === 'all' || it.cat === theme)
    .map(prepareBug)
    .filter((it) => it.bugIndex >= 0);
  return shuffle(pool, rng)
    .sort((a, b) => (seen.get(a.key) ?? 0) - (seen.get(b.key) ?? 0))
    .slice(0, n)
    .map((it) => ({ ...it, options: shuffle(it.options, rng) }));
}
