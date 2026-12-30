// data/drop-bins: every answer is one dot. The first ones fall one at a time, so the eye learns the rule; then they come faster
// and faster until all are down, and the piles are the result. As many dots fall as there are answers, never a rounded share.
import { box, cameIn, circle, clamp01, clock, line, list, paint, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_DOTS = 240;
export const binsOf = (text) => list(text).slice(0, 6).map((r) => { const at = r.lastIndexOf(':'); return { name: r.slice(0, at).trim(), n: Math.max(0, Math.round(Number(r.slice(at + 1)))) }; }).filter((b) => b.name && Number.isFinite(b.n));
/** The bin of each dot in falling order: mixed evenly, so every pile grows at its own pace the whole way. */
export function orderOf(bins) {
  const all = bins.flatMap((b, i) => Array.from({ length: b.n }, (_, k) => ({ i, k, at: (k + 0.5) / b.n + i * 1e-4 })));
  return all.sort((a, b) => a.at - b.at).slice(0, MAX_DOTS);
}
/** When dot j of n lands, as a share of the beat: the first ones apart, then closer and closer. */
export const landAt = (j, n) => 0.1 + 0.78 * (n < 2 ? 1 : (j / (n - 1)) ** 0.42);

export default {
  name: 'drop-bins',
  group: 'data',
  contactsOf: (prm, { d }) => { const n = orderOf(binsOf(prm?.bins)).length, out = []; let last = -1; for (let j = 0; j < n; j++) { const t = landAt(j, n); if ((t - last) * d >= 0.11) { out.push([t, 'tick', j < 4 ? 0 : -8]); last = t; } } return n ? sounds(d, out.slice(0, 22), [[0.92, 'pop']]) : []; },
  dur: 6,
  params: {
    bins: { type: 'string', default: '', meaning: 'the answers and how many gave each: `Yes: 41 | No: 12 | Not sure: 7`, up to six, 240 dots in all' },
    pick: { type: 'number', default: 0, meaning: 'the pile in the accent, counted from 1; 0 takes the largest' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, bins = binsOf(prm.bins), dots = orderOf(bins), { W, H, em } = sizeOf(el), n = bins.length;
    if (!W || !dots.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), most = Math.max(...bins.map((b) => b.n)), pick = Math.min(n, Math.round(Number(prm.pick) || 0)) - 1, hero = pick >= 0 ? pick : bins.findIndex((b) => b.n === most), cw = W / n, room = cw * 0.8, base = H - 2 * em, top = 2.6 * em;
    // the largest dot that lets the tallest pile stand in its room
    let size = Math.min(room / 2, 2 * em), across = 1; for (; size > 2; size *= 0.97) { across = Math.max(1, Math.floor(room / size)); if (Math.ceil(most / across) * size <= base - top) break; }
    const count = bins.map(() => 0), sets = { accent: '', ink: '' }, FALL = Math.min(0.12, 0.42 / (ctx.d || 6));
    dots.forEach((o, j) => {
      const land = landAt(j, dots.length), k = q >= 1 ? 1 : (q - land + FALL) / FALL; if (k <= 0) return;
      const row = Math.floor(o.k / across), left = cw * o.i + (cw - Math.min(across, bins[o.i].n) * size) / 2, x = left + ((o.k % across) + 0.5) * size, y = base - (row + 0.5) * size, fy = k >= 1 ? y : -size + (y + size) * k * k;
      if (k >= 1) count[o.i]++;
      sets[o.i === hero ? 'accent' : 'ink'] += circle(x, fy, size * 0.42);
    });
    const shapes = [{ d: line(0, base + 0.06 * em, W, base + 0.06 * em), stroke: 'muted', w: 0.09 * em }, ...Object.entries(sets).filter(([, d]) => d).map(([fill, d]) => ({ d, fill }))];
    const texts = bins.flatMap((b, i) => { const high = Math.ceil((q >= 1 ? b.n : count[i]) / across) * size; return [{ text: b.name, x: cw * (i + 0.5), y: base + 1.05 * em, face: i === hero ? 'display' : 'text', max: cw * 0.94 }, { text: String(q >= 1 ? b.n : count[i]), x: cw * (i + 0.5), y: base - high - 0.4 * em, ay: 1, face: 'display', size: n > 4 ? 'm' : 'l' }]; });
    paint(el, { shapes, texts }, { name: 'drop-bins', clip: true, come: cameIn(q, ctx) });
  },
};
