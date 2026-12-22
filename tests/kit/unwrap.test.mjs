// The flaps open one after another from their own edge and end flat; the thing inside rises on a spring; same answer in any order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unwrap, { flapAngle, shade, riseScale, OPEN_DEG, STAGGER, FLAPS } from '../../patterns/entrances/unwrap/pattern.js';

test('every flap is shut at p = 0 and fully open at p = 1', () => {
  for (let i = 0; i < FLAPS.length; i++) { assert.equal(flapAngle(0, i), 0); assert.ok(Math.abs(flapAngle(1, i) - OPEN_DEG) < 1e-9); }
});

test('the flaps open in turn: at any instant an earlier flap has turned at least as far as a later one', () => {
  for (let p = 0; p <= 1; p += 0.05) for (let i = 1; i < FLAPS.length; i++) assert.ok(flapAngle(p, i - 1) >= flapAngle(p, i) - 1e-9, `p ${p} flap ${i}`);
  assert.equal(flapAngle(STAGGER * 2, 3), 0, 'the last flap has not begun while the third is just starting');
});

test('a flap only turns forward', () => {
  for (let i = 0; i < FLAPS.length; i++) { let last = -1; for (let p = 0; p <= 1.0001; p += 0.01) { const a = flapAngle(p, i); assert.ok(a >= last - 1e-9); last = a; } }
});

test('the shade goes from the paper face to its darker back', () => {
  assert.equal(shade(0), 0);
  assert.equal(shade(OPEN_DEG), 1);
  assert.ok(shade(OPEN_DEG / 2) > 0.45 && shade(OPEN_DEG / 2) < 0.55);
});

test('the thing inside rises from its start size to its own and a spring may carry it past', () => {
  assert.equal(riseScale(0, 0.84), 0.84);
  assert.equal(riseScale(1, 0.84), 1);
  assert.ok(riseScale(1.08, 0.84) > 1);
});

test('the same flap angles in any order', () => {
  const ps = [0.9, 0.1, 0.5, 1, 0, 0.1];
  const f = (p) => FLAPS.map((_, i) => flapAngle(p, i));
  assert.deepEqual(ps.map(f), [...ps].reverse().map(f).reverse());
});

test('at p = 1 the thing is at its own size and four flaps lie open', () => {
  const made = [];
  const doc = { createElement: () => { const o = { style: { setProperty() {} }, dataset: {}, kids: [], append(...c) { o.kids.push(...c); } }; made.push(o); return o; } };
  const el = { style: { scale: '0.9' }, ownerDocument: doc, querySelectorAll: () => [], append() {} };
  unwrap.at(el, 1, { params: {}, u: 5, d: 1, spring: () => 1 });
  assert.equal(el.style.scale, 'none');
  assert.equal(made.filter((o) => o.kids.length === 0 && o.style.transform).length, 4);
});
