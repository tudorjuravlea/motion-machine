import test from 'node:test';
import assert from 'node:assert/strict';
import { optionsOf, framing, whole, curveBetween, pointAt, visibleSpan, plan, poseAt, drawnAt } from '../../patterns/moves/tour/pattern.js';

const view = { W: 1920, H: 1080, margin: 64 };
const box = (cx, cy, w = 560, h = 420) => ({ cx, cy, w, h });
const cards = [
  { box: box(400, 300), at: 0.2 }, { box: box(1000, 320), at: 3 }, { box: box(1500, 760), at: 6 }, { box: box(500, 800), at: 9 },
];
const tour = () => plan(cards, 16, view, optionsOf({}));
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('options stay inside their ranges', () => {
  const o = optionsOf({ fill: 5, dwell: 0, travel: 'x', ink: 'pink', line: 'none' });
  assert.equal(o.fill, 0.9); assert.equal(o.dwell, 0.6); assert.equal(o.travel, 1.1); assert.equal(o.ink, 'accent'); assert.equal(o.line, 'none');
});

test('framing takes the set share of the frame in the tighter direction', () => {
  const p = framing(box(0, 0, 400, 100), view, 0.7);
  near(p.s * 400, 0.7 * 1920);
  const q = framing(box(0, 0, 100, 400), view, 0.7);
  near(q.s * 400, 0.7 * 1080);
});

test('whole shows every card inside the margin and is never under 1 x', () => {
  const w = whole(cards.map((c) => c.box), view);
  assert.ok(w.s >= 1 && w.s <= 1.6);
  const x0 = Math.min(...cards.map((c) => c.box.cx - c.box.w / 2)), x1 = Math.max(...cards.map((c) => c.box.cx + c.box.w / 2));
  assert.ok((x1 - w.cx) * w.s <= view.W / 2 + 1e-6 || w.s === 1);
  near(w.cx, (x0 + x1) / 2);
});

test('the curve joins the card centres and leaves along the axis the cards lie on', () => {
  const c = curveBetween(cards[0].box, cards[1].box);
  assert.ok(c.side);
  near(pointAt(c, 0).x, 400); near(pointAt(c, 1).y, 320);
  near(c.p[1].y, c.p[0].y);
  const d = curveBetween(box(0, 0), box(40, 900));
  assert.ok(!d.side); near(d.p[1].x, d.p[0].x);
});

test('the visible span lies between the two cards', () => {
  const c = curveBetween(cards[0].box, cards[1].box);
  const s = visibleSpan(c, cards[0].box, cards[1].box);
  assert.ok(s.from > 0 && s.to < 1 && s.from < s.to);
});

test('each stop lasts at least the dwell and each card is landed on after it arrives', () => {
  const t = tour();
  t.trips.forEach((tr, i) => {
    assert.ok(tr.A >= cards[i + 1].at + 0.45 - 1e-9);
    assert.ok(tr.D >= t.stops[i].A + 1.2 - 1e-9);
  });
});

test('the camera is on the first card at the start and on the whole board at the end', () => {
  const t = tour();
  const a = poseAt(t, 0), z = poseAt(t, Infinity);
  near(a.cx, cards[0].box.cx); near(a.cy, cards[0].box.cy);
  near(z.cx, t.final.cx, 1e-6); near(z.s, t.final.s, 1e-6);
});

test('it lands exactly on each card', () => {
  const t = tour();
  t.trips.forEach((tr, i) => {
    const p = poseAt(t, tr.A + 0.0001);
    near(p.cx, cards[i + 1].box.cx, 0.5);
    near(p.s / (1), t.poses[i + 1].s, t.poses[i + 1].s * 0.01);
  });
});

test('a long trip draws back, a still stop does not', () => {
  const t = tour();
  const tr = t.trips[1], mid = poseAt(t, (tr.D + tr.A) / 2);
  assert.ok(mid.s < Math.min(t.poses[1].s, t.poses[2].s));
});

test('the same second gives the same pose in any order', () => {
  const t = tour(), ts = [9.3, 0.4, 5.1, 15.9, 2.2, 7.7, 0.4];
  const first = ts.map((x) => JSON.stringify(poseAt(t, x)));
  const back = [...ts].reverse().map((x) => JSON.stringify(poseAt(t, x))).reverse();
  assert.deepEqual(first, back);
});

test('the line of a trip is drawn before the camera lands and whole after', () => {
  const t = tour(), tr = t.trips[0];
  assert.equal(drawnAt(t, 0, tr.D - 0.01), 0);
  assert.equal(drawnAt(t, 0, tr.A), 1);
  assert.ok(drawnAt(t, 0, (tr.D + tr.A) / 2) > 0.5);
});

test('a scene too short for the tour is scaled so it still ends on the whole board', () => {
  const t = plan(cards, 8, view, optionsOf({}));
  assert.ok(t.compress < 1);
  assert.ok(t.out.A <= 8);
  const z = poseAt(t, 8);
  near(z.s, t.final.s, 1e-6);
});

test('a card with stop false is not visited: the camera ends on the whole board, the card is joined to the last stop by a line', () => {
  const withExtra = [...cards, { box: box(1800, 150), at: 12, stop: false }];
  const t = plan(withExtra, 18, view, optionsOf({}));
  assert.equal(t.nCam, 3);
  assert.equal(t.stops.length, 4);
  assert.equal(t.trips.length, 4);
  assert.ok(t.trips[3].line && t.trips[3].to === 4);
  // the whole board takes in the extra card
  const z = poseAt(t, Infinity);
  assert.ok(z.cx > whole(cards.map((c) => c.box), view).cx);
  assert.equal(drawnAt(t, 3, 11.9), 0);
  assert.equal(drawnAt(t, 3, 13), 1);
});
