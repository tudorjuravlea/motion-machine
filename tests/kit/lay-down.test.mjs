// A thing lands: larger and turned at the start, level at its own size at the end, never past its place; same answer in any order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import layDown, { pose } from '../../patterns/entrances/lay-down/pattern.js';

test('it starts larger, turned and high, and ends at its own size, level and down', () => {
  const a = pose(0, { turn: 5, size: 1.14, side: 1 }), b = pose(1, { turn: 5, size: 1.14, side: 1 });
  assert.ok(Math.abs(a.scale - 1.14) < 1e-9 && a.turn === 5 && a.lift === 1);
  assert.deepEqual(b, { scale: 1, turn: 0, lift: 0 });
});

test('the size, the turn and the shadow close in together and never go back out', () => {
  let last = pose(0, { side: 1 });
  for (let p = 0.02; p <= 1.0001; p += 0.02) { const g = pose(p, { side: 1 }); assert.ok(g.scale <= last.scale && g.turn <= last.turn && g.lift <= last.lift); last = g; }
});

test('it never passes its place: past p = 1 and before p = 0 the pose is clamped', () => {
  assert.deepEqual(pose(1.7, { side: -1 }), pose(1, { side: -1 }));
  assert.deepEqual(pose(-3, { side: -1 }), pose(0, { side: -1 }));
  assert.ok(pose(0.5, { side: -1 }).turn < 0, 'the other side turns the other way');
});

test('the same pose in any order', () => {
  const ps = [0.8, 0.1, 1, 0, 0.4, 0.1];
  assert.deepEqual(ps.map((p) => pose(p)), [...ps].reverse().map((p) => pose(p)).reverse());
});

test('at rest nothing is left written; in the air the element carries the lift', () => {
  const el = { style: { scale: '1.1', rotate: '3deg', opacity: '0.5', props: {}, setProperty(k, v) { this.props[k] = v; }, removeProperty(k) { delete this.props[k]; } } };
  layDown.at(el, 0.3, { params: {}, random: () => 0.1 });
  assert.ok(Number(el.style.scale) > 1 && el.style.props['--mm-lay-lift']);
  layDown.at(el, 1, { params: {}, random: () => 0.1 });
  assert.equal(el.style.scale, 'none'); assert.equal(el.style.rotate, 'none'); assert.equal(el.style.opacity, '');
  assert.equal(el.style.props['--mm-lay-lift'], undefined);
});
