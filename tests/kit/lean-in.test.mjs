// moves/lean-in without a browser: the pose that puts a phrase at a height of the frame, the page always covering the frame,
// and the way between two poses. Pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poseOn, between, WIDE } from '../../patterns/moves/lean-in/pattern.js';

const W = 1080, H = 1920;

test('the focus stands at the middle of the frame across and at the chosen height down', () => {
  const m = poseOn(W, H, 540, 900, 1.5, 0.42);
  assert.equal(m.s, 1.5);
  assert.ok(Math.abs(m.s * 540 + m.tx - W / 2) < 1e-9, 'across');
  assert.ok(Math.abs(m.s * 900 + m.ty - H * 0.42) < 1e-9, 'down');
});

test('the page always covers the frame: a focus near an edge stops at the edge, in every format and zoom', () => {
  for (const [w, h] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    for (const zoom of [1.1, 1.5, 2.2]) for (const [cx, cy] of [[0, 0], [w, h], [w / 2, h / 2], [30, h - 20], [w - 10, 5]]) {
      const m = poseOn(w, h, cx, cy, zoom, 0.42);
      assert.ok(m.tx <= 1e-9 && m.tx >= w - m.s * w - 1e-9, `x ${w}x${h} ${zoom} ${cx},${cy}`);
      assert.ok(m.ty <= 1e-9 && m.ty >= h - m.s * h - 1e-9, `y ${w}x${h} ${zoom} ${cx},${cy}`);
    }
  }
});

test('a zoom under 1 is the whole page', () => {
  assert.deepEqual(poseOn(W, H, 100, 100, 0.8, 0.42), { s: 1, tx: 0, ty: 0 });
  assert.deepEqual(WIDE, { s: 1, tx: 0, ty: 0 });
});

test('between two poses the scale and the shift move in a straight line, from one to the other, and the page still covers the frame', () => {
  const a = poseOn(W, H, 300, 700, 1.5, 0.42), b = poseOn(W, H, 800, 1500, 1.5, 0.42);
  assert.deepEqual(between(a, b, 0), a);
  assert.deepEqual(between(a, b, 1), b);
  for (let q = 0; q <= 1; q += 0.1) {
    const m = between(a, b, q);
    assert.ok(m.tx <= 1e-9 && m.tx >= W - m.s * W - 1e-9 && m.ty <= 1e-9 && m.ty >= H - m.s * H - 1e-9, `covers at ${q}`);
  }
});

test('a scene that starts where the last one ended: the same pose, so a hard cut between them does not jump', () => {
  const end = poseOn(W, H, 400, 800, 1.5, 0.42);
  assert.deepEqual(between(end, poseOn(W, H, 700, 1300, 1.5, 0.42), 0), end);
});

test('the same answer in any order of asking', () => {
  const a = WIDE, b = poseOn(W, H, 500, 1000, 1.6, 0.4), qs = [0.9, 0.1, 0.5, 0, 1, 0.3];
  const first = qs.map((q) => between(a, b, q));
  assert.deepEqual([...qs].reverse().map((q) => between(a, b, q)).reverse(), first);
});
