#!/usr/bin/env node
// mm footage reframe --name <n> --to 9x16|4x5|1x1|16x9 [--piece <dir>] [--as <new-name>] [--scenes <scenes.json>] [--force]
// A footage asset prepared with `mm media prep --name <n>` and matted with `mm footage matte --name <n>` is cut to
// another shape: a NEW asset <piece>/assets/<new-name>/ (default <n>-<shape>, e.g. talk-9x16) whose frames are the
// source frames cropped to the largest window of that shape, the window following the speaker's head (the rules, the
// constants and the rounding are in scripts/lib/footage-reframe.mjs: a sway is not followed, a head that walks off is,
// and at a scene change from --scenes (mm footage scenes) the window jumps instead of sliding). The source asset is never
// changed. The new asset holds the cropped frames (the same names and format), media.json in the shape mm media prep
// writes with the new size and a `reframe` record (source asset, shape, the constants, frames with no head, the largest
// move in one frame, the scene jumps), reframe.json (the crop box of every frame in source pixels), the matte cropped
// the same way in matte/ with a face.json moved into the crop (so a cut-out layout still works), and copies of
// edit.json and voice.wav when the source has them: the frames keep their number and rate, so an edit and the cut voice
// still fit. seams.json and its sheets (drawings of the source frames) and cursor.json (pointer places in the
// uncropped frame) are not copied. The frames are decoded once to planar 4:2:0, cropped in memory (exact: no scaling, the
// even crop box moves whole chroma samples) and written by one ffmpeg run as JPEG at the setting mm media prep uses for its default quality 90. The same input
// on one machine writes the same bytes. Exit 0 written, 1 ffmpeg failed on the frames, 2 usage (a source without a matte,
// a target that exists without --force).
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { bin } from './lib/ffmpeg.mjs';
import { grayPng } from './lib/footage-matte.mjs';
import { headBox } from './lib/footage-face.mjs';
import { sceneTimes } from './lib/footage-scenes.mjs';
import { DEAD_ZONE, FOLLOW_S, HEAD_AT, MAX_SPEED, MIN_HEAD, SETTLE, TARGETS, cropBoxes, cropGray, cropPath, cropSize, cropYuv420, faceInCrop, headCentre } from './lib/footage-reframe.mjs';

const fail = (message, exitCode) => Object.assign(new Error(message), { exitCode });
const NAME = /^[a-z0-9][a-z0-9-]*$/;
/** ffmpeg's JPEG quality for the new frames: what `mm media prep` writes at its default quality 90. */
export const JPEG_Q = 5;

/** Decodes with ffmpeg to raw frames of `size` bytes and hands each, in order, to onFrame (awaited, so a slow writer holds the decoder back); resolves with the count. */
async function eachFrame(args, size, onFrame) {
  const p = spawn(bin('ffmpeg'), ['-v', 'error', '-nostdin', ...args, '-f', 'rawvideo', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let err = '';
  p.stderr.on('data', (c) => { err += c; });
  const closed = new Promise((ok, no) => { p.on('error', (e) => no(fail(`ffmpeg is required: ${e.message}`, 2))); p.on('close', ok); });
  closed.catch(() => {});
  let held = Buffer.alloc(0), i = 0;
  try {
    for await (const c of p.stdout) {
      held = held.length ? Buffer.concat([held, c]) : c;
      while (held.length >= size) { await onFrame(held.subarray(0, size), i++); held = held.subarray(size); }
    }
  } catch (e) { p.kill('SIGKILL'); throw e; }
  if (await closed !== 0) throw fail(`ffmpeg could not read the frames: ${err.trim().split('\n').slice(-2).join(' ')}`, 1);
  return i;
}

/** One ffmpeg run that reads raw 4:2:0 frames on stdin and writes them as f00001.jpg … into dir: { write(buf), end() }. */
function jpegWriter(dir, { w, h, fps }) {
  const p = spawn(bin('ffmpeg'), ['-v', 'error', '-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuvj420p', '-s', `${w}x${h}`, '-framerate', String(fps), '-i', '-',
    '-c:v', 'mjpeg', '-q:v', String(JPEG_Q), '-start_number', '1', join(dir, 'f%05d.jpg')], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', (c) => { err += c; });
  p.stdin.on('error', () => {});   // a dead ffmpeg is reported through its exit code
  const closed = new Promise((ok, no) => { p.on('error', (e) => no(fail(`ffmpeg is required: ${e.message}`, 2))); p.on('close', ok); });
  closed.catch(() => {});
  return {
    async write(buf) { if (!p.stdin.write(buf)) await Promise.race([once(p.stdin, 'drain'), closed]); },
    async end() {
      p.stdin.end();
      if (await closed !== 0) throw fail(`ffmpeg could not write the frames: ${err.trim().split('\n').slice(-2).join(' ')}`, 1);
    },
  };
}

export async function reframe({ name, to, piece = '.', as = null, scenes: scenesFile = null, force = false }) {
  if (!NAME.test(name ?? '')) throw fail('--name must be lowercase letters, digits and hyphens', 2);
  if (!TARGETS[to]) throw fail(`--to takes ${Object.keys(TARGETS).join(', ')}, not "${to ?? ''}"`, 2);
  const target = as ?? `${name}-${to}`;
  if (!NAME.test(target)) throw fail('--as must be lowercase letters, digits and hyphens', 2);
  if (target === name) throw fail('--as names the source asset: the source is never changed, choose another name', 2);
  const root = resolve(piece), assets = join(root, 'assets'), src = join(assets, name), dest = join(assets, target);
  const metaFile = join(src, 'media.json');
  if (!existsSync(metaFile)) throw fail(`assets/${name}/ holds no frame sequence: run \`mm media prep <video> --name ${name}\` first`, 2);
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'));
  if (meta.kind !== 'sequence') throw fail(`assets/${name}/ is not a frame sequence: run \`mm media prep <video> --name ${name}\` first`, 2);
  const matteDir = join(src, meta.matte?.dir ?? 'matte/');
  if (!meta.matte || meta.matte.frames !== meta.frames || !existsSync(matteDir)) throw fail(`assets/${name}/ has no person matte for its ${meta.frames} frames: run \`mm footage matte --name ${name}\` first`, 2);
  if (meta.w % 2 || meta.h % 2) throw fail(`assets/${name}/ frames are ${meta.w}x${meta.h}: reframe needs an even size`, 2);
  if (existsSync(dest) && !force) throw fail(`assets/${target}/ already exists: pass --force to replace it`, 2);
  let cuts = [];
  if (scenesFile) {
    let j;
    try { j = JSON.parse(readFileSync(scenesFile, 'utf8')); } catch (e) { throw fail(`--scenes: cannot read ${scenesFile}: ${e.message}`, 2); }
    try { cuts = sceneTimes(j); } catch (e) { throw fail(`--scenes: ${e.message}`, 2); }
  }
  const { w: W, h: H, fps, frames } = meta;
  const crop = cropSize(W, H, to);
  const grey = (extra) => ['-framerate', String(fps), '-start_number', '1', '-i', join(matteDir, 'f%05d.png'), '-frames:v', String(frames), '-pix_fmt', 'gray', ...extra];

  // 1. where the head is in every frame, from its mask
  const heads = [];
  const read = await eachFrame(grey([]), W * H, (buf) => { heads.push(headBox(new Uint8Array(buf.buffer, buf.byteOffset, W * H), W, H)); });
  if (read !== frames) throw fail(`assets/${name}/matte/ holds ${read} masks for ${frames} frames: run \`mm footage matte --name ${name}\` again`, 2);
  // 2. the window
  const geo = { frameW: W, frameH: H, cropW: crop.w, cropH: crop.h };
  const path = cropPath(heads.map((b) => headCentre(b, W, H)), { ...geo, fps, scenes: cuts });
  const boxes = cropBoxes(path, geo);

  // 3. the frames and the masks, cropped
  const tmp = join(assets, `${target}.tmp`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(join(tmp, 'matte'), { recursive: true });
  try {
    const writer = jpegWriter(tmp, { w: crop.w, h: crop.h, fps });
    const framed = await eachFrame(['-framerate', String(fps), '-start_number', '1', '-i', join(src, 'f%05d.jpg'), '-frames:v', String(frames), '-pix_fmt', 'yuvj420p'], (W * H * 3) / 2,
      (buf, i) => writer.write(cropYuv420(buf, W, H, boxes[i])));
    await writer.end();
    if (framed !== frames || readdirSync(tmp).filter((f) => /^f\d{5}\.jpg$/.test(f)).length !== frames) throw fail(`ffmpeg wrote ${framed} frames, not ${frames}: the source frames f00001.jpg … must be one run`, 1);
    await eachFrame(grey([]), W * H, (buf, i) => { writeFileSync(join(tmp, 'matte', `f${String(i + 1).padStart(5, '0')}.png`), grayPng(cropGray(buf, W, boxes[i]), crop.w, crop.h)); });
    writeFileSync(join(tmp, 'face.json'), `${JSON.stringify({ frames, boxes: heads.map((b, i) => faceInCrop(b, boxes[i], W, H)) })}\n`);
    writeFileSync(join(tmp, 'reframe.json'), `${JSON.stringify({ kind: 'reframe', source: name, to, fps, frame: { w: W, h: H }, crop: { w: crop.w, h: crop.h }, axis: path.axis, boxes })}\n`);
    const copied = ['edit.json', 'voice.wav'].filter((f) => existsSync(join(src, f)));
    for (const f of copied) copyFileSync(join(src, f), join(tmp, f));
    const record = { source: name, to, axis: path.axis, crop: { w: crop.w, h: crop.h },
      constants: { deadZone: DEAD_ZONE, followS: FOLLOW_S, maxSpeed: MAX_SPEED, headAt: HEAD_AT, minHead: MIN_HEAD, settle: SETTLE },
      noHeadFrames: path.headless, ...(path.noHead ? { centred: true } : {}), maxMove: path.maxMove, sceneJumps: path.jumps.length };
    const out = { ...meta, w: crop.w, h: crop.h, matte: { ...meta.matte, face: 'face.json' }, reframe: record };
    delete out.cursor;
    writeFileSync(join(tmp, 'media.json'), `${JSON.stringify(out, null, 2)}\n`);
    rmSync(dest, { recursive: true, force: true });
    renameSync(tmp, dest);
    return { dest, meta: out, copied };
  } catch (e) { rmSync(tmp, { recursive: true, force: true }); throw e; }
}

export async function main(argv) {
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
      name: { type: 'string' }, to: { type: 'string' }, piece: { type: 'string' }, as: { type: 'string' }, scenes: { type: 'string' }, force: { type: 'boolean' } } });
    if (p.length || !v.name || !v.to) throw fail(usageText('footage reframe'), 2);
    const { dest, meta, copied } = await reframe({ name: v.name, to: v.to, piece: v.piece, as: v.as ?? null, scenes: v.scenes ?? null, force: v.force === true });
    const r = meta.reframe;
    console.log(`wrote ${meta.frames} frames (${meta.w}x${meta.h} at ${meta.fps} fps; ${r.axis ? `the window follows the head along ${r.axis}, largest move ${r.maxMove} px a frame, ${r.sceneJumps} scene jump${r.sceneJumps === 1 ? '' : 's'}` : 'the source is already that shape: nothing to follow'}), their matte and reframe.json to ${dest}`);
    if (r.noHeadFrames) console.log(`note: ${r.noHeadFrames} of ${meta.frames} frames had no head found${r.centred ? ': the window stays centred' : ': the window held its last place there'}`);
    console.log(copied.length ? `copied ${copied.join(' and ')} (the frames keep their number and rate); not copied: seams.json and its sheets, cursor.json` : 'the source has no edit.json or voice.wav: nothing to copy');
    return 0;
  } catch (e) { console.error(isArgsError(e) ? `${e.message}\n${usageText('footage reframe')}` : e.message); return e.exitCode ?? 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
