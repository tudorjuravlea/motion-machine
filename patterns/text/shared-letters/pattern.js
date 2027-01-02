// text/shared-letters: short phrases follow each other in one place. The letters two neighbours share travel
// to their new places, arcing over or under so they pass each other, tinted in the accent while in flight;
// the others lift away, and the new ones rise in from below. Between changes the line is the plain text.
import { clamp01, smooth, linear, lettersOf, stamp, phrases } from '../../../runtime/kit/letters.js';

const params = {
  sep: { type: 'string', default: '|', meaning: 'what separates the phrases in the beat text' },
  seconds: { type: 'number', default: 5, meaning: 'length of the whole run in seconds (1 to 20)' },
  change: { type: 'number', default: 0.62, meaning: 'share of each turn spent changing (0.3 to 0.9)' },
  rise: { type: 'number', default: 0.45, meaning: 'how far the other letters lift and rise, in letter heights (0 to 1)' },
  arc: { type: 'number', default: 0.65, meaning: 'how high a travelling letter arcs, in letter heights (0 to 1)' },
  tint: { type: 'boolean', default: true, meaning: 'travelling letters take the accent colour in flight' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));

// equal letters pair off nearest first, so a letter takes the shortest road it can
function pairs(A, B) {
  const all = [];
  A.forEach((a, i) => B.forEach((b, j) => { if (a.ch === b.ch) all.push([Math.hypot(a.x - b.x, (a.y - b.y) * 2), i, j]); }));
  all.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  const from = new Map(), used = new Set();
  for (const [, i, j] of all) if (!used.has(i) && !from.has(j)) { from.set(j, i); used.add(i); }
  return { from, used };
}

export default {
  name: 'shared-letters',
  group: 'text',
  durationOf: (prm) => num(prm?.seconds ?? DEFAULTS.seconds, 1, 20),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const spans = phrases(el, prm.sep), n = spans.length;
    if (!n) return;
    const lin = linear(ctx, p), i = Math.min(n - 1, Math.floor(lin * n));
    const k = lin >= 1 ? 1 : clamp01((lin * n - i) / num(prm.change, 0.3, 0.9));
    if (k >= 1) { spans[i].style.visibility = ''; return; }
    const A = i ? lettersOf(spans[i - 1], el) : [], B = lettersOf(spans[i], el), { from, used } = pairs(A, B);
    const rise = num(prm.rise, 0, 1), arc = num(prm.arc, 0, 1);
    const ripple = (j, count, a, b) => smooth((k - a - (j / Math.max(1, count - 1)) * 0.18) / (b - a));
    A.forEach((a, j) => {
      if (used.has(j)) return;
      const out = ripple(j, A.length, 0, 0.18), s = stamp(el, a);
      s.style.opacity = String(1 - out);
      s.style.translate = `0 ${(-out * rise * a.em).toFixed(2)}px`;
    });
    // flights take turns at two heights, in the order they land, so neighbours pass over one another
    const order = [...from.keys()].sort((a, b) => a - b);
    B.forEach((b, j) => {
      const s = stamp(el, b);
      if (!from.has(j)) {
        const up = i ? ripple(j, B.length, 0.48, 0.82) : ripple(j, B.length, 0, 0.82);
        s.style.opacity = String(up);
        s.style.translate = `0 ${((1 - up) * rise * b.em).toFixed(2)}px`;
        return;
      }
      const a = A[from.get(j)], e = ripple(j, B.length, 0.14, 0.8), level = order.indexOf(j) % 2 ? 1.35 : 0.6, dx = b.x - a.x, flight = Math.sin(Math.PI * e);
      const lift = -Math.sign(dx) * Math.min(1, Math.abs(dx) / (1.5 * b.em)) * flight * level * arc * b.em;
      s.style.translate = `${(-(1 - e) * dx).toFixed(2)}px ${(-(1 - e) * (b.y - a.y) + lift).toFixed(2)}px`;
      if (prm.tint !== false && prm.tint !== 'false' && flight > 0.001) s.style.color = `color-mix(in srgb, var(--mm-color-accent) ${(flight * 100).toFixed(1)}%, ${b.cs.color})`;
    });
  },
};
