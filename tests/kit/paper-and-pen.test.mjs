// The geometry of the hand-made patterns, with no browser: the tear's opening (transitions/tear), the pen's redrawn
// path (entrances/pen) and where a piece of paper waits outside the frame (entrances/paper-land).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { opening } from '../../patterns/transitions/tear/pattern.js';
import { scalePath } from '../../patterns/entrances/pen/pattern.js';
import { startOf } from '../../patterns/entrances/paper-land/pattern.js';

const inside = (pts, x, y) => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const area = (pts) => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0)) / 2;

for (const [W, H] of [[1080, 1920], [1920, 1080], [1080, 1080]]) {
  for (const shape of ['hole', 'slit', 'band', 'burst']) {
    test(`tear ${shape} at ${W}x${H}: opens from nothing, only widens, and ends holding the whole frame`, () => {
      for (const seed of [1, 2, 9]) for (const rough of [0.3, 1, 2]) {
        const at = (q) => opening(W, H, q, { shape, seed, rough });
        assert.ok(area(at(0)) < W * H * 0.001, 'shut at the start');
        let last = 0;
        for (const q of [0.1, 0.25, 0.5, 0.75, 1]) { const a = area(at(q)); assert.ok(a > last, `wider at ${q}`); last = a; }
        const end = at(1);
        for (const [x, y] of [[1, 1], [W - 1, 1], [1, H - 1], [W - 1, H - 1], [W / 2, H / 2]]) assert.ok(inside(end, x, y), `${x},${y} is open at the end (seed ${seed}, rough ${rough})`);
      }
    });
  }
}

test('tear: the same seed tears the same edge, another seed another', () => {
  const at = (seed) => JSON.stringify(opening(1080, 1920, 0.4, { seed }));
  assert.equal(at(3), at(3));
  assert.notEqual(at(3), at(4));
});

test('pen: a path is stretched by x and y apart, whatever its commands', () => {
  assert.equal(scalePath('M 10 20 L 30 40', 2, 3), 'M 20 60 L 60 120');
  assert.equal(scalePath('M0 0C1 2 3 4 -5 6Z', 10, 100), 'M0 0C10 200 30 400 -50 600Z');
});

test('paper-land: a piece waits wholly outside the edge it comes from', () => {
  const box = { x0: 100, y0: 300, x1: 500, y1: 700 }, W = 1080, H = 1920;
  for (const from of ['top', 'bottom', 'left', 'right']) {
    const [dx, dy] = startOf(box, W, H, from, 40);
    const b = { x0: box.x0 + dx, x1: box.x1 + dx, y0: box.y0 + dy, y1: box.y1 + dy };
    assert.ok(b.x1 <= 0 || b.x0 >= W || b.y1 <= 0 || b.y0 >= H, `${from}: nothing of it shows`);
  }
});
