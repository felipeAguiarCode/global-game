// Moldura do app: navegação, barra de stats, painel lateral e modais de status.

import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { goalMetToday, xpToday, buyRefill, canRefill } from '../game.js';
import { questDef, TIER_REWARD } from '../core/quests.js';
import { msToNextHeart } from '../core/hearts.js';
import { dayKey, lastNDays, weekday, msUntilMidnight } from '../core/dates.js';
import { h, raw, formatTime, formatDuration, WEEKDAYS_SHORT } from '../ui/dom.js';
import { icons, navIcons } from '../ui/icons.js';
import { dede } from '../ui/dede.js';
import { openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { sfx } from '../ui/sfx.js';
import { navigate } from '../router.js';

const NAV = [
  { name: 'home', label: 'Início', href: '#/home' },
  { name: 'learn', label: 'Aprender', href: '#/learn' },
  { name: 'practice', label: 'Praticar', href: '#/practice' },
  { name: 'quests', label: 'Quests', href: '#/quests' },
  { name: 'shop', label: 'Loja', href: '#/shop' },
  { name: 'profile', label: 'Perfil', href: '#/profile' },
  { name: 'e4t', label: 'English 4 Tech', href: 'https://web.dio.me/english-4-tech', external: true },
];

// preferência de menu recolhido (só no desktop; vale só para este navegador)
const NAV_KEY = 'ga:nav-collapsed';

function readCollapsed() {
  try {
    return localStorage.getItem(NAV_KEY) === '1';
  } catch {
    return false;
  }
}

function setCollapsed(on, toggle) {
  document.body.classList.toggle('nav-collapsed', on);
  try {
    localStorage.setItem(NAV_KEY, on ? '1' : '0');
  } catch {
    /* sem localStorage: vale só para esta visita */
  }
  if (toggle) {
    toggle.setAttribute('aria-expanded', String(!on));
    toggle.setAttribute('aria-label', on ? 'Expandir menu' : 'Recolher menu');
    toggle.title = on ? 'Expandir menu' : 'Recolher menu';
  }
}

export function renderNav() {
  const nav = document.getElementById('sidenav');
  // canto superior direito; recolhido, vira um menu hambúrguer
  const toggle = h('button', { class: 'nav-toggle', type: 'button', 'aria-controls': 'sidenav', onClick: () => setCollapsed(!document.body.classList.contains('nav-collapsed'), toggle) },
    raw(icons.chevron, 'nav-toggle-collapse'),
    raw(icons.menu, 'nav-toggle-menu'),
  );
  setCollapsed(readCollapsed(), toggle);
  nav.replaceChildren(
    toggle,
    h('a', { class: 'brand', href: '#/home', 'aria-label': 'Global Adventures — início', title: 'Global Adventures' },
      raw(icons.logo, 'brand-logo'),
      h('span', { class: 'brand-name' }, h('span', null, 'Global'), h('span', null, 'Adventures')),
    ),
    h('ul', { class: 'nav-list' },
      NAV.map((item) =>
        h('li', null,
          h('a', {
            class: `nav-link${item.external ? ' is-external' : ''}`,
            href: item.href,
            'data-route': item.name,
            'aria-label': item.external ? `${item.label} (abre em nova aba)` : item.label,
            target: item.external ? '_blank' : null,
            rel: item.external ? 'noopener noreferrer' : null,
          },
            raw(navIcons[item.name], 'nav-icon'),
            h('span', { class: 'nav-label' }, item.label),
            item.external ? raw(icons.external, 'nav-ext') : null,
          ),
        ),
      ),
    ),
  );
  // tooltips quando o menu está recolhido
  nav.querySelectorAll('.nav-link').forEach((a) => (a.title = a.querySelector('.nav-label').textContent));
}

export function setActiveNav(routeName) {
  const active = ['practiceSession', 'rush', 'bughunt'].includes(routeName) ? 'practice' : routeName;
  document.querySelectorAll('.nav-link').forEach((a) => {
    const on = a.dataset.route === active;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

export function statsRow(s = getState()) {
  return h('div', { class: 'stats-row' },
    h('button', { class: `stat-pill is-streak${goalMetToday(s) ? '' : ' is-off'}`, title: 'Streak', 'aria-label': `Streak: ${s.streak.current} dias`, onClick: showStreakModal },
      raw(icons.flame), s.streak.current),
    h('button', { class: 'stat-pill is-coins', title: 'Moedas', 'aria-label': `${s.coins} moedas`, onClick: () => navigate('/shop') },
      raw(icons.coin), s.coins),
    h('button', { class: 'stat-pill is-hearts', title: 'Corações', 'aria-label': `${s.hearts.count} corações`, onClick: showHeartsModal },
      raw(icons.heart), s.hearts.count),
  );
}

export function goalCard(s = getState()) {
  const xp = xpToday(s);
  const goal = s.profile.dailyGoal;
  const pct = Math.min(100, (xp / goal) * 100);
  const met = goalMetToday(s);
  return h('div', { class: 'card' },
    h('div', { class: 'card-title' }, 'Meta diária', h('a', { href: '#/profile' }, 'Editar')),
    h('div', { class: 'goal-line' },
      dede(met ? 'goalMet' : 'goalPending', { pop: false }),
      h('div', { style: { flex: '1' } },
        h('p', { class: 'muted', style: { fontWeight: '700', marginBottom: '6px' } }, met ? 'Meta batida! Streak garantido hoje.' : `Ganhe ${goal - xp} XP para manter o streak.`),
        h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: `${pct}%` } }), h('span', { class: 'bar-label' }, `${Math.min(xp, goal)} / ${goal} XP`)),
      ),
    ),
  );
}

export function questItem(q) {
  const def = questDef(q.id);
  if (!def) return null;
  const pct = Math.min(100, (q.progress / def.target) * 100);
  return h('div', { class: `quest${q.done ? ' is-done' : ''}` },
    h('div', { class: 'quest-icon' }, q.done ? '✅' : def.icon),
    h('div', { class: 'quest-body' },
      h('div', { class: 'quest-title' }, def.title),
      h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: `${pct}%` } }), h('span', { class: 'bar-label' }, `${q.progress} / ${def.target}`)),
    ),
    h('span', { class: 'reward' }, q.done ? raw(icons.check) : [`+${TIER_REWARD[def.tier]}`, raw(icons.coin)]),
  );
}

export function questsCard(s = getState(), { link = true } = {}) {
  return h('div', { class: 'card' },
    h('div', { class: 'card-title' }, 'Quests do dia', link ? h('a', { href: '#/quests' }, 'Ver todas') : null),
    s.quests.daily.map(questItem),
  );
}

export function renderSidepanel() {
  const panel = document.getElementById('sidepanel');
  const s = getState();
  if (!s) return panel.replaceChildren();
  panel.replaceChildren(
    statsRow(s),
    goalCard(s),
    questsCard(s),
    h('p', { class: 'panel-foot' }, 'Seu progresso fica salvo só neste navegador. Faça backup no Perfil.'),
  );
}

export function renderTopbar() {
  const bar = document.getElementById('topbar');
  const s = getState();
  bar.replaceChildren(s ? statsRow(s) : '');
}

// ---------- tira da semana (streak) ----------

export function weekStrip(s = getState()) {
  const today = dayKey();
  const hit = new Set(s.streak.goalDays);
  const frozen = new Set(s.streak.frozenDays);
  return h('div', { class: 'week-strip' },
    lastNDays(today, 7).map((d) => {
      const cls = hit.has(d) ? ' is-hit' : frozen.has(d) ? ' is-frozen' : '';
      return h('div', { class: `week-day${cls}${d === today ? ' is-today' : ''}` },
        WEEKDAYS_SHORT[weekday(d)],
        h('span', { class: 'week-dot' }, hit.has(d) ? raw(icons.check) : frozen.has(d) ? raw(icons.snow) : ''),
      );
    }),
  );
}

// ---------- modais de status ----------

export function showStreakModal() {
  const s = getState();
  const met = goalMetToday(s);
  const body = h('div', null,
    h('p', null, met
      ? 'Você já bateu a meta hoje. Volte amanhã para continuar!'
      : `Ganhe mais ${s.profile.dailyGoal - xpToday(s)} XP hoje para manter o streak. Faltam ${formatDuration(msUntilMidnight())} para a meia-noite.`),
    weekStrip(s),
    h('p', { style: { marginTop: '12px' } }, `❄️ Streak freezes guardados: ${s.streak.freezes}/${CONFIG.MAX_FREEZES} · 🏆 Recorde: ${s.streak.best} dias`),
  );
  openModal({
    title: `${s.streak.current} ${s.streak.current === 1 ? 'dia' : 'dias'} de streak`,
    icon: h('div', { class: 'streak-big-flame', style: { color: met ? 'var(--orange)' : 'var(--text-soft)' } }, raw(icons.flame)),
    body,
    actions: [{ label: 'Fechar', variant: 'btn-secondary' }],
  });
}

export function showHeartsModal({ reason } = {}) {
  const s = getState();
  const full = s.hearts.count >= CONFIG.HEARTS_MAX;
  const timer = h('strong', null, '');
  const tickTimer = () => {
    const st = getState();
    timer.textContent = formatTime(msToNextHeart(st.hearts, Date.now(), CONFIG.HEARTS_MAX, CONFIG.HEART_REGEN_MS));
  };
  tickTimer();
  const id = setInterval(tickTimer, 1000);

  const body = h('div', null,
    h('p', null, reason ?? (full ? 'Seus corações estão cheios. Bora aprender!' : `Você tem ${s.hearts.count} de ${CONFIG.HEARTS_MAX} corações.`)),
    full ? null : h('p', null, 'Próximo coração em ', timer, '.'),
  );
  openModal({
    title: 'Corações',
    mood: s.hearts.count === 0 ? 'noHearts' : 'hearts',
    body,
    onClose: () => clearInterval(id),
    actions: [
      { label: `Recarregar · ${CONFIG.PRICES.heartRefill} moedas`, variant: 'btn-danger', disabled: !canRefill(s), onClick: () => {
        if (buyRefill()) {
          sfx('heart');
          toast('Corações recarregados!', { icon: '❤️' });
        }
      } },
      { label: 'Praticar para ganhar +1', variant: 'btn-secondary', onClick: () => navigate('/practice') },
      { label: 'Fechar', variant: 'btn-ghost' },
    ],
  });
}

export { msUntilMidnight };
