// Mini-game Word Rush: as palavras caem pelas pistas (estilo jogo de ritmo).
// Digite a tradução e aperte Enter; quanto antes, maior o multiplicador.

import { getState } from '../store.js';
import { buildRushPool, loadRushPack } from '../content.js';
import {
  RUSH_LEVELS, RUSH_ZONES, RUSH_LIVES, RUSH_LANES, RUSH_MIN_FALL,
  zoneAt, pointsFor, rushXp, pickLane, matchWord, targetsFor, buildRushDeck, rushKey,
} from '../core/rush.js';
import { completeSession, recordRushScore, rushBest, recentKeys, rememberSeen } from '../game.js';
import { h, raw, formatTime } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede, preloadPoses } from '../ui/dede.js';
import { sfx } from '../ui/sfx.js';
import { confetti } from '../ui/confetti.js';
import { confirmModal, isModalOpen } from '../ui/modal.js';
import { navigate } from '../router.js';
import { maybePromo } from '../ui/promo.js';

const PREFS_KEY = 'ga:rush';
const SEEN_ID = 'rush';

function readPrefs() {
  try {
    return { level: 'easy', dir: 'en-pt', theme: 'all', ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return { level: 'easy', dir: 'en-pt', theme: 'all' };
  }
}

function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* sem localStorage: só nesta visita */
  }
}

/** Barrinha com o tamanho de cada zona da dificuldade. */
function zoneBar(zones) {
  return h('span', { class: 'rush-zonebar', 'aria-hidden': 'true' },
    zones.map((z, i) => h('i', { class: `is-${RUSH_ZONES[i].id}`, style: { flexGrow: String(z) } })));
}

export function renderRush(root) {
  let teardown = null;
  const prefs = readPrefs();
  preloadPoses(['rushMenu', 'rushIdle', 'rushGreen', 'rushYellow', 'rushRed', 'rushMiss', 'rushTypo', 'rushCombo', 'rushDanger', 'rushWin', 'rushLose']);

  const close = () => navigate('/practice');

  function menu() {
    teardown?.();
    teardown = null;
    const levels = h('div', { class: 'rush-levels' });
    const paintLevels = () => levels.replaceChildren(...Object.entries(RUSH_LEVELS).map(([id, l]) =>
      h('button', {
        class: `choice rush-level${prefs.level === id ? ' is-selected' : ''}`,
        'aria-pressed': String(prefs.level === id),
        onClick: () => { prefs.level = id; savePrefs(prefs); sfx('tap'); paintLevels(); },
      },
        h('span', { class: 'rush-level-name' }, l.label),
        h('small', null, l.desc),
        zoneBar(l.zones),
        h('small', { class: 'rush-best' }, `Recorde: ${rushBest(id)} pts`),
      )));
    paintLevels();

    const dirs = h('div', { class: 'rush-dirs', role: 'group', 'aria-label': 'Direção da tradução' });
    const paintDirs = () => dirs.replaceChildren(...[['en-pt', 'Inglês → Português'], ['pt-en', 'Português → Inglês']].map(([id, label]) =>
      h('button', { class: `rush-dir${prefs.dir === id ? ' is-selected' : ''}`, 'aria-pressed': String(prefs.dir === id), onClick: () => { prefs.dir = id; savePrefs(prefs); sfx('tap'); paintDirs(); } }, label)));
    paintDirs();

    // temas do pacote de palavras (escritório, código, reuniões, carreira)
    const themes = h('div', { class: 'rush-dirs rush-themes', role: 'group', 'aria-label': 'Tema das palavras' });
    let themeList = [['all', 'Tudo']];
    const paintThemes = () => themes.replaceChildren(...themeList.map(([id, label]) =>
      h('button', { class: `rush-dir${prefs.theme === id ? ' is-selected' : ''}`, 'aria-pressed': String(prefs.theme === id), onClick: () => { prefs.theme = id; savePrefs(prefs); sfx('tap'); paintThemes(); } }, label)));
    paintThemes();
    loadRushPack().then((pack) => {
      themeList = [['all', 'Tudo'], ...Object.entries(pack.categories ?? {})];
      if (!themeList.some(([id]) => id === prefs.theme)) prefs.theme = 'all';
      paintThemes();
    }).catch(() => { /* sem pacote: só "Tudo" */ });

    root.replaceChildren(h('div', { class: 'rush rush--menu' },
      h('header', { class: 'rush-top' }, h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onClick: close }, raw(icons.close)), h('span', { class: 'rush-brand' }, 'Word Rush')),
      h('main', { class: 'rush-menu' },
        h('div', { class: 'speech' }, dede('rushMenu'),
          h('div', { class: 'speech-bubble' }, 'As palavras caem pelas pistas. Digite a tradução e aperte Enter: quanto antes, mais pontos!')),
        h('div', { class: 'rush-legend' },
          RUSH_ZONES.map((z) => h('span', { class: `rush-chip is-${z.id}` }, `Zona ${z.name} ${z.label}`)),
          h('span', { class: 'rush-chip' }, `❤️ ${RUSH_LIVES} vidas`),
        ),
        h('h2', { class: 'rush-h2' }, 'Dificuldade'),
        levels,
        h('h2', { class: 'rush-h2' }, 'Tema'),
        themes,
        h('h2', { class: 'rush-h2' }, 'Direção'),
        dirs,
      ),
      h('footer', { class: 'rush-foot' }, h('button', { class: 'btn btn-block', onClick: () => start() }, 'Jogar')),
    ));
  }

  async function start() {
    teardown?.();
    root.replaceChildren(h('div', { class: 'rush' }, h('div', { class: 'lesson-loading' }, dede('loading'), h('p', null, 'Separando as palavras…'))));
    const pool = await buildRushPool(getState(), prefs.theme);
    if (!pool.length) return menu();
    teardown = play(pool, RUSH_LEVELS[prefs.level], prefs);
  }

  function play(pool, level, opts) {
    const toEn = opts.dir === 'pt-en';
    const deck = buildRushDeck(pool, level.words, { recent: recentKeys(SEEN_ID) });
    rememberSeen(SEEN_ID, deck.map((w) => ({ keys: [rushKey(w)] })));

    const G = {
      words: [], nextId: 1, spawned: 0, score: 0, combo: 0, maxCombo: 0,
      hits: [0, 0, 0], misses: 0, wrong: 0, lives: RUSH_LIVES,
      fall: level.fall, lastSpawn: -Infinity, last: 0, running: false, ended: false,
      started: Date.now(), lastDede: 0,
    };

    // ---------- estrutura ----------
    const scoreEl = h('strong', null, '0');
    const comboEl = h('span', { class: 'rush-combo' });
    const livesEl = h('span', { class: 'rush-lives', 'aria-label': 'vidas' });
    const leftEl = h('span', { class: 'rush-left' });
    const field = h('div', { class: 'rush-field' });
    const zonesEl = h('div', { class: 'rush-zones', 'aria-hidden': 'true' });
    let acc = 0;
    level.zones.forEach((z, i) => {
      zonesEl.append(h('div', { class: `rush-zone is-${RUSH_ZONES[i].id}`, style: { top: `${acc * 100}%`, height: `${z * 100}%` } },
        h('span', null, RUSH_ZONES[i].label)));
      acc += z;
    });
    for (let i = 1; i < RUSH_LANES; i++) zonesEl.append(h('i', { class: 'rush-lane-line', style: { left: `${(i / RUSH_LANES) * 100}%` } }));
    field.append(zonesEl);
    const dedeBox = h('div', { class: 'rush-dede' }, dede('rushIdle'));
    const input = h('input', {
      class: 'input rush-input', type: 'text', placeholder: toEn ? 'Digite em inglês e aperte Enter' : 'Digite em português e aperte Enter',
      autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Tradução', lang: toEn ? 'en' : 'pt-BR',
    });
    const sendBtn = h('button', { class: 'btn rush-send', onClick: () => submit() }, 'Enviar');
    const countdown = h('div', { class: 'rush-countdown' });

    root.replaceChildren(h('div', { class: 'rush rush--play' },
      h('header', { class: 'rush-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'Sair do jogo', onClick: quit }, raw(icons.close)),
        h('div', { class: 'rush-hud' },
          h('span', { class: 'rush-score' }, scoreEl, ' pts'),
          comboEl, leftEl, livesEl,
        ),
      ),
      h('main', { class: 'rush-stage' }, dedeBox, h('div', { class: 'rush-field-wrap' }, field, countdown)),
      h('footer', { class: 'rush-foot rush-foot--play' }, input, sendBtn),
    ));

    function renderHud() {
      scoreEl.textContent = String(G.score);
      comboEl.textContent = G.combo >= 3 ? `🔥 ${G.combo} seguidas` : '';
      livesEl.replaceChildren(...Array.from({ length: RUSH_LIVES }, (_, i) => h('span', { class: i < G.lives ? 'is-on' : '' }, '♥')));
      leftEl.textContent = `${level.words - G.spawned + G.words.length} palavras`;
    }

    function react(scene, force = false) {
      const now = performance.now();
      if (!force && now - G.lastDede < 350) return;
      G.lastDede = now;
      dedeBox.replaceChildren(dede(scene));
    }

    // ---------- palavras ----------
    function spawn(now) {
      const item = deck[G.spawned++];
      const lane = pickLane(G.words);
      const w = {
        id: G.nextId++, lane, y: 0, item,
        prompt: toEn ? item.pt : item.en,
        answers: toEn ? [item.en, ...(item.acceptEn ?? [])] : [item.pt, ...(item.acceptPt ?? [])],
      };
      w.el = h('div', { class: 'rush-word', lang: toEn ? 'pt-BR' : 'en', style: { left: `${((lane + 0.5) / RUSH_LANES) * 100}%` } }, w.prompt);
      field.append(w.el);
      G.words.push(w);
      G.lastSpawn = now;
      G.fall = Math.max(level.fall * RUSH_MIN_FALL, G.fall * level.speedup);
      renderHud();
    }

    function popup(w, text, cls) {
      const p = h('div', { class: `rush-pop ${cls}`, style: { left: w.el.style.left, top: `${w.y * 100}%` } }, text);
      field.append(p);
      setTimeout(() => p.remove(), 900);
    }

    function removeWord(w, cls) {
      G.words = G.words.filter((x) => x !== w);
      w.el.classList.add(cls);
      setTimeout(() => w.el.remove(), 450);
    }

    function hit(w) {
      const zone = Math.max(0, zoneAt(w.y, level.zones));
      const pts = pointsFor(zone, G.combo);
      G.score += pts;
      G.combo += 1;
      G.maxCombo = Math.max(G.maxCombo, G.combo);
      G.hits[zone] += 1;
      popup(w, `+${pts} ${RUSH_ZONES[zone].label}`, `is-${RUSH_ZONES[zone].id}`);
      removeWord(w, `is-hit-${RUSH_ZONES[zone].id}`);
      sfx(zone === 0 ? 'coin' : 'correct');
      if (G.combo % 5 === 0) react('rushCombo', true);
      else react(['rushGreen', 'rushYellow', 'rushRed'][zone]);
      renderHud();
    }

    function miss(w) {
      G.misses += 1;
      G.combo = 0;
      G.lives -= 1;
      popup(w, `${w.prompt} = ${w.answers[0]}`, 'is-miss');
      removeWord(w, 'is-missed');
      sfx('wrong');
      react(G.lives === 1 ? 'rushDanger' : 'rushMiss', true);
      field.classList.remove('is-shake');
      void field.offsetWidth;
      field.classList.add('is-shake');
      renderHud();
      if (G.lives <= 0) end();
    }

    function submit() {
      if (!G.running) return;
      const text = input.value.trim();
      if (!text) return;
      const w = matchWord(G.words, text);
      input.value = '';
      paintTargets();
      if (w) return hit(w);
      G.wrong += 1;
      G.combo = 0;
      sfx('wrong');
      input.classList.remove('is-wrong');
      void input.offsetWidth;
      input.classList.add('is-wrong');
      react('rushTypo');
      renderHud();
    }

    function paintTargets() {
      const ids = targetsFor(G.words, input.value);
      for (const w of G.words) w.el.classList.toggle('is-target', ids.has(w.id));
    }

    // ---------- laço ----------
    let raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - (G.last || now));
      G.last = now;
      if (!G.running || document.hidden || isModalOpen()) return;
      const H = field.clientHeight;
      for (const w of [...G.words]) {
        w.y += dt / G.fall;
        const zone = zoneAt(w.y, level.zones);
        if (zone < 0) {
          miss(w);
          if (G.ended) return;
          continue;
        }
        w.el.style.transform = `translate(-50%, ${Math.round(w.y * H)}px)`;
        w.el.dataset.zone = RUSH_ZONES[zone].id;
      }
      if (G.spawned < level.words && G.words.length < level.max && now - G.lastSpawn >= level.spawn) spawn(now);
      if (G.spawned >= level.words && !G.words.length) end();
    }

    // ---------- fim ----------
    function end() {
      if (G.ended) return;
      G.ended = true;
      G.running = false;
      cancelAnimationFrame(raf);
      const hits = G.hits.reduce((a, b) => a + b, 0);
      const answered = hits + G.misses + G.wrong;
      const accuracy = answered ? Math.round((hits / answered) * 100) : 0;
      const won = G.lives > 0 && accuracy >= 60;
      const isRecord = recordRushScore(opts.level, G.score);
      const xp = rushXp(G.score);
      const result = completeSession({
        mode: 'practice', xp, nodeId: null, mistakes: G.misses + G.wrong, correct: hits, answered,
        maxCombo: G.maxCombo, listenCorrect: 0, wordKeys: [], practicedKeys: [], durationMs: Date.now() - G.started,
      });
      sfx(won ? 'complete' : 'wrong');
      if (won) confetti();
      results({ won, accuracy, isRecord, xp, result, hits, duration: Date.now() - G.started });
    }

    function results({ won, accuracy, isRecord, xp, result, duration }) {
      const stat = (label, value) => h('div', { class: 'rush-stat' }, h('strong', null, value), h('span', null, label));
      root.replaceChildren(h('div', { class: 'rush rush--end' },
        h('main', { class: 'lesson-end' },
          dede(won ? 'rushWin' : 'rushLose'),
          h('h1', null, won ? 'Mandou bem!' : G.lives <= 0 ? 'Fim de jogo!' : 'Quase lá!'),
          isRecord ? h('p', { class: 'rush-record' }, `🏆 Novo recorde no ${level.label}!`) : null,
          h('div', { class: 'rush-stats' },
            stat('pontos', G.score), stat('melhor combo', G.maxCombo), stat('precisão', `${accuracy}%`), stat('tempo', formatTime(duration)),
          ),
          h('div', { class: 'rush-zone-summary' },
            RUSH_ZONES.map((z, i) => h('span', { class: `rush-chip is-${z.id}` }, `${z.name} ${z.label}: ${G.hits[i]}`)),
            h('span', { class: 'rush-chip is-miss' }, `perdidas: ${G.misses}`),
          ),
          h('div', { class: 'end-extras' },
            h('div', { class: 'end-extra' }, h('span', null, 'XP ganho'), h('span', { class: 'reward' }, `+${xp} XP`)),
            result.heartGained ? h('div', { class: 'end-extra' }, h('span', null, 'Coração recuperado'), h('span', { style: { color: 'var(--red)', fontWeight: 900 } }, '+1 ❤️')) : null,
            result.streakIncreased ? h('div', { class: 'end-extra' }, h('span', null, '🔥 Meta do dia batida!'), h('span', null, `${result.streak} ${result.streak === 1 ? 'dia' : 'dias'}`)) : null,
            ...result.quests.map((q) => h('div', { class: 'end-extra' }, h('span', null, `🎯 Quest: ${q.title}`), h('span', { class: 'reward' }, `+${q.reward}`, raw(icons.coin)))),
          ),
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
        if (root.querySelector('.rush--end')) maybePromo('rush', { record: isRecord, delay: 0 });
      }, 1800);
    }

    async function quit() {
      const was = G.running;
      G.running = false;
      const ok = await confirmModal({ title: 'Sair do Word Rush?', body: 'A partida atual não será salva.', confirmLabel: 'Sair', cancelLabel: 'Continuar jogando', danger: true, mood: 'quit' });
      if (ok) return close();
      G.running = was && !G.ended;
      G.last = performance.now();
      input.focus();
    }

    // ---------- entrada ----------
    input.addEventListener('input', paintTargets);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    });
    const onKey = (e) => {
      if (e.key === 'Escape' && !isModalOpen() && !G.ended) quit();
    };
    document.addEventListener('keydown', onKey);

    // gancho para testes automatizados (só com localStorage 'dede:debug' = '1')
    try {
      if (localStorage.getItem('dede:debug') === '1') {
        window.__rush = { words: () => G.words.map((w) => ({ prompt: w.prompt, answers: w.answers, y: w.y })), state: () => ({ ...G, words: G.words.length }) };
      }
    } catch {
      /* sem localStorage */
    }

    // contagem 3, 2, 1
    renderHud();
    raf = requestAnimationFrame(frame);
    let n = 3;
    const tick = () => {
      countdown.textContent = n > 0 ? String(n) : 'Go!';
      countdown.classList.remove('is-pulse');
      void countdown.offsetWidth;
      countdown.classList.add('is-pulse');
      sfx('tap');
      if (n-- > 0) return void (timer = setTimeout(tick, 650));
      timer = setTimeout(() => {
        countdown.hidden = true;
        G.running = true;
        G.last = performance.now();
        input.focus();
      }, 450);
    };
    let timer = setTimeout(tick, 150);
    input.focus();

    return () => {
      G.running = false;
      G.ended = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }

  menu();
  return () => teardown?.();
}
