// transitions/fold-away: the outgoing scene is a sheet of paper that is folded in half, its blank back coming over it, and
// the folded sheet is taken away over the edge. What the fold uncovers is the next scene.
import { clamp01, clean, cutClock, cutTo, heavy, hide, inOut, over } from '../../../runtime/kit/cuts.js';
import { box } from '../../../runtime/kit/figure.js';

const FOLD = 0.58;   // the share of the cut in which the sheet is folded
/** Folded length f (0 to half) and how far the folded sheet has gone g (0 to 1) at q. */
export const foldAt = (q) => ({ f: 0.5 * heavy(clamp01(q / FOLD)), g: q <= FOLD ? 0 : ((x) => x * x * (1.6 - 0.6 * x))(clamp01((q - FOLD) / (1 - FOLD))) });

export default {
  name: 'fold-away',
  group: 'transitions',
  dur: 'slow',
  params: { from: { type: 'enum(right|left|bottom|top)', default: 'right', meaning: 'the edge that is lifted and folded over; the folded sheet leaves by the opposite one' } },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), side = ctx.params?.from ?? 'right', across = side === 'right' || side === 'left', flip = side === 'left' || side === 'top', L = across ? W : H, B = across ? H : W;
    // a strip of the frame from a to b, measured from the edge the sheet leaves by
    const strip = (a, b, grow = 0) => { const x = flip ? L - b : a, w = b - a; return across ? box(x, -grow, w, B + 2 * grow) : box(-grow, x, B + 2 * grow, w); };
    const { f, g } = foldAt(q), crease = L * (1 - f), edge = L * (1 - 2 * f), u = Math.min(W, H) / 100;
    if (f <= 0) { cutTo(to, ''); return; }
    if (g <= 0) {
      cutTo(to, strip(crease, L));
      over(to, [...[7, 4, 2].map((k) => ({ d: strip(crease, Math.min(L, crease + k * u)), fill: 'shade', op: 0.3 })), ...(edge > 0 ? [5, 3, 1.4].map((k) => ({ d: strip(Math.max(0, edge - k * u), edge), fill: 'shade', op: 0.3 })) : []), { d: strip(edge, crease), fill: 'surface' }, ...[0.5, 0.26, 0.1].map((k) => ({ d: strip(crease - (crease - edge) * k, crease), fill: 'shade', op: 0.16 }))], 'fold-away');
      return;
    }
    // folded: only the packet is left of the old scene; it tilts a little and goes
    hide(from);
    const off = -g * (L * 0.5 + 24 * u), dir = flip ? -1 : 1, turn = -3.5 * inOut(clamp01(g * 1.6)) * dir, m = across ? `translate(${(off * dir).toFixed(2)} 0) rotate(${turn.toFixed(3)} ${flip ? W : 0} ${H})` : `translate(0 ${(off * dir).toFixed(2)}) rotate(${(-turn).toFixed(3)} 0 ${flip ? H : 0})`;
    over(to, [{ m, kids: [...[7, 4, 2].map((k) => ({ d: strip(0, L / 2 + k * u, 12 * u), fill: 'shade', op: 0.3 })), { d: strip(-20 * u, L / 2, 12 * u), fill: 'surface' }, ...[0.5, 0.26, 0.1].map((k) => ({ d: strip((L / 2) * (1 - k), L / 2, 12 * u), fill: 'shade', op: 0.16 }))] }], 'fold-away');
  },
};
