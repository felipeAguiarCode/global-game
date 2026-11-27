import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PROMO_VARIANTS, PROMO_RULES, PROMO_URL, createPromoState, shouldShowPromo, recordActivity, recordShown, pickPromo, fillPromo } from '../js/core/promo.js';
import { SCENES } from '../js/ui/dede.js';
import { seededRng } from '../js/core/rng.js';

const MIN = 60 * 1000;
const t0 = Date.UTC(2026, 10, 27, 12);

test('link e variedade de convites, cada um com cena da Dede existente', () => {
  assert.equal(PROMO_URL, 'https://web.dio.me/english-4-tech');
  assert.ok(PROMO_VARIANTS.length >= 10);
  assert.equal(new Set(PROMO_VARIANTS.map((v) => v.id)).size, PROMO_VARIANTS.length);
  for (const v of PROMO_VARIANTS) {
    assert.ok(SCENES[v.scene], `cena inexistente: ${v.scene}`);
    assert.ok(v.title && v.text && v.cta, v.id);
  }
});

test('primeiro convite depois da 2ª atividade e depois a cada 3', () => {
  let p = createPromoState();
  const at = (min) => ({ now: t0 + min * MIN, today: '2026-11-27' });
  assert.equal(shouldShowPromo(p, at(0)), false);
  p = recordActivity(p);
  assert.equal(shouldShowPromo(p, at(1)), true);
  p = recordShown(p, { ...at(1), id: 'habit' });
  for (let i = 0; i < 2; i++) {
    assert.equal(shouldShowPromo(p, at(20 + i)), false);
    p = recordActivity(p);
  }
  assert.equal(shouldShowPromo(p, at(30)), true);
});

test('intervalo mínimo e limite por dia; marcos furam só a contagem', () => {
  let p = recordShown(createPromoState(), { now: t0, today: '2026-11-27', id: 'a' });
  const soon = { now: t0 + 2 * MIN, today: '2026-11-27' };
  assert.equal(shouldShowPromo(p, { ...soon, special: true }), false); // ainda no intervalo
  const later = { now: t0 + PROMO_RULES.cooldownMs + MIN, today: '2026-11-27' };
  assert.equal(shouldShowPromo(p, later), false); // poucas atividades
  assert.equal(shouldShowPromo(p, { ...later, special: true }), true); // marco
  for (let i = 0; i < PROMO_RULES.maxPerDay; i++) p = recordShown(p, { now: t0, today: '2026-11-27', id: `x${i}` });
  assert.equal(shouldShowPromo(p, { now: t0 + 600 * MIN, today: '2026-11-27', special: true }), false);
  assert.equal(shouldShowPromo(p, { now: t0 + 24 * 60 * MIN, today: '2026-11-28', special: true }), true);
});

test('escolha não repete o último e prefere o contexto; textos preenchidos', () => {
  const rng = seededRng('promo');
  for (let i = 0; i < 50; i++) assert.notEqual(pickPromo('lesson', 'lesson', rng).id, 'lesson');
  const ids = new Set(Array.from({ length: 80 }, () => pickPromo('streak', null, rng).id));
  assert.ok(ids.has('streak') && ids.size > 3);
  assert.equal(fillPromo('{streak} dias, {name}!', { streak: 7, name: 'Denize' }), '7 dias, Denize!');
});
