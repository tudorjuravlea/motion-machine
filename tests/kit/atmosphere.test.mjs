// The moving backgrounds' shared arithmetic: a noise that comes back to where it began, and no grid in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loopNoise } from '../../runtime/kit/atmosphere.js';
import { readFileSync } from 'node:fs';
import { overGround } from '../../runtime/kit/scheme.js';
import { hexToRgb, palette, rgbKey } from '../../scripts/check/_lib.mjs';

const pts = Array.from({ length: 200 }, (_, i) => [i * 0.37, (i % 17) * 0.61]);
test('a lap of the noise ends exactly where it began, and moves in between', () => {
  const n = loopNoise(7);
  for (const [x, y] of pts) assert.ok(Math.abs(n(x, y, 0) - n(x, y, 1)) < 1e-9);
  assert.ok(pts.some(([x, y]) => Math.abs(n(x, y, 0) - n(x, y, 0.5)) > 0.1));
});
test('it stays between 0 and 1, is smooth, and another seed is another picture', () => {
  const n = loopNoise(7), m = loopNoise(8);
  for (const [x, y] of pts) { const v = n(x, y, 0.3); assert.ok(v >= 0 && v <= 1); assert.ok(Math.abs(v - n(x + 0.001, y, 0.3)) < 0.01); }
  assert.ok(pts.some(([x, y]) => Math.abs(n(x, y, 0.3) - m(x, y, 0.3)) > 0.1));
});
test('the brand check knows the lifted grey of a scene with its own background, and only there', () => {
  const color = JSON.parse(readFileSync(new URL('../../styles/presets/kinetic.json', import.meta.url))).color, style = { color };
  const has = (scenes, ink, muted) => [...palette(style, { scenes }).values()].length > new Set(Object.values(color)).size && [...palette(style, { scenes }).keys()].includes(rgbKey(hexToRgb(overGround(ink, muted))));
  assert.ok(has([{ ground: 'grounds/aurora' }], color.ink, color.muted));
  assert.ok(has([{ ground: 'grounds/aurora', scheme: 'inverse' }], color.canvas, color.surface));
  assert.ok(!has([{}, { ground: 'none' }], color.ink, color.muted));
});
