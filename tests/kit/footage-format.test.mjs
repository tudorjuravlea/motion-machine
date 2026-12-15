// The pure half of `mm footage format` on hand-made shots and words: the shot numbers, the speech numbers, the
// first seconds, the row-a-shot skeleton and its rescaling, and that the page holds no word of the reference.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEPT_NOTE, formatMd, hookOf, shotsOf, skeletonOf, speechOf } from '../../scripts/lib/footage-format.mjs';

const W = (...rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const SCENES = [{ start: 0, end: 1 }, { start: 1, end: 2.5 }, { start: 2.5, end: 6.5 }, { start: 6.5, end: 10 }];
const WORDS = W(['Did', 0.2], ['you', 0.55], ['know', 0.9], ['zebras?', 1.25], ['Three', 2.6], ['things', 3], ['matter.', 3.4], ['Start', 7], ['now.', 7.4]);

test('shots: how many, the typical, shortest and longest, and the cuts every 10 s', () => {
  assert.deepEqual(shotsOf(SCENES, 10), { count: 4, medianS: 2.5, shortestS: 1, longestS: 4, cutsPer10s: 3, lengths: [1, 1.5, 4, 3.5] });
  assert.equal(shotsOf([{ start: 0, end: 8 }], 8).cutsPer10s, 0);
});

test('speech: pace while speaking, share spoken, longest silence, sentences; null without words', () => {
  const p = speechOf(WORDS, 10);
  assert.equal(p.words, 9);
  assert.equal(p.sentences, 3);
  assert.equal(p.longestSilenceS, 3.3);
  assert.equal(p.spokenShare, 0.32);   // 7.5 s from first to last word, less 1.05 s and 3.3 s of silence, over 10 s
  assert.equal(p.wordsPerSecond, 2.86);
  assert.equal(speechOf(null, 10), null);
  assert.equal(speechOf([], 10), null);
});

test('the first seconds: the first shot, the cuts inside them, the first word, the kind of opening and no text', () => {
  const h = hookOf(SCENES, WORDS, 'en');
  assert.deepEqual([h.firstShotS, h.cuts, h.firstWordS, h.words], [1, 2, 0.2, 5]);
  assert.deepEqual(h.opening.kinds, ['question', 'address']);
  assert.equal(h.opening.words, 4);
  assert.doesNotMatch(JSON.stringify(h), /zebras/i);
  assert.deepEqual(hookOf(SCENES), { seconds: 3, firstShotS: 1, cuts: 2 });
  assert.deepEqual(hookOf(SCENES, W(['So', 0.2], ['here', 0.6], ['7', 1], ['ideas.', 1.4]), 'en').opening.kinds, ['number', 'leans-back']);
  assert.match(hookOf(SCENES, WORDS, 'xx').opening.judged, /shape only/);
});

test('one row a shot: role, seconds, share and a word count; --length rescales and marks a shot too short to read', () => {
  const rows = skeletonOf(SCENES, WORDS, 10);
  assert.deepEqual(rows.map((r) => [r.n, r.role, r.seconds, r.share, r.words]), [[1, 'hook', 1, 0.1, 3], [2, 'hook', 1.5, 0.15, 1], [3, 'body', 4, 0.4, 3], [4, 'close', 3.5, 0.35, 2]]);
  assert.deepEqual(skeletonOf(SCENES, null, 10, 20).map((r) => r.seconds), [2, 3, 8, 7]);
  const tight = skeletonOf(SCENES, null, 10, 4);
  assert.deepEqual(tight.map((r) => [r.seconds, r.short ?? false]), [[0.4, true], [0.6, false], [1.6, false], [1.4, false]]);
  assert.equal(skeletonOf([{ start: 0, end: 9 }], null, 9)[0].role, 'hook', 'a film of one shot');
});

test('the page: the numbers, the table, how to use it, and not a word of the reference', () => {
  const doc = { duration: 10, picture: { width: 1080, height: 1920, format: '9x16' }, length: 20, shots: shotsOf(SCENES, 10), hook: hookOf(SCENES, WORDS, 'en'), speech: speechOf(WORDS, 10), skeleton: skeletonOf(SCENES, WORDS, 10, 20) };
  const md = formatMd(doc);
  assert.ok(md.includes(KEPT_NOTE));
  assert.match(md, /Shots: 4, typically 2\.5 s/);
  assert.match(md, /asks a question, speaks to the viewer/);
  assert.match(md, /Shot by shot \(rescaled to 20 s\)/);
  assert.match(md, /\| 3 \| body \| 8 \| 40 % \| 3 \|/);
  assert.match(md, /Do not copy the times/);
  assert.doesNotMatch(md, /zebras/i);
  assert.match(formatMd({ ...doc, speech: null, hook: hookOf(SCENES), skeleton: skeletonOf(SCENES, null, 10) }), /Speech: not read \(give --words/);
});
