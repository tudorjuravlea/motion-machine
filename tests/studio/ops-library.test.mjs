// The edit ops the animation library adds: exits, interface patterns, a change for all formats, and
// whole scenes, layouts, grounds and facts. Each is refused with a reason, written, and undone to the same bytes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEdits, EditRefused, expandAll, freeId } from '../../scripts/studio/ops.js';
import { validators } from '../../scripts/lib/validate.mjs';

const { editOps } = validators();
const beat = (slot, text, more = {}) => ({ at: 0, slot, fx: 'entrances/rise', text, ...more });
const scene = (id, beats, more = {}) => ({ id, layout: 'layouts/split', duration: 4, cut: 'transitions/hard-cut', move: null, beats, say: '', ...more });
const STORY = {
  kind: 'film', formats: ['16x9', '9x16', '1x1'], audio: {}, facts: [{ id: 'f1', text: '12 people', source: 'a list' }],
  scenes: [
    scene('one', [beat('headline', 'Hello'), beat('body', 'There', { at: 1, out: 3 })], {
      variants: { '9x16': { beats: [beat('body', 'There'), beat('headline', 'Hello')] }, '1x1': { beats: [beat('headline', 'Hello')] } },
    }),
    scene('two', [beat('headline', 'Bye')]),
  ],
};
const TEXT = JSON.stringify(STORY, null, 2) + '\n';
/** Applies, checks the contract, undoes to the same bytes; returns the edited story. */
function roundTrip(edits, text = TEXT, ctx = {}) {
  const r = applyEdits(text, edits, ctx);
  assert.ok(editOps([...edits, ...r.inverse]), JSON.stringify(editOps.errors));
  assert.equal(applyEdits(r.text, r.inverse, { ...ctx, inverse: true }).text, text);
  return r.story;
}
const refused = (edits, code, why, ctx = {}) => assert.throws(() => applyEdits(TEXT, edits, ctx), (e) => e instanceof EditRefused && e.code === code && why.test(`${e.reason} ${e.hint}`) && !!e.hint);

test('an exit is set, changed and removed', () => {
  const set = { op: 'beat.set', scene: 'one', beat: 1, key: 'exit', value: 'exits/fade-out' };
  assert.equal(roundTrip([set]).scenes[0].beats[1].exit, 'exits/fade-out');
  assert.equal(roundTrip([set, { ...set, value: null }]).scenes[0].beats[1].exit, undefined);
  refused([{ ...set, value: 'entrances/rise' }], 'bad-value', /exits\//);
});
test('an element may leave backwards, and have its own speed, repeats and physics, each in its range', () => {
  const set = (key, value) => ({ op: 'beat.set', scene: 'one', beat: 1, key, value });
  const good = { exit: 'reverse', speed: 2, main: { at: 0.5, repeat: 'until-exit', restS: 0.2 }, motion: { spring: { stiffness: 200, damping: 14 } } };
  const b = roundTrip(Object.entries(good).map(([k, v]) => set(k, v)), TEXT, { patterns: {} }).scenes[0].beats[1];
  for (const [k, v] of Object.entries(good)) assert.deepEqual(b[k], v);
  roundTrip([set('motion', { ease: 'back.out' }), set('motion', null)]);
  for (const [k, v] of [['speed', 9], ['speed', '2'], ['main', {}], ['main', { repeat: 0 }], ['main', { often: 2 }], ['main', { at: -1 }], ['motion', { bounce: 2 }], ['motion', { ease: 'back.out', bounce: 0.2 }], ['motion', { spring: { stiffness: 100 } }]]) refused([set(k, v)], /speed', '/.test(`${k}', '`) && typeof v === 'string' ? 'bad-type' : 'bad-value', /./);
  roundTrip([set('exit', 'exits/fade-out'), { op: 'beat.param', scene: 'one', beat: 1, key: 'exit', value: { dur: 0.4 } }], TEXT, { patterns: { 'exits/fade-out': { params: {} } } });
});
test('a scene takes a background of its own, none, or the brand\'s again', () => {
  const g = (pattern, params) => ({ op: 'scene.ground', scene: 'one', pattern, ...(params !== undefined ? { params } : {}) });
  const s = roundTrip([g('grounds/aurora', { cycle: 8 })]).scenes[0];
  assert.deepEqual([s.ground, s.groundParams], ['grounds/aurora', { cycle: 8 }]);
  assert.equal(roundTrip([g('grounds/aurora', { cycle: 8 }), g('none', null)]).scenes[0].groundParams, undefined);
  const back = roundTrip([g('grounds/aurora', { cycle: 8 }), g(null, null)]).scenes[0];
  assert.ok(!('ground' in back) && !('groundParams' in back));
  refused([g('moves/push-in')], 'bad-value', /grounds\//);
});
test('an interface pattern is an element\'s animation', () => {
  assert.equal(roundTrip([{ op: 'beat.set', scene: 'one', beat: 0, key: 'fx', value: 'ui/status' }]).scenes[0].beats[0].fx, 'ui/status');
  refused([{ op: 'beat.set', scene: 'one', beat: 0, key: 'fx', value: 'sound/tick' }], 'bad-value', /entrance pattern/);
});

test('a change for all formats reaches the same element in the base and in each variant, wherever it stands there', () => {
  const { edits, skipped } = expandAll(STORY, { op: 'beat.set', scene: 'one', beat: 0, key: 'fx', value: 'entrances/fade' });
  assert.deepEqual(skipped, []);
  const sc = roundTrip(edits).scenes[0];
  for (const beats of [sc.beats, sc.variants['9x16'].beats, sc.variants['1x1'].beats]) assert.deepEqual(beats.map((b) => b.fx === 'entrances/fade'), beats.map((b) => b.slot === 'headline'));
});
test('a format without the element is skipped and named', () => {
  const { edits, skipped } = expandAll(STORY, { op: 'beat.set', scene: 'one', beat: 1, key: 'fx', value: 'entrances/fade' });
  assert.equal(edits.length, 2);
  assert.equal(skipped.length, 1);
  assert.equal(skipped[0].format, '1x1');
  assert.match(skipped[0].reason, /There/);
});
test('the change may start from the element as one format draws it', () => {
  const { edits } = expandAll(STORY, { op: 'beat.set', scene: 'one', beat: 1, format: '9x16', key: 'fx', value: 'entrances/fade' });
  const sc = roundTrip(edits).scenes[0];
  assert.equal(sc.beats[0].fx, 'entrances/fade');
  assert.equal(sc.variants['9x16'].beats[1].fx, 'entrances/fade');
});
test('two elements in one place are told apart by their words, then by their order', () => {
  const st = structuredClone(STORY);
  st.scenes[0].beats = [beat('headline', 'A'), beat('headline', 'B')];
  st.scenes[0].variants = { '9x16': { beats: [beat('headline', 'B'), beat('headline', 'A')] }, '1x1': { beats: [beat('headline', 'x'), beat('headline', 'y')] } };
  const { edits } = expandAll(st, { op: 'beat.set', scene: 'one', beat: 1, key: 'fx', value: 'entrances/fade' });
  assert.deepEqual(edits.map((e) => [e.format ?? 'base', e.beat]), [['base', 1], ['9x16', 0], ['1x1', 1]]);
});
test('a scene with no variants and an op on no element give the edit alone', () => {
  const e = { op: 'beat.set', scene: 'two', beat: 0, key: 'fx', value: 'entrances/fade' };
  assert.deepEqual(expandAll(STORY, e), { edits: [e], skipped: [] });
  const d = { op: 'scene.duration', scene: 'one', value: 5 };
  assert.deepEqual(expandAll(STORY, d), { edits: [d], skipped: [] });
});

test('a scene is added at its place, and a copy is an added scene with a free id', () => {
  const copy = { ...structuredClone(STORY.scenes[0]), id: freeId(STORY, 'one') };
  assert.equal(copy.id, 'one-2');
  const st = roundTrip([{ op: 'scene.add', index: 1, value: copy }]);
  assert.deepEqual(st.scenes.map((s) => s.id), ['one', 'one-2', 'two']);
  assert.deepEqual(st.scenes[1].variants, STORY.scenes[0].variants);
  refused([{ op: 'scene.add', index: 1, value: STORY.scenes[0] }], 'bad-value', /"one"/);
  refused([{ op: 'scene.add', index: 9, value: copy }], 'out-of-range', /0 to 2/);
  refused([{ op: 'scene.add', index: 0, value: { id: 'three', layout: 'layouts/split' } }], 'bad-value', /beat/);
  refused([{ op: 'scene.add', index: 0, value: 'x' }], 'bad-type', /scene object/);
});
test('a scene is removed and comes back where it was; the last one stays', () => {
  assert.deepEqual(roundTrip([{ op: 'scene.remove', scene: 'one' }]).scenes.map((s) => s.id), ['two']);
  refused([{ op: 'scene.remove', scene: 'one' }, { op: 'scene.remove', scene: 'two' }], 'bad-value', /only scene/);
});
test('undo of a removed scene restores text the splice would spell otherwise', () => {
  const odd = TEXT.replace('"duration": 4', '"duration": 4.0');
  roundTrip([{ op: 'scene.remove', scene: 'one' }], odd);
});

const layoutSlots = { 'layouts/split': ['headline', 'figure', 'body'], 'layouts/statement': ['statement', 'sub'] };
test('a layout changes and its elements move to their new places, in every format that wears it', () => {
  const e = { op: 'scene.layout', scene: 'one', layout: 'layouts/statement', slots: { headline: 'statement', body: 'sub' } };
  const sc = roundTrip([e], TEXT, { layoutSlots }).scenes[0];
  assert.equal(sc.layout, 'layouts/statement');
  assert.deepEqual(sc.beats.map((b) => b.slot), ['statement', 'sub']);
  assert.deepEqual(sc.variants['9x16'].beats.map((b) => b.slot), ['sub', 'statement']);
  refused([{ ...e, slots: { headline: 'statement' } }], 'bad-value', /"body"/, { layoutSlots });
  refused([{ ...e, slots: { headline: 'sub', body: 'sub' } }], 'bad-value', /share/, { layoutSlots });
  refused([{ ...e, layout: 'entrances/rise' }], 'bad-value', /layouts/, { layoutSlots });
});
test('one format gets its own version of a scene, and only that format changes after it', () => {
  const st = roundTrip([
    { op: 'scene.variant', scene: 'two', format: '9x16', key: 'beats', value: STORY.scenes[1].beats },
    { op: 'beat.set', scene: 'two', beat: 0, format: '9x16', key: 'fx', value: 'entrances/fade' },
  ]);
  assert.equal(st.scenes[1].beats[0].fx, 'entrances/rise');
  assert.equal(st.scenes[1].variants['9x16'].beats[0].fx, 'entrances/fade');
  const back = roundTrip([{ op: 'scene.variant', scene: 'one', format: '9x16', key: 'beats', value: null }, { op: 'scene.variant', scene: 'one', format: '1x1', key: 'beats', value: null }]);
  assert.equal(back.scenes[0].variants, undefined);
  refused([{ op: 'scene.variant', scene: 'two', format: '9x16', key: 'duration', value: 3 }], 'bad-value', /beats/);
  refused([{ op: 'scene.variant', scene: 'two', key: 'beats', value: [] }], 'bad-value', /format/);
});
test('a layout for one format that shares the others\' elements asks for its own first', () => {
  const st = structuredClone(STORY); st.scenes[1].variants = { '9x16': { layout: 'layouts/split' } };
  assert.throws(() => applyEdits(JSON.stringify(st), [{ op: 'scene.layout', scene: 'two', format: '9x16', layout: 'layouts/statement', slots: { headline: 'statement' } }], { layoutSlots }), (e) => /own elements first/.test(e.hint));
});

test('a fact is added with its source or as a sample, to a list that may not be there yet', () => {
  const add = { op: 'fact.add', value: { id: 'f2', text: '40 %', source: 'illustrative', sample: true } };
  assert.equal(roundTrip([add]).facts.length, 2);
  const { facts, ...none } = STORY;
  assert.equal(roundTrip([add], JSON.stringify(none, null, 2)).facts.length, 1);
  assert.equal(roundTrip([add], JSON.stringify({ ...STORY, facts: [] }, null, 2)).facts.length, 1);
  refused([{ ...add, value: { ...add.value, id: 'f1' } }], 'bad-value', /f1/);
  refused([{ ...add, value: { id: 'f2', text: '40 %' } }], 'bad-value', /source/);
});
test('a fact goes only by undo: an element may cite it, and the list is the film\'s record', () => {
  refused([{ op: 'fact.remove', id: 'f1' }], 'bad-value', /undo/);
});
test('a length or an easing the film could not play is refused', () => {
  const set = (key, value, op = 'beat.param') => ({ op, scene: 'two', beat: 0, key, value });
  for (const dur of ['banana', -1, 0]) {
    refused([set('exit', { dur })], 'bad-value', /seconds/);
    refused([set('dur', dur)], 'bad-value', /seconds/);
  }
  refused([set('motion', { ease: 'garbage' }, 'beat.set')], 'bad-value', /eas/);
  for (const dur of ['quick', 'standard', 'slow', 'hold', 0.4]) roundTrip([set('exit', { dur })]);
  roundTrip([set('motion', { ease: 'cubic-bezier(0.2, 0, 0, 1)' }, 'beat.set')]);
});
test('a change of layout is refused when undoing it could not tell two places apart', () => {
  const st = structuredClone(STORY); st.scenes[1].variants = { '9x16': { beats: [beat('body', 'Bye')] } };
  assert.throws(() => applyEdits(JSON.stringify(st), [{ op: 'scene.layout', scene: 'two', layout: 'layouts/split', slots: { headline: 'body' } }], {}), (e) => e.code === 'bad-value' && /share a place/.test(e.reason));
});
