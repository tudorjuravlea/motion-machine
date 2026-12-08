// `mm stills --at / --count` (SPEC §8): which instants are photographed, which requests are refused,
// and which scene a caption names. Pure: no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AT_MAX, instantsOf, leavingAt, sceneAt } from '../scripts/stills.mjs';
import { UsageError } from '../scripts/lib/cli.mjs';

const film = { kind: 'film', duration: 9, presses: null, scenes: [{ id: 'a', start: 0, end: 3 }, { id: 'b', start: 3, end: 9 }] };
const deck = { kind: 'deck', duration: null, presses: 3, scenes: [{ id: 'a', start: 0, end: 2 }, { id: 'b', start: 2, end: 3 }] };
const refused = (flags, sched, re) => assert.throws(() => instantsOf(flags, sched), (e) => e instanceof UsageError && e.exitCode === 2 && re.test(e.message) && !e.message.includes('\n'));

test('--at: the instants as typed, in the order typed', () => {
  assert.deepEqual(instantsOf({ at: '0,2.5,9' }, film), [0, 2.5, 9]);
  assert.deepEqual(instantsOf({ at: '9, 0 ,0' }, film), [9, 0, 0]);
  assert.deepEqual(instantsOf({ at: '1.5,3' }, deck), [1.5, 3], 'a deck instant is a press, whole or part-way');
});

test('--count: evenly spread, first and last included', () => {
  assert.deepEqual(instantsOf({ count: '2' }, film), [0, 9]);
  assert.deepEqual(instantsOf({ count: '4' }, film), [0, 3, 6, 9]);
  assert.deepEqual(instantsOf({ count: '3' }, { ...film, duration: 1 }), [0, 0.5, 1]);
  assert.deepEqual(instantsOf({ count: '4' }, { ...film, duration: 10 }), [0, 3.333, 6.667, 10]);
});

test('--count on a deck: whole presses, each once', () => {
  assert.deepEqual(instantsOf({ count: '2' }, deck), [0, 3]);
  assert.deepEqual(instantsOf({ count: '4' }, deck), [0, 1, 2, 3]);
  assert.deepEqual(instantsOf({ count: '9' }, deck), [0, 1, 2, 3]);
});

test('refused, each with one line and exit code 2', () => {
  refused({ at: '1', count: '3' }, film, /--at and --count/);
  for (const at of ['', 'a', '1,,2', '1;2', '-1', '1e3', '0x10', '1.', '.5', 'NaN']) refused({ at }, film, /--at takes numbers/);
  refused({ at: '0,9.001' }, film, /9\.001.*9 s/);
  refused({ at: '4' }, deck, /4.*3 presses/);
  refused({ at: Array.from({ length: AT_MAX + 1 }, () => '1').join(',') }, film, new RegExp(`at most ${AT_MAX}`));
  assert.equal(instantsOf({ at: Array.from({ length: AT_MAX }, () => '1').join(',') }, film).length, AT_MAX);
  for (const count of ['1', '0', '25', '2.5', 'x', '']) refused({ count }, film, /--count takes a whole number/);
});

test('with no schedule the request is judged on its own: a bad one is refused before a piece is opened', () => {
  refused({ at: '1', count: '3' }, undefined, /--at and --count/);
  refused({ at: 'x' }, undefined, /--at takes numbers/);
  refused({ count: '1' }, undefined, /--count/);
  assert.doesNotThrow(() => instantsOf({ at: '0,500' }));
  assert.doesNotThrow(() => instantsOf({ count: '24' }));
});

test('the scene on screen: a film scene owns [start, end), a deck scene the presses (start, end]', () => {
  assert.deepEqual([0, 2.999, 3, 8, 9].map((t) => sceneAt(film, t)), ['a', 'a', 'b', 'b', 'b']);
  assert.deepEqual([0, 1, 2, 2.5, 3].map((t) => sceneAt(deck, t)), ['a', 'a', 'a', 'b', 'b']);
  assert.equal(sceneAt({ kind: 'film', duration: 2 }, 1), null, 'a schedule with no scene list names none');
});

test('during a timed cut the scene before is still leaving: a film for cut.d seconds, a deck for that much of the cut press', () => {
  const cut = { kind: 'film', duration: 9, scenes: [{ id: 'a', start: 0, end: 3, cut: { d: 0 } }, { id: 'b', start: 3, end: 9, cut: { d: 0.4 } }] };
  assert.deepEqual([2.9, 3, 3.39, 3.4, 9].map((t) => leavingAt(cut, t)), [null, 'a', 'a', null, null]);
  assert.deepEqual([3, 3.39].map((t) => sceneAt(cut, t)), ['b', 'b']);
  const pressed = { kind: 'deck', presses: 3, pressLengths: [0, 1, 1, 2], scenes: [{ id: 'a', start: 0, end: 2, cut: { d: 0 } }, { id: 'b', start: 2, end: 3, cut: { d: 0.5 } }] };
  assert.deepEqual([2, 2.1, 2.24, 2.25, 3].map((t) => leavingAt(pressed, t)), [null, 'a', 'a', null, null]);
  assert.equal(leavingAt(film, 3), null, 'a hard cut leaves nothing behind');
});
