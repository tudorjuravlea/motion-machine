// `mm stills --at / --count` (SPEC §8): the frames asked for, one sheet, and out/at.json, whose
// `bounds` say where each frame's picture lies in out/at.png. The regular stills are left alone.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodePng } from '../../scripts/check/_pixels.mjs';
import { mm, readJson, workCopy } from './cli-helpers.mjs';

let w;
before(() => { w = workCopy('stills-at'); });
after(() => w.cleanup());

const noStack = (text) => assert.doesNotMatch(text, /^\s+at |ERR_PARSE_ARGS|TypeError|RangeError|node:internal/m);
/** Every file under `dir` with the hash of its bytes. */
const tree = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort()
  .map((f) => `${f} ${createHash('sha256').update(readFileSync(f)).digest('hex')}`);

/** A frame averaged down by a whole factor to w x h, as RGB rows: what the sheet's tile should show. */
function shrink(pic, w, h) {
  const k = pic.width / w;
  assert.ok(Number.isInteger(k) && pic.height / h === k, `a whole scale factor, not ${pic.width}x${pic.height} to ${w}x${h}`);
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) s += pic.data[((y * k + dy) * pic.width + x * k + dx) * 4 + c];
    out[(y * w + x) * 3 + c] = s / (k * k);
  }
  return out;
}
/** Mean absolute difference (0..255) between the sheet's pixels inside `b` and a shrunk frame. */
function differs(sheet, b, small) {
  let s = 0;
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) for (let c = 0; c < 3; c++) {
    s += Math.abs(sheet.data[((b.y + y) * sheet.width + b.x + x) * 4 + c] - small[(y * b.width + x) * 3 + c]);
  }
  return s / (b.width * b.height * 3);
}

function assertShape(j, { kind, format, n }) {
  assert.deepEqual(Object.keys(j), ['piece', 'format', 'kind', 'sheet', 'tiles']);
  assert.equal(typeof j.piece, 'string');
  assert.equal(j.format, format);
  assert.equal(j.kind, kind);
  assert.deepEqual(Object.keys(j.sheet), ['file', 'width', 'height']);
  assert.equal(j.sheet.file, 'out/at.png');
  assert.equal(j.tiles.length, n);
  j.tiles.forEach((t, i) => {
    assert.deepEqual(Object.keys(t), ['index', 't', 'scene', 'leaving', 'label', 'file', 'bounds']);
    assert.equal(t.index, i + 1);
    assert.equal(typeof t.t, 'number');
    assert.ok(t.scene === null || typeof t.scene === 'string');
    assert.equal(typeof t.label, 'string');
    assert.match(t.file, new RegExp(`^out/at/${String(i + 1).padStart(2, '0')}-[a-z0-9-]+\\.png$`));
    assert.deepEqual(Object.keys(t.bounds), ['x', 'y', 'width', 'height']);
    for (const v of Object.values(t.bounds)) assert.ok(Number.isInteger(v) && v >= 0, `whole pixels: ${JSON.stringify(t.bounds)}`);
    assert.ok(t.bounds.x + t.bounds.width <= j.sheet.width && t.bounds.y + t.bounds.height <= j.sheet.height, 'inside the sheet');
  });
}

test('film --at: only out/at/, out/at.png and out/at.json; each tile\'s bounds hold that frame\'s pixels', () => {
  const out = join(w.film, 'out');
  mkdirSync(join(out, 'at'), { recursive: true });
  writeFileSync(join(out, 'at', '09-stale.png'), 'left by an earlier run');
  const r = mm(['stills', w.film, '--at', '0,2.5,5.9']);
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(readdirSync(out).sort(), ['at', 'at.json', 'at.png'], 'no regular stills, no contact sheet, no phone sheet');
  assert.deepEqual(readdirSync(join(out, 'at')).sort(), ['01-0.png', '02-2-5.png', '03-5-9.png'], 'the stale frame is gone');

  const j = readJson(join(out, 'at.json'));
  assertShape(j, { kind: 'film', format: '16x9', n: 3 });
  assert.equal(j.piece, 'kit-smoke-film');
  assert.deepEqual(j.tiles.map((t) => t.t), [0, 2.5, 5.9]);
  assert.deepEqual(j.tiles.map((t) => t.scene), ['intro', 'intro', 'outro']);
  assert.deepEqual(j.tiles.map((t) => t.file), ['out/at/01-0.png', 'out/at/02-2-5.png', 'out/at/03-5-9.png']);
  j.tiles.forEach((t) => { assert.ok(t.label.includes(`${t.t}s`) && t.label.includes(t.scene), t.label); });
  for (const f of ['at.png', 'at.json', ...j.tiles.map((t) => t.file.slice(4))]) assert.ok(r.stdout.includes(join(out, f)), `the receipt lists ${f}: ${r.stdout}`);

  const sheet = decodePng(readFileSync(join(out, 'at.png')));
  assert.deepEqual([sheet.width, sheet.height], [j.sheet.width, j.sheet.height]);
  const small = j.tiles.map((t) => shrink(decodePng(readFileSync(join(w.film, t.file))), t.bounds.width, t.bounds.height));
  const d = j.tiles.map((t) => small.map((s) => differs(sheet, t.bounds, s)));
  j.tiles.forEach((t, i) => {
    assert.ok(d[i][i] < 1.5, `tile ${i + 1}: its bounds hold its own frame (mean difference ${d[i][i]})`);
    for (let k = 0; k < small.length; k++) if (k !== i) assert.ok(d[i][k] > 4 * d[i][i] + 0.5, `tile ${i + 1} is not frame ${k + 1} (${d[i][k]} against ${d[i][i]})`);
  });
});

test('the two modes keep apart: --count after a regular run changes none of its files, and a regular run leaves out/at alone', () => {
  const out = join(w.film, 'out');
  const at = [tree(join(out, 'at')), readFileSync(join(out, 'at.png')), readFileSync(join(out, 'at.json'))];
  assert.equal(mm(['stills', w.film]).status, 0);
  const regular = () => [tree(join(out, 'stills')), readFileSync(join(out, 'contact.png')), readFileSync(join(out, 'phone.png'))];
  const was = regular();
  assert.ok(was[0].length > 2);
  assert.deepEqual([tree(join(out, 'at')), readFileSync(join(out, 'at.png')), readFileSync(join(out, 'at.json'))], at);

  const r = mm(['stills', w.film, '--count', '2', '--format', '9x16']);
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(regular(), was);
  const j = readJson(join(out, 'at.json'));
  assertShape(j, { kind: 'film', format: '9x16', n: 2 });
  assert.deepEqual(j.tiles.map((t) => t.t), [0, 6]);
  assert.deepEqual(j.tiles.map((t) => [t.bounds.width, t.bounds.height]), [[480, 853], [480, 853]]);
  assert.deepEqual(readdirSync(join(out, 'at')).sort(), ['01-0.png', '02-6.png']);
});

test('deck: --at takes presses, --count spreads over whole presses and photographs each once', () => {
  const out = join(w.deck, 'out');
  const r = mm(['stills', w.deck, '--count', '9']);
  assert.equal(r.status, 0, r.out);
  const j = readJson(join(out, 'at.json'));
  assertShape(j, { kind: 'deck', format: '16x9', n: 4 });
  assert.deepEqual(j.tiles.map((t) => t.t), [0, 1, 2, 3]);
  assert.deepEqual(j.tiles.map((t) => t.scene), ['intro', 'intro', 'intro', 'outro']);
  assert.ok(j.tiles.every((t) => t.label.includes(`press ${t.t}`)), j.tiles.map((t) => t.label).join(' | '));
  assert.deepEqual(readdirSync(out).sort(), ['at', 'at.json', 'at.png']);

  const half = mm(['stills', w.deck, '--at', '2.5']);
  assert.equal(half.status, 0, half.out);
  assert.deepEqual(readJson(join(out, 'at.json')).tiles.map((t) => [t.t, t.scene, t.file]), [[2.5, 'outro', 'out/at/01-2-5.png']]);
});

test('a bad request is one line and exit 2, and writes nothing', () => {
  const before = tree(join(w.deck, 'out'));
  for (const [args, re] of [[['--at', '1', '--count', '3'], /--at and --count/], [['--at', '0,3.5'], /3\.5.*3 presses/], [['--at', '1,x'], /--at takes numbers/],
    [['--count', '1'], /--count takes/], [['--at', Array.from({ length: 25 }, () => '1').join(',')], /at most 24/]]) {
    const r = mm(['stills', w.deck, ...args]);
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.out}`);
    assert.match(r.stderr, re);
    noStack(r.stderr);
    assert.equal(r.stderr.trim().split('\n').length, 1, r.stderr);
  }
  assert.deepEqual(tree(join(w.deck, 'out')), before);
  const past = mm(['stills', w.film, '--at', '6.5']);
  assert.equal(past.status, 2, past.out);
  assert.match(past.stderr, /6\.5.*6 s/);
});
