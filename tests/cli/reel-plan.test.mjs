// mm reel --plan without a browser or ffmpeg: the plan file's errors, where each insert lands on the reel's clock
// (phrases, lead, until, nth, overlap, trimming, the 60 s cap, rounding to the frame), the scenes the story is written
// as, the film a plan names, and the punch alternation across an insert. The whole command is tests/cli/reel-run.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './cli-helpers.mjs';
import { planScenes, reelStory, insertLines, SAFE_CUTS, LEAD, MIN_INSERT } from '../../scripts/lib/reel.mjs';
import { planProblems, resolveFilm, talkingLayouts } from '../../scripts/lib/reel-plan.mjs';
import { validators } from '../../scripts/lib/validate.mjs';

const W = (text, at, dur = 0.3) => ({ text, at, end: Math.round((at + dur) * 1000) / 1000 });
/** words every 0.4 s from 0.4: "one two three …" */
const say = (...t) => t.map((x, i) => W(x, Math.round((0.4 + i * 0.4) * 1000) / 1000));
const words = say('every', 'frame', 'comes', 'from', 'time', 'pauses', 'fall', 'away', 'between', 'lines', 'cuts', 'land', 'quietly', 'the', 'voice', 'carries');
const ids = (r) => r.scenes.map((s) => s.id);
const spans = (r) => r.scenes.map((s) => [s.id, s.start, s.duration]);
const plan = (...inserts) => ({ inserts });
const panel = (o) => ({ show: 'panel', tile: { text: 'a tile' }, ...o });
const base = { words, duration: 10, clips: [{ start: 0 }, { start: 90 }, { start: 210 }], fps: 30 };

test('no plan: one talking scene as long as the reel, ids talk-1', () => {
  const r = planScenes({ ...base, plan: null });
  assert.deepEqual(spans(r), [['talk-1', 0, 10]]);
  assert.equal(r.scenes[0].kind, 'talk');
  assert.equal(r.scenes[0].frames, 300);
  assert.deepEqual(r.notes, []);
  assert.deepEqual(planScenes({ ...base, plan: {} }).scenes.map((s) => s.id), ['talk-1']);
});

test('an insert by seconds splits the talk: talking stretch, the insert, talking stretch', () => {
  const r = planScenes({ ...base, plan: plan(panel({ at: 3, for: 2 })) });
  assert.deepEqual(spans(r), [['talk-1', 0, 3], ['panel-1', 3, 2], ['talk-2', 5, 5]]);
  assert.deepEqual(r.scenes.map((s) => s.kind), ['talk', 'panel', 'talk']);
});

test('a phrase is found in the words, case and punctuation ignored, and the insert starts LEAD seconds before its first word', () => {
  assert.equal(LEAD, 0.3);
  const w = [W('Every,', 0.4), W('FRAME', 0.8), W('comes.', 1.2), W('from', 1.6), W('time', 2)];
  const r = planScenes({ ...base, words: w, plan: plan(panel({ at: 'frame comes', for: 1.5 })) });
  assert.deepEqual(spans(r), [['talk-1', 0, 0.5], ['panel-1', 0.5, 1.5], ['talk-2', 2, 8]]);
  assert.deepEqual(planScenes({ ...base, words: w, plan: plan(panel({ at: '  "Frame,  COMES" ', for: 1.5 })) }).scenes[1].start, 0.5);
});

test('the lead never goes before 0', () => {
  const r = planScenes({ ...base, words: [W('hello', 0.1), W('there', 0.5)], plan: plan(panel({ at: 'hello', for: 2 })) });
  assert.deepEqual(spans(r), [['panel-1', 0, 2], ['talk-1', 2, 8]]);
});

test('a phrase that is not found is an error naming it and the nearest matches', () => {
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 'frame come', for: 2 })) }), (e) => {
    assert.match(e.message, /"frame come" is not in the words/);
    assert.match(e.message, /nearest: "frame comes" at 0\.8 s/);
    return true;
  });
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 'zebra', for: 2 })) }), /"zebra" is not in the words/);
});

test('a phrase found more than once needs nth, and nth picks it', () => {
  const w = say('the', 'cat', 'sat', 'the', 'cat', 'ran');
  assert.throws(() => planScenes({ ...base, words: w, plan: plan(panel({ at: 'the cat', for: 1.5 })) }), (e) => {
    assert.match(e.message, /"the cat" is said 2 times \(at 0\.4 s, 1\.6 s\)/);
    assert.match(e.message, /nth/);
    return true;
  });
  const r = planScenes({ ...base, words: w, plan: plan(panel({ at: 'the cat', nth: 2, for: 1.5 })) });
  assert.equal(r.scenes[1].start, 1.3, 'second "the" at 1.6, less the lead');
  assert.throws(() => planScenes({ ...base, words: w, plan: plan(panel({ at: 'the cat', nth: 3, for: 1.5 })) }), /said 2 times, so nth 3 is not there/);
  assert.equal(planScenes({ ...base, words: w, plan: plan(panel({ at: 'sat', nth: 1, for: 1.5 })) }).scenes[1].start, 0.9);
});

test('until runs to the end of that phrase\'s last word, searched from the insert\'s start; for and until together, or neither, are errors', () => {
  const r = planScenes({ ...base, plan: plan(panel({ at: 'frame', until: 'from time' })) });
  assert.deepEqual(spans(r), [['talk-1', 0, 0.5], ['panel-1', 0.5, 1.8], ['talk-2', 2.3, 7.7]]);
  const r2 = planScenes({ ...base, plan: plan(panel({ at: 'frame', until: 'the' })) });
  assert.deepEqual(spans(r2), [['talk-1', 0, 0.5], ['panel-1', 0.5, 5.4], ['talk-2', 5.9, 4.1]]);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 'frame', until: 'every' })) }), /"every" is not said after/);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 2, for: 2, until: 'time' })) }), /"for" or "until", not both/);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 2 })) }), /needs "for" or "until"/);
});

test('inserts may not overlap, may touch, and are put in order of time; ids count each kind from 1', () => {
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 2, for: 3 }), { show: 'full', at: 4, for: 2, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'x' }] }) }), /insert 2 \(full, 4 s\) starts before insert 1 \(panel, 2 s to 5 s\) ends/);
  const full = { show: 'full', at: 1.5, for: 1.5, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'x' }] };
  const r = planScenes({ ...base, plan: plan(panel({ at: 6, for: 2 }), panel({ at: 3, for: 2 }), full) });
  assert.deepEqual(ids(r), ['talk-1', 'full-1', 'panel-1', 'talk-2', 'panel-2', 'talk-3']);
  const touching = planScenes({ ...base, plan: plan(panel({ at: 2, for: 2 }), panel({ at: 4, for: 2 })) });
  assert.deepEqual(ids(touching), ['talk-1', 'panel-1', 'panel-2', 'talk-2']);
});

test('an insert lasts at least 1.2 s; one past the end of the reel is trimmed with a note; one that starts after the end is an error', () => {
  assert.equal(MIN_INSERT, 1.2);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 2, for: 1.1 })) }), /insert 1 \(panel, 2 s\) lasts 1\.1 s; an insert lasts at least 1\.2 s/);
  const r = planScenes({ ...base, plan: plan(panel({ at: 8, for: 5 })) });
  assert.deepEqual(spans(r), [['talk-1', 0, 8], ['panel-1', 8, 2]]);
  assert.match(r.notes[0], /insert 1 \(panel, 8 s\) runs past the end of the reel; it is trimmed to 2 s/);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 10, for: 2 })) }), /starts at 10 s, at or after the end of the reel \(10 s\)/);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: 9.5, for: 2 })) }), /lasts 0\.5 s; an insert lasts at least 1\.2 s/);
  assert.throws(() => planScenes({ ...base, plan: plan(panel({ at: -1, for: 2 })) }), /"at" is a number of seconds from 0/);
});

test('an insert in the first 2 s gets a note; an insert at 0 leaves no opening talking scene', () => {
  const r = planScenes({ ...base, plan: plan(panel({ at: 1, for: 2 })) });
  assert.match(r.notes.join('\n'), /insert 1 \(panel, 1 s\) starts in the first 2 s, before the speaker is established/);
});

test('a hook needs a talking first scene: refused when an insert opens the reel', () => {
  assert.throws(() => planScenes({ ...base, plan: { hook: 'Hello', inserts: [panel({ at: 0, for: 2 })] } }), /the hook needs the speaker on the first frame; the first insert starts at 0 s/);
  const ok = planScenes({ ...base, plan: { hook: 'Hello', inserts: [panel({ at: 3, for: 2 })] } });
  assert.equal(ok.scenes[0].kind, 'talk');
  assert.equal(ok.hook, 'Hello');
  assert.equal(planScenes({ ...base, plan: { inserts: [panel({ at: 3, for: 2 })] } }).hook, null);
});

test('a talking stretch over 60 s is split at the clip seam nearest its middle', () => {
  const clips = [{ start: 0 }, { start: 600 }, { start: 1500 }, { start: 2700 }];   // seams at 20 s, 50 s, 90 s of a 150 s reel at 30 fps
  const r = planScenes({ words: [], duration: 150, clips, fps: 30, plan: null });
  assert.deepEqual(spans(r), [['talk-1', 0, 50], ['talk-2', 50, 40], ['talk-3', 90, 60]]);
  assert.ok(r.scenes.every((s) => s.duration <= 60));
});

test('without a seam the split falls on the word gap nearest the middle, and without words on the middle frame', () => {
  const w = [W('a', 10), W('b', 30), W('c', 50.2), W('d', 58), W('e', 80)];   // the gaps' middles: 20.15, 40.25, 54.25, 69.15
  const r = planScenes({ words: w, duration: 110, clips: [{ start: 0 }], fps: 30, plan: null });
  assert.deepEqual(spans(r), [['talk-1', 0, 54.266], ['talk-2', 54.266, 55.734]], 'the middle of the gap, on a frame');
  const bare = planScenes({ words: [], duration: 110, clips: [], fps: 30, plan: null });
  assert.deepEqual(spans(bare), [['talk-1', 0, 55], ['talk-2', 55, 55]]);
});

test('a stretch of 200 s is split until every scene is under the cap; an insert over 60 s is refused', () => {
  const r = planScenes({ words: [], duration: 200, clips: [], fps: 30, plan: null });
  assert.ok(r.scenes.length >= 4 && r.scenes.every((s) => s.duration <= 60), spans(r).join(' | '));
  assert.equal(r.scenes.reduce((n, s) => n + s.frames, 0), 6000);
  assert.throws(() => planScenes({ words: [], duration: 200, clips: [], fps: 30, plan: plan(panel({ at: 10, for: 61 })) }), /lasts 61 s; a scene lasts at most 60 s/);
  const around = planScenes({ words: [], duration: 300, clips: [], fps: 30, plan: plan(panel({ at: 100, for: 5 })) });
  assert.ok(around.scenes.every((s) => s.duration <= 60), spans(around).join(' | '));
});

test('every scene starts and ends on a frame and the durations add up to the reel exactly', () => {
  for (const fps of [24, 25, 29.97, 30, 60]) {
    for (const duration of [10, 10.033, 12.4, 87.123]) {
      const plan0 = plan(panel({ at: 2.1, for: 1.7 }), panel({ at: 5.33, for: 2.2 }));
      const r = planScenes({ words, duration, clips: [{ start: 0 }, { start: 77 }], fps, plan: plan0 });
      assert.equal(r.scenes.reduce((n, s) => n + s.frames, 0), Math.round(duration * fps), `${fps} fps, ${duration} s: frames`);
      let at = 0;
      for (const s of r.scenes) { assert.equal(s.startFrame, at); at += s.frames; assert.ok(s.frames >= 1); }
      const ms = r.scenes.reduce((n, s) => n + Math.round(s.duration * 1000), 0);
      assert.equal(ms, Math.round(duration * 1000), `${fps} fps, ${duration} s: seconds`);
      for (const s of r.scenes) assert.ok(s.start * fps <= s.startFrame + 1e-6 && s.start * fps > s.startFrame - 0.05 * 1 - 1e-6, `${s.id} starts at ${s.start}, not before its frame`);
    }
  }
});

test('the story\'s scene durations match the plan, and the last scene ends where the cut ends', () => {
  const r = planScenes({ ...base, duration: 8.767, plan: plan(panel({ at: 3, for: 2 })) });
  assert.equal(r.scenes.at(-1).start + r.scenes.at(-1).duration, 8.767);
});

test('a film shorter than its insert shortens the insert, with a note; below the least an insert lasts it is an error', () => {
  const film = { show: 'film', at: 2, for: 4, film: 'x.mp4' };
  const r = planScenes({ ...base, plan: plan(film), filmLengths: [2.5] });
  assert.deepEqual(spans(r).slice(0, 2), [['talk-1', 0, 2], ['film-1', 2, 2.5]]);
  assert.match(r.notes[0], /insert 1 \(film, 2 s\): the film has 2\.5 s after its start, so the insert is shortened from 4 s to 2\.5 s/);
  assert.throws(() => planScenes({ ...base, plan: plan(film), filmLengths: [0.8] }), /the film has 0\.8 s after its start; an insert lasts at least 1\.2 s/);
  assert.deepEqual(spans(planScenes({ ...base, plan: plan(film), filmLengths: [9] })).slice(0, 2), [['talk-1', 0, 2], ['film-1', 2, 4]]);
});

test('a full insert\'s beats must arrive inside the insert', () => {
  const full = { show: 'full', at: 2, for: 2, layout: 'layouts/statement', beats: [{ at: 2.5, slot: 'headline', fx: 'entrances/fade', text: 'x' }] };
  assert.throws(() => planScenes({ ...base, plan: plan(full) }), /its beat for "headline" arrives at 2\.5 s but the insert lasts 2 s/);
});

// the punch alternation: clips are numbered from the film's start (even clips as shot, odd ones punched);
// a scene after an insert starts on the other size than the talking scene before it ended on
const state = (r, i, clips, fps) => {
  const idx = (f) => clips.reduce((k, c, j) => (c.start <= f ? j : k), 0);
  const s = r.scenes[i];
  return { first: (idx(s.startFrame) + (s.flip ? 1 : 0)) % 2, last: (idx(s.startFrame + s.frames - 1) + (s.flip ? 1 : 0)) % 2 };
};
test('a talking scene after an insert starts on the other size than the one before it ended on, whatever the clip count says', () => {
  for (let at = 1; at < 9; at += 0.37) {
    const clips = [{ start: 0 }, { start: 75 }, { start: 150 }, { start: 225 }];
    const r = planScenes({ ...base, clips, plan: plan(panel({ at, for: 1.3 })) });
    if (r.scenes.length < 3) continue;
    const before = state(r, r.scenes.findIndex((s) => s.kind === 'panel') - 1, clips), after = state(r, r.scenes.findIndex((s) => s.kind === 'panel') + 1, clips);
    assert.notEqual(after.first, before.last, `insert at ${at} s`);
  }
});

test('flip is set only when counting would give the same size; scenes that touch with no insert between keep one count', () => {
  const clips = [{ start: 0 }, { start: 100 }, { start: 200 }];   // clips 0, 1, 2 from 0, 3.33 and 6.67 s
  // an insert from 2.5 s to 4 s: the talk before it ends in clip 0, the talk after starts in clip 1: the sizes already differ
  const apart = planScenes({ ...base, clips, plan: plan(panel({ at: 2.5, for: 1.5 })) }).scenes.filter((s) => s.kind === 'talk');
  assert.deepEqual(apart.map((s) => s.flip), [false, false]);
  // inserts from 1 s to 2.5 s and from 4.5 s to 6 s: talk-2 starts in clip 0 where talk-1 ended, so it is flipped; talk-3 starts in clip 1 where talk-2 (flipped) ended, so it is flipped back
  const forced = planScenes({ ...base, clips, plan: plan(panel({ at: 1, for: 1.5 }), panel({ at: 4.5, for: 1.5 })) }).scenes.filter((s) => s.kind === 'talk');
  assert.deepEqual(forced.map((s) => s.flip), [false, true, false]);
  const split = planScenes({ words: [], duration: 150, clips: [{ start: 0 }, { start: 60 }], fps: 30, plan: null });
  assert.deepEqual(split.scenes.map((s) => s.flip), split.scenes.map(() => false), 'a split with no insert is one run of talk: one count');
});

test('two inserts in a row do not change the flip twice: the talk after both is compared with the talk before both', () => {
  const clips = [{ start: 0 }, { start: 150 }];
  const r = planScenes({ ...base, clips, plan: plan(panel({ at: 1, for: 1.5 }), panel({ at: 2.5, for: 1.5 })) });
  const talk = r.scenes.filter((s) => s.kind === 'talk');
  const idx = (f) => clips.reduce((k, c, j) => (c.start <= f ? j : k), 0);
  const last0 = idx(talk[0].startFrame + talk[0].frames - 1) % 2;
  const first1 = (idx(talk[1].startFrame) + (talk[1].flip ? 1 : 0)) % 2;
  assert.notEqual(first1, last0);
});

// the story

const v = () => validators().story;
const asset = 'talk-9x16';
const story = (planned, extra = {}) => reelStory({ id: 'my-reel', title: 'My reel', language: 'en', asset, duration: 10, platform: 'reels', planned, fps: 30, ...extra });
const valid = (s) => { const f = v(); assert.ok(f(s), JSON.stringify(f.errors)); };

test('reelStory with no plan writes one talking scene, talk-1, with the film count; it validates', () => {
  const s = reelStory({ id: 'my-reel', title: 'My reel', language: 'en', asset, duration: 12.4, platform: 'reels' });
  valid(s);
  assert.equal(s.scenes.length, 1);
  assert.equal(s.scenes[0].id, 'talk-1');
  assert.deepEqual(s.scenes[0].moveParams, { scale: 1.06, count: 'film' });
  assert.equal(s.scenes[0].duration, 12.4);
  assert.ok(s.scenes[0].say.length > 10);
});

test('a recording over 60 s is written as several talking scenes that validate (it did not before)', () => {
  const s = reelStory({ id: 'my-reel', title: 'My reel', language: 'en', asset, duration: 150, platform: 'reels', clips: [{ start: 0 }, { start: 600 }, { start: 1500 }], words: [] });
  valid(s);
  assert.ok(s.scenes.length >= 3 && s.scenes.every((sc) => sc.duration <= 60));
  assert.deepEqual(s.scenes.map((sc) => sc.id), s.scenes.map((_, i) => `talk-${i + 1}`));
  assert.ok(s.scenes.every((sc) => sc.beats.some((b) => b.slot === 'caption')));
});

test('a plan becomes scenes: a panel scene with its frame, tile and caption; a full scene with its own layout and beats; a film scene on layouts/media', () => {
  const films = [{ show: 'film', at: 6, for: 2, film: 'x.mp4', fit: 'contain', cut: 'transitions/crossfade' }];
  const p = {
    hook: 'Watch this',
    inserts: [
      panel({ at: 'frame', for: 2, frame: 'inset', headline: 'Two numbers', tile: { fx: 'data/stat-tile', text: 'frames', value: 7, params: { label: 'a label' } } }),
      { show: 'full', at: 4, for: 1.5, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'Full' }], cut: 'transitions/crossfade', say: 'A statement fills the frame.' },
      ...films,
    ],
  };
  const planned = planScenes({ ...base, plan: p });
  const s = story(planned);
  valid(s);
  assert.deepEqual(s.scenes.map((sc) => sc.id), ['talk-1', 'panel-1', 'talk-2', 'full-1', 'talk-3', 'film-1', 'talk-4']);
  const by = (id) => s.scenes.find((sc) => sc.id === id);
  // the hook: a headline beat at 0, instant, leaving after 2.5 s or at the first insert
  const hook = by('talk-1').beats.find((b) => b.slot === 'headline');
  assert.deepEqual([hook.at, hook.text, hook.params.instant], [0, 'Watch this', true]);
  assert.equal(by('talk-1').frame, undefined);
  assert.ok(by('talk-1').beats.some((b) => b.slot === 'caption' && b.fx === 'text/caption-karaoke'));
  // a panel scene
  const pa = by('panel-1');
  assert.equal(pa.layout, 'layouts/talking-full');
  assert.equal(pa.frame, 'inset');
  const tile = pa.beats.find((b) => b.slot === 'panel');
  assert.deepEqual([tile.at, tile.fx, tile.text, tile.value, tile.params], [0, 'data/stat-tile', 'frames', 7, { label: 'a label' }]);
  assert.equal(pa.beats.find((b) => b.slot === 'headline').text, 'Two numbers');
  assert.ok(pa.beats.some((b) => b.slot === 'caption'));
  assert.equal(pa.move, null, 'the speaker is aside: no punch');
  // a full scene: its layout and beats, no speaker, no caption
  const fu = by('full-1');
  assert.equal(fu.layout, 'layouts/statement');
  assert.deepEqual(fu.beats.map((b) => b.slot), ['headline']);
  assert.equal(fu.cut, 'transitions/crossfade');
  assert.equal(fu.say, 'A statement fills the frame.');
  // a film scene
  const fi = by('film-1');
  assert.equal(fi.layout, 'layouts/media');
  assert.deepEqual(fi.beats.map((b) => [b.at, b.slot, b.asset, b.params.fit, b.params.instant]), [[0, 'film', 'assets/film-1/', 'contain', true]]);
  assert.equal(fi.cut, 'transitions/crossfade');
  for (const sc of s.scenes) assert.ok(sc.say && sc.say.length > 5, `${sc.id} has a say`);
  // the talking scenes keep the punch on the film count; the first stays as the story began
  for (const id of ['talk-1', 'talk-2', 'talk-3', 'talk-4']) { assert.equal(by(id).move, 'moves/punch'); assert.equal(by(id).moveParams.count, 'film'); assert.equal(by(id).moveParams.scale, 1.06); }
  assert.equal(by('talk-1').moveParams.flip, undefined, 'flip is written only where it is true');
  assert.equal(s.scenes.reduce((n, sc) => n + Math.round(sc.duration * 1000), 0), 10000);
});

test('the hook leaves after 2.5 s, or with the scene when the scene is shorter', () => {
  const long = story(planScenes({ ...base, plan: { hook: 'Hi', inserts: [panel({ at: 5, for: 2 })] } }));
  const h = long.scenes[0].beats.find((b) => b.slot === 'headline');
  assert.equal(h.out, 2.5);
  assert.match(h.exit, /^exits\//);
  const short = story(planScenes({ ...base, plan: { hook: 'Hi', inserts: [panel({ at: 2, for: 2 })] } }));
  const h2 = short.scenes[0].beats.find((b) => b.slot === 'headline');
  assert.equal(h2.out, undefined, 'the first insert ends it');
  valid(long); valid(short);
});

test('a scene that has no hook has no headline beat, and the talking-full panel scene of a plan with a hook is not the hook', () => {
  const s = story(planScenes({ ...base, plan: { inserts: [panel({ at: 5, for: 2 })] } }));
  assert.ok(!s.scenes.some((sc) => sc.beats.some((b) => b.slot === 'headline')));
});

test('the film scene and the speaker\'s scenes are cut the way the plan says; cuts outside the safe list are refused', () => {
  assert.deepEqual(SAFE_CUTS, ['transitions/hard-cut', 'transitions/crossfade', 'transitions/blur-crossfade', 'transitions/wipe', 'transitions/iris', 'transitions/color-dip', 'transitions/cover']);
  const problems = planProblems({ inserts: [panel({ at: 2, for: 2, cut: 'transitions/push' })] });
  assert.match(problems.join('\n'), /inserts\[0\]\.cut: transitions\/push is not safe over running footage; use one of transitions\/hard-cut, transitions\/crossfade/);
});

// the plan file's own errors

const problems = (p) => planProblems(p).join('\n');
test('planProblems: a good plan has none', () => {
  assert.deepEqual(planProblems({ hook: 'Hello', inserts: [panel({ at: 'frame', for: 2 }), { show: 'full', at: 5, until: 'time', layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'x' }] }, { show: 'film', at: 7, for: 2, film: 'a.mp4' }] }), []);
  assert.deepEqual(planProblems({}), []);
});

test('planProblems: each error is one plain sentence naming the insert and the field', () => {
  assert.match(problems({ inserts: 3 }), /inserts: must be a list/);
  assert.match(problems({ inserts: [{ at: 2, for: 2 }] }), /inserts\[0\]: needs "show": panel, full or film/);
  assert.match(problems({ inserts: [{ show: 'banner', at: 2, for: 2 }] }), /inserts\[0\]\.show: must be one of panel, full, film/);
  assert.match(problems({ inserts: [panel({ for: 2 })] }), /inserts\[0\]: needs "at"/);
  assert.match(problems({ inserts: [panel({ at: 2, for: -1 })] }), /inserts\[0\]\.for: must be a number above 0/);
  assert.match(problems({ inserts: [panel({ at: 2, for: 2, colour: 'red' })] }), /inserts\[0\]: "colour" is not a field of a plan insert/);
  assert.match(problems({ hook: 5, inserts: [] }), /hook: must be text/);
  assert.match(problems({ extra: 1 }), /"extra" is not a field of a plan/);
  assert.match(problems({ inserts: [{ show: 'full', at: 2, for: 2, beats: [] }] }), /inserts\[0\]: a full insert needs "layout" and at least one beat/);
  assert.match(problems({ inserts: [{ show: 'film', at: 2, for: 2 }] }), /inserts\[0\]: a film insert needs "film"/);
  assert.match(problems({ inserts: [panel({ at: 2, for: 2, fit: 'cover' })] }), /inserts\[0\]: "fit" belongs to a film insert/);
  assert.match(problems({ inserts: [{ show: 'film', at: 2, for: 2, film: 'a.mp4', fit: 'stretch' }] }), /inserts\[0\]\.fit: must be one of cover, contain/);
  assert.match(problems({ inserts: [panel({ at: 2, for: 2, tile: { fx: 'entrances/fade', text: 'x', colour: 1 } })] }), /inserts\[0\]\.tile: "colour" is not a field of a tile/);
  assert.match(problems({ inserts: [panel({ at: 2, for: 2, frame: 'hero' })] }), /inserts\[0\]\.frame: must be side, inset or bottom or an object/);
  assert.match(problems({ inserts: [panel({ at: 2, for: 2, nth: 0 })] }), /inserts\[0\]\.nth: must be a whole number from 1/);
});

test('planProblems: a full insert may not use a talking layout, and the layout must exist', () => {
  assert.ok(talkingLayouts().includes('layouts/talking-full') && talkingLayouts().includes('layouts/talking-cutout'));
  assert.ok(!talkingLayouts().includes('layouts/media'));
  const full = (layout) => ({ inserts: [{ show: 'full', at: 2, for: 2, layout, beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'x' }] }] });
  assert.match(problems(full('layouts/talking-full')), /inserts\[0\]\.layout: layouts\/talking-full shows the speaker; a full insert has no speaker/);
  assert.match(problems(full('layouts/nonesuch')), /inserts\[0\]\.layout: layouts\/nonesuch is not a layout/);
  assert.deepEqual(planProblems(full('layouts/statement')), []);
});

// the film a plan names

test('resolveFilm: a file is itself; a piece folder gives its 9x16 export, else its first exported format, else the walkthrough; a missing one says which command makes it', () => {
  const dir = join(ROOT, `.tmp-reel-plan-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  try {
    mkdirSync(join(dir, 'a/out'), { recursive: true }); mkdirSync(join(dir, 'b/out'), { recursive: true }); mkdirSync(join(dir, 'c/out'), { recursive: true }); mkdirSync(join(dir, 'd'), { recursive: true }); mkdirSync(join(dir, 'e/out'), { recursive: true });
    for (const p of ['a', 'b', 'c', 'e']) writeFileSync(join(dir, p, 'story.json'), JSON.stringify({ id: `piece-${p}`, formats: p === 'b' ? ['16x9', '1x1'] : ['9x16', '16x9'] }));
    writeFileSync(join(dir, 'd/story.json'), JSON.stringify({ id: 'piece-d', formats: ['9x16'] }));
    writeFileSync(join(dir, 'x.mp4'), 'x');
    writeFileSync(join(dir, 'a/out/piece-a-9x16.mp4'), 'x'); writeFileSync(join(dir, 'a/out/piece-a-16x9.mp4'), 'x');
    writeFileSync(join(dir, 'b/out/piece-b-1x1.mp4'), 'x'); writeFileSync(join(dir, 'b/out/piece-b-16x9.mp4'), 'x');
    writeFileSync(join(dir, 'c/out/walkthrough.mp4'), 'x');
    assert.deepEqual(resolveFilm(join(dir, 'x.mp4')), { file: join(dir, 'x.mp4'), piece: null });
    assert.deepEqual(resolveFilm(join(dir, 'a')), { file: join(dir, 'a/out/piece-a-9x16.mp4'), piece: join(dir, 'a') });
    assert.equal(resolveFilm(join(dir, 'b')).file, join(dir, 'b/out/piece-b-16x9.mp4'), 'the first exported format of the story, in its order');
    assert.equal(resolveFilm(join(dir, 'c')).file, join(dir, 'c/out/walkthrough.mp4'));
    assert.throws(() => resolveFilm(join(dir, 'd')), /has no exported film; make it with `mm export .*d`/);
    assert.throws(() => resolveFilm(join(dir, 'e')), /has no exported film; make it with `mm export/);
    assert.throws(() => resolveFilm(join(dir, 'nowhere.mp4')), /no such film: .*nowhere\.mp4/);
    assert.throws(() => resolveFilm(join(dir, 'a/out/piece-a-9x16.mp4').replace('.mp4', '.mov')), /no such film/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('insertLines: one line per insert with its scene, start, length and what it shows; none for the talking scenes', () => {
  const planned = planScenes({ ...base, plan: plan(
    panel({ at: 2, for: 2, tile: { text: 'frames' }, frame: { mode: 'inset', corner: 'br' } }),
    { show: 'full', at: 5, for: 1.5, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'Full' }] },
    { show: 'film', at: 7, for: 2, film: 'cut.mp4', from: 1, fit: 'contain' },
  ) });
  assert.deepEqual(insertLines(planned.scenes), [
    'insert panel-1: 2 s for 2 s: tile "frames" beside the speaker (inset)',
    'insert full-1: 5 s for 1.5 s: layouts/statement "Full", no speaker',
    'insert film-1: 7 s for 2 s: cut.mp4 from 1 s, contain, no speaker',
  ]);
  assert.deepEqual(insertLines(planScenes({ ...base, plan: null }).scenes), []);
});

test('the complete example plan in the skill\'s reference is a valid plan', () => {
  const md = readFileSync(join(ROOT, 'skill/motion-machine/references/reel-plan.md'), 'utf8');
  const example = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(md)[1]);
  assert.deepEqual(planProblems(example), []);
  assert.deepEqual(example.inserts.map((i) => i.show), ['panel', 'full', 'film']);
  assert.ok(!/\u2014|\u2013/.test(md), 'no long dashes');
});
