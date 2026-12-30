// data/receipt: what a price is made of, printed as a till receipt. The strip comes out of a slot line by line; the total
// counts up with every line and is the sum of the lines, never a figure of its own. One line can be marked in the accent.
import { box, clamp01, clock, inOut, line, list, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_LINES = 9;
/** The lines written `Paper: 1.20 | Print: 0.8`; a figure may be below zero (a discount). */
export const linesOf = (text) => list(text).map((r) => { const at = r.lastIndexOf(':'); return { name: r.slice(0, at).trim(), v: Number(r.slice(at + 1).trim()) }; }).filter((l) => l.name && Number.isFinite(l.v)).slice(0, MAX_LINES);
/** How many decimals the figures are written with: none when all are whole, else two. */
export const decimalsOf = (lines) => (lines.some((l) => l.v % 1) ? 2 : 0);
export const sumOf = (lines) => Math.round(lines.reduce((s, l) => s + l.v, 0) * 100) / 100;

export default {
  name: 'receipt',
  group: 'data',
  // what is heard: each line printed, then the total
  contactsOf: (prm, { d }) => { const n = linesOf(prm?.lines).length; return n ? sounds(d, Array.from({ length: n + 1 }, (_, i) => [(0.9 * (i + 0.1)) / (n + 2), 'tick', -4]), [[(0.9 * (n + 1.5)) / (n + 2), 'pop']]) : []; },
  dur: 4,
  params: {
    lines: { type: 'string', default: '', meaning: 'what it is made of: `Paper: 1.20 | Print: 0.80`, up to nine lines' },
    title: { type: 'string', default: '', meaning: 'what the receipt is for, at its head' },
    total: { type: 'string', default: 'Total', meaning: 'the word beside the sum; the sum itself is always worked out from the lines' },
    unit: { type: 'string', default: '', meaning: 'the currency: `$`, `€` or `£` stands before a figure, anything else after it' },
    pick: { type: 'number', default: 0, meaning: 'the line marked in the accent, counted from 1; 0 marks the total' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, lines = linesOf(prm.lines), { W, H, u, em } = sizeOf(el);
    if (!W || !lines.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), n = lines.length, dec = decimalsOf(lines), unit = String(prm.unit ?? ''), pick = Math.round(Number(prm.pick ?? 0)), title = String(prm.title ?? '').trim();
    const money = (v) => `${v < 0 ? '−' : ''}${/^[$€£]/.test(unit) ? unit : ''}${Math.abs(v).toFixed(dec)}${unit && !/^[$€£]/.test(unit) ? ` ${unit}` : ''}`;
    const PW = Math.min(W * 0.92, Math.max(Math.min(H * 0.86, 92 * u), 18 * em)), x = (W - PW) / 2, pad = PW * 0.08, slot = 3 * u, head = title ? 13 * u : 5 * u, row = Math.min((H > W * 1.2 ? 14 : 11) * u, (H - slot - head - 24 * u) / n), full = head + row * n + 19 * u, y0 = Math.max(slot, (H - full) / 2);
    // the strip comes out one line at a time: it stops after each, as a printer does
    const steps = n + 2, s = clamp01(q / 0.9) * steps, i = Math.min(steps - 1, Math.floor(s)), out = Math.min(steps, i + inOut((s - i) / 0.6)), lenAt = (k) => (k <= 1 ? head * k : k <= n + 1 ? head + row * (k - 1) : head + row * n + 19 * u * (k - n - 1)), shown = q >= 1 ? full : lenAt(out), dy = shown - full;
    const teeth = Math.round(PW / (3.2 * u)), tw = PW / teeth, foot = Array.from({ length: teeth * 2 + 1 }, (_, k) => [x + PW - (k * tw) / 2, y0 + full + (k % 2 ? 1.5 * u : 0)]);
    const paper = [{ d: poly([[x, y0], [x + PW, y0], ...foot]), fill: 'surface' }], texts = [], inside = (y) => y0 + y + dy, on = (y) => clamp01((inside(y) - y0 - 1.5 * u) / (2 * u));
    if (title) texts.push({ text: title, x: W / 2, y: inside(head * 0.5), size: 'm', face: 'display', role: 'surfaceInk', max: PW - 2 * pad, op: on(head * 0.3) });
    paper.push({ d: line(x + pad, y0 + head, x + PW - pad, y0 + head), stroke: 'surfaceInk', w: 0.3 * u, dash: [1.2 * u, 1.2 * u] });
    lines.forEach((l, k) => {
      const y = head + row * (k + 0.55), hero = k + 1 === pick;
      if (hero) paper.push({ d: box(x + pad * 0.5, y0 + y - row * 0.42, PW - pad, row * 0.84, u), fill: 'accent' });
      texts.push({ text: l.name, x: x + pad, y: inside(y), ax: 0, face: 'mono', role: hero ? 'accentInk' : 'surfaceInk', max: PW * 0.58, op: on(y - row * 0.4) }, { text: money(l.v), x: x + PW - pad, y: inside(y), ax: 1, face: 'mono', role: hero ? 'accentInk' : 'surfaceInk', op: on(y - row * 0.4) });
    });
    const ty = head + row * n, out1 = Math.max(0, Math.min(n, Math.floor(out - 1 + 1e-6))), sum = q >= 1 ? sumOf(lines) : sumOf(lines.slice(0, out1));
    paper.push({ d: line(x + pad, y0 + ty + 2 * u, x + PW - pad, y0 + ty + 2 * u), stroke: 'surfaceInk', w: 0.5 * u });
    texts.push({ text: String(prm.total ?? 'Total'), x: x + pad, y: inside(ty + 10 * u), ax: 0, face: 'display', role: 'surfaceInk', op: on(ty + 5 * u) }, { text: money(sum), x: x + PW - pad, y: inside(ty + 10 * u), ax: 1, size: 'l', face: 'display', role: 'surfaceInk', ...(pick ? {} : { plate: 'accent' }), op: on(ty + 5 * u) });
    const shapes = [{ clip: box(0, y0, W, H), kids: [{ m: `translate(0 ${dy.toFixed(2)})`, kids: paper, cast: true }] }, { d: box(x - 3 * u, y0 - 1.6 * u, PW + 6 * u, 3.2 * u, 1.6 * u), fill: 'ink' }];
    paint(el, { shapes, texts }, { name: 'receipt' });
  },
};
