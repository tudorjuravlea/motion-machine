// The drawings are functions of progress and time: loose and wandering, then in the open grid; a balance that tips; ice that rises.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import stepDrawing, { LENGTH_S, looseAt, gridAt, freezeAt, beamAngle, iceLift } from '../../patterns/data/step-drawing/pattern.js';

test('the loose pack is closer together than the open grid, and wanders', () => {
  const span = (f) => { const xs = Array.from({ length: 16 }, (_, k) => f(k)[0]); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(span((k) => looseAt(k, 0)) < span(gridAt), 'the pack takes less room than the grid');
  assert.notDeepEqual(looseAt(5, 0), looseAt(5, 0.7), 'a molecule has moved after 0.7 s');
  const [x, y] = looseAt(5, 0), [x2, y2] = looseAt(5, 123.4);
  assert.ok(Math.hypot(x - x2, y - y2) < 120, 'it wanders about its place and does not fly off');
});

test('freezing runs from the loose pack to the exact grid and ends still', () => {
  for (let k = 0; k < 16; k++) {
    assert.deepEqual(freezeAt(k, 0, 3.3), looseAt(k, 3.3));
    const [x, y] = freezeAt(k, 1, 3.3), [gx, gy] = gridAt(k);
    assert.ok(Math.hypot(x - gx, y - gy) <= 2.5 * Math.SQRT2 + 1e-9, 'in the grid it only shivers about its place');
    const [x2, y2] = freezeAt(k, 1, 9.9);
    assert.ok(Math.hypot(x2 - gx, y2 - gy) <= 2.5 * Math.SQRT2 + 1e-9);
  }
});

test('step one and step two differ from their first frame: the pack is not the grid', () => {
  assert.notDeepEqual(looseAt(0, 0), gridAt(0));
  assert.notDeepEqual(freezeAt(6, 0.3, 1), gridAt(6));
});

test('the balance tips from level to its angle and stops', () => {
  assert.equal(beamAngle(0), 0);
  assert.equal(beamAngle(1), -9);
  assert.equal(beamAngle(1.5), -9);
  assert.ok(Math.abs(beamAngle(1, -9, 1.3) - -9) <= 0.9 + 1e-9 && beamAngle(1, -9, 1.3) !== -9, 'it sways a little once down');
  assert.equal(beamAngle(0, -9, 1.3), 0, 'and is level before it starts');
  assert.equal(beamAngle(1, 12), 12);
  for (let p = 0.05; p <= 1; p += 0.05) assert.ok(beamAngle(p) <= beamAngle(p - 0.05) + 1e-9);
});

test('the ice rises from the bottom to the surface and bobs only once it is up', () => {
  assert.equal(iceLift(0, 5), 0);
  assert.ok(Math.abs(iceLift(1, 0) - 1) < 1e-9);
  assert.ok(iceLift(1, 0.65) !== iceLift(1, 0));
  assert.ok(Math.abs(iceLift(0.05, 0.65) - iceLift(0.05, 0)) < 0.01);
});

test('the same drawing in any order of asking', () => {
  const asks = [[0.3, 2.2], [1, 9], [0, 0], [0.3, 2.2]];
  const f = ([p, t]) => [0, 5, 10].map((k) => freezeAt(k, p, t));
  assert.deepEqual(asks.map(f), [...asks].reverse().map(f).reverse());
});

test('the pattern writes one svg in the element, and a still one in a deck', () => {
  const made = [];
  const doc = { createElementNS: (ns, n) => { const o = { n, attrs: {}, kids: [], setAttribute(k, v) { o.attrs[k] = v; }, append(...c) { o.kids.push(...c); } }; made.push(o); return o; } };
  const mk = () => { const e = { ownerDocument: doc, classList: { add() {} }, kids: [], replaceChildren(...c) { e.kids = c; } }; return e; };
  for (const subject of ['water', 'freeze', 'balance', 'float']) {
    const a = mk(); stepDrawing.at(a, 1, { params: { subject }, t: 2, deck: true });
    assert.equal(a.kids.length, 1); assert.equal(a.kids[0].n, 'svg');
  }
});

test('the entrance lasts as long as the step takes to happen', () => {
  assert.equal(stepDrawing.durationOf({ subject: 'freeze' }), LENGTH_S.freeze);
  assert.ok(stepDrawing.durationOf({ subject: 'water' }) < stepDrawing.durationOf({ subject: 'balance' }));
  assert.equal(stepDrawing.durationOf({}), LENGTH_S.water);
});

test('dur sets the length, kept between 0.5 and 8 s', () => {
  assert.equal(stepDrawing.durationOf({ subject: 'freeze', dur: 1.7 }), 1.7);
  assert.equal(stepDrawing.durationOf({ subject: 'freeze', dur: 99 }), 8);
  assert.equal(stepDrawing.durationOf({ subject: 'freeze', dur: 0.1 }), 0.5);
});
