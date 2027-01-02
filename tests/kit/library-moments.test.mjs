// Every small interface moment has the library's labels: its set's, or its own where it differs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, SETS, find } from '../../runtime/kit/moments/index.js';
import { SET_LABELS, OWN_LABELS, labelsOf } from '../../runtime/kit/moments/labels.js';
import { LABELS } from '../../scripts/lib/library.mjs';

const LISTS = { elements: LABELS.elements, behaviour: LABELS.behaviours, style: LABELS.styles, purpose: LABELS.purposes };

test('every set has labels, and every label of a moment is from the lists', () => {
  assert.deepEqual(Object.keys(SET_LABELS).sort(), Object.keys(SETS).sort());
  for (const ref of KINDS) {
    const l = labelsOf(ref);
    for (const [k, list] of Object.entries(LISTS)) {
      assert.ok(l[k]?.length, `${ref}: no ${k}`);
      for (const w of l[k]) assert.ok(list.includes(w), `${ref}: ${k} "${w}" is not in the lists`);
    }
  }
});
test('a moment\'s own label wins over its set\'s, key by key, and names a moment that exists', () => {
  for (const [ref, own] of Object.entries(OWN_LABELS)) {
    assert.ok(KINDS.includes(ref), `${ref} is no moment`);
    for (const k of Object.keys(own)) assert.deepEqual(labelsOf(ref)[k], own[k]);
    for (const k of Object.keys(LISTS)) if (!own[k]) assert.deepEqual(labelsOf(ref)[k], SET_LABELS[ref.split('/')[0]][k]);
  }
});
test('a moment that can show the person\'s words needs text and is the only kind offered for words; its sounds are its hits', () => {
  for (const ref of KINDS) {
    const l = labelsOf(ref), it = find(ref), words = ['heading', 'paragraph', 'word', 'character'];
    assert.deepEqual(l.needs, it.words?.length ? ['text'] : ['none'], ref);
    if (!it.words?.length) assert.ok(!l.elements.some((e) => words.includes(e)), `${ref} cannot show a person's words`);
    assert.deepEqual(l.sound, it.hits.length ? [...new Set(it.hits.map((h) => h[1]))] : ['none'], ref);
  }
});
