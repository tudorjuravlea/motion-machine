// The example scenes of examples/library/: data that holds, neutral words, and one undo (their gate: tests/check/library-examples.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sequenceEdits } from '../../scripts/studio/library-pick.js';
import { applyEdits } from '../../scripts/studio/ops.js';
import { SILENCE_MAX_S } from '../../scripts/lib/export-qa.mjs';
import { ctx, entries, film, picturesOf, unusable } from './lib/examples-film.mjs';

test('eight examples, each of them valid and made of patterns we have', () => {
  assert.deepEqual(unusable, []);
  assert.deepEqual(entries.map((e) => e.id).sort(), ['animated-title', 'data-story', 'explainer', 'infographic', 'interface-walk-through', 'logo-reveal', 'product-feature', 'social-announcement']);
  for (const e of entries) assert.deepEqual([e.kind, e.missing], ['sequence', []], e.id);
});

test('the words are neutral, and every number is marked a sample', () => {
  for (const e of entries) {
    const text = JSON.stringify(e);
    assert.doesNotMatch(text, /motion machine|https?:|www\.|©|®|™/i, e.id);
    assert.ok((e.facts ?? []).every((f) => f.sample && f.label === 'Illustrative'), e.id);
  }
});

test('each goes in as scenes, with its pictures or without, and one undo takes it out', () => {
  for (const e of entries) for (const pictures of [{}, picturesOf(e)]) {
    const text = film(), edits = sequenceEdits(e, { story: JSON.parse(text), index: 0, pictures }), r = applyEdits(text, edits, ctx);
    if (Object.keys(pictures).length === e.places.length) assert.equal(r.story.scenes.length, e.scenes.length + 1, e.id);
    assert.ok(r.story.scenes.every((s) => s.beats.length), `${e.id}: a scene is empty`);
    assert.deepEqual(applyEdits(r.text, r.inverse, { ...ctx, inverse: true }).story, JSON.parse(text), `${e.id}: the undo of that one batch gives the film back`);
  }
});

test('every element and every change of scene is heard, and no set is silent for five seconds', () => {
  const OWN = /^ui\//;   // an interface pattern makes its own sounds
  for (const e of entries) {
    for (const s of e.scenes) {
      assert.equal(s.cutCue, 'whoosh', `${e.id} ${s.id}: its cut`);
      assert.deepEqual(s.beats.filter((b) => !b.cue && !OWN.test(b.fx)).map((b) => b.slot), [], `${e.id} ${s.id}: silent elements`);
      if (!s.beats.some((b) => OWN.test(b.fx))) { const last = Math.max(...s.beats.map((b) => b.at)); assert.ok(s.duration - last < SILENCE_MAX_S - 0.3, `${e.id} ${s.id}: silent for ${s.duration - last} s at its end`); }
    }
    const text = film(), r = applyEdits(text, sequenceEdits(e, { story: JSON.parse(text), index: 1, pictures: picturesOf(e) }), ctx);
    assert.ok(r.story.scenes.slice(1).every((s) => s.cutCue === 'whoosh'), `${e.id}: the sounds go into the film with it`);
  }
});
