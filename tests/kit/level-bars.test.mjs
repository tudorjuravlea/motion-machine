// The bars follow the music: up in 30 ms, down over a quarter of a beat, hit by a fixed weight, the same in any order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import levelBars, { envelope, weight, levelAt, rest, takesHalf, RISE_S } from '../../patterns/data/level-bars/pattern.js';
import { readMusic, musicAt } from '../../runtime/kit/music.js';

const BEAT = 0.5;
const music = readMusic(null, { bpm: 120 });

test('a hit rises in 30 ms, then falls to nothing over a quarter of a beat', () => {
  assert.equal(envelope(-0.1, BEAT), 0);
  assert.equal(envelope(0, BEAT), 0);
  assert.ok(Math.abs(envelope(RISE_S / 2, BEAT) - 0.5) < 1e-9);
  assert.equal(envelope(RISE_S, BEAT), 1);
  assert.ok(Math.abs(envelope(RISE_S + BEAT * 0.125, BEAT) - 0.5) < 1e-9);
  assert.equal(envelope(RISE_S + BEAT * 0.25, BEAT), 0);
  assert.equal(envelope(BEAT, BEAT), 0);
});

test('the weight of a hit is fixed by (seed, bar, hit) and stays between 0.45 and 1', () => {
  assert.equal(weight(2, 5, 7), weight(2, 5, 7));
  assert.notEqual(weight(2, 5, 7), weight(2, 6, 7));
  assert.notEqual(weight(2, 5, 7), weight(2, 5, 8));
  for (let i = 0; i < 12; i++) for (let k = 0; k < 40; k++) { const w = weight(i, k, 7); assert.ok(w >= 0.45 && w <= 1); }
});

test('a bar is at its floor between hits and at its tallest just after one', () => {
  const o = { floor: 0.12, seed: 7, every: 'beat' };
  assert.equal(levelAt(0, 9, musicAt(music, 3 * BEAT + 0.4), o), 0.12);
  const top = levelAt(0, 9, musicAt(music, 3 * BEAT + RISE_S), o);
  assert.ok(top > 0.5 && top <= 1, String(top));
  const mid = levelAt(0, 9, musicAt(music, 3 * BEAT + RISE_S + 0.05), o);
  assert.ok(mid < top && mid > 0.12);
});

test('the upper bars take the half beats and the low bars do not', () => {
  assert.equal(takesHalf(0, 9), false);
  assert.equal(takesHalf(8, 9), true);
  const half = musicAt(music, 4 * BEAT + BEAT / 2 + RISE_S);
  assert.equal(levelAt(0, 9, half, { every: 'half' }), 0.12, 'a low bar is at rest on the half beat');
  assert.ok(levelAt(8, 9, half, { every: 'half' }) > 0.4, 'an upper bar is hit');
  assert.equal(levelAt(8, 9, half, { every: 'beat' }), 0.12, 'on `beat` no bar takes the half beat');
});

test('the same height at an instant in any order of asking', () => {
  const ts = [7.31, 0.02, 3.5, 3.52, 12.2, 0.02, 7.31];
  const o = { floor: 0.12, seed: 3, every: 'half' };
  const first = ts.map((t) => Array.from({ length: 9 }, (_, i) => levelAt(i, 9, musicAt(music, t), o)));
  const back = [...ts].reverse().map((t) => Array.from({ length: 9 }, (_, i) => levelAt(i, 9, musicAt(music, t), o))).reverse();
  assert.deepEqual(first, back);
});

test('with no music every bar stands still at a resting height above the floor', () => {
  for (let i = 0; i < 9; i++) { const r = levelAt(i, 9, null, { floor: 0.12 }); assert.equal(r, rest(i, 9, 0.12)); assert.ok(r > 0.12 && r < 0.4); }
});

test('the pattern writes its bars from the music, and rests in a deck', () => {
  const make = () => { const kids = []; return { style: { setProperty() {} }, classList: { add() {} }, ownerDocument: { createElement: () => ({ style: {}, append() {} , className: '' }) }, replaceChildren() {}, append(r) { kids.push(r); }, kids }; };
  const el = make();
  levelBars.at(el, 1, { params: {}, deck: true, t: 3.1 });
  assert.equal(el.kids.length, 1);
  const hit = make(); let rows = [];
  hit.ownerDocument.createElement = () => { const o = { style: {}, className: '', kids: [], append(...c) { o.kids.push(...c); } }; rows.push(o); return o; };
  levelBars.at(hit, 1, { params: { bars: 4, every: 'beat' }, t: 3 * BEAT + RISE_S, music: (t) => musicAt(music, t) });
  const bars = rows.filter((r) => r.className.includes('__bar'));
  assert.equal(bars.length, 4);
  assert.ok(bars.every((b) => /%$/.test(b.style.height)));
});
