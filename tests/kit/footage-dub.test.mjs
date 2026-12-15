// The pure half of `mm footage dub` on hand-made numbers: the lines a word list gives, how one new line is fitted
// into its slot (speed, borrowed pause, trim), the plan over several lines, and a line's words on the dub's clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAP_KEEP_S, LABELS, SPEED_MAX, SPEED_MIN, fitLine, lineWords, linesOf, planDub } from '../../scripts/lib/footage-dub.mjs';

const W = (...rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const WORDS = W(['so', 1], ['we', 1.4], ['start', 1.8], ['here.', 2.2], ['then', 4], ['the', 4.4], ['plan', 4.8], ['is', 5.2], ['simple.', 5.6]);

test('lines: one per sentence, with its times, its text, an empty say and a numbered file', () => {
  const lines = linesOf(WORDS);
  assert.deepEqual(lines, [
    { id: 1, start: 1, end: 2.5, text: 'so we start here.', say: '', file: 'lines/01.wav' },
    { id: 2, start: 4, end: 5.9, text: 'then the plan is simple.', say: '', file: 'lines/02.wav' },
  ]);
});

test('a line as long as its slot, or within 3 % of it, is left as spoken', () => {
  assert.deepEqual(fitLine({ durS: 2, slotS: 2, gapS: 1 }), { speed: 1, lengthS: 2, borrowS: 0, trimS: 0 });
  assert.equal(fitLine({ durS: 2.04, slotS: 2, gapS: 0 }).speed, 1);
  assert.equal(fitLine({ durS: 1.96, slotS: 2, gapS: 0 }).speed, 1);
});

test('a longer line is played faster, a shorter one slower, and then fills its slot', () => {
  assert.deepEqual(fitLine({ durS: 3, slotS: 2, gapS: 1 }), { speed: 1.5, lengthS: 2, borrowS: 0, trimS: 0 });
  assert.deepEqual(fitLine({ durS: 1.8, slotS: 2, gapS: 1 }), { speed: 0.9, lengthS: 2, borrowS: 0, trimS: 0 });
});

test('the speed stops at its limits: a short line then ends early, a long one borrows the pause after it', () => {
  const short = fitLine({ durS: 1, slotS: 2, gapS: 1 });
  assert.equal(short.speed, SPEED_MIN);
  assert.equal(short.lengthS, 1.25);
  const long = fitLine({ durS: 4, slotS: 2, gapS: 1 });
  assert.equal(long.speed, SPEED_MAX);
  assert.deepEqual([long.lengthS, long.borrowS, long.trimS], [2.5, 0.5, 0]);
});

test('a borrowing line leaves 0.05 s of the pause, and what is still too long is trimmed', () => {
  const f = fitLine({ durS: 4.8, slotS: 2, gapS: 0.45 });   // 3 s at 1.6: 1 s over, 0.4 s to borrow
  assert.equal(f.borrowS, 0.45 - GAP_KEEP_S);
  assert.equal(f.trimS, 0.6);
  assert.equal(f.lengthS, 2.4);
  assert.equal(fitLine({ durS: 4, slotS: 2, gapS: 0.03 }).borrowS, 0, 'a pause under 0.05 s lends nothing');
});

test('a line needs a length and a slot', () => {
  assert.throws(() => fitLine({ durS: 0, slotS: 2 }), /above 0 s/);
  assert.throws(() => fitLine({ durS: 1, slotS: 0 }), /above 0 s/);
});

test('the plan: each line\'s pause runs to the next line, the last one\'s to the end of the recording', () => {
  const plan = planDub(linesOf(WORDS), [1.5, 3.8], 6.4);
  assert.deepEqual(plan.map((p) => [p.id, p.start, p.slotS, p.gapS]), [[1, 1, 1.5, 1.5], [2, 4, 1.9, 0.5]]);
  assert.equal(plan[0].speed, 1);
  assert.deepEqual([plan[1].speed, plan[1].borrowS, plan[1].trimS], [1.6, 0.45, 0.025]);
});

test('a line\'s words move onto the dub\'s clock: after the cut head, at the line\'s speed, from the line\'s start', () => {
  const own = W(['then', 0.2, 0.4], ['simple.', 1.2, 0.8], ['lost', 3.4, 0.2]);
  const out = lineWords(own, { headS: 0.2, speed: 2, at: 4, lengthS: 1 });
  assert.deepEqual(out, [{ text: 'then', start: 4, end: 4.2 }, { text: 'simple.', start: 4.5, end: 4.9 }]);
});

test('the label is in the file name: a synthetic voice and a recorded one say so differently', () => {
  assert.deepEqual(LABELS.synthetic, { tag: 'ai-dubbed', label: 'AI dubbed' });
  assert.deepEqual(LABELS.recorded, { tag: 'dubbed', label: 'Dubbed' });
});
