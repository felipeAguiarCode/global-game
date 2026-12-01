// Regras do mini-game Word Rush (puro, testável no Node).
// As palavras caem pela pista; a pista é dividida, de cima para baixo, em
// zona verde (×3), amarela (×2) e vermelha (×1). Quanto antes você digita a
// tradução, maior o multiplicador. Passou do fim da vermelha = perdeu a palavra.

import { checkAnswer, normalize } from './normalize.js';
import { shuffle } from './rng.js';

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

// Com acento: março (March) e marco (milestone) não são a mesma tradução.
const answerKey = (s) => normalize(s, { numbers: false });

/** Chave de uma palavra do Word Rush na memória do que já caiu. */
export const rushKey = (w) => `rush:${normalize(w.en, { numbers: false })}`;

/**
 * Junta as traduções equivalentes do vocabulário: se "resposta" é tradução de
 * reply, answer e response, quem vê "resposta" pode digitar qualquer uma delas
 * (e o mesmo no sentido inglês → português).
 */
export function withSynonyms(words) {
  const enByPt = new Map();
  const ptByEn = new Map();
  const add = (map, key, values) => {
    const set = map.get(key) ?? new Set();
    for (const v of values) set.add(v);
    map.set(key, set);
  };
  for (const w of words) {
    const ens = [w.en, ...(w.acceptEn ?? [])];
    const pts = [w.pt, ...(w.acceptPt ?? [])];
    for (const pt of pts) add(enByPt, answerKey(pt), ens);
    for (const en of ens) add(ptByEn, answerKey(en), pts);
  }
  const extra = (own, found) => {
    const have = new Set(own.map(answerKey));
    return [...(found ?? [])].filter((v) => {
      const k = answerKey(v);
      return have.has(k) ? false : (have.add(k), true);
    });
  };
  return words.map((w) => {
    const acceptEn = [...(w.acceptEn ?? []), ...extra([w.en, ...(w.acceptEn ?? [])], enByPt.get(answerKey(w.pt)))];
    const acceptPt = [...(w.acceptPt ?? []), ...extra([w.pt, ...(w.acceptPt ?? [])], ptByEn.get(answerKey(w.en)))];
    return { ...w, ...(acceptEn.length && { acceptEn }), ...(acceptPt.length && { acceptPt }) };
  });
}

/**
 * Sorteia `n` palavras puxando primeiro as que não caíram nas últimas partidas
 * (`recent` = chaves vistas, com repetição). Se o pool for menor que `n`, repete.
 */
export function buildRushDeck(pool, n, { recent = [], rng = Math.random } = {}) {
  const seen = new Map();
  for (const k of recent) seen.set(k, (seen.get(k) ?? 0) + 1);
  const deck = shuffle(pool, rng).sort((a, b) => (seen.get(rushKey(a)) ?? 0) - (seen.get(rushKey(b)) ?? 0));
  while (pool.length && deck.length < n) deck.push(...shuffle(pool, rng));
  return deck.slice(0, n);
}
