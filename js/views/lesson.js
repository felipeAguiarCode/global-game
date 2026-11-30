// Motor da sessão: lição, revisão da unidade ou prática.

import { CONFIG } from '../config.js';
import { getState } from '../store.js';
import { buildNodeSession, buildPracticeSession, getNode } from '../content.js';
import { checkExercise } from '../core/generator.js';
import { spendHeart, recordWrong, completeSession, buyRefill, canRefill, recentKeys, rememberSeen } from '../game.js';
import { EXERCISES } from '../exercises/index.js';
import { h, raw, formatTime } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede, preloadPoses } from '../ui/dede.js';
import { openModal, confirmModal, isModalOpen } from '../ui/modal.js';
import { sfx } from '../ui/sfx.js';
import { speak, hasVoice, stopSpeaking } from '../ui/speech.js';
import { confetti } from '../ui/confetti.js';
import { navigate } from '../router.js';
import { weekStrip } from './chrome.js';
import { maybePromo } from '../ui/promo.js';

// Toda atividade tem a Teacher Dede em cena: personagem + balão de fala.
// mc, wordbank e type já trazem o enunciado no balão; os demais ganham a dica
// do exercício (lacuna/sequência) ou uma fala de incentivo.
const SCENE_LINES = {
  emoji: ['Procure a figura certa! 👀', 'Qual figura combina com a palavra?'],
  match: ['Combine os pares! 🎮', 'Ligue cada palavra à sua tradução!'],
  listen: ['Escute com atenção… 🤫', 'Ouvidos atentos! Dá para ouvir devagar também 🐢'],
  sequence: ['Qual vem depois? 🤔', 'Descubra o padrão!'],
  fill: ['Qual palavra completa a frase? ✍️'],
};
const PROMPT_KEY = { mc: 'mc', wordbank: 'wordbank', type: 'type' };
const pickLine = (list) => list[Math.floor(Math.random() * list.length)];

function sceneLine(ex) {
  if (ex.type === 'fill' && ex.hint) return `“${ex.hint}”`;
  if (ex.type === 'sequence' && ex.hint) return `Dica: ${ex.hint}`;
  return pickLine(SCENE_LINES[ex.type] ?? ['Vamos lá!']);
}

const PRAISE = ['Muito bem!', 'Excelente!', 'Mandou bem!', 'Perfeito!', 'Isso aí!', 'Incrível!', 'Arrasou!'];

/** Anota o que caiu nesta sessão para a próxima de `poolId` sortear outros itens primeiro. */
const remember = (poolId) => (data) => {
  if (data?.exercises?.length) rememberSeen(poolId, data.exercises);
  return data;
};

export function renderLesson(root, { nodeId }) {
  const node = getNode(nodeId);
  if (!node || (node.type !== 'lesson' && node.type !== 'review')) {
    navigate('/learn', { replace: true });
    return null;
  }
  return runSession(root, {
    mode: node.type,
    exitTo: '/learn',
    load: () => buildNodeSession(nodeId, { hasVoice: hasVoice(), recent: recentKeys(nodeId) }).then(remember(nodeId)),
  });
}

export function renderPracticeSession(root) {
  return runSession(root, {
    mode: 'practice',
    exitTo: '/practice',
    load: () => buildPracticeSession(getState(), { hasVoice: hasVoice(), recent: recentKeys('practice') }).then(remember('practice')),
  });
}

function loadingView() {
  return h('div', { class: 'lesson-loading' }, dede('loading'), h('p', null, 'Preparando seus exercícios…'));
}

function noHeartsView(exitTo) {
  const s = getState();
  return h('div', { class: 'lesson-end' },
    dede('noHearts'),
    h('h1', { style: { color: 'var(--red)' } }, 'Você está sem corações'),
    h('p', { class: 'muted' }, 'Pratique para ganhar um coração, recarregue com moedas ou espere a regeneração (1 a cada 15 minutos).'),
    h('div', { class: 'end-extras' },
      h('button', { class: 'btn btn-danger btn-block', disabled: !canRefill(s), onClick: () => { if (buyRefill()) { sfx('heart'); navigate(location.hash.slice(1)); } } },
        `Recarregar · ${CONFIG.PRICES.heartRefill} moedas`),
      h('button', { class: 'btn btn-block', onClick: () => navigate('/practice') }, 'Praticar'),
      h('button', { class: 'btn btn-ghost btn-block', onClick: () => navigate(exitTo) }, 'Voltar'),
    ),
  );
}

function runSession(root, { mode, exitTo, load }) {
  let alive = true;
  const usesHearts = mode !== 'practice';
  root.replaceChildren(h('div', { class: 'lesson' }, h('div'), loadingView(), h('div')));

  if (usesHearts && getState().hearts.count <= 0) {
    root.replaceChildren(h('div', { class: 'lesson' }, h('div'), noHeartsView(exitTo), h('div')));
    return () => { alive = false; };
  }

  let primary = null; // botão acionado pelo Enter
  const onKey = (e) => {
    if (!alive || isModalOpen() || e.isComposing) return;
    const typing = e.target instanceof HTMLElement && e.target.matches('textarea, input');
    if (e.key === 'Enter') {
      if (!primary || primary.disabled || primary.hidden || !primary.isConnected) return;
      e.preventDefault();
      primary.click();
      return;
    }
    if (typing) return;
    session?.onKey(e);
  };
  document.addEventListener('keydown', onKey);

  let session = null;
  load()
    .then((data) => {
      if (!alive) return;
      if (!data || !data.exercises.length) {
        navigate(exitTo, { replace: true });
        return;
      }
      session = startSession(root, data, { mode, exitTo, usesHearts, setPrimary: (b) => (primary = b), isAlive: () => alive });
    })
    .catch((err) => {
      console.error(err);
      if (!alive) return;
      root.replaceChildren(h('div', { class: 'fatal' }, dede('error'), h('h2', null, 'Não consegui carregar a lição'), h('p', { class: 'muted' }, String(err.message ?? err)),
        h('p', null, h('a', { href: `#${exitTo}` }, 'Voltar'))));
    });

  return () => {
    alive = false;
    document.removeEventListener('keydown', onKey);
    stopSpeaking();
  };
}

function startSession(root, data, { mode, exitTo, usesHearts, setPrimary, isAlive }) {
  const S = {
    queue: [...data.exercises],
    total: data.exercises.length,
    done: 0,
    combo: 0,
    maxCombo: 0,
    mistakes: 0,
    correct: 0,
    answered: 0,
    listenCorrect: 0,
    practiced: new Set(),
    retry: new Set(),
    start: Date.now(),
    phase: 'answer',
    api: null,
  };

  // ---------- estrutura ----------
  const closeBtn = h('button', { class: 'icon-btn', 'aria-label': 'Sair', onClick: confirmQuit }, raw(icons.close));
  const fill = h('div', { class: 'bar-fill', style: { width: '0%' } });
  const comboEl = h('span', { class: 'combo', hidden: true });
  const heartsEl = h('div', { class: `hearts-pill${usesHearts ? '' : ' is-practice'}`, 'aria-live': 'polite' });
  const body = h('main', { class: 'lesson-body' });
  const feedback = h('div', { class: 'feedback', hidden: true, 'aria-live': 'assertive' });
  const skipBtn = h('button', { class: 'btn btn-secondary footer-skip', onClick: skip }, 'Pular');
  const mainBtn = h('button', { class: 'btn', onClick: onMain }, 'Verificar');
  const footer = h('footer', { class: 'lesson-footer' }, h('div', { class: 'footer-inner' }, feedback, skipBtn, mainBtn));

  root.replaceChildren(h('div', { class: 'lesson' },
    h('header', { class: 'lesson-top' }, closeBtn, h('div', { class: 'lesson-progress' }, comboEl, h('div', { class: 'bar' }, fill)), heartsEl),
    body,
    footer,
  ));
  setPrimary(mainBtn);

  const ctx = {
    canSpeak: hasVoice(),
    speak: (text, slow = false) => speak(text, { slow }),
    autoSpeak: (text) => setTimeout(() => isAlive() && speak(text), 300),
    sfx,
    onChange: () => updateMain(),
    complete: () => isAlive() && S.phase === 'answer' && answer({ correct: true, note: null }),
  };

  // ---------- render ----------
  function renderHearts(lost = false) {
    if (!usesHearts) {
      heartsEl.replaceChildren(raw(icons.heartInfinite));
      heartsEl.title = 'Prática: sem perder corações';
      return;
    }
    heartsEl.replaceChildren(raw(icons.heart), String(getState().hearts.count));
    heartsEl.classList.remove('is-lost');
    if (lost) {
      void heartsEl.offsetWidth;
      heartsEl.classList.add('is-lost');
    }
  }

  function renderProgress() {
    fill.style.width = `${Math.min(100, (S.done / S.total) * 100)}%`;
    if (S.combo >= 3) {
      comboEl.hidden = false;
      comboEl.textContent = `🔥 ${S.combo} seguidas`;
      comboEl.style.animation = 'none';
      void comboEl.offsetWidth;
      comboEl.style.animation = '';
    } else comboEl.hidden = true;
  }

  /** Troca a Dede da cena (mesmo lugar, nova animação). */
  function setSceneDede(scene, key) {
    const old = S.scene?.querySelector(':scope > .dede');
    if (old) old.replaceWith(dede(scene, { key }));
  }

  function updateMain() {
    if (S.phase !== 'answer') return;
    const ready = !!S.api?.isReady();
    mainBtn.disabled = !ready;
    // a Dede reage enquanto você responde: pensativa com resposta, normal sem
    if (ready !== S.ready) {
      S.ready = ready;
      if (ready) setSceneDede('pondering');
      else setSceneDede(S.base.scene, S.base.key);
    }
  }

  function showExercise() {
    const ex = S.queue[0];
    S.phase = 'answer';
    body.replaceChildren();
    body.classList.remove('is-enter');
    void body.offsetWidth;
    body.classList.add('is-enter');
    const head = h('div', { class: 'ex-head' },
      h('div', null,
        S.retry.has(ex.id) ? h('p', { class: 'retry-tag' }, '↻ Erro anterior') : null,
        h('h1', { class: 'ex-title' }, ex.instruction),
      ),
    );
    body.append(head);
    const area = h('div', { class: 'ex-area' });
    body.append(area);
    S.ready = false;
    S.api = EXERCISES[ex.type](area, ex, ctx);
    // a Dede sempre em cena: exercício sem balão próprio ganha um
    if (!area.querySelector('.speech')) {
      area.prepend(h('div', { class: 'speech ex-speech' },
        dede('coach', { key: ex.type }),
        h('div', { class: 'speech-bubble' }, sceneLine(ex)),
      ));
      S.base = { scene: 'coach', key: ex.type };
    } else {
      S.base = { scene: 'prompt', key: PROMPT_KEY[ex.type] ?? 'default' };
    }
    S.scene = area.querySelector('.speech');

    footer.className = 'lesson-footer';
    feedback.hidden = true;
    skipBtn.hidden = !!S.api.auto;
    skipBtn.textContent = ex.type === 'listen' ? 'Não posso ouvir agora' : 'Pular';
    mainBtn.hidden = !!S.api.auto;
    mainBtn.className = 'btn';
    mainBtn.textContent = 'Verificar';
    updateMain();
  }

  // ---------- respostas ----------
  function onMain() {
    if (S.phase === 'answer') {
      if (!S.api?.isReady()) return;
      answer(checkExercise(S.queue[0], S.api.getAnswer()));
    } else next();
  }

  function skip() {
    if (S.phase !== 'answer') return;
    const ex = S.queue[0];
    if (ex.type === 'listen') {
      // sem penalidade: remove os exercícios de escuta desta sessão
      const before = S.queue.length;
      S.queue = S.queue.filter((e) => e.type !== 'listen');
      S.total -= before - S.queue.length;
      if (!S.queue.length) return finish();
      renderProgress();
      return showExercise();
    }
    answer({ correct: false, note: null }, { skipped: true });
  }

  function answer(res, { skipped = false } = {}) {
    const ex = S.queue[0];
    S.phase = 'feedback';
    S.answered++;
    let lost = false;
    if (res.correct) {
      S.correct++;
      S.done++;
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (ex.type === 'listen') S.listenCorrect++;
      if (mode === 'practice') ex.keys.forEach((k) => S.practiced.add(k));
      sfx('correct');
    } else {
      S.mistakes++;
      S.combo = 0;
      S.retry.add(ex.id);
      S.queue.push(ex);
      recordWrong(ex.keys[0]);
      sfx('wrong');
      if (usesHearts) {
        spendHeart();
        lost = true;
      }
    }
    S.api.reveal(res);
    // reação da Dede na própria cena
    setSceneDede(res.correct ? (res.note ? 'almost' : S.combo >= 5 ? 'combo' : 'correct') : skipped ? 'skipped' : 'wrong');
    renderHearts(lost);
    renderProgress();
    showFeedback(ex, res, skipped);
  }

  function showFeedback(ex, res, skipped) {
    footer.className = `lesson-footer ${res.correct ? 'is-correct' : 'is-wrong'}`;
    const lines = [];
    if (res.correct) {
      lines.push(h('div', { class: 'feedback-title' }, PRAISE[Math.floor(Math.random() * PRAISE.length)]));
      if (res.note === 'accent') lines.push(h('div', { class: 'feedback-note' }, 'Atenção aos acentos: ', h('b', null, ex.solution)));
      if (res.note === 'typo') lines.push(h('div', { class: 'feedback-note' }, 'Atenção ao erro de digitação: ', h('b', null, ex.solution)));
    } else {
      lines.push(h('div', { class: 'feedback-title' }, skipped ? 'Pulou essa! Resposta correta:' : 'Resposta correta:'));
      lines.push(h('div', { class: 'feedback-text' }, ex.solution));
    }
    if (ex.type === 'listen' && ex.hint) lines.push(h('div', { class: 'feedback-note' }, 'Tradução: ', ex.hint));
    feedback.replaceChildren(h('div', { class: 'feedback-icon' }, raw(res.correct ? icons.check : icons.close)), h('div', null, lines));
    feedback.hidden = false;
    skipBtn.hidden = true;
    mainBtn.hidden = false;
    mainBtn.disabled = false;
    mainBtn.textContent = 'Continuar';
    mainBtn.className = `btn ${res.correct ? 'btn-success' : 'btn-danger'}`;
    mainBtn.focus({ preventScroll: true });
  }

  function next() {
    S.queue.shift();
    if (usesHearts && getState().hearts.count <= 0) return outOfHearts();
    if (!S.queue.length) return finish();
    showExercise();
  }

  function outOfHearts() {
    const s = getState();
    openModal({
      title: 'Você ficou sem corações!',
      mood: 'noHearts',
      body: 'Recarregue para continuar esta lição. Se sair agora, o progresso dela será perdido.',
      dismissable: false,
      actions: [
        { label: `Recarregar · ${CONFIG.PRICES.heartRefill} moedas`, variant: 'btn-danger', disabled: !canRefill(s), onClick: () => {
          buyRefill();
          sfx('heart');
          renderHearts();
          if (!S.queue.length) finish();
          else showExercise();
        } },
        { label: 'Sair da lição', variant: 'btn-ghost', onClick: () => navigate(exitTo) },
      ],
    });
  }

  async function confirmQuit() {
    const ok = await confirmModal({
      title: 'Quer mesmo sair?',
      body: mode === 'practice' ? 'Você vai perder o progresso desta prática.' : 'Você vai perder o progresso desta lição.',
      confirmLabel: 'Sair',
      cancelLabel: 'Continuar aprendendo',
      danger: true,
      mood: 'quit',
    });
    if (ok) navigate(exitTo);
  }

  // ---------- fim ----------
  function finish() {
    S.phase = 'done';
    const durationMs = Date.now() - S.start;
    const result = completeSession({
      mode,
      nodeId: data.node?.id ?? null,
      mistakes: S.mistakes,
      correct: S.correct,
      answered: S.answered,
      maxCombo: S.maxCombo,
      listenCorrect: S.listenCorrect,
      wordKeys: data.wordKeys,
      practicedKeys: [...S.practiced],
      durationMs,
    });
    sfx('complete');
    confetti();
    renderEnd(result, durationMs);
  }

  function endFrame(content, onContinue, label = 'Continuar') {
    const btn = h('button', { class: 'btn', onClick: onContinue }, label);
    root.replaceChildren(h('div', { class: 'lesson' },
      h('div'),
      content,
      h('footer', { class: 'lesson-footer' }, h('div', { class: 'footer-inner', style: { justifyContent: 'flex-end' } }, btn)),
    ));
    setPrimary(btn);
    btn.focus({ preventScroll: true });
  }

  function renderEnd(result, durationMs) {
    const accuracy = S.answered ? Math.round((S.correct / S.answered) * 100) : 100;
    const title = mode === 'practice' ? 'Prática concluída!' : result.perfect ? (mode === 'review' ? 'Revisão perfeita!' : 'Lição perfeita!') : mode === 'review' ? 'Unidade revisada!' : 'Lição concluída!';
    const subtitle = mode === 'practice'
      ? (data.focusCount ? `Você revisou ${data.focusCount} ${data.focusCount === 1 ? 'item que tinha errado' : 'itens que tinha errado'}.` : 'Cada revisão deixa o inglês mais firme.')
      : result.perfect ? `Nenhum erro! +${CONFIG.XP.perfectBonus} XP de bônus.` : 'Cada lição te deixa mais perto da fluência.';

    const stat = (label, color, icon, value) =>
      h('div', { class: 'end-stat', style: { '--c': color } }, h('div', { class: 'end-stat-label' }, label), h('div', { class: 'end-stat-value' }, raw(icon), value));

    const extras = [];
    if (result.coins) extras.push(h('div', { class: 'end-extra' }, h('span', null, 'Moedas ganhas'), h('span', { class: 'reward' }, `+${result.coins}`, raw(icons.coin))));
    if (result.heartGained) extras.push(h('div', { class: 'end-extra' }, h('span', null, 'Coração recuperado'), h('span', { style: { color: 'var(--red)', fontWeight: 900 } }, '+1 ❤️')));
    for (const q of result.quests) extras.push(h('div', { class: 'end-extra' }, h('span', null, `🎯 Quest: ${q.title}`), h('span', { class: 'reward' }, `+${q.reward}`, raw(icons.coin))));
    if (result.medal) extras.push(h('div', { class: 'end-extra' }, h('span', null, `🏅 Medalha: ${result.medal.title}`), h('span', null, '✨')));

    endFrame(
      h('div', { class: 'lesson-end' },
        dede(mode === 'practice' ? 'endPractice' : result.perfect ? 'endPerfect' : 'endLesson'),
        h('h1', null, title),
        h('p', { class: 'muted', style: { fontWeight: 700 } }, subtitle),
        h('div', { class: 'end-stats' },
          stat('Total de XP', 'var(--accent)', icons.bolt, result.xp),
          stat('Precisão', 'var(--green)', icons.target, `${accuracy}%`),
          stat('Tempo', 'var(--blue)', icons.clock, formatTime(durationMs)),
        ),
        extras.length ? h('div', { class: 'end-extras' }, extras) : null,
      ),
      () => (result.streakIncreased ? renderStreak(result) : leave(result)),
    );
  }

  // sai da tela final e, de tempos em tempos, convida para o English 4 Tech
  function leave(result, trigger = mode) {
    navigate(exitTo);
    maybePromo(trigger, { streak: result.streak });
  }

  function renderStreak(result) {
    sfx('chest');
    endFrame(
      h('div', { class: 'lesson-end' },
        dede('streak'),
        h('div', { class: 'streak-big' }, h('span', { class: 'streak-big-flame', style: { color: 'var(--orange)' } }, raw(icons.flame)), result.streak),
        h('h1', { style: { color: 'var(--orange)' } }, result.streak === 1 ? 'dia de streak!' : 'dias de streak!'),
        h('p', { class: 'muted', style: { fontWeight: 700 } }, result.streak === 1 ? 'Você bateu sua meta de hoje. Volte amanhã para aumentar o streak!' : 'Meta do dia batida. Continue assim!'),
        weekStrip(getState()),
      ),
      () => leave(result, 'streak'),
    );
  }

  preloadPoses(['coach', 'prompt', 'pondering', 'correct', 'combo', 'almost', 'wrong', 'skipped', 'noHearts', 'quit', 'endLesson', 'endPerfect', 'endPractice', 'streak']);
  renderHearts();
  renderProgress();
  showExercise();

  // gancho para testes automatizados (ativado só com localStorage 'dede:debug' = '1')
  try {
    if (localStorage.getItem('dede:debug') === '1') window.__dede = { exercise: () => S.queue[0], phase: () => S.phase };
  } catch {
    /* sem localStorage */
  }

  return {
    onKey(e) {
      if (S.phase !== 'answer' || !S.api) return;
      if (S.api.onKey?.(e)) e.preventDefault();
    },
  };
}
