// The pure half of `mm footage reframe`: the crop's size, the head's centre, and the window's path (a still head, a
// sway inside the dead zone, a step that is followed without overshoot and within the speed limit, a jump at a scene
// change, frames with no head, no head at all), the crop boxes and the cuts of a 4:2:0 frame and a mask.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../scripts/lib/footage-reframe.mjs';

const FW = 1920, FH = 1080, FPS = 30;
const geo = { frameW: FW, frameH: FH, cropW: 608, cropH: 1080, fps: FPS };
const still = (x, n) => Array.from({ length: n }, () => [x, 540]);

test('the constants are the ones the brief names', () => {
  assert.deepEqual([R.MIN_HEAD, R.DEAD_ZONE, R.FOLLOW_S, R.MAX_SPEED, R.HEAD_AT], [0.01, 0.12, 0.6, 0.35, 0.38]);
});

test('the crop size: 9x16 from 1920x1080 is 608x1080, 1x1 is 1080x1080, 4x5 is 864x1080, 16x9 from 16:9 is the frame', () => {
  assert.deepEqual(R.cropSize(1920, 1080, '9x16'), { w: 608, h: 1080 });
  assert.deepEqual(R.cropSize(1920, 1080, '1x1'), { w: 1080, h: 1080 });
  assert.deepEqual(R.cropSize(1920, 1080, '4x5'), { w: 864, h: 1080 });
  assert.deepEqual(R.cropSize(1920, 1080, '16x9'), { w: 1920, h: 1080 });
  assert.deepEqual(R.cropSize(1080, 1920, '16x9'), { w: 1080, h: 608 }, 'a taller frame loses height instead');
  assert.throws(() => R.cropSize(1920, 1080, '3x2'), /--to takes/);
});

test('a head box under MIN_HEAD of the frame, or none, has no centre; a head has', () => {
  assert.equal(R.headCentre(null, FW, FH), null);
  assert.equal(R.headCentre([0.5, 0.2, 0.55, 0.25], FW, FH), null);
  assert.deepEqual(R.headCentre([0.4, 0.1, 0.6, 0.4], FW, FH), [960, 270]);
});

test('a still head gives a constant window centred on it', () => {
  const p = R.cropPath(still(1000, 90), geo);
  assert.equal(p.axis, 'x');
  assert.ok(p.pos.every((x) => x === p.pos[0]));
  assert.equal(p.pos[0], 696, '1000 - 608 / 2');
  assert.equal(p.maxMove, 0);
});

test('near the edge the window is clamped inside the frame', () => {
  assert.equal(R.cropPath(still(100, 10), geo).pos[0], 0);
  assert.equal(R.cropPath(still(1900, 10), geo).pos[0], 1312, '1920 - 608');
});

test('a head swaying inside the dead zone never moves the window', () => {
  const sway = Array.from({ length: 300 }, (_, i) => [1000 + 0.11 * 608 * Math.sin(i / 7), 540]);
  const p = R.cropPath(sway, geo);
  assert.ok(p.pos.every((x) => x === p.pos[0]), `moves: ${new Set(p.pos).size}`);
});

test('a head that steps far to one side is followed: no overshoot, within MAX_SPEED, and the window ends centred on it', () => {
  const c = [...still(600, 30), ...still(1400, 270)];
  const p = R.cropPath(c, geo);
  const start = p.pos[0], end = p.pos.at(-1);
  assert.equal(start, 296);
  assert.ok(Math.abs(end + 304 - 1400) <= 0.02 * 608, `ends at ${end}`);
  assert.ok(p.pos.every((x) => x <= 1400 - 304 + 2), 'never past the head');
  for (let i = 1; i < p.pos.length; i++) {
    assert.ok(p.pos[i] >= p.pos[i - 1], `no step back at ${i}`);
    assert.ok(p.pos[i] - p.pos[i - 1] <= R.MAX_SPEED * 608 / FPS + 2, `step ${p.pos[i] - p.pos[i - 1]} at ${i}`);
  }
  assert.equal(p.pos[29], start, 'it waits until the head moves');
  assert.equal(p.jumps.length, 0);
});

test('a scene change at the step makes the window jump in one frame', () => {
  const c = [...still(600, 30), ...still(1400, 60)];
  const p = R.cropPath(c, { ...geo, scenes: [1] });
  assert.equal(p.pos[29], 296);
  assert.equal(p.pos[30], 1096, 'at once: 1400 - 304');
  assert.deepEqual(p.jumps, [30]);
  assert.ok(p.pos.slice(30).every((x) => x === 1096));
  assert.equal(p.maxMove, 0, 'a jump is not a move');
});

test('frames with no head hold the last position; leading ones take the first head', () => {
  const c = [null, null, ...still(1000, 5), null, null, null, ...still(1000, 2)];
  const p = R.cropPath(c, geo);
  assert.ok(p.pos.every((x) => x === 696));
  assert.equal(p.headless, 5);
  assert.equal(p.noHead, false);
  const moving = R.cropPath([...still(600, 5), ...Array(60).fill(null)], geo);
  assert.ok(moving.pos.every((x) => x === 296), 'a missing head is not a reason to move');
});

test('no head at all: the window stays centred and the record says so', () => {
  const p = R.cropPath(Array(20).fill(null), geo);
  assert.equal(p.noHead, true);
  assert.equal(p.headless, 20);
  assert.ok(p.pos.every((x) => x === 656), '(1920 - 608) / 2');
});

test('along y: the head 0.38 down the window', () => {
  const g = { frameW: 1080, frameH: 1920, cropW: 1080, cropH: 608, fps: FPS };
  const p = R.cropPath(Array.from({ length: 5 }, () => [540, 1000]), g);
  assert.equal(p.axis, 'y');
  assert.ok(Math.abs(1000 - p.pos[0] - 0.38 * 608) <= 2, `top ${p.pos[0]}`);
  assert.ok(p.pos.every((y) => y % 2 === 0));
});

test('a frame already of the target shape has no axis and no move', () => {
  const p = R.cropPath(still(900, 4), { frameW: 1920, frameH: 1080, cropW: 1920, cropH: 1080, fps: FPS });
  assert.equal(p.axis, null);
  assert.deepEqual(R.cropBoxes(p, { cropW: 1920, cropH: 1080 })[0], { x: 0, y: 0, w: 1920, h: 1080 });
});

test('the crop boxes carry the position on the moving axis', () => {
  const p = R.cropPath(still(1000, 3), geo);
  assert.deepEqual(R.cropBoxes(p, geo)[2], { x: 696, y: 0, w: 608, h: 1080 });
});

test('the same input gives the same path', () => {
  const c = [...still(600, 30), ...still(1400, 100), ...Array(10).fill(null)];
  assert.deepEqual(R.cropPath(c, { ...geo, scenes: [2.5] }), R.cropPath(c, { ...geo, scenes: [2.5] }));
});

test('a head box moves into the crop and is clipped to it; a head cropped out is null', () => {
  assert.deepEqual(R.faceInCrop([0.5, 0.1, 0.6, 0.4], { x: 912, y: 0, w: 608, h: 1080 }, 1920, 1080), [0.0789, 0.1, 0.3947, 0.4]);
  assert.equal(R.faceInCrop([0.0, 0.1, 0.1, 0.4], { x: 912, y: 0, w: 608, h: 1080 }, 1920, 1080), null);
  assert.equal(R.faceInCrop(null, { x: 0, y: 0, w: 10, h: 10 }, 20, 20), null);
});

test('cropYuv420 and cropGray cut the same window out of every plane', () => {
  const W = 8, H = 4, buf = Buffer.alloc(W * H * 3 / 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) buf[y * W + x] = y * 10 + x;
  for (let i = 0; i < (W * H) / 4; i++) { buf[W * H + i] = 100 + i; buf[(W * H * 5) / 4 + i] = 200 + i; }
  const out = R.cropYuv420(buf, W, H, { x: 2, y: 2, w: 4, h: 2 });
  assert.deepEqual([...out.subarray(0, 8)], [22, 23, 24, 25, 32, 33, 34, 35]);
  assert.deepEqual([...out.subarray(8, 10)], [100 + 5, 100 + 6], 'U: chroma row 1, columns 1 and 2');
  assert.deepEqual([...out.subarray(10, 12)], [200 + 5, 200 + 6]);
  assert.deepEqual([...R.cropGray(Uint8Array.from(buf.subarray(0, W * H)), W, { x: 2, y: 2, w: 4, h: 2 })], [22, 23, 24, 25, 32, 33, 34, 35]);
});
