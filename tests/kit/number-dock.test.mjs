// A number docks: big and still for the hold, then it shrinks from the middle of the frame to its own place and stops there.
// The maths is pure: the same answer in any order, and at rest nothing is left written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schedule as buildSchedule } from '../../runtime/kit/schedule.js';
import numberDock, { MOVE_S, bigScale, moveTime, pose } from '../../patterns/entrances/number-dock/pattern.js';

const geo = { scale: 4, from: { x: 540, y: 960 }, to: { x: 150, y: 200 } };

test('the entrance lasts the hold and then the move', () => {
  assert.equal(numberDock.durationOf({}), 0.5 + MOVE_S);
  assert.equal(numberDock.durationOf({ hold: 1 }), 1 + MOVE_S);
  assert.equal(numberDock.durationOf({ hold: 9 }), 1.5 + MOVE_S, 'the hold is capped');
  assert.equal(numberDock.durationOf({ hold: -2 }), MOVE_S);
});

test('nothing moves during the hold, then the move runs from 0 to 1', () => {
  const hold = 0.5, d = hold + MOVE_S;
  assert.equal(moveTime(0, hold, d), 0);
  assert.equal(moveTime(hold, hold, d), 0);
  assert.ok(Math.abs(moveTime(hold + MOVE_S / 2, hold, d) - 0.5) < 1e-9);
  assert.equal(moveTime(d, hold, d), 1);
  assert.equal(moveTime(d + 3, hold, d), 1);
  assert.equal(moveTime(0.2, 0, 0), 1, 'an entrance with no length is already there');
});

test('big, the number is in the middle of the frame; docked, it is in its place, at its own size', () => {
  const big = pose(1, geo), docked = pose(0, geo);
  assert.equal(big.scale, 4);
  assert.equal(big.dx, geo.from.x - geo.to.x);
  assert.equal(big.dy, geo.from.y - geo.to.y);
  assert.deepEqual(docked, { scale: 1, dx: 0, dy: 0 });
  const mid = pose(0.5, geo);
  assert.equal(mid.scale, 2.5);
  assert.equal(mid.dx, (geo.from.x - geo.to.x) / 2);
});

test('the big number covers the frame in one direction and never passes it in the other', () => {
  const frame = { w: 1080, h: 1920 };
  const s = bigScale({ w: 100, h: 140 }, frame, 0.88);
  assert.ok(100 * s <= frame.w * 0.88 + 1e-9 && 140 * s <= frame.h * 0.88 + 1e-9);
  assert.ok(Math.abs(100 * s - frame.w * 0.88) < 1e-6 || Math.abs(140 * s - frame.h * 0.88) < 1e-6, 'one side touches the fill');
  assert.equal(bigScale({ w: 5000, h: 5000 }, frame, 0.88), 1, 'a number already larger than the frame is not scaled up');
  assert.equal(bigScale({ w: 100, h: 140 }, frame, 5), bigScale({ w: 100, h: 140 }, frame, 1), 'fill is capped at the whole frame');
  assert.equal(bigScale({ w: 100, h: 140 }, frame, 0), bigScale({ w: 100, h: 140 }, frame, 0.4), 'and floored at 0.4');
});

test('the same pose in any order', () => {
  const ks = [0.9, 0.1, 1, 0, 0.5, 0.1];
  const first = ks.map((k) => pose(k, geo));
  const again = [...ks].reverse().map((k) => pose(k, geo)).reverse();
  assert.deepEqual(first, again);
});

test('at rest nothing is written on the number', () => {
  const el = { style: { translate: '3px 3px', scale: '2' } };
  numberDock.at(el, 1, { params: {}, u: 5, d: 1.2, spring: () => 1, type: true });
  assert.equal(el.style.translate, 'none');
  assert.equal(el.style.scale, 'none');
});

test('the schedule gives the entrance its length, so the content after it can be timed from it', () => {
  const style = { motion: { durations: { quick: 240, standard: 520, slow: 1000, hold: 1800 }, easings: {}, travel: 1 } };
  const story = { kind: 'film', scenes: [{ id: 's', duration: 4, layout: 'layouts/step', cut: 'transitions/hard-cut', beats: [
    { at: 0, slot: 'number', fx: 'entrances/number-dock', text: '1', params: { hold: 0.8 } }] }] };
  const sched = buildSchedule(story, style, { patterns: { 'entrances/number-dock': numberDock } });
  const arrive = sched.events.find((e) => e.kind === 'arrive');
  assert.ok(Math.abs(arrive.d - (0.8 + MOVE_S)) < 0.002);
});
