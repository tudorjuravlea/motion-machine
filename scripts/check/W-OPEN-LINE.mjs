// W-OPEN-LINE (SPEC §7; provisional): the first thing a voice says is short and starts at once. With spoken words (the footage edit's, else the
// voice's `<track>.words.json`: the words W-ANCHOR reads), the first sentence is longer than OPEN_WORDS_MAX words (a sentence ends at a word
// ending in . ! ? or at a pause of PAUSE_S or more), or the first word starts after FIRST_WORD_MAX_S. A warning: a slow, long opening can be the
// choice. Words that carry no sentence end and no such pause anywhere are not judged for length. A film with no words, and a deck, are SKIP. Evidence: `reason` (the first, with a count of the rest), `all`.
import { rule } from '../lib/rule.mjs';
import { isMark } from '../lib/footage-words.mjs';
import { wordsOf } from './W-ANCHOR.mjs';

export const scope = 'piece';
export const OPEN_WORDS_MAX = 10;
export const FIRST_WORD_MAX_S = 1.0;
export const PAUSE_S = 0.6;
const END = /[.!?…]["'”’)\]»]*$/;
const r2 = (x) => Math.round(x * 100) / 100;

/** The words of the first sentence of a word list (sorted by start). */
export function firstSentence(words) {
  const out = [];
  for (const [i, w] of words.entries()) {
    out.push(w);
    if (END.test(String(w.text).trim()) || (words[i + 1] && words[i + 1].start - w.end >= PAUSE_S)) break;
  }
  return out;
}

export default async function (ctx) {
  if (ctx.schedule.kind === 'deck') return rule('W-OPEN-LINE', 'SKIP', { reason: 'a deck has no clock for a spoken word' });
  const { words: all, why } = wordsOf(ctx.dir, ctx.story);
  const words = (all ?? []).filter((w) => !isMark(w.text)).sort((a, b) => a.start - b.start);
  if (!words.length) return rule('W-OPEN-LINE', 'SKIP', { reason: all ? 'the words hold no spoken word' : `no spoken words to read: ${why}` });
  const found = [];
  const first = firstSentence(words);
  const bounded = first.length < words.length;   // words with no sentence end and no pause anywhere say nothing about the first sentence
  if (bounded && first.length > OPEN_WORDS_MAX) found.push({ kind: 'long', instant: r2(words[0].start), measured: first.length, reason: `the first sentence has ${first.length} words (${first.slice(0, 6).map((w) => w.text).join(' ')} …); at most ${OPEN_WORDS_MAX} open a film: cut it short or break it with a pause` });
  if (words[0].start > FIRST_WORD_MAX_S + 1e-9) found.push({ kind: 'late', instant: 0, measured: r2(words[0].start), reason: `the first word starts at ${r2(words[0].start)} s; start it by ${FIRST_WORD_MAX_S} s` });
  if (!found.length) return rule('W-OPEN-LINE', 'PASS', { measured: { words: first.length, firstWordS: r2(words[0].start) }, threshold: `a first sentence of at most ${OPEN_WORDS_MAX} words, the first word by ${FIRST_WORD_MAX_S} s` });
  const head = found[0];
  return rule('W-OPEN-LINE', 'WARN', { instant: head.instant, measured: head.measured, reason: found.length > 1 ? `${head.reason} (+${found.length - 1} more)` : head.reason, all: found });
}
