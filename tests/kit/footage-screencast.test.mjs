// `mm footage review --screencast` on small hand-made word lists: a spoken remark about the recording cuts
// itself and the attempt before it, a long silence is asked about and not cut, a retake is a judgement call,
// and `keptScript` runs what stays together as text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../scripts/lib/footage-review.mjs';

/** Words from `text` split on spaces, from t0, each `dur` s long with `gap` s between. */
function say(text, t0, { dur = 0.3, gap = 0.1 } = {}) {
  return text.split(' ').map((t, i) => ({ text: t, start: Math.round((t0 + i * (dur + gap)) * 1000) / 1000, end: Math.round((t0 + i * (dur + gap) + dur) * 1000) / 1000 }));
}
const SCRATCH = [...say('so I open the settings', 1), ...say('scratch that', 4.5), ...say('first I open the settings page and click save', 7)];

test('a remark and the attempt it refers to are one spoken-edit cut, with a judgement', () => {
  const r = R.review(SCRATCH, { screencast: true });
  const c = r.cuts.find((x) => x.kind === 'spoken-edit');
  assert.ok(c, 'a spoken-edit cut');
  assert.equal(c.start, 1);
  assert.equal(c.end, 5.2, 'to the last word of the remark');
  assert.equal(c.confidence, 0.7);
  assert.equal(c.judgement, 'which attempt the remark refers to');
  assert.deepEqual(c.words, ['so', 'I', 'open', 'the', 'settings', 'scratch', 'that']);
  assert.match(c.reason, /says "scratch that": the remark and the attempt before it \(from 1 s\) go/);
  assert.ok(R.CUT_KINDS.includes('spoken-edit'));
  assert.equal(r.params.screencast, true);
  assert.deepEqual(r.ask, []);
});

test('a remark inside its attempt\'s segment ends that segment; a remark that opens one refers to the one before', () => {
  const same = R.review([...say('so I open the settings scratch that', 1), ...say('first I open the settings page', 6)], { screencast: true });
  assert.equal(same.cuts.find((x) => x.kind === 'spoken-edit').start, 1);
  const before = R.review([...say('so I open the settings', 1), ...say('scratch that and again', 4.5), ...say('first we go to the page', 8)], { screencast: true });
  const c = before.cuts.find((x) => x.kind === 'spoken-edit');
  assert.equal(c.start, 1);
  assert.equal(c.end, 5.2, 'the cut stops at the remark, not at the end of its segment');
});

test('without screencast: no spoken-edit cut, no ask, no params.screencast, and the same output as before', () => {
  const r = R.review(SCRATCH);
  assert.ok(!r.cuts.some((x) => x.kind === 'spoken-edit'));
  assert.ok(!('ask' in r));
  assert.deepEqual(r.params, { maxPause: 0.5 });
  assert.ok(r.cuts.every((c) => !('judgement' in c)));
});

test('a silence over 5 s is asked about, not cut; one of 3 s is still a long-pause cut', () => {
  const long = R.review([...say('now it loads', 1), ...say('and here is the result', 8.2)], { screencast: true });
  assert.ok(!long.cuts.some((c) => c.kind === 'long-pause'));
  assert.equal(long.ask.length, 1);
  const a = long.ask[0];
  assert.equal(a.id, 'a001');
  assert.equal(a.kind, 'long-silence');
  assert.equal(a.start, 2.1);
  assert.equal(a.end, 8.2);
  assert.equal(a.seconds, 6.1);
  assert.equal(a.question, '6.1 s with no word: is this a wait worth showing (a page loading, a result arriving), or dead time to cut?');
  const short = R.review([...say('now it loads', 1), ...say('and here is the result', 5.1)], { screencast: true });
  assert.deepEqual(short.ask, []);
  assert.ok(short.cuts.some((c) => c.kind === 'long-pause'));
  assert.equal(R.SCREENCAST_ASK_S, 5);
  const plain = R.review([...say('now it loads', 1), ...say('and here is the result', 8.2)]);
  assert.ok(plain.cuts.some((c) => c.kind === 'long-pause'), 'without the flag the long pause is cut as before');
});

test('a retake under screencast is a judgement call, in its reason too', () => {
  const words = [...say('so what I want to show you is this feature', 1), ...say('so what I want to show you is this new feature today', 12)];
  const plain = R.review(words).cuts.find((c) => c.kind === 'retake' || c.kind === 'false-start');
  const r = R.review(words, { screencast: true }).cuts.find((c) => c.kind === 'retake' || c.kind === 'false-start');
  assert.ok(plain && r);
  assert.equal(r.judgement, R.SCREENCAST_JUDGEMENT);
  assert.ok(r.reason.endsWith(R.SCREENCAST_JUDGEMENT));
  assert.ok(!('judgement' in plain));
});

test('keptScript joins kept stretches, drops cut words and leads each with its source time', () => {
  const words = [...say('one two three', 1), ...say('four five', 70), ...say('six seven', 80)];
  const cuts = [{ start: 70, end: 70.7 }, { start: 74, end: 79 }];
  assert.equal(R.keptScript(words, cuts), '[0:01] one two three\n\n[1:20] six seven');
  assert.equal(R.keptScript(words, []), '[0:01] one two three four five six seven');
  assert.equal(R.keptScript(words, [{ start: 1.75, end: 69 }]), '[0:01] one two\n\n[1:10] four five six seven');
});

test('every remark is recognised, in any case and with punctuation', () => {
  for (const remark of R.EDIT_REMARKS) {
    const said = remark.replace(/^./, (x) => x.toUpperCase()).split(' ').map((t, i, a) => (i === a.length - 1 ? `${t}.` : t));
    const words = [...say('so I open the settings', 1), ...say(said.join(' '), 4.5), ...say('first I open the settings page', 8)];
    const c = R.review(words, { screencast: true }).cuts.find((x) => x.kind === 'spoken-edit');
    assert.ok(c, remark);
    assert.match(c.reason, new RegExp(`says "${remark}"`));
  }
});

test('the kept-script document lists every judgement and question under To decide', () => {
  const words = [...say('now it loads', 1), ...say('and here is the result', 8.2), ...say('so I open the settings', 14), ...say('scratch that', 17.5), ...say('first I open the page', 20)];
  const doc = R.keptScriptDoc(words, R.review(words, { screencast: true }));
  assert.match(doc, /^# Kept script \(proposed\)\n/);
  assert.match(doc, /\n## To decide\n/);
  assert.match(doc, /- c\d+ at 0:14: which attempt the remark refers to/);
  assert.match(doc, /- a001 at 0:02: 6\.1 s with no word/);
});
