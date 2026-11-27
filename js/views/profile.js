import { CONFIG } from '../config.js';
import { getState, subscribe, exportState, importState, resetState } from '../store.js';
import { setDailyGoal, updateProfile, setMutedSetting } from '../game.js';
import { dayKey, monthKey, lastNDays, weekday, daysInMonth } from '../core/dates.js';
import { h, MONTHS, WEEKDAYS, WEEKDAYS_SHORT } from '../ui/dom.js';
import { openModal, confirmModal } from '../ui/modal.js';
import { dede } from '../ui/dede.js';
import { toast } from '../ui/toast.js';
import { navigate } from '../router.js';

function statBox(icon, value, label) {
  return h('div', { class: 'stat-box' }, h('span', { class: 'stat-box-icon' }, icon), h('div', null, h('strong', null, value), h('span', null, label)));
}

function xpChart(s) {
  const today = dayKey();
  const days = lastNDays(today, 7);
  const values = days.map((d) => s.xp.byDay[d] ?? 0);
  const goal = s.profile.dailyGoal;
  const max = Math.max(goal, ...values) * 1.15;
  return h('div', { class: 'card' },
    h('div', { class: 'xp-chart', role: 'img', 'aria-label': `XP dos últimos 7 dias: ${values.join(', ')}` },
      days.map((d, i) => {
        const v = values[i];
        return h('div', { class: `xp-bar${d === today ? ' is-today' : ''}` },
          h('div', { class: `xp-bar-col${v === 0 ? ' is-empty' : v >= goal ? ' is-hit' : ''}`, style: { height: `${Math.max(3, (v / max) * 100)}%` } },
            v ? h('span', { class: 'xp-bar-value' }, v) : null),
          d === today ? 'hoje' : WEEKDAYS[weekday(d)],
        );
      }),
    ),
    h('div', { class: 'cal-legend' },
      h('span', null, h('i', { style: { background: 'var(--accent)' } }), `meta batida (${goal} XP)`),
      h('span', null, h('i', { style: { background: 'var(--accent-line)' } }), 'abaixo da meta'),
    ),
  );
}

function calendar(s) {
  const now = Date.now();
  const month = monthKey(now);
  const today = dayKey(now);
  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const hit = new Set(s.streak.goalDays);
  const frozen = new Set(s.streak.frozenDays);
  const cells = [];
  for (let i = 0; i < weekday(first); i++) cells.push(h('span'));
  for (let d = 1; d <= daysInMonth(month); d++) {
    const key = `${month}-${String(d).padStart(2, '0')}`;
    const cls = hit.has(key) ? ' is-hit' : frozen.has(key) ? ' is-frozen' : '';
    cells.push(h('span', { class: `cal-day${cls}${key === today ? ' is-today' : ''}` }, d));
  }
  return h('div', { class: 'card' },
    h('div', { class: 'card-title' }, `${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)} de ${y}`),
    h('div', { class: 'calendar' }, WEEKDAYS_SHORT.map((w) => h('span', { class: 'cal-head' }, w)), cells),
    h('div', { class: 'cal-legend' },
      h('span', null, h('i', { style: { background: 'var(--orange)' } }), 'meta batida'),
      h('span', null, h('i', { style: { background: 'var(--blue)' } }), 'streak freeze'),
    ),
  );
}

function editProfile() {
  const s = getState();
  let avatar = s.profile.avatar;
  const input = h('input', { class: 'input', value: s.profile.name, maxlength: '20', 'aria-label': 'Seu nome' });
  const grid = h('div', { class: 'avatar-grid', style: { marginTop: '14px' } });
  const paint = () => grid.replaceChildren(...CONFIG.AVATARS.map((a) =>
    h('button', { class: `avatar-choice${a === avatar ? ' is-selected' : ''}`, 'aria-label': `Avatar ${a}`, onClick: () => { avatar = a; paint(); } }, a)));
  paint();
  openModal({
    title: 'Editar perfil',
    body: h('div', { style: { textAlign: 'left' } }, input, grid),
    actions: [
      { label: 'Salvar', onClick: () => updateProfile({ name: input.value.trim() || s.profile.name, avatar }) },
      { label: 'Cancelar', variant: 'btn-ghost' },
    ],
  });
  setTimeout(() => input.focus(), 50);
}

function download() {
  const blob = new Blob([exportState()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: `teacher-dede-progresso-${dayKey()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Backup exportado!', { icon: '💾' });
}

function upload() {
  const input = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    const ok = await confirmModal({ title: 'Importar backup?', body: 'O progresso atual deste navegador será substituído pelo do arquivo.', confirmLabel: 'Importar' });
    if (!ok) return;
    const text = await file.text();
    if (importState(text)) {
      toast('Progresso importado!', { icon: '✅' });
      navigate('/learn');
    } else {
      openModal({ title: 'Arquivo inválido', body: 'Esse arquivo não parece um backup da Teacher Dede.', mood: 'invalid', actions: [{ label: 'Ok' }] });
    }
  });
  document.body.append(input);
  input.click();
}

async function reset() {
  const ok = await confirmModal({
    title: 'Apagar todo o progresso?',
    body: 'XP, streak, moedas e lições concluídas serão apagados deste navegador. Exporte um backup antes se quiser guardar.',
    confirmLabel: 'Apagar tudo',
    danger: true,
    mood: 'reset',
  });
  if (!ok) return;
  resetState();
  navigate('/onboarding');
}

export function renderProfile(root) {
  const draw = () => {
    const s = getState();
    if (!s) return;
    const since = new Date(s.profile.createdAt);
    const accuracy = s.stats.answered ? Math.round((s.stats.correct / s.stats.answered) * 100) : 0;

    root.replaceChildren(h('div', { class: 'page' },
      h('div', { class: 'profile-head' },
        h('div', { class: 'profile-avatar', 'aria-hidden': 'true' }, s.profile.avatar),
        h('div', { style: { flex: '1', minWidth: '0' } },
          h('h1', null, s.profile.name),
          h('p', { class: 'muted', style: { fontWeight: 700 } }, `Aprendendo inglês desde ${MONTHS[since.getMonth()]} de ${since.getFullYear()}`),
        ),
        h('button', { class: 'btn btn-secondary btn-sm', onClick: editProfile }, 'Editar'),
      ),

      h('div', { class: 'records-head' },
        h('h2', { class: 'section-title', style: { margin: 0 } }, 'Recordes pessoais'),
        h('div', { class: 'profile-dede' }, dede('profile', { pop: false })),
      ),
      h('div', { class: 'stat-grid' },
        statBox('🔥', s.streak.current, 'streak atual'),
        statBox('🏆', s.streak.best, 'maior streak'),
        statBox('⚡', s.xp.total, 'XP total'),
        statBox('📘', s.stats.lessons, 'lições feitas'),
        statBox('🎯', `${accuracy}%`, 'precisão'),
        statBox('📖', s.stats.wordsLearned.length, 'palavras aprendidas'),
      ),

      h('h2', { class: 'section-title' }, 'XP nos últimos 7 dias'),
      xpChart(s),

      h('h2', { class: 'section-title' }, 'Calendário de streak'),
      calendar(s),

      h('h2', { class: 'section-title' }, 'Medalhas'),
      h('div', { class: 'card' },
        s.medals.length
          ? h('div', { class: 'medals' }, s.medals.map((m) => h('div', { class: 'medal' }, h('div', { class: 'medal-disc' }, '🏅'), m.title)))
          : h('p', { class: 'muted', style: { fontWeight: 700 } }, `Complete ${CONFIG.MONTHLY_TARGET} quests diárias em um mês para ganhar sua primeira medalha.`),
      ),

      h('h2', { class: 'section-title' }, 'Meta diária'),
      h('div', { class: 'goal-options' },
        CONFIG.DAILY_GOALS.map((g) =>
          h('button', { class: `choice${g.xp === s.profile.dailyGoal ? ' is-selected' : ''}`, 'aria-pressed': String(g.xp === s.profile.dailyGoal), onClick: () => { setDailyGoal(g.xp); toast(`Meta: ${g.xp} XP por dia`, { icon: '🎯' }); } },
            h('span', null, g.label), h('small', null, `${g.xp} XP/dia`)),
        ),
      ),

      h('h2', { class: 'section-title' }, 'Preferências'),
      h('div', { class: 'card' },
        h('div', { class: 'row' },
          h('span', { style: { fontWeight: 800 } }, 'Efeitos sonoros'),
          h('button', { class: 'switch', role: 'switch', 'aria-checked': String(!s.settings.muted), 'aria-label': 'Efeitos sonoros', onClick: () => setMutedSetting(!s.settings.muted) }),
        ),
        h('div', { class: 'row' },
          h('span', { style: { fontWeight: 800 } }, 'Animações da Teacher Dede'),
          h('a', { class: 'btn btn-secondary btn-sm', href: '#/dede' }, 'Ver galeria'),
        ),
      ),

      h('h2', { class: 'section-title' }, 'Seus dados'),
      h('div', { class: 'card' },
        h('p', { class: 'muted', style: { fontWeight: 700, marginBottom: '14px' } }, 'O progresso fica salvo só neste navegador. Exporte um backup para não perder ou para continuar em outro aparelho.'),
        h('div', { class: 'data-actions' },
          h('button', { class: 'btn btn-secondary', onClick: download }, 'Exportar'),
          h('button', { class: 'btn btn-secondary', onClick: upload }, 'Importar'),
          h('button', { class: 'btn btn-danger', onClick: reset }, 'Resetar'),
        ),
      ),
    ));
  };
  draw();
  return subscribe(draw);
}
