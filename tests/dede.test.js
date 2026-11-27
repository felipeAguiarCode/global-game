import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

import { SCENES, POSES, MOTIONS, EFFECTS, resolveScene } from '../js/ui/dede.js';

const sprites = new Set(readdirSync(new URL('../assets/character/sprites/', import.meta.url)).map((f) => f.replace(/\.webp$/, '')));

test('toda pose tem sprite recortado e vice-versa', () => {
  for (const p of POSES) assert.ok(sprites.has(p), `sem sprite: ${p}`);
  for (const s of sprites) assert.ok(POSES.includes(s), `sprite não registrado: ${s}`);
});

test('toda cena usa poses, movimentos e efeitos válidos (até 4 quadros)', () => {
  for (const [name, sc] of Object.entries(SCENES)) {
    const variants = sc.variants ? Object.entries(sc.variants) : [['-', sc]];
    for (const [key, v] of variants) {
      const label = `${name}/${key}`;
      const poses = [...(v.frames ?? []), ...[v.pose ?? []].flat()];
      assert.ok(poses.length, `${label}: sem pose`);
      for (const p of poses) assert.ok(POSES.includes(p), `${label}: pose ${p}`);
      if (v.motion) assert.ok(MOTIONS.includes(v.motion), `${label}: movimento ${v.motion}`);
      for (const f of v.fx ?? []) assert.ok(EFFECTS.includes(f), `${label}: efeito ${f}`);
      assert.ok((v.frames ?? []).length <= 4, `${label}: mais de 4 quadros`);
    }
  }
});

test('resolveScene: variante explícita, padrão e cena sorteada', () => {
  assert.deepEqual(resolveScene('coach', 'fill').poses, SCENES.coach.variants.fill.frames);
  assert.deepEqual(resolveScene('pathLocked', 'zzz').poses, SCENES.pathLocked.variants.default.frames);
  for (let i = 0; i < 20; i++) assert.ok(resolveScene('wrong').poses.length >= 1);
  assert.deepEqual(resolveScene('idle').poses, ['idle']);
});
