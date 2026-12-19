// W-RATE (SPEC §7; provisional): a voice speaks at a pace a viewer follows. With spoken words (the footage edit's, else the voice's
// `<track>.words.json`: the words W-ANCHOR reads), the words a second from the first word's start to the last word's end are within RATE_S.
// Slower drags and faster loses the listener; a warning, since a pace can be the choice. A film with no words, and a deck, are SKIP.
import { rule } from '../lib/rule.mjs';
import { isMark } from '../lib/footage-words.mjs';
import { wordsOf } from './W-ANCHOR.mjs';

export const scope = 'piece';
export const RATE_S = [2.0, 4.0];
const r2 = (x) => Math.round(x * 100) / 100;

export default async function (ctx) {
  if (ctx.schedule.kind === 'deck') return rule('W-RATE', 'SKIP', { reason: 'a deck has no clock for a spoken word' });
  const { words: all, why } = wordsOf(ctx.dir, ctx.story);
  const words = (all ?? []).filter((w) => !isMark(w.text));
  if (words.length < 2) return rule('W-RATE', 'SKIP', { reason: all ? 'the words hold fewer than two spoken words' : `no spoken words to read: ${why}` });
  const from = Math.min(...words.map((w) => w.start)), to = Math.max(...words.map((w) => w.end ?? w.start)), span = to - from;
  if (!(span > 0)) return rule('W-RATE', 'SKIP', { reason: 'the words span no time' });
  const rate = r2(words.length / span), threshold = `${RATE_S[0].toFixed(1)} to ${RATE_S[1].toFixed(1)} words a second`;
  const base = { measured: rate, threshold, words: words.length, spanS: r2(span) };
  if (rate < RATE_S[0] || rate > RATE_S[1]) return rule('W-RATE', 'WARN', { ...base, instant: r2(from), reason: `the voice speaks ${rate} words a second (${words.length} words in ${r2(span)} s); ${rate < RATE_S[0] ? 'slower than' : 'faster than'} ${rate < RATE_S[0] ? RATE_S[0].toFixed(1) : RATE_S[1].toFixed(1)}: ${rate < RATE_S[0] ? 'trim the pauses or the script' : 'cut words or slow the voice'}` });
  return rule('W-RATE', 'PASS', base);
}
