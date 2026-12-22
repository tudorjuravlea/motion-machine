import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMusic, musicAt, beatTime } from '../../runtime/kit/music.js';
import { analyse, bandLevels } from '../../scripts/beats.mjs';

const SR = 48000;
/** A kick (60 Hz) on every half second, a quiet half then a loud half, with hats between the beats. */
function track(seconds = 12) {
  const x = new Float32Array(SR * seconds);
  for (let k = 0; k < seconds * 2; k++) {
    const a = Math.round(k * 0.5 * SR), loud = k * 0.5 >= seconds / 2 ? 0.8 : 0.2;
    for (let i = 0; i < SR * 0.12 && a + i < x.length; i++) x[a + i] += loud * Math.exp(-i / (SR * 0.04)) * Math.sin((2 * Math.PI * 60 * i) / SR);
    for (let i = 0; i < SR * 0.02 && a + SR * 0.25 + i < x.length; i++) x[a + SR * 0.25 + i] += loud * 0.3 * Math.sin((2 * Math.PI * 9000 * i) / SR);
  }
  return x;
}

test('bands: the kick is in the bass, the hat in the high, and a louder half is its own section', () => {
  const { levels, sections } = bandLevels(track());
  const at = (b, t) => Number(levels[b].slice(Math.round(t * 30) * 2, Math.round(t * 30) * 2 + 2));
  assert.equal(levels.bass.length, levels.high.length);
  assert.ok(at('bass', 8) > 60 && at('bass', 8.3) < 15, 'a kick, then quiet');
  assert.ok(at('high', 8.27) > 60, 'the hat');
  assert.equal(sections.length, 2, JSON.stringify(sections));
  assert.ok(Math.abs(sections[1].t - 6) <= 1 && sections[1].level > sections[0].level * 2);
});

test('music at an instant: whole on a beat, a pulse that falls, the same in any order', () => {
  const m = readMusic({ bpm: 120, beats: [0.1, 0.6, 1.1, 1.6, 2.1], downbeats: [0.6] });
  assert.equal(musicAt(m, 0.6).index, 1);
  assert.ok(Math.abs(musicAt(m, 0.85).beat - 1.5) < 1e-6);
  assert.equal(musicAt(m, 0.65).inBar, 0);
  assert.ok(musicAt(m, 0.64).pulse > 0.9 && musicAt(m, 1.05).pulse < 0.1);
  assert.ok(Math.abs(beatTime(m, -1) + 0.4) < 1e-9 && Math.abs(beatTime(m, 6) - 3.1) < 1e-9, 'the grid runs on past both ends');
  const ts = [2, 0.3, 1.234, 5], a = ts.map((t) => musicAt(m, t).bass), b = [...ts].reverse().map((t) => musicAt(m, t).bass).reverse();
  assert.deepEqual(a, b);
  assert.equal(musicAt(readMusic({ bpm: 120, beats: [0.1, 0.6, 1.1] }, { from: 0.5 }), 0.1).index, 1, 'the film starts inside the track');
  assert.equal(readMusic(null), null);
  assert.ok(readMusic(null, { bpm: 100 }));
});

test('a real analysis feeds it', () => {
  const pcm = track(), m = readMusic({ ...analyse(pcm), ...bandLevels(pcm) });
  assert.ok(musicAt(m, 8.05).bass > 0.6 && musicAt(m, 8.4).bass < musicAt(m, 8.05).bass * 0.4);
});
