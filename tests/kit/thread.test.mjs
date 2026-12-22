// entrances/thread without a browser: where the thread enters and leaves each scene, and that it is the same line across a cut. Pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anchorY, threadY, trace } from '../../patterns/entrances/thread/pattern.js';

test('a scene ends at the height the next one begins', () => {
  for (let k = 0; k < 8; k++) assert.ok(Math.abs(threadY(k, 1) - threadY(k + 1, 0)) < 1e-9, `scene ${k}`);
});
test('the first scene begins at the height before it and each ends at its anchor', () => {
  assert.ok(Math.abs(threadY(0, 0) - anchorY(-1)) < 1e-9);
  assert.ok(Math.abs(threadY(3, 1) - anchorY(3)) < 1e-9);
});
test('the thread leaves both edges flat, so it runs on without a kink', () => {
  const e = 1e-4;
  for (let k = 0; k < 6; k++) {
    assert.ok(Math.abs(threadY(k, e) - threadY(k, 0)) < 1e-6);
    assert.ok(Math.abs(threadY(k, 1 - e) - threadY(k, 1)) < 1e-6);
  }
});
test('it stays inside the strip', () => {
  for (let k = -1; k < 12; k++) for (let i = 0; i <= 40; i++) { const y = threadY(k, i / 40); assert.ok(y > 0.05 && y < 0.95, `${k} ${i} ${y}`); }
});
test('a longer share draws more of the same line; the first points never change', () => {
  const a = trace(2, 600, 100, 0.3), b = trace(2, 600, 100, 0.8), c = trace(2, 600, 100, 1);
  assert.ok(a.length < b.length && b.length < c.length);
  assert.deepEqual(b.slice(0, a.length - 1), a.slice(0, a.length - 1));
  assert.equal(c[c.length - 1][0], 600);
  assert.equal(trace(2, 600, 100, 0).length, 1);
});
