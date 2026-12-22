import test from 'node:test';
import assert from 'node:assert/strict';
import { NAMES, THINGS, mouthAt, syllables } from '../../patterns/entrances/talking-object/things.js';
import { clayFilter } from '../../runtime/kit/clay.js';
import { characterPose, markup, resolveMascot } from '../../runtime/kit/rig.js';

const color = { canvas: '#ffffff', ink: '#111111', muted: '#666666', surface: '#f4f4f4', line: '#dddddd', accent: '#aa3300', accentInk: '#ffffff' };

test('the rig takes every thing whole: no part is dropped, and every colour is a role', () => {
  for (const n of NAMES) {
    const m = resolveMascot({ color, mascot: THINGS[n] });
    assert.deepEqual(m.issues, [], n);
    assert.equal(m.extras.length, Object.values(THINGS[n].parts).filter((p) => p.d).length, n);
    const svg = markup(m, characterPose({ mascot: m, mood: 'happy', q: 5, t: 1, dur: 0.6 }));
    assert.doesNotMatch(svg, /#[0-9a-f]{3,8}\b|NaN|undefined/i, n);
  }
});

test('the syllables of a word are near enough for a mouth', () => {
  for (const [w, n] of [['mug', 1], ['coffee', 2], ['late', 1], ['table', 2], ['calendar', 3], ['it', 1], ['shh', 1], ['42', 3]]) assert.equal(syllables(w), n, w);
});

test('the mouth opens once a syllable, shuts between words, and is the same in any order of asking', () => {
  const words = [{ text: 'coffee', at: 1, end: 1.6 }, { text: 'now', at: 2, end: 2.3 }];
  const run = Array.from({ length: 36 }, (_, i) => mouthAt(words, i / 12 + 0.001));
  assert.equal(run.filter((v, i) => v === 'open' && run[i - 1] !== 'open').length, 3);
  assert.equal(mouthAt(words, 1.8), ''); assert.equal(mouthAt(undefined, 1), '');
  assert.equal(mouthAt(words, 1.03), run[12]);
});

test('clay is light on the brand colour: the filter holds no colour of its own, and each seed is another handling', () => {
  const a = clayFilter('a', { seed: 1 });
  assert.doesNotMatch(a, /lighting-color|flood|#/);
  assert.notEqual(a, clayFilter('a', { seed: 2 })); assert.equal(a, clayFilter('a', { seed: 1 }));
  assert.match(clayFilter('a', { dents: 0 }), /scale="0"/);
});
