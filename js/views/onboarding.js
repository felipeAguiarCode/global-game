import { CONFIG } from '../config.js';
import { startProfile, importState } from '../store.js';
import { h, raw } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede, preloadPoses } from '../ui/dede.js';
import { openModal } from '../ui/modal.js';
import { hasVoice } from '../ui/speech.js';
import { sfx } from '../ui/sfx.js';
import { navigate } from '../router.js';

// reação da Dede para cada avatar: [variante da cena 'avatar', fala]
const AVATAR_REACTIONS = {
  '🦊': ['fox', 'Uma raposa! Esperta como você. 🦊'],
  '🐼': ['panda', 'Panda! Calma e constante, um pouquinho por dia. 🐼'],
  '🐨': ['koala', 'Coala! Bora no seu ritmo, sem pressa. 🐨'],
  '🐸': ['frog', 'Sapo! Vamos pular de lição em lição! 🐸'],
  '🐯': ['tiger', 'Tigre! Foco total e garra no inglês! 🐯'],
  '🐙': ['octopus', 'Polvo! Oito braços para aprender mais! 🐙'],
  '🦁': ['lion', 'Leão! Majestade do inglês! 🦁'],
  '🐧': ['penguin', 'Pinguim! Nem o frio vai quebrar seu streak! 🐧'],
};

export function renderOnboarding(root) {
  const data = { name: '', avatar: CONFIG.AVATARS[0], dailyGoal: CONFIG.DEFAULT_GOAL };
  let step = 0;
  let primary = null;

  const onKey = (e) => {
    if (e.key === 'Enter' && primary && !primary.disabled) {
      e.preventDefault();
      primary.click();
    }
  };
  document.addEventListener('keydown', onKey);

  function frame({ body, center = false, button, extra = null }) {
    primary = button;
    const back = h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onClick: () => go(step - 1) }, raw(icons.back));
    root.replaceChildren(h('div', { class: 'onboarding' },
      h('div', { class: 'onb-top' },
        step > 0 ? back : h('span', { style: { width: '40px' } }),
        h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: `${(step / 3) * 100}%` } })),
      ),
      h('div', { class: `onb-body onb-step-${step}${center ? ' is-center' : ''}` }, body),
      h('div', { class: 'onb-foot' }, h('div', { class: 'onb-foot-inner' }, button, extra)),
    ));
  }

  function go(n) {
    step = Math.max(0, n);
    sfx('tap');
    [welcome, askName, askAvatar, askGoal][step]();
  }

  function welcome() {
    frame({
      center: true,
      body: [
        dede('welcome', { className: 'is-big' }),
        h('h1', null, 'Hi! Eu sou a Teacher Dede, do DIO Global.'),
        h('p', { class: 'lead' }, 'Bem-vindo ao Global Adventures! Vou te ajudar com o inglês do dia a dia de dev: dailies, reuniões, bugs e deploys. Bora começar?'),
      ],
      button: h('button', { class: 'btn btn-block', onClick: () => go(1) }, 'Começar'),
      extra: h('button', { class: 'btn btn-ghost btn-block', onClick: importBackup }, 'Já tenho um backup'),
    });
  }

  function askName() {
    const btn = h('button', { class: 'btn btn-block', disabled: !data.name.trim(), onClick: () => go(2) }, 'Continuar');
    const input = h('input', { class: 'input', placeholder: 'Seu nome', maxlength: '20', value: data.name, autocomplete: 'given-name', 'aria-label': 'Seu nome' });
    input.addEventListener('input', () => {
      data.name = input.value;
      btn.disabled = !data.name.trim();
    });
    frame({
      body: [h('div', { class: 'speech' }, dede('askName'), h('div', { class: 'speech-bubble' }, 'Antes de tudo: como você se chama?')), input],
      button: btn,
    });
    setTimeout(() => input.focus(), 50);
  }

  function askAvatar() {
    const grid = h('div', { class: 'avatar-grid' });
    const holder = h('span', { class: 'avatar-dede' }, dede('askAvatar'));
    const bubble = h('div', { class: 'speech-bubble', 'aria-live': 'polite' }, `Nice to meet you, ${data.name.trim()}! Escolha seu avatar.`);
    // cada bicho escolhido = uma reação diferente da Dede
    const react = (a) => {
      const [key, line] = AVATAR_REACTIONS[a] ?? [];
      if (!key) return;
      holder.replaceChildren(dede('avatar', { key, enter: 'twirl' }));
      bubble.textContent = line;
    };
    const paint = () => grid.replaceChildren(...CONFIG.AVATARS.map((a) =>
      h('button', { class: `avatar-choice${a === data.avatar ? ' is-selected' : ''}`, 'aria-label': `Avatar ${a}`, 'aria-pressed': String(a === data.avatar), onClick: () => { data.avatar = a; sfx('tap'); paint(); react(a); } }, a)));
    paint();
    frame({
      body: [h('div', { class: 'speech' }, holder, bubble), grid],
      button: h('button', { class: 'btn btn-block', onClick: () => go(3) }, 'Continuar'),
    });
  }

  function askGoal() {
    const list = h('div', { class: 'choice-grid goal-grid' });
    const paint = () => list.replaceChildren(...CONFIG.DAILY_GOALS.map((g) =>
      h('button', { class: `choice${g.xp === data.dailyGoal ? ' is-selected' : ''}`, 'aria-pressed': String(g.xp === data.dailyGoal), onClick: () => { data.dailyGoal = g.xp; sfx('tap'); paint(); } },
        h('span', null, g.label, h('small', null, g.desc)),
        h('span', null, `${g.xp} XP/dia`),
      )));
    paint();
    frame({
      body: [
        h('div', { class: 'speech' }, dede('askGoal'), h('div', { class: 'speech-bubble' }, 'Quanto tempo por dia você quer estudar comigo?')),
        list,
        h('p', { class: 'muted onb-goal-note', style: { fontWeight: 700 } }, 'Bater a meta todo dia mantém seu streak 🔥. Dá para mudar depois no Perfil.'),
      ],
      button: h('button', { class: 'btn btn-block', onClick: finish }, 'Vamos lá!'),
    });
  }

  function finish() {
    startProfile({ name: data.name.trim().slice(0, 20), avatar: data.avatar, dailyGoal: data.dailyGoal }, Date.now(), { hasVoice: hasVoice() });
    sfx('complete');
    navigate('/home');
  }

  function importBackup() {
    const input = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      if (importState(await file.text())) navigate('/home');
      else openModal({ title: 'Arquivo inválido', body: 'Esse arquivo não parece um backup da Teacher Dede.', mood: 'invalid', actions: [{ label: 'Ok' }] });
    });
    document.body.append(input);
    input.click();
  }

  preloadPoses(['askName', 'askAvatar', 'avatar', 'askGoal']);
  welcome();
  return () => document.removeEventListener('keydown', onKey);
}
