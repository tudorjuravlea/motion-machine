// A pick from the library as edits, and the one-scene film its card plays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { libraryOf } from '../../scripts/lib/library.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { applyEdits } from '../../scripts/studio/ops.js';
import { fit } from '../../scripts/studio/fit.js';
import { editsFor, ownOf, previewStory, useEdits } from '../../scripts/studio/library-pick.js';

const { entries } = libraryOf(join(ROOT, 'patterns')), by = (id) => entries.find((e) => e.id === id);
const STORY = {
  kind: 'film', formats: ['16x9', '9x16'], audio: { track: 'assets/a.wav', beats: 'assets/b.json' }, facts: [],
  scenes: [
    { id: 'one', layout: 'layouts/split', duration: 4, cut: 'transitions/hard-cut', move: null, say: '', beats: [
      { at: 0.5, slot: 'headline', fx: 'entrances/rise', text: 'Hello "you" <b>', params: { d: 80, spring: 'ui' } },
      { at: 1, slot: 'body', fx: 'entrances/fade', text: 'There', cue: 'tick' }] },
    { id: 'two', layout: 'layouts/statement', duration: 3, cut: 'transitions/iris', move: null, say: '', beats: [{ at: 0, slot: 'headline', fx: 'entrances/rise', text: 'Bye' }] },
  ],
};
const { editOps } = validators();
const made = (edits, st = STORY) => { assert.ok(editOps(edits), JSON.stringify(editOps.errors)); return applyEdits(JSON.stringify(st, null, 2), edits, {}).story; };
const at = (beat, more) => ({ story: STORY, scene: 'one', beat, format: '16x9', ...more });

test('an entry changes the animation, drops the old one\'s settings, keeps the kit\'s and brings its sound', () => {
  const b = made(editsFor(by('entrances/pop'), at(0, { settings: {} }))).scenes[0].beats[0];
  assert.equal(b.fx, 'entrances/pop');
  assert.deepEqual(b.params, { spring: 'ui' });
  assert.equal(b.cue, by('entrances/pop').sound[0]);
  assert.equal(b.text, 'Hello "you" <b>');
});
test('a sound that is there stays, and the recommended one may be left out', () => {
  assert.equal(made(editsFor(by('entrances/pop'), at(1))).scenes[0].beats[1].cue, 'tick');
  assert.equal(made(editsFor(by('entrances/pop'), at(0, { sound: false }))).scenes[0].beats[0].cue, undefined);
});
test('settings are written only where they differ from the default', () => {
  const b = made(editsFor(by('entrances/rise'), at(0, { settings: { side: 'left', d: 40 } }))).scenes[0].beats[0];
  assert.deepEqual(b.params, { spring: 'ui', side: 'left' });
});
test('a moment carries its kind, and the person\'s words when it shows words', () => {
  const m = entries.find((e) => e.kind === 'moment' && e.needs.includes('text')), b = made(editsFor(m, at(0))).scenes[0].beats[0];
  assert.equal(b.fx, 'ui/moment');
  assert.equal(b.params.kind, m.params.kind);
  assert.equal(b.params.words, 'Hello "you" <b>');
});
test('an accent and an exit are written with their own settings; an exit gives the element a time to leave', () => {
  const m = made(editsFor(by('emphasis/circumscribe'), at(0))).scenes[0].beats[0];
  assert.deepEqual([m.emphasis, m.fx], ['emphasis/circumscribe', 'entrances/rise']);
  const x = made(editsFor(by('exits/fade-out'), at(0))).scenes[0].beats[0];
  assert.equal(x.exit, 'exits/fade-out');
  assert.ok(x.out > 0.5 && x.out < 4);
});
test('a cut and a camera move are the scene\'s', () => {
  const s = made(editsFor(by('transitions/clock-wipe'), at(0))).scenes[0];
  assert.equal(s.cut, 'transitions/clock-wipe');
  assert.equal(made(editsFor(by('moves/push-in'), at(0))).scenes[0].move, 'moves/push-in');
});
test('a card plays one element alone, soon, in silence, and the film is not touched', () => {
  const before = JSON.stringify(STORY), { story, window } = previewStory(by('entrances/pop'), at(0));
  assert.equal(JSON.stringify(STORY), before);
  assert.equal(story.scenes.length, 1);
  assert.deepEqual(story.scenes[0].beats.map((b) => [b.slot, b.fx, b.text]), [['headline', 'entrances/pop', 'Hello "you" <b>']]);
  assert.ok(story.scenes[0].beats[0].at <= 0.2 && !story.scenes[0].beats[0].out);
  assert.deepEqual(story.audio, {});
  assert.equal(story.scenes[0].cut, 'transitions/hard-cut');
  assert.equal(window.of, 'enter');
});
test('a card of an exit plays the leaving, of an accent the accent, of a cut the scene before and after', () => {
  const x = previewStory(by('exits/fade-out'), at(0));
  assert.ok(x.story.scenes[0].beats[0].out && x.window.of === 'exit');
  assert.equal(previewStory(by('emphasis/circumscribe'), at(0)).window.of, 'emphasis');
  const c = previewStory(by('transitions/iris'), { story: STORY, scene: 'two', beat: 0, format: '16x9' });
  assert.deepEqual([c.story.scenes.map((s) => s.id), c.window.of], [['one', 'two'], 'cut']);
  const first = previewStory(by('transitions/iris'), at(0));
  assert.equal(first.story.scenes.length, 2, 'the first scene shows the cut into the next one');
});
test('a pick on several elements spaces them in order, reversed or together, or leaves their times', () => {
  const use = (order) => made(useEdits(by('entrances/pop'), { story: STORY, scene: 'one', beats: [0, 1], format: '16x9', order, gap: 0.2 }).edits).scenes[0].beats.map((b) => [b.fx, b.at]);
  const P = 'entrances/pop';
  assert.deepEqual(use('keep'), [[P, 0.5], [P, 1]]);
  assert.deepEqual(use('forward'), [[P, 0.5], [P, 0.7]]);
  assert.deepEqual(use('reverse'), [[P, 0.7], [P, 0.5]]);
  assert.deepEqual(use('together'), [[P, 0.5], [P, 0.5]]);
});
test('a pick reaches every format, each by its own element, and names the format that lacks it', () => {
  const st = structuredClone(STORY);
  st.formats.push('1x1');
  st.scenes[0].variants = { '9x16': { beats: [{ at: 0.1, slot: 'body', fx: 'entrances/fade', text: 'There' }, { at: 0.5, slot: 'headline', fx: 'entrances/fade', text: 'Hello "you" <b>' }] }, '1x1': { beats: [{ at: 0, slot: 'body', fx: 'entrances/fade', text: 'There' }] } };
  const args = { story: st, scene: 'one', beats: [0], format: '16x9' }, all = useEdits(by('entrances/pop'), args), s = made(all.edits, st).scenes[0];
  assert.deepEqual([s.beats[0].fx, s.variants['9x16'].beats[1].fx, s.variants['9x16'].beats[0].fx], ['entrances/pop', 'entrances/pop', 'entrances/fade']);
  assert.deepEqual(all.skipped.map((x) => x.format), ['1x1']);
  const one = made(useEdits(by('entrances/pop'), { ...args, beats: [1], format: '9x16', onlyThis: true }).edits, st).scenes[0];
  assert.deepEqual([one.beats[0].fx, one.variants['9x16'].beats[1].fx], ['entrances/rise', 'entrances/pop']);
});
test('"only in this format" gives that format its own version first, so the others keep theirs', () => {
  const r = useEdits(by('entrances/pop'), { story: STORY, scene: 'one', beats: [0], format: '9x16', onlyThis: true }), s = made(r.edits).scenes[0];
  assert.deepEqual([s.beats[0].fx, s.variants['9x16'].beats[0].fx, s.variants['9x16'].beats.length], ['entrances/rise', 'entrances/pop', 2]);
  const m = made(useEdits(by('moves/push-in'), { story: STORY, scene: 'one', beats: [], format: '9x16', onlyThis: true }).edits).scenes[0];
  assert.deepEqual([m.move, m.variants['9x16'].move], [null, 'moves/push-in']);
});
test('a film written by a script, and a deck, can be previewed', () => {
  for (const more of [{ generator: 'build.mjs' }, { kind: 'deck' }]) assert.equal(previewStory(by('entrances/pop'), { story: { ...STORY, ...more }, scene: 'one', beat: 0, format: '16x9' }).story.scenes[0].beats[0].fx, 'entrances/pop');
});
test('an element that was simply there from the first frame starts to move when it is given an entry', () => {
  const st = structuredClone(STORY); st.scenes[0].beats[0].params = { instant: true, spring: 'ui' };
  const a = { story: st, scene: 'one', beat: 0, format: '16x9' };
  assert.deepEqual(made(editsFor(by('entrances/pop'), a), st).scenes[0].beats[0].params, { spring: 'ui' });
  assert.equal(previewStory(by('entrances/pop'), a).story.scenes[0].beats[0].params.instant, undefined);
});

test('speed, physics and repeats are written on the element, and the default takes them off again', () => {
  const own = (id, settings, st = STORY) => made(editsFor(by(id), { ...at(0), story: st, settings }), st).scenes[0].beats[0];
  const fast = own('entrances/pop', { 'own.speed': 2, 'own.motion': 'spring', 'own.stiffness': 300 });
  assert.deepEqual([fast.speed, fast.motion], [2, { spring: { stiffness: 300, damping: 14 } }]);
  assert.ok(!Object.keys(fast.params).some((k) => k.startsWith('own')));
  assert.deepEqual(own('entrances/pop', { 'own.motion': 'ease' }).motion, { ease: 'back.out' });
  assert.deepEqual(own('entrances/pop', { 'own.motion': 'bounce', 'own.bounce': 0.5 }).motion, { bounce: 0.5 });
  const worn = { ...STORY, scenes: [{ ...STORY.scenes[0], beats: [{ ...STORY.scenes[0].beats[0], speed: 2, motion: { bounce: 0.5 } }] }, STORY.scenes[1]] }, back = own('entrances/pop', {}, worn);
  assert.ok(!('speed' in back) && !('motion' in back));
  assert.deepEqual(ownOf(by('entrances/pop'), worn.scenes[0].beats[0]), { 'own.speed': 2, 'own.motion': 'bounce', 'own.bounce': 0.5 });
  const main = entries.find((e) => e.part === 'main').id;
  assert.deepEqual(own(main, { 'own.at': 1, 'own.repeat': 3, 'own.restS': 0.2 }).main, { at: 1, repeat: 3, restS: 0.2 });
  assert.deepEqual(own(main, { 'own.until': true, 'own.repeat': 3 }).main, { repeat: 'until-exit' });
  assert.ok(!('main' in own(main, {})));
});
test('an element can leave the way it came, and one that was there from the start still leaves in motion', () => {
  const back = by('reverse'), b = made(editsFor(back, at(0))).scenes[0].beats[0];
  assert.deepEqual([back.part, b.exit, b.out > b.at], ['exit', 'reverse', true]);
  const there = { ...STORY, scenes: [{ ...STORY.scenes[0], beats: [{ ...STORY.scenes[0].beats[0], params: { instant: true } }] }, STORY.scenes[1]] };
  const plain = { ...at(0), story: there, settings: {} };
  assert.equal(made(editsFor(by('exits/fade-out'), plain), there).scenes[0].beats[0].params.exit.dur, 'standard');
  assert.equal(made(editsFor(by('exits/fade-out'), { ...plain, settings: { 'own.dur': 0.7 } }), there).scenes[0].beats[0].params.exit.dur, 0.7);
  assert.equal(fit(back, { beat: there.scenes[0].beats[0] }).state, 'needs');
});

test('a background is written on the scene, and its card plays the whole scene on it', () => {
  const sky = by('grounds/aurora'), made_ = made(editsFor(sky, at(0, { settings: { cycle: 9 } }))).scenes[0];
  assert.deepEqual([sky.part, made_.ground, made_.groundParams], ['background', 'grounds/aurora', { cycle: 9 }]);
  const p = previewStory(sky, at(0));
  assert.deepEqual([p.story.scenes.length, p.story.scenes[0].ground, p.window.of], [1, 'grounds/aurora', 'scene']);
  assert.equal(useEdits(sky, { story: STORY, scene: 'one', beats: [0], format: '16x9' }).edits.length, 1);
  const worn = { ...STORY, scenes: [{ ...STORY.scenes[0], ground: 'grounds/aurora' }, STORY.scenes[1]] };
  assert.ok(!('ground' in made(editsFor(by('ground:brand'), { ...at(0), story: worn }), worn).scenes[0]));
  assert.equal(made(editsFor(by('ground:none'), at(0))).scenes[0].ground, 'none');
});

test('an element a format lacks is left alone there, never traded for its neighbour', () => {
  const st = structuredClone(STORY), row = (text) => ({ at: 0.5, slot: 'item', fx: 'entrances/rise', text });
  st.scenes[0].beats = [row('One'), row('Two')];
  st.scenes[0].variants = { '9x16': { beats: [row('Two')] } };
  const r = useEdits(by('entrances/pop'), { story: st, scene: 'one', beats: [0], format: '16x9' }), s = made(r.edits, st).scenes[0];
  assert.deepEqual([s.beats.map((b) => b.fx), s.variants['9x16'].beats[0].fx, r.skipped.map((x) => x.format)], [['entrances/pop', 'entrances/rise'], 'entrances/rise', ['9x16']]);
  st.scenes[0].variants['9x16'].beats = [row('Two'), row('One, shorter')];
  assert.deepEqual(made(useEdits(by('entrances/pop'), { story: st, scene: 'one', beats: [0], format: '16x9' }).edits, st).scenes[0].variants['9x16'].beats.map((b) => b.fx), ['entrances/rise', 'entrances/pop'], 'the one whose words changed is still found');
});
test('a pick takes off only what the old animation reads; what the layout reads stays', () => {
  const st = structuredClone(STORY); st.scenes[0].beats[0].params = { d: 80, look: 'card', align: 'center', surface: 'plain', spring: 'ui' };
  assert.deepEqual(made(editsFor(by('entrances/pop'), { ...at(0), story: st, entries }), st).scenes[0].beats[0].params, { look: 'card', align: 'center', surface: 'plain', spring: 'ui' });
});
test('a number written only in words is counted to, with what stands around it; its decimals are kept from one animation to the next', () => {
  const e = (ref, settings) => ({ id: ref, ref, kind: 'pattern', part: 'entry', needs: ['number'], sound: [], settings: settings.map(([key, d]) => ({ key, default: d })) });
  const film = (beat) => ({ id: 's', kind: 'film', formats: ['16x9'], scenes: [{ id: 'one', layout: 'layouts/statement', duration: 4, beats: [{ at: 0, slot: 'figure', fx: 'entrances/rise', ...beat }] }] });
  const worn = (entry, beat) => { const out = { params: { ...beat.params }, value: beat.value }; for (const x of editsFor(entry, { story: film(beat), scene: 'one', beat: 0, settings: {} })) { if (x.op === 'beat.param') { if (x.value === null) delete out.params[x.key]; else out.params[x.key] = x.value; } else if (x.key === 'value') out.value = x.value; } return out; };
  const counter = e('data/counter', [['fix', 0], ['prefix', ''], ['suffix', '']]), ring = e('data/ring', [['fix', 0], ['prefix', ''], ['suffix', '%']]);
  assert.deepEqual(worn(counter, { text: '42 %' }), { value: 42, params: { suffix: ' %' } });
  assert.deepEqual(worn(counter, { text: '-€1,234.50' }), { value: 1234.5, params: { fix: 2, prefix: '-€' } });
  assert.deepEqual(worn(counter, { text: '\u22123.5' }), { value: -3.5, params: { fix: 1 } });
  assert.deepEqual(worn(ring, { text: '42' }), { value: 42, params: { suffix: '' } });
  assert.deepEqual(worn(ring, { text: 'x', value: 4.5, fx: 'data/counter', params: { fix: 1, suffix: ' s' } }), { value: 4.5, params: { fix: 1, suffix: ' s' } });
});
