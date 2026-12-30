// data/stake-ring: one figure at stake through a whole talk. A ring holds the figure; each new fact moves it, with a chip that
// says by how much and why. Set `from` where the last one ended and it carries on. What it stood at before stays as a mark.
import { cameIn, clamp01, clock, inOut, list, mixN, out3, paint, poly, circle, sizeOf, sounds } from '../../../runtime/kit/figure.js';

/** The path of an arc about (x, y) from the top, over the share k of the turn, starting at share a. */
export function arc(x, y, r, a, k) {
  const n = Math.max(2, Math.ceil(Math.abs(k) * 72)), pts = Array.from({ length: n + 1 }, (_, i) => { const t = (a + (k * i) / n - 0.25) * 2 * Math.PI; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  return poly(pts, false);
}
/** The change as it is said: a change between two percentages is in points, so it carries no sign of its own. */
export const changeText = (a, b, unit = '') => `${b > a ? '+' : '−'}${Math.abs(b - a).toFixed([a, b].some((x) => x % 1) ? 1 : 0)}${unit.trim() === '%' ? '' : unit}`;
const num = (v, d) => { const x = Number(v); return Number.isFinite(x) ? x : d; };

export default {
  name: 'stake-ring',
  group: 'data',
  contactsOf: (prm, { d }) => (num(prm?.from, 0) === num(prm?.to, 0) ? [] : sounds(d, [[0.12, 'tick']], [0.3, 0.42, 0.52, 0.6].map((q) => [q, 'tick', -8]), [[0.7, 'pop']])),
  dur: 1.8,
  params: {
    from: { type: 'number', default: 0, meaning: 'the figure before' },
    to: { type: 'number', default: 0, meaning: 'the figure after' },
    max: { type: 'number', default: 100, meaning: 'the figure of a full ring' },
    unit: { type: 'string', default: '', meaning: 'written after the figure' },
    label: { type: 'string', default: '', meaning: 'what the figure is' },
    why: { type: 'string', default: '', meaning: 'the fact that moved it, beside the change' },
    good: { type: 'enum(up|down)', default: 'up', meaning: 'which way is good: a good change wears the accent, a bad one the ink' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, { W, H, u, em } = sizeOf(el);
    if (!W) return;
    const q = clock(p, ctx), a = num(prm.from, 0), b = num(prm.to, 0), max = Math.max(1e-9, num(prm.max, 100)), k = inOut(clamp01((q - 0.12) / 0.58)), v = q >= 1 ? b : mixN(a, b, k), dec = [a, b].some((x) => x % 1) ? 1 : 0, wide = W > H * 1.35, unit = String(prm.unit ?? '').trim();
    const R = wide ? Math.min(H * 0.46, W * 0.24) : Math.min(W * 0.36, H * 0.3), x = wide ? R + 0.3 * em : W / 2, y = wide ? H / 2 : R + 0.3 * em + Math.max(0, (H - 2.17 * R - 4.4 * em) / 2), w = R * 0.17, fine = (b - a) * (prm.good === 'down' ? -1 : 1) >= 0, tone = a === b || fine ? 'accent' : 'ink', part = (n) => clamp01(n / max);
    const lift = 1 + 0.05 * Math.sin(Math.PI * clamp01((q - 0.66) / 0.24)), shapes = [{ d: circle(x, y, R * lift), stroke: 'hush', w }], texts = [];
    if (a !== b) shapes.push({ d: arc(x, y, R * lift, Math.min(part(a), part(v)), Math.abs(part(v) - part(a))), stroke: tone, w: w * 0.45 });
    if (part(Math.min(v, a)) > 0) shapes.push({ d: part(Math.min(v, a)) >= 1 ? circle(x, y, R * lift) : arc(x, y, R * lift, 0, part(Math.min(v, a))), stroke: 'accent', w });
    if (b > a && part(v) > part(a)) shapes.push({ d: arc(x, y, R * lift, part(a), part(v) - part(a)), stroke: 'accent', w });
    texts.push({ text: `${v.toFixed(dec)}${unit}`, x, y, size: 'l', face: 'display', max: R * 1.9 });
    const tx = wide ? x + R + w + 0.9 * em : W / 2, ax = wide ? 0 : 0.5, room = wide ? W - tx : W, ty = wide ? H * 0.5 : y + R + w + 1.1 * em;
    if (prm.label) texts.push({ text: String(prm.label), x: tx, y: wide ? ty - 0.4 * em : ty, ax, ay: wide ? 1 : 0.5, face: 'display', max: room });
    if (a !== b) { const s = out3(clamp01((q - 0.04) / 0.16)), t = `${changeText(a, b, unit)}${prm.why ? `  ${String(prm.why).trim()}` : ''}`; texts.push({ text: t, x: tx, y: (wide ? ty + 0.3 * em : ty + 2 * em) + (1 - s) * em, ax, ay: wide ? 0 : 0.5, plate: tone, max: room - 1.4 * em, op: s }); }
    paint(el, { shapes, texts }, { name: 'stake-ring', come: a === b ? 1 : a === 0 ? cameIn(q, ctx) : 1 });
  },
};
