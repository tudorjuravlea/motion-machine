// The format layer (scripts/lib/format.mjs, contracts/format.schema.json): the lint of a format, the order of its
// parts, and the story `formatStory` writes from a format and a content file: order, slots, timing by voice, by
// length and on a beat grid, the beats of each slot, captions, the opening and the loop. Pure: no browser, no piece.
// The commands are at the end; the build on a piece is tests/cli/format-run.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, mm } from './cli-helpers.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { formatProblems, formatStory, matchOrder, patternIndex } from '../../scripts/lib/format.mjs';
import { resolveFormat } from '../../scripts/lib/cli.mjs';

const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const fixture = () => read('fixtures/format/format.json');
const content = () => read('fixtures/format/content.json');
const patterns = patternIndex();
const edit = (f, fn) => { const c = structuredClone(f); fn(c); return c; };
const W = (rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const build = (o = {}) => formatStory({ format: fixture(), content: content(), id: 'fx', fps: 30, ...o });
const sceneBeats = (story, id) => story.scenes.find((s) => s.id === id).beats;

// ---- the files ----
test('the shipped formats and the fixture validate against the contract and lint clean', () => {
  const v = validators();
  const files = [...readdirSync(join(ROOT, 'styles/formats')).filter((f) => f.endsWith('.json')).map((f) => `styles/formats/${f}`), 'fixtures/format/format.json'];
  assert.ok(files.includes('styles/formats/plain-talk.json'));
  for (const f of files) {
    assert.ok(v.format(read(f)), `${f}: ${JSON.stringify(v.format.errors)}`);
    assert.deepEqual(formatProblems(read(f), { patterns }), [], f);
  }
});

test('the content file contract takes the fixture content and refuses a stray field', () => {
  const v = validators().formatContent;
  assert.ok(v(content()), JSON.stringify(v.errors));
  assert.ok(!v({ ...content(), mood: 'warm' }));
  assert.ok(!v(edit(content(), (c) => { c.scenes[0].slots.headline = { text: 'x', colour: 'red' }; })));
});

test('the format contract is closed and says what every field is', () => {
  const schema = read('contracts/format.schema.json');
  const open = [], bare = [];
  (function walk(node, path) {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${path}[${i}]`));
    if (!node || typeof node !== 'object') return;
    if (node.type === 'object' && node.properties && node.additionalProperties !== false) open.push(path);
    for (const [k, p] of Object.entries(node.properties ?? {})) if (p && typeof p === 'object' && !p.description && !p.$ref && !p.oneOf && !p.properties && !p.items && k !== 'name' && k !== 'version') bare.push(`${path}.${k}`);
    for (const [k, v] of Object.entries(node)) if (typeof v === 'object') walk(v, `${path}.${k}`);
  })(schema, '');
  assert.deepEqual(open, []);
  assert.deepEqual(bare, []);
});

// ---- the lint ----
const lint = (f) => formatProblems(f, { patterns });
const has = (problems, re) => assert.ok(problems.some((p) => re.test(p)), `${re}\n  in: ${problems.join('\n      ')}`);

test('lint: a pattern that is not in patterns/ is named, with the part and the field', () => {
  has(lint(edit(fixture(), (f) => { f.parts.claim.layout = 'layouts/nowhere'; })), /part claim: layout layouts\/nowhere is not a pattern/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.slots.headline.enter = 'entrances/zoomy'; })), /part claim, slot headline: entrances\/zoomy is not a pattern/);
  has(lint(edit(fixture(), (f) => { f.parts.list.move = 'moves/wobble'; })), /part list: move moves\/wobble is not a pattern/);
  has(lint(edit(fixture(), (f) => { f.parts.list.slots.item.cue = 'no-such-cue'; })), /cue no-such-cue is not a sound/);
});

test('lint: a slot the layout does not have is named; a numbered family is accepted through its first member', () => {
  has(lint(edit(fixture(), (f) => { f.parts.claim.slots.footer = { enter: 'entrances/fade' }; })), /part claim: layouts\/statement has no slot "footer"/);
  assert.deepEqual(lint(fixture()), [], 'item stands for item-1, item-2 ...');
});

test('lint: the order names only parts the format defines, and every part is in it', () => {
  has(lint(edit(fixture(), (f) => { f.order.push({ part: 'ghost', count: [0, 1] }); })), /order: "ghost" is not a part/);
  has(lint(edit(fixture(), (f) => { f.order[1] = { any: ['list', 'ghost'], count: [1, 3] }; })), /order: "ghost" is not a part/);
  has(lint(edit(fixture(), (f) => { f.order.pop(); f.order.push({ part: 'claim', count: [1, 1] }); f.ending.part = 'claim'; })), /part list is not in the order/);
  has(lint(edit(fixture(), (f) => { f.order[0].count = [3, 1]; })), /order: .*count \[3, 1\]/);
});

test('lint: the ending part is the last entry of the order', () => {
  has(lint(edit(fixture(), (f) => { f.ending.part = 'claim'; })), /ending: part claim is not the last entry of the order \(list\)/);
  assert.deepEqual(lint(edit(fixture(), (f) => { f.order[1] = { any: ['claim', 'list'], count: [1, 3] }; })), [], 'a group holds it');
});

test('lint: cuts.allow holds the cut of every part', () => {
  has(lint(edit(fixture(), (f) => { f.parts.list.cut = 'transitions/wipe'; })), /part list: cut transitions\/wipe is not in cuts.allow/);
});

test('lint: captions and words need a voice, and the recording counts as one', () => {
  const talk = (f) => { f.captions = { show: 'always', fx: 'text/caption-karaoke' }; };
  has(lint(edit(fixture(), (f) => { talk(f); })), /captions show words, and the format takes no voice or recording/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.slots.sub.at = 'word'; })), /part claim, slot sub: arrives on a spoken word, and the format takes no voice or recording/);
  assert.ok(!lint(edit(fixture(), (f) => { f.parts.claim.slots.sub.at = 'word'; f.fits.voice = 'optional'; })).some((p) => /spoken word/.test(p)));
  assert.ok(!lint(edit(fixture(), (f) => { f.parts.claim.slots.sub.at = 'word'; f.fits.footage = 'required'; })).some((p) => /spoken word/.test(p)), 'a recording carries its own voice');
});

test('lint: captions need a caption pattern and a caption slot in the layouts that show them', () => {
  has(lint(edit(fixture(), (f) => { f.fits.voice = 'optional'; f.captions = { show: 'always' }; })), /captions: show always needs "fx"/);
  has(lint(edit(fixture(), (f) => { f.fits.voice = 'optional'; f.captions = { show: 'always', fx: 'text/caption-karaoke' }; })), /part claim: layouts\/statement has no caption slot/);
  has(lint(edit(fixture(), (f) => { f.fits.voice = 'optional'; f.captions = { show: 'speaker', fx: 'text/caption-karaoke' }; })), /captions show the speaker, and no part's layout shows one/);
});

test('lint: a loop format ends on a part that can match the first frame', () => {
  const loop = (f) => { f.fits.kind = 'loop'; f.ending.loop = true; };
  has(lint(edit(fixture(), loop)), /ending: a loop ends on a part with the first part's layout and scheme/);
  assert.deepEqual(lint(edit(fixture(), (f) => { loop(f); f.parts.list.layout = f.parts.claim.layout; f.parts.list.scheme = 'base'; f.parts.list.slots = { headline: f.parts.list.slots.headline }; })), []);
  has(lint(edit(fixture(), (f) => { f.ending.loop = true; })), /ending.loop is true, so fits.kind must be loop/);
  has(lint(edit(fixture(), (f) => { f.fits.kind = 'loop'; })), /fits.kind is loop, so ending.loop must be true/);
});

test('lint: a format names no colour and no font', () => {
  has(lint(edit(fixture(), (f) => { f.parts.claim.slots.headline.enterParams = { color: '#ff0000' }; })), /part claim, slot headline: enterParams names a colour \(#ff0000\)/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.moveParams = { fontFamily: 'Comic Sans' }; })), /part claim: moveParams names a font \(fontFamily\)/);
  assert.deepEqual(lint(edit(fixture(), (f) => { f.parts.claim.slots.headline.enterParams = { color: 'accent' }; })), [], 'a palette role is fine');
});

test('lint: what a format keeps names a pattern the format uses, and the parts do not set it another way', () => {
  const keep = (x) => edit(fixture(), (f) => { f.brandable.fixed = [{ what: 'it stays', ...x }]; });
  has(lint(keep({ pattern: 'transitions/nope' })), /"it stays": transitions\/nope is not a pattern/);
  has(lint(keep({ pattern: 'transitions/wipe' })), /"it stays": no part uses transitions\/wipe/);
  has(lint(keep({ params: { to: 1 } })), /params need the pattern/);
  has(lint(edit(keep({ pattern: 'moves/push-in', params: { to: 1.1 } }), (f) => { f.parts.claim.moveParams = { to: 1.3 }; })), /part claim: sets to of moves\/push-in to 1\.3, and brandable\.fixed keeps 1\.1/);
});

test('every shipped format says how much of it a brand decides; list and show print it', () => {
  assert.match(mm(['format', 'list']).stdout, /^plain-talk\b.*nearly all of the look is the brand's\)$/m);
  const show = mm(['format', 'show', 'page-turn']).stdout;
  assert.match(show, /^brand: nearly all/m);
  assert.match(show, /^  stays: the whole page turns over/m);
});

test('lint: the parts can make a film that fits, and a hold needs an exit', () => {
  has(lint(edit(fixture(), (f) => { f.fits.lengthS = [60, 90]; })), /no film made of these parts is 60 to 90 s long/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.slots.headline.holdS = 2; })), /part claim, slot headline: holdS needs an exit/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.lengthS = [5, 2]; })), /part claim: lengthS \[5, 2\]/);
});

// ---- the order ----
test('matchOrder: counts, groups, and the first scene that breaks the order with what was expected there', () => {
  const o = fixture().order;
  assert.deepEqual(matchOrder(['claim', 'list', 'list'], o), { ok: true });
  assert.deepEqual(matchOrder(['claim', 'list', 'list', 'list'], o), { ok: true });
  assert.deepEqual(matchOrder(['list'], o), { ok: false, at: 0, expected: ['claim'], got: 'list' });
  assert.deepEqual(matchOrder(['claim', 'claim'], o), { ok: false, at: 1, expected: ['list'], got: 'claim' });
  assert.deepEqual(matchOrder(['claim', 'list', 'list', 'list', 'list'], o), { ok: false, at: 4, expected: [], got: 'list' });
  assert.deepEqual(matchOrder(['claim'], o), { ok: false, at: 1, expected: ['list'], got: null });
  const mixed = [{ part: 'a', count: [1, 1] }, { any: ['b', 'c'], count: [2, 4] }, { part: 'd', count: [1, 1] }];
  assert.deepEqual(matchOrder(['a', 'b', 'c', 'b', 'd'], mixed), { ok: true });
  assert.equal(matchOrder(['a', 'b', 'd'], mixed).ok, false);
});

test('formatStory: an order that is broken names the scene and what the format expected there', () => {
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes.reverse(); }) }), /scene 1 \(list\) breaks the order: the format starts with claim/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes.splice(2, 1, c.scenes[0]); }) }), /scene 3 \(claim\) breaks the order: after list the format expects list/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes.length = 1; }) }), /the content ends after scene 1 \(claim\); the format expects list next/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[1].part = 'ghost'; }) }), /scene 2: "ghost" is not a part of format fixture-two-parts \(claim, list\)/);
});

// ---- the slots ----
test('formatStory: a required slot that is empty, a slot the part does not have and text over its limits are errors that name the scene', () => {
  assert.throws(() => build({ content: edit(content(), (c) => { delete c.scenes[0].slots.headline; }) }), /scene 1 \(claim\): slot headline is required/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[0].slots.footer = 'x'; }) }), /scene 1 \(claim\): the part has no slot "footer" \(headline, sub\)/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[0].slots.headline = 'x'.repeat(41); }) }), /scene 1 \(claim\), slot headline: 41 characters, the format allows 40/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[0].slots.headline = 'a\nb\nc'; }) }), /scene 1 \(claim\), slot headline: 3 lines, the format allows 2/);
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[1].slots.item.items[1] = 'y'.repeat(37); }) }), /scene 2 \(list\), slot item: item 2 has 37 characters, the format allows 36/);
});

test('formatStory: each scene takes its layout, scheme, cut, move, part and say from its part; the story validates', () => {
  const { story } = build();
  assert.equal(story.id, 'fx');
  assert.equal(story.kind, 'film');
  assert.deepEqual(story.formats, ['16x9', '9x16']);
  assert.equal(story.generator, 'scripts/format-build.mjs');
  assert.equal(story.title, 'Two ways to say it');
  const [a, b, c] = story.scenes;
  assert.deepEqual([a.id, b.id, c.id], ['claim-1', 'list-1', 'list-2']);
  assert.deepEqual([a.layout, b.layout, c.layout], ['layouts/statement', 'layouts/list-reveal', 'layouts/list-reveal']);
  assert.deepEqual([a.cut, b.cut, c.cut], ['transitions/hard-cut', 'transitions/crossfade', 'transitions/crossfade']);
  assert.deepEqual([a.move, b.move], ['moves/push-in', null]);
  assert.deepEqual([a.part, b.part, c.part], ['claim', 'list', 'list']);
  assert.deepEqual([a.scheme, b.scheme, c.scheme], [undefined, undefined, 'inverse'], 'base is the default; alternate is base, inverse, base ... on successive scenes of a part');
  assert.equal(a.say, 'One claim, said plainly.');
  assert.equal(b.say, 'A short list, one point at a time.');
  const v = validators().story;
  assert.ok(v(story), JSON.stringify(v.errors));
  assert.equal(story.cta.text, 'Two ways to say it');
});

test('formatStory: the content may give a scene its own say', () => {
  const { story } = build({ content: edit(content(), (c) => { c.scenes[0].say = 'Less is more.'; }) });
  assert.equal(story.scenes[0].say, 'Less is more.');
});

test('formatStory: one beat for each filled slot, with the slot\'s entrance, params, exit, emphasis and cue; the arrivals follow the slot\'s rule', () => {
  const f = edit(fixture(), (x) => {
    x.parts.claim.slots.headline = { enter: 'entrances/rise', enterParams: { d: 20 }, exit: 'exits/fade-out', emphasis: 'emphasis/shine', cue: 'pop-in', at: 'start', required: true };
    x.parts.claim.slots.sub.instant = true;
  });
  const { story } = build({ format: f });
  const [head, sub] = sceneBeats(story, 'claim-1');
  assert.deepEqual(head, { at: 0, slot: 'headline', fx: 'entrances/rise', text: 'Say less, show more', params: { d: 20, instant: true }, exit: 'exits/fade-out', emphasis: 'emphasis/shine', cue: 'pop-in' });
  assert.equal(sub.slot, 'sub');
  assert.equal(sub.params.instant, true);
  assert.ok(sub.at > 0, 'after the headline');
});

test('formatStory: content params go over the part\'s, and a value, fact and asset ride along', () => {
  const f = edit(fixture(), (x) => { x.parts.claim.slots.headline.enterParams = { d: 20, side: 'left' }; });
  const c = edit(content(), (x) => { x.scenes[0].slots.headline = { text: 'Hi', value: 3, fact: 'f1', asset: 'assets/a.png', params: { d: 5 } }; });
  const b = sceneBeats(build({ format: f, content: c }).story, 'claim-1')[0];
  assert.deepEqual([b.text, b.value, b.fact, b.asset, b.params.d, b.params.side], ['Hi', 3, 'f1', 'assets/a.png', 5, 'left']);
});

test('formatStory: a slot with dur "scene" plays as long as its scene, less a second of rest', () => {
  const f = edit(fixture(), (x) => { x.parts.claim.slots.headline.enterParams = { dur: 'scene' }; });
  const scene = build({ format: f }).story.scenes.find((s) => s.id === 'claim-1'), b = scene.beats.find((x) => x.slot === 'headline');
  assert.equal(b.params.dur, Math.round((scene.duration - b.at - 1.1) * 1000) / 1000);
});

test('formatStory: items fill the numbered slots of the family, staggered by the slot\'s gap', () => {
  const beats = sceneBeats(build().story, 'list-1');
  assert.deepEqual(beats.map((b) => b.slot), ['headline', 'item-1', 'item-2', 'item-3']);
  assert.deepEqual(beats.slice(1).map((b) => b.text), ['Fewer words', 'More room to look', 'One idea a scene']);
  const at = beats.slice(1).map((b) => b.at);
  assert.deepEqual([at[1] - at[0], at[2] - at[1]].map((x) => Math.round(x * 100) / 100), [0.2, 0.2]);
  assert.ok(beats.slice(1).every((b) => b.cue === 'pop-in'));
});

test('formatStory: an item may be { text, mark }: the text is placed and limited as a string is, the mark rides as a beat param; the content file validates', () => {
  const c = edit(content(), (x) => { x.scenes[1].slots.item.items = ['Fewer words', { text: 'More room to look', mark: 'tick' }, { text: 'One idea a scene', mark: 'cross' }]; });
  const v = validators().formatContent;
  assert.ok(v(c), JSON.stringify(v.errors));
  const beats = sceneBeats(build({ content: c }).story, 'list-1').slice(1);
  assert.deepEqual(beats.map((b) => b.text), ['Fewer words', 'More room to look', 'One idea a scene']);
  assert.deepEqual(beats.map((b) => b.params?.mark), [undefined, 'tick', 'cross']);
  assert.ok(!v(edit(c, (x) => { x.scenes[1].slots.item.items[1].mark = 'star'; })), 'a mark is a tick or a cross');
  assert.throws(() => build({ content: edit(c, (x) => { x.scenes[1].slots.item.items[2].text = 'y'.repeat(37); }) }), /item 3 has 37 characters/);
});

test('formatStory: in a family with at word every item lands on its own words, after the item before it; one that is not said comes a gap later', () => {
  const f = edit(fixture(), (x) => { x.fits.voice = 'optional'; x.parts.list.slots.item.at = 'word'; x.parts.list.slots.item.gapS = 0.4; });
  const c = { title: 'x', language: 'en', scenes: [{ part: 'claim', slots: { headline: 'First' } }, { part: 'list', at: 'now', slots: { headline: 'Now', item: { items: ['Late starts', 'No notes', 'Late ends'] } } }] };
  const words = W([['First', 0.2], ['now', 2], ['late', 3], ['starts', 3.4], ['and', 4], ['late', 5], ['ends', 5.4]]);
  const { story, notes } = formatStory({ format: f, content: c, id: 'fx', fps: 30, words, duration: 8 });
  const sc = story.scenes[1], start = story.scenes[0].duration;
  const at = sc.beats.filter((b) => /^item/.test(b.slot)).map((b) => Math.round((start + b.at) * 100) / 100);
  assert.ok(Math.abs(at[0] - 2.9) < 0.05, `the first on "late starts": ${at[0]}`);
  assert.ok(Math.abs(at[1] - 3.3) < 0.05, `the one not said a gap after it: ${at[1]}`);
  assert.ok(Math.abs(at[2] - 4.9) < 0.05, `the last on the second "late": ${at[2]}`);
  assert.ok(notes.some((n) => /"no" is not said in the scene; it arrives after the item before it/.test(n)), notes.join('\n'));
});

test('formatStory: too many items for the layout is an error', () => {
  assert.throws(() => build({ content: edit(content(), (c) => { c.scenes[1].slots.item.items = ['1', '2', '3', '4', '5', '6', '7']; }) }), /scene 2 \(list\), slot item: 7 items, but layouts\/list-reveal has 6 numbered slots/);
});

test('formatStory: a slot that leaves holds for holdS and then goes, unless the scene is about to end', () => {
  const f = edit(fixture(), (x) => { x.parts.claim.slots.headline.exit = 'exits/fade-out'; x.parts.claim.slots.headline.holdS = 1.5; });
  assert.equal(sceneBeats(build({ format: f }).story, 'claim-1')[0].out, 1.5);
  const c = edit(content(), (x) => { x.scenes[0].lengthS = 1.7; });
  assert.equal(sceneBeats(build({ format: f, content: c }).story, 'claim-1')[0].out, undefined, '1.7 s is not 0.3 s more than 1.5 s');
});

// ---- the opening, the captions, the loop ----
test('formatStory: with wordsAtFirstFrame the first text beat of the first scene is there from frame 0', () => {
  const [head] = sceneBeats(build().story, 'claim-1');
  assert.equal(head.at, 0);
  assert.equal(head.params.instant, true);
  const off = build({ format: edit(fixture(), (f) => { f.opening.wordsAtFirstFrame = false; }) }).story;
  assert.equal(sceneBeats(off, 'claim-1')[0].params?.instant, undefined);
});

test('formatStory: captions are one beat on the caption slot, where the format shows them', () => {
  const talk = edit(fixture(), (f) => {
    f.fits.voice = 'optional';
    f.captions = { show: 'always', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } };
    for (const p of Object.values(f.parts)) p.layout = 'layouts/talking-full';
    f.parts.claim.slots = { headline: { enter: 'entrances/rise', maxChars: 40, required: true } };
    f.parts.list.slots = { headline: { enter: 'entrances/rise', required: true } };
    f.parts.list.scheme = 'base';
  });
  const c = edit(content(), (x) => { for (const s of x.scenes) s.slots = { headline: 'Hi' }; });
  const beats = sceneBeats(formatStory({ format: talk, content: c, id: 'fx' }).story, 'list-1');
  assert.deepEqual(beats.at(-1), { at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } });
  const speaker = edit(talk, (f) => { f.captions.show = 'speaker'; f.parts.list.layout = 'layouts/statement'; f.parts.list.slots = { headline: { enter: 'entrances/rise', required: true } }; });
  const s = formatStory({ format: speaker, content: c, id: 'fx' }).story;
  assert.ok(sceneBeats(s, 'claim-1').some((b) => b.slot === 'caption'));
  assert.ok(!sceneBeats(s, 'list-1').some((b) => b.slot === 'caption'), 'a layout with no speaker shows none');
});

test('formatStory: a loop format writes a story of kind loop that plays back to its first frame', () => {
  const f = edit(fixture(), (x) => { x.fits.kind = 'loop'; x.fits.lengthS = [4, 15]; x.ending.loop = true; x.parts.list.layout = x.parts.claim.layout; x.parts.list.scheme = 'base'; x.parts.list.slots = { headline: x.parts.list.slots.headline }; });
  const c = edit(content(), (x) => { x.scenes = [x.scenes[0], { part: 'list', lengthS: 3, slots: { headline: 'Again' } }]; });
  const { story } = formatStory({ format: f, content: c, id: 'lp' });
  assert.equal(story.kind, 'loop');
  assert.equal(story.autoReturn, true);
  assert.ok(validators().story(story));
});

// ---- the length ----
test('timing with no voice: a scene lasts its content lengthS, else its part\'s pace, else the middle of the part\'s range, rounded to the frame', () => {
  const noPace = edit(fixture(), (f) => { delete f.parts.list.pace; });
  const c = edit(content(), (x) => { delete x.scenes[2].lengthS; x.scenes[0].lengthS = 3.01; });
  const dur = (o) => formatStory({ format: fixture(), content: c, id: 'fx', ...o }).story.scenes.map((s) => s.duration);
  assert.deepEqual(dur(), [3, 5, 4], 'pace: 5 then 5 x 0.8 = 4');
  assert.deepEqual(formatStory({ format: noPace, content: c, id: 'fx' }).story.scenes.map((s) => s.duration), [3, 4.5, 4.5]);
  const slow = edit(fixture(), (f) => { f.parts.list.pace = { startS: 5, ratio: 0.5, minS: 3 }; });
  assert.deepEqual(formatStory({ format: slow, content: c, id: 'fx' }).story.scenes.map((s) => s.duration), [3, 5, 3], 'never under minS');
});

test('timing: durations are whole frames and add up exactly', () => {
  for (const fps of [24, 30, 60]) {
    const c = edit(content(), (x) => { x.scenes[0].lengthS = 3.3333; x.scenes[2].lengthS = 4.1234; });
    const { story } = formatStory({ format: fixture(), content: c, id: 'fx', fps });
    const ms = story.scenes.map((s) => Math.round(s.duration * 1000));
    for (const s of story.scenes) assert.ok(Math.abs(s.duration * fps - Math.round(s.duration * fps)) < 0.05, `${s.duration} at ${fps} fps`);
    const total = story.scenes.reduce((n, s) => n + s.duration, 0);
    assert.ok(Math.abs(total - Math.round(total * 1000) / 1000) < 1e-9);
    assert.equal(ms.reduce((a, b) => a + b, 0), Math.round(total * 1000));
  }
});

test('timing notes: a scene outside its part\'s range, and a film outside what the format fits, are said', () => {
  const c = edit(content(), (x) => { x.scenes[0].lengthS = 9; });
  const { notes } = formatStory({ format: fixture(), content: c, id: 'fx' });
  assert.ok(notes.some((n) => /scene 1 \(claim\) lasts 9 s, outside the part's 2 to 4 s/.test(n)), notes.join('\n'));
  const short = edit(content(), (x) => { x.scenes[0].lengthS = 2; x.scenes[1].lengthS = 3; x.scenes[2].lengthS = 3; });
  assert.ok(formatStory({ format: fixture(), content: short, id: 'fx' }).notes.some((n) => /the film lasts 8 s/.test(n)) === false, '8 s is the shortest it fits');
  const tiny = edit(content(), (x) => { x.scenes.length = 2; x.scenes[0].lengthS = 2; x.scenes[1].lengthS = 3; });
  assert.ok(formatStory({ format: fixture(), content: tiny, id: 'fx' }).notes.some((n) => /the film lasts 5 s, under the 8 to 30 s the format fits/.test(n)));
});

// ---- a voice ----
const talkFormat = () => edit(fixture(), (f) => {
  f.fits.voice = 'required'; f.fits.footage = 'none'; f.fits.lengthS = [4, 60];
  f.parts.claim.slots.sub.at = 'word';
  f.parts.claim.lengthS = [1, 20]; f.parts.list.lengthS = [1, 20];
});
const SAY = W([['say', 0.2], ['less', 0.5], ['show', 1], ['more', 1.4], ['here', 3.2], ['are', 3.5], ['three', 3.8], ['things', 4.2], ['that', 6.1], ['stay', 6.4], ['fewer', 7.7]]);
const voiced = (c, o = {}) => formatStory({ format: talkFormat(), content: c, id: 'fx', words: SAY, duration: 9, ...o });

test('timing with a voice: the film is the voice\'s length; a scene with `at` starts there (seconds or the words spoken), the rest split the gap evenly', () => {
  const c = edit(content(), (x) => { for (const s of x.scenes) delete s.lengthS; x.scenes[1].at = 'here are three'; x.scenes[2].at = 6.2; });
  const { story } = voiced(c);
  assert.deepEqual(story.scenes.map((s) => s.duration), [2.9, 3.3, 2.8], 'the second scene starts 0.3 s before "here" (3.2 s)');
  assert.equal(story.scenes.reduce((n, s) => Math.round((n + s.duration) * 1000) / 1000, 0), 9);
  const even = edit(content(), (x) => { for (const s of x.scenes) delete s.lengthS; });
  assert.deepEqual(voiced(even).story.scenes.map((s) => s.duration), [3, 3, 3], 'no `at` anywhere: the voice split evenly');
  const half = edit(content(), (x) => { for (const s of x.scenes) delete s.lengthS; x.scenes[2].at = 6; });
  assert.deepEqual(voiced(half).story.scenes.map((s) => s.duration), [3, 3, 3], 'scenes 1 and 2 split the 6 s before the anchor');
});

test('timing with a voice: words not spoken, scenes out of order and a voice with no length are errors in plain words', () => {
  const c = edit(content(), (x) => { x.scenes[1].at = 'purple monkey'; });
  assert.throws(() => voiced(c), /scene 2 \(list\): "purple monkey" is not in the words; nearest:/);
  const back = edit(content(), (x) => { x.scenes[1].at = 5; x.scenes[2].at = 4; });
  assert.throws(() => voiced(back), /scene 3 \(list\) starts at 4 s, which is not after scene 2 \(5 s\)/);
  assert.throws(() => formatStory({ format: talkFormat(), content: content(), id: 'fx', words: SAY }), /a voice needs its length/);
});

test('arrivals on a spoken word: the slot comes in 0.1 s before its first word is said, inside the scene; unfound words fall back to "after" with a note', () => {
  const c = edit(content(), (x) => { for (const s of x.scenes) delete s.lengthS; x.scenes[0].slots.sub = 'show more'; x.scenes[0].at = 0; x.scenes[1].at = 3; x.scenes[2].at = 6; });
  const { story, notes } = voiced(c);
  assert.equal(sceneBeats(story, 'claim-1')[1].at, 0.9, '"show" is said at 1 s');
  const lost = edit(c, (x) => { x.scenes[0].slots.sub = 'purple monkey'; });
  const out = voiced(lost);
  assert.ok(sceneBeats(out.story, 'claim-1')[1].at > 0);
  assert.ok(out.notes.some((n) => /scene 1 \(claim\), slot sub: "purple" is not said in the scene; it arrives after the headline/.test(n)), out.notes.join('\n'));
  const early = edit(c, (x) => { x.scenes[0].slots.sub = 'say less'; });
  assert.equal(sceneBeats(voiced(early).story, 'claim-1')[1].at, 0.1, 'never negative');
});

test('music with no voice is the film\'s own track; with a voice it lies under it', () => {
  const v = validators().story, music = { track: 'assets/gen/music-fit.wav', bpm: 120, beats: 'assets/gen/music-fit.beats.json' };
  const alone = build({ music }).story;
  assert.ok(v(alone), JSON.stringify(v.errors));
  assert.deepEqual(alone.audio, music);
  const spoken = edit(fixture(), (f) => { f.fits.voice = 'optional'; });
  const both = formatStory({ format: spoken, content: content(), id: 'fx', music, track: 'assets/gen/voice.wav', words: W([['one', 0], ['two', 0.4]]), duration: 10 }).story;
  assert.equal(both.audio.track, 'assets/gen/voice.wav');
  assert.equal(both.audio.music.track, music.track);
});

test('a format that needs a voice, a recording or music refuses a content that has none, and one that takes none refuses it', () => {
  assert.throws(() => formatStory({ format: talkFormat(), content: content(), id: 'fx' }), /format fixture-two-parts needs a voice/);
  const footage = edit(fixture(), (f) => { f.fits.footage = 'required'; });
  assert.throws(() => formatStory({ format: footage, content: content(), id: 'fx' }), /needs a recording/);
  const music = edit(fixture(), (f) => { f.fits.music = 'required'; });
  assert.throws(() => formatStory({ format: music, content: content(), id: 'fx' }), /needs music/);
  assert.throws(() => formatStory({ format: fixture(), content: { ...content(), voice: { track: 'v.wav', words: 'v.json' } }, id: 'fx' }), /takes no voice/);
  assert.throws(() => formatStory({ format: fixture(), content: { ...content(), footage: { video: 'v.mp4', words: 'v.json' } }, id: 'fx' }), /takes no recording/);
});

// ---- a beat grid ----
const grid = (bpm, n = 40, start = 0) => { const gap = 60 / bpm; const beats = Array.from({ length: n }, (_, i) => start + i * gap); return { bpm, usable: true, beats, downbeats: beats.filter((_, i) => i % 4 === 0) }; };
const beatFormat = (cuts) => edit(fixture(), (f) => { f.beat.cuts = cuts; f.parts.claim.lengthS = [2, 5]; f.parts.list.lengthS = [2, 6]; delete f.parts.list.pace; });

test('on a usable grid with beat.cuts bar, every cut moves to the nearest bar line that keeps the scene inside its part\'s range', () => {
  const g = grid(120);   // a beat every 0.5 s, a bar line every 2 s
  const c = edit(content(), (x) => { x.scenes[0].lengthS = 3.3; x.scenes[1].lengthS = 3.9; x.scenes[2].lengthS = 3.0; });
  const { story, notes } = formatStory({ format: beatFormat('bar'), content: c, id: 'fx', grid: g });
  const starts = story.scenes.reduce((a, s) => [...a, Math.round((a.at(-1) + s.duration) * 1000) / 1000], [0]);
  assert.deepEqual(starts.slice(0, 3), [0, 4, 8], notes.join('\n'));
  assert.equal(starts[3], 10.2, 'the total does not move');
  const beat = formatStory({ format: beatFormat('beat'), content: c, id: 'fx', grid: g }).story;
  assert.deepEqual(beat.scenes.map((s) => s.duration), [3.5, 3.5, 3.2]);
});

test('on a grid, a cut that cannot land without breaking its part\'s range stays and is listed; an unusable or missing grid is said', () => {
  const g = grid(120);
  const c = edit(content(), (x) => { x.scenes[0].lengthS = 2.2; x.scenes[1].lengthS = 3.4; x.scenes[2].lengthS = 3.0; });
  const tight = edit(beatFormat('bar'), (f) => { f.parts.claim.lengthS = [2.1, 2.3]; });
  const { story, notes } = formatStory({ format: tight, content: c, id: 'fx', grid: g });
  assert.equal(story.scenes[0].duration, 2.2);
  assert.ok(notes.some((n) => /cut into scene 2 \(list\) could not land on a bar line: the nearest is 0.2 s away and would take scene 1 \(claim\) outside its 2.1 to 2.3 s/.test(n)), notes.join('\n'));
  assert.ok(formatStory({ format: beatFormat('bar'), content: c, id: 'fx', grid: { ...g, usable: false } }).notes.some((n) => /the beat grid is not usable, so no cut is placed on a beat/.test(n)));
  assert.ok(formatStory({ format: beatFormat('bar'), content: c, id: 'fx' }).notes.some((n) => /no beat grid was given, so no cut is placed on a bar line/.test(n)));
  assert.ok(!formatStory({ format: beatFormat('free'), content: c, id: 'fx', grid: g }).notes.some((n) => /grid/.test(n)), 'free cuts need no grid');
});

// ---- the commands ----
test('resolveFormat: a name in styles/formats, or a path', () => {
  assert.match(resolveFormat('plain-talk'), /styles\/formats\/plain-talk\.json$/);
  assert.match(resolveFormat('fixtures/format/format.json'), /fixtures\/format\/format\.json$/);
  assert.throws(() => resolveFormat('nope-nothing'), /format not found: nope-nothing/);
});

test('mm format list names each format with a line and what it fits; show prints the parts in order', () => {
  const list = mm(['format', 'list']);
  assert.equal(list.status, 0, list.out);
  assert.match(list.stdout, /^plain-talk\b.*9x16/m);
  const show = mm(['format', 'show', 'plain-talk']);
  assert.equal(show.status, 0, show.out);
  for (const t of [/plain-talk/, /fits: film .*9x16/, /1\. any of talk, panel, full, film/, /layouts\/talking-full/, /captions: /, /beat: /, /sound: /]) assert.match(show.stdout, t);
  assert.equal(mm(['format', 'show', 'nope']).status, 2);
});

test('mm format lint names the problems of a format and exits 1; a clean one exits 0', () => {
  assert.equal(mm(['format', 'lint', 'plain-talk']).status, 0);
  assert.equal(mm(['format', 'lint', 'fixtures/format/format.json']).status, 0);
  const r = mm(['format', 'lint', 'nope']);
  assert.equal(r.status, 2);
});

// ---- mm reel --format plain-talk: the same scenes as the reel writes without a format ----
import { planScenes, reelStory, sceneOf, GENERATOR } from '../../scripts/lib/reel.mjs';

test('the reel through plain-talk has the same scenes as the reel without a format (ignoring the part), for a plan with every kind of insert and a hook', () => {
  const W2 = (text, at) => ({ text, at, end: Math.round((at + 0.3) * 1000) / 1000 });
  const words = ['every', 'frame', 'comes', 'from', 'time', 'pauses', 'fall', 'away', 'between', 'lines', 'cuts', 'land', 'quietly', 'the', 'voice', 'carries'].map((t, i) => W2(t, Math.round((0.4 + i * 0.4) * 1000) / 1000));
  const plan = { hook: 'Watch this', inserts: [
    { show: 'panel', at: 1, for: 1.5, tile: { text: 'a tile', value: 3 }, headline: 'Three', cut: 'transitions/crossfade' },
    { show: 'full', at: 'between lines', for: 1.5, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'x' }], move: 'moves/push-in', moveParams: { scale: 1.1 } },
    { show: 'film', at: 8.5, for: 1.5, film: 'x.mp4', fit: 'cover' }] };
  const clips = [{ start: 0 }, { start: 90 }, { start: 210 }];
  const planned = planScenes({ plan, words, duration: 11, clips, fps: 30, filmLengths: [undefined, undefined, 5] });
  const reel = { id: 'r1', title: 'Reel', language: 'en', asset: 'talk', duration: 11, platform: 'reels', planned };
  const without = reelStory(reel);
  const { format } = JSON.parse(JSON.stringify({ format: read('styles/formats/plain-talk.json') }));
  const content = { title: 'Reel', language: 'en', footage: { video: 'v.mp4', words: 'w.json' }, scenes: planned.scenes.map((sc) => {
    const { id, layout, cut, frame, move, moveParams, say, beats } = sceneOf(sc, { hook: planned.hook });
    return { part: sc.kind, override: { id, layout, cut, ...(frame ? { frame } : {}), move, ...(moveParams ? { moveParams } : {}), say, beats: beats.filter((b) => b.slot !== 'caption'), startFrame: sc.startFrame } };
  }) };
  const { story } = formatStory({ format, content, words, duration: 11, fps: 30, id: 'r1', platform: 'reels', asset: 'talk', track: 'assets/talk/voice.wav', generator: GENERATOR });
  const bare = (s) => ({ ...s, scenes: s.scenes.map(({ part, ...rest }) => rest) });
  assert.deepEqual(bare(story), without);
  assert.ok(story.scenes.every((s) => s.part), 'and each scene carries its part');
  assert.deepEqual(story.scenes.map((s) => s.part), planned.scenes.map((s) => s.kind));
  assert.ok(validators().story(story));
});

test('mm reel --format refuses a format with no part for the speaker or for an insert of the plan, before anything is read or written', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-reel-format-'));
  try {
    for (const f of ['talk.mp4', 'words.json']) writeFileSync(join(dir, f), '[]');
    writeFileSync(join(dir, 'plan.json'), JSON.stringify({ inserts: [{ show: 'panel', at: 2, for: 2, tile: { text: 'a tile' } }] }));
    const args = ['reel', join(dir, 'talk.mp4'), '--words', join(dir, 'words.json'), '--preset', 'editorial', '--id', `rf-refused-${process.pid}`, '--plan', join(dir, 'plan.json'), '--check'];
    const r = mm([...args, '--format', 'fixtures/format/format.json']);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /--format fixtures\/format\/format\.json has no part named talk, panel/);
    assert.ok(!existsSync(join(ROOT, 'pieces', `rf-refused-${process.pid}`)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---- mm new --format ----
import { newPiece } from '../../scripts/new.mjs';

test('mm new --format copies the format into the piece as format.json and changes nothing in the story; a format that does not lint stops before anything is written', () => {
  const id = `fmt-new-${process.pid}`, dir = join(ROOT, `.tmp-${id}`);
  const plain = join(ROOT, `.tmp-${id}-plain`);
  try {
    newPiece({ kind: 'film', style: 'editorial', id, dir, format: 'fixtures/format/format.json' });
    newPiece({ kind: 'film', style: 'editorial', id: `${id}-plain`, dir: plain });
    assert.deepEqual(read(`.tmp-${id}/format.json`), fixture());
    assert.ok(!existsSync(join(plain, 'format.json')));
    assert.deepEqual({ ...read(`.tmp-${id}/story.json`), id: 'x' }, { ...read(`.tmp-${id}-plain/story.json`), id: 'x' });
    assert.throws(() => newPiece({ kind: 'film', style: 'editorial', id: `${id}-b`, dir: join(ROOT, `.tmp-${id}-b`), format: 'nope-nothing' }), /format not found: nope-nothing/);
    assert.ok(!existsSync(join(ROOT, `.tmp-${id}-b`)));
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(plain, { recursive: true, force: true }); }
});

// ---- the formats that ship ----
import { showsWhole } from '../../scripts/lib/format.mjs';

test('showsWhole: only a format whose every speaker part is a band keeps a wide recording whole', () => {
  assert.equal(showsWhole(read('styles/formats/call-clip.json')), true);
  assert.equal(showsWhole(read('styles/formats/plain-talk.json')), false);
  assert.equal(showsWhole(read('styles/formats/word-cut.json')), false);
});

test('word-cut: grounds swap on every cut, each cut is shorter than the one before, and the story is valid', () => {
  const words = ['Stop', 'writing', 'long', 'slides', 'Say', 'one', 'thing'];
  const scenes = words.map((w, i) => ({ part: i === 0 ? 'open' : i === words.length - 1 ? 'last' : 'word', slots: { headline: w } }));
  const { story } = formatStory({ format: read('styles/formats/word-cut.json'), content: { title: 'Words', language: 'en', scenes }, id: 'wc', fps: 30 });
  assert.equal(validators().story(story), true, JSON.stringify(validators().story.errors));
  const mid = story.scenes.slice(0, -1);
  mid.forEach((s, i) => { if (i) assert.notEqual(s.scheme ?? 'base', mid[i - 1].scheme ?? 'base', `scene ${i + 1} keeps the ground of the one before`); });
  const lens = story.scenes.slice(1, -1).map((s) => s.duration);
  lens.forEach((d, i) => { if (i) assert.ok(d <= lens[i - 1], `cut ${i + 1} is longer than the one before`); });
});

// ---- a part's frame keyed by shape (talk-pitch) ----
import { frameIn, frameText, isShaped } from '../../scripts/lib/format.mjs';

const SHAPED = { '16x9': 'side', '9x16': { mode: 'bottom', size: 0.6 } };
const shapedFormat = (formats = ['16x9', '9x16']) => edit(fixture(), (f) => { f.fits.formats = formats; f.parts.claim.frame = SHAPED; });

test('a part\'s frame keyed by shape: frameIn, isShaped and frameText read it, and a speaker frame object is not mistaken for one', () => {
  assert.equal(isShaped(SHAPED), true);
  assert.equal(isShaped({ mode: 'side', side: 'left' }), false);
  assert.equal(isShaped('side'), false);
  assert.equal(frameIn(SHAPED, '16x9'), 'side');
  assert.deepEqual(frameIn(SHAPED, '9x16'), { mode: 'bottom', size: 0.6 });
  assert.equal(frameIn(SHAPED, '1x1'), undefined);
  assert.equal(frameIn('hero', '9x16'), 'hero');
  assert.equal(frameText(SHAPED), 'side in 16x9, bottom in 9x16');
  assert.equal(frameText({ mode: 'inset', corner: 'tr' }), 'inset');
  assert.equal(frameText('band'), 'band');
});

test('formatStory: the story\'s first format takes `frame`, the others `variants[shape].frame`, and only shapes the story has', () => {
  const s = formatStory({ format: shapedFormat(), content: content(), id: 'fx', fps: 30 }).story.scenes[0];
  assert.equal(s.frame, 'side');
  assert.deepEqual(s.variants, { '9x16': { frame: { mode: 'bottom', size: 0.6 } } });
  const tall = formatStory({ format: shapedFormat(['9x16', '16x9']), content: content(), id: 'fx', fps: 30 }).story.scenes[0];
  assert.deepEqual(tall.frame, { mode: 'bottom', size: 0.6 });
  assert.deepEqual(tall.variants, { '16x9': { frame: 'side' } });
  const one = formatStory({ format: shapedFormat(['16x9']), content: content(), id: 'fx', fps: 30 }).story.scenes[0];
  assert.equal(one.frame, 'side');
  assert.equal(one.variants, undefined, 'a shape the story does not have writes nothing');
  assert.equal(validators().story(formatStory({ format: shapedFormat(), content: content(), id: 'fx', fps: 30 }).story), true);
  const plain = formatStory({ format: edit(fixture(), (f) => { f.parts.claim.frame = 'hero'; }), content: content(), id: 'fx', fps: 30 }).story.scenes[0];
  assert.equal(plain.frame, 'hero');
  assert.equal(plain.variants, undefined, 'one frame for every shape is the scene\'s own, as before');
});

test('lint: a shape that is not one of the four, and a shape outside fits.formats', () => {
  assert.ok(validators().format(shapedFormat()), JSON.stringify(validators().format.errors));
  assert.deepEqual(lint(shapedFormat()), []);
  has(lint(edit(fixture(), (f) => { f.parts.claim.frame = { '2x1': 'side' }; })), /part claim: frame names the shape 2x1, which is not one of/);
  has(lint(edit(fixture(), (f) => { f.parts.claim.frame = { '1x1': 'side' }; })), /part claim: frame names the shape 1x1, which is outside fits\.formats \(16x9, 9x16\)/);
  assert.ok(!validators().format(edit(fixture(), (f) => { f.parts.claim.frame = { '2x1': 'side' }; })), 'the contract refuses it too');
});

test('showsWhole reads every shape of a keyed frame', () => {
  const whole = (frame) => ({ parts: { a: { layout: 'layouts/talking-full', frame } } });
  assert.equal(showsWhole(whole({ '16x9': 'band', '9x16': { mode: 'band', size: 0.5 } })), true);
  assert.equal(showsWhole(whole({ '16x9': 'band', '9x16': 'bottom' })), false);
  assert.equal(showsWhole(read('styles/formats/talk-pitch.json')), false);
});

test('talk-pitch: a sales script laid out wide and tall; side in 16x9 and bottom in 9x16 on every talking-pitch part, the hook alone in hero', () => {
  const f = read('styles/formats/talk-pitch.json');
  assert.deepEqual(lint(f), []);
  assert.deepEqual(f.fits.formats, ['16x9', '9x16']);
  for (const [name, p] of Object.entries(f.parts)) {
    if (name === 'open') { assert.equal(p.frame, 'hero'); continue; }
    assert.equal(p.layout, 'layouts/talking-pitch', name);
    assert.deepEqual(p.frame, { '16x9': 'side', '9x16': 'bottom' }, name);
  }
  const shown = mm(['format', 'show', 'talk-pitch']);
  assert.equal(shown.status, 0);
  assert.match(shown.stdout, /speaker side in 16x9, bottom in 9x16/);
  const words = W([['stop', 0.2], ['losing', 0.6], ['leads', 1.0], ['costs', 3.2], ['forty', 3.6], ['nine', 4.0], ['go', 6.2], ['now', 6.6]]);
  const c = { title: 'Pitch', language: 'en', footage: { video: 'a.mp4', words: 'w.json' }, scenes: [
    { part: 'open', at: 0, slots: { headline: 'Stop losing leads' } },
    { part: 'chips', at: 'costs', slots: { headline: 'Costs forty nine', item: { items: [{ text: 'One', mark: 'tick' }, { text: 'Two', mark: 'cross' }] } } },
    { part: 'price', at: 3.2, slots: { figure: { text: '49', value: 49 } } },
    { part: 'ask', at: 'go', slots: { headline: 'Go now', call: 'Start' } }] };
  const { story } = formatStory({ format: f, content: c, words, duration: 8, id: 'tp', fps: 30, asset: 'talk', track: 'assets/talk/voice.wav' });
  assert.equal(validators().story(story), true, JSON.stringify(validators().story.errors));
  const by = Object.fromEntries(story.scenes.map((s) => [s.part, s]));
  assert.equal(by.open.frame, 'hero');
  assert.equal(by.chips.frame, 'side');
  assert.deepEqual(by.chips.variants, { '9x16': { frame: 'bottom' } });
  assert.deepEqual(by.chips.beats.filter((b) => /^item/.test(b.slot)).map((b) => [b.slot, b.params.mark]), [['item-1', 'tick'], ['item-2', 'cross']]);
  assert.ok(by.chips.beats.some((b) => b.slot === 'caption' && b.fx === 'text/caption-karaoke'), 'the caption is on the spoken words');
  assert.equal(by.open.beat, 'hook');
  assert.equal(by.price.beat, 'payoff');
  assert.equal(by.ask.beat, 'action');
});
