// Corações persistentes que regeneram por tempo (timestamp).

export function createHearts(max, now) {
  return { count: max, lastRegenAt: now };
}

export function regenHearts(h, now, max, regenMs) {
  if (h.count >= max) return { count: max, lastRegenAt: now };
  const elapsed = Math.max(0, now - h.lastRegenAt);
  const gained = Math.floor(elapsed / regenMs);
  if (gained <= 0) return { ...h };
  const count = Math.min(max, h.count + gained);
  const lastRegenAt = count >= max ? now : h.lastRegenAt + gained * regenMs;
  return { count, lastRegenAt };
}

export function loseHeart(h, now, max) {
  if (h.count <= 0) return { ...h };
  // O relógio de regeneração começa quando o primeiro coração é perdido.
  const lastRegenAt = h.count >= max ? now : h.lastRegenAt;
  return { count: h.count - 1, lastRegenAt };
}

export function addHearts(h, n, now, max) {
  const count = Math.min(max, h.count + n);
  return { count, lastRegenAt: count >= max ? now : h.lastRegenAt };
}

export function msToNextHeart(h, now, max, regenMs) {
  if (h.count >= max) return 0;
  return Math.max(0, regenMs - (now - h.lastRegenAt));
}
