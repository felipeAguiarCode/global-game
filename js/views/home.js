// Home: dashboard com streak em destaque, próxima lição, English 4 Tech e números.

import { CONFIG } from '../config.js';
import { getState, subscribe } from '../store.js';
import { msUntilMidnight } from '../core/dates.js';
import { goalMetToday, xpToday } from '../game.js';
import { h, raw, formatDuration } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede } from '../ui/dede.js';
import { weekStrip, questsCard } from './chrome.js';

export const E4T_URL = 'https://web.dio.me/english-4-tech';

function greeting(name) {
  const hr = new Date().getHours();
  const hi = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  return `${hi}, ${name}!`;
}

function streakHero(s) {
  const met = goalMetToday(s);
  const xp = xpToday(s);
  const goal = s.profile.dailyGoal;
  const pct = Math.min(100, (xp / goal) * 100);
  const n = s.streak.current;
  const scene = met ? 'homeMet' : n > 0 ? 'homePending' : 'homeStart';
  const message = met
    ? 'Meta de hoje batida! Seu streak está garantido. Volte amanhã para continuar.'
    : n > 0
      ? `Ganhe mais ${goal - xp} XP hoje para não perder o streak. Faltam ${formatDuration(msUntilMidnight())}.`
      : `Faça ${goal} XP hoje para começar seu streak.`;

  return h('section', { class: `home-streak${met ? ' is-met' : ''}`, 'aria-label': 'Streak' },
    h('div', { class: 'home-streak-dede' }, dede(scene)),
    h('div', { class: 'home-streak-body' },
      h('p', { class: 'home-kicker' }, greeting(s.profile.name)),
      h('div', { class: 'home-streak-count' },
        h('span', { class: `home-flame${met ? '' : ' is-off'}` }, raw(icons.flame)),
        h('span', { class: 'home-streak-num' }, n),
        h('span', { class: 'home-streak-label' }, n === 1 ? 'dia de streak' : 'dias de streak'),
      ),
      h('p', { class: 'home-streak-msg' }, message),
      h('div', { class: 'bar home-goal-bar' },
        h('div', { class: 'bar-fill', style: { width: `${pct}%` } }),
        h('span', { class: 'bar-label' }, `Meta de hoje: ${Math.min(xp, goal)} / ${goal} XP`),
      ),
      weekStrip(s),
      h('div', { class: 'home-streak-meta' },
        h('span', null, '🏆 Recorde: ', h('b', null, `${s.streak.best} ${s.streak.best === 1 ? 'dia' : 'dias'}`)),
        h('span', null, '❄️ Freezes: ', h('b', null, `${s.streak.freezes}/${CONFIG.MAX_FREEZES}`)),
      ),
    ),
  );
}

function e4tCard() {
  return h('section', { class: 'e4t-card', 'aria-label': 'English 4 Tech' },
    h('div', { class: 'e4t-dede' }, dede('e4t')),
    h('div', { class: 'e4t-body' },
      h('div', { class: 'e4t-title' }, h('h2', null, 'English 4 Tech'), h('span', { class: 'e4t-badge' }, 'DIO')),
      h('p', null, 'Continue sua trilha de inglês para tecnologia na DIO: vocabulário de TI, entrevistas e reuniões em inglês.'),
    ),
    h('a', { class: 'btn', href: E4T_URL, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Continuar no English 4 Tech (abre em nova aba)' },
      'Continuar', raw(icons.external, 'btn-ext')),
  );
}

function statsCard(s) {
  const accuracy = s.stats.answered ? Math.round((s.stats.correct / s.stats.answered) * 100) : 0;
  const box = (icon, value, label) => h('div', { class: 'stat-box' }, h('span', { class: 'stat-box-icon' }, icon), h('div', null, h('strong', null, value), h('span', null, label)));
  return h('section', { class: 'card' },
    h('div', { class: 'card-title' },
      h('span', { class: 'title-with-dede' }, h('span', { class: 'home-stats-dede' }, dede('homeStats', { pop: false })), 'Exercícios feitos'),
      h('a', { href: '#/profile' }, 'Ver perfil'),
    ),
    h('div', { class: 'stat-grid' },
      box('✍️', s.stats.answered, 'exercícios respondidos'),
      box('✅', s.stats.correct, 'acertos'),
      box('🎯', `${accuracy}%`, 'precisão'),
      box('📘', s.stats.lessons, 'lições concluídas'),
      box('💪', s.stats.practices, 'práticas'),
      box('⚡', s.xp.total, 'XP total'),
    ),
  );
}

export function renderHome(root) {
  const draw = () => {
    const s = getState();
    if (!s) return;
    root.replaceChildren(h('div', { class: 'page home' },
      streakHero(s),
      e4tCard(),
      statsCard(s),
      h('div', { class: 'home-quests' }, questsCard(s)),
    ));
  };
  draw();
  const unsub = subscribe(draw);
  const id = setInterval(draw, 60000);
  return () => {
    unsub();
    clearInterval(id);
  };
}
