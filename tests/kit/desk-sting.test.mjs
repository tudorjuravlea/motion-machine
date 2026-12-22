// entrances/desk-sting without a browser: how long it lasts, how big the title is and where the bars stand, at any instant. Pure;
// the same answer in any order of asking, and a rest that is still (open: docked, no bars; close: big, bars whole).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import sting, { BAR_S, MOVE_S, SWEEP_S, WORDS_S, barAt, bigScale, kAt, landAt, lengthOf, moveTime, plateAt } from '../../patterns/entrances/desk-sting/pattern.js';

test('the sting is under 1.6 s with its default hold; the close is the growth and a short rest', () => {
  assert.ok(lengthOf({}) < 1.6, `${lengthOf({})}`);
  assert.equal(lengthOf({ hold: 0 }), SWEEP_S + MOVE_S);
  assert.equal(lengthOf({ hold: 9 }), SWEEP_S + 1 + MOVE_S, 'the hold is capped');
  assert.equal(lengthOf({ dir: 'close' }), MOVE_S + 0.2);
  assert.equal(sting.durationOf({ dir: 'close' }), MOVE_S + 0.2);
});

test('open: big through the sweep and the hold, then docked; close: docked, then big', () => {
  const hold = 0.25;
  assert.equal(kAt('open', 0, hold), 1);
  assert.equal(kAt('open', SWEEP_S + hold, hold), 1);
  assert.equal(kAt('open', SWEEP_S + hold + MOVE_S, hold), 0);
  assert.ok(Math.abs(kAt('open', SWEEP_S + hold + MOVE_S / 2, hold) - 0.5) < 1e-9);
  assert.equal(kAt('close', 0, hold), 0);
  assert.equal(kAt('close', MOVE_S, hold), 1);
  assert.equal(kAt('close', 9, hold), 1);
  assert.equal(moveTime('open', 0, hold), 0);
});

test('the spring only decides the shape of the move, never its ends', () => {
  const spring = (q) => q * q;
  for (const dir of ['open', 'close']) {
    const a = kAt(dir, 0, 0.25, spring), z = kAt(dir, 9, 0.25, spring);
    assert.equal(dir === 'open' ? a : z, 1);
    assert.equal(dir === 'open' ? z : a, 0);
  }
});

test('the bars sweep in, stay locked through the hold and leave the other way in an open', () => {
  const hold = 0.25;
  assert.deepEqual(barAt('open', 0, hold), { a: 0, b: 0.3 }, 'part-drawn at the first instant');
  assert.deepEqual(barAt('open', SWEEP_S, hold), { a: 0, b: 1 });
  assert.deepEqual(barAt('open', SWEEP_S + hold, hold), { a: 0, b: 1 });
  const out = barAt('open', SWEEP_S + hold + MOVE_S * 0.2, hold);
  assert.ok(out.a > 0 && out.a < 1 && out.b === 1, 'swept off from the start side');
  assert.equal(barAt('open', SWEEP_S + hold + MOVE_S, hold).a, 1);
});

test('close: the bars wait for the mark to arrive and are whole at rest', () => {
  assert.equal(barAt('close', 0, 0).b, 0);
  assert.equal(barAt('close', 9, 0).b, 1);
  assert.ok(barAt('close', 0.75, 0).b > 0 && barAt('close', 0.75, 0).b < 1);
  assert.equal(barAt('close', 0.3, 0).b, 0, 'no bar while the title is still travelling');
  assert.equal(barAt('close', MOVE_S + 0.2, 0).b, 1);
});

test('the title lands from larger in an open, and not at all in a close', () => {
  assert.ok(landAt('open', 0) > 0);
  assert.equal(landAt('open', 0.3), 0);
  assert.equal(landAt('open', 5), 0);
  assert.equal(landAt('close', 0), 0);
});

test('the big scale covers the fill share of the width and is never under 1', () => {
  assert.equal(bigScale({ w: 270 }, { w: 1080 }, 0.8), 3.2);
  assert.equal(bigScale({ w: 2000 }, { w: 1080 }, 0.8), 1);
  assert.equal(bigScale({ w: 270 }, { w: 1080 }, 5), (1080 * 0.95) / 270, 'fill is capped');
  assert.equal(bigScale({ w: 270, h: 80 }, { w: 1920, h: 1080 }, 0.8), (1080 * 0.22) / 80, 'a wide frame is capped by height');
});

test('the same answer in any order of asking', () => {
  const ts = [0.9, 0.1, 1.2, 0.4, 0.1, 0.9];
  const first = ts.map((u) => [kAt('open', u, 0.25), barAt('open', u, 0.25)]);
  const again = [...ts].reverse().map((u) => [kAt('open', u, 0.25), barAt('open', u, 0.25)]).reverse();
  assert.deepEqual(first, again);
});

test('a bar is at its full width before any of its words show', () => {
  assert.equal(lengthOf({ dir: 'bar' }), BAR_S + WORDS_S);
  assert.deepEqual(plateAt(0), { plate: 0, words: 0 });
  assert.equal(plateAt(BAR_S * 0.99).words, 0, 'no word while the edge is moving');
  assert.deepEqual(plateAt(BAR_S), { plate: 1, words: 0 });
  assert.deepEqual(plateAt(BAR_S + WORDS_S), { plate: 1, words: 1 });
});
