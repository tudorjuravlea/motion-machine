import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, lengthOf, roomOf, schedule } from '../../patterns/entrances/drawn-room/rooms.js';

const FRAMES = [[1080, 1920], [1080, 1080], [1920, 1080]];

test('every room has something behind and something in front, one or two things in the accent, in every frame', () => {
  for (const kind of ROOMS) for (const place of ['back', 'front']) for (const [W, H] of FRAMES) {
    const s = roomOf(kind, place, W, H);
    assert.ok(s.length >= 5, `${kind} ${place}`);
    assert.ok(s.some((x) => x.tone === 'accent'), `${kind} ${place} has no accent`);
    for (const x of s) { assert.ok(lengthOf(x) > 0); for (const v of (x.round ?? x.pts.flat())) assert.ok(Number.isFinite(v)); }
  }
});

test('the pens share the strokes: each is drawn once, inside the time, and all are whole at the end', () => {
  for (const kind of ROOMS) {
    const s = roomOf(kind, 'back', 1080, 1920), plan = schedule(s);
    assert.equal(plan.length, s.length);
    assert.equal(Math.max(...plan.map((x) => x[1])), 1);
    for (const [a, b] of plan) assert.ok(a >= 0 && b > a && b <= 1);
    assert.deepEqual(schedule(roomOf(kind, 'back', 1080, 1920)), plan);
  }
});
