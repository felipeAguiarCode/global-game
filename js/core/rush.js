// Regras do mini-game Word Rush (puro, testável no Node).
// As palavras caem pela pista; a pista é dividida, de cima para baixo, em
// zona verde (×3), amarela (×2) e vermelha (×1). Quanto antes você digita a
// tradução, maior o multiplicador. Passou do fim da vermelha = perdeu a palavra.

import { checkAnswer, normalize } from './normalize.js';

export const RUSH_LEVELS = {
  easy: { label: 'Fácil', desc: 'Palavras lentas e zona verde grande.', fall: 11000, spawn: 3000, max: 2, zones: [0.45, 0.3, 0.25], words: 18, speedup: 0.99 },
  medium: { label: 'Médio', desc: 'Mais rápido, zonas equilibradas.', fall: 8000, spawn: 2300, max: 3, zones: [0.32, 0.33, 0.35], words: 24, speedup: 0.985 },
  hard: { label: 'Difícil', desc: 'Muito rápido e zona verde pequena.', fall: 5600, spawn: 1650, max: 4, zones: [0.2, 0.3, 0.5], words: 30, speedup: 0.98 },
};

export const RUSH_ZONES = [
  { id: 'green', mult: 3, label: '×3', name: 'verde' },
  { id: 'yellow', mult: 2, label: '×2', name: 'amarela' },
  { id: 'red', mult: 1, label: '×1', name: 'vermelha' },
];

export const RUSH_BASE = 10;
export const RUSH_LIVES = 3;
export const RUSH_LANES = 3;
export const RUSH_MIN_FALL = 0.62; // a velocidade sobe até 1 / 0.62 da inicial

/** Índice da zona para a posição (0 = topo, 1 = fim da pista). -1 = já passou. */
export function zoneAt(frac, zones) {
  if (frac < zones[0]) return 0;
  if (frac < zones[0] + zones[1]) return 1;
  if (frac < 1) return 2;
  return -1;
}

/** Bônus de combo: 5 seguidas = ×1.5, 10 seguidas = ×2. */
export function comboBonus(combo) {
  return combo >= 10 ? 2 : combo >= 5 ? 1.5 : 1;
}

/** Pontos de um acerto na zona `zone`, já com o combo atual (antes de somar este acerto). */
export function pointsFor(zone, combo) {
  return Math.round(RUSH_BASE * RUSH_ZONES[zone].mult * comboBonus(combo));
}

/** XP ganho pela partida (entra na meta diária e no streak). */
export function rushXp(score) {
  return Math.max(2, Math.min(20, Math.round(score / 60)));
}

/** Pista mais livre: aquela cuja palavra mais alta está mais longe do topo. */
export function pickLane(words, lanes = RUSH_LANES, rng = Math.random) {
  let best = [];
  let bestY = -1;
  for (let lane = 0; lane < lanes; lane++) {
    const ys = words.filter((w) => w.lane === lane).map((w) => w.y);
    const top = ys.length ? Math.min(...ys) : Infinity;
    if (top > bestY) {
      bestY = top;
      best = [lane];
    } else if (top === bestY) best.push(lane);
  }
  return best[Math.floor(rng() * best.length)];
}

/** Palavra atingida pelo texto digitado: a mais baixa entre as que batem. */
export function matchWord(words, text) {
  let hit = null;
  for (const w of words) {
    if (!checkAnswer(text, w.answers).correct) continue;
    if (!hit || w.y > hit.y) hit = w;
  }
  return hit;
}

/** Ids das palavras cuja resposta começa com o que já foi digitado (destaque). */
export function targetsFor(words, typed) {
  const prefix = normalize(typed, { accents: false });
  if (!prefix) return new Set();
  return new Set(
    words.filter((w) => w.answers.some((a) => normalize(a, { accents: false }).startsWith(prefix))).map((w) => w.id),
  );
}
