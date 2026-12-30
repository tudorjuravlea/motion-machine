// transitions/liquid: the frame fills with the next scene as if it were poured in: two coats of the brand's colour go ahead of
// it, each with a rolling surface that calms as it arrives.
import { clamp01, clean, cutClock, cutTo, inOut, over } from '../../../runtime/kit/cuts.js';
import { poly } from '../../../runtime/kit/figure.js';

const N = 48, LAG = [0, 0.12, 0.24];
/** The surface of coat k at q as shares: for u along the edge, how much of the frame it has filled (under 0 or over 1 is off frame). */
export function levelAt(q, k, u) {
  const t = clamp01((q - LAG[k]) / (1 - LAG[2])), amp = 0.055 * Math.sin(Math.PI * clamp01(t * 1.02)) ** 0.7;
  return -0.08 + 1.18 * inOut(t) + amp * (0.7 * Math.sin(2 * Math.PI * (u * 1.15 + q * 0.9 + k * 0.17)) + 0.3 * Math.sin(2 * Math.PI * (u * 2.4 - q * 1.3 + k * 0.31)));
}

export default {
  name: 'liquid',
  group: 'transitions',
  dur: 'slow',
  params: {
    from: { type: 'enum(bottom|top|left|right)', default: 'bottom', meaning: 'the edge it pours in from' },
    first: { type: 'enum(accent|ink|muted|surface)', default: 'accent', meaning: 'the palette role of the first coat' },
    second: { type: 'enum(surface|soft|ink|accent|canvas)', default: 'surface', meaning: 'the role of the second coat, between the first and the scene' },
  },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const prm = ctx.params ?? {}, W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), side = prm.from ?? 'bottom';
    const at = (u, v) => (side === 'top' ? [u * W, v * H] : side === 'left' ? [v * W, u * H] : side === 'right' ? [W - v * W, u * H] : [u * W, H - v * H]);
    const curve = (k) => Array.from({ length: N + 1 }, (_, i) => at(i / N, levelAt(q, k, i / N))), base = [at(1, -0.3), at(0, -0.3)], c = [curve(0), curve(1), curve(2)];
    cutTo(to, poly([...c[2], ...base]));
    over(to, [{ d: poly([...c[0], ...[...c[1]].reverse()]), fill: prm.first ?? 'accent' }, { d: poly([...c[1], ...[...c[2]].reverse()]), fill: prm.second ?? 'surface' }], 'liquid');
  },
};
