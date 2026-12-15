// W-ZONE (SPEC §7, provisional): words under a platform's own interface on a vertical film. A 9x16 film or
// loop that names its app (`story.platform`) keeps its words out of the bands that app draws over the
// picture: a name, a caption, an audio line and a column of buttons. Published platform guidance, provisional:
// the guides disagree and change with app releases, so this advises and never blocks (G-EDGE keeps the hard
// zone for reels, tiktok and shorts). The bands are pixels on a 1080 by 1920 frame, scaled by the real frame.
// Measured as G-EDGE measures: the rests (and the last instant of a scene with none), the settled texts, the
// ink box, `data-bleed` skipped. A text whose ink box enters a band by more than 0.5 px is a finding.
import { rule } from '../lib/report.mjs';
import { auditInstants, round, settledTexts } from './_lib.mjs';

export const scope = 'format';
export const TOL = 0.5;
const BASE = { w: 1080, h: 1920 };
const STRICT = { top: 288, bottom: 672, left: 120, right: 192 };
/** The bands in pixels on a 1080 by 1920 frame; `column` is a box on the right edge, `w` wide, from y = `fromY` down. */
export const BANDS = {
  reels: { top: 269, bottom: 672, left: 65, right: 65 },
  tiktok: { top: 240, bottom: 660, left: 120, right: 120, column: { w: 300, fromY: 840 } },
  shorts: { top: 288, bottom: 672, left: 48, right: 192 },
  stories: { top: 269, bottom: 384, left: 65, right: 65 },
  linkedin: { ...STRICT },   // no published map: the strictest of the others
  all: { ...STRICT, column: { w: 300, fromY: 840 } },
};

/** The worst band a box enters, as { band, into } (into in px), or null. `box` is { x, y, w, h }, `frame` { w, h }; `bands` as in BANDS. */
export function zoneHit(box, frame, bands) {
  const sx = frame.w / BASE.w, sy = frame.h / BASE.h;
  const into = {
    top: bands.top * sy - box.y,
    bottom: box.y + box.h - (frame.h - bands.bottom * sy),
    left: bands.left * sx - box.x,
    right: box.x + box.w - (frame.w - bands.right * sx),
  };
  if (bands.column) into.column = Math.min(box.x + box.w - (frame.w - bands.column.w * sx), box.y + box.h - bands.column.fromY * sy);
  let worst = null;
  for (const [band, v] of Object.entries(into)) if (v > TOL && (!worst || v > worst.into)) worst = { band, into: v };
  return worst;
}

const phrase = (band, bands, platform) => band === 'column' ? `the ${platform} button column (the right ${bands.column.w}px below y ${bands.column.fromY})` : `the ${platform} ${band} band (the app draws over the ${band} ${bands[band]}px)`;

export default async function (ctx) {
  if (ctx.schedule.kind === 'deck') return rule('W-ZONE', 'SKIP', { reason: 'a deck is not played inside an app: the platform bands are a vertical film rule' });
  if (ctx.format !== '9x16') return rule('W-ZONE', 'SKIP', { reason: `${ctx.format} is not a vertical film: the platform bands apply to 9x16` });
  const platform = ctx.story?.platform;
  if (!platform) return rule('W-ZONE', 'SKIP', { reason: 'no story.platform: name the app (reels, tiktok, shorts, stories, linkedin or all) to check its interface bands' });
  const bands = BANDS[platform];
  let instants = 0, texts = 0, findings = 0, worst = null;
  for (const t of auditInstants(ctx.schedule)) {
    const s = await ctx.sample(t);
    instants++;
    for (const el of settledTexts(s)) {
      texts++;
      if (el.bleed) continue;
      const hit = zoneHit(el.ink, s.probe.frame, bands);
      if (!hit) continue;
      findings++;
      if (!worst || hit.into > worst.into) worst = { ...hit, instant: round(t), selector: el.selector, box: { x: round(el.ink.x, 1), y: round(el.ink.y, 1), w: round(el.ink.w, 1), h: round(el.ink.h, 1) } };
    }
  }
  if (!texts) return rule('W-ZONE', 'SKIP', { reason: 'no text at any rest: nothing to measure against the platform bands' });
  if (worst) return rule('W-ZONE', 'WARN', { instant: worst.instant, selector: worst.selector, measured: round(worst.into, 1), threshold: bands, band: worst.band, box: worst.box, platform, findings, reason: `text sits ${round(worst.into, 0)}px inside ${phrase(worst.band, bands, platform)}` });
  return rule('W-ZONE', 'PASS', { platform, instants, texts });
}
