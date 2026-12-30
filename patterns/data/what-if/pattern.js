// data/what-if: one value drives everything. A knob slides along a track; the point on the line, its two guide lines and the
// figure all follow it, so the viewer sees what a change does. The line is only ever drawn through the points that are given.
import { box, cameIn, circle, clamp01, clock, inOut, line, mixN, numbers, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

/** The points written `0: 10, 5: 40`, in order of x. */
export const pointsOf = (text) => String(text ?? '').split(/[,|]/).map((r) => r.split(':').map((x) => Number(x.trim()))).filter((r) => r.length === 2 && r.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
/** What the line says at x, straight between its points. */
export function readAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return mixN(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); }
  return pts.at(-1)[1];
}
/** Where the knob is at q on its way through the stops, resting at each. */
export function knobAt(stops, q) {
  if (stops.length < 2 || q >= 1) return stops.at(-1);
  const legs = stops.length - 1, s = clamp01((q - 0.24) / 0.68) * legs, i = Math.min(legs - 1, Math.floor(s));
  return mixN(stops[i], stops[i + 1], inOut(clamp01((s - i) / 0.72)));
}
const say = (v, dec) => v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d)(?<!\.\d*))/g, ' ');

export default {
  name: 'what-if',
  group: 'data',
  contactsOf: (prm, { d }) => { const n = numbers(String(prm?.go ?? '').replaceAll('>', ' ')).length - 1; return n > 0 ? sounds(d, Array.from({ length: n }, (_, i) => [0.24 + (0.68 * i) / n, 'slide', -4]), Array.from({ length: n }, (_, i) => [0.24 + (0.68 * (i + 0.72)) / n, i === n - 1 ? 'pop' : 'tick'])) : sounds(d, [[0.24, 'tick']]); },
  dur: 5,
  params: {
    points: { type: 'string', default: '', meaning: 'the line: `0: 10, 5: 40, 10: 55`, the driving value first' },
    go: { type: 'string', default: '', meaning: 'where the knob goes: `2 > 8 > 5`' },
    x: { type: 'string', default: '', meaning: 'the name of the driving value, with its unit: `hours a week`' },
    y: { type: 'string', default: '', meaning: 'the name of what follows it' },
    unit: { type: 'string', default: '', meaning: 'written after the figure that follows' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, pts = pointsOf(prm.points), { W, H, em } = sizeOf(el);
    if (!W || pts.length < 2) { el.replaceChildren(); return; }
    const q = clock(p, ctx), stops = numbers(String(prm.go ?? '').replaceAll('>', ' ')), lo = pts[0][0], hi = pts.at(-1)[0], lim = (v) => Math.min(hi, Math.max(lo, v)), at = knobAt((stops.length ? stops : [hi]).map(lim), q), val = readAt(pts, at), top = Math.max(...pts.map((r) => r[1])) || 1, foot = Math.min(0, ...pts.map((r) => r[1])), pad = 0.7 * em;
    const y1 = H - 2.95 * em, y0 = 2.9 * em, X = (v) => pad + ((W - 2 * pad) * (v - lo)) / (hi - lo || 1), Y = (v) => y1 - ((y1 - y0) * (v - foot)) / (top - foot || 1), drawn = inOut(clamp01(q / 0.22)), on = clamp01((q - 0.16) / 0.08), kx = X(at), ky = Y(val), ty = H - 2 * em, dec = (a) => (a.every((v) => v % 1 === 0) && Math.abs(hi - lo) >= 8 ? 0 : 1), xd = dec(pts.map((r) => r[0])), yd = top - foot >= 20 ? 0 : 1, unit = String(prm.unit ?? '').trim();
    const area = [[X(lo), y1], ...pts.filter((r) => r[0] < at).map((r) => [X(r[0]), Y(r[1])]), [kx, ky], [kx, y1]];
    const shapes = [{ d: line(pad, y1, W - pad, y1), stroke: 'muted', w: 0.08 * em }, { d: poly(area), fill: 'soft', op: on }, { d: poly(pts.map((r) => [X(r[0]), Y(r[1])]), false), stroke: 'ink', w: 0.16 * em, draw: drawn },
      { d: line(pad, ty, W - pad, ty), stroke: 'shade', w: 0.3 * em }, { d: line(pad, ty, Math.max(pad + 0.01, kx), ty), stroke: 'accent', w: 0.3 * em, op: on },
      { d: line(kx, ky, kx, ty), stroke: 'accent', w: 0.09 * em, dash: [0.22 * em, 0.24 * em], op: on }, { d: circle(kx, ky, 0.34 * em), fill: 'accent', stroke: 'canvas', w: 0.12 * em, op: on }, { d: circle(kx, ty, 0.52 * em), fill: 'accent', op: on }, { d: circle(kx, ty, 0.2 * em), fill: 'accentInk', op: on }];
    const lean = clamp01((kx - pad) / (W - 2 * pad));
    const texts = [{ text: String(prm.y ?? ''), x: 0, y: 1.1 * em, ax: 0, role: 'ink', max: W * 0.5 }, { text: `${say(q >= 1 ? readAt(pts, at) : val, yd)}${unit ? ` ${unit}` : ''}`, x: W, y: 1.25 * em, ax: 1, size: 'l', face: 'display', op: on }, { text: `${say(at, xd)} ${String(prm.x ?? '')}`.trim(), x: kx, y: H - 0.75 * em, ax: lean, face: 'mono', max: W, op: on }];
    paint(el, { shapes, texts }, { name: 'what-if', come: cameIn(q, ctx) });
  },
};
