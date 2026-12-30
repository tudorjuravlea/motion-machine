// transitions/page-curl: the outgoing scene is a leaf of paper that is turned: a roll of its blank back travels across the
// frame, the old scene still lying flat on one side of it, the new one open on the other, in the roll's shadow.
import { clean, cutClock, cutTo, heavy, over } from '../../../runtime/kit/cuts.js';
import { mixN, poly } from '../../../runtime/kit/figure.js';

/** Where the roll stands at q: its axis at the top and at the foot, in px from the edge it starts at, and its width. */
export const rollOf = (W, H, q) => { const R = Math.min(W, H) * 0.16, lean = Math.min(W * 0.35, H * 0.14), far = W + R + lean; const x = mixN(-R, far, q); return { R, top: x - lean * 0.2, foot: x + lean * 0.8 }; };

export default {
  name: 'page-curl',
  group: 'transitions',
  dur: 'slow',
  params: { from: { type: 'enum(right|left)', default: 'right', meaning: 'the edge the leaf is lifted from: right turns forward, left turns back' } },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = heavy(cutClock(p, ctx)), { R, top, foot } = rollOf(W, H, q), back = ctx.params?.from === 'left';
    const X = (x) => (back ? x : W - x), band = (a, b) => poly([[X(top + a), 0], [X(top + b), 0], [X(foot + b), H], [X(foot + a), H]]);
    if (q <= 0) { cutTo(to, ''); return; }
    cutTo(to, band(-3 * W, 0));
    // the roll: the leaf's blank back, darker toward the edge it lies on, a light along its top, and its shadow on the new scene
    const shade = [0.0, 0.1, 0.22, 0.36, 0.52].map((k, i) => ({ d: band(R * (1 - k), R), fill: 'shade', op: 0.12 + i * 0.05 }));
    over(to, [...[1, 0.72, 0.46, 0.22].map((k) => ({ d: band(-R * 0.7 * k, 0), fill: 'shade', op: 0.3 })), { d: band(0, R), fill: 'surface' }, ...shade, { d: band(R * 0.18, R * 0.34), fill: 'canvas', op: 0.45 }, { d: band(0, R * 0.05), fill: 'shade', op: 0.5 }], 'page-curl');
  },
};
