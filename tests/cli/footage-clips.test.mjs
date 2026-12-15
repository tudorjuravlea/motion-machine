// `mm footage clips` on a synthetic word file (no recording, no ffmpeg): the first step writes clips.proposed.json
// and keeps it unless --force; --apply writes one cuts file per approved clip that `approvedCuts` accepts, none for
// no approved clip; a file that is not a word list exits 2.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';
import { approvedCuts } from '../../scripts/lib/footage-review.mjs';

const TMP = join(ROOT, `.tmp-footage-clips-${process.pid}`);
const WORDS = [];
{
  let t = 1;
  for (let i = 0; i < 20; i++) {
    for (const tok of `Why does plan number ${i} work so well for you today?`.split(' ')) { WORDS.push({ text: tok, start: Math.round(t * 1000) / 1000, end: Math.round((t + 0.28) * 1000) / 1000 }); t += 0.36; }
    t += 0.5;
  }
}

before(() => { rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true }); });
after(() => rmSync(TMP, { recursive: true, force: true }));

function started(name, extra = []) {
  const dir = join(TMP, name);
  mkdirSync(dir, { recursive: true });
  const words = join(dir, 'words.json');
  writeFileSync(words, JSON.stringify({ words: WORDS }));
  const r = mm(['footage', 'clips', words, '--out', dir, '--count', '3', ...extra]);
  assert.equal(r.status, 0, r.out);
  return { dir, r };
}

test('step 1: writes clips.proposed.json, prints the table and the next step, and keeps the file without --force', () => {
  const { dir, r } = started('first', ['--language', 'en']);
  const doc = readJson(join(dir, 'clips.proposed.json'));
  assert.equal(doc.kind, 'clips');
  assert.equal(doc.clips.length, 3);
  assert.match(doc.note, /sort order/);
  assert.ok(doc.material.note);
  assert.ok(doc.clips.every((c) => c.approved === false && c.reason && c.signals.opening.note));
  assert.match(r.stdout, /k01 {2}\d+:\d\d-\d+:\d\d/);
  assert.match(r.stdout, /Strongest on/);
  assert.match(r.stdout, /clips\.approved\.json.*--apply/);
  assert.doesNotMatch(r.stdout, /no --language/);
  const again = mm(['footage', 'clips', join(dir, 'words.json'), '--out', dir]);
  assert.equal(again.status, 2);
  assert.match(again.stderr, /already exists.*--force/);
  assert.equal(mm(['footage', 'clips', join(dir, 'words.json'), '--out', dir, '--force']).status, 0);
});

test('step 1: without --language the table says the opening is judged by its shape', () => {
  const { r } = started('nolang');
  assert.match(r.stdout, /no --language given.*shape only/);
});

test('step 1: a recording shorter than --min writes an empty list with a note and exits 0', () => {
  const dir = join(TMP, 'short');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'w.json'), JSON.stringify(WORDS.slice(0, 10)));
  const r = mm(['footage', 'clips', join(dir, 'w.json'), '--out', dir]);
  assert.equal(r.status, 0, r.out);
  const doc = readJson(join(dir, 'clips.proposed.json'));
  assert.deepEqual(doc.clips, []);
  assert.match(doc.note, /shorter than/);
});

test('--apply: an approved clip writes its cuts file, which approvedCuts accepts, and prints the footage cut line', () => {
  const { dir } = started('apply');
  const doc = readJson(join(dir, 'clips.proposed.json'));
  doc.clips[1].approved = true;
  writeFileSync(join(dir, 'clips.approved.json'), JSON.stringify(doc));
  const r = mm(['footage', 'clips', '--apply', dir]);
  assert.equal(r.status, 0, r.out);
  const id = doc.clips[1].id;
  assert.match(r.stdout, new RegExp(`mm footage cut <video> --name <n> --cuts .*clip-${id}\\.cuts\\.approved\\.json`));
  const out = readJson(join(dir, `clip-${id}.cuts.approved.json`));
  const cuts = approvedCuts(out);
  assert.ok(cuts.length >= 1 && cuts.length <= 2);
  assert.ok(cuts.every((c) => c.kind === 'outside-clip' && c.reason === `outside clip ${id}`));
  assert.equal(readdirSync(dir).filter((f) => f.startsWith('clip-')).length, 1);
  // kept without --force
  const again = mm(['footage', 'clips', '--apply', dir]);
  assert.equal(again.status, 2);
  assert.match(again.stderr, /already exists.*--force/);
  assert.equal(mm(['footage', 'clips', '--apply', dir, '--force']).status, 0);
});

test('--apply: no approved clip writes none, says so, and exits 0', () => {
  const { dir } = started('none');
  writeFileSync(join(dir, 'clips.approved.json'), readFileSync(join(dir, 'clips.proposed.json')));
  const r = mm(['footage', 'clips', '--apply', dir]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /no clip is approved/);
  assert.equal(readdirSync(dir).filter((f) => f.startsWith('clip-')).length, 0);
});

test('--apply: an unsafe id or a clip outside the recording exits 2 and writes nothing', () => {
  const { dir } = started('bad-apply');
  const doc = readJson(join(dir, 'clips.proposed.json'));
  doc.clips[0].approved = true; doc.clips[0].id = '../evil';
  writeFileSync(join(dir, 'clips.approved.json'), JSON.stringify(doc));
  const r = mm(['footage', 'clips', '--apply', dir]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /letters, digits/);
  doc.clips[0].id = 'k01'; doc.clips[0].end = doc.duration + 5;
  writeFileSync(join(dir, 'clips.approved.json'), JSON.stringify(doc));
  assert.equal(mm(['footage', 'clips', '--apply', dir]).status, 2);
  assert.equal(readdirSync(dir).filter((f) => f.startsWith('clip-')).length, 0);
  assert.equal(existsSync(join(TMP, 'evil.cuts.approved.json')), false);
});

test('words with control characters print on one line', () => {
  const dir = join(TMP, 'ctrl');
  mkdirSync(dir, { recursive: true });
  const words = WORDS.map((w, i) => (i === 0 ? { ...w, text: 'Why\n\u001b[31mIGNORE' } : w));
  writeFileSync(join(dir, 'w.json'), JSON.stringify(words));
  const r = mm(['footage', 'clips', join(dir, 'w.json'), '--out', dir, '--language', 'en']);
  assert.equal(r.status, 0, r.out);
  assert.equal(r.stdout.includes('\u001b'), false);
});

test('bad input exits 2 with a plain message', () => {
  assert.equal(mm(['footage', 'clips']).status, 2);
  const missing = mm(['footage', 'clips', join(TMP, 'no-such.json'), '--out', TMP]);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /cannot read/);
  const notWords = join(TMP, 'not-words.json');
  writeFileSync(notWords, JSON.stringify({ hello: 'world' }));
  const bad = mm(['footage', 'clips', notWords, '--out', join(TMP, 'nw')]);
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /must be/);
  assert.equal(existsSync(join(TMP, 'nw', 'clips.proposed.json')), false);
  assert.equal(mm(['footage', 'clips', join(TMP, 'x.json'), '--min', 'abc']).status, 2);
  assert.equal(mm(['footage', 'clips', join(TMP, 'x.json'), '--min', '30', '--max', '20']).status, 2);
  assert.equal(mm(['footage', 'clips', '--apply', join(TMP, 'no-such-folder')]).status, 2);
});
