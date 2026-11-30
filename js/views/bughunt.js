// Mini-game Bug Hunt: um "code review" de inglês. Cada frase tem uma palavra
// errada. Toque no bug antes do tempo acabar, escolha a correção e veja a
// explicação da Dede. Quanto mais rápido achar, maior o multiplicador.

import { loadBugPack } from '../content.js';
import { BUG_LEVELS, BUG_LIVES, speedZone, linePoints, bugXp, buildBugDeck } from '../core/bughunt.js';
import { RUSH_ZONES } from '../core/rush.js';
import { completeSession, recordBugScore, bugBest, recentKeys, rememberSeen } from '../game.js';
import { h, raw, formatTime } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede, preloadPoses } from '../ui/dede.js';
import { sfx } from '../ui/sfx.js';
import { confetti } from '../ui/confetti.js';
import { confirmModal, isModalOpen } from '../ui/modal.js';
import { navigate } from '../router.js';
import { maybePromo } from '../ui/promo.js';

const PREFS_KEY = 'ga:bughunt';
const SEEN_ID = 'bughunt';
const SCENES = ['bugMenu', 'bugHunt', 'bugFound', 'bugFixed', 'bugWrong', 'bugTimeout', 'bugCombo', 'bugDanger', 'bugWin', 'bugLose'];

function readPrefs() {
  try {
    return { level: 'easy', theme: 'all', ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return { level: 'easy', theme: 'all' };
  }
}

function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* sem localStorage: só nesta visita */
  }
}

/** Linha de diff: o bug riscado (−) ou a correção destacada (+). */
function diffLine(item, kind) {
  const word = kind === 'del' ? item.bug : item.fix;
  return h('div', { class: `bug-diff-line is-${kind}`, lang: 'en' },
    h('span', { class: 'bug-diff-sign', 'aria-hidden': 'true' }, kind === 'del' ? '−' : '+'),
    h('span', null, item.tokens.map((t, i) => [
      i ? ' ' : '',
      i === item.bugIndex ? [t.pre, h('mark', null, word), t.post] : t.raw,
    ])),
  );
}

export function renderBugHunt(root) {
  let teardown = null;
  const prefs = readPrefs();
  preloadPoses(SCENES);

  const close = () => navigate('/practice');

  function menu() {
    teardown?.();
    teardown = null;
    const levels = h('div', { class: 'rush-levels' });
    const paintLevels = () => levels.replaceChildren(...Object.entries(BUG_LEVELS).map(([id, l]) =>
      h('button', {
        class: `choice rush-level${prefs.level === id ? ' is-selected' : ''}`,
        'aria-pressed': String(prefs.level === id),
        onClick: () => { prefs.level = id; savePrefs(prefs); sfx('tap'); paintLevels(); },
      },
        h('span', { class: 'rush-level-name' }, l.label),
        h('small', null, `${l.desc} ${l.rounds} frases.`),
        h('small', { class: 'rush-best' }, `Recorde: ${bugBest(id)} pts`),
      )));
    paintLevels();

    const themes = h('div', { class: 'rush-dirs rush-themes', role: 'group', 'aria-label': 'Tema dos bugs' });
    let themeList = [['all', 'Tudo']];
    const paintThemes = () => themes.replaceChildren(...themeList.map(([id, label]) =>
      h('button', { class: `rush-dir${prefs.theme === id ? ' is-selected' : ''}`, 'aria-pressed': String(prefs.theme === id), onClick: () => { prefs.theme = id; savePrefs(prefs); sfx('tap'); paintThemes(); } }, label)));
    paintThemes();
    loadBugPack().then((pack) => {
      themeList = [['all', 'Tudo'], ...Object.entries(pack.categories ?? {})];
      if (!themeList.some(([id]) => id === prefs.theme)) prefs.theme = 'all';
      paintThemes();
    }).catch(() => { /* sem pacote: só "Tudo" */ });

    root.replaceChildren(h('div', { class: 'rush bug rush--menu' },
      h('header', { class: 'rush-top' }, h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onClick: close }, raw(icons.close)), h('span', { class: 'rush-brand' }, 'Bug Hunt')),
      h('main', { class: 'rush-menu' },
        h('div', { class: 'speech' }, dede('bugMenu'),
          h('div', { class: 'speech-bubble' }, 'Code review de inglês! Cada frase tem uma palavra errada. Ache o bug, escolha a correção e aprenda o porquê.')),
        h('div', { class: 'rush-legend' },
          RUSH_ZONES.map((z, i) => h('span', { class: `rush-chip is-${z.id}` }, `${['Rápido', 'No tempo', 'No limite'][i]} ${z.label}`)),
          h('span', { class: 'rush-chip' }, `❤️ ${BUG_LIVES} vidas`),
        ),
        h('h2', { class: 'rush-h2' }, 'Dificuldade'),
        levels,
        h('h2', { class: 'rush-h2' }, 'Tema'),
        themes,
      ),
      h('footer', { class: 'rush-foot' }, h('button', { class: 'btn btn-block', onClick: () => start() }, 'Começar o review')),
    ));
  }

  async function start() {
    teardown?.();
    root.replaceChildren(h('div', { class: 'rush bug' }, h('div', { class: 'lesson-loading' }, dede('loading'), h('p', null, 'Abrindo o pull request…'))));
    let pack;
    try {
      pack = await loadBugPack();
    } catch (err) {
      console.error(err);
      return menu();
    }
    const level = BUG_LEVELS[prefs.level] ?? BUG_LEVELS.easy;
    const deck = buildBugDeck(pack.items, level.rounds, { theme: prefs.theme, recent: recentKeys(SEEN_ID) });
    if (!deck.length) return menu();
    rememberSeen(SEEN_ID, deck.map((it) => ({ keys: [it.key] })));
    teardown = play(deck, level, prefs, pack.categories ?? {});
  }

  function play(deck, level, opts, categories) {
    const G = {
      round: -1, phase: 'count', item: null, elapsed: 0, zone: 2,
      score: 0, combo: 0, maxCombo: 0, lives: BUG_LIVES,
      fixed: 0, hits: [0, 0, 0], wrongTaps: 0, wrongFixes: 0, timeouts: 0,
      review: [], last: 0, ended: false, started: Date.now(), lineMistake: false,
    };

    // ---------- estrutura ----------
    const scoreEl = h('strong', null, '0');
    const comboEl = h('span', { class: 'rush-combo' });
    const livesEl = h('span', { class: 'rush-lives', 'aria-label': 'vidas' });
    const leftEl = h('span', { class: 'rush-left' });
    const dedeBox = h('div', { class: 'rush-dede' }, dede('bugHunt'));
    const fileEl = h('span', { class: 'bug-file' });
    const catEl = h('span', { class: 'bug-cat' });
    const timerFill = h('i');
    const timer = h('div', { class: 'bug-timer', 'aria-hidden': 'true' }, timerFill);
    const lineEl = h('div', { class: 'bug-line', lang: 'en', role: 'group', 'aria-label': 'Frase para revisar: toque na palavra errada' });
    const hintEl = h('p', { class: 'bug-hint' });
    const panel = h('div', { class: 'bug-panel', 'aria-live': 'polite' });
    const card = h('section', { class: 'bug-card' },
      h('div', { class: 'bug-card-head' }, h('span', { class: 'bug-dot', 'aria-hidden': 'true' }), fileEl, catEl),
      timer,
      h('div', { class: 'bug-code' }, lineEl, hintEl),
      panel,
    );
    const countdown = h('div', { class: 'rush-countdown' });
    const nextBtn = h('button', { class: 'btn btn-block', hidden: true, onClick: () => next() }, 'Próxima frase');

    root.replaceChildren(h('div', { class: 'rush bug bug--play' },
      h('header', { class: 'rush-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'Sair do jogo', onClick: quit }, raw(icons.close)),
        h('div', { class: 'rush-hud' }, h('span', { class: 'rush-score' }, scoreEl, ' pts'), comboEl, leftEl, livesEl),
      ),
      h('main', { class: 'rush-stage' }, dedeBox, h('div', { class: 'rush-field-wrap bug-board' }, card, countdown)),
      h('footer', { class: 'rush-foot' }, nextBtn),
    ));

    function renderHud() {
      scoreEl.textContent = String(G.score);
      comboEl.textContent = G.combo >= 3 ? `🔥 ${G.combo} seguidas` : '';
      livesEl.replaceChildren(...Array.from({ length: BUG_LIVES }, (_, i) => h('span', { class: i < G.lives ? 'is-on' : '' }, '♥')));
      leftEl.textContent = `frase ${Math.max(1, G.round + 1)}/${deck.length}`;
    }

    function react(scene) {
      dedeBox.replaceChildren(dede(scene));
    }

    function shake(el) {
      el.classList.remove('is-shake');
      void el.offsetWidth;
      el.classList.add('is-shake');
    }

    function popup(text, cls) {
      const p = h('div', { class: `rush-pop bug-pop ${cls}` }, text);
      card.append(p);
      setTimeout(() => p.remove(), 900);
    }

    // ---------- rodada ----------
    function next() {
      if (G.ended) return;
      if (G.lives <= 0 || G.round + 1 >= deck.length) return end();
      G.round += 1;
      G.item = deck[G.round];
      G.elapsed = 0;
      G.lineMistake = false;
      G.phase = 'hunt';
      nextBtn.hidden = true;
      fileEl.textContent = `review.md · linha ${G.round + 1}`;
      catEl.textContent = categories[G.item.cat] ?? '';
      timer.dataset.zone = 'green';
      timerFill.style.width = '100%';
      lineEl.replaceChildren(
        h('span', { class: 'bug-gutter', 'aria-hidden': 'true' }, String(G.round + 1)),
        ...G.item.tokens.map((t, i) => h('button', { class: 'bug-token', type: 'button', onClick: () => tap(i) }, t.raw)),
      );
      hintEl.replaceChildren(h('span', { class: 'bug-hint-label' }, 'Quis dizer:'), ' ', G.item.pt);
      panel.replaceChildren(h('p', { class: 'bug-ask' }, '🔍 Toque na palavra errada'));
      react('bugHunt');
      renderHud();
      G.last = performance.now();
    }

    function tokens() {
      return [...lineEl.querySelectorAll('.bug-token')];
    }

    function tap(i) {
      if (G.phase !== 'hunt') return;
      const btn = tokens()[i];
      if (i === G.item.bugIndex) {
        G.zone = speedZone(G.elapsed, level.time);
        G.phase = 'fix';
        btn.classList.add('is-bug');
        tokens().forEach((b) => (b.disabled = true));
        sfx('match');
        react('bugFound');
        showFix();
        return;
      }
      G.wrongTaps += 1;
      G.lineMistake = true;
      G.combo = 0;
      G.lives -= 1;
      btn.classList.add('is-wrong');
      btn.disabled = true;
      sfx('wrong');
      shake(card);
      renderHud();
      if (G.lives <= 0) return reveal('lives');
      react(G.lives === 1 ? 'bugDanger' : 'bugWrong');
    }

    function showFix() {
      const it = G.item;
      const buttons = it.options.map((opt, i) =>
        h('button', { class: 'option', type: 'button', lang: 'en', onClick: () => choose(i) }, h('span', { class: 'option-key' }, i + 1), h('span', null, opt)));
      panel.replaceChildren(
        h('p', { class: 'bug-ask' }, 'Achou! Qual é a correção para ', h('mark', { class: 'bug-mark', lang: 'en' }, it.bug), '?'),
        h('div', { class: 'options options--list bug-options', style: { '--cols': String(buttons.length) } }, buttons),
      );
    }

    function choose(i) {
      if (G.phase !== 'fix') return;
      const it = G.item;
      const buttons = [...panel.querySelectorAll('.option')];
      buttons.forEach((b) => (b.disabled = true));
      const right = it.options.indexOf(it.fix);
      buttons[right].classList.add('is-correct');
      if (i === right) {
        const pts = linePoints(G.zone, G.combo);
        G.score += pts;
        G.combo += 1;
        G.maxCombo = Math.max(G.maxCombo, G.combo);
        G.fixed += 1;
        G.hits[G.zone] += 1;
        sfx(G.zone === 0 ? 'coin' : 'correct');
        popup(`+${pts} ${RUSH_ZONES[G.zone].label}`, `is-${RUSH_ZONES[G.zone].id}`);
        react(G.combo % 5 === 0 ? 'bugCombo' : 'bugFixed');
        if (G.lineMistake) G.review.push(it);
        return review(true);
      }
      buttons[i].classList.add('is-wrong');
      G.wrongFixes += 1;
      G.combo = 0;
      G.lives -= 1;
      sfx('wrong');
      shake(card);
      react(G.lives <= 0 ? 'bugLose' : G.lives === 1 ? 'bugDanger' : 'bugWrong');
      G.review.push(it);
      review(false);
    }

    /** Tempo esgotado ou vidas acabaram antes de achar o bug: mostra a resposta. */
    function reveal(reason) {
      G.phase = 'review';
      const btns = tokens();
      btns.forEach((b) => (b.disabled = true));
      btns[G.item.bugIndex]?.classList.add('is-bug');
      if (reason === 'time') {
        G.timeouts += 1;
        G.combo = 0;
        G.lives -= 1;
        sfx('wrong');
        shake(card);
      }
      react(G.lives <= 0 ? 'bugLose' : reason === 'time' ? 'bugTimeout' : 'bugWrong');
      G.review.push(G.item);
      review(false, reason === 'time' ? '⏰ Acabou o tempo!' : null);
    }

    function review(ok, title = null) {
      G.phase = 'review';
      renderHud();
      const it = G.item;
      panel.replaceChildren(
        h('p', { class: `bug-verdict ${ok ? 'is-ok' : 'is-bad'}` }, title ?? (ok ? '✅ Bug corrigido!' : '❌ Não foi dessa vez')),
        h('div', { class: 'bug-diff' }, diffLine(it, 'del'), diffLine(it, 'add')),
        h('p', { class: 'bug-why' }, '💡 ', it.why),
      );
      nextBtn.textContent = G.lives <= 0 || G.round + 1 >= deck.length ? 'Ver resultado' : 'Próxima frase';
      nextBtn.hidden = false;
      nextBtn.focus({ preventScroll: true });
    }

    // ---------- laço do cronômetro ----------
    let raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - (G.last || now));
      G.last = now;
      if (G.phase !== 'hunt' || document.hidden || isModalOpen()) return;
      G.elapsed += dt;
      const left = Math.max(0, 1 - G.elapsed / level.time);
      timerFill.style.width = `${left * 100}%`;
      timer.dataset.zone = RUSH_ZONES[speedZone(G.elapsed, level.time)].id;
      if (left <= 0) reveal('time');
    }

    // ---------- fim ----------
    function end() {
      if (G.ended) return;
      G.ended = true;
      G.phase = 'end';
      cancelAnimationFrame(raf);
      const played = G.round + 1;
      const accuracy = played ? Math.round((G.fixed / played) * 100) : 0;
      const won = G.lives > 0 && accuracy >= 60;
      const isRecord = recordBugScore(opts.level, G.score);
      const xp = bugXp(G.score);
      const mistakes = G.wrongTaps + G.wrongFixes + G.timeouts;
      const result = completeSession({
        mode: 'practice', xp, nodeId: null, mistakes, correct: G.fixed, answered: G.fixed + mistakes,
        maxCombo: G.maxCombo, listenCorrect: 0, wordKeys: [], practicedKeys: [], durationMs: Date.now() - G.started,
      });
      sfx(won ? 'complete' : 'wrong');
      if (won) confetti();
      results({ won, accuracy, isRecord, xp, result, played, duration: Date.now() - G.started });
    }

    function results({ won, accuracy, isRecord, xp, result, played, duration }) {
      const stat = (label, value) => h('div', { class: 'rush-stat' }, h('strong', null, value), h('span', null, label));
      root.replaceChildren(h('div', { class: 'rush bug rush--end' },
        h('main', { class: 'lesson-end' },
          dede(won ? 'bugWin' : 'bugLose'),
          h('h1', null, won ? 'Review aprovado!' : G.lives <= 0 ? 'Fim de jogo!' : 'Quase lá!'),
          isRecord ? h('p', { class: 'rush-record' }, `🏆 Novo recorde no ${level.label}!`) : null,
          h('div', { class: 'rush-stats' },
            stat('pontos', G.score), stat('bugs corrigidos', `${G.fixed}/${played}`), stat('precisão', `${accuracy}%`), stat('tempo', formatTime(duration)),
          ),
          h('div', { class: 'rush-zone-summary' },
            RUSH_ZONES.map((z, i) => h('span', { class: `rush-chip is-${z.id}` }, `${z.name} ${z.label}: ${G.hits[i]}`)),
            h('span', { class: 'rush-chip' }, `melhor combo: ${G.maxCombo}`),
          ),
          h('div', { class: 'end-extras' },
            h('div', { class: 'end-extra' }, h('span', null, 'XP ganho'), h('span', { class: 'reward' }, `+${xp} XP`)),
            result.heartGained ? h('div', { class: 'end-extra' }, h('span', null, 'Coração recuperado'), h('span', { style: { color: 'var(--red)', fontWeight: 900 } }, '+1 ❤️')) : null,
            result.streakIncreased ? h('div', { class: 'end-extra' }, h('span', null, '🔥 Meta do dia batida!'), h('span', null, `${result.streak} ${result.streak === 1 ? 'dia' : 'dias'}`)) : null,
            ...result.quests.map((q) => h('div', { class: 'end-extra' }, h('span', null, `🎯 Quest: ${q.title}`), h('span', { class: 'reward' }, `+${q.reward}`, raw(icons.coin)))),
          ),
          G.review.length
            ? h('details', { class: 'bug-review', open: G.review.length <= 3 },
              h('summary', null, `Para revisar (${G.review.length})`),
              G.review.map((it) => h('div', { class: 'bug-review-item' }, h('div', { class: 'bug-diff' }, diffLine(it, 'del'), diffLine(it, 'add')), h('p', { class: 'bug-why' }, '💡 ', it.why))))
            : null,
        ),
        h('footer', { class: 'rush-foot rush-foot--end' },
          h('button', { class: 'btn btn-ghost rush-exit', onClick: () => navigate('/home') }, 'Sair'),
          h('button', { class: 'btn btn-secondary', onClick: menu }, 'Trocar dificuldade'),
          h('button', { class: 'btn', onClick: () => start() }, 'Jogar de novo'),
        ),
      ));
      root.querySelector('.rush-foot .btn:last-child')?.focus();
      // convite para o English 4 Tech (só se a pessoa ainda estiver no resultado)
      setTimeout(() => {
        if (root.querySelector('.bug.rush--end')) maybePromo('bughunt', { record: isRecord, delay: 0 });
      }, 1800);
    }

    async function quit() {
      const was = G.phase;
      if (was === 'hunt') G.phase = 'paused';
      const ok = await confirmModal({ title: 'Sair do Bug Hunt?', body: 'A partida atual não será salva.', confirmLabel: 'Sair', cancelLabel: 'Continuar jogando', danger: true, mood: 'quit' });
      if (ok) return close();
      if (G.phase === 'paused') G.phase = was;
      G.last = performance.now();
    }

    // ---------- teclado ----------
    const onKey = (e) => {
      if (isModalOpen() || G.ended) return;
      if (e.key === 'Escape') return quit();
      if (G.phase === 'fix') {
        const n = Number(e.key);
        if (n >= 1 && n <= G.item.options.length) {
          e.preventDefault();
          choose(n - 1);
        }
        return;
      }
      if (G.phase === 'hunt' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const list = tokens().filter((b) => !b.disabled);
        const at = list.indexOf(document.activeElement);
        const step = e.key === 'ArrowRight' ? 1 : -1;
        const to = at < 0 ? (step > 0 ? 0 : list.length - 1) : (at + step + list.length) % list.length;
        list[to]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    // gancho para testes automatizados (só com localStorage 'dede:debug' = '1')
    try {
      if (localStorage.getItem('dede:debug') === '1') {
        window.__bug = { state: () => ({ ...G, item: G.item && { bug: G.item.bug, fix: G.item.fix, bugIndex: G.item.bugIndex } }) };
      }
    } catch {
      /* sem localStorage */
    }

    // contagem 3, 2, 1
    renderHud();
    lineEl.replaceChildren(h('span', { class: 'bug-gutter', 'aria-hidden': 'true' }, '1'), h('span', { class: 'bug-loading' }, '…'));
    raf = requestAnimationFrame(frame);
    let n = 3;
    const tick = () => {
      countdown.textContent = n > 0 ? String(n) : 'Go!';
      countdown.classList.remove('is-pulse');
      void countdown.offsetWidth;
      countdown.classList.add('is-pulse');
      sfx('tap');
      if (n-- > 0) return void (timerId = setTimeout(tick, 650));
      timerId = setTimeout(() => {
        countdown.hidden = true;
        next();
      }, 450);
    };
    let timerId = setTimeout(tick, 150);

    return () => {
      G.ended = true;
      cancelAnimationFrame(raf);
      clearTimeout(timerId);
      document.removeEventListener('keydown', onKey);
    };
  }

  menu();
  return () => teardown?.();
}
