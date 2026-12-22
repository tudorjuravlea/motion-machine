// text/edit-line, the pure half: the line read with its cuts, laid out for every state, the closing up as the sum
// of the steps taken so far (no jump, any order), the bars seeded, and the rest: the clean sentence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, flow, states, placeAt, barHeights, barCount, wordTimes, cutTimes, frame, fitPx, stripBars, stripLayout } from '../../patterns/text/edit-line/pattern.js';

const SRC = 'So {um} we start {we start} now';
const widths = (words) => words.map((w) => w.text.length * 10);
function model(measure = 400, times = null) {
  const { words, cuts } = parseLine(SRC);
  const w = widths(words), laid = states(words, cuts, w, measure, 4, 'start');
  const ts = times ?? wordTimes(words.map((x) => x.text), null, null, 0, 0.5);
  return { words, cuts, widths: w, laid, times: ts, cutAt: cutTimes(words, cuts, ts), closeS: 0.5, bars: w.map((x, i) => barHeights(`${words[i].text}:${i}`, barCount(x, 40))) };
}

test('parseLine: braces mark the cut words, each group its own number', () => {
  const { words, cuts } = parseLine(SRC);
  assert.deepEqual(words.map((w) => w.text), ['So', 'um', 'we', 'start', 'we', 'start', 'now']);
  assert.deepEqual(words.map((w) => w.cut), [-1, 0, -1, -1, 1, 1, -1]);
  assert.equal(cuts, 2);
  assert.deepEqual(parseLine('plain words here'), { words: [{ text: 'plain', cut: -1 }, { text: 'words', cut: -1 }, { text: 'here', cut: -1 }], cuts: 0 });
  assert.equal(parseLine('a {} b').cuts, 0, 'an empty group is no cut');
});

test('flow: words fill a row and wrap; a gone word takes no room; centre puts each row in the middle', () => {
  const f = flow([100, 100, 100], 250, 10, new Set());
  assert.deepEqual(f.pos.map((p) => p.row), [0, 0, 1]);
  assert.equal(f.rows, 2);
  const g = flow([100, 100, 100], 250, 10, new Set([1]));
  assert.deepEqual(g.pos.map((p) => p && p.row), [0, null, 0]);
  assert.equal(g.rows, 1);
  const c = flow([100, 100], 300, 10, new Set(), 'center');
  assert.equal(c.pos[0].x, (300 - 210) / 2);
});

test('states: state j has the first j cuts gone, and the clean line is the last state', () => {
  const m = model();
  assert.equal(m.laid.length, 3);
  assert.notEqual(m.laid[0].pos[1], null);
  assert.equal(m.laid[1].pos[1], null, 'um is gone after the first cut');
  assert.equal(m.laid[2].pos[4], null, 'the second we is gone after the second');
  assert.ok(m.laid[2].rows <= m.laid[0].rows);
});

test('placeAt: nothing closed is state 0, all closed is the last state, and halfway is between, word by word', () => {
  const m = model(), keep = m.words.map((w, i) => (w.cut < 0 ? i : -1)).filter((i) => i >= 0);
  const none = placeAt(m.words, m.laid, [0, 0]), all = placeAt(m.words, m.laid, [1, 1]), half = placeAt(m.words, m.laid, [0.5, 0]);
  for (const i of keep) {
    assert.equal(none.pos[i].x, m.laid[0].pos[i].x);
    assert.equal(all.pos[i].x, m.laid[2].pos[i].x);
  }
  const i = 2;   // the first "we" after the um
  const a = m.laid[0].pos[i].x, b = m.laid[1].pos[i].x;
  assert.ok(Math.abs(half.pos[i].x - (a + b) / 2) < 1e-9);
  assert.equal(all.pos[1].x, m.laid[0].pos[1].x, 'a cut word stays where it was');
});

test('wordTimes: with no voice the words are pace apart', () => {
  const t = wordTimes(['a', 'b', 'c'], null, null, 2, 0.4);
  assert.deepEqual(t.map((x) => x.at), [2, 2.4, 2.8]);
  assert.ok(t.every((x) => x.end > x.at));
});

test('wordTimes: the voice\'s words give each word its moment and its end', () => {
  const words = [['so', 0.2, 0.4], ['um', 0.5, 0.8], ['we', 1, 1.2]].map(([text, at, end]) => ({ text, at, end }));
  const t = wordTimes(['So', 'um', 'we'], { words }, [0, 5], 0);
  assert.deepEqual(t.map((x) => x.at), [0.2, 0.5, 1]);
  assert.equal(t[1].end, 0.8);
});

test('cutTimes: a cut starts as its last word ends and the line closes up after the strike', () => {
  const m = model();
  assert.equal(m.cutAt[0].strike, m.times[1].end);
  assert.equal(m.cutAt[1].strike, m.times[5].end);
  assert.ok(m.cutAt[0].close > m.cutAt[0].strike);
});

test('frame: the same picture whatever order the instants are drawn in', () => {
  const m = model(), at = [3.1, 0.2, 1.6, 4.4, 0.9, 2.5];
  const first = at.map((t) => JSON.stringify(frame(m, t)));
  const again = [...at].reverse().map((t) => JSON.stringify(frame(m, t))).reverse();
  assert.deepEqual(first, again);
});

test('frame: the line closes up without a jump, a word moving a little each frame', () => {
  const m = model(120);   // narrow: the words wrap, so the closing up changes rows
  const t0 = m.cutAt[0].close, dt = 1 / 60;
  let worst = 0;
  for (let t = t0 - 0.2; t < t0 + 1.5; t += dt) {
    const a = frame(m, t), b = frame(m, t + dt);
    for (let i = 0; i < a.words.length; i++) worst = Math.max(worst, Math.abs(b.words[i].x - a.words[i].x) / 100 + Math.abs(b.words[i].row - a.words[i].row));
    assert.ok(Math.abs(b.rows - a.rows) < 0.1);
  }
  assert.ok(worst < 0.2, `the largest step in a frame is ${worst}`);
});

test('frame: at rest the cut words are gone and the sentence is clean and still', () => {
  const m = model(), rest = frame(m, Infinity), later = frame(m, 1e6);
  assert.deepEqual(rest, later);
  assert.equal(rest.clean, 1);
  for (const w of rest.words) {
    assert.equal(w.arrive, 1);
    if (m.words[w.i].cut >= 0) { assert.equal(w.gone, 1); assert.equal(w.strike, 1); assert.equal(w.collapse, 1); } else assert.equal(w.gone, 0);
  }
  assert.equal(rest.rows, m.laid[2].rows);
});

test('frame: a word is struck when it has been said, not before; its bars collapse with the strike', () => {
  const m = model(), um = m.cutAt[0].strike;
  assert.equal(frame(m, um - 0.01).words[1].strike, 0);
  assert.ok(frame(m, um + 0.1).words[1].strike > 0);
  assert.equal(frame(m, um - 0.01).words[1].collapse, 0);
  assert.equal(frame(m, um + 1).words[1].collapse, 1);
});

test('barHeights: seeded by the word and its place, 0 to 1, higher in the middle of the word; barCount follows the width', () => {
  const a = barHeights('um:1', 12), b = barHeights('um:1', 12), c = barHeights('um:2', 12);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.ok(a.every((h) => h >= 0.14 && h <= 1));
  assert.ok(a[6] >= a[0] || a[5] >= a[0]);
  assert.ok(barCount(400, 40) > barCount(100, 40));
  assert.ok(barCount(1, 40) >= 3);
});

test('frame: the first word, said within the first moments of the line, is there from the first frame', () => {
  const m = { ...model(), start: 0 };
  assert.equal(frame(m, 0).words[0].arrive, 1);
  assert.equal(frame(m, 0).words[2].arrive, 0);
  const late = { ...m, times: m.times.map((x) => ({ at: x.at + 2, end: x.end + 2 })) };
  assert.equal(frame(late, 0).words[0].arrive, 0, 'a first word said later arrives on its word');
});

test('fitPx: the largest size whose tallest state fits, and a smaller room gives a smaller size', () => {
  const { words, cuts } = parseLine('So {um} we start {we start} now');
  const w0 = words.map((w) => w.text.length * 20);
  const big = fitPx(words, cuts, w0, 40, 800, 'start', 1500), small = fitPx(words, cuts, w0, 40, 800, 'start', 700);
  assert.ok(big > small);
  assert.deepEqual(big, fitPx(words, cuts, w0, 40, 800, 'start', 1500));
});

test('stripBars: bars across the speech, each in the word said then, cut words marked; stripLayout closes the cut and keeps the width', () => {
  const { words } = parseLine('a {b} c');
  const times = [{ at: 0, end: 0.4 }, { at: 0.5, end: 0.9 }, { at: 1, end: 1.4 }];
  const { bars } = stripBars(words, times, 30);
  assert.equal(bars.length, 30);
  assert.ok(bars.some((b) => b.cut === 0) && bars.some((b) => b.word === -1));
  const open = stripLayout(bars, [0]), shut = stripLayout(bars, [1]);
  assert.ok(shut.total < open.total);
  assert.ok(Math.abs(shut.total * shut.stretch - 30) < 1e-9);
  assert.deepEqual(stripBars(words, times, 30).bars, bars);
});

test('the cut takes at least 0.6 s from its strike to the line closed', () => {
  const { words, cuts } = parseLine('a {b} c');
  const ts = [{ at: 0, end: 0.3 }, { at: 0.4, end: 0.8 }, { at: 1, end: 1.3 }];
  const c = cutTimes(words, cuts, ts)[0];
  assert.ok(c.close + 0.4 - c.strike >= 0.6);
});
