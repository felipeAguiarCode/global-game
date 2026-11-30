// Rotas por hash (#/learn) — funciona no GitHub Pages sem configuração de servidor.

const ROUTES = [
  { name: 'home', re: /^\/home$/ },
  { name: 'learn', re: /^\/learn$/ },
  { name: 'practice', re: /^\/practice$/ },
  { name: 'quests', re: /^\/quests$/ },
  { name: 'shop', re: /^\/shop$/ },
  { name: 'profile', re: /^\/profile$/ },
  { name: 'lesson', re: /^\/lesson\/([\w-]+)$/, full: true, keys: ['nodeId'] },
  { name: 'practiceSession', re: /^\/practice\/go$/, full: true },
  { name: 'rush', re: /^\/practice\/rush$/, full: true },
  { name: 'bughunt', re: /^\/practice\/bugs$/, full: true },
  { name: 'gallery', re: /^\/dede$/ },
  { name: 'onboarding', re: /^\/onboarding$/, full: true },
];

export function parseHash(hash = location.hash) {
  const path = hash.replace(/^#/, '') || '/home';
  for (const r of ROUTES) {
    const m = path.match(r.re);
    if (!m) continue;
    const params = {};
    (r.keys ?? []).forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
    return { name: r.name, full: !!r.full, params, path };
  }
  return null;
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  if (replace) location.replace(target);
  else location.hash = path;
}
