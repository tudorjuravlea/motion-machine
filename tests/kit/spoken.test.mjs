// The word-time matcher behind text/spoken (runtime/kit/footage.js): where each word of a written line falls among the
// words said. Pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldWord, spokenTimes } from '../../runtime/kit/footage.js';

const said = [['every', 0.4], ['frame', 0.8], ['comes', 1.2], ['from', 1.6], ['time', 2], ['pauses', 3.6], ['fall', 4], ['away', 4.4]].map(([text, at]) => ({ text, at, end: at + 0.3 }));
const line = (s) => s.split(' ');

test('foldWord: no accents, no case, no punctuation', () => {
  assert.equal(foldWord('Café,'), 'cafe'); assert.equal(foldWord('“Time.”'), 'time'); assert.equal(foldWord('—'), '');
});

test('a line said as written takes each word\'s own time, found as a phrase inside the span', () => {
  assert.deepEqual(spokenTimes(line('Every frame comes'), said, [0, 3]), [0.4, 0.8, 1.2]);
  assert.deepEqual(spokenTimes(line('pauses, FALL away.'), said, [3, 6]), [3.6, 4, 4.4]);
});

test('only the words that start inside the span count: the same phrase said again is found in its own scene', () => {
  const twice = [...said, { text: 'every', at: 9, end: 9.3 }, { text: 'frame', at: 9.4, end: 9.7 }];
  assert.deepEqual(spokenTimes(line('every frame'), twice, [8, 12]), [9, 9.4]);
  assert.deepEqual(spokenTimes(line('every frame'), twice, [0, 5]), [0.4, 0.8]);
});

test('a word that is not said arrives with the word before it, the first with the line\'s own start', () => {
  assert.deepEqual(spokenTimes(line('Every little frame comes'), said, [0, 3]), [0.4, 0.4, 0.8, 1.2]);
  assert.deepEqual(spokenTimes(line('Hello frame'), said, [0, 3], 0.1), [0.1, 0.8]);
  assert.deepEqual(spokenTimes(line('nothing here'), said, [0, 3], 0.5), [0.5, 0.5]);
  assert.deepEqual(spokenTimes(line('x y'), [], [0, 3]), [0, 0], 'no words said: all at the start');
});

test('a line that is not a whole phrase is matched word by word in order, a few words on from the last', () => {
  assert.deepEqual(spokenTimes(line('every comes time'), said, [0, 3]), [0.4, 1.2, 2]);
  assert.deepEqual(spokenTimes(line('time every'), said, [0, 3]), [2, 2], 'a word before the last found is not found: it arrives with the one before');
});
