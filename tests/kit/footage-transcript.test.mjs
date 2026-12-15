// The pure half of `mm footage transcript` on small hand-made word lists: the text a person edits, the words
// read back from it, the diff that finds what was deleted (case and punctuation do not count; an added or
// moved word is an error with its line), and the cuts with the kept breath and the lead at their edges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUT_KINDS, KEPT_BREATH_S, MIN_CUT_S, approvedCuts, breathAfter } from '../../scripts/lib/footage-review.mjs';
import { DEFAULTS } from '../../scripts/lib/footage.mjs';
import { TRANSCRIPT_HEADER, TranscriptEditError, cutsFromRuns, deletedRuns, parseTranscript, sourceWords, transcriptText } from '../../scripts/lib/footage-transcript.mjs';

/** Words from a string: each lasts 0.3 s, 0.1 s between them; a `|` starts the next paragraph 1.5 s later. */
function say(text, t0 = 1) {
  const out = [];
  let t = t0;
  for (const tok of text.split(' ')) {
    if (tok === '|') { t += 1.4; continue; }
    out.push({ text: tok, start: Math.round(t * 1000) / 1000, end: Math.round((t + 0.3) * 1000) / 1000 });
    t += 0.4;
  }
  return out;
}
/** The text with the words of `drop` (a function of the line text) removed, line by line. */
const edit = (text, fn) => text.split('\n').map(fn).filter((l) => l !== null).join('\n');
const apply = (words, text) => cutsFromRuns(words, deletedRuns(words, parseTranscript(text)));
const WORDS = say('so we start here today. then | the plan is simple | and we end it now');

test('the text has a header of # lines, then one paragraph per segment led by its [m:ss], a blank line between', () => {
  const lines = transcriptText(WORDS).split('\n');
  assert.deepEqual(lines.slice(0, TRANSCRIPT_HEADER.length), TRANSCRIPT_HEADER);
  assert.ok(TRANSCRIPT_HEADER.every((l) => l.startsWith('#')));
  assert.match(TRANSCRIPT_HEADER.join(' '), /Delete words, sentences or whole lines/);
  assert.match(TRANSCRIPT_HEADER.join(' '), /Do not retype, add or reorder/);
  assert.match(TRANSCRIPT_HEADER.join(' '), /--apply/);
  const body = lines.slice(TRANSCRIPT_HEADER.length);
  assert.deepEqual(body, ['', '[0:01] so we start here today. then', '', '[0:04] the plan is simple', '', '[0:07] and we end it now', '']);
});

test('the source list keeps text, start, end and the paragraph of every word', () => {
  const s = sourceWords(WORDS);
  assert.equal(s.length, WORDS.length);
  assert.deepEqual(s.map((w) => w.paragraph), [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  assert.deepEqual(s.map(({ text, start, end }) => ({ text, start, end })), WORDS.map(({ text, start, end }) => ({ text, start, end })));
});

test('no deletion round-trips to zero cuts, and an empty list is a valid approved-cuts file', () => {
  const text = transcriptText(WORDS);
  assert.deepEqual(deletedRuns(WORDS, parseTranscript(text)), []);
  const cuts = apply(WORDS, text);
  assert.deepEqual(cuts, []);
  assert.deepEqual(approvedCuts({ cuts }), []);
});

test('# lines and [m:ss] prefixes are ignored; every other word is read with its 1-based line', () => {
  const text = '# so we start\n\n  [12:05] one two\n[0:01]three  # four\n';
  assert.deepEqual(parseTranscript(text), [{ text: 'one', line: 3 }, { text: 'two', line: 3 }, { text: 'three', line: 4 }, { text: '#', line: 4 }, { text: 'four', line: 4 }]);
  assert.deepEqual(parseTranscript('[0:01] a\r\n[0:02] b'), [{ text: 'a', line: 1 }, { text: 'b', line: 2 }]);
});

test('one word deleted mid-sentence is one cut bounded by its neighbours, with the kept breath and the lead', () => {
  const text = transcriptText(WORDS).replace('start here', 'start');
  const cuts = apply(WORDS, text);
  const here = WORDS.find((w) => w.text === 'here'), start = WORDS.find((w) => w.text === 'start'), today = WORDS.find((w) => w.text === 'today.');
  assert.equal(cuts.length, 1);
  const c = cuts[0];
  assert.equal(c.kind, 'transcript-edit');
  assert.ok(CUT_KINDS.includes(c.kind));
  assert.deepEqual(c.words, ['here']);
  assert.equal(c.approved, true);
  assert.equal(c.confidence, 1);
  assert.equal(c.reason, 'deleted in the transcript');
  assert.equal(c.id, 'c001');
  // the breath is kept only in the room before the deleted word: none of the word's own sound stays
  assert.equal(c.start, Math.round(Math.min(start.end + breathAfter(start, today.start - start.end), here.start) * 1000) / 1000);
  assert.equal(c.end, Math.round((today.start - DEFAULTS.lead) * 1000) / 1000);
  assert.ok(c.start >= start.end && c.start <= here.start && c.end <= today.start && c.end >= here.end);
  assert.deepEqual(approvedCuts({ cuts }), cuts);
});

test('the breath depends on the word before the cut: a sentence end keeps the longer one', () => {
  const text = transcriptText(WORDS).replace('today. then', 'today.');
  const [c] = apply(WORDS, text);
  const today = WORDS.find((w) => w.text === 'today.');
  assert.deepEqual(c.words, ['then']);
  const then = WORDS.find((w) => w.text === 'then');
  assert.equal(c.start, Math.round(Math.min(today.end + KEPT_BREATH_S.afterSentence, then.start) * 1000) / 1000);
});

test('deleting a whole line is one cut over every word on it', () => {
  const text = edit(transcriptText(WORDS), (l) => (l.startsWith('[0:04]') ? null : l));
  const cuts = apply(WORDS, text);
  assert.equal(cuts.length, 1);
  assert.deepEqual(cuts[0].words, ['the', 'plan', 'is', 'simple']);
  const before = WORDS.find((w) => w.text === 'then'), after = WORDS.find((w) => w.text === 'and');
  assert.ok(cuts[0].start >= before.end && cuts[0].end < after.start);
  assert.equal(cuts[0].end, Math.round((after.start - DEFAULTS.lead) * 1000) / 1000);
});

test('two separate deletions are two cuts, in order', () => {
  const text = transcriptText(WORDS).replace('we start here', 'we').replace('end it', 'end');
  const cuts = apply(WORDS, text);
  assert.deepEqual(cuts.map((c) => c.words), [['start', 'here'], ['it']]);
  assert.deepEqual(cuts.map((c) => c.id), ['c001', 'c002']);
  assert.ok(cuts[0].end < cuts[1].start);
});

test('a deletion at the very start begins at 0; one at the very end ends at the last word\'s end', () => {
  const head = apply(WORDS, transcriptText(WORDS).replace('so we start', 'start'));
  assert.equal(head.length, 1);
  assert.equal(head[0].start, 0);
  assert.equal(head[0].end, Math.round((WORDS.find((w) => w.text === 'start').start - DEFAULTS.lead) * 1000) / 1000);
  const tail = apply(WORDS, transcriptText(WORDS).replace('it now', ''));
  assert.equal(tail.length, 1);
  assert.deepEqual(tail[0].words, ['it', 'now']);
  assert.equal(tail[0].end, WORDS.at(-1).end);
  const end = WORDS.find((w) => w.text === 'end');
  const it = WORDS.find((w) => w.text === 'it');
  assert.equal(tail[0].start, Math.round(Math.min(end.end + breathAfter(end, WORDS.at(-1).end - end.end), it.start) * 1000) / 1000);
});

test('deleting everything is one cut from 0 to the last word\'s end', () => {
  const [c] = apply(WORDS, TRANSCRIPT_HEADER.join('\n'));
  assert.equal(c.start, 0);
  assert.equal(c.end, WORDS.at(-1).end);
  assert.equal(c.words.length, WORDS.length);
});

test('changed case and punctuation are not deletions', () => {
  const text = transcriptText(WORDS).replace('today. then', 'TODAY then,').replace('so we', 'So, we');
  assert.deepEqual(apply(WORDS, text), []);
  const ro = say('Știință, începem acum');
  assert.deepEqual(apply(ro, '[0:01] stiinta incepem acum'), []);
});

test('a word with nothing left but punctuation goes with the word before it, and never errors', () => {
  const dash = [...say('we start'), { text: '—', start: 1.8, end: 1.9 }, ...say('here now', 2.1)];
  assert.deepEqual(apply(dash, 'we start here now'), []);
  const gone = apply(dash, 'we here now');
  assert.deepEqual(gone.map((c) => c.words), [['start', '—']]);
});

test('an added word throws with its word and line', () => {
  const lines = transcriptText(WORDS).replace('the plan is simple', 'the banana plan is simple').split('\n');
  const line = lines.findIndex((l) => l.includes('banana')) + 1;
  assert.throws(() => apply(WORDS, lines.join('\n')), (e) => e instanceof TranscriptEditError && e.word === 'banana' && e.line === line && e.exitCode === 2
    && e.message.includes(`line ${line}`) && e.message.includes('"banana"') && /only be deleted/.test(e.message));
});

test('a retyped word throws, and so does a word added at the end', () => {
  assert.throws(() => apply(WORDS, transcriptText(WORDS).replace('simple', 'easy')), (e) => e.word === 'easy');
  assert.throws(() => apply(WORDS, `${transcriptText(WORDS)}[0:07] extra\n`), (e) => e.word === 'extra' && e.line === transcriptText(WORDS).split('\n').length);
});

test('a reordered pair throws', () => {
  const text = transcriptText(WORDS).replace('the plan is simple', 'plan the is simple');
  assert.throws(() => apply(WORDS, text), (e) => e instanceof TranscriptEditError && (e.word === 'the' || e.word === 'plan'));
  assert.throws(() => apply(WORDS, transcriptText(WORDS).replace('and we end', 'we and end')), (e) => e instanceof TranscriptEditError);
});

test('a repeated word with one copy deleted removes exactly one', () => {
  const stutter = say('so the the plan works');
  const cuts = apply(stutter, '[0:01] so the plan works');
  assert.equal(cuts.length, 1);
  assert.deepEqual(cuts[0].words, ['the']);
  assert.equal(cuts[0].end - cuts[0].start < 0.5, true);
  // both copies deleted is one run of two
  assert.deepEqual(apply(stutter, '[0:01] so plan works').map((c) => c.words), [['the', 'the']]);
});

test('when the breath and the lead leave less than the shortest cut, the cut takes the whole stretch between the kept words', () => {
  const quick = [{ text: 'a', start: 1, end: 1.1 }, { text: 'b', start: 1.15, end: 1.2 }, { text: 'c', start: 1.25, end: 1.4 }];
  const [c] = apply(quick, 'a c');
  assert.deepEqual([c.start, c.end], [1.1, 1.25]);
  assert.ok(c.end - c.start >= MIN_CUT_S);
  assert.deepEqual(approvedCuts({ cuts: [c] }), [c]);
});

test('a deleted word close to its neighbours is cut whole: the kept room never reaches into its sound', () => {
  const words = [{ text: 'the', start: 0.85, end: 0.95 }, { text: 'um', start: 1.0, end: 1.2 }, { text: 'settings.', start: 1.22, end: 1.8 }];
  const [cut] = cutsFromRuns(words, [{ first: 1, last: 1 }]);
  assert.ok(cut.start <= 1.0 && cut.start >= 0.95, `start ${cut.start}`);
  assert.ok(cut.end >= 1.2 && cut.end <= 1.22, `end ${cut.end}`);
});
