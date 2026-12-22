// entrances/pixel-run's maths: the stepped clock, the hop, the scroll that stops, the block that rises out of the
// hero's way, the coin and the count: the same answer out of order, and still at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import pattern, { AIR, CLEAR_HOPS, PLATFORMS, STEPS_PER_S, coinAt, countAt, heroAt, heroRows, hop, instantsOf, riseAt, scrollLeft, scrollOf, stepped, tonesOf } from '../../patterns/entrances/pixel-run/pattern.js';

test('the hero clock steps 12 times a second and a step starts at the anchor', () => {
  assert.equal(stepped(1.3, 1.3), 1.3);
  assert.ok(stepped(1.3 - 1e-3, 1.3) < 1.3 - 1 / STEPS_PER_S + 1e-9);
  for (let u = 0; u < 3; u += 0.037) assert.ok(stepped(u, 0.5) <= u + 1e-9 && u - stepped(u, 0.5) < 1 / STEPS_PER_S + 1e-9);
});

test('a hop leaves the ground, peaks above the block and lands on it', () => {
  const h = hop({ up: 9, peak: 13 });
  assert.equal(h.at(0), 0);
  assert.equal(h.at(AIR), 9);
  assert.ok(Math.abs(h.v0 * AIR - 0.5 * h.g * AIR * AIR - 9) < 1e-9);
  assert.ok(Math.abs(Math.max(...Array.from({ length: 500 }, (_, i) => h.at((i / 500) * AIR))) - 13) < 0.01);
});

test('the scroll only slows, meets itself where the braking starts and is still from the stop', () => {
  const s = { speed: 100, stop: 2, decel: 0.5 };
  assert.equal(scrollLeft(2, s), 0);
  assert.equal(scrollLeft(9, s), 0);
  assert.ok(Math.abs(scrollLeft(1.5 - 1e-9, s) - scrollLeft(1.5 + 1e-9, s)) < 1e-4);
  for (let u = 0.01; u < 2.5; u += 0.01) assert.ok(scrollLeft(u, s) <= scrollLeft(u - 0.01, s) + 1e-9);
});

test('the hero is on the block exactly as its words arrive, whatever order it is asked in', () => {
  const ins = instantsOf('level', { step: 1.4 });
  const at = (u) => heroAt('level', u, ins, { up: 9 });
  const late = at(3);
  const landed = at(1.4);
  assert.deepEqual([landed.pose, landed.lift], ['land', 9]);
  assert.equal(at(1.4 - 1e-3).pose, 'jump');
  assert.deepEqual(at(3), late);
  assert.deepEqual([late.pose, late.lift, late.dx === 0], ['stand', 9, true]);
});

test('the block is whole before the landing and never taller than the hero has jumped', () => {
  const land = 1.4, up = 9, h = hop({ up, peak: up + 4 });
  assert.equal(riseAt(land - AIR, land), 0);
  assert.equal(riseAt(land - 1 / STEPS_PER_S, land), 1);
  for (let u = land - AIR; u < land; u += 0.01) assert.ok(riseAt(u, land) * up <= h.at(stepped(u, land) - (land - AIR)) + 1e-9);
});

test('a problem hits as the crate first touches; a goal is reached as its words arrive; the world stops', () => {
  const t = instantsOf('trouble', { problem: 0.9, fall: 0.5 });
  assert.equal(t.hit, 1.4);
  assert.equal(heroAt('trouble', 1.4, t).pose, 'hurt');
  assert.equal(heroAt('trouble', 1.3, t).pose, 'run');
  const g = instantsOf('goal', { goal: 2 });
  assert.equal(heroAt('goal', 2, g).pose, 'cheer');
  assert.equal(scrollLeft(2, scrollOf('goal', g, 100)), 0);
});

test('the coin rises, flies to the score and is gone; the score counts to the fact and stays', () => {
  const to = { x: 10, y: 20 };
  assert.equal(coinAt(-0.1, { to }).show, false);
  assert.equal(coinAt(0.4, { to }).y, 7);
  assert.equal(coinAt(5, { to }).show, false);
  assert.equal(countAt(-1, 100, 200), 100);
  assert.equal(countAt(0.34, 100, 200), 200);
  assert.equal(countAt(9, 100, 200), 200);
});

test('the clear scene sounds its two landings; the crate sounds each contact, quieter', () => {
  assert.deepEqual(pattern.contactsOf({ moment: 'clear' }).map((c) => c.t), CLEAR_HOPS.map(([, b]) => b));
  const crate = pattern.contactsOf({ moment: 'crate' });
  assert.equal(crate[0].t, 0.5);
  assert.ok(crate.length > 1 && crate[1].levelDb < crate[0].levelDb);
  assert.equal(pattern.durationOf({ moment: 'level' }), 1.4);
});

test('every row of the hero is as wide as the last, and the tones are roles and mixes of them', () => {
  for (const [pose, eyes] of [['stand', 'open'], ['land', 'happy'], ['hurt', 'shut']]) assert.equal(new Set(heroRows(pose, eyes).map((r) => r.length)).size, 1);
  const roles = { canvas: '#ffffff', ink: '#000000', muted: '#808080', surface: '#f0f0f0', line: '#c0c0c0', accent: '#ff0000', accentInk: '#ffffff' };
  const T = tonesOf((r) => roles[r]);
  assert.equal(T.body, '#ff0000');
  assert.equal(tonesOf((r) => roles[r], { body: 'ink' }).body, '#000000');
  assert.equal(T.dark, '#000000');
  assert.equal(PLATFORMS.tall.length > 2, true);
});
