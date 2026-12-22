// text/typeset without a browser: the words of a line, which is marked, and which are on the page at an instant.
// A word is there from the frame it is said in, and not a frame before; the answer does not depend on the order asked in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, onPage, evenTimes } from '../../patterns/text/typeset/pattern.js';

test('a word between asterisks is marked, with its punctuation outside the mark', () => {
  assert.deepEqual(parseLine('Nobody reads *long* pages, *never*, ever'), [
    { word: 'Nobody', strong: false }, { word: 'reads', strong: false }, { word: 'long', strong: true },
    { word: 'pages,', strong: false }, { word: 'never,', strong: true }, { word: 'ever', strong: false }]);
  assert.deepEqual(parseLine('  one   two '), [{ word: 'one', strong: false }, { word: 'two', strong: false }]);
  assert.deepEqual(parseLine(''), []);
});

test('a word stands from the instant it is said and not before', () => {
  const times = [0.4, 0.8, 1.2];
  assert.deepEqual(onPage(times, 0.39, {}), [false, false, false]);
  assert.deepEqual(onPage(times, 0.4, {}), [true, false, false]);
  assert.deepEqual(onPage(times, 0.9, {}), [true, true, false]);
  assert.deepEqual(onPage(times, 1.2, {}), [true, true, true]);
});

test('a lead brings a word forward by that much; the scene\'s end finds the line whole', () => {
  assert.deepEqual(onPage([1, 2], 0.9, { leadS: 0.1 }), [true, false]);
  assert.deepEqual(onPage([1, 2], 0.85, { leadS: 0.1 }), [false, false]);
  assert.deepEqual(onPage([1, 2], 3, { end: 2.5 }), [true, true]);
  assert.deepEqual(onPage([1, 9], 5, { end: 5 }), [true, true], 'a word the voice put late is there when the scene ends');
});

test('any order of asking gives the same answer, and a word never leaves once it stands', () => {
  const times = [0.3, 0.9, 1.5, 2.1], ts = [0, 0.2, 0.5, 0.95, 1.4, 1.6, 2.5];
  const forward = ts.map((t) => onPage(times, t, {}));
  const shuffled = [...ts].reverse().map((t) => [t, onPage(times, t, {})]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  assert.deepEqual(shuffled, forward);
  forward.reduce((prev, cur) => { cur.forEach((v, i) => assert.ok(v || !prev[i], 'a word that stood did not leave')); return cur; });
});

test('with nothing said, the words stand one after another from the first, evenly, all by the end', () => {
  assert.deepEqual(evenTimes(4), [0, 0.25, 0.5, 0.75]);
  assert.deepEqual(onPage(evenTimes(4), 0.5, {}), [true, true, true, false]);
  assert.deepEqual(onPage(evenTimes(4), 1, {}), [true, true, true, true]);
});
