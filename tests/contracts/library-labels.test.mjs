// The Library section of a pattern's card: the labels the editor's library finds it by.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelProblems, parseLibrary } from '../../scripts/lib/library.mjs';

const GOOD = '- elements: heading, paragraph\n- behaviour: slide, fade\n- style: minimal\n- purpose: introduce\n- needs: none\n- sound: none\n- settings: movement=d,side; timing=dur';
const ctx = { params: ['d', 'side', 'dur'], cues: ['tick'] };
const swap = (from, to) => labelProblems(GOOD.replace(from, to), ctx).join('\n');

test('a card\'s labels read as lists, its settings by group', () => {
  const l = parseLibrary(GOOD);
  assert.deepEqual(l.elements, ['heading', 'paragraph']);
  assert.deepEqual(l.settings, { movement: ['d', 'side'], timing: ['dur'] });
  assert.deepEqual(labelProblems(GOOD, ctx), []);
});
test('a word outside the lists is named', () => assert.match(swap('slide', 'whoosh'), /behaviour.*"whoosh"/));
test('a missing line and an empty one are named', () => {
  assert.match(swap('- purpose: introduce\n', ''), /purpose/);
  assert.match(swap('minimal', ''), /style/);
});
test('an unknown key is named', () => assert.match(swap('- needs', '- mood: calm\n- needs'), /"mood"/));
test('a param in no group, in two groups, or not in the card is named', () => {
  assert.match(swap('d,side', 'd'), /"side" is in no settings group/);
  assert.match(swap('timing=dur', 'timing=dur,d'), /"d" is in two settings groups/);
  assert.match(swap('timing=dur', 'timing=dur,zoom'), /"zoom" is not a param/);
  assert.match(swap('movement=', 'mood='), /"mood"/);
});
test('a cue that does not exist is named, a real one passes', () => {
  assert.match(swap('sound: none', 'sound: boing'), /"boing"/);
  assert.equal(swap('sound: none', 'sound: tick'), '');
});
test('a pattern with no params writes settings: none', () => {
  assert.deepEqual(labelProblems(GOOD.replace(/settings: .*/, 'settings: none'), { params: [], cues: [] }), []);
});
