// `mm footage transcript` on a synthetic word file (no recording, no ffmpeg): the first step writes transcript.txt
// and transcript.source.json and keeps a person's edits unless --force; --apply turns the deleted words into a
// cuts.approved.json that `approvedCuts` accepts; a word that was added exits 2 and writes nothing.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';
import { approvedCuts } from '../../scripts/lib/footage-review.mjs';

const TMP = join(ROOT, `.tmp-footage-transcript-${process.pid}`);
const W = (...rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const WORDS = W(['so', 1], ['we', 1.4], ['start', 1.8], ['here.', 2.2], ['then', 4], ['the', 4.4], ['plan', 4.8], ['is', 5.2], ['simple.', 5.6]);

before(() => { rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true }); });
after(() => rmSync(TMP, { recursive: true, force: true }));

/** A folder with the first step already run. */
function started(name) {
  const dir = join(TMP, name);
  mkdirSync(dir, { recursive: true });
  const words = join(dir, 'words.json');
  writeFileSync(words, JSON.stringify({ words: WORDS }));
  const r = mm(['footage', 'transcript', words, '--out', dir]);
  assert.equal(r.status, 0, r.out);
  return dir;
}
const edit = (dir, fn) => writeFileSync(join(dir, 'transcript.txt'), fn(readFileSync(join(dir, 'transcript.txt'), 'utf8')));

test('first step: writes transcript.txt and transcript.source.json, and says what to do next', () => {
  const dir = started('first');
  const text = readFileSync(join(dir, 'transcript.txt'), 'utf8');
  assert.match(text, /^# Edit this text/);
  assert.match(text, /\[0:01\] so we start here\.\n\n\[0:04\] then the plan is simple\.\n$/);
  const src = readJson(join(dir, 'transcript.source.json'));
  assert.equal(src.words.length, 9);
  assert.deepEqual(src.words.map((w) => w.paragraph), [0, 0, 0, 0, 1, 1, 1, 1, 1]);
  assert.deepEqual(Object.keys(src.words[0]).sort(), ['end', 'paragraph', 'start', 'text']);
  assert.ok(src.material.note);
  const r = mm(['footage', 'transcript', join(TMP, 'first/words.json'), '--out', join(TMP, 'first2')]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /--apply/);
  assert.equal(readdirSync(join(TMP, 'first')).includes('cuts.approved.json'), false);
});

test('first step: an existing transcript.txt is kept without --force, and replaced with it', () => {
  const dir = started('keep');
  edit(dir, (t) => t.replace('then ', ''));
  const edited = readFileSync(join(dir, 'transcript.txt'), 'utf8');
  const again = mm(['footage', 'transcript', join(dir, 'words.json'), '--out', dir]);
  assert.equal(again.status, 2);
  assert.match(again.stderr, /already exists.*--force/);
  assert.equal(readFileSync(join(dir, 'transcript.txt'), 'utf8'), edited);
  const forced = mm(['footage', 'transcript', join(dir, 'words.json'), '--out', dir, '--force']);
  assert.equal(forced.status, 0, forced.out);
  assert.match(readFileSync(join(dir, 'transcript.txt'), 'utf8'), /then the plan/);
});

test('--apply: a deleted line becomes one approved cut that approvedCuts accepts, with a summary and the next command', () => {
  const dir = started('apply');
  edit(dir, (t) => t.split('\n').filter((l) => !l.startsWith('[0:04]')).join('\n'));
  const r = mm(['footage', 'transcript', '--apply', dir]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /5 words removed in 1 cut, 3\.16 s of 5\.9 s/);
  assert.match(r.stdout, /mm footage cut <video> --name <n> --cuts .*cuts\.approved\.json/);
  const doc = readJson(join(dir, 'cuts.approved.json'));
  const cuts = approvedCuts(doc);
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].kind, 'transcript-edit');
  assert.deepEqual(cuts[0].words, ['then', 'the', 'plan', 'is', 'simple.']);
  assert.equal(cuts[0].end, 5.9);
  assert.ok(doc.material.note);
  // a second run keeps the file unless --force
  const again = mm(['footage', 'transcript', '--apply', dir]);
  assert.equal(again.status, 2);
  assert.match(again.stderr, /already exists.*--force/);
  assert.equal(mm(['footage', 'transcript', '--apply', dir, '--force']).status, 0);
  // --out writes elsewhere
  const elsewhere = join(TMP, 'apply-out');
  assert.equal(mm(['footage', 'transcript', '--apply', dir, '--out', elsewhere]).status, 0);
  assert.equal(readJson(join(elsewhere, 'cuts.approved.json')).cuts.length, 1);
});

test('--apply: no deletion writes an empty cut list and says so', () => {
  const dir = started('none');
  const r = mm(['footage', 'transcript', '--apply', dir]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /nothing was deleted/);
  assert.deepEqual(readJson(join(dir, 'cuts.approved.json')).cuts, []);
  assert.deepEqual(approvedCuts(readJson(join(dir, 'cuts.approved.json'))), []);
});

test('--apply: an added word exits 2 naming the word and its line, and writes nothing', () => {
  const dir = started('added');
  edit(dir, (t) => t.replace('plan is', 'plan banana is'));
  const line = readFileSync(join(dir, 'transcript.txt'), 'utf8').split('\n').findIndex((l) => l.includes('banana')) + 1;
  const r = mm(['footage', 'transcript', '--apply', dir]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, new RegExp(`line ${line}: "banana"`));
  assert.match(r.stderr, /only be deleted/);
  assert.equal(existsSync(join(dir, 'cuts.approved.json')), false);
});

test('bad input exits 2 with a plain message', () => {
  assert.equal(mm(['footage', 'transcript']).status, 2);
  const nothing = mm(['footage', 'transcript', '--apply', join(TMP, 'no-such-folder')]);
  assert.equal(nothing.status, 2);
  assert.match(nothing.stderr, /cannot read/);
  const bad = mm(['footage', 'transcript', join(TMP, 'no-such.json'), '--out', TMP]);
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /cannot read/);
});
