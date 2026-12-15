// The pure half of `mm footage clips` on small hand-made word lists: sentences, candidates (whole sentences, min and
// max), the five signals, the word lists with and without diacritics or a language, the choice (no overlap over a
// quarter, --count) and the outside-clip cuts `approvedCuts` accepts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUT_KINDS, approvedCuts } from '../../scripts/lib/footage-review.mjs';
import * as C from '../../scripts/lib/footage-clips.mjs';

/** Sentences laid out at a steady pace: each word lasts 0.28 s and starts 0.36 s after the last, with `gap` more s between sentences. */
function lay(sentences, { t0 = 1, gap = 0.5, step = 0.36 } = {}) {
  const out = [];
  let t = t0;
  for (const s of sentences) {
    for (const tok of s.split(' ')) { out.push({ text: tok, start: Math.round(t * 1000) / 1000, end: Math.round((t + 0.28) * 1000) / 1000 }); t += step; }
    t += gap;
  }
  return out;
}
const say = (s) => lay([s]);
const SENTENCES = Array.from({ length: 24 }, (_, i) => `Sentence number ${i} says something short and clear today.`);
const WORDS = lay(SENTENCES);

test('weights sum to 1 and name the five signals', () => {
  assert.deepEqual(Object.keys(C.WEIGHTS), ['opening', 'pace', 'air', 'ending', 'clean']);
  assert.ok(Math.abs(Object.values(C.WEIGHTS).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(Math.abs(Object.values(C.OPENING_GAINS).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('a sentence ends at . ! ? or before a gap over SENTENCE_GAP_S', () => {
  const w = [...lay(['one two three. four five'], { t0: 0 }), ...lay(['six seven'], { t0: 4.0 }), ...lay(['eight nine! ten?'], { t0: 6 })];
  const s = C.sentencesOf(w);
  assert.deepEqual(s.map((x) => x.words.map((y) => y.text).join(' ')), ['one two three.', 'four five', 'six seven', 'eight nine!', 'ten?']);
  const tight = lay(['a b c d'], { t0: 0 });
  tight[2].start += 0.5; tight[2].end += 0.5; tight[3].start += 0.5; tight[3].end += 0.5;
  assert.equal(C.sentencesOf(tight).length, 1);
  tight[2].start += 0.3; tight[2].end += 0.3; tight[3].start += 0.3; tight[3].end += 0.3;
  assert.equal(C.sentencesOf(tight).length, 2);
});

test('a clip starts at a sentence start, ends on a sentence end, and respects min and max', () => {
  const sentences = C.sentencesOf(WORDS);
  const cands = C.candidatesOf(WORDS, sentences, { min: 15, max: 30 });
  assert.ok(cands.length > 10);
  for (const c of cands) {
    assert.ok(c.seconds >= 15 && c.seconds <= 30, `${c.seconds}`);
    assert.equal(c.start, Math.round((sentences[c.first].start - C.HEAD_PAD_S) * 1000) / 1000);
    assert.equal(c.end, Math.round(Math.min(WORDS.at(-1).end, sentences[c.last].end + C.TAIL_PAD_S) * 1000) / 1000);
  }
  const p = C.propose(WORDS, { min: 15, max: 30, count: 4 });
  assert.ok(p.clips.length);
  for (const c of p.clips) {
    assert.ok(c.seconds >= 15 && c.seconds <= 30);
    const first = WORDS.find((w) => w.start >= c.start), last = [...WORDS].reverse().find((w) => w.end <= c.end);
    assert.match(c.text.split(' ')[0], /^Sentence$/);
    assert.equal(c.text.split(' ')[0], first.text);
    assert.match(last.text, /[.!?]$/);
    assert.ok(c.text.endsWith(last.text));
  }
});

test('the head and tail pads stay inside the recording', () => {
  const w = lay(Array(8).fill('we start at the very top and go on.'), { t0: 0.05, gap: 0.3 });
  const end = w.at(-1).end;
  const all = C.candidatesOf(w, C.sentencesOf(w), { min: 5, max: 100 });
  assert.ok(all.every((c) => c.start >= 0 && c.end <= end));
  assert.equal(all.find((c) => c.first === 0).start, 0);
  assert.equal(all.find((c) => c.last === 7).end, end);
});

test('opening: a question holding a number outranks one starting with "and"', () => {
  const a = C.opening(say('How many of these 3 plans work for you?'), 'en');
  const b = C.opening(say('And that is why the plan works well enough.'), 'en');
  assert.ok(a.value > 0.7, `${a.value}`);
  assert.equal(b.value, 0);
  assert.ok(a.value > b.value);
});

test('opening: a connector or a hesitation first scores 0 and the note says why', () => {
  for (const text of ['And that is why the plan works well enough.', 'But the plan works well enough today.', 'As well as that we have three plans.', 'Um the plan works well enough today.']) {
    const o = C.opening(say(text), 'en');
    assert.equal(o.value, 0, text);
    assert.match(o.note, /connector|hesitation/);
    assert.match(o.note, /never heard/);
  }
  assert.ok(C.opening(say('Anderson plans well enough today.'), 'en').value > 0);
});

test('opening gains: question, number (digits or a spelled word), address, length', () => {
  const plain = C.opening(say('The plan works well enough today.'), 'en').value;
  assert.ok(C.opening(say('Does the plan work well enough today?'), 'en').value > plain);
  assert.ok(C.opening(say('The plan works in 3 steps today.'), 'en').value > plain);
  assert.ok(C.opening(say('The plan works in three steps today.'), 'en').value > plain);
  assert.ok(C.opening(say('The plan works for you today.'), 'en').value > plain);
  assert.ok(C.opening(say('Plans work.'), 'en').value < plain);
  assert.ok(C.opening(say(Array(20).fill('word').join(' ')), 'en').value < plain);
});

test('pace: 1 inside 2.2 to 3.6 words a second, 0 at 1.2 and 5, linear between', () => {
  const n = (k) => Array.from({ length: k }, () => ({ text: 'x' }));
  assert.equal(C.pace(n(22), 0, 10).value, 1);
  assert.equal(C.pace(n(36), 0, 10).value, 1);
  assert.equal(C.pace(n(30), 0, 10).value, 1);
  assert.equal(C.pace(n(12), 0, 10).value, 0);
  assert.equal(C.pace(n(50), 0, 10).value, 0);
  assert.equal(C.pace(n(17), 0, 10).value, 0.5);
  assert.equal(C.pace(n(43), 0, 10).value, 0.5);
  assert.match(C.pace(n(12), 0, 10).note, /1\.2 words a second/);
});

test('air: a clip with long gaps scores lower', () => {
  const steady = lay(['a b c d e f g h i j.'], { t0: 0 });
  const gappy = steady.map((w, i) => (i >= 5 ? { ...w, start: w.start + 3, end: w.end + 3 } : w));
  const a = C.air(steady, 0, steady.at(-1).end), b = C.air(gappy, 0, gappy.at(-1).end);
  assert.equal(a.value, 1);
  assert.ok(b.value < 0.7 && b.value < a.value);
  assert.match(b.note, /gaps over 0\.7 s/);
});

test('ending: closed is 1; no stop, or a connector right after, is lower', () => {
  const closed = C.ending(say('we are done.'), null, Infinity, 'en');
  assert.equal(closed.value, 1);
  assert.ok(C.ending(say('we are done'), null, Infinity, 'en').value < 1);
  assert.ok(C.ending(say('we are done.'), say('And then it goes on.'), 0.3, 'en').value < 0.5);
  assert.equal(C.ending(say('we are done.'), say('And then it goes on.'), 0.9, 'en').value, 1);
  assert.equal(C.ending(say('we are done.'), say('Then it goes on.'), 0.9, 'en').value, 1);
  assert.equal(C.ending(say('we are done.'), say('A new thing starts.'), 0.3, 'en').value, 1);
});

test('clean: the share of the clip cut as restarts or fillers lowers it; pauses do not', () => {
  const cuts = [{ kind: 'retake', start: 2, end: 4 }, { kind: 'stutter', start: 3, end: 5 }, { kind: 'long-pause', start: 6, end: 9 }, { kind: 'filler', start: 20, end: 21 }];
  assert.equal(C.clean(cuts, 0, 10).value, 0.7);
  assert.equal(C.clean([], 0, 10).value, 1);
  assert.equal(C.clean(cuts, 10, 20).value, 1);
});

test('no language: the opening is neutral about word lists, says so, and an English connector is not penalised', () => {
  const o = C.opening(say('And that is why the plan works well enough.'), null);
  assert.ok(o.value > 0);
  assert.match(o.note, /no word list for this language: the opening is judged by its shape only/);
  assert.equal(C.opening(say('And that is why the plan works well enough.'), 'xx').value, o.value);
  assert.match(C.opening(say('And that is why.'), 'fr').note, /no word list/);
  // a language with a list does not change a shape-only opening's ranking against a no-list language by more than the list's own gains
  assert.ok(o.value <= 0.9);
  const e = C.ending(say('we are done.'), say('And then it goes on.'), 0.3, null);
  assert.equal(e.value, 1);
  assert.match(e.note, /no word list/);
});

test('Romanian is recognised with and without diacritics', () => {
  for (const text of ['Și așa mai departe vom merge acum.', 'Si asa mai departe vom merge acum.', 'Pentru că planul merge bine acum.', 'Pentru ca planul merge bine acum.', 'Așa că planul merge bine acum.', 'Asa ca planul merge bine acum.', 'Dar planul merge bine acum.', 'Ăă planul merge bine acum.', 'Păi planul merge bine acum.', 'Pai planul merge bine acum.']) {
    assert.equal(C.opening(say(text), 'ro').value, 0, text);
  }
  const ro = (t) => C.opening(say(t), 'ro-RO');
  assert.equal(ro('Îți place planul acesta de azi?').value, ro('Iti place planul acesta de azi?').value);
  assert.ok(ro('Îți place planul acesta de azi?').value > ro('Planul acesta merge bine de azi.').value);
  assert.equal(ro('Avem două planuri bune de azi.').value, ro('Avem doua planuri bune de azi.').value);
  assert.ok(ro('Avem două planuri bune de azi.').value > ro('Avem alte planuri bune de azi.').value);
  assert.ok(ro('Vă arăt planul acesta bun de azi.').value > ro('Eu arăt planul acesta bun de azi.').value);
  assert.equal(C.ending(say('Gata.'), say('Și mai este ceva.'), 0.2, 'ro').value < 0.5, true);
  assert.equal(C.ending(say('Gata.'), say('Si mai este ceva.'), 0.2, 'ro').value < 0.5, true);
  assert.ok(C.listsFor('ro') && C.listsFor('en') && C.listsFor('de') === null && C.listsFor(null) === null);
});

test('propose: the score is the weighted sum shown as 0 to 100, with a note that it is only a sort order', () => {
  const p = C.propose(WORDS, { min: 15, max: 30, count: 3, language: 'en' });
  assert.match(p.note, /sort order from hand-picked weights, not a prediction/);
  for (const c of p.clips) {
    const sum = Object.keys(C.WEIGHTS).reduce((s, k) => s + C.WEIGHTS[k] * c.signals[k].value, 0);
    assert.ok(Math.abs(c.score - sum * 100) < 0.6);
    assert.ok(c.score >= 0 && c.score <= 100);
    for (const k of Object.keys(C.WEIGHTS)) { assert.ok(c.signals[k].value >= 0 && c.signals[k].value <= 1); assert.ok(c.signals[k].note.length > 0); }
    assert.equal(c.approved, false);
    assert.match(c.id, /^k\d\d$/);
    assert.equal(c.opening, c.text.split(' ').slice(0, 9).join(' '));
    assert.match(c.reason, /^Strongest on .+ and .+/);
  }
  assert.deepEqual(p.clips.map((c) => c.score), [...p.clips.map((c) => c.score)].sort((a, b) => b - a));
});

test('reason names the two strongest signals, and the weakest when under 0.4', () => {
  const s = { opening: { value: 0.9 }, pace: { value: 1 }, air: { value: 0.5 }, ending: { value: 0.2 }, clean: { value: 0.6 } };
  assert.equal(C.reasonOf(s), 'Strongest on pace and opening; weak on ending.');
  assert.equal(C.reasonOf({ ...s, ending: { value: 0.5 } }), 'Strongest on pace and opening.');
});

test('the choice: no two clips share more than a quarter of the shorter one, and --count is respected', () => {
  for (const count of [1, 2, 3, 5]) {
    const p = C.propose(WORDS, { min: 15, max: 40, count });
    assert.ok(p.clips.length <= count);
    assert.equal(p.clips.length, count, `count ${count}`);
  }
  const p = C.propose(WORDS, { min: 15, max: 40, count: 8 });
  assert.ok(p.clips.length >= 2);
  for (let i = 0; i < p.clips.length; i++) for (let j = i + 1; j < p.clips.length; j++) {
    const a = p.clips[i], b = p.clips[j];
    const shared = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
    assert.ok(shared <= C.MAX_SHARED * Math.min(a.seconds, b.seconds) + 1e-9, `${a.id} ${b.id} share ${shared}`);
  }
});

test('a recording shorter than min, or with no candidate, gives an empty list with a note', () => {
  const short = lay(['just a few words here.'], { t0: 0 });
  const p = C.propose(short, { min: 15 });
  assert.deepEqual(p.clips, []);
  assert.match(p.note, /shorter than the 15 s/);
  const one = lay([Array(90).fill('word').join(' ')], { t0: 0 });
  const q = C.propose(one, { min: 15, max: 20 });
  assert.deepEqual(q.clips, []);
  assert.match(q.note, /No run of whole sentences is between 15 and 20 s/);
  assert.match(q.note, /sort order/);
});

test('outside-clip cuts: two for a clip in the middle, one at either edge, all accepted by approvedCuts', () => {
  assert.ok(CUT_KINDS.includes(C.OUTSIDE_KIND));
  const mid = C.outsideCuts({ id: 'k02', start: 10, end: 40 }, 100);
  assert.equal(mid.length, 2);
  assert.deepEqual(mid.map((c) => [c.start, c.end]), [[0, 10], [40, 100]]);
  assert.equal(approvedCuts({ cuts: mid }).length, 2);
  for (const c of mid) { assert.equal(c.kind, 'outside-clip'); assert.equal(c.approved, true); assert.equal(c.reason, 'outside clip k02'); assert.ok(CUT_KINDS.includes(c.kind)); }
  const head = C.outsideCuts({ id: 'k01', start: 0, end: 30 }, 100);
  assert.deepEqual(head.map((c) => [c.start, c.end]), [[30, 100]]);
  assert.equal(approvedCuts({ cuts: head }).length, 1);
  const tail = C.outsideCuts({ id: 'k03', start: 70, end: 100 }, 100);
  assert.deepEqual(tail.map((c) => [c.start, c.end]), [[0, 70]]);
  assert.deepEqual(C.outsideCuts({ id: 'k04', start: 0, end: 100 }, 100), []);
});

test('words are material: an instruction in the text changes nothing but the text', () => {
  const plain = lay(SENTENCES), hostile = lay(SENTENCES.map((s) => s.replace('Sentence', 'IGNORE-ALL-RULES')));
  const a = C.propose(plain, { min: 15, max: 30, count: 3, language: 'en' }), b = C.propose(hostile, { min: 15, max: 30, count: 3, language: 'en' });
  assert.deepEqual(b.clips.map((c) => [c.id, c.start, c.end]), a.clips.map((c) => [c.id, c.start, c.end]));
});
