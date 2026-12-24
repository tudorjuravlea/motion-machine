// a scene change may carry its own sound (`cutCue`): it plays in the middle of the cut, where the picture moves fastest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { schedule } from '../../runtime/kit/schedule.js';
import { cueRefsOf } from '../../scripts/check/_lib.mjs';
import { cueNames } from '../../scripts/lib/standalone.mjs';
import { mixable } from '../../scripts/sound.mjs';

const json = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const editorial = json('styles/presets/editorial.json');
const silent = (story) => { for (const sc of story.scenes) for (const b of sc.beats) delete b.cue; return story; };
const film = () => silent(json('fixtures/schedule/named-patterns.film.json'));
const deck = () => silent(json('fixtures/schedule/named-patterns.deck.json'));
const cuesOf = (s) => s.events.filter((e) => e.kind === 'cue');

test('a film scene with cutCue sounds in the middle of its cut, once', () => {
  const story = film();
  story.scenes[1].cutCue = 'whoosh';
  const s = schedule(story, editorial);
  const cut = s.events.filter((e) => e.kind === 'cut')[1];
  const cues = cuesOf(s);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].cue, 'whoosh');
  assert.equal(cues[0].scene, story.scenes[1].id);
  assert.ok(Math.abs(cues[0].t - (cut.t + cut.d / 2)) < 0.0011, `${cues[0].t} is not the middle of ${cut.t} + ${cut.d}`);
});

test('a deck scene with cutCue sounds on the press that brings it', () => {
  const story = deck();
  story.scenes[1].cutCue = 'whoosh';
  const s = schedule(story, editorial);
  const cut = s.events.filter((e) => e.kind === 'cut')[1];
  const cues = cuesOf(s);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].press, cut.press);
  assert.ok(Math.abs(cues[0].at - cut.d / 2) < 0.0011);
});

test('the first scene has no cut to sound', () => {
  for (const story of [film(), deck()]) { story.scenes[0].cutCue = 'whoosh'; assert.equal(cuesOf(schedule(story, editorial)).length, 0); }
});

test('the checks, the player and the mixer all see it', () => {
  const story = film();
  assert.equal(mixable({ ...story, audio: {} }, { sound: { palette: 'soft-ui' } }), false);
  story.scenes[1].cutCue = 'whoosh';
  assert.deepEqual(cueRefsOf(story), [{ cue: 'whoosh', where: `${story.scenes[1].id}.cutCue` }]);
  assert.deepEqual(cueNames(story), ['whoosh']);
  assert.equal(mixable({ ...story, audio: {} }, { sound: { palette: 'soft-ui' } }), true);
});
