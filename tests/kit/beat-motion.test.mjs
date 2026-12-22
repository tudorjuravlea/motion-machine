// What moves with the music: entrances/beat-pop, entrances/beat-fall and moves/ring, as pure functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMusic, musicAt } from '../../runtime/kit/music.js';
import { popAt } from '../../patterns/entrances/beat-pop/pattern.js';
import { heap, liftAt } from '../../patterns/entrances/beat-fall/pattern.js';
import { seatAt, turnedAt } from '../../patterns/moves/ring/pattern.js';

const m = readMusic(null, { bpm: 120 }), at = (t) => musicAt(m, t), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const rnd = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test('a pop is largest on the beat, at rest before the next, and nothing without music', () => {
  assert.ok(popAt(at(1.03), { amount: 0.1 }).scale > 1.09 && popAt(at(1.48), { amount: 0.1 }).scale < 1.01);
  assert.deepEqual(popAt(null, { amount: 0.1 }), { scale: 1, turn: 0 });
  near(popAt(at(1.4), { tip: 6 }).turn, -popAt(at(1.9), { tip: 6 }).turn);
});

test('a fall lands on the beat, hops land on the beat and its halves, and it ends lying still', () => {
  const o = { drop: 1000, beat: 0.5 };
  near(liftAt(-0.5, o), 1000); near(liftAt(0, o), 0);
  assert.ok(liftAt(-0.25, o) > 700, 'it speeds up as it falls');
  near(liftAt(0.5, o), 0); near(liftAt(0.75, o), 0); near(liftAt(0.875, o), 0);
  const top = liftAt(0.25, o);
  assert.ok(top > 80 && top < 200 && liftAt(0.625, o) < top / 3, `each hop is lower: ${top}`);
  assert.equal(liftAt(3, o), 0);
  near(liftAt(0.25, { ...o, bounce: 'low' }), 0);
});

test('a heap: nothing overlaps, nothing leaves the box, and every object has something under it when it lands', () => {
  for (const shape of ['disc', 'tile']) {
    const { size, seats } = heap({ w: 1000, h: 1600, across: 6, fill: 0.5, shape }, rnd());
    assert.ok(seats.length > 15);
    seats.forEach((s, i) => {
      assert.ok(s.x - size / 2 >= -1e-6 && s.x + size / 2 <= 1000 + 1e-6 && s.y - size / 2 >= 800 - 1e-6);
      for (const o of seats.slice(0, i)) assert.ok(Math.hypot(o.x - s.x, o.y - s.y) >= size - 1e-6);
      if (s.row) assert.ok(seats.slice(0, i).filter((o) => o.row === s.row - 1 && Math.abs(o.x - s.x) < size * 0.6).length >= (shape === 'disc' && s.x > size * 0.6 && s.x < 1000 - size * 0.6 ? 2 : 1), `${shape} ${i} hangs`);
    });
    assert.deepEqual(heap({ w: 1000, h: 1600, across: 6, fill: 0.5, shape }, rnd()).seats, seats);
  }
});

test('a ring: seats are spread evenly, half of them behind, and on the beat it stands still between steps', () => {
  const s = Array.from({ length: 6 }, (_, i) => seatAt(i, 6, 0.04));
  assert.equal(s.filter((x) => x.front).length, 3);
  near(s.reduce((a, x) => a + x.x, 0), 0, 1e-3);
  near(turnedAt(2, 6, { turns: 0.1 }), 0.2);
  const step = (u) => turnedAt(u, 6, { on: 'beat', beats: 2 }, at);
  near(step(0.4), 1 / 6); near(step(0.9), 1 / 6); near(step(1.45), 2 / 6);
});
