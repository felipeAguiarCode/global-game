import { CONFIG } from '../config.js';
import { getState, subscribe } from '../store.js';
import { buyRefill, buyFreeze } from '../game.js';
import { h, raw } from '../ui/dom.js';
import { icons } from '../ui/icons.js';
import { dede } from '../ui/dede.js';
import { sfx } from '../ui/sfx.js';
import { toast } from '../ui/toast.js';

function price(n) {
  return h('span', { class: 'price' }, raw(icons.coin), n);
}

export function renderShop(root) {
  const draw = () => {
    const s = getState();
    const full = s.hearts.count >= CONFIG.HEARTS_MAX;
    const poorHearts = s.coins < CONFIG.PRICES.heartRefill;
    const maxFreeze = s.streak.freezes >= CONFIG.MAX_FREEZES;
    const poorFreeze = s.coins < CONFIG.PRICES.streakFreeze;

    root.replaceChildren(h('div', { class: 'page' },
      h('div', { class: 'row', style: { marginBottom: '20px', alignItems: 'flex-end' } },
        h('div', null, h('h1', { class: 'page-title' }, 'Loja'), h('p', { class: 'muted', style: { fontWeight: 700 } }, 'Gaste suas moedas com o que ajuda a manter o ritmo.')),
        h('span', { class: 'balance', 'aria-label': `${s.coins} moedas` }, raw(icons.coin), s.coins),
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-title' }, 'Corações'),
        h('div', { class: 'shop-item' },
          h('div', { class: 'shop-icon is-red', title: 'Recarga de corações' }, dede('shopHearts', { enter: false })),
          h('div', { class: 'shop-body' },
            h('h3', null, 'Recarga de corações'),
            h('p', null, full ? 'Seus corações já estão cheios.' : `Encha os ${CONFIG.HEARTS_MAX} corações na hora. Você tem ${s.hearts.count}.`),
          ),
          h('button', {
            class: 'btn btn-secondary',
            disabled: full || poorHearts,
            title: poorHearts ? 'Moedas insuficientes' : '',
            onClick: () => {
              if (buyRefill()) {
                sfx('heart');
                toast('Corações recarregados!', { icon: '❤️' });
              }
            },
          }, full ? 'Cheio' : price(CONFIG.PRICES.heartRefill)),
        ),
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-title' }, 'Streak'),
        h('div', { class: 'shop-item' },
          h('div', { class: 'shop-icon is-blue', title: 'Streak freeze' }, dede('shopFreeze', { enter: false })),
          h('div', { class: 'shop-body' },
            h('h3', null, 'Streak freeze'),
            h('p', null, `Protege seu streak em 1 dia sem bater a meta. Guardados: ${s.streak.freezes}/${CONFIG.MAX_FREEZES}.`),
          ),
          h('button', {
            class: 'btn btn-secondary',
            disabled: maxFreeze || poorFreeze,
            title: poorFreeze ? 'Moedas insuficientes' : '',
            onClick: () => {
              if (buyFreeze()) {
                sfx('coin');
                toast('Streak freeze guardado!', { icon: '❄️' });
              }
            },
          }, maxFreeze ? 'Máximo' : price(CONFIG.PRICES.streakFreeze)),
        ),
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-title' }, 'Como ganhar moedas'),
        h('ul', { class: 'earn-list' },
          h('li', null, `Lição concluída: +${CONFIG.COINS.lesson}`),
          h('li', null, `Revisão da unidade: +${CONFIG.COINS.review}`),
          h('li', null, `Baú no caminho: +${CONFIG.COINS.chestMin} a ${CONFIG.COINS.chestMax}`),
          h('li', null, 'Quests do dia: +20, +30 e +40'),
        ),
      ),
    ));
  };
  draw();
  return subscribe(draw);
}
