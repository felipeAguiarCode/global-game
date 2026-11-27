import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { msUntilMidnight } from '../core/dates.js';
import { monthName } from '../game.js';
import { h, formatDuration } from '../ui/dom.js';
import { dede } from '../ui/dede.js';
import { questItem } from './chrome.js';

export function renderQuests(root) {
  const draw = () => {
    const s = getState();
    const doneToday = s.quests.daily.filter((q) => q.done).length;
    const monthly = s.quests.monthly;
    const pct = Math.min(100, (monthly.progress / CONFIG.MONTHLY_TARGET) * 100);
    const medalTitle = `Medalha de ${monthName(s.quests.month)}`;

    root.replaceChildren(h('div', { class: 'page' },
      h('div', { class: 'hero' },
        h('div', { style: { flex: '1' } },
          h('h1', null, 'Quests'),
          h('p', null, doneToday === 3 ? 'Todas as quests de hoje concluídas! 🎉' : 'Complete quests para ganhar moedas.'),
        ),
        dede(doneToday === 3 ? 'questsDone' : 'quests'),
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-title' }, 'Quests do dia', h('span', { class: 'muted', style: { fontSize: '14px', fontWeight: 800 } }, `⏳ renovam em ${formatDuration(msUntilMidnight())}`)),
        s.quests.daily.map(questItem),
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-title' }, `Desafio de ${monthName(s.quests.month).split(' de ')[0]}`),
        h('div', { class: 'quest' },
          h('div', { class: 'medals' }, h('div', { class: `medal${monthly.done ? '' : ' is-locked'}` }, h('div', { class: 'medal-disc' }, '🏅'))),
          h('div', { class: 'quest-body' },
            h('div', { class: 'quest-title' }, `Complete ${CONFIG.MONTHLY_TARGET} quests diárias este mês`),
            h('div', { class: 'bar', style: { '--fill': 'var(--accent)' } }, h('div', { class: 'bar-fill', style: { width: `${pct}%` } }), h('span', { class: 'bar-label' }, `${monthly.progress} / ${CONFIG.MONTHLY_TARGET}`)),
            h('p', { class: 'muted', style: { fontSize: '14px', fontWeight: 700, marginTop: '6px' } }, monthly.done ? `Medalha “${medalTitle}” conquistada!` : `Recompensa: medalha “${medalTitle}” no seu perfil.`),
          ),
        ),
      ),
    ));
  };
  draw();
  const id = setInterval(draw, 60000);
  return () => clearInterval(id);
}
