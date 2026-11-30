// Estado único do app, persistido no localStorage do navegador.

import { CONFIG } from './config.js';
import { createStreak } from './core/streak.js';
import { createHearts } from './core/hearts.js';
import { createQuestState } from './core/quests.js';
import { dayKey, monthKey } from './core/dates.js';
import { createPromoState } from './core/promo.js';

let state = null;
const listeners = new Set();

export function createInitialState({ name, avatar, dailyGoal }, now = Date.now(), { hasVoice = true } = {}) {
  return {
    schemaVersion: CONFIG.SCHEMA_VERSION,
    profile: { name, avatar, dailyGoal, createdAt: now },
    xp: { total: 0, byDay: {} },
    coins: CONFIG.COINS.start,
    hearts: createHearts(CONFIG.HEARTS_MAX, now),
    streak: createStreak(),
    progress: { completedNodes: [] },
    mistakes: [],
    recent: {}, // chaves vistas nas últimas sessões de cada lição (variedade entre sessões)
    quests: createQuestState(dayKey(now), monthKey(now), { hasVoice }),
    medals: [],
    stats: { lessons: 0, practices: 0, correct: 0, answered: 0, wordsLearned: [], timeMs: 0 },
    settings: { muted: false },
    promo: createPromoState(),
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Preenche campos ausentes com padrões (dados antigos ou importados). */
function migrate(s) {
  if (!isObj(s) || !isObj(s.profile) || typeof s.profile.name !== 'string') return null;
  const base = createInitialState(
    { name: s.profile.name, avatar: s.profile.avatar ?? CONFIG.AVATARS[0], dailyGoal: s.profile.dailyGoal ?? CONFIG.DEFAULT_GOAL },
    s.profile.createdAt ?? Date.now(),
  );
  const out = { ...base };
  for (const key of Object.keys(base)) {
    if (!(key in s)) continue;
    out[key] = isObj(base[key]) && isObj(s[key]) ? { ...base[key], ...s[key] } : s[key];
  }
  out.schemaVersion = CONFIG.SCHEMA_VERSION;
  return out;
}

function read() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY) ?? localStorage.getItem(CONFIG.LEGACY_STORAGE_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function persist() {
  try {
    if (state) localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(CONFIG.STORAGE_KEY);
  } catch (err) {
    console.warn('Não foi possível salvar o progresso:', err);
  }
}

function emit() {
  for (const fn of listeners) fn(state);
}

export function initStore() {
  state = read();
  return state;
}

export function getState() {
  return state;
}

export function hasProfile() {
  return !!state?.profile;
}

/** Aplica uma mutação ao estado, salva e notifica. */
export function update(mutator, { silent = false } = {}) {
  if (!state) return;
  mutator(state);
  persist();
  if (!silent) emit();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function startProfile(profile, now, opts) {
  state = createInitialState(profile, now, opts);
  persist();
  emit();
}

export function exportState() {
  return JSON.stringify({ app: 'teacher-dede', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

/** @returns {boolean} se o arquivo era válido e foi carregado */
export function importState(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return false;
  }
  const next = migrate(parsed);
  if (!next) return false;
  delete next.app;
  delete next.exportedAt;
  state = next;
  persist();
  emit();
  return true;
}

export function resetState() {
  state = null;
  persist();
  emit();
}
