// data/drop-off: a loss you feel. One bar stands at what was; it falls to what is left, and the outline of its old height stays
// standing over it with the size of the fall. The same picture says a rise when the second figure is the larger.
import { box, cameIn, clamp01, clock, inOut, line, mixN, out3, paint, sizeOf, sounds } from '../../../runtime/kit/figure.js';

const num = (v) => { const x = Number(v); return Number.isFinite(x) ? Math.max(0, x) : 0; };
/** The change in per cent, to the whole; null when it started from nothing. */
export const changeOf = (a, b) => (a > 0 ? Math.round(((b - a) / a) * 100) : null);

export default {
  name: 'drop-off',
  group: 'data',
  contactsOf: (prm, { d }) => sounds(d, [[0.18, 'pop', -4], [0.38, 'whoosh', -6], [0.72, 'hit', -4]]),
  dur: 3.2,
  params: {
    before: { type: 'number', default: 0, meaning: 'what it was' },
    after: { type: 'number', default: 0, meaning: 'what it is' },
    unit: { type: 'string', default: '', meaning: 'written after both figures' },
    names: { type: 'string', default: 'Before | Now', meaning: 'the names of the two moments' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, a = num(prm.before), b = num(prm.after), { W, H, em } = sizeOf(el);
    if (!W || !(a || b)) { el.replaceChildren(); return; }
    const q = clock(p, ctx), max = Math.max(a, b), base = H - 1.7 * em, top = 2 * em, full = base - top, bw = Math.min(W * 0.34, 7 * em), x = W * 0.36 - bw / 2 + (W > H * 1.3 ? 0 : -W * 0.04), up = out3(clamp01(q / 0.2)), fall = inOut(clamp01((q - 0.36) / 0.36)) ** 1.25, v = q >= 1 ? b : mixN(a, b, fall), h = Math.max(0.12 * em, (full * v * up) / max), ha = (full * a) / max, dec = [a, b].some((n) => n % 1) ? 1 : 0, unit = String(prm.unit ?? '').trim(), say = (n) => `${n.toFixed(dec)}${unit ? (/^[%°]/.test(unit) ? unit : ` ${unit}`) : ''}`, [n0 = '', n1 = ''] = String(prm.names ?? 'Before | Now').split('|').map((s) => s.trim());
    const ghost = clamp01((q - 0.34) / 0.05), tx = x + bw + 0.9 * em, big = b > a, shapes = [{ d: line(0, base, W, base), stroke: 'muted', w: 0.08 * em }];
    if (ghost > 0 && !big) shapes.push({ d: box(x, base - ha, bw, ha, 0.3 * em), fill: 'hush', stroke: 'muted', w: 0.1 * em, dash: [0.4 * em, 0.36 * em], op: ghost });
    shapes.push({ d: box(x, base - h, bw, h, Math.min(0.3 * em, h / 2)), fill: 'accent' });
    if (ghost > 0 && big) shapes.push({ d: line(x - 0.4 * em, base - ha, x + bw + 0.4 * em, base - ha), stroke: 'ink', w: 0.1 * em, dash: [0.4 * em, 0.36 * em], op: ghost });
    const end = clamp01((q - 0.68) / 0.1), ch = changeOf(a, b), far = Math.abs(ha - (full * b) / max) > 3.4 * em, texts = [{ text: say(a), x: tx, y: base - ha + (far || !end ? 0 : big ? 1.6 * em : -0.9 * em) * end, ax: 0, face: 'display', role: 'ink', op: up }];
    texts.push({ text: say(v), x: tx, y: Math.min(base - 1 * em, base - (full * b) / max), ax: 0, size: 'l', face: 'display', op: end });
    if (ch != null) texts.push({ text: `${ch > 0 ? '+' : ch < 0 ? '−' : ''}${Math.abs(ch)}%`, x: x + bw / 2, y: far ? base - (ha + (full * b) / max) / 2 : top - 1 * em, face: 'display', plate: 'ink', op: end });
    texts.push({ text: q < 0.5 ? n0 : n1, x: x + bw / 2, y: H - 0.72 * em, op: q < 0.5 ? up : 1 });
    paint(el, { shapes, texts }, { name: 'drop-off', come: cameIn(q, ctx) });
  },
};
