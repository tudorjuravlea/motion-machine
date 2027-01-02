// A beat's own timing (SPEC §6): main (its start, repeats), exit "reverse", speed and motion. Off until used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { schedule } from '../../runtime/kit/schedule.js';
import { spring } from '../../runtime/kit/springs.js';
import { easeSpecs } from '../../scripts/check/W-EASE.mjs';
import W_EASE from '../../scripts/check/W-EASE.mjs';
import { validators } from '../../scripts/lib/validate.mjs';

const json = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const style = json('styles/presets/calm-product.json'), film = json('fixtures/schedule/named-patterns.film.json');
const one = (beat, { duration = 6, patterns = {} } = {}) => {
  const story = { ...film, scenes: [{ id: 'a', layout: 'layouts/statement', duration, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 1, slot: 'headline', fx: 'entrances/rise', text: 'Hi', ...beat }] }] };
  const s = schedule(story, style, { patterns });
  return { s, it: s.items[0], story };
};
const E = 'emphasis/circumscribe', ms = (x) => Math.round(x * 1000) / 1000;

test('the main movement starts as the entry lands, or later when asked', () => {
  const a = one({ emphasis: E }).it, b = one({ emphasis: E, main: { at: 0.5 } }).it;
  assert.equal(a.emphasis.start, ms(a.start + a.d));
  assert.equal(b.emphasis.start, ms(a.emphasis.start + 0.5));
});
test('a repeat lasts its turns and the rests between them, and the scene rests after the last', () => {
  const d = one({ emphasis: E }).it.emphasis.d, { it, s } = one({ emphasis: E, main: { repeat: 3, restS: 0.2 } });
  assert.deepEqual([it.emphasis.cycle, it.emphasis.d], [{ d, rest: 0.2 }, ms(3 * d + 0.4)]);
  assert.equal(s.rests.at(-1), ms(it.emphasis.start + it.emphasis.d));
});
test('a repeat never starts a turn it cannot finish before the element leaves or the scene ends', () => {
  const d = one({ emphasis: E }).it.emphasis.d;
  const { it } = one({ emphasis: E, out: 4, exit: 'exits/fade-out', main: { repeat: 20 } });
  assert.ok(it.emphasis.start + it.emphasis.d <= 4 && it.emphasis.start + it.emphasis.d + d > 4);
});
test('until-exit fills the time the element stays with whole turns, and the scene rests after the first', () => {
  const d = one({ emphasis: E }).it.emphasis.d;
  for (const [beat, end] of [[{ out: 5 }, 5], [{}, 6]]) {
    const { it, s } = one({ emphasis: E, main: { repeat: 'until-exit', restS: 0.1 }, ...beat });
    assert.ok(it.emphasis.start + it.emphasis.d <= end + 1e-9 && it.emphasis.start + it.emphasis.d + 0.1 + d > end);
    assert.equal(s.rests.at(-1), ms(it.emphasis.start + d));
  }
});
test('leaving backwards mirrors the entry', () => {
  const { it } = one({ out: 4, exit: 'reverse' });
  assert.deepEqual([it.exit.start, it.ret.start, it.ret.d, it.exit.d], [4, 4, it.exit.d, ms(style.motion.exitRatio * it.d)]);
  const c = one({ out: 4, exit: 'reverse', text: 'a|b|c', params: { each: 'line' } }).it;
  assert.equal(c.exit.d, ms(style.motion.exitRatio * c.d), 'a cascade leaves whole, its children in turn');
});
test('speed divides the lengths and the delays, and a spring keeps its overshoot', () => {
  const a = one({ params: { spring: 'ui' }, emphasis: E }).it, b = one({ params: { spring: 'ui' }, emphasis: E, speed: 2 }).it;
  assert.equal(b.d, ms(a.d / 2));
  assert.equal(b.emphasis.d, ms(a.emphasis.d / 2));
  assert.equal(spring.overshoot(b.spring), spring.overshoot(a.spring));
  const each = { text: 'a|b|c', params: { each: 'line', stagger: 0.1 } }, c = one(each).it, f = one({ ...each, speed: 2 }).it;
  assert.deepEqual(f.each.offsets, c.each.offsets.map((o) => ms(o / 2)));
});
test('an element may have its own physics: a spring, a bounce or an easing', () => {
  const s = one({ motion: { spring: { stiffness: 200, damping: 12, mass: 1 } } }).it;
  assert.equal(s.d, ms(spring.settle({ k: 200, c: 12, m: 1 })));
  assert.ok(spring.overshoot(one({ motion: { bounce: 0.5 } }).it.spring) > 0.1);
  const e = one({ motion: { ease: 'back.out' }, params: {} }, { patterns: { 'entrances/rise': { spring: 'ui' } } }).it;
  assert.deepEqual([e.ease, e.spring], ['back.out', null]);
});
test('a length of its own for the accent and the exit, so an element there from the first frame can still leave in motion', () => {
  const { it } = one({ params: { instant: true, exit: { dur: 0.4 }, emphasis: { dur: 0.9 } }, emphasis: E, out: 3, exit: 'exits/fade-out' });
  assert.deepEqual([it.d, it.exit.d, it.emphasis.d], [0, 0.4, 0.9]);
});
test('without any of it an item is what it was', () => {
  const { it } = one({ emphasis: E, out: 3, exit: 'exits/fade-out' });
  for (const k of ['ret', 'ease', 'speed', 'own']) assert.ok(!(k in it), k);
  assert.ok(!('cycle' in it.emphasis));
});
test('the story contract takes them in their ranges and nothing else', () => {
  const { story } = validators(), ok = (b) => story(one(b).story);
  assert.ok(ok({}), JSON.stringify(story.errors));
  for (const b of [{ exit: 'reverse', out: 3 }, { speed: 0.25 }, { speed: 4 }, { main: { repeat: 'until-exit' } }, { main: { at: 1, repeat: 20, restS: 0 } }, { motion: { ease: 'back.out' } }, { motion: { bounce: 0.3 } }, { motion: { spring: { stiffness: 100, damping: 10 } } }]) assert.ok(ok(b), JSON.stringify([b, story.errors]));
  for (const b of [{ speed: 0 }, { speed: 9 }, { main: { repeat: 0 } }, { main: { repeat: 'always' } }, { main: {} }, { motion: {} }, { motion: { ease: 'back.out', bounce: 0.2 } }, { motion: { spring: { stiffness: 100 } } }]) assert.throws(() => { if (!story({ ...film, scenes: [{ ...one({}).story.scenes[0], beats: [{ at: 1, slot: 'headline', fx: 'entrances/rise', text: 'Hi', ...b }] }] })) throw new Error('refused'); }, undefined, JSON.stringify(b));
});
test('leaving the brand\'s motion warns and never fails', async () => {
  const { story } = one({ motion: { ease: 'back.out' } }), r = await W_EASE({ style: { motion: {} }, story });
  assert.equal(r.status, 'WARN');
  assert.match(r.evidence.reason, /not the brand's/);
  assert.ok(easeSpecs({}, story).some((x) => x.spec === 'back.out'));
});
test('a deck plays a repeat inside its press and lets an element leave backwards', () => {
  const d = json('fixtures/schedule/named-patterns.deck.json');
  const story = { ...d, scenes: [{ id: 'a', layout: 'layouts/statement', presses: 2, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 0, step: 1, until: 2, slot: 'headline', fx: 'entrances/rise', text: 'Hi', emphasis: E, exit: 'reverse', main: { repeat: 2 } }] }] };
  const it = schedule(story, style, { patterns: {} }).items[0];
  assert.ok(it.emphasis.cycle && it.emphasis.d === ms(2 * it.emphasis.cycle.d));
  assert.equal(it.exit.d, ms(style.motion.exitRatio * it.d));
});
test('an exit that says its own length keeps it; the beat\'s wins, and the others take the brand\'s', () => {
  const d = (beat) => one(beat, { patterns: { 'exits/smoke': { dur: 1.6 } } }).it.exit.d;
  assert.deepEqual([d({ out: 4, exit: 'exits/smoke' }), d({ out: 4, exit: 'exits/smoke', params: { exit: { dur: 0.5 } } })], [1.6, 0.5]);
  assert.ok(d({ out: 4, exit: 'exits/fade-out' }) < 0.6);
});
test('an accent that no longer fits before the element leaves or the scene ends is left out, with a warning', () => {
  for (const beat of [{ main: { at: 4.5 } }, { main: { at: 10 } }, { main: { at: 2.9, repeat: 3 }, out: 4, exit: 'exits/fade-out' }]) {
    const { it, s } = one({ emphasis: E, ...beat });
    assert.equal(it.emphasis, null, JSON.stringify(beat));
    assert.ok(s.warnings.some((w) => /does not fit/.test(w)), JSON.stringify(s.warnings));
    assert.ok(s.rests.length && s.events.every((e) => e.pattern !== E));
  }
});
test('an easing nobody knows falls back to the brand\'s, and a pattern that keeps its own clock takes none', () => {
  const plain = one({}).it, odd = one({ motion: { ease: 'garbage' } }).it;
  assert.ok(!('ease' in odd));
  assert.deepEqual([odd.d, odd.spring], [plain.d, plain.spring]);
  assert.ok('ease' in one({ motion: { ease: 'enter' } }).it, 'a role of the brand is known');
  assert.ok(!('ease' in one({ motion: { ease: 'back.out' } }, { patterns: { 'entrances/rise': { durationOf: () => 1 } } }).it));
});
test('speed reaches the steps a pattern reads from its own script', () => {
  const patterns = { 'entrances/rise': { durationOf: () => 2, stepsOf: () => [0.4, 1] } }, steps = (b) => one(b, { patterns }).s.events.filter((e) => e.kind === 'step').map((e) => e.t);
  assert.deepEqual([steps({}), steps({ speed: 2 })], [[1.4, 2], [1.2, 1.5]]);
});
