// `mm footage reframe` on a tiny asset built here (no recording): 60 frames of 160x90 with a white square "head" that
// walks from left to right, and matching masks. The new asset has the cropped size and every frame, a media.json with
// a reframe record, reframe.json whose crop x grows, the matte cropped to match, copies of edit.json and voice.wav,
// the source's files untouched, the same bytes on a second run; an existing target and a source with no matte exit 2.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, probeVideo, readJson } from './cli-helpers.mjs';

const TMP = join(ROOT, `.tmp-footage-reframe-${process.pid}`);
const W = 160, H = 90, FRAMES = 60;
const IN = 'between(X,13+N/2,13+N/2+23)*between(Y,10,33)';   // the square's left edge moves half a pixel a frame, slower than the window may follow
let src;

const hashDir = (dir) => {
  const h = createHash('sha1');
  for (const f of readdirSync(dir, { recursive: true }).sort()) { try { h.update(f).update(readFileSync(join(dir, f))); } catch { /* a folder */ } }
  return h.digest('hex');
};
const ffmpeg = (args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
const sizeOf = (file) => { const s = probeVideo(file); return [s.width, s.height]; };

before(() => {
  rmSync(TMP, { recursive: true, force: true });
  src = join(TMP, 'assets', 'talk');
  mkdirSync(join(src, 'matte'), { recursive: true });
  const base = ['-f', 'lavfi', '-i', `color=c=gray:s=${W}x${H}:r=30:d=2`];
  ffmpeg([...base, '-vf', `format=yuv444p,geq=lum='if(${IN},235,110)':cb=128:cr=128,format=yuvj420p`, '-q:v', '3', '-start_number', '1', join(src, 'f%05d.jpg')]);
  ffmpeg([...base, '-vf', `format=gray,geq=lum='255*${IN}'`, '-start_number', '1', join(src, 'matte', 'f%05d.png')]);
  const meta = { kind: 'sequence', fps: 30, frames: FRAMES, w: W, h: H, duration: 2, source: { file: 'talk.mp4', sha1: 'a'.repeat(40) }, prepared: '2026-01-01T00:00:00.000Z',
    matte: { dir: 'matte/', frames: FRAMES, from: 'masks', median: 3, feather: 3, face: 'face.json' } };
  writeFileSync(join(src, 'media.json'), `${JSON.stringify(meta, null, 2)}\n`);
  writeFileSync(join(src, 'edit.json'), `${JSON.stringify({ kind: 'edit', fps: 30, frames: FRAMES, picture: [{ from: 0, to: FRAMES }] })}\n`);
  writeFileSync(join(src, 'voice.wav'), 'RIFF-not-really-a-wav');
  // the same frames with no matte
  const bare = join(TMP, 'assets', 'bare');
  mkdirSync(bare, { recursive: true });
  writeFileSync(join(bare, 'media.json'), JSON.stringify({ ...meta, matte: undefined }));
});
after(() => rmSync(TMP, { recursive: true, force: true }));

test('the new asset has the cropped size, every frame, its matte, and the files the source had beside the frames', () => {
  const before = hashDir(src);
  const r = mm(['footage', 'reframe', '--name', 'talk', '--to', '9x16', '--piece', TMP]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /copied edit\.json and voice\.wav/);
  const dir = join(TMP, 'assets', 'talk-9x16');
  const frames = readdirSync(dir).filter((f) => /^f\d{5}\.jpg$/.test(f));
  assert.equal(frames.length, FRAMES);
  assert.deepEqual(sizeOf(join(dir, 'f00001.jpg')), [50, 90], '9x16 of 160x90: 50 wide, full height');
  assert.deepEqual(sizeOf(join(dir, 'f00060.jpg')), [50, 90]);
  assert.equal(readdirSync(join(dir, 'matte')).length, FRAMES);
  assert.deepEqual(sizeOf(join(dir, 'matte', 'f00030.png')), [50, 90]);
  const meta = readJson(join(dir, 'media.json'));
  assert.equal(meta.kind, 'sequence');
  assert.deepEqual([meta.w, meta.h, meta.fps, meta.frames, meta.duration], [50, 90, 30, FRAMES, 2]);
  assert.equal(meta.matte.frames, FRAMES);
  assert.equal(meta.reframe.source, 'talk');
  assert.equal(meta.reframe.to, '9x16');
  assert.equal(meta.reframe.axis, 'x');
  assert.equal(meta.reframe.constants.deadZone, 0.12);
  assert.equal(meta.reframe.noHeadFrames, 0);
  assert.ok(meta.reframe.maxMove > 0 && meta.reframe.maxMove <= 0.35 * 50 / 30 + 2, `max move ${meta.reframe.maxMove}`);
  assert.equal(readFileSync(join(dir, 'edit.json'), 'utf8'), readFileSync(join(src, 'edit.json'), 'utf8'));
  assert.equal(readFileSync(join(dir, 'voice.wav'), 'utf8'), 'RIFF-not-really-a-wav');
  const face = readJson(join(dir, 'face.json'));
  assert.equal(face.boxes.length, FRAMES);
  assert.ok(face.boxes[5][0] >= 0 && face.boxes[5][2] <= 1);
  assert.equal(hashDir(src), before, 'the source asset is unchanged');
});

test('reframe.json holds a crop box per frame and its x grows as the head walks right', () => {
  const doc = readJson(join(TMP, 'assets', 'talk-9x16', 'reframe.json'));
  assert.equal(doc.boxes.length, FRAMES);
  assert.deepEqual(doc.crop, { w: 50, h: 90 });
  assert.ok(doc.boxes.every((b) => b.w === 50 && b.h === 90 && b.y === 0 && b.x % 2 === 0 && b.x >= 0 && b.x <= W - 50));
  assert.ok(doc.boxes[0].x < doc.boxes[30].x && doc.boxes[30].x < doc.boxes[59].x, `${doc.boxes[0].x} ${doc.boxes[30].x} ${doc.boxes[59].x}`);
  for (let i = 1; i < FRAMES; i++) assert.ok(doc.boxes[i].x >= doc.boxes[i - 1].x);
});

test('the cropped frame shows the head and the cropped mask is white where the head is', () => {
  const dir = join(TMP, 'assets', 'talk-9x16');
  const { boxes } = readJson(join(dir, 'reframe.json'));
  const px = spawnSync('ffmpeg', ['-v', 'error', '-i', join(dir, 'matte', 'f00041.png'), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 20 }).stdout;
  const headX = 13 + 40 / 2 + 11 - boxes[40].x;   // the square's middle column, in the crop
  assert.ok(headX >= 0 && headX < 50, `head at ${headX}`);
  assert.ok(px[20 * 50 + headX] >= 250, 'white at the head');
  assert.equal(px[80 * 50 + 1] + px[80 * 50 + 48], 0, 'black away from it');
});

test('a second run without --force exits 2 and changes nothing; with --force it writes the same bytes', () => {
  const dir = join(TMP, 'assets', 'talk-9x16'), before = hashDir(dir);
  let r = mm(['footage', 'reframe', '--name', 'talk', '--to', '9x16', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.out, /already exists.*--force/);
  assert.equal(hashDir(dir), before);
  r = mm(['footage', 'reframe', '--name', 'talk', '--to', '9x16', '--piece', TMP, '--force']);
  assert.equal(r.status, 0, r.out);
  assert.equal(hashDir(dir), before);
  assert.ok(!existsSync(join(TMP, 'assets', 'talk-9x16.tmp')));
});

test('--as names the new asset; --scenes makes the window jump at the cut', () => {
  writeFileSync(join(TMP, 'scenes.json'), JSON.stringify({ kind: 'scenes', cuts: [{ at: 1 }] }));
  const r = mm(['footage', 'reframe', '--name', 'talk', '--to', '1x1', '--as', 'talk-square', '--scenes', join(TMP, 'scenes.json'), '--piece', TMP]);
  assert.equal(r.status, 0, r.out);
  const dir = join(TMP, 'assets', 'talk-square');
  assert.deepEqual(sizeOf(join(dir, 'f00001.jpg')), [90, 90]);
  assert.equal(readJson(join(dir, 'media.json')).reframe.sceneJumps, 1);
  const { boxes } = readJson(join(dir, 'reframe.json'));
  assert.equal(boxes.length, FRAMES);
  assert.ok(boxes[30].x >= boxes[29].x, 'the window never goes back at the cut');
});

test('usage: no matte, an unprepared asset, a bad shape, the source as the target, a bad scenes file', () => {
  let r = mm(['footage', 'reframe', '--name', 'bare', '--to', '9x16', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.out, /mm footage matte --name bare/);
  assert.ok(!existsSync(join(TMP, 'assets', 'bare-9x16')));
  r = mm(['footage', 'reframe', '--name', 'none', '--to', '9x16', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.out, /mm media prep/);
  r = mm(['footage', 'reframe', '--name', 'talk', '--to', '3x2', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  r = mm(['footage', 'reframe', '--name', 'talk', '--to', '9x16', '--as', 'talk', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  r = mm(['footage', 'reframe', '--name', 'talk', '--to', '9x16', '--as', 'x', '--scenes', join(TMP, 'nope.json'), '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
  r = mm(['footage', 'reframe', '--name', 'talk', '--piece', TMP]);
  assert.equal(r.status, 2, r.out);
});
