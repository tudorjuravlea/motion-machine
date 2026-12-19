// mm reel: a talking recording and its words become a cut, captioned vertical film. The pure parts (which cuts
// are approved on their own, the story written) and the review rules reel leans on (the quiet before the first
// word and after the last, the spoken remarks without a screencast) are tested here; the whole command on a
// recording is tests/cli/reel-run.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approveCuts, reelStory } from '../../scripts/lib/reel.mjs';
import { review } from '../../scripts/lib/footage-review.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { parseReel } from '../../scripts/reel.mjs';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, mm } from './cli-helpers.mjs';

const cut = (o) => ({ id: 'c001', kind: 'retake', start: 1, end: 2, words: [], reason: 'r', confidence: 0.9, ...o });
const W = (rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));

test('approveCuts: a cut at or over the threshold is approved, one under it is left in', () => {
  const out = approveCuts({ cuts: [cut({ id: 'c001', confidence: 0.75 }), cut({ id: 'c002', confidence: 0.74 }), cut({ id: 'c003', confidence: 0.95 })] });
  assert.deepEqual(out.cuts.map((c) => c.approved), [true, false, true]);
  assert.deepEqual(approveCuts({ cuts: [cut({ confidence: 0.6 })] }, { min: 0.5 }).cuts.map((c) => c.approved), [true]);
});

test('approveCuts: a judgement call stays in, unless it is the speaker saying to drop it', () => {
  const out = approveCuts({ cuts: [
    cut({ id: 'c001', kind: 'retake', confidence: 0.95, judgement: 'which take' }),
    cut({ id: 'c002', kind: 'spoken-edit', confidence: 0.7, judgement: 'which attempt the remark refers to' }),
    cut({ id: 'c003', kind: 'false-start', confidence: 0.9 }),
  ] });
  assert.deepEqual(out.cuts.map((c) => c.approved), [false, true, true]);
});

test('approveCuts: a low-confidence retake is left in and listed; the file keeps its other fields', () => {
  const proposed = { kind: 'cuts', status: 'proposed', language: 'en', duration: 9, cuts: [cut({ kind: 'retake', confidence: 0.5, words: ['so'] })] };
  const doc = approveCuts(proposed);
  assert.equal(doc.cuts[0].approved, false);
  assert.equal(doc.status, 'approved');
  assert.equal(doc.language, 'en');
  assert.equal(doc.duration, 9);
  assert.equal(proposed.cuts[0].approved, undefined, 'the proposal is not changed');
});

test('reelStory: one scene of talking-full with the punch move, a karaoke caption beat and the platform; it validates', () => {
  const story = reelStory({ id: 'my-reel', title: 'My reel', language: 'en', asset: 'talk-9x16', duration: 12.4, platform: 'tiktok' });
  assert.equal(story.platform, 'tiktok');
  assert.deepEqual(story.formats, ['9x16']);
  assert.equal(story.footage.asset, 'assets/talk-9x16/');
  assert.equal(story.audio.track, 'assets/talk-9x16/voice.wav');
  assert.equal(story.scenes.length, 1);
  const [scene] = story.scenes;
  assert.equal(scene.layout, 'layouts/talking-full');
  assert.equal(scene.duration, 12.4);
  assert.equal(scene.move, 'moves/punch');
  assert.deepEqual(scene.moveParams, { scale: 1.06, count: 'film' });
  assert.equal(scene.id, 'talk-1');
  assert.deepEqual(scene.beats, [{ at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } }]);
  const v = validators().story;
  assert.ok(v(story), JSON.stringify(v.errors));
});

test('review: a head and a tail are proposed when the quiet at either end is long enough', () => {
  const words = W([['hello', 1.5], ['there', 1.9], ['friends', 7.7]]);
  const doc = review(words, { duration: 10 });
  const head = doc.cuts.find((c) => c.kind === 'head'), tail = doc.cuts.find((c) => c.kind === 'tail');
  assert.deepEqual([head.start, head.end, head.confidence, head.words], [0, 1.28, 0.9, []]);
  assert.match(head.reason, /nothing is said before the first word/);
  assert.deepEqual([tail.start, tail.end], [8.34, 10]);
});

test('review: no head when the first word starts within the pad, no tail when the last ends near the end, none without a duration', () => {
  const near = review(W([['hello', 0.2], ['there', 0.6]]), { duration: 1.2 });
  assert.deepEqual(near.cuts.filter((c) => c.kind === 'head' || c.kind === 'tail'), []);
  const unknown = review(W([['hello', 1.5], ['there', 1.9]]));
  assert.deepEqual(unknown.cuts.filter((c) => c.kind === 'head' || c.kind === 'tail'), []);
  const edge = review(W([['hello', 0.31], ['there', 0.7]]), { duration: 2 });
  assert.ok(!edge.cuts.some((c) => c.kind === 'head'), '0.09 s is under the least a cut can be');
});

test('review: the new spoken remarks are found without the screencast flag only when `spoken` is set', () => {
  for (const remark of ['scrap that', 'take two', 'from the top', 'cut this out', 'let me say that again']) {
    const said = remark.split(' ');
    const words = W([['so', 1], ['the', 1.4], ['first', 1.8], ['thing', 2.2], ...said.map((t, i) => [t, 3 + i * 0.35]), ['now', 6], ['the', 6.4], ['real', 6.8], ['one', 7.2]]);
    assert.ok(!review(words).cuts.some((c) => c.kind === 'spoken-edit'), `${remark}: not without the option`);
    const on = review(words, { spoken: true }).cuts.filter((c) => c.kind === 'spoken-edit');
    assert.equal(on.length, 1, remark);
    assert.ok(on[0].judgement, 'still a judgement');
    assert.ok(on[0].words.includes(said.at(-1)));
  }
});

test('mm reel with no --words exits 2 and says how to get a transcript', () => {
  const r = mm(['reel', 'talk.mp4', '--preset', 'editorial', '--id', 'x-reel']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /transcript with word times/);
  assert.match(r.stderr, /mm gen transcribe/);
  assert.match(r.stderr, /WhisperX/);
});

test('mm reel with an unknown flag exits 2 and shows the usage', () => {
  const r = mm(['reel', 'talk.mp4', '--no-such-flag']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /unknown option --no-such-flag/);
  assert.match(r.stderr, /usage: mm reel /);
});

test('mm reel refuses a platform or a look it does not know, before any file is read', () => {
  assert.match(mm(['reel', 'talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel', '--platform', 'telegram']).stderr, /--platform takes/);
  assert.match(mm(['reel', 'talk.mp4', '--words', 'w.json', '--id', 'a-reel']).stderr, /give a style/);
});

test('reelStory with music: audio.music names the file, the grid describes it, and the story validates; without music there is no audio.music', () => {
  const base = { id: 'my-reel', title: 'My reel', language: 'en', asset: 'talk-9x16', duration: 12.4, platform: 'reels' };
  assert.equal('music' in reelStory(base).audio, false);
  assert.deepEqual(reelStory(base).audio, { track: 'assets/talk-9x16/voice.wav', bpm: null, beats: null });
  const story = reelStory({ ...base, music: { track: 'assets/gen/music-fit.wav', bpm: 120, beats: 'assets/gen/music-fit.beats.json' } });
  assert.deepEqual(story.audio, { track: 'assets/talk-9x16/voice.wav', bpm: 120, beats: 'assets/gen/music-fit.beats.json', music: { track: 'assets/gen/music-fit.wav' } });
  const v = validators().story;
  assert.ok(v(story), JSON.stringify(v.errors));
  assert.equal(reelStory({ ...base, music: { track: 'assets/gen/music.wav' } }).audio.bpm, null, 'a music file with no grid declares none');
});

test('mm reel --music is read as an option, and a file that is not there is refused before any work', () => {
  assert.equal(parseReel(['talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel', '--music', 'm.wav']).music, 'm.wav');
  assert.equal(parseReel(['talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel']).music, null);
  const r = mm(['reel', 'talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel', '--music', 'nowhere.wav']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /--music: no such file|no such file/);
});

test('mm reel --plan is read as an option; a plan that is not there, is not valid or names a film that is not there is refused before any work', () => {
  assert.equal(parseReel(['talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel', '--plan', 'p.json']).plan, 'p.json');
  assert.equal(parseReel(['talk.mp4', '--words', 'w.json', '--preset', 'editorial', '--id', 'a-reel']).plan, null);
  const dir = mkdtempSync(join(tmpdir(), 'mm-reel-plan-'));
  try {
    const args = (plan) => ['reel', join(ROOT, 'package.json'), '--words', join(ROOT, 'fixtures/footage/words.json'), '--preset', 'editorial', '--id', 'plan-refusal-reel', '--plan', plan];
    const none = mm(args(join(dir, 'nowhere.json')));
    assert.equal(none.status, 2, none.out);
    assert.match(none.stderr, /--plan: no such file/);
    writeFileSync(join(dir, 'bad.json'), JSON.stringify({ hook: 5, inserts: [{ show: 'banner', at: 1, for: 2 }, { show: 'panel', at: 1 }] }));
    const bad = mm(args(join(dir, 'bad.json')));
    assert.equal(bad.status, 2, bad.out);
    assert.match(bad.stderr, /has 4 problems:/);
    assert.match(bad.stderr, /hook: must be text/);
    assert.match(bad.stderr, /inserts\[0\]\.show: must be one of panel, full, film/);
    assert.match(bad.stderr, /inserts\[1\]: needs "for" or "until"/);
    writeFileSync(join(dir, 'film.json'), JSON.stringify({ inserts: [{ show: 'film', at: 3, for: 2, film: 'missing-film.mp4' }] }));
    const film = mm(args(join(dir, 'film.json')));
    assert.equal(film.status, 2, film.out);
    assert.match(film.stderr, /no such film: .*missing-film\.mp4/);
    assert.ok(!existsSync(join(ROOT, 'pieces/plan-refusal-reel')), 'nothing was written');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
