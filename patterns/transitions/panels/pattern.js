// transitions/panels: the next scene lands in five slanted comic panels, one after another, each a little large and then in
// place; when all are down the gutters between them close and it is one picture.
import { clamp01, clean, cutClock, cutTo, inOut, over } from '../../../runtime/kit/cuts.js';
import { poly } from '../../../runtime/kit/figure.js';

// The page in shares of a wide frame; a tall frame reads them turned. Neighbours share their edges, so closed gutters leave nothing.
const WIDE = [[[0, 0], [0.43, 0], [0.36, 0.56], [0, 0.56]], [[0.43, 0], [1, 0], [1, 0.45], [0.375, 0.45]], [[0, 0.56], [0.36, 0.56], [0.31, 1], [0, 1]], [[0.375, 0.45], [0.74, 0.45], [0.69, 1], [0.31, 1]], [[0.74, 0.45], [1, 0.45], [1, 1], [0.69, 1]]];
const START = [0, 0.11, 0.22, 0.32, 0.42];
export const panelsOf = (W, H) => WIDE.map((p) => p.map(([a, b]) => (W >= H ? [a * W, b * H] : [(1 - b) * W, a * H])));
/** A panel at size k about its middle, its edges drawn in by g px. */
export function placed(pts, k, g) {
  const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  return pts.map(([x, y]) => { const dx = x - cx, dy = y - cy; return [cx + dx * k - Math.sign(dx) * g, cy + dy * k - Math.sign(dy) * g]; });
}

export default {
  name: 'panels',
  group: 'transitions',
  dur: 'slow',
  params: {
    line: { type: 'enum(ink|accent|canvas|none)', default: 'ink', meaning: 'the palette role of the panels\' outlines' },
    gutter: { type: 'enum(canvas|surface|accent|ink)', default: 'canvas', meaning: 'the palette role between the panels' },
  },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const prm = ctx.params ?? {}, W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), u = Math.min(W, H) / 100, shut = inOut(clamp01((q - 0.8) / 0.2)), g = u * (1 - shut) - 0.6 * shut, down = [], under = [];
    panelsOf(W, H).forEach((pts, i) => {
      const k = clamp01((q - START[i]) / 0.2); if (k <= 0) return;
      const size = k < 0.62 ? 1.2 - 0.23 * (k / 0.62) ** 0.6 : 0.97 + 0.03 * inOut((k - 0.62) / 0.38);
      down.push(poly(placed(pts, size, g))); under.push(poly(placed(pts, size, -u * (1 - shut) * 1.2)));
    });
    cutTo(to, down.join(''));
    // the gutters: a coat round each panel that is down, with the panel itself left open
    const line = prm.line ?? 'ink', open = 1 - shut;
    over(to, down.flatMap((d, i) => [{ d: under[i] + down.slice(0, down.length).join(''), fill: 'none' }, ...(open > 0.01 ? [{ d, stroke: prm.gutter ?? 'canvas', w: 2.6 * u * open }, ...(line === 'none' ? [] : [{ d, stroke: line, w: 0.9 * u * open }])] : [])]).filter((s) => s.stroke), 'panels');
  },
};
