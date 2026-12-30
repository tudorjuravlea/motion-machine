// data/lineup: things stood side by side at their true relative size. The view starts on the smallest, close up, and pulls
// back in steps: each step brings the next one in whole, and the ones before it shrink to what they really are beside it.
// Every height is to one scale at every moment; the scale is what moves. Things are plain silhouettes, or a picture's path.
import { box, circle, clamp01, clock, inOut, line, list, mixN, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_THINGS = 7;
/** Silhouettes in a box one unit high standing on y = 0, going up (negative y); w is how wide they are. */
export const FORMS = {
  block: { w: 0.5, d: (X, Y) => poly([[X(-0.25), Y(0)], [X(-0.25), Y(1)], [X(0.25), Y(1)], [X(0.25), Y(0)]]) },
  tower: { w: 0.34, d: (X, Y) => poly([[X(-0.17), Y(0)], [X(-0.13), Y(0.62)], [X(-0.085), Y(0.62)], [X(-0.06), Y(0.86)], [X(-0.012), Y(0.88)], [X(0), Y(1)], [X(0.012), Y(0.88)], [X(0.06), Y(0.86)], [X(0.085), Y(0.62)], [X(0.13), Y(0.62)], [X(0.17), Y(0)]]) },
  peak: { w: 1.5, d: (X, Y) => poly([[X(-0.75), Y(0)], [X(-0.42), Y(0.5)], [X(-0.3), Y(0.46)], [X(0), Y(1)], [X(0.2), Y(0.66)], [X(0.3), Y(0.7)], [X(0.75), Y(0)]]) },
  person: { w: 0.34, d: (X, Y, s) => `${circle(X(0), Y(0.9), 0.1 * s)}${box(X(-0.15), Y(0.77), 0.3 * s, 0.42 * s, 0.12 * s)}${box(X(-0.12), Y(0.35), 0.1 * s, 0.35 * s, 0.03 * s)}${box(X(0.02), Y(0.35), 0.1 * s, 0.35 * s, 0.03 * s)}` },
  ball: { w: 1, d: (X, Y, s) => circle(X(0), Y(0.5), 0.5 * s) },
  tree: { w: 0.7, d: (X, Y, s) => `${box(X(-0.05), Y(0.325), 0.1 * s, 0.325 * s)}${circle(X(0), Y(0.66), 0.34 * s)}` },
  house: { w: 1.1, d: (X, Y) => poly([[X(-0.45), Y(0)], [X(-0.45), Y(0.55)], [X(-0.55), Y(0.55)], [X(0), Y(1)], [X(0.55), Y(0.55)], [X(0.45), Y(0.55)], [X(0.45), Y(0)]]) },
};
/** The things written `Name: 12 tower | Name: 30`: a figure over zero and a form (block when none is named), smallest first. */
export function thingsOf(text) {
  return list(text).map((r) => { const at = r.lastIndexOf(':'), [v, form] = r.slice(at + 1).trim().split(/\s+/); return { name: r.slice(0, at).trim(), v: Number(v), form: FORMS[form] ? form : 'block' }; })
    .filter((t) => t.name && t.v > 0).slice(0, MAX_THINGS).sort((a, b) => a.v - b.v);
}
/** Where each thing stands and how large a unit is when the first `n` of them (it may lie between two) are in view, in a room W by H; none stands in less than `least` px, so there is room for its name. */
export function viewOf(things, n, W, H, gap, least = 0) {
  const one = (m) => {
    const seen = things.slice(0, m), min = Math.min(least, (W * 0.9) / m), widthAt = (t, k) => Math.max(min, t.v * FORMS[t.form].w * k), total = (k) => seen.reduce((sum, t) => sum + widthAt(t, k), 0) + gap * (m - 1);
    let lo = 0, s = H / seen.at(-1).v;
    if (total(s) > W * 0.98) for (let hi = s, i = 0; i < 40; i++) { s = (lo + hi) / 2; if (total(s) > W * 0.98) hi = s; else lo = s; }
    let x = (W - total(s)) / 2; const xs = things.map((t) => { const w = widthAt(t, s), c = x + w / 2; x += w + gap; return c; });
    return { s, xs };
  };
  const a = Math.max(1, Math.floor(n)), b = Math.min(things.length, a + 1), k = n - a, A = one(a), B = one(b);
  if (k <= 0 || a === b) return A;
  const s = Math.exp(mixN(Math.log(A.s), Math.log(B.s), k)), e = Math.abs(B.s - A.s) > 1e-9 ? (A.s - s) / (A.s - B.s) : k;   // the scale moves by its logarithm, places with it
  return { s, xs: A.xs.map((x, i) => mixN(x, B.xs[i], e)) };
}

export default {
  name: 'lineup',
  group: 'data',
  // what is heard: the view pulling back, and each thing as it stands there
  contactsOf: (prm, { d }) => { const n = thingsOf(prm?.things).length; return sounds(d, n ? [[0.03, 'pop', -5]] : [], Array.from({ length: Math.max(0, n - 1) }, (_, i) => [[0.1 + (0.86 * i) / (n - 1), 'slide', -6], [0.1 + (0.86 * (i + 0.6)) / (n - 1), 'pop', -5]])); },
  dur: 5,
  params: {
    things: { type: 'string', default: '', meaning: 'what is compared: `Name: 12 tower | Name: 30`, a size over zero and a form (block, tower, peak, person, ball, tree, house), up to seven; they are put in order' },
    unit: { type: 'string', default: '', meaning: 'what the sizes are in, written after each figure' },
    pick: { type: 'string', default: '', meaning: 'the thing in the accent; empty is the largest' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, things = thingsOf(prm.things), { W, H, u, em } = sizeOf(el);
    if (!W || !things.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), n = things.length, foot = Math.max(15 * u, 3 * em), top = Math.max(9.6 * u, 2.2 * em), floor = H - foot, least = Math.max(20 * u, 5.4 * em), step = clamp01((q - 0.1) / 0.86) * (n - 1), i = Math.floor(step), view = viewOf(things, q >= 1 ? n : 1 + i + inOut((step - i) / 0.72), W, floor - top, 2 * u, least);
    const pick = String(prm.pick ?? '').trim() || things.at(-1).name, unit = String(prm.unit ?? '').trim(), shapes = [], texts = [];
    things.forEach((t, j) => {
      const s = view.s * t.v, x = view.xs[j], w = s * FORMS[t.form].w;
      if (x - w / 2 > W * 1.05 || j > step + 1.2) return;
      const hero = t.name === pick, on = j === 0 ? inOut(q / 0.08) : clamp01((step - j + 0.62) / 0.3), y = Math.min(floor - s - 1.2 * u, floor - 2 * u);
      shapes.push({ d: FORMS[t.form].d((a) => x + a * s, (b) => floor - b * s, s), fill: hero ? 'accent' : 'ink', op: j === 0 ? on : clamp01((step - j + 1) / 0.12) });
      texts.push({ text: `${t.v.toLocaleString('en').replace(/,/g, ' ')}${unit ? ` ${unit}` : ''}`, x, y, ay: 1, face: 'display', role: hero ? 'accent' : 'ink', op: on, size: hero && q >= 0.9 ? 'l' : 'm' },
        { text: t.name, x, y: floor + 2.4 * u, ay: 0, max: Math.max(least, w), op: on });
    });
    shapes.push({ d: line(0, floor, W * inOut(q / 0.1), floor), stroke: 'ink', w: 0.45 * u });
    paint(el, { shapes, texts }, { name: 'lineup', clip: true });
  },
};
