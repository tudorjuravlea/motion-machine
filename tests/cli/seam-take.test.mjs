import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeFilmSeam } from '../../scripts/lib/seams.mjs';

/** Frames whose mean difference from one to the next is each of `diffs`; the cut is the third step. */
const take = (diffs) => {
  let v = 0.2;
  return [{ n: 87, luma: 0.5, px: new Float32Array([v]) }, ...diffs.map((d, i) => ({ n: 88 + i, luma: 0.5, px: new Float32Array([(v += d)]) }))];
};
const kinds = (diffs, o = { take: true }) => judgeFilmSeam(take(diffs), { first: 90, hard: true, ...o }).issues.map((i) => i.kind);
test('a take that plays on through a cut is neither early nor repeated: its own movement is not a cut', () => {
  assert.deepEqual(kinds([0.0142, 0.0256, 0.0126, 0.0001, 0.0105, 0.0115]), []);
  assert.deepEqual(kinds([0.0053, 0.0085, 0, 0.0061, 0.0072, 0.0066]), []);
});
test('a cut that comes a frame early or late is still found while a take plays', () => {
  assert.deepEqual(kinds([0.0142, 0.19, 0.0126, 0.0001, 0.0105, 0.0115]), ['offset']);
  assert.deepEqual(kinds([0.0142, 0.0126, 0, 0.19, 0.0105, 0.0115]), ['duplicate']);
  assert.deepEqual(kinds([0, 0, 0, 0, 0, 0]), ['duplicate']);
});
test('a film with no running take keeps the plain rule: a soft change before the cut is an offset', () => {
  assert.deepEqual(kinds([0, 0.0122, 0, 0, 0.0056, 0.0062], {}), ['offset']);
});
