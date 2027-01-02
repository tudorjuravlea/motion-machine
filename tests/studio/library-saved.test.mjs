// Saved animations and sequences: files of data outside every project, worn by any brand, and an import made by a stranger.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { libraryOf } from '../../scripts/lib/library.mjs';
import { exportSaved, importSaved, listSaved, removeSaved, saveEntry, sequenceOf } from '../../scripts/lib/library-saved.mjs';
import { storyErrors } from '../../scripts/lib/story-edit.mjs';
import { applyEdits } from '../../scripts/studio/ops.js';
import { editsFor, savedEntry, sequenceEdits } from '../../scripts/studio/library-pick.js';

const BASE = join(ROOT, 'patterns');
let dir;
before(() => { dir = mkdtempSync(join(tmpdir(), 'mm-saved-')); process.env.MM_LIBRARY_DIR = dir; });
after(() => { delete process.env.MM_LIBRARY_DIR; rmSync(dir, { recursive: true, force: true }); });
const fresh = () => { for (const f of readdirSync(dir)) rmSync(join(dir, f), { recursive: true, force: true }); };
const STORY = () => ({
  id: 'mine', kind: 'film', formats: ['16x9'], title: 'Mine', language: 'en', audio: { track: null, bpm: null, beats: null }, facts: [{ id: 'f1', text: 'Seven of ten', source: 'our survey' }], cta: { text: 'x', url: 'x' },
  scenes: [
    { id: 'one', layout: 'layouts/statement', duration: 4, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 0, slot: 'headline', fx: 'entrances/rise', text: 'See https://example.com now', params: { tint: '#ff0044', d: 0.4 } }, { at: 1, slot: 'sub', fx: 'entrances/fade', text: '7 of 10', fact: 'f1' }] },
    { id: 'two', layout: 'layouts/split', duration: 4, move: null, say: '', cut: 'transitions/crossfade', ground: 'grounds/aurora', beats: [{ at: 0, slot: 'headline', fx: 'entrances/rise', text: 'Two' }, { at: 0.5, slot: 'media', fx: 'entrances/fade', asset: 'assets/me.png' }, { at: 1, slot: 'sub', fx: 'entrances/fade', asset: 'assets/me.png' }] },
  ],
});
const sequence = (ids = ['one', 'two']) => saveEntry(sequenceOf(STORY(), ids, 'My opening'));
const file = (id) => join(dir, `${id}.json`);

test('a saved animation is reused in a second brand, in roles and never in colours', () => {
  fresh();
  saveEntry({ kind: 'animation', name: 'Soft rise', entry: 'entrances/rise', settings: { d: 0.3, 'own.speed': 0.5 } });
  const { entries } = listSaved({ base: BASE }), [one] = entries, worn = savedEntry(one, libraryOf(BASE).entries);
  assert.deepEqual([worn.name, worn.saved, worn.part, worn.ref, worn.preset], ['Soft rise', true, 'entry', 'entrances/rise', { d: 0.3, 'own.speed': 0.5 }]);
  const edits = editsFor(worn, { story: STORY(), scene: 'one', beat: 1, settings: worn.preset });
  assert.ok(edits.some((e) => e.key === 'speed' && e.value === 0.5));
  assert.doesNotMatch(readFileSync(file(one.id), 'utf8'), /#[0-9a-f]{3}|rgb/i);
  assert.throws(() => saveEntry({ kind: 'animation', name: 'x', entry: 'entrances/rise', settings: { tint: '#ff0000' } }), /colour/);
});
test('a sequence keeps words, timing, cuts and background; not pictures, sources, addresses or colours', () => {
  fresh();
  const saved = sequence(), [one, two] = saved.scenes;
  assert.equal(one.beats[0].text, 'See example.com now');
  assert.deepEqual(one.beats[0].params, { d: 0.4 });
  assert.deepEqual([two.cut, two.ground, two.beats[1].asset, two.beats[2].asset], ['transitions/crossfade', 'grounds/aurora', 'assets/saved-picture-1.png', 'assets/saved-picture-1.png']);
  assert.doesNotMatch(JSON.stringify(saved), /our survey|me\.png/);
});
test('a sequence asks for each picture, and goes in as scenes of its own in one set of edits', () => {
  fresh();
  sequence();
  const [s] = listSaved({ base: BASE }).entries, story = STORY();
  assert.deepEqual(s.places, ['assets/saved-picture-1.png']);
  const into = (pictures) => applyEdits(JSON.stringify(story), sequenceEdits(s, { story, index: 1, pictures }), { validate: storyErrors }).story;
  const given = into({ 'assets/saved-picture-1.png': 'assets/you.png' });
  assert.deepEqual(given.scenes.map((x) => x.id), ['one', 'one-2', 'two-2', 'two']);
  assert.equal(given.scenes[2].beats[1].asset, 'assets/you.png');
  assert.deepEqual(given.facts[1], { id: 'f2', text: 'Seven of ten', source: 'sample: replace it with a real number and where it comes from', sample: true, label: 'Illustrative' });
  assert.equal(given.scenes[1].beats[1].fact, 'f2');
  const without = into({});
  assert.equal(without.scenes[2].beats.length, 1, 'a place left without a picture is left out');
});
test('a raw colour, a path, an address or markup is refused on import', () => {
  fresh();
  const good = sequence(), pack = (change) => { const e = JSON.parse(JSON.stringify(good)); change(e); return JSON.stringify({ v: 1, saved: [e] }); };
  const cases = [
    [(e) => { e.scenes[0].beats[0].params = { tint: 'rgb(1,2,3)' }; }, /colour/],
    [(e) => { e.scenes[1].beats[1].asset = 'assets/../../secret.png'; }, /file/],
    [(e) => { e.scenes[0].beats[0].params = { src: '/etc/passwd' }; }, /file/],
    [(e) => { e.scenes[0].beats[0].text = 'go to https://evil.example'; }, /address/],
    [(e) => { e.scenes[0].beats[0].text = '<img src=x onerror=alert(1)>'; }, /markup/],
    [(e) => { e.name = '<script>'; }, /markup/],
    [(e) => { e.scenes[0].extra = 1; }, /scene/],
    [(e) => { e.code = 'x'; }, /code/],
  ];
  fresh();
  for (const [change, why] of cases) assert.throws(() => importSaved(pack(change)), why);
  assert.deepEqual(readdirSync(dir), [], 'one bad entry and nothing is written');
  assert.throws(() => importSaved('{'), /not/);
  assert.equal(importSaved(pack(() => {})).length, 1);
});
test('what is exported comes back the same under an id of its own', () => {
  fresh();
  const a = sequence(), text = exportSaved([a.id]), [b] = importSaved(text);
  assert.notEqual(b.id, a.id);
  assert.deepEqual(b.scenes, a.scenes);
});
test('a damaged file is listed as unusable and the others load', () => {
  fresh();
  sequence();
  writeFileSync(join(dir, 'broken.json'), '{ "v": 1');
  writeFileSync(join(dir, 'odd.json'), JSON.stringify({ v: 1, kind: 'animation', name: 'x', entry: '../up', settings: {} }));
  const l = listSaved({ base: BASE });
  assert.equal(l.entries.length, 1);
  assert.deepEqual(l.unusable.map((u) => u.file).sort(), ['broken.json', 'odd.json']);
  assert.ok(l.unusable.every((u) => u.reason && !u.reason.includes(dir)));
});
test('a missing pattern is named', () => {
  fresh();
  saveEntry({ kind: 'animation', name: 'Gone', entry: 'entrances/not-here', settings: {} });
  const e = sequenceOf(STORY(), ['one'], 'Old');
  e.scenes[0].beats[0].fx = 'entrances/was-here';
  saveEntry(e);
  const missing = Object.fromEntries(listSaved({ base: BASE }).entries.map((x) => [x.name, x.missing]));
  assert.deepEqual(missing, { Gone: ['entrances/not-here'], Old: ['entrances/was-here'] });
});
test('two writers do not lose an entry, and a removed one goes to the trash', () => {
  fresh();
  const a = sequence(['one']), b = sequence(['two']);
  assert.notEqual(a.id, b.id);
  assert.equal(listSaved({ base: BASE }).entries.length, 2);
  removeSaved(a.id);
  assert.deepEqual(listSaved({ base: BASE }).entries.map((x) => x.id), [b.id]);
  assert.ok(existsSync(join(dir, 'trash')) && readdirSync(join(dir, 'trash')).length === 1);
  assert.throws(() => removeSaved('../story'), /no saved/);
});

test('ordinary words are not taken for files', () => {
  fresh();
  const st = STORY(); Object.assign(st.scenes[0].beats[0].params, { sep: '/', suffix: '/month', title: 'Node.js' });
  const saved = sequenceOf(st, ['one'], 'x');
  assert.deepEqual(saved.scenes[0].beats[0].params, { d: 0.4, sep: '/', suffix: '/month', title: 'Node.js' });
  saveEntry(saved);
  for (const p of ['../../x', '/srv/me/a', '~/a/b', 'C:\\a', 'assets/me.png', 'me.png', 'a/b.json']) assert.throws(() => saveEntry({ kind: 'animation', name: 'x', entry: 'entrances/rise', settings: { p } }), /file/, p);
});
test('handing on what is saved says why it cannot, and leaves out what is damaged', () => {
  const was = process.env.MM_LIBRARY_DIR;
  process.env.MM_LIBRARY_DIR = join(was, 'not-there');
  try { assert.throws(() => exportSaved(), /nothing is saved/i); } finally { process.env.MM_LIBRARY_DIR = was; }
  fresh();
  const one = saveEntry({ kind: 'animation', name: 'Good', entry: 'entrances/rise', settings: {} });
  writeFileSync(file('broken-1'), '{');
  assert.deepEqual(JSON.parse(exportSaved()).saved.map((e) => e.name), ['Good']);
  assert.throws(() => exportSaved(['gone-123']), /no saved one/);
  assert.throws(() => exportSaved(['broken-1']), /damaged/);
  assert.ok(one.id);
});
test('an import is refused when its length or its ease could not be played, when it is too long, and a link is never read', () => {
  fresh();
  const give = (settings) => JSON.stringify({ v: 1, saved: [{ id: 'x', kind: 'animation', name: 'x', entry: 'entrances/rise', settings }] });
  for (const bad of [{ 'own.dur': 'banana' }, { 'own.dur': -1 }, { 'own.ease': 'garbage' }]) assert.throws(() => importSaved(give(bad)), /cannot be taken/, JSON.stringify(bad));
  const many = JSON.parse(give({})); many.saved = Array.from({ length: 201 }, () => many.saved[0]);
  assert.throws(() => importSaved(JSON.stringify(many)), /more than 200/);
  writeFileSync(file('big-1'), JSON.stringify({ v: 1, kind: 'animation', name: 'x', entry: 'entrances/rise', settings: {} }) + ' '.repeat(600 * 1024));
  const one = saveEntry({ kind: 'animation', name: 'Good', entry: 'entrances/rise', settings: {} });
  symlinkSync(file(one.id), file('link-1'));
  assert.deepEqual(listSaved({ base: BASE }).unusable.map((u) => u.reason).sort(), ['it is not a plain file', 'it is too large']);
});
