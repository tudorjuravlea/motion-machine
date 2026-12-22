// text/marker-sweep without a browser: where the head of the stroke is while a phrase is said, the stroke it leaves on each
// line, and the band's edges. Pure; the same answer in any order of asking, and the finished stroke at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { head, strokes, band, jitter } from '../../patterns/text/marker-sweep/pattern.js';
import { random } from '../../runtime/kit/random.js';

// three words said at 1.0, 1.5 and 2.5 s, the first two on line 0 and the third on line 1
const words = [
  { s: 1.0, e: 1.4, line: 0, left: 0, right: 100 },
  { s: 1.5, e: 1.9, line: 0, left: 120, right: 260 },
  { s: 2.5, e: 2.9, line: 1, left: 0, right: 80 },
];
const lines = [{ x0: -5, x1: 265, y0: 10, y1: 60 }, { x0: -5, x1: 85, y0: 70, y1: 120 }];

test('before the first word the stroke is not begun; it crosses a word while it is said', () => {
  assert.equal(head(words, 0.5), null);
  assert.equal(head(words, 0.999), null);
  assert.deepEqual(head(words, 1.0), { line: 0, x: 0 });
  assert.deepEqual(head(words, 1.2), { line: 0, x: 50 });
  assert.deepEqual(head(words, 1.4), { line: 0, x: 100 });
});

test('between words the head moves from the right edge of one to the left edge of the next; down a line it waits', () => {
  const h = head(words, 1.45);
  assert.equal(h.line, 0);
  assert.ok(h.x > 100 && h.x < 120, `moving across the gap (${h.x})`);
  assert.deepEqual(head(words, 2.2), { line: 0, x: 260 });
  const dn = head(words, 2.7);
  assert.equal(dn.line, 1); assert.ok(Math.abs(dn.x - 40) < 1e-9);
});

test('after the last word the head rests at its right edge', () => {
  assert.deepEqual(head(words, 3.5), { line: 1, x: 80 });
  assert.deepEqual(head(words, 100), { line: 1, x: 80 });
});

test('the head never moves back: x grows along a line and a line never drops back', () => {
  let prev = { line: 0, x: -Infinity };
  for (let t = 1.0; t <= 3.2; t += 0.05) {
    const h = head(words, t);
    assert.ok(h.line > prev.line || (h.line === prev.line && h.x >= prev.x - 1e-9), `t ${t}`);
    prev = h;
  }
});

test('the stroke on each line: earlier lines whole, the head\'s line to the head, later lines none; done is every line whole', () => {
  assert.deepEqual(strokes(lines, null), [null, null]);
  assert.deepEqual(strokes(lines, { line: 0, x: 50 }), [{ x0: -5, x1: 50 }, null]);
  assert.deepEqual(strokes(lines, { line: 1, x: 40 }), [{ x0: -5, x1: 265 }, { x0: -5, x1: 40 }]);
  assert.deepEqual(strokes(lines, 'all'), [{ x0: -5, x1: 265 }, { x0: -5, x1: 85 }]);
  assert.deepEqual(strokes(lines, { line: 1, x: 85 })[1], { x0: -5, x1: 85 });
});

test('the same answer in any order of asking', () => {
  const ts = [2.7, 1.2, 3.3, 1.45, 0.2, 2.2];
  const fwd = ts.map((t) => JSON.stringify(head(words, t)));
  assert.deepEqual([...ts].reverse().map((t) => JSON.stringify(head(words, t))).reverse(), fwd);
});

test('the edges are uneven but the same numbers wherever the stroke has got to', () => {
  const j = jitter(270, 50, random('slot'));
  const short = band(-5, 200, 10, 60, j), long = band(-5, 265, 10, 60, j);
  assert.notEqual(short, long);
  assert.equal(band(-5, 265, 10, 60, j), long, 'a pure function of its arguments');
  const topOf = (d, x) => d.match(/[\d.-]+ [\d.-]+/g).map((s) => s.split(' ').map(Number)).find(([px]) => Math.abs(px - x) < 1e-6);
  const a = topOf(short, -5 + j.cell * 1), b = topOf(long, -5 + j.cell * 1);
  assert.ok(a && b && a[1] === b[1], 'a point of the top edge is where it was before the stroke grew');
  const ys = long.match(/[\d.-]+ [\d.-]+/g).map((s) => Number(s.split(' ')[1]));
  assert.ok(new Set(ys).size > 6, 'ragged, not straight');
  assert.equal(band(5, 5, 10, 60, j), '', 'no width, no stroke');
});

test('the band stays on its line: its edges lie within the line box and the slanted ends', () => {
  const j = jitter(270, 50, random('x'));
  const nums = band(-5, 265, 10, 60, j, 2).match(/[\d.-]+ [\d.-]+/g).map((s) => s.split(' ').map(Number));
  for (const [x, y] of nums) assert.ok(x >= -5 - 1e-6 && x <= 265 + 1e-6 && y > 10 - 50 * 0.2 && y < 60 + 50 * 0.2, `${x},${y}`);
});
