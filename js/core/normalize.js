// Comparação tolerante de respostas digitadas ou montadas com blocos.

const CONTRACTIONS = {
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is',
  "we're": 'we are', "they're": 'they are', "isn't": 'is not', "aren't": 'are not',
  "wasn't": 'was not', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not',
  "can't": 'can not', cannot: 'can not', "won't": 'will not', "i've": 'i have',
  "you've": 'you have', "we've": 'we have', "they've": 'they have', "i'll": 'i will',
  "you'll": 'you will', "i'd": 'i would', "what's": 'what is', "who's": 'who is',
  "where's": 'where is', "that's": 'that is', "there's": 'there is', "let's": 'let us',
  "how's": 'how is', "name's": 'name is',
};

// Números por extenso valem o mesmo que em algarismos ("at three" = "at 3").
// "um/uma" fica de fora porque em português também é artigo.
const NUMBERS = Object.fromEntries([
  ...['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].map((w, i) => [w, String(i)]),
  ['fifteen', '15'], ['twenty', '20'], ['thirty', '30'], ['forty', '40'], ['fifty', '50'], ['sixty', '60'],
  ['dois', '2'], ['duas', '2'], ['três', '3'], ['tres', '3'], ['quatro', '4'], ['cinco', '5'], ['seis', '6'], ['sete', '7'],
  ['oito', '8'], ['nove', '9'], ['dez', '10'], ['onze', '11'], ['doze', '12'], ['quinze', '15'], ['vinte', '20'], ['trinta', '30'],
]);

export function stripAccents(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Minúsculas, apóstrofos unificados, sem pontuação, espaços colapsados,
 * contrações expandidas e números por extenso em algarismos. Acentos são
 * mantidos por padrão. `numbers: false` mantém os números por extenso (chaves
 * de conteúdo e a detecção de termos iguais nos dois idiomas).
 */
export function normalize(input, { accents = true, numbers = true } = {}) {
  let s = String(input ?? '').toLowerCase().replace(/[’‘`´]/g, "'");
  if (!accents) s = stripAccents(s);
  s = s.replace(/[.,!?;:"“”«»¿¡()[\]{}…\-–—/]/g, ' ');
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => CONTRACTIONS[w] ?? (numbers ? NUMBERS[w] : null) ?? w)
    .join(' ')
    .replace(/'/g, '')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Um erro de digitação aceitável: mesma quantidade de palavras, só uma palavra
 * longa (5+ letras) com distância 1, e que não seja só um "s" a mais/a menos. */
function isSingleTypo(input, target) {
  const a = input.split(' ');
  const b = target.split(' ');
  if (a.length !== b.length) return false;
  let typos = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const longEnough = Math.min(a[i].length, b[i].length) >= 4 && Math.max(a[i].length, b[i].length) >= 5;
    const plural = a[i] + 's' === b[i] || b[i] + 's' === a[i];
    if (!longEnough || plural || levenshtein(a[i], b[i]) !== 1) return false;
    typos++;
  }
  return typos === 1;
}

/**
 * Confere `input` contra a lista de respostas aceitas.
 * @returns {{correct: boolean, note: null | 'accent' | 'typo', matched: string}}
 */
export function checkAnswer(input, answers) {
  const list = answers.filter(Boolean);
  const exact = normalize(input);
  if (!exact) return { correct: false, note: null, matched: list[0] };

  for (const a of list) if (normalize(a) === exact) return { correct: true, note: null, matched: a };

  const loose = normalize(input, { accents: false });
  for (const a of list) if (normalize(a, { accents: false }) === loose) return { correct: true, note: 'accent', matched: a };

  for (const a of list) if (isSingleTypo(loose, normalize(a, { accents: false }))) return { correct: true, note: 'typo', matched: a };

  return { correct: false, note: null, matched: list[0] };
}

/** Igualdade para detectar traduções equivalentes (distratores ambíguos). */
export function sameText(a, b) {
  return normalize(a) === normalize(b);
}
