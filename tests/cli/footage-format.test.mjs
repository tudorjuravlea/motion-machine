// `mm footage format` on a recording made here (four flat colours, so the cuts are known): format.json and
// format.md hold the shots, the first seconds and, with --words, the speech; no word of the transcript is written;
// --length rescales the rows; the video is left as it was.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';

const TMP = join(ROOT, `.tmp-footage-format-${process.pid}`);
const REF = join(TMP, 'ref.mp4'), WORDS = join(TMP, 'words.json');
const W = (...rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const sha = (f) => createHash('sha1').update(readFileSync(f)).digest('hex');

before(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-filter_complex',
    'color=c=red:s=90x160:r=30:d=1[a];testsrc2=s=90x160:r=30:d=1.5[b];color=c=blue:s=90x160:r=30:d=4[c];color=c=green:s=90x160:r=30:d=3.5[d];[a][b][c][d]concat=n=4:v=1:a=0,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'ultrafast', REF]).status, 0);
  writeFileSync(WORDS, JSON.stringify({ language: 'en', words: W(['Did', 0.2], ['you', 0.55], ['know', 0.9], ['zebras?', 1.25], ['Three', 2.6], ['things', 3], ['matter.', 3.4], ['Start', 7], ['now.', 7.4]) }));
});
after(() => rmSync(TMP, { recursive: true, force: true }));

test('the picture alone: shots, the first seconds and a row a shot; the speech is said to be unread', () => {
  const out = join(TMP, 'plain'), before = sha(REF);
  const r = mm(['footage', 'format', REF, '--out', out]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /10 s, 4 shots, typically 2\.5 s, 3 cuts every 10 s; 2 cuts in the first 3 s/);
  assert.match(r.out, /no --words/);
  assert.deepEqual(readdirSync(out).sort(), ['format.json', 'format.md']);
  const doc = readJson(join(out, 'format.json'));
  assert.equal(doc.kind, 'format');
  assert.deepEqual(doc.picture, { width: 90, height: 160, format: '9x16' });
  assert.deepEqual(doc.shots.lengths, [1, 1.5, 4, 3.5]);
  assert.equal(doc.speech, null);
  assert.deepEqual(doc.skeleton.map((s) => s.role), ['hook', 'hook', 'body', 'close']);
  assert.equal(sha(REF), before, 'the reference is not changed');
});

test('with --words: the opening\'s kind, the pace and a word count a shot, and no word of the transcript anywhere', () => {
  const out = join(TMP, 'spoken');
  const r = mm(['footage', 'format', REF, '--words', WORDS, '--length', '20', '--out', out]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /the opening is: question, address/);
  const doc = readJson(join(out, 'format.json'));
  assert.deepEqual(doc.hook.opening.kinds, ['question', 'address']);
  assert.equal(doc.speech.words, 9);
  assert.equal(doc.length, 20);
  assert.deepEqual(doc.skeleton.map((s) => [s.seconds, s.words]), [[2, 3], [3, 1], [8, 3], [7, 2]]);
  for (const f of ['format.json', 'format.md']) assert.doesNotMatch(readFileSync(join(out, f), 'utf8'), /zebras/i, f);
  assert.match(readFileSync(join(out, 'format.md'), 'utf8'), /Do not copy the times/);
});

test('usage: one video, a real file, a length above 0', () => {
  assert.equal(mm(['footage', 'format']).status, 2);
  assert.match(mm(['footage', 'format', join(TMP, 'nope.mp4')]).out, /no such file/);
  assert.match(mm(['footage', 'format', REF, '--length', '0', '--out', join(TMP, 'x')]).out, /--length must be/);
});
