// W-ARC, W-OPEN-LINE and W-RATE (SPEC §7): the story arc of a film whose scenes name their beats, and the first sentence and the pace of its voice.
// Pure: a story, a schedule and a words file are made here; no browser, no piece.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ARC from '../../scripts/check/W-ARC.mjs';
import OPEN from '../../scripts/check/W-OPEN-LINE.mjs';
import RATE from '../../scripts/check/W-RATE.mjs';

/** A film of scenes `[beat, seconds]` (a beat of null names none), with an optional call to action shown in `ctaIn` (a scene index). */
function film(spec, { cta = null, ctaIn = null, kind = 'film' } = {}) {
  const sched = spec.map(([, d], i) => { const start = spec.slice(0, i).reduce((a, [, x]) => a + x, 0); return { start, end: start + d }; });
  const scenes = spec.map(([beat], i) => ({ id: `s${i + 1}`, ...(beat ? { beat } : {}), beats: i === ctaIn ? [{ slot: 'headline', text: cta.text }] : [] }));
  return { dir: '.', story: { kind, scenes, ...(cta ? { cta } : {}) }, schedule: { kind: 'film', duration: sched.at(-1).end, scenes: sched } };
}
const kinds = (v) => (v.evidence.all ?? []).map((f) => f.kind);

test('W-ARC is skipped, with the reason, for a film that names no beat, a deck and a loop', async () => {
  const none = await ARC(film([[null, 10], [null, 20]]));
  assert.equal(none.status, 'SKIP');
  assert.match(none.evidence.reason, /no scene names its story beat/);
  const deck = film([['hook', 10]]);
  deck.schedule.kind = 'deck';
  assert.equal((await ARC(deck)).status, 'SKIP');
  assert.equal((await ARC(film([['hook', 10]], { kind: 'loop' }))).status, 'SKIP');
});

test('a film that follows the map passes; repeated beats and missing middle beats are fine', async () => {
  const v = await ARC(film([['hook', 3], ['stake', 5], ['turn', 6], ['proof', 8], ['payoff', 5], ['action', 3]]));
  assert.equal(v.status, 'PASS', JSON.stringify(v.evidence));
  assert.equal((await ARC(film([['hook', 2], ['hook', 2], ['turn', 8], ['payoff', 6], ['action', 2]]))).status, 'PASS');
});

test('beats out of order warn once, naming the scene and the order', async () => {
  const v = await ARC(film([['hook', 3], ['proof', 8], ['turn', 6], ['payoff', 5], ['action', 3]]));
  assert.equal(v.status, 'WARN');
  assert.deepEqual(kinds(v), ['order']);
  assert.equal(v.evidence.all[0].scene, 's3');
  assert.equal(v.evidence.all[0].instant, 11);
  assert.match(v.evidence.reason, /scene s3 \(turn\) comes after proof \(scene s2\)/);
});

test('the first scene must be the hook when any scene is', async () => {
  const v = await ARC(film([['turn', 5], ['hook', 3], ['payoff', 14], ['action', 3]]));
  assert.ok(kinds(v).includes('hook'), JSON.stringify(v.evidence));
  const one = v.evidence.all.find((f) => f.kind === 'hook');
  assert.equal(one.scene, 's1');
  assert.match(one.map, /puts the hook at 0 to/);
  assert.equal((await ARC(film([[null, 5], ['turn', 20], ['payoff', 5], ['action', 3]]))).status, 'PASS', 'no hook named: nothing to put first');
});

test('a payoff after 85 % of the film warns, with the instant and the window', async () => {
  const v = await ARC(film([['hook', 3], ['turn', 20], ['payoff', 4], ['action', 3]]));   // 30 s: the payoff starts at 23 s, which is fine
  assert.equal(v.status, 'PASS', JSON.stringify(v.evidence));
  const late = await ARC(film([['hook', 3], ['turn', 24], ['payoff', 2], ['action', 1]]));   // 30 s: the payoff starts at 27 s, after 25.5 s
  assert.deepEqual(kinds(late), ['payoff']);
  assert.equal(late.evidence.all[0].instant, 27);
  assert.match(late.evidence.all[0].map, /puts the payoff at 22 to 27 s/);
});

test('a hook that runs on past its window by more than half of it warns', async () => {
  assert.equal((await ARC(film([['hook', 4.5], ['turn', 20], ['payoff', 4], ['action', 1.5]]))).status, 'PASS', 'a 3 s window may run to 4.5 s');
  const v = await ARC(film([['hook', 5], ['turn', 19], ['payoff', 4], ['action', 2]]));
  assert.deepEqual(kinds(v), ['late']);
  assert.equal(v.evidence.all[0].instant, 5);
});

test('a call to action on screen wants the action in the last scene', async () => {
  const cta = { text: 'Try it today', url: 'example.com' };
  const bad = await ARC(film([['hook', 3], ['turn', 20], ['payoff', 4], ['payoff', 3]], { cta, ctaIn: 3 }));
  assert.deepEqual(kinds(bad), ['action']);
  assert.equal(bad.evidence.all[0].scene, 's4');
  assert.equal((await ARC(film([['hook', 3], ['turn', 20], ['payoff', 4], ['action', 3]], { cta, ctaIn: 3 }))).status, 'PASS');
  assert.equal((await ARC(film([['hook', 3], ['turn', 20], ['payoff', 4], ['payoff', 3]], { cta }))).status, 'PASS', 'a cta no scene shows (a title kept as a stand-in) asks nothing');
});

test('several kinds are one finding each, the first named in the reason', async () => {
  const v = await ARC(film([['turn', 5], ['hook', 9], ['payoff', 14], ['action', 2]]));
  assert.ok(new Set(kinds(v)).size === kinds(v).length && kinds(v).length >= 2, kinds(v).join());
  assert.match(v.evidence.reason, /\(\+\d more\)$/);
});

// ---- the words ----
const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
/** A piece folder with a voice and its words: [[text, start, end], ...]; the story names the track. */
function voiced(words, { deck = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mm-words-'));
  dirs.push(dir);
  mkdirSync(join(dir, 'assets'));
  if (words) writeFileSync(join(dir, 'assets/v.words.json'), JSON.stringify(words.map(([text, start, end]) => ({ text, start, end }))));
  return { dir, story: { audio: { track: 'assets/v.wav' }, scenes: [] }, schedule: { kind: deck ? 'deck' : 'film' } };
}
/** `n` words from `start`, `step` apart, each `len` long; a sentence mark on the words at the indices in `ends`. */
const run = (n, { start = 0.2, step = 0.3, len = 0.25, ends = [] } = {}) => Array.from({ length: n }, (_, i) => [`w${i}${ends.includes(i) ? '.' : ''}`, start + i * step, start + i * step + len]);

test('W-OPEN-LINE and W-RATE are skipped, with the reason, without words and for a deck', async () => {
  const none = { dir: '.', story: { scenes: [] }, schedule: { kind: 'film' } };
  for (const R of [OPEN, RATE]) {
    const v = await R(none);
    assert.equal(v.status, 'SKIP');
    assert.match(v.evidence.reason, /no spoken words/);
    assert.equal((await R(voiced(run(10), { deck: true }))).status, 'SKIP');
  }
});

test('W-OPEN-LINE: a first sentence of ten words or fewer, starting by a second, passes', async () => {
  const v = await OPEN(voiced(run(30, { ends: [7, 15, 23] })));
  assert.equal(v.status, 'PASS', JSON.stringify(v.evidence));
  assert.equal(v.evidence.measured.words, 8);
});

test('W-OPEN-LINE: a long first sentence warns, and a pause of 0.6 s ends one', async () => {
  const long = await OPEN(voiced(run(30, { ends: [14] })));
  assert.equal(long.status, 'WARN');
  assert.equal(long.evidence.measured, 15);
  assert.match(long.evidence.reason, /first sentence has 15 words/);
  const words = run(30, { ends: [] }).map(([t, s, e], i) => [t, i >= 8 ? s + 0.5 : s, i >= 8 ? e + 0.5 : e]);   // a gap of 0.55 s before word 8: not a pause yet
  assert.equal((await OPEN(voiced(words))).status, 'PASS', 'one run with no sentence end is not judged for length');
  const paused = run(30, { ends: [] }).map(([t, s, e], i) => [t, i >= 8 ? s + 0.6 : s, i >= 8 ? e + 0.6 : e]);   // 0.3 s step, 0.25 s long: 0.05 + 0.6 s
  assert.equal((await OPEN(voiced(paused))).status, 'PASS');
});

test('W-OPEN-LINE: a first word after a second warns', async () => {
  const v = await OPEN(voiced(run(30, { start: 1.4, ends: [5] })));
  assert.equal(v.status, 'WARN');
  assert.equal(v.evidence.all.length, 1);
  assert.equal(v.evidence.all[0].kind, 'late');
  assert.match(v.evidence.reason, /starts at 1\.4 s/);
});

test('W-RATE: 2 to 4 words a second passes; outside it warns with the measured rate', async () => {
  const ok = await RATE(voiced(run(30, { step: 0.3, len: 0.3 })));
  assert.equal(ok.status, 'PASS', JSON.stringify(ok.evidence));
  const fast = await RATE(voiced(run(40, { step: 0.2, len: 0.2 })));
  assert.equal(fast.status, 'WARN');
  assert.equal(fast.evidence.measured, 5);
  assert.match(fast.evidence.reason, /5 words a second/);
  const slow = await RATE(voiced(run(10, { step: 0.7, len: 0.4 })));
  assert.equal(slow.status, 'WARN');
  assert.ok(slow.evidence.measured < 2);
  assert.equal(slow.evidence.threshold, '2.0 to 4.0 words a second');
});

test('W-OPEN-LINE: words with no sentence end and no pause anywhere are one run, not a first sentence', async () => {
  const { firstSentence } = await import('../../scripts/check/W-OPEN-LINE.mjs');
  const run = Array.from({ length: 20 }, (_, i) => ({ text: `w${i}`, start: i * 0.3, end: i * 0.3 + 0.25 }));
  assert.equal(firstSentence(run).length, run.length);
});
