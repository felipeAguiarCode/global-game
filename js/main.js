// Ponto de entrada: carrega estado e conteúdo, liga o roteador e a moldura.

import { initStore, getState, hasProfile, subscribe } from './store.js';
import { loadCourse } from './content.js';
import { tick } from './game.js';
import { parseHash, navigate } from './router.js';
import { h } from './ui/dom.js';
import { dede } from './ui/dede.js';
import { initSpeech } from './ui/speech.js';
import { setMuted } from './ui/sfx.js';
import { toast } from './ui/toast.js';
import { openModal } from './ui/modal.js';
import { renderNav, setActiveNav, renderSidepanel, renderTopbar } from './views/chrome.js';
import { renderLearn } from './views/learn.js';
import { renderLesson, renderPracticeSession } from './views/lesson.js';
import { renderPractice } from './views/practice.js';
import { renderQuests } from './views/quests.js';
import { renderShop } from './views/shop.js';
import { renderProfile } from './views/profile.js';
import { renderOnboarding } from './views/onboarding.js';
import { renderGallery } from './views/gallery.js';
import { renderHome } from './views/home.js';
import { renderRush } from './views/rush.js';
import { renderBugHunt } from './views/bughunt.js';

const VIEWS = {
  home: renderHome,
  rush: renderRush,
  bughunt: renderBugHunt,
  gallery: renderGallery,
  learn: renderLearn,
  lesson: renderLesson,
  practice: renderPractice,
  practiceSession: renderPracticeSession,
  quests: renderQuests,
  shop: renderShop,
  profile: renderProfile,
  onboarding: renderOnboarding,
};

const app = document.getElementById('app');
let cleanup = null;

function route() {
  const r = parseHash();
  if (!r) return navigate('/home', { replace: true });
  if (!hasProfile() && r.name !== 'onboarding') return navigate('/onboarding', { replace: true });
  if (hasProfile() && r.name === 'onboarding') return navigate('/home', { replace: true });

  try {
    cleanup?.();
  } catch (err) {
    console.error(err);
  }
  cleanup = null;
  document.body.classList.toggle('is-full', r.full);
  setActiveNav(r.name);
  app.replaceChildren();
  window.scrollTo(0, 0);
  const result = VIEWS[r.name](app, r.params);
  cleanup = typeof result === 'function' ? result : null;
}

function renderChrome() {
  renderSidepanel();
  renderTopbar();
}

function showNotices(notices) {
  for (const n of notices) {
    if (n.type === 'freezeUsed') {
      toast(n.count === 1 ? 'Um streak freeze protegeu seu streak!' : `${n.count} streak freezes protegeram seu streak!`, { icon: '❄️', duration: 5000 });
    }
    if (n.type === 'streakLost' && n.value >= 2) {
      openModal({
        title: 'Seu streak acabou',
        mood: 'streakLost',
        body: `Você tinha ${n.value} dias seguidos. Bata a meta hoje para começar um novo — e guarde um streak freeze na Loja para a próxima.`,
        actions: [{ label: 'Bora recomeçar' }],
      });
    }
  }
}

function fatal(err) {
  console.error(err);
  const isFile = location.protocol === 'file:';
  app.replaceChildren(h('div', { class: 'fatal' },
    dede('error'),
    h('h2', null, 'Não consegui carregar o conteúdo'),
    isFile
      ? h('p', null, 'Parece que você abriu o arquivo direto (file://). Rode um servidor local na pasta do projeto, por exemplo ', h('code', null, 'npx serve .'), ' ou ', h('code', null, 'python -m http.server'), ', e abra o endereço que ele mostrar.')
      : h('p', null, 'Verifique sua conexão e recarregue a página.'),
  ));
}

// splash do DIO Global: fica no mínimo SPLASH_MIN ms e some com fade
const SPLASH_MIN = 3200;
const bootStarted = performance.now();

function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const wait = Math.max(0, SPLASH_MIN - (performance.now() - bootStarted));
  setTimeout(() => {
    splash.classList.add('is-leaving');
    setTimeout(() => splash.remove(), 600);
  }, wait);
}

async function boot() {
  initStore();
  setMuted(getState()?.settings?.muted);
  renderNav();
  try {
    await loadCourse();
  } catch (err) {
    document.body.classList.add('is-full');
    hideSplash();
    return fatal(err);
  }
  await initSpeech();

  subscribe((s) => {
    setMuted(s?.settings?.muted);
    renderChrome();
  });
  renderChrome();
  showNotices(tick());

  setInterval(() => showNotices(tick()), 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) showNotices(tick());
  });
  window.addEventListener('hashchange', route);
  route();
  hideSplash();
}

boot();
