// W-CLAIM (SPEC §7; provisional): a line on screen, or the call to action, that promises something a viewer could ask
// proof for, with no fact behind it: a superlative ("best", "#1", "guaranteed", "proven"), "free", or a figure with a
// share, a multiple, a plus or a price ("40 %", "3x", "10,000+", "€20"). It is backed when its beat cites a `fact`, or a
// fact of the story says the same words. A word list reads no meaning: a line it does not know is still yours to check
// (H-FACTS). What a pattern draws from its params (an interface's sample figures) is not read.
import { rule } from '../lib/rule.mjs';

const WORDS = {
  en: ['best', 'fastest', 'cheapest', 'easiest', 'safest', 'most trusted', 'most popular', 'number one', 'no\\. ?1', 'world[\u2019\']s first', 'first ever', 'award[- ]winning', 'guaranteed?', 'proven', 'risk[- ]free', 'loved by', 'trusted by', 'free'],
  ro: ['cel mai bun', 'cea mai bun\u0103', 'cele mai bune', 'cei mai buni', 'cel mai rapid', 'cea mai rapid\u0103', 'cel mai ieftin', 'cea mai ieftin\u0103', 'num\u0103rul unu', 'garantat\u0103?', 'dovedit\u0103?', 'premiat\u0103?', 'gratuit\u0103?', 'gratis'],
};
const EDGE = '\\p{L}\\p{N}';
const WORD = new RegExp(`(?<![${EDGE}-])(?:${[...WORDS.en, ...WORDS.ro].join('|')})(?![${EDGE}-])|#1(?!\\p{N})`, 'giu');
const N = '\\p{N}+(?:[.,\u00a0 ]\\p{N}+)*';
const FIGURE = new RegExp(`[\u20ac$\u00a3] ?${N}|${N} ?(?:%|\u00d7|\\+|\u20ac|\u00a3|(?:x(?! ?\\p{N})|k|eur|euro|usd|lei|ron|million|milioane)(?!\\p{L}))`, 'giu');
const plain = (s) => String(s).toLowerCase().replace(/[\s\u00a0]+/g, ' ').trim();

/** The words and figures of a line that promise something: ['best', '40%']. */
export const claimsIn = (text) => [...String(text ?? '').matchAll(WORD), ...String(text ?? '').matchAll(FIGURE)].map((m) => m[0].trim());

export default async function (ctx) {
  const facts = (ctx.story.facts ?? []).map((f) => plain(f.text));
  const bare = (text) => claimsIn(text).filter((c) => !facts.some((f) => claimsIn(f).some((k) => plain(k) === plain(c))));
  const found = [];
  for (const sc of ctx.story.scenes) for (const b of sc.beats ?? []) {
    if (b.fact) continue;
    for (const claim of bare(b.text)) found.push({ selector: `[data-scene="${sc.id}"] [data-slot="${b.slot}"]`, scene: sc.id, claim, text: b.text });
  }
  for (const claim of bare(ctx.story.cta?.text)) found.push({ selector: 'cta', scene: null, claim, text: ctx.story.cta.text });
  if (!found.length) return rule('W-CLAIM', 'PASS', { facts: facts.length });
  const f = found[0];
  return rule('W-CLAIM', 'WARN', { selector: f.selector, measured: found.length, threshold: 'every claim cites a fact', all: found,
    reason: `"${f.claim}" in "${f.text}" promises something, and no fact backs it${found.length > 1 ? ` (+${found.length - 1} more)` : ''}` });
}
