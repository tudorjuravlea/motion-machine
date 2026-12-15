// `mm motion compare`: two analyses of synthetic greyscale films (no ffmpeg) paired event by event.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, deriveMotion } from '../../scripts/capture-motion.mjs';
import { compareMotion, renderCompare, TOLERANCE_S } from '../../scripts/compare-motion.mjs';

const W = 160, H = 90, FPS = 25;
const BG = 236;

function shot(blockX0, blockX1, textX0) {
  const f = new Float64Array(W * H).fill(BG);
  for (let y = 0; y < H; y++) for (let x = blockX0; x < blockX1; x++) f[y * W + x] = 90;
  for (let y = 40; y < 48; y++) for (let x = textX0; x < textX0 + 50; x++) if ((x + y) % 3) f[y * W + x] = 30;
  return f;
}
const A = shot(0, 70, 90), B = shot(90, 160, 10);
const toBytes = (f) => Uint8Array.from(f, (v) => Math.max(0, Math.min(255, Math.round(v))));
const mix = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
const repeat = (f, n) => Array.from({ length: n }, () => f);
// A line of new content fading in over a held picture: an arrival.
const add = (base, q) => { const f = base.slice(); for (let y = 60; y < 66; y++) for (let x = 20; x < 70; x++) if ((x * y) % 4) f[y * W + x] = BG + (30 - BG) * q; return f; };
const arrive = (base, n) => Array.from({ length: n }, (_, i) => add(base, (i + 1) / (n + 1)));

const read = (list, fps = FPS) => {
  const analysis = analyse({ frames: list.map(toBytes), w: W, h: H, fps });
  return { analysis, facts: deriveMotion(analysis, { name: 'film', source: 'test' }).facts };
};
// A for `cutAt` frames, a hard cut to B, then an arrival `gap` frames into B.
const film = ({ cutAt = 50, gap = 25, fade = 0, extra = false, total = 150 } = {}) => {
  const ramp = Array.from({ length: fade }, (_, i) => mix(A, B, (i + 1) / (fade + 1)));
  const head = [...repeat(A, cutAt), ...ramp, ...repeat(B, gap), ...arrive(B, 6)];
  const B1 = add(B, 1);
  const more = (q) => { const f = B1.slice(); for (let y = 74; y < 80; y++) for (let x = 20; x < 70; x++) if ((x * y) % 4) f[y * W + x] = BG + (30 - BG) * q; return f; };
  const tail = extra ? [...repeat(B1, 20), ...Array.from({ length: 6 }, (_, i) => more((i + 1) / 7))] : [];
  const end = extra ? more(1) : B1;
  const list = [...head, ...tail];
  return read([...list, ...repeat(end, Math.max(10, total - list.length))]);
};

test('a film against itself: every row the same', () => {
  const r = compareMotion(film(), film());
  assert.equal(r.same, true, renderCompare(r));
  assert.ok(r.rows.some((x) => x.what === 'cut') && r.rows.some((x) => x.what === 'arrival'), renderCompare(r));
  assert.ok(r.rows.every((x) => x.verdict === 'same'));
});

test('a cut that comes late is one different row, with how late', () => {
  const r = compareMotion(film(), film({ cutAt: 60, gap: 15 }));
  const cut = r.rows.find((x) => x.what === 'cut');
  assert.equal(cut.verdict, 'different');
  assert.ok(Math.abs(cut.startDiff - 0.4) < 1e-6, `startDiff ${cut.startDiff}`);
  assert.equal(r.rows.find((x) => x.what === 'arrival').verdict, 'same');
  assert.equal(r.same, false);
});

test('a cut of another kind is different even on time', () => {
  const r = compareMotion(film(), film({ cutAt: 49, fade: 8, gap: 18 }));
  const cut = r.rows.find((x) => x.what === 'cut');
  assert.equal(cut.ref.kind, 'hard');
  assert.equal(cut.film.kind, 'fade');
  assert.equal(cut.verdict, 'different');
});

test('something that moves in one film only is its own row', () => {
  const r = compareMotion(film(), film({ extra: true }));
  const only = r.rows.filter((x) => x.verdict === 'only in the film');
  assert.equal(only.length, 1, renderCompare(r));
  assert.equal(only[0].what, 'arrival');
  assert.equal(r.same, false);
  const back = compareMotion(film({ extra: true }), film());
  assert.equal(back.rows.filter((x) => x.verdict === 'only in the reference').length, 1);
});

test('the bar is never finer than two frames of the slower film', () => {
  assert.equal(compareMotion(film(), film()).tolerance, TOLERANCE_S);
  const slow = (cutAt) => read([...repeat(A, cutAt), ...repeat(B, 40 - cutAt)], 10);
  const r = compareMotion(slow(20), slow(21));
  assert.equal(r.tolerance, 0.2);
  assert.equal(r.rows.find((x) => x.what === 'cut').verdict, 'same');
});

test('the report names no content, only times and kinds', () => {
  const md = renderCompare(compareMotion(film(), film({ cutAt: 60, gap: 15 })), { ref: 'ref.mp4', film: 'ours.mp4' });
  assert.match(md, /\| cut 1 \|/);
  assert.match(md, /different/);
  assert.match(md, /Limits/);
});

// The command on real files: exit codes and what --out writes.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REF = join(ROOT, 'fixtures/capture/reference');
const mm = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts/mm.mjs'), 'motion', 'compare', ...args], { encoding: 'utf8' });

test('mm motion compare: a file against itself exits 0 and --out writes the table and the rows', () => {
  const out = mkdtempSync(join(tmpdir(), 'mm-compare-'));
  const r = mm('--ref', join(REF, 'cuts.mp4'), '--film', join(REF, 'cuts.mp4'), '--out', out);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Moves the same\./);
  assert.ok(existsSync(join(out, 'motion-compare.md')));
  const j = JSON.parse(readFileSync(join(out, 'motion-compare.json'), 'utf8'));
  assert.equal(j.same, true);
  assert.equal(j.rows.filter((x) => x.what === 'cut').length, 3);
});

test('mm motion compare: another film exits 1, a missing one exits 2', () => {
  const r = mm('--ref', join(REF, 'cuts.mp4'), '--film', join(REF, 'single.mp4'), '--json');
  assert.equal(r.status, 1, r.stderr);
  assert.equal(JSON.parse(r.stdout).same, false);
  assert.equal(mm('--ref', join(REF, 'nope.mp4'), '--film', join(REF, 'single.mp4')).status, 2);
  assert.equal(mm('--ref', join(REF, 'cuts.mp4')).status, 2);
});
