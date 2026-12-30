// data/outgrow: how much bigger it got. The line is drawn from the left while the scale keeps up with it, so what looked large
// at the start shrinks to nothing. The scale always starts at zero and its marks slide down as the figures grow.
import { cameIn, circle, clamp01, clock, inOut, line, list, mixN, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const rowsOf = (text) => list(text).map((r) => { const at = r.lastIndexOf(':'); return { name: r.slice(0, at).trim(), v: Number(r.slice(at + 1)) }; }).filter((r) => r.name && Number.isFinite(r.v) && r.v >= 0).slice(0, 24);
/** The largest value in view when the head is at s (in points): it follows the line and never comes back down. */
export function scaleAt(rows, s) { let m = rows[0].v; for (let i = 1; i <= Math.ceil(s); i++) m = Math.max(m, i <= s ? rows[i].v : mixN(rows[i - 1].v, rows[i].v, s - (i - 1))); return m || 1; }
/** Round marks for a scale of that size: 1, 2 or 5 and noughts. */
export function marksOf(max) { const raw = max / 3, e = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * e).find((x) => x >= raw); return Array.from({ length: Math.floor(max / step) }, (_, i) => (i + 1) * step); }
const say = (v) => (v >= 1e9 ? `${+(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${+(v / 1e3).toFixed(0)}k` : `${+v.toFixed(v < 10 ? 1 : 0)}`);

export default {
  name: 'outgrow',
  group: 'data',
  contactsOf: (prm, { d }) => { const n = rowsOf(prm?.rows).length; return n > 1 ? sounds(d, [[0.06, 'tick'], [0.12, 'riser', -8], [0.86, 'pop']]) : []; },
  dur: 5,
  params: {
    rows: { type: 'string', default: '', meaning: 'the figures in order: `2019: 12 | 2020: 30 | 2021: 410`, two to twenty-four' },
    unit: { type: 'string', default: '', meaning: 'what is counted, written once under the last figure' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, rows = rowsOf(prm.rows), { W, H, em } = sizeOf(el), n = rows.length;
    if (!W || n < 2) { el.replaceChildren(); return; }
    const q = clock(p, ctx), go = q >= 1 ? 1 : inOut(clamp01((q - 0.05) / 0.8)) ** 0.9, s = Math.min(n - 1, 0.35 + go * (n - 1.35)), max = scaleAt(rows, s) * 1.04, left = 3.2 * em, right = W - 1.2 * em, base = H - 1.9 * em, top = 3.9 * em, X = (i) => left + ((right - left) * i) / Math.max(s, 1), Y = (v) => base - ((base - top) * v) / max, i = Math.min(n - 2, Math.floor(s)), now = q >= 1 ? rows[n - 1].v : mixN(rows[i].v, rows[i + 1].v, s - i), pts = [...rows.slice(0, i + 1).map((r, k) => [X(k), Y(r.v)]), [X(s), Y(now)]];
    const shapes = [{ d: line(left, base, right, base), stroke: 'muted', w: 0.09 * em }], texts = [];
    // the marks: each fades in as it comes into view and out as it nears the floor
    const e = 10 ** Math.floor(Math.log10(max)), seen = new Set(); for (const k of [e / 100, e / 10, e]) for (const m of [1, 2, 5]) { const v = m * k; if (seen.has(v) || v > max) continue; seen.add(v); const y = Y(v), op = clamp01((base - y - 1.5 * em) / (1.2 * em)) * clamp01((y - top + 0.4 * em) / (0.5 * em)); if (op <= 0.02) continue; shapes.push({ d: line(left, y, right, y), stroke: 'hush', w: 0.07 * em, op }); texts.push({ text: say(v), x: left - 0.5 * em, y, ax: 1, role: 'ink', op }); }
    shapes.push({ d: poly([[X(0), base], ...pts, [X(s), base]]), fill: 'soft' }, { d: poly(pts, false), stroke: 'accent', w: 0.28 * em }, { d: circle(X(s), Y(now), 0.42 * em), fill: 'accent', stroke: 'canvas', w: 0.12 * em });
    const unit = String(prm.unit ?? '').trim();
    texts.push({ text: `${now >= 1000 ? Math.round(now).toLocaleString('en').replaceAll(',', ' ') : +now.toFixed(rows.some((r) => r.v % 1) ? 1 : 0)}${unit ? ` ${unit}` : ''}`, x: W, y: 1.4 * em, ax: 1, size: 'l', face: 'display', max: W }, { text: rows[0].name, x: left, y: H - 0.75 * em, ax: 0.2 }, { text: rows[q >= 1 ? n - 1 : Math.round(s)].name, x: right, y: H - 0.75 * em, ax: 0.8 });
    paint(el, { shapes, texts }, { name: 'outgrow', come: cameIn(q, ctx) });
  },
};
