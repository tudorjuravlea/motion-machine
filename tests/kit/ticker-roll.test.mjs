// text/ticker-roll without a browser: where each item stands at any instant, and the rest at the end. Pure; the same answer in any order of asking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ticker, { ROLL_S, dwellFor, itemsOf, offsets } from '../../patterns/text/ticker-roll/pattern.js';

test('the items of a text: split, trimmed, empty ones dropped', () => {
  assert.deepEqual(itemsOf(' a | b ||c '), ['a', 'b', 'c']);
  assert.deepEqual(itemsOf('a; b', ';'), ['a', 'b']);
  assert.deepEqual(itemsOf(''), []);
});

test('the entrance lasts the span given, within 1.2 to 30 s', () => {
  assert.equal(ticker.durationOf({ span: 6 }), 6);
  assert.equal(ticker.durationOf({}), 5);
  assert.equal(ticker.durationOf({ span: 0.2 }), 1.2);
  assert.equal(ticker.durationOf({ span: 99 }), 30);
});

test('items share the entrance, never standing longer than dwell and never under 0.8 s', () => {
  assert.equal(dwellFor(3, 5, 2.4), 2.3);
  assert.equal(dwellFor(3, 20, 2.4), 2.4);
  assert.equal(dwellFor(5, 2, 2.4), 0.8);
  assert.equal(dwellFor(1, 5, 2.4), 0);
});

test('the first item rolls in from below, stands, then each later one rolls in as the one before leaves above', () => {
  const d = 2;
  assert.deepEqual(offsets(3, d, 0), [1, 1, 1], 'all waiting below at the first instant');
  assert.deepEqual(offsets(3, d, ROLL_S), [0, 1, 1]);
  assert.deepEqual(offsets(3, d, d), [0, 1, 1], 'still, just before the second begins');
  const mid = offsets(3, d, d + ROLL_S / 2);
  assert.ok(mid[0] < 0 && mid[0] > -1 && mid[1] > 0 && mid[1] < 1, 'one out above while the next comes up');
  assert.deepEqual(offsets(3, d, d + ROLL_S), [-1, 0, 1]);
  assert.deepEqual(offsets(3, d, 2 * d + ROLL_S), [-1, -1, 0], 'the last stays');
  assert.deepEqual(offsets(3, d, 99), [-1, -1, 0]);
});

test('between rolls nothing moves', () => {
  const a = offsets(3, 2, 0.9), b = offsets(3, 2, 1.7);
  assert.deepEqual(a, b);
});

test('the same answer in any order of asking', () => {
  const ts = [3.1, 0.2, 5, 1.1, 0.2, 3.1];
  const first = ts.map((u) => offsets(4, 1.5, u));
  const again = [...ts].reverse().map((u) => offsets(4, 1.5, u)).reverse();
  assert.deepEqual(first, again);
});
