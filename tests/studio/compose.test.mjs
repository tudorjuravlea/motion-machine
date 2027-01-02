// Adding to a film: where a new element goes, what a full layout offers, and a picture from the computer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { layoutSlotsOf, libraryOf } from '../../scripts/lib/library.mjs';
import { addPicture } from '../../scripts/lib/piece-pictures.mjs';
import { storyErrors } from '../../scripts/lib/story-edit.mjs';
import { additions, addEdits, emptyScene, KINDS, roomFor } from '../../scripts/studio/compose.js';
import { applyEdits } from '../../scripts/studio/ops.js';

const LAYOUTS = layoutSlotsOf(join(ROOT, 'patterns'));
const story = (layout, slots, more = {}) => ({ id: 'mine', kind: 'film', formats: ['16x9', '9x16'], title: 'x', language: 'en', facts: [], audio: { track: null, bpm: null, beats: null }, cta: { text: 'x', url: 'x' }, scenes: [{ id: 'one', layout, duration: 4, cut: 'transitions/hard-cut', move: null, say: '', beats: slots.map((slot, i) => ({ at: i * 0.2, slot, fx: 'entrances/rise', text: slot })), ...more }] });
const into = (s, edits) => applyEdits(JSON.stringify(s), edits, { validate: storyErrors, layoutSlots: LAYOUTS }).story;

test('an element goes to a free place of the layout that suits it', () => {
  const s = story('layouts/split', ['headline']);
  assert.equal(roomFor(s, { scene: 'one', kind: 'picture', layouts: LAYOUTS }).slot, 'figure');
  assert.equal(roomFor(s, { scene: 'one', kind: 'words', layouts: LAYOUTS }).slot, 'body');
  const made = into(s, addEdits(s, { scene: 'one', kind: 'words', slot: 'body', at: 1.25, text: 'And more' }));
  assert.deepEqual([made.scenes[0].beats[1].slot, made.scenes[0].beats[1].at, made.scenes[0].beats[1].text], ['body', 1.25, 'And more']);
});
test('a full layout offers those with room, with every element already placed, or a new scene', () => {
  const s = story('layouts/statement', ['headline', 'sub']), room = roomFor(s, { scene: 'one', kind: 'picture', layouts: LAYOUTS });
  assert.equal(room.slot, null);
  assert.ok(room.layouts.length >= 3);
  for (const { layout, slots, slot } of room.layouts) {
    const made = into(s, [{ op: 'scene.layout', scene: 'one', layout, slots }, ...addEdits(s, { scene: 'one', kind: 'picture', slot, at: 0.5, asset: 'assets/a.png' })]).scenes[0];
    assert.equal(made.beats.length, 3);
    assert.ok(made.beats.every((b) => LAYOUTS[layout].includes(b.slot)) && new Set(made.beats.map((b) => b.slot)).size === 3, layout);
  }
  const scene = emptyScene(s, 'layouts/split');
  assert.ok(into(s, [{ op: 'scene.add', index: 1, value: scene }]).scenes.length === 2);
});
test('an element reaches every format, also one whose elements are its own', () => {
  const s = story('layouts/split', ['headline'], { variants: { '9x16': { beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'tall' }] } } });
  const made = into(s, addEdits(s, { scene: 'one', kind: 'words', slot: 'body', at: 1, text: 'x' })).scenes[0];
  assert.deepEqual([made.beats.length, made.variants['9x16'].beats.length], [2, 2]);
});
test('a number asks for its source, or is marked as a sample and says so in the film', () => {
  const s = story('layouts/stat-hero', ['headline']), at = { scene: 'one', kind: 'number', slot: 'figure', at: 0.2, value: 42 };
  assert.throws(() => addEdits(s, at), /where/);
  const real = into(s, addEdits(s, { ...at, source: 'our survey, 2026' }));
  assert.deepEqual([real.facts[0].source, real.facts[0].sample, real.scenes[0].beats[1].fact, real.scenes[0].beats[1].value], ['our survey, 2026', undefined, 'f1', 42]);
  assert.deepEqual([into(s, addEdits(s, { ...at, sample: true })).facts[0]].map((f) => [f.sample, f.label])[0], [true, 'Illustrative']);
});
test('every kind that can be added makes a film the schema takes', () => {
  for (const { kind } of KINDS) {
    const s = story('layouts/split', ['headline']), { slot } = roomFor(s, { scene: 'one', kind, layouts: LAYOUTS });
    assert.ok(slot, kind);
    const beat = into(s, addEdits(s, { scene: 'one', kind, slot, at: 0.3, asset: 'assets/a.png', sample: true })).scenes[0].beats[1];
    if (beat.fx === 'ui/moment') assert.ok(libraryOf(join(ROOT, 'patterns')).entries.some((e) => e.id === `ui/moment:${beat.params.kind}`), beat.params.kind);
  }
});

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
test('a picture is copied in with where it is from; what is not a picture is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-pic-'));
  try {
    const a = addPicture(dir, { name: 'Ana & me (1).PNG', bytes: PNG, licence: 'own' });
    assert.equal(a.asset, 'assets/ana-me-1.png');
    assert.equal(JSON.parse(readFileSync(join(dir, 'assets/ana-me-1.licence.json'), 'utf8')).licence, 'own');
    assert.equal(addPicture(dir, { name: 'ana me 1.png', bytes: PNG, licence: 'own' }).asset, a.asset, 'the same picture is kept once');
    assert.equal(addPicture(dir, { name: 'ana-me-1.png', bytes: Buffer.concat([PNG, Buffer.from('x')]), licence: 'own' }).asset, 'assets/ana-me-1-2.png');
    const by = addPicture(dir, { name: 'p.jpg', bytes: PNG, licence: 'CC-BY-4.0', author: 'Ana', source: 'https://example.com/p' });
    assert.match(JSON.stringify(by.record), /Ana/);
    assert.equal(by.asset, 'assets/p.png', 'the bytes say what it is, not the name');
    const no = (bytes, more, why) => assert.throws(() => addPicture(dir, { name: 'x.png', bytes, licence: 'own', ...more }), why);
    no(Buffer.from('<html></html>'), {}, /not a picture/);
    no(Buffer.from('MZ not a picture'), {}, /not a picture/);
    for (const bad of ['<script>1</script>', '<g onload="x()"/>', '<image href="https://x.example/a.png"/>', '<foreignObject/>', '<a href="javascript:1"/>', '<style>@import "x"</style>']) no(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg">${bad}</svg>`), {}, /drawing/);
    no(PNG, { licence: '' }, /where/);
    no(PNG, { licence: 'CC-BY-4.0' }, /who/);
    no(Buffer.alloc(21 * 1024 * 1024, PNG), {}, /20 MB/);
    assert.match(addPicture(dir, { name: 'mark.svg', bytes: Buffer.from('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path id="a" d="M0 0"/><use href="#a"/></svg>'), licence: 'own' }).asset, /mark\.svg$/);
    assert.ok(!existsSync(join(dir, 'assets/x.png')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an addition is offered in this scene or a new one, each as edits that hold', () => {
  for (const { kind } of KINDS) for (const [layout, slots] of [['layouts/split', ['headline']], ['layouts/statement', ['headline', 'sub']]]) {
    const s = story(layout, slots), offers = additions(s, { scene: 'one', at: 0.5, layouts: LAYOUTS, kind, asset: 'assets/a.png', sample: true });
    assert.ok(offers.length >= 2, `${kind} on ${layout}`);
    assert.equal(offers.at(-1).where, 'new');
    for (const o of offers) { const made = into(s, o.edits); assert.equal(made.scenes.length, o.where === 'new' ? 2 : 1); assert.ok(made.scenes.find((x) => x.id === o.scene).beats[o.beat], o.name); }
  }
});

test('a new picture never takes the licence record of another that shares its name', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-pic-')), record = (n) => JSON.parse(readFileSync(join(dir, `assets/${n}.licence.json`), 'utf8'));
  try {
    addPicture(dir, { name: 'hero.png', bytes: PNG, licence: 'CC-BY-4.0', author: 'Ana' });
    const jpg = addPicture(dir, { name: 'hero.jpg', bytes: Buffer.from([0xff, 0xd8, 0xff, 1]), licence: 'own' });
    assert.equal(jpg.asset, 'assets/hero-2.jpg');
    assert.deepEqual([record('hero').author, record('hero-2').licence], ['Ana', 'own']);
    const again = addPicture(dir, { name: 'hero.png', bytes: PNG, licence: 'own' });
    assert.deepEqual([again.asset, again.record.author, record('hero').author], ['assets/hero.png', 'Ana', 'Ana'], 'the same picture keeps its first record');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('a drawing is taken only when every part of it is plain drawing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-svg-')), svg = (s, more = '') => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"${more}>${s}</svg>`);
  try {
    for (const bad of ['<h:script xmlns:h="http://www.w3.org/1999/xhtml">1</h:script>', '<g xmlns="http://www.w3.org/1999/xhtml"/>', '<x:script xmlns:x="http://www.w3.org/2000/svg">1</x:script>', '<g id="a"onload="x()"/>', '<g/onload="x()"/>', '<g ONLOAD="x()"/>', '<style>a{background:image-set("https://x.example/a.png" 1x)}</style>', '<rect style="fill:u\\72l(https://x.example/a)"/>', '<rect fill="u&#114;l(https://x.example/a)"/>', '<use href="&#106;avascript:1"/>', '<use xlink:href="other.svg#a"/>', '<g xmlns="http://www.w3.org/1999/xhtml"><title/></g>', '<animate attributeName="href"/>', '<?xml-stylesheet href="https://x.example/a.css"?>', '<g id=a>'])
      assert.throws(() => addPicture(dir, { name: 'x.svg', bytes: svg(bad), licence: 'own' }), /drawing/, bad);
    for (const [i, fine] of ['<i:view xmlns:i="http://www.inkscape.org/namespaces/inkscape" id="v"/><metadata/><path i:label="leg" xmlns:i="http://www.inkscape.org/namespaces/inkscape" d="M0 0"/>', '<defs><linearGradient id="a"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect fill="url(\'#a\')" width="1" height="1"/>', "<style type='text/css'><![CDATA[.a{fill:url(\"#b\")} .b > path{opacity:.5}]]></style><path class=\"a\" d=\"M0 0\"/>", '<!-- made by hand --><image href="data:image/png;base64,iVBORw0KGgo=" width="1" height="1"/>', '<text>5 &lt; 6 &#8364; &amp; more</text>', '<filter id="f"><feGaussianBlur stdDeviation="2"/></filter><g filter="url(#f)"/>', '<clipPath id="c"><circle r="1"/></clipPath><g clip-path="url(&quot;#c&quot;)"/>'].entries())
      assert.match(addPicture(dir, { name: `ok${i}.svg`, bytes: svg(fine, ' xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve"'), licence: 'own' }).asset, /\.svg$/, fine);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('a place is offered only when every format that gets the element has it, and the new one is named as this format draws it', () => {
  const s = story('layouts/statement', ['headline'], { variants: { '9x16': { layout: 'layouts/split', beats: ['headline', 'body', 'sub'].filter((x) => LAYOUTS['layouts/split'].includes(x)).map((slot, i) => ({ at: i * 0.2, slot, fx: 'entrances/rise', text: slot })) } } });
  const offers = additions(s, { scene: 'one', kind: 'picture', layouts: LAYOUTS, format: '9x16', at: 0.5, asset: 'assets/a.png' });
  for (const o of offers) {
    const made = into(s, o.edits), sc = made.scenes.find((x) => x.id === o.scene), mine = sc.variants?.['9x16']?.beats ?? sc.beats;
    assert.equal(mine[o.beat]?.asset, 'assets/a.png', o.name);
    for (const [l, beats] of [[sc.layout, sc.beats], [sc.variants?.['9x16']?.layout ?? sc.layout, mine]]) for (const b of beats) assert.ok(LAYOUTS[l].includes(b.slot), `${o.name}: ${l} has no ${b.slot}`);
  }
});
test('a button says the words typed for it', () => {
  const s = story('layouts/statement', ['headline']), o = additions(s, { scene: 'one', kind: 'button', layouts: LAYOUTS, format: '16x9', at: 0, text: 'Book a seat' })[0];
  const made = into(s, o.edits).scenes.find((x) => x.id === o.scene).beats[o.beat];
  assert.deepEqual([made.text, made.params.words], ['Book a seat', 'Book a seat']);
});
test('a number is written as it was typed, and what takes its time to play is given it', () => {
  const s = story('layouts/statement', ['headline']);
  const put = (kind, more) => { const o = additions(s, { scene: 'one', kind, layouts: LAYOUTS, format: '16x9', at: 99, sample: true, ...more }).find((x) => x.where !== 'new'), sc = into(s, o.edits).scenes.find((x) => x.id === o.scene); return { sc, b: sc.beats[o.beat] }; };
  assert.deepEqual(put('number', { value: 4.5, text: '4.5 %' }).b.params, { fix: 1, suffix: ' %' });
  assert.deepEqual(put('number', { value: 1.25 }).b.params, { fix: 2 });
  for (const kind of ['icon', 'button', 'interface']) { const { sc, b } = put(kind); assert.ok(b.at === 0 || b.at + 4 <= sc.duration, `${kind} at ${b.at} of ${sc.duration}`); }
});
