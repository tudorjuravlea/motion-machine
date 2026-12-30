// The pictures beside a speaker and the explainer figures: what they say is what they were given.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const load = (id) => import(`../../patterns/${id}/pattern.js`);
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const Q = Array.from({ length: 101 }, (_, i) => i / 100);

test('stake-ring: a change of a percentage is told in points, any other change in its unit', async () => {
  const { changeText } = await load('data/stake-ring');
  assert.equal(changeText(41, 64, '%'), '+23');
  assert.equal(changeText(72, 41, '%'), '−31');
  assert.equal(changeText(10, 12.5, ' h'), '+2.5 h');
});

test('drop-off: the percentage is worked out from the two figures', async () => {
  const { changeOf } = await load('data/drop-off');
  assert.match(String(changeOf(8200, 1900)), /77/);
});

test('drop-bins: a dot falls for every answer, first slowly and then faster, and all are down before the end', async () => {
  const { binsOf, orderOf, landAt } = await load('data/drop-bins');
  const bins = binsOf('Yes: 41 | No: 12 | Not sure: 7'), dots = orderOf(bins);
  assert.equal(dots.length, 60);
  bins.forEach((b, i) => assert.equal(dots.filter((d) => d.i === i).length, b.n));
  const t = dots.map((_, j) => landAt(j, dots.length)), gap = t.slice(1).map((x, i) => x - t[i]);
  assert.ok(gap.every((g, i) => g > 0 && (i === 0 || g <= gap[i - 1] + 1e-9)));
  assert.ok(t.at(-1) < 1);
});

test('what-if: the figure is read off the line at the knob, and nothing is made up past its ends', async () => {
  const { pointsOf, readAt } = await load('data/what-if');
  const pts = pointsOf('0: 0, 10: 50, 20: 60');
  near(readAt(pts, 10), 50); near(readAt(pts, 15), 55); near(readAt(pts, -5), 0); near(readAt(pts, 99), 60);
});

test('outgrow: the scale only grows, and ends on the largest figure or above', async () => {
  const { rowsOf, scaleAt } = await load('data/outgrow');
  const rows = rowsOf('2018: 12 | 2020: 30 | 2022: 410 | 2024: 5200'), s = Q.map((q) => scaleAt(rows, q * (rows.length - 1)));
  const v = s.map((x) => (typeof x === 'number' ? x : x.top ?? x.max));
  assert.ok(v.every((x, i) => i === 0 || x >= v[i - 1] - 1e-9));
  assert.ok(v.at(-1) >= 5200);
});

test('journey: the mood line passes through every mood that was given', async () => {
  const { stagesOf } = await load('data/journey');
  const s = stagesOf('Find: 3 | Pay: -4 No receipt | Open: 4 It fits');
  assert.deepEqual(s.map((x) => x.v), [3, -4, 4]);
  assert.equal(s[1].name, 'Pay');
});

test('story-rail: a rail with no way to go stands still', async () => {
  const { stopsOf } = await load('data/story-rail');
  assert.equal(stopsOf('1998: First shop | 2004: Online').length, 2);
  const rail = (await load('data/story-rail')).default;
  assert.deepEqual(rail.contactsOf({ stops: '1: A | 2: B', from: 1, to: 1 }, { d: 2 }), []);
});

test('work-out: an answer flies on only into the same words', async () => {
  const { stepsOf, carriedIn } = await load('text/work-out');
  const s = stepsOf('24 clients × 3 hours = 72 hours | 72 hours × 40 € = 2 880 €');
  assert.equal(s.length, 2); assert.equal(s[0].find((t) => t.answer).text, '72 hours');
  assert.equal(carriedIn(s, 0), -1); assert.equal(carriedIn(s, 1), 0);
  assert.equal(carriedIn(stepsOf('1 + 1 = 2 | 3 + 1 = 4'), 1), -1);
});

test('poster-lines: every word is kept, in order, and a | breaks the line where it stands', async () => {
  const { linesOf } = await load('text/poster-lines');
  const text = 'Start with one thing you can finish this week';
  assert.equal(linesOf(text).flat().join(' '), text);
  assert.deepEqual(linesOf('Ask | early | ask often').map((l) => l.join(' ')), ['Ask', 'early', 'ask often']);
});

test('shape-morph: every sign has an outline of the same number of points, held before and after each change', async () => {
  const { SIGNS, ringOf, signsOf, between } = await load('entrances/shape-morph');
  assert.equal(new Set(Object.values(SIGNS).map((s) => ringOf(s.edge).length)).size, 1);
  assert.deepEqual(signsOf('idea: An idea | nonsense | tick').map((s) => s.sign), ['idea', 'tick']);
  const c = Q.map((q) => between(3, q, 5));
  assert.deepEqual(c[0], { a: 0, b: 1, k: 0 }); assert.equal(c.at(-1).a, 2);
  assert.ok(c.filter((x) => x.k === 0).length > 60, 'a sign is held most of the time');
});

test('loupe: the glass stands whole inside the slot, away from the spot', async () => {
  const { glassAt } = await load('entrances/loupe');
  for (const [x, y] of [[10, 10], [390, 10], [10, 290], [390, 290]]) {
    const [gx, gy] = glassAt(x, y, 80, 400, 300);
    assert.ok(gx - 80 >= 0 && gx + 80 <= 400 && gy - 80 >= 0 && gy + 80 <= 300);
    assert.ok(Math.hypot(gx - x, gy - y) > 160);
  }
});

test('the drawn cuts start on the old scene and end on the new one', async () => {
  const { lidAt } = await load('transitions/blink'); near(lidAt(0), 1); near(lidAt(1), 1); assert.ok(Q.some((q) => lidAt(q) === 0));
  const { stripAt } = await load('transitions/strips'); for (let i = 0; i < 5; i++) { near(stripAt(0, i, 5), 0); near(stripAt(1, i, 5), 1); }
  const { foldAt } = await load('transitions/fold-away'); near(foldAt(0).f, 0); near(foldAt(1).f, 0.5); near(foldAt(1).g, 1);
  const { levelAt } = await load('transitions/liquid'); for (const u of Q) { assert.ok(levelAt(0, 0, u) <= 0); assert.ok(levelAt(1, 2, u) >= 1); }
  const { rollOf } = await load('transitions/page-curl'), a = rollOf(1080, 1920, 0), b = rollOf(1080, 1920, 1); assert.ok(a.foot + a.R <= 1080 * 0.36 && b.top - b.R >= 1080 - 1e-6);
  const { wallOf } = await load('transitions/tiles'), w = wallOf(1920, 1080, 6, 960, 540); assert.equal(w.tiles.length, w.cols * w.rows); assert.ok(w.tiles.every((t) => t.at >= 0 && t.at <= 1));
});

test('dive: the door has the shape of the frame, lies inside it, and the zoom makes it the whole frame', async () => {
  const { doorOf, zoomOf } = await load('transitions/dive');
  for (const [W, H] of [[1080, 1920], [1920, 1080]]) for (const box of [null, { x: 0, y: 0, w: 40, h: 40 }, { x: W - 200, y: H - 90, w: 200, h: 90 }]) {
    const d = doorOf(box, W, H), z = zoomOf(d, W);
    near(d.w / d.h, W / H); assert.ok(d.x >= 0 && d.y >= 0 && d.x + d.w <= W + 1e-6 && d.y + d.h <= H + 1e-6);
    near((d.x - z.x) * z.s + z.x, 0, 1e-3); near((d.y - z.y) * z.s + z.y, 0, 1e-3);
  }
});

test('nothing here uses the high rising pop, and every sound is inside its beat', async () => {
  const beats = { 'data/stake-ring': { from: 72, to: 41 }, 'data/step-stack': { rows: 'A | B | C', have: 1, upto: 3 }, 'data/guess': { choices: 'A | B', answer: 1 }, 'data/objection': { claim: 'A', but: 'B', answer: 'C' }, 'data/drop-off': { before: 9, after: 2 }, 'data/vessel': { value: 60 }, 'data/journey': { stages: 'A: 1 | B: -2 | C: 3' }, 'data/drop-bins': { bins: 'A: 9 | B: 4' }, 'data/outgrow': { rows: '1: 2 | 2: 40' }, 'data/what-if': { points: '0: 0, 9: 9', go: '1 > 8' }, 'data/story-rail': { stops: 'A | B', from: 1, to: 2 }, 'text/work-out': { steps: '1 + 1 = 2' }, 'entrances/shape-morph': { signs: 'idea | tick' }, 'entrances/loupe': {} };
  for (const [id, prm] of Object.entries(beats)) {
    const c = (await load(id)).default.contactsOf(prm, { d: 4 });
    assert.ok(c.length, `${id} is silent`);
    assert.ok(c.every((x) => x.t >= 0 && x.t <= 4 && x.variant !== 'clear'), id);
  }
});
