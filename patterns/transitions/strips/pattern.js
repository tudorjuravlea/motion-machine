// transitions/strips: the next scene is drawn over the old one in a few broad strips that come from opposite edges, the outer
// ones first, each with a lit leading edge.
import { clamp01, clean, cutClock, cutTo, heavy, over } from '../../../runtime/kit/cuts.js';
import { box } from '../../../runtime/kit/figure.js';

/** How far strip i of n has come at q: the outer strips set off first. */
export const stripAt = (q, i, n) => { const rank = Math.min(i, n - 1 - i), most = Math.floor((n - 1) / 2), wait = most ? (0.22 * rank) / most : 0; return heavy(clamp01((q - wait) / 0.78)); };

export default {
  name: 'strips',
  group: 'transitions',
  dur: 'slow',
  params: {
    count: { type: 'number', default: 3, meaning: 'how many strips, 2 to 7' },
    along: { type: 'enum(auto|across|down)', default: 'auto', meaning: 'across: they come from the left and the right; down: from the top and the foot; auto takes the frame\'s long side' },
    edge: { type: 'enum(accent|ink|surface|none)', default: 'accent', meaning: 'the palette role of the leading edges' },
  },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const prm = ctx.params ?? {}, W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), n = Math.min(7, Math.max(2, Math.round(Number(prm.count ?? 3)) || 3)), across = prm.along === 'across' || (prm.along !== 'down' && W >= H), L = across ? W : H, T = Math.round((across ? H : W) / n), e = Math.min(W, H) * 0.012;
    let d = ''; const edges = [], shade = [], put = (a, len, i, th) => (across ? box(a, i * T, len, th) : box(i * T, a, th, len));
    for (let i = 0; i < n; i++) {
      const k = stripAt(q, i, n), len = Math.round(k * L), th = (i === n - 1 ? (across ? H : W) - i * T : T), late = i % 2;
      if (len <= 0) continue;
      d += put(late ? L - len : 0, len, i, th);
      if (len >= L) continue;
      for (const s of [6, 3.5, 1.6]) shade.push({ d: put(late ? L - len - s * e : len, s * e, i, th), fill: 'shade', op: 0.28 });
      if (prm.edge !== 'none') edges.push({ d: put(late ? L - len : len - e, e, i, th), fill: prm.edge ?? 'accent' });
    }
    cutTo(to, d); over(to, [...shade, ...edges], 'strips');
  },
};
