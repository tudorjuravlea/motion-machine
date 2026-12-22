import test from 'node:test';
import assert from 'node:assert/strict';
import mod, { filterMarkup, tileSvg } from '../../patterns/entrances/halftone-cut/pattern.js';

// A bare element: what the pattern writes to it, with no page.
const el = () => ({ style: {}, dataset: { slot: 'cutout-1' }, querySelector: () => null, closest: () => null, ownerDocument: null });
const run = (p, params = {}, r = 0.7) => { const e = el(); mod.at(e, p, { params, random: () => r }); return e.style; };

test('the tile is a square the size of the dot grid with five dots', () => {
  const s = tileSvg(16);
  assert.match(s, /width="16" height="16"/);
  assert.equal((s.match(/<circle/g) ?? []).length, 5);
});

test('the filter takes its size, border and roughness from the params, clamped', () => {
  const m = filterMarkup('f', { dot: 999, border: 999, rough: 999, contrast: 999, seed: 1 });
  assert.match(m, /stdDeviation="30"/);
  assert.match(m, /width="30" height="30"/);
    assert.match(filterMarkup('f', { dot: 1, border: -4, rough: 0 }), /stdDeviation="0"/);
});

test('the same params write the same filter', () => {
  assert.equal(filterMarkup('f', { dot: 12, seed: 5 }), filterMarkup('f', { dot: 12, seed: 5 }));
  assert.notEqual(filterMarkup('f', { seed: 5 }), filterMarkup('f', { seed: 6 }));
});

test('it snaps in by whole steps: scale and turn take only a few values', () => {
  const seen = new Set();
  for (let i = 0; i <= 100; i++) seen.add(run(i / 100 * 0.999).scale);
  assert.equal(seen.size, 5);   // four steps: hidden, three in between, in place
  assert.equal(run(0).opacity, '0');
  assert.equal(run(0.3).opacity, undefined);
});

test('the same step is written whatever order the instants come in', () => {
  const ps = [0.9, 0.1, 0.5, 0.3];
  const a = ps.map((p) => JSON.stringify(run(p)));
  const b = [...ps].reverse().map((p) => JSON.stringify(run(p))).reverse();
  assert.deepEqual(a, b);
});

test('at rest nothing is written to the slot', () => {
  assert.deepEqual(run(1), {});
});

test('the dots take the accent, and bare paper leaves out the white paper and the border', () => {
  assert.match(filterMarkup('f', { ink: 'accent' }), /var\(--mm-color-accent\)/);
  assert.doesNotMatch(filterMarkup('f', { ink: 'ink' }), /--mm-color-accent/);
  const bare = filterMarkup('f', { paper: 'none' });
  assert.doesNotMatch(bare, /feGaussianBlur/);
  assert.doesNotMatch(bare, /<feMergeNode in="paper"\/><feMergeNode in="ink"\/>/);
  assert.match(filterMarkup('f', {}), /feGaussianBlur/);
});
