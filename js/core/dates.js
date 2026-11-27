// Datas sempre no fuso local do navegador. Um "dayKey" é 'YYYY-MM-DD'.

const pad = (n) => String(n).padStart(2, '0');

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function parseDayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

/** Dias corridos de `a` até `b` (b - a). Independente de horário de verão. */
export function diffDays(a, b) {
  const pa = parseDayKey(a);
  const pb = parseDayKey(b);
  const ua = Date.UTC(pa.y, pa.m - 1, pa.d);
  const ub = Date.UTC(pb.y, pb.m - 1, pb.d);
  return Math.round((ub - ua) / 86400000);
}

export function addDays(key, n) {
  const { y, m, d } = parseDayKey(key);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Últimos `n` dias terminando em `key` (do mais antigo para o mais recente). */
export function lastNDays(key, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(key, -i));
  return out;
}

/** Dia da semana (0 = domingo) de um dayKey. */
export function weekday(key) {
  const { y, m, d } = parseDayKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Milissegundos até a próxima meia-noite local. */
export function msUntilMidnight(now = Date.now()) {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return next.getTime() - now;
}
