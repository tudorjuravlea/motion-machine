// devices/phone-os, the maths: the beat's timing from its params, the tap ring (arrives, presses or is
// held, ripples away and is gone), the wiggle (rises, dies to exactly nothing, same answer in any order),
// the rows and the home grid read from their params.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import OS, { ACTIONS, RISE, TOUCH, planOf, ringAt, wiggleAt, rowsOf, gridOf } from '../../patterns/devices/phone-os/pattern.js';

test('the beat lasts its action, plus the lead of the rise when the phone rises', () => {
  for (const a of Object.keys(ACTIONS)) {
    assert.equal(planOf({ action: a }).total, ACTIONS[a], a);
    const r = planOf({ action: a, rise: true });
    assert.ok(r.start > 0 && r.start < RISE, 'the action starts before the rise has quite settled');
    assert.equal(r.total, Math.round((r.start + ACTIONS[a]) * 1000) / 1000);
  }
  assert.equal(planOf({ action: 'nonsense' }).action, 'none');
  assert.equal(OS.durationOf({ action: 'toggle' }), ACTIONS.toggle);
  assert.deepEqual(OS.stepsOf({ action: 'push' }), [TOUCH.push]);
  assert.deepEqual(OS.stepsOf({ action: 'none' }), []);
  for (const a of Object.keys(TOUCH)) assert.ok(TOUCH[a] < ACTIONS[a], `${a}: the touch falls inside the action`);
});

test('the ring arrives before the touch, presses on it, ripples away and is gone', () => {
  assert.equal(ringAt(0, 1).o, 0);
  assert.ok(ringAt(0.9, 1).o > 0 && ringAt(0.9, 1).s > 1, 'arriving, shrinking onto the point');
  assert.equal(ringAt(1.1, 1).o, 1);
  assert.ok(ringAt(1.1, 1).s < 1, 'pressed');
  assert.ok(ringAt(1.5, 1).ripple > 0, 'rippling after the finger lifts');
  assert.deepEqual(ringAt(2, 1), { o: 0, s: 1, ripple: 0 }, 'gone');
  assert.equal(ringAt(1.7, 1, 0.9).o, 1, 'a long press holds the ring');
  assert.deepEqual(ringAt(5, 1, 0.9), { o: 0, s: 1, ripple: 0 });
});

test('the wiggle rises, rocks, and ends exactly still, the same in any order', () => {
  const ts = Array.from({ length: 300 }, (_, i) => i / 100);
  const fwd = ts.map((t) => wiggleAt(t, 3, 0.5, 2.5));
  const back = [...ts].reverse().map((t) => wiggleAt(t, 3, 0.5, 2.5)).reverse();
  assert.deepEqual(fwd, back);
  assert.ok(fwd.some((d) => Math.abs(d) > 1), 'it rocks');
  assert.ok(fwd.every((d) => Math.abs(d) <= 2.6));
  for (const t of [0, 0.5, 2.5, 3, 10]) assert.equal(wiggleAt(t, 3, 0.5, 2.5), 0);
  assert.ok(Math.abs(wiggleAt(2.49, 3, 0.5, 2.5)) < 0.05, 'nearly still just before the end');
  assert.notEqual(wiggleAt(1, 1, 0.5, 2.5), wiggleAt(1, 2, 0.5, 2.5), 'each icon on its own phase');
});

test('rows and the grid read from their params', () => {
  assert.deepEqual(rowsOf('Sounds| Allow alerts:off |Badges:ON'), [
    { label: 'Sounds', toggle: null }, { label: 'Allow alerts', toggle: false }, { label: 'Badges', toggle: true }]);
  assert.deepEqual(gridOf(4, 7, false), { cols: 4, rows: 5, n: 18, brand: 6 });
  assert.equal(gridOf(9, 7, false).cols, 4, 'an unknown column count is four');
  assert.equal(gridOf(4, 99, false).brand, 17, 'the place is held inside the grid');
  assert.equal(gridOf(5, 3, true).brand, -1, 'docked: not in the grid');
});
