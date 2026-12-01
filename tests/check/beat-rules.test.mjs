// The picture with the music (SPEC §7): W-DEAD's window is one bar while a music track plays (the end card's hold keeps
// W-QUIET's tail on top), and W-CUE asks every scene for at least two sounds on the beat, counted where each sound plays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import wDead, { hasMusic, barS } from '../../scripts/check/W-DEAD.mjs';
import { cueVerdict, onBeatByScene, soundAt } from '../../scripts/check/_cue.mjs';
import { voicedTrack } from '../../scripts/check/W-ANCHOR.mjs';

const film = (duration, ts, scenes = [{ id: 's1', start: 0, end: duration }]) => ({
  kind: 'film', duration, scenes, events: ts.map((t) => ({ kind: 'arrive', t })),
});
const music = { audio: { track: 'assets/music/track.wav', bpm: 120 } };

test('music is a track that is not a voice; a bar is four beats at the story tempo', () => {
  assert.equal(hasMusic(music), true);
  assert.equal(hasMusic({ audio: { track: null } }), false);
  assert.equal(hasMusic({ ...music, footage: { src: 'assets/talk/' } }), false, 'a talking-head track is a voice');
  assert.equal(barS(music), 2);
  assert.equal(barS({ audio: { track: 'x.wav', bpm: 96 } }), 2.5);
  assert.equal(barS({ audio: { track: 'x.wav' } }), 2, '120 when no tempo is given');
});

test('W-DEAD: 3.5 s with nothing happening passes without music and warns while the music plays', async () => {
  const sched = film(8, [0, 1, 4.5, 5, 6]);
  assert.equal((await wDead({ schedule: sched, story: {} })).status, 'PASS');
  const r = await wDead({ schedule: sched, story: music });
  assert.equal(r.status, 'WARN');
  assert.equal(r.evidence.threshold, 2);
  assert.equal(r.evidence.measured, 3.5);
  assert.equal(r.evidence.music, true);
  assert.match(r.evidence.reason, /while the music plays/);
});

test('W-DEAD with music: the end card may hold one bar plus the quiet tail, no more', async () => {
  assert.equal((await wDead({ schedule: film(7, [0, 1, 2, 3]), story: music })).status, 'PASS', '4 s hold = 2 s bar + 2 s tail');
  const r = await wDead({ schedule: film(7.5, [0, 1, 2, 3]), story: music });
  assert.equal(r.status, 'WARN');
  assert.equal(r.evidence.threshold, 4);
  assert.match(r.evidence.reason, /end card's hold/);
});

test("W-DEAD: a style's gate.deadS still decides", async () => {
  const r = await wDead({ schedule: film(8, [0, 1, 4.5, 5, 6]), story: music, style: { gate: { deadS: 4 } } });
  assert.equal(r.status, 'PASS');
});

const scenes = [{ id: 's1', start: 0, end: 4 }, { id: 's2', start: 4, end: 8 }];
const cueSched = (cues) => ({ kind: 'film', duration: 8, scenes, events: cues.map(([t, scene]) => ({ kind: 'cue', t, cue: 'click', selector: `[data-scene="${scene}"]`, scene })) });
const eighths = { beats: Array.from({ length: 33 }, (_, k) => k / 4), declared: true };

test('W-CUE with music: a scene whose sounds fall between the beats is named', () => {
  const sched = cueSched([[0.5, 's1'], [1.0, 's1'], [4.25, 's2'], [5.75, 's2']]);
  const r = cueVerdict(sched, () => eighths, () => null, { music: true, bpm: 120 });
  assert.equal(r.status, 'WARN');
  assert.match(r.evidence.reason, /1 scene with fewer than 2 sounds on the beat while the music plays: s2 \(0 of 2\)/);
  assert.deepEqual(r.evidence.onBeat, [{ scene: 's1', cues: 2, onBeat: 2 }, { scene: 's2', cues: 2, onBeat: 0 }]);
  assert.equal(r.evidence.instant, 4);
});

test('W-CUE: two sounds on the beat in every scene pass; without music the count is not asked', () => {
  assert.equal(cueVerdict(cueSched([[0.5, 's1'], [1.0, 's1'], [4.5, 's2'], [5.0, 's2']]), () => eighths, () => null, { music: true, bpm: 120 }).status, 'PASS');
  assert.equal(cueVerdict(cueSched([[0.5, 's1'], [1.0, 's1'], [4.25, 's2'], [5.75, 's2']]), () => eighths, () => null, { music: false }).status, 'PASS');
});

test('a sound is counted where it plays: its lock by anchor, else the picture event', () => {
  assert.equal(soundAt({ pictureS: 4.375, l: null }), 4.375);
  assert.equal(soundAt({ pictureS: 4.375, l: { lock: { anchor: 'onset', onsetS: 4.5, apexS: 4.6 } } }), 4.5);
  assert.equal(soundAt({ pictureS: 4.4, l: { lock: { anchor: 'apex', onsetS: 4.3, apexS: 5.0 } } }), 5.0);
  // a sprung arrival started a sixteenth early, its sound placed on the impact: on the beat
  const pairs = [{ c: { scene: 's2' }, pictureS: 4.375, l: { lock: { anchor: 'onset', onsetS: 4.5 } } }, { c: { scene: 's2' }, pictureS: 4.875, l: { lock: { anchor: 'onset', onsetS: 5.01 } } }];
  assert.deepEqual(onBeatByScene({ scenes }, pairs, 0.5).find((r) => r.scene === 's2'), { scene: 's2', cues: 2, onBeat: 2 });
});

test('a track with a words file beside it is a voice, not music', () => {
  const dir = new URL('../../fixtures/negatives/W-ANCHOR/', import.meta.url).pathname;
  const story = { audio: { track: 'assets/voice.wav' } };
  assert.equal(voicedTrack(dir, story), true);
  assert.equal(voicedTrack(dir, music), false);
  assert.equal(hasMusic(story, true), false);
  assert.equal(hasMusic(story), true, 'the caller looks for the words file and passes what it found');
});
