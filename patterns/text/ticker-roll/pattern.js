// text/ticker-roll: a strip of short items, one on show at a time. The slot's text is the items, written `one|two|three`.
// Each item rolls up into place from below the strip's edge while the one before rolls out above it; between rolls the
// text does not move. The last item stays. A function of the time since the entrance began; at p = 1 the last item stands.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r4 = (x) => String(Math.round(x * 10000) / 10000);

/** Seconds one roll takes. */
export const ROLL_S = 0.4;

const params = {
  span: { type: 'number', default: 5, meaning: 'seconds from the first item rolling in to the last standing, 1.2 to 30: the items share it evenly' },
  dwell: { type: 'number', default: 2.4, meaning: 'most seconds an item stands before the next rolls in, 0.8 to 6: with few items they do not stretch to fill `span`' },
  sep: { type: 'string', default: '|', meaning: 'what separates the items in the beat\'s text' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const durOf = (prm) => Math.min(30, Math.max(1.2, Number(prm?.span ?? DEFAULTS.span) || DEFAULTS.span));
const dwellOf = (prm) => Math.min(6, Math.max(0.8, Number(prm?.dwell ?? DEFAULTS.dwell) || DEFAULTS.dwell));

/** Seconds each item stands before the next rolls in: the entrance's length shared among the items, never more than `dwell`. */
export const dwellFor = (n, d, dwell) => (n > 1 ? Math.min(dwell, Math.max(0.8, (d - ROLL_S) / (n - 1))) : 0);

/** The items of a beat's text: trimmed, empty ones dropped. */
export function itemsOf(text, sep = '|') {
  return String(text ?? '').split(sep || '|').map((s) => s.trim()).filter(Boolean);
}

/**
 * Where each item is at `u` seconds, as a share of the strip's height: 0 is in place, 1 is waiting below, -1 has gone
 * above. Item i begins to roll in at i * dwell (the first at 0). Pure: the same for any order of asking.
 */
export function offsets(n, dwell, u, ease = (x) => x) {
  return Array.from({ length: n }, (_, i) => {
    const r = ease(clamp01((u - i * dwell) / ROLL_S));       // how far item i has rolled in
    const gone = i + 1 < n ? ease(clamp01((u - (i + 1) * dwell) / ROLL_S)) : 0;   // how far the next has pushed it out
    const o = gone > 0 ? -gone : 1 - r;
    return Math.round(o * 1e6) / 1e6 + 0;
  });
}

export default {
  name: 'ticker-roll',
  group: 'text',
  dur: 'hold',
  params,
  durationOf: durOf,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const items = itemsOf(el.textContent, prm.sep);
    if (!items.length) return;
    const total = durOf(prm), dwell = dwellFor(items.length, total, dwellOf(prm));
    const u = p >= 1 ? total : Math.max(0, ctx.u != null ? Number(ctx.u) : p * total);
    const offs = offsets(items.length, dwell, u, (x) => (ctx.ease ? ctx.ease('enter', x) : x));
    const doc = el.ownerDocument;
    const strip = doc.createElement('span');
    strip.className = 'mm-ticker';
    el.replaceChildren(strip);
    items.forEach((text, i) => {
      const row = doc.createElement('span');
      row.className = 'mm-ticker__row';
      row.textContent = text;
      if (Math.abs(offs[i]) >= 1) row.style.visibility = 'hidden';
      else if (offs[i] !== 0) row.style.translate = `0 ${r4(offs[i] * 100)}%`;
      strip.append(row);
    });
  },
};
