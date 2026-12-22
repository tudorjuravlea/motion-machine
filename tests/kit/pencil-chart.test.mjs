// data/pencil-chart, the pure half: the scale starts at zero, the pencil's tip is the end of the stroke being drawn, a figure
// lands at its time, the same answer in any order, and everything is drawn and still at rest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pencilK, splitLabels, fitLands, parseValues, niceMax, geometry, timeline, pointOn, stateAt, tipAt, fallK, LAND_S, MIN_GAP_S } from '../../patterns/data/pencil-chart/pattern.js';

const VALUES = [12, 18, 25, 31, 44];
const LANDS = [2.1, 3.2, 4.3, 5.4, 6.5];
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
const build = (type) => { const geo = geometry(type, VALUES, 1000, 1240); return { geo, model: timeline(geo, LANDS) }; };

test('figures are read from zero, never below it', () => {
  assert.deepEqual(parseValues('3, 5;8'), [3, 5, 8]);
  assert.deepEqual(parseValues('-4,2'), [0, 2]);
  assert.equal(parseValues('1,2,3,4,5,6,7,8,9,10').length, 8);
});

test('the scale starts at zero: a zero figure stands on the baseline, the top holds the largest', () => {
  const g = geometry('bars', [0, 40], 1000, 1000);
  near(g.ys[0], g.y0);
  assert.ok(g.ys[1] > g.y1 && g.vmax >= 40);
  assert.equal(niceMax(44 * 1.08), 50);
  assert.equal(niceMax(0), 1);
});

test('the tip lies on the end of the stroke being drawn, in a line and in bars', () => {
  for (const type of ['line', 'bars']) {
    const { geo, model } = build(type);
    for (const T of [0.5, 1.0, 2.0, 3.0, 3.1, 4.0, 5.2, 6.4, 7]) {
      const st = stateAt(model, T);
      const lg = st.cur;
      const end = pointOn(lg, st.curE, 1, 1000);
      const tip = tipAt(model, T, 1, 1000);
      assert.deepEqual(tip, end);
      if (st.drawing) assert.ok(lg.draw, 'the pencil draws only on a drawing stroke');
    }
    // while a stroke is being drawn the tip is on its drawn end: halfway it is neither the start nor the finish
    const seg = model.legs.find((l) => l.kind === (type === 'bars' ? 'bar' : 'seg'));
    const half = (seg.t0 + seg.t1) / 2, tip = tipAt(model, half, 0, 1000);
    const a = seg.path[0], b = seg.path.at(-1);
    assert.ok(Math.hypot(tip[0] - a[0], tip[1] - a[1]) > 1 && Math.hypot(tip[0] - b[0], tip[1] - b[1]) > 1);
    void geo;
  }
});

test('a figure lands at its time: the stroke to it ends exactly then, on the mark', () => {
  for (const type of ['line', 'bars']) {
    const { geo, model } = build(type);
    model.lands.forEach((m, i) => {
      const before = stateAt(model, m - 0.05), at = stateAt(model, m);
      assert.equal(before.landed[i], false);
      assert.equal(at.landed[i], true);
      const tip = tipAt(model, m, 1, 1000);
      near(tip[0], geo.xs[i]); near(tip[1], geo.ys[i]);
    });
  }
  assert.equal(LAND_S, 0.1);
});

test('marks said too close together land late, in turn; the strokes never overlap', () => {
  const geo = geometry('line', VALUES, 1000, 1240);
  const model = timeline(geo, [2, 2.1, 2.2, 6, 6.1]);
  model.lands.forEach((m, i) => { if (i) assert.ok(m - model.lands[i - 1] >= MIN_GAP_S - 1e-9); });
  for (const t of ['line', 'bars']) {
    const { model: mm } = build(t);
    mm.legs.forEach((l, i) => { assert.ok(l.t1 > l.t0); if (i) assert.ok(l.t0 >= mm.legs[i - 1].t1 - 1e-9, `leg ${i} starts before the one before ends`); });
  }
});

test('the same instant draws the same in any order', () => {
  const { model } = build('line');
  const ts = [6.9, 0.3, 4.1, 2.2, 5.5, 0.3];
  const first = ts.map((T) => JSON.stringify(stateAt(model, T)));
  const again = [...ts].reverse().map((T) => JSON.stringify(stateAt(model, T))).reverse();
  assert.deepEqual(first, again);
});

test('at rest everything is drawn and the pencil lies on the end of the last stroke', () => {
  for (const type of ['line', 'bars']) {
    const { geo, model } = build(type);
    const st = stateAt(model, 1e6);
    assert.ok(st.prog.every((q) => q === 1));
    assert.ok(st.landed.every(Boolean));
    assert.equal(st.drawing, false);
    const tip = tipAt(model, 1e6, 1, 1000);
    near(tip[0], geo.xs.at(-1)); near(tip[1], geo.ys.at(-1));
    near(fallK(1e6, model.lands[0]), 1);
    near(fallK(model.lands[0], model.lands[0]), 0);
  }
});

test('the shake is nothing at both ends of a stroke', () => {
  const { model } = build('line');
  const seg = model.legs.find((l) => l.kind === 'seg');
  const a = pointOn(seg, 0, 2, 1000), b = pointOn(seg, 1, 2, 1000);
  assert.deepEqual(a, seg.path[0]);
  near(b[0], seg.path[1][0]); near(b[1], seg.path[1][1]);
});

test('a list of names given as one text is split, one name for each figure', () => {
  assert.deepEqual(splitLabels('Wk 1|Wk 2|Wk 3'), ['Wk 1', 'Wk 2', 'Wk 3']);
  assert.deepEqual(splitLabels('Wk 1, Wk 2,Wk 3'), ['Wk 1', 'Wk 2', 'Wk 3']);
  assert.deepEqual(splitLabels('A, B|C'), ['A, B', 'C']);
  assert.deepEqual(splitLabels(undefined), ['']);
});

test('every figure is drawn before the scene ends, in order, whatever the times it was given', () => {
  const late = [2, 4, 9, 13, 15];                       // the last two are said after a 12 s scene is over
  const fit = fitLands(late, 12);
  assert.ok(fit.every((v, i) => i === 0 || v - fit[i - 1] >= MIN_GAP_S - 1e-9), 'in order, a pencil stroke apart');
  assert.ok(fit.at(-1) <= 12 - 0.5 + 1e-9);
  const model = timeline(geometry('line', VALUES, 1000, 1380), fit);
  assert.deepEqual(fitLands(LANDS, 40), LANDS);         // times that fit are not touched
  const rest = stateAt(model, 12);
  assert.ok(rest.prog.every((v) => v >= 1 - 1e-9), 'the axis and every stroke are drawn when the scene ends');
});

test('the pencil is on the page while it draws, put down a moment, then lifted off and gone at rest', () => {
  const { model } = build('line');
  const end = model.legs.at(-1).t1;
  assert.equal(pencilK(end - 0.1, model), 1);
  assert.equal(pencilK(end + 0.4, model), 1);
  assert.ok(pencilK(end + 0.65, model) < 1 && pencilK(end + 0.65, model) > 0);
  assert.equal(pencilK(end + 5, model), 0);
  assert.equal(pencilK(1e6, model), 0);
});

test('the first point stands far enough in from the axis for its figure', () => {
  const g = geometry('line', VALUES, 1000, 1380);
  assert.ok(g.xs[0] - g.x0 >= 0.12 * g.W, 'a figure of two digits fits between the axis and its point');
  assert.ok(g.xs.at(-1) <= g.x1 + 1e-9);
});
