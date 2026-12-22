// Does a track have a beat at all (scripts/lib/beat-kick.mjs pulseOf), and does the picture move on it (W-BEAT's movesOnBeat).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kicksOf, pulseOf } from '../../scripts/lib/beat-kick.mjs';
import { movesOnBeat } from '../../scripts/check/W-BEAT.mjs';

const SR = 48000, S = 12;
const tone = (f) => Float32Array.from({ length: SR * S }, (_, i) => f(i / SR));

test('a kick drum has a beat, its period and phase found; a slow pad and scattered knocks have none', () => {
  const drum = tone((t) => { const u = (t + 0.25) % 0.5; return 0.8 * Math.exp(-18 * u) * Math.sin(2 * Math.PI * 62 * u); });
  const p = pulseOf(kicksOf(drum, SR), S);
  assert.ok(p.has && p.share > 0.9, JSON.stringify({ ...p, beats: 0 }));
  assert.ok(Math.abs(p.beatS - 0.5) < 0.003 && p.beats.length >= 23);
  const pad = tone((t) => 0.1 * (1 + Math.sin(2 * Math.PI * t / 9)) * (Math.sin(2 * Math.PI * 98 * t) + Math.sin(2 * Math.PI * 147 * t)));
  assert.equal(pulseOf(kicksOf(pad, SR), S).has, false);
  assert.equal(pulseOf([0.4, 1.9, 2.3, 4.45, 5.1, 7.77, 9.2, 11.3], 60).has, false);
  assert.equal(pulseOf([], S).has, false);
});

test('a scene needs two moves on the beat, one of them entering or leaving; the first frame is no cut', () => {
  const beats = Array.from({ length: 21 }, (_, k) => k * 0.5);
  const scenes = [{ id: 'a', duration: 4 }, { id: 'b', duration: 4 }, { id: 'c', duration: 0.8 }];
  const ev = (t, kind, scene, more = {}) => ({ t, kind, scene, ...more });
  const rows = movesOnBeat({ scenes, events: [
    ev(0, 'cut', 'a'), ev(0.87, 'arrive', 'a', { spring: 'ui', d: 0.5 }), ev(2, 'step', 'a'), ev(2.01, 'step', 'a'),
    ev(4.2, 'cut', 'b'), ev(5, 'step', 'b'), ev(6, 'contact', 'b'), ev(6.7, 'arrive', 'b', { spring: 'ui', d: 0.5 }), ev(7, 'cue', 'b'),
    ev(8, 'cut', 'c'),
  ] }, beats);
  assert.deepEqual(rows, [
    { scene: 'a', onBeat: 2, enters: true, needs: 2 },
    { scene: 'b', onBeat: 2, enters: false, needs: 2 },
    { scene: 'c', onBeat: 1, enters: true, needs: 1 },
  ]);
});
