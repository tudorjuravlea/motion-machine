// W-CAPTION (SPEC §7, provisional, from heygen-com/hyperframes): two caption groups visible at once. A caption
// group is an entrance through text/caption-* or an element marked data-caption; and a group
// whose words fall outside the style's words-per-group range (`motion.captions.wordsPerGroup`). Without that range the half is not measured and
// a clean result is SKIP with `partial: true`, never PASS. Also a group of two or more words that is gone before it can be read: on screen
// under MIN_GROUP_S, read from the spoken words (mode words) or the beat's own timing (mode even). One word at a time is not read for it:
// the eye does not travel, and the word is heard as it shows.
import { rule } from '../lib/report.mjs';
import { captionCues } from '../lib/share.mjs';
import { wordsOf } from './W-ANCHOR.mjs';
import { restInstants, round, words } from './_lib.mjs';

export const scope = 'format';
export const MIN_GROUP_S = 0.35;

/** The groups a film shows for less than MIN_GROUP_S: cues ({ start, end, text }, sorted) of two or more words; one that runs over a cut counts once, whole. */
export function briefGroups(cues) {
  const whole = [];
  for (const c of cues) {
    const last = whole.at(-1);
    if (last && last.text === c.text && c.start - last.end < 0.05) last.end = c.end; else whole.push({ ...c });
  }
  return whole.filter((c) => words(c.text) > 1 && c.end - c.start < MIN_GROUP_S - 1e-6).map((c) => ({ ...c, seconds: round(c.end - c.start) }));
}

export default async function (ctx) {
  const capItems = new Set(ctx.schedule.items.filter((it) => /^text\/caption/.test(it.fx)).map((it) => it.selector));
  const marked = await ctx.page.evaluate(() => document.querySelectorAll('[data-caption]').length);
  if (!capItems.size && !marked) return rule('W-CAPTION', 'SKIP', { reason: 'no caption groups (text/caption-* entrances or data-caption)' });
  const end = ctx.schedule.kind === 'deck' ? (it) => it.press : (it) => it.start + it.d;
  const instants = [...new Set([...restInstants(ctx.schedule), ...ctx.schedule.items.filter((it) => capItems.has(it.selector)).map(end)])].sort((a, b) => a - b);
  const range = ctx.style.motion?.captions?.wordsPerGroup ?? null;
  const note = range ? `words per group checked against ${range[0]}–${range[1]}` : 'words-per-group not checked: the style contract has no range yet';
  if (range) {
    for (const it of ctx.schedule.items.filter((x) => capItems.has(x.selector))) {
      const n = words(it.beat?.text);
      if (n < range[0] || n > range[1]) return rule('W-CAPTION', 'WARN', { selector: it.selector, measured: n, threshold: `${range[0]}–${range[1]} words`, reason: `a caption group of ${n} words is outside the style's ${range[0]}–${range[1]}`, note });
    }
  }
  if (ctx.schedule.kind !== 'deck' && capItems.size) {
    const said = (wordsOf(ctx.dir, ctx.story).words ?? []).map((w) => ({ text: w.text, at: w.start, end: w.end }));
    const items = ctx.schedule.items.filter((it) => capItems.has(it.selector));
    const brief = briefGroups(captionCues({ items, scenes: ctx.schedule.scenes, style: ctx.style, words: said }));
    if (brief.length) {
      const g = brief.reduce((a, b) => (b.seconds < a.seconds ? b : a));
      return rule('W-CAPTION', 'WARN', { instant: g.start, selector: items.findLast((it) => it.start <= g.start + 1e-6)?.selector, measured: g.seconds, threshold: MIN_GROUP_S, brief: brief.slice(0, 20), note,
        reason: `the caption "${g.text}" is on screen for ${g.seconds} s, too short to read (${MIN_GROUP_S} s at least)${brief.length > 1 ? ` (+${brief.length - 1} more)` : ''}; put more words in a group, or let it hold` });
    }
  }
  for (const t of instants) {
    const s = await ctx.sample(t);
    const groups = new Set(s.probe.elements.filter((e) => (e.item && capItems.has(e.item)) || e.caption).map((e) => e.item ?? e.selector));
    if (groups.size > 1) return rule('W-CAPTION', 'WARN', { instant: round(t), selector: [...groups].join(', '), measured: groups.size, threshold: 1, reason: `${groups.size} caption groups visible at once`, note });
  }
  if (!range) return rule('W-CAPTION', 'SKIP', { partial: true, groups: capItems.size + marked, reason: `partial: never two groups at once; ${note}` });
  return rule('W-CAPTION', 'PASS', { groups: capItems.size + marked, note });
}
