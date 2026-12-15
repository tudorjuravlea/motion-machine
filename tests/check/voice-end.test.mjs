// W-VOICE-END (SPEC §7): the film ends before its voice file does. The comparison is a pure function and runs
// here without a browser; the integration cases build a voiced piece in a temp copy of the base film, with a
// short silent file from the repo's own ffmpeg, and run the gate on it.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gate, warnsOnly, row } from './_harness.mjs';
import { variant, cleanup } from './_variant.mjs';
import { bin } from '../../scripts/lib/ffmpeg.mjs';
import { voiceEnd, FRAME_S } from '../../scripts/check/W-VOICE-END.mjs';

const run = gate();
after(cleanup);
const only = { only: ['W-VOICE-END'] };
const FILM_S = 25;   // the base film: five scenes of five seconds

/** A voiced copy of the base film: audio.track is a silent wav of `voiceS` seconds, with a words file unless `words` is false. */
const voiced = (voiceS, { words = true, track = 'v.wav' } = {}) => variant('_base/film', ({ story, dir }) => {
  const r = spawnSync(bin('ffmpeg'), ['-y', '-hide_banner', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', String(voiceS), join(dir, 'v.wav')]);
  assert.equal(r.status, 0, String(r.stderr));
  story.audio.track = track;
  if (words) writeFileSync(join(dir, 'v.words.json'), JSON.stringify({ words: [{ text: 'one', start: 1, end: 1.4 }, { text: 'last', start: 23.9, end: voiceS - 1.2 }] }));
});

test('voiceEnd: the film may be a frame short of the voice, no more', () => {
  assert.equal(FRAME_S, 1 / 30);
  assert.deepEqual(voiceEnd({ filmS: 25, voiceS: 25.74, frameS: FRAME_S }), { cut: true, byS: 25.74 - 25 });
  assert.equal(voiceEnd({ filmS: 25, voiceS: 25, frameS: FRAME_S }).cut, false);
  assert.equal(voiceEnd({ filmS: 25, voiceS: 25 + FRAME_S, frameS: FRAME_S }).cut, false, 'exactly one frame is allowed');
  assert.equal(voiceEnd({ filmS: 25, voiceS: 25.04, frameS: FRAME_S }).cut, true);
  assert.equal(voiceEnd({ filmS: 26, voiceS: 25, frameS: FRAME_S }).cut, false, 'a film longer than its voice is not this rule');
  assert.equal(voiceEnd({ filmS: 25, voiceS: 25.04, frameS: 0.1 }).cut, false, 'the frame is the caller\'s');
});

test('a film that ends 0.74 s before its voice file warns, with the numbers', async () => {
  const r = warnsOnly(await run(voiced(FILM_S + 0.74), only), 'W-VOICE-END');
  assert.equal(r.evidence.filmS, FILM_S);
  assert.ok(Math.abs(r.evidence.voiceS - 25.74) < 0.01, `voiceS ${r.evidence.voiceS}`);
  assert.ok(Math.abs(r.evidence.lastWordEndS - 24.54) < 0.01);
  assert.ok(Math.abs(r.evidence.tailS - 1.2) < 0.01);
  assert.ok(Math.abs(r.evidence.measured - 0.74) < 0.01);
  assert.match(r.evidence.reason, /^the film ends 0\.7\d s before its voice file does \(the last word ends at 24\.54 s, the file at 25\.7\d s\): the tail of the voice is cut$/);
});

test('a voice file the film covers passes with the same numbers', async () => {
  const r = row(await run(voiced(FILM_S - 2), only), 'W-VOICE-END');
  assert.equal(r.status, 'PASS', JSON.stringify(r.evidence));
  assert.equal(r.evidence.filmS, FILM_S);
  assert.ok(r.evidence.measured < 0);
});

test('a track with no words file is music, no track is none, a deck has no clock: all SKIP', async () => {
  assert.match(row(await run(voiced(FILM_S + 1, { words: false }), only), 'W-VOICE-END').evidence.reason, /no \.words\.json beside v\.wav/);
  assert.match(row(await run('_base/film', only), 'W-VOICE-END').evidence.reason, /no audio\.track/);
  assert.match(row(await run('_base/deck', only), 'W-VOICE-END').evidence.reason, /deck/);
});

test('a voice file that cannot be read is a SKIP with the reason, never a PASS', async () => {
  const d = variant('_base/film', ({ story, dir }) => {
    story.audio.track = 'v.wav';
    writeFileSync(join(dir, 'v.wav'), 'not audio');
    writeFileSync(join(dir, 'v.words.json'), JSON.stringify({ words: [{ text: 'a', start: 1, end: 2 }] }));
  });
  const r = row(await run(d, only), 'W-VOICE-END');
  assert.equal(r.status, 'SKIP');
  assert.match(r.evidence.reason, /^v\.wav could not be read/);
  const gone = variant('_base/film', ({ story, dir }) => { story.audio.track = 'gone.wav'; writeFileSync(join(dir, 'gone.words.json'), '[]'); });
  assert.equal(row(await run(gone, only), 'W-VOICE-END').status, 'SKIP');
});
