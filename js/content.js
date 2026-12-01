// Carrega o curso/lições (JSON) e monta as sessões de exercícios.

import { CONFIG } from './config.js';
import { flattenCourse, prioritizedMistakes } from './core/progress.js';
import { prepareLesson, mergeLessons, generateExercises } from './core/generator.js';
import { shuffle } from './core/rng.js';
import { withSynonyms } from './core/rush.js';

let course = null;
let flat = [];
const lessonCache = new Map();

async function fetchJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ao carregar ${path}`);
  return res.json();
}

export async function loadCourse() {
  course = await fetchJSON('data/course.json');
  flat = flattenCourse(course);
  return course;
}

export const getCourse = () => course;
export const getFlat = () => flat;
export const getNode = (id) => flat.find((n) => n.id === id) ?? null;
export const getUnit = (id) => course.sections.flatMap((s) => s.units).find((u) => u.id === id) ?? null;
export const unitLessonIds = (unitId) => getUnit(unitId).nodes.filter((n) => n.type === 'lesson').map((n) => n.lesson);

export async function loadLesson(id) {
  if (!lessonCache.has(id)) {
    lessonCache.set(id, fetchJSON(`data/lessons/${id}.json`).then(prepareLesson).catch((err) => {
      lessonCache.delete(id);
      throw err;
    }));
  }
  return lessonCache.get(id);
}

export const loadLessons = (ids) => Promise.all(ids.map(loadLesson));

/** Lições anteriores (até e incluindo `lessonId`) para servir de distratores. */
function lessonsUpTo(lessonId) {
  const ids = flat.filter((n) => n.type === 'lesson').map((n) => n.lesson);
  const i = ids.indexOf(lessonId);
  return ids.slice(Math.max(0, i - 5), i + 1);
}

/**
 * Exercícios de uma lição ou revisão do learn path.
 * `recent` = chaves das últimas sessões deste nó (o sorteio prefere o que ainda não caiu).
 */
export async function buildNodeSession(nodeId, { hasVoice, recent = [] }) {
  const node = getNode(nodeId);
  if (!node) throw new Error(`Nó desconhecido: ${nodeId}`);
  if (node.type === 'lesson') {
    const [lesson, context] = await Promise.all([loadLesson(node.lesson), loadLessons(lessonsUpTo(node.lesson))]);
    return {
      node,
      mode: 'lesson',
      title: lesson.title,
      wordKeys: lesson.words.map((w) => w.key),
      exercises: generateExercises({ pool: lesson, distractors: mergeLessons(context), size: CONFIG.SIZES.lesson, hasVoice, customLimit: 2, matchCount: 1, recent }),
    };
  }
  if (node.type === 'review') {
    const lessons = await loadLessons(node.lessons);
    const pool = mergeLessons(lessons);
    return {
      node,
      mode: 'review',
      title: node.title,
      wordKeys: pool.words.map((w) => w.key),
      exercises: generateExercises({ pool, size: CONFIG.SIZES.review, hasVoice, customLimit: 3, matchCount: 2, recent }),
    };
  }
  throw new Error(`Nó ${nodeId} não é jogável`);
}

/** Lições concluídas (ids de arquivo), na ordem do caminho. */
export function completedLessonIds(state) {
  const done = new Set(state.progress.completedNodes);
  return flat.filter((n) => n.type === 'lesson' && done.has(n.id)).map((n) => n.lesson);
}

/**
 * Sessão de prática: prioriza itens errados, completa com conteúdo já visto.
 * `recent` = chaves das últimas práticas; o complemento puxa primeiro o que não caiu nelas.
 */
export async function buildPracticeSession(state, { hasVoice, recent = [] }) {
  const ids = completedLessonIds(state);
  if (!ids.length) return null;
  const all = mergeLessons(await loadLessons(ids));
  const byKey = new Map([...all.words, ...all.sentences, ...all.custom].map((it) => [it.key, it]));
  const focus = prioritizedMistakes(state.mistakes, 6).map((k) => byKey.get(k)).filter(Boolean);
  const focusKeys = new Set(focus.map((f) => f.key));

  const seen = new Map();
  for (const k of recent) seen.set(k, (seen.get(k) ?? 0) + 1);
  const freshSample = (items, n) => shuffle(items).sort((a, b) => (seen.get(a.key) ?? 0) - (seen.get(b.key) ?? 0)).slice(0, n);

  const latestIds = ids.slice(-4);
  const latest = all.words.concat(all.sentences).filter((it) => latestIds.includes(it.lessonId) && !focusKeys.has(it.key));
  const fillWords = freshSample(latest.filter((it) => it.key.startsWith('w:')), Math.max(2, 6 - focus.length));
  const fillSentences = freshSample(latest.filter((it) => it.key.startsWith('s:')), Math.max(2, 4 - Math.floor(focus.length / 2)));

  const pool = {
    words: [...focus.filter((f) => f.key.startsWith('w:')), ...fillWords],
    sentences: [...focus.filter((f) => f.key.startsWith('s:')), ...fillSentences],
    custom: focus.filter((f) => f.key.startsWith('c:')),
  };
  return {
    node: null,
    mode: 'practice',
    title: 'Prática',
    focusCount: focus.length,
    wordKeys: [],
    // os erros (foco) entram sempre: não herdam o "já visto" das últimas práticas
    exercises: generateExercises({ pool, distractors: all, size: CONFIG.SIZES.practice, hasVoice, customLimit: 2, matchCount: 1, recent: recent.filter((k) => !focusKeys.has(k)) }),
  };
}

let rushPack = null;

/** Pacote de palavras do Word Rush (escritório e vida de dev). */
export async function loadRushPack() {
  if (!rushPack) {
    rushPack = fetchJSON('data/rush-words.json').catch((err) => {
      rushPack = null;
      throw err;
    });
  }
  return rushPack;
}

let bugPack = null;

/** Frases do Bug Hunt (cada uma com uma palavra errada para corrigir). */
export async function loadBugPack() {
  if (!bugPack) {
    bugPack = fetchJSON('data/bug-hunt.json').catch((err) => {
      bugPack = null;
      throw err;
    });
  }
  return bugPack;
}

/**
 * Vocabulário do Word Rush.
 * theme 'all' = pacote inteiro + palavras das lições concluídas (e das duas primeiras);
 * outro tema = só as palavras daquele tema do pacote. Sem termos iguais nos dois idiomas,
 * e cada palavra aceita as traduções das outras que significam o mesmo.
 */
export async function buildRushPool(state, theme = 'all') {
  const pack = await loadRushPack();
  let words = pack.words.filter((w) => theme === 'all' || w.cat === theme);
  if (theme === 'all') {
    const first = flat.filter((n) => n.type === 'lesson').slice(0, 2).map((n) => n.lesson);
    const ids = [...new Set([...first, ...completedLessonIds(state)])];
    words = [...words, ...mergeLessons(await loadLessons(ids)).words];
  }
  const seen = new Set();
  return withSynonyms(words.filter((w) => {
    const k = w.en.toLowerCase();
    if (seen.has(k) || k === w.pt.toLowerCase() || w.en.split(' ').length > 3 || w.pt.split(' ').length > 3) return false;
    seen.add(k);
    return true;
  }));
}
