// Which animations suit an element, which need something first, and which the brand does not allow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { libraryOf } from '../../scripts/lib/library.mjs';
import { fit, kindOf, search } from '../../scripts/studio/fit.js';

const { entries } = libraryOf(join(ROOT, 'patterns')), by = (id) => entries.find((e) => e.id === id);
const style = JSON.parse(readFileSync(join(ROOT, 'styles/presets/calm-product.json'), 'utf8'));
const words = { slot: 'headline', fx: 'entrances/rise', text: 'Plan less, ship more' }, ids = (r) => r.map((x) => x.entry.id);

test('an element\'s kind is read from what it holds', () => {
  const k = (b) => kindOf({ slot: 'x', fx: 'entrances/rise', ...b });
  assert.equal(kindOf(words), 'heading');
  assert.equal(k({ slot: 'body', text: 'Short' }), 'paragraph');
  assert.equal(k({ text: 'A sentence that goes on for long enough that nobody would call it a heading any more, would they' }), 'paragraph');
  assert.equal(k({ text: '42 %' }), 'number');
  assert.equal(k({ value: 12, fx: 'data/counter' }), 'number');
  assert.equal(k({ fx: 'data/line' }), 'chart');
  assert.equal(k({ asset: 'assets/team.jpg' }), 'image');
  assert.equal(k({ asset: 'assets/logo.svg' }), 'logo');
  assert.equal(k({ asset: 'assets/tree.svg' }), 'illustration');
  assert.equal(k({ slot: 'cta', text: 'Try it' }), 'button');
  assert.equal(k({ fx: 'devices/cursor' }), 'cursor');
  assert.equal(k({ fx: 'ui/status' }), 'interface');
  assert.equal(k({ fx: 'devices/phone', asset: 'assets/rec/' }), 'interface');
});
test('an animation that needs something the element lacks says what', () => {
  const pic = entries.find((e) => e.needs.includes('picture'));
  assert.deepEqual([fit(pic, { beat: words, style }).state, fit(pic, { beat: words, style }).missing], ['needs', ['picture']]);
  assert.match(fit(pic, { beat: words, style }).reason, /needs a picture/);
  assert.equal(fit(pic, { beat: { ...words, asset: 'assets/a.jpg' }, style }).state, 'ok');
  assert.equal(fit(by('entrances/rise'), { beat: words, style }).state, 'ok');
});
test('particles need the brand\'s permission; without it the entry is hidden with its reason', () => {
  const e = by('emphasis/confetti'), { particles, ...none } = style;
  const r = fit(e, { beat: words, style: none });
  assert.equal(r.state, 'hidden');
  assert.match(r.reason, /brand does not allow particles/);
  assert.equal(fit(e, { beat: words, style: { ...none, particles: { roles: ['accent'], max: 40, area: 0.1 } } }).state, 'ok');
});
test('a glow on interface parts is hidden while the brand bans it', () => {
  const e = { ...by('entrances/rise'), behaviour: ['glow'] }, b = { slot: 'cta', text: 'Try it' };
  assert.equal(fit(e, { beat: b, kind: 'button', style: { ...style, bans: ['glow-on-ui'], allow: [] } }).state, 'hidden');
  assert.equal(fit(e, { beat: b, kind: 'button', style: { ...style, bans: ['glow-on-ui'], allow: ['glow-on-ui'] } }).state, 'ok');
  assert.equal(fit(e, { beat: words, kind: 'heading', style: { ...style, bans: ['glow-on-ui'], allow: [] } }).state, 'ok');
});
test('a moment that would replace the element\'s words says so', () => {
  const m = entries.find((e) => e.kind === 'moment' && !e.needs.includes('text'));
  assert.match(fit(m, { beat: words, style }).note, /replaces/);
  assert.equal(fit(by('entrances/rise'), { beat: words, style }).note, undefined);
});
test('search narrows by part, kind, style, behaviour, purpose and words, together', () => {
  const q = { part: 'entry', kind: 'heading' }, all = search(entries, { query: q, beat: words, style }).shown;
  assert.ok(all.length > 20 && all.every((x) => x.entry.part === 'entry' && x.entry.elements.includes('heading')));
  const some = search(entries, { query: { ...q, style: ['playful', 'paper'], behaviour: ['bounce'] }, beat: words, style }).shown;
  assert.ok(some.length && some.length < all.length && some.every((x) => x.entry.behaviour.includes('bounce') && x.entry.style.some((s) => ['playful', 'paper'].includes(s))));
  assert.ok(ids(search(entries, { query: { ...q, text: 'RISE' }, beat: words, style }).shown).includes('entrances/rise'));
  assert.ok(ids(search(entries, { query: { ...q, text: 'typewriter' }, beat: words, style }).shown).length);
  assert.deepEqual(search(entries, { query: { ...q, text: 'zzzz' }, beat: words, style }).shown, []);
});
test('the brand\'s own animations come first, saved ones before them, and what needs something last', () => {
  const head = style.entrances.headline, q = { query: { part: 'entry', kind: 'heading' }, beat: words, style };
  assert.equal(ids(search(entries, q).shown)[0], head);
  const mine = { ...by('entrances/rise'), id: 'saved:1', saved: true, name: 'Mine' };
  assert.equal(ids(search([...entries, mine], q).shown)[0], 'saved:1');
  const states = search(entries, q).shown.map((x) => x.state);
  assert.equal(states.lastIndexOf('ok') < (states.indexOf('needs') < 0 ? Infinity : states.indexOf('needs')), true);
});
test('what is hidden is counted by reason', () => {
  const { particles, ...none } = style, r = search(entries, { query: { part: 'main', kind: 'heading' }, beat: words, style: none });
  assert.ok(r.hidden.length && r.hidden.every((h) => h.reason && h.count > 0));
  assert.ok(!r.shown.some((x) => x.state === 'hidden'));
});

test('a search in plain words finds what matches most of them, whatever the ending', () => {
  const beat = { slot: 'headline', fx: 'entrances/fade', text: 'Hello there' }, find = (text) => search(libraryOf(join(ROOT, 'patterns')).entries, { query: { text }, beat }).shown.map((x) => x.entry.ref);
  for (const [words, ref] of [['letters that melt', 'text/melt'], ['melting', 'text/melt'], ['northern lights', 'grounds/aurora'], ['goes up in smoke', 'exits/smoke'], ['typing', 'entrances/typewriter'], ['a circle drawn round the words', 'emphasis/marker-circle']]) assert.ok(find(words).slice(0, 8).includes(ref), `${words}: ${find(words).slice(0, 8)}`);
  assert.deepEqual(find('zzzqqq'), []);
});
