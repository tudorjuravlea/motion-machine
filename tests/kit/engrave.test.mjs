// entrances/engrave without a browser: the engraver's maths. Tone and line weight, the three tones, the reveal order, rest at p = 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { darkness, lineWidth, outlineWidth, ribbon, reveal, cutAt, sphere, LIGHT } from '../../patterns/entrances/engrave/burin.js';
import { SUBJECTS, NAMES } from '../../patterns/entrances/engrave/subjects.js';

const seeded = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

test('a surface facing the light is light, one turned away is dark', () => {
  assert.ok(darkness(LIGHT) < 0.12);
  assert.ok(darkness([0.5, -0.62, -0.62]) > 0.85);
});
test('the line gets heavier as the tone gets darker, and dies out in the light', () => {
  assert.equal(lineWidth(0.05, 1), 0);
  assert.ok(lineWidth(0.3, 1) < lineWidth(0.6, 1));
  assert.ok(lineWidth(0.6, 1) < lineWidth(0.95, 1));
  assert.ok(outlineWidth(0.9) > outlineWidth(0.1));
});
test('a ribbon is a closed path that is as wide as asked', () => {
  const d = ribbon([[0, 0], [10, 0]], [2, 2]);
  assert.match(d, /^M.*Z$/);
  assert.ok(d.includes('0 1') && d.includes('0 -1'));
});
test('a sphere is lit from the upper left: more ink on its lower right', () => {
  const s = sphere(50, 50, 20, { cross: false });
  const mid = (k) => k.pts.reduce((a, p) => [a[0] + p[0] / k.pts.length, a[1] + p[1] / k.pts.length], [0, 0]);
  let ul = 0, lr = 0;
  for (const k of s.strokes.filter((k) => k.kind === 'hatch')) { const [x, y] = mid(k); const ink = k.w.reduce((a, b) => a + b, 0) * k.len / k.w.length; if (x + y < 100) ul += ink; else lr += ink; }
  assert.ok(lr > ul * 1.5, `lower right ${lr} against upper left ${ul}`);
});
test('the darkest part has a second family of lines across the first', () => {
  const s = sphere(50, 50, 20);
  assert.ok(s.strokes.some((k) => k.kind === 'cross'));
  assert.ok(!sphere(50, 50, 20, { cross: false }).strokes.some((k) => k.kind === 'cross'));
});
test('every subject has parts with strokes and fills', () => {
  for (const n of NAMES) {
    const parts = SUBJECTS[n](seeded());
    assert.ok(parts.length > 3, n);
    assert.ok(parts.reduce((s, p) => s + p.strokes.length, 0) > 20, n);
  }
  assert.ok(NAMES.length >= 8);
});
test('the reveal lays ink in order: nothing at 0, more at each step, everything at 1', () => {
  const parts = SUBJECTS.key(seeded());
  const len = (p) => reveal(parts, p).reduce((s, r) => s + r.d.length, 0);
  assert.equal(len(0), 0);
  let last = 0;
  for (const p of [0.1, 0.3, 0.5, 0.8, 1]) { const l = len(p); assert.ok(l > last, `p ${p}`); last = l; }
});
test('the same answer whatever order the frames are asked in', () => {
  const a = SUBJECTS.clock(seeded()), b = SUBJECTS.clock(seeded());
  const at = (parts, p) => reveal(parts, p).map((r) => r.d).join('|');
  const fwd = [0.2, 0.55, 1].map((p) => at(a, p)), back = [1, 0.55, 0.2].map((p) => at(b, p)).reverse();
  assert.deepEqual(fwd, back);
});
test('at p = 1 every part stands whole, and asking past 1 changes nothing', () => {
  const parts = SUBJECTS.house(seeded());
  const one = reveal(parts, 1), more = reveal(parts, 1.7);
  assert.deepEqual(one, more);
  assert.ok(one.every((r) => r.fill));
});
test('a stroke cut part way ends where asked', () => {
  const k = { pts: [[0, 0], [10, 0], [20, 0]], w: [1, 1, 1] };
  const c = cutAt(k, 15);
  assert.deepEqual(c.pts[c.pts.length - 1], [15, 0]);
});
