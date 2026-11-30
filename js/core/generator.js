// Transforma o conteúdo das lições (palavras + frases + itens escritos à mão)
// numa fila de exercícios variados. Puro: só depende do `rng` recebido.

import { normalize, checkAnswer } from './normalize.js';
import { shuffle, sample, pick, weightedPick } from './rng.js';

let seq = 0;
const uid = () => `ex${Date.now().toString(36)}${(++seq).toString(36)}`;

// ---------- preparação do conteúdo ----------

export function prepareLesson(json) {
  const id = json.id;
  return {
    ...json,
    words: (json.words ?? []).map((w) => ({ ...w, key: `w:${normalize(w.en, { numbers: false })}`, lessonId: id })),
    sentences: (json.sentences ?? []).map((s, i) => ({ ...s, key: `s:${id}:${i}`, lessonId: id })),
    custom: (json.custom ?? []).map((c, i) => ({ ...c, key: `c:${id}:${i}`, lessonId: id })),
  };
}

function dedupe(items) {
  const seen = new Set();
  return items.filter((it) => (seen.has(it.key) ? false : (seen.add(it.key), true)));
}

/** Junta várias lições preparadas num único pool {words, sentences, custom}. */
export function mergeLessons(lessons) {
  return {
    words: dedupe(lessons.flatMap((l) => l.words)),
    sentences: dedupe(lessons.flatMap((l) => l.sentences)),
    custom: dedupe(lessons.flatMap((l) => l.custom)),
  };
}

// ---------- utilidades de texto ----------

const TOKEN_RE = /^([^\p{L}\p{N}']*)([\p{L}\p{N}'’-]+)([^\p{L}\p{N}'’]*)$/u;

export function splitToken(raw) {
  const m = raw.match(TOKEN_RE);
  if (!m) return { raw, pre: raw, core: '', post: '' };
  return { raw, pre: m[1], core: m[2], post: m[3] };
}

export function tokenize(sentence) {
  return sentence.trim().split(/\s+/).map(splitToken);
}

/** Palavras "limpas" (sem pontuação) usadas como blocos. */
export function tileWords(sentence) {
  return tokenize(sentence).map((t) => t.core).filter(Boolean);
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const acceptOf = (item, lang) => item[lang === 'en' ? 'acceptEn' : 'acceptPt'] ?? [];
const variants = (item, lang) => [item[lang], ...acceptOf(item, lang)].map((v) => normalize(v));

/** Dois itens são "equivalentes" se compartilham alguma tradução aceita. */
function conflicts(a, b) {
  if (a.key === b.key) return true;
  for (const lang of ['en', 'pt']) {
    const vb = new Set(variants(b, lang));
    if (variants(a, lang).some((v) => vb.has(v))) return true;
  }
  return false;
}

function pickDistractors(target, candidates, n, rng, extra = () => true) {
  const chosen = [];
  for (const c of shuffle(candidates, rng)) {
    if (chosen.length >= n) break;
    if (conflicts(target, c) || chosen.some((x) => conflicts(x, c)) || !extra(c, chosen)) continue;
    chosen.push(c);
  }
  return chosen;
}

function distractorTiles(item, lang, words, rng, D) {
  const taken = new Set(words.map((w) => w.toLowerCase()));
  const pool = new Map();
  const add = (w) => {
    const k = w.toLowerCase();
    if (!taken.has(k) && !pool.has(k)) pool.set(k, w);
  };
  for (const s of D.sentences) {
    if (s.key === item.key) continue;
    tokenize(s[lang]).forEach((t, i) => {
      if (i > 0 && t.core) add(t.core);
    });
  }
  for (const w of D.vocab ?? D.words) if (!w[lang].includes(' ')) add(w[lang]);
  const n = Math.min(4, Math.max(2, Math.ceil(words.length / 2)));
  return sample([...pool.values()], n, rng);
}

// ---------- construtores de exercício ----------

function buildMC(item, kind, rng, D) {
  const from = rng() < 0.5 ? 'en' : 'pt';
  const to = from === 'en' ? 'pt' : 'en';
  const ds = pickDistractors(item, kind === 'word' ? D.words : D.sentences, 2, rng);
  if (ds.length < 2) return null;
  const options = shuffle([item, ...ds], rng);
  return {
    type: 'mc', keys: [item.key], tier: kind === 'word' ? 0.5 : 1,
    instruction: from === 'en' ? 'Qual é a tradução correta?' : 'Como se diz isto em inglês?',
    prompt: item[from], promptLang: from,
    options: options.map((o) => o[to]), optionLang: to,
    answer: options.indexOf(item), solution: item[to],
    speak: from === 'en' ? item.en : null,
  };
}

function buildEmoji(item, rng, D) {
  if (!item?.emoji) return null;
  const ds = pickDistractors(
    item, D.words.filter((w) => w.emoji), 3, rng,
    (c, chosen) => c.emoji !== item.emoji && !chosen.some((x) => x.emoji === c.emoji),
  );
  if (ds.length < 2) return null;
  const options = shuffle([item, ...ds], rng);
  return {
    type: 'emoji', keys: [item.key], tier: 0,
    instruction: `Qual destes é “${item.pt}”?`, prompt: item.pt,
    options: options.map((o) => ({ emoji: o.emoji, text: o.en })),
    answer: options.indexOf(item), solution: item.en,
  };
}

function buildWordBank(item, rng, D) {
  if (!item) return null;
  const to = rng() < 0.7 ? 'en' : 'pt';
  const from = to === 'en' ? 'pt' : 'en';
  const words = tileWords(item[to]);
  if (words.length < 2) return null;
  return {
    type: 'wordbank', keys: [item.key], tier: 2,
    instruction: 'Traduza esta frase', prompt: item[from], promptLang: from,
    tiles: shuffle([...words, ...distractorTiles(item, to, words, rng, D)], rng),
    answers: [item[to], ...acceptOf(item, to)], solution: item[to], targetLang: to,
    speak: from === 'en' ? item.en : null,
  };
}

function buildFill(item, rng, D) {
  if (!item) return null;
  const toks = tokenize(item.en);
  const vocab = new Map((D.vocab ?? D.words).filter((w) => !w.en.includes(' ')).map((w) => [w.en.toLowerCase(), w.en]));
  let idxs = toks.map((_, i) => i).filter((i) => toks[i].core && vocab.has(toks[i].core.toLowerCase()));
  if (!idxs.length) {
    idxs = toks.map((_, i) => i).filter((i) => {
      const c = toks[i].core;
      return c.length >= 3 && (i === 0 || c[0] === c[0].toLowerCase());
    });
  }
  if (!idxs.length) return null;
  const i = pick(idxs, rng);
  const t = toks[i];
  const inSentence = new Set(toks.map((x) => x.core.toLowerCase()));
  const others = shuffle([...vocab.entries()].filter(([k]) => !inSentence.has(k) && k !== t.core.toLowerCase()), rng).slice(0, 2);
  if (others.length < 2) return null;
  const isCap = i === 0 || t.core[0] !== t.core[0].toLowerCase();
  const fmt = (w) => (isCap ? cap(w) : w);
  const options = shuffle([t.core, ...others.map(([, orig]) => fmt(orig))], rng);
  return {
    type: 'fill', keys: [item.key], tier: 1, instruction: 'Complete a frase',
    parts: [
      { text: toks.slice(0, i).map((x) => x.raw).join(' ') },
      { blank: true, pre: t.pre, post: t.post },
      { text: toks.slice(i + 1).map((x) => x.raw).join(' ') },
    ],
    options, answer: options.indexOf(t.core), hint: item.pt, solution: item.en,
  };
}

function buildType(item, kind, rng) {
  const to = kind === 'sentence' ? 'en' : rng() < 0.5 ? 'en' : 'pt';
  const from = to === 'en' ? 'pt' : 'en';
  return {
    type: 'type', keys: [item.key], tier: 2.5,
    instruction: to === 'en' ? 'Escreva em inglês' : 'Escreva em português',
    prompt: item[from], promptLang: from,
    answers: [item[to], ...acceptOf(item, to)], solution: item[to], targetLang: to,
    speak: from === 'en' ? item.en : null,
  };
}

function buildListen(item, rng, D) {
  if (!item) return null;
  const mode = rng() < 0.6 ? 'tiles' : 'type';
  const ex = {
    type: 'listen', mode, keys: [item.key], tier: 2,
    instruction: mode === 'tiles' ? 'Toque no que você ouvir' : 'Digite o que você ouvir',
    speak: item.en, answers: [item.en], solution: item.en, hint: item.pt, targetLang: 'en',
  };
  if (mode === 'tiles') {
    const words = tileWords(item.en);
    ex.tiles = shuffle([...words, ...distractorTiles(item, 'en', words, rng, D)], rng);
  }
  return ex;
}

function buildMatch(pool, D, rng, usage, n = 5) {
  const byUse = shuffle(pool.words, rng).sort((a, b) => (usage.get(a.key) ?? 0) - (usage.get(b.key) ?? 0));
  const chosen = [];
  for (const w of [...byUse, ...shuffle(D.words, rng)]) {
    if (chosen.length >= n) break;
    if (!chosen.some((c) => conflicts(c, w))) chosen.push(w);
  }
  if (chosen.length < 4) return null;
  return {
    type: 'match', keys: chosen.map((w) => w.key), tier: 1,
    instruction: 'Toque nos pares correspondentes',
    pairs: chosen.map((w) => ({ en: w.en, pt: w.pt, key: w.key })),
  };
}

function buildCustom(c, rng) {
  const options = shuffle(c.options.includes(c.answer) ? c.options : [c.answer, ...c.options], rng);
  const answer = options.indexOf(c.answer);
  const base = { keys: [c.key], tier: 1, options, answer };
  if (c.type === 'sequence') {
    return {
      ...base, type: 'sequence', instruction: 'Complete a sequência',
      items: c.items.map((x) => (x === '___' ? null : x)), hint: c.hint ?? null,
      solution: c.items.map((x) => (x === '___' ? c.answer : x)).join(', '),
    };
  }
  if (c.type === 'fill') {
    const [before, afterRaw = ''] = c.en.split('___');
    const after = afterRaw.trimStart();
    const post = (after.match(/^[^\s\p{L}\p{N}]+/u) ?? [''])[0];
    return {
      ...base, type: 'fill', instruction: 'Complete a frase',
      parts: [{ text: before.trim() }, { blank: true, pre: '', post }, { text: after.slice(post.length).trim() }],
      hint: c.pt ?? null, solution: c.en.replace('___', c.answer),
    };
  }
  if (c.type === 'mc') {
    return {
      ...base, type: 'mc', instruction: c.instruction ?? 'Escolha a resposta correta',
      prompt: c.prompt, promptLang: c.promptLang ?? 'pt', optionLang: c.optionLang ?? 'en',
      solution: c.answer, speak: c.promptLang === 'en' ? c.prompt : null,
    };
  }
  return null;
}

// ---------- ordem e geração ----------

function order(list, rng) {
  const out = list.map((ex) => ({ ex, s: ex.tier + rng() * 1.6 })).sort((a, b) => a.s - b.s).map((x) => x.ex);
  for (let i = 1; i < out.length; i++) {
    if (out[i].type !== out[i - 1].type) continue;
    const j = out.findIndex((e, k) => k > i && e.type !== out[i - 1].type);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * @param {object} o
 * @param {{words, sentences, custom}} o.pool        itens que a sessão deve exercitar
 * @param {{words, sentences}} [o.distractors]       itens extras usados só como distratores
 * @param {number} o.size                            quantidade de exercícios
 * @param {() => number} [o.rng]
 * @param {boolean} [o.hasVoice]                     habilita exercícios de escuta
 * @param {number} [o.customLimit]                   máx. de itens escritos à mão
 * @param {number} [o.matchCount]                    quantos exercícios de pares
 * @param {string[]} [o.recent]                      chaves vistas nas últimas sessões (com repetição):
 *                                                   ficam para depois dos itens ainda não vistos
 */
export function generateExercises({ pool, distractors, size, rng = Math.random, hasVoice = false, customLimit = 2, matchCount = 1, recent = [] }) {
  // Termos iguais nos dois idiomas (commit, deploy, bug…) não servem para
  // exercícios de palavra solta ("commit ↔ commit"); continuam nas frases.
  const isLoan = (w) => normalize(w.en, { numbers: false }) === normalize(w.pt, { numbers: false });
  const P = { words: (pool.words ?? []).filter((w) => !isLoan(w)), sentences: pool.sentences ?? [], custom: pool.custom ?? [] };
  const vocab = dedupe([...(pool.words ?? []), ...(distractors?.words ?? [])]);
  const D = {
    words: vocab.filter((w) => !isLoan(w)),
    vocab, // todas as palavras (lacuna e blocos distratores podem usar os termos iguais)
    sentences: dedupe([...P.sentences, ...(distractors?.sentences ?? [])]),
  };
  // `usage` decide quem entra: começa com o que caiu nas últimas sessões, então
  // cada sessão puxa primeiro o que ainda não apareceu (empates são sorteados).
  const usage = new Map();
  const bump = (k) => usage.set(k, (usage.get(k) ?? 0) + 1);
  recent.forEach(bump);
  const out = [];
  const push = (ex) => {
    if (!ex) return;
    out.push(ex);
    ex.keys.forEach(bump);
  };
  const freshFirst = (items) => shuffle(items, rng).sort((a, b) => (usage.get(a.key) ?? 0) - (usage.get(b.key) ?? 0));

  for (const c of freshFirst(P.custom).slice(0, Math.min(customLimit, size))) push(buildCustom(c, rng));
  for (let m = 0; m < matchCount && out.length < size; m++) push(buildMatch(P, D, rng, usage));

  const leastUsed = (items) => {
    if (!items.length) return null;
    const min = Math.min(...items.map((it) => usage.get(it.key) ?? 0));
    return pick(items.filter((it) => (usage.get(it.key) ?? 0) === min), rng);
  };
  const emojiWords = P.words.filter((w) => w.emoji);
  const hasS = P.sentences.length > 0;
  const weights = {
    mc: P.words.length || hasS ? 2 : 0,
    emoji: emojiWords.length ? 1.5 : 0,
    wordbank: hasS ? 3 : 0,
    fill: hasS ? 2 : 0,
    type: P.words.length || hasS ? 1.5 : 0,
    listen: hasVoice && hasS ? 1.5 : 0,
  };

  let guard = 0;
  while (out.length < size && guard++ < size * 25) {
    const type = weightedPick(weights, rng);
    if (!type) break;
    const useSentence = hasS && (!P.words.length || rng() < 0.5);
    switch (type) {
      case 'mc': {
        const it = leastUsed(useSentence ? P.sentences : P.words);
        if (it) push(buildMC(it, useSentence ? 'sentence' : 'word', rng, D));
        break;
      }
      case 'emoji': push(buildEmoji(leastUsed(emojiWords), rng, D)); break;
      case 'wordbank': push(buildWordBank(leastUsed(P.sentences), rng, D)); break;
      case 'fill': push(buildFill(leastUsed(P.sentences), rng, D)); break;
      case 'listen': push(buildListen(leastUsed(P.sentences), rng, D)); break;
      case 'type': {
        const it = leastUsed(useSentence ? P.sentences : P.words);
        if (it) push(buildType(it, useSentence ? 'sentence' : 'word', rng));
        break;
      }
    }
  }
  return order(out, rng).map((ex) => ({ ...ex, id: uid() }));
}

/** Confere a resposta de um exercício. */
export function checkExercise(ex, answer) {
  switch (ex.type) {
    case 'mc':
    case 'emoji':
    case 'fill':
    case 'sequence':
      return { correct: answer === ex.answer, note: null };
    case 'match':
      return { correct: true, note: null };
    case 'wordbank':
    case 'listen':
    case 'type':
      return checkAnswer(answer, ex.answers);
    default:
      return { correct: false, note: null };
  }
}
