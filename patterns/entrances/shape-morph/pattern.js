// entrances/shape-morph: one drawing becomes the next. A plain solid sign (an idea, a clock, a coin, a heart) changes its
// outline into the next one without a cut, its inner lines leaving before and coming after; the name under it changes with it.
// Every outline is a ring of the same number of points, so any sign can become any other.
import { box as rect, cameIn, circle as disc, clamp01, clock, inOut, line, list, mixN, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

const N = 180, TAU = 2 * Math.PI;
const round = (cx, cy, r, a = 0, b = 360, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const rr = (x, y, w, h, r) => [...round(x + w - r, y + r, r, -90, 0, 8), ...round(x + w - r, y + h - r, r, 0, 90, 8), ...round(x + r, y + h - r, r, 90, 180, 8), ...round(x + r, y + r, r, 180, 270, 8)];
const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 19 : 44, a = (i / 10) * TAU - Math.PI / 2; return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r]; });
const gear = Array.from({ length: 8 }, (_, i) => [-11, -7, 7, 11].map((d, k) => { const a = ((i * 45 + d) * Math.PI) / 180, r = k === 1 || k === 2 ? 44 : 33; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; })).flat();
/** The signs in a box of 100: `edge` is the outline, `lines` what is drawn on it in the ground's colour. */
export const SIGNS = {
  idea: { edge: [...round(50, 38, 29, 128, 412, 40), [62, 70], [62, 84], [56, 91], [44, 91], [38, 84], [38, 70]], lines: [[line(39, 75, 61, 75), 4], ['M43 46L50 53L57 46M50 53L50 68', 4]] },
  clock: { edge: round(50, 50, 42), lines: [['M50 24L50 50L67 60', 6]] },
  coin: { edge: round(50, 50, 40), lines: [[disc(50, 50, 30), 4], ['M50 36L50 64', 6]] },
  target: { edge: round(50, 50, 43), lines: [[disc(50, 50, 29), 5], [disc(50, 50, 14), 5]] },
  heart: { edge: Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * TAU; return [50 + 2.62 * 16 * Math.sin(t) ** 3, 47 - 2.62 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }), lines: [] },
  star: { edge: star, lines: [] },
  house: { edge: [[50, 10], [92, 46], [82, 46], [82, 88], [18, 88], [18, 46], [8, 46]], lines: [[rect(42, 60, 16, 28), 5]] },
  shield: { edge: [[50, 8], [86, 20], [86, 48], [80, 66], [68, 80], [50, 92], [32, 80], [20, 66], [14, 48], [14, 20]], lines: [['M35 49L46 60L67 38', 6]] },
  chat: { edge: [...round(76, 26, 14, -90, 0, 8), ...round(76, 58, 14, 0, 90, 8), [48, 72], [30, 90], [30, 72], ...round(24, 58, 14, 90, 180, 8), ...round(24, 26, 14, 180, 270, 8)], lines: [['M28 34L72 34M28 50L56 50', 5]] },
  lock: { edge: [[24, 44], [28, 44], ...round(50, 32, 22, 180, 360, 24), [72, 44], [76, 44], [82, 50], [82, 86], [76, 92], [24, 92], [18, 86], [18, 50]], lines: [['M39 44L39 32A11 11 0 0 1 61 32L61 44', 6], ['M50 62L50 74', 7]] },
  arrow: { edge: [[50, 8], [88, 48], [66, 48], [66, 92], [34, 92], [34, 48], [12, 48]], lines: [] },
  person: { edge: [...round(50, 28, 19, 118, 422, 30), [70, 54], [82, 66], [86, 90], [14, 90], [18, 66], [30, 54]], lines: [] },
  phone: { edge: rr(27, 6, 46, 88, 9), lines: [['M44 14L56 14', 4], [rect(33, 21, 34, 58, 2), 3]] },
  page: { edge: [[20, 8], [62, 8], [80, 26], [80, 92], [20, 92]], lines: [['M62 8L62 26L80 26', 4], ['M32 44L68 44M32 58L68 58M32 72L54 72', 5]] },
  cloud: { edge: [...round(28, 60, 18, 90, 245, 14), ...round(46, 44, 22, 205, 325, 16), ...round(72, 58, 20, 262, 450, 18)], lines: [] },
  gear: { edge: gear, lines: [[disc(50, 50, 14), 6]] },
  box: { edge: [[50, 8], [88, 27], [88, 72], [50, 92], [12, 72], [12, 27]], lines: [['M12 27L50 47L88 27M50 47L50 92', 5]] },
  tick: { edge: round(50, 50, 42), lines: [['M31 51L45 65L70 37', 8]] },
};
/** An outline as N points evenly spaced along it, clockwise, starting at the point nearest the top middle. */
export function ringOf(pts) {
  const area = pts.reduce((s, p, i) => { const n = pts[(i + 1) % pts.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0), way = area < 0 ? [...pts].reverse() : pts, L = way.map((p, i) => Math.hypot(way[(i + 1) % way.length][0] - p[0], way[(i + 1) % way.length][1] - p[1])), total = L.reduce((a, b) => a + b, 0), out = [];
  for (let k = 0, i = 0, run = 0; k < N; k++) { const at = (k * total) / N; while (run + L[i] < at - 1e-9) run += L[i++]; const t = L[i] ? (at - run) / L[i] : 0, a = way[i], b = way[(i + 1) % way.length]; out.push([mixN(a[0], b[0], t), mixN(a[1], b[1], t)]); }
  let from = 0, near = Infinity; out.forEach(([x, y], i) => { const a = Math.abs(Math.atan2(x - 50, 50 - y)); if (a < near) { near = a; from = i; } });
  return [...out.slice(from), ...out.slice(0, from)];
}
const RINGS = Object.fromEntries(Object.entries(SIGNS).map(([k, v]) => [k, ringOf(v.edge)]));
/** The signs of a film written `idea: An idea | coin: It costs | heart`; one that is not known stays out. */
export const signsOf = (text) => list(text).map((r) => { const [k, ...n] = r.split(':'); return { sign: k.trim(), name: n.join(':').trim() }; }).filter((s) => SIGNS[s.sign]).slice(0, 8);
/** Which two signs are seen at q and how far one has become the other: each is held, and every change takes the same time. */
export function between(n, q, d) {
  if (n < 2) return { a: 0, b: 0, k: 0 };
  const change = Math.min(0.62 / Math.max(d, 0.1), 0.6 / (n - 1)), hold = (1 - change * (n - 1)) / n, i = Math.min(n - 1, Math.floor((q + 1e-9) / (hold + change))), k = i >= n - 1 ? 0 : clamp01((q - i * (hold + change) - hold) / change);
  return { a: i, b: Math.min(n - 1, i + 1), k };
}

export default {
  name: 'shape-morph',
  group: 'entrances',
  contactsOf: (prm, { d }) => { const n = signsOf(prm?.signs).length; if (!n) return []; const change = Math.min(0.62 / Math.max(d, 0.1), 0.6 / Math.max(1, n - 1)), hold = (1 - change * (n - 1)) / n; return sounds(d, [[0.02, 'pop']], Array.from({ length: n - 1 }, (_, i) => [[hold + i * (hold + change) + change * 0.2, 'slide', -4], [hold + i * (hold + change) + change * 0.9, 'pop', -4]]).flat()); },
  dur: 5,
  params: {
    signs: { type: 'string', default: '', meaning: `what it is, one after another, each with its name if it needs one: \`idea: An idea | coin: It costs | heart\`, up to eight; the signs: ${Object.keys(SIGNS).join(', ')}` },
    look: { type: 'enum(solid|line|orb)', default: 'solid', meaning: 'solid: a filled sign; line: its outline only; orb: the outline lit inside a disc, for a sign that floats beside a person' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, s = signsOf(prm.signs), { W, H, em } = sizeOf(el); if (!W || !s.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), { a, b, k } = between(s.length, q, ctx.d || 5), e = inOut(k), named = s.some((x) => x.name), room = H - (named ? 2.4 * em : 0), S = Math.min(W * 0.92, room * 0.94), cx = W / 2, cy = room / 2, orb = prm.look === 'orb', z = ((orb ? 0.56 : 1) * S) / 100, bump = 1 + 0.05 * Math.sin(Math.PI * k), X = (x) => cx + (x - 50) * z * bump, Y = (y) => cy + (y - 50) * z * bump;
    const A = RINGS[s[a].sign], B = RINGS[s[b].sign], pts = k <= 0 ? A : A.map(([x, y], i) => [mixN(x, B[i][0], e), mixN(y, B[i][1], e)]), d = poly(pts.map(([x, y]) => [X(x), Y(y)])), solid = !orb && prm.look !== 'line', w = 0.05 * S * (orb ? 0.7 : 1), shapes = [];
    if (orb) { const pulse = 0.5 + 0.5 * Math.sin(q * (ctx.d || 5) * 2.2); shapes.push({ d: disc(cx, cy, S * 0.49), fill: 'canvas' }, { d: disc(cx, cy, S * 0.49), fill: 'soft', op: 0.55 + 0.25 * (q >= 1 ? 0.5 : pulse) }, { d: disc(cx, cy, S * 0.47), stroke: 'accent', w: w * 0.4 }, { d: disc(cx, cy, S * 0.41), stroke: 'soft', w: w * 0.25 }); }
    shapes.push(solid ? { d, fill: 'accent' } : { d, stroke: orb ? 'ink' : 'accent', w: w * 0.9 });
    // what is drawn on the sign leaves in the first third of a change and the next one's comes in the last third
    const inner = (sign, op) => { if (op > 0) for (const [path, t] of SIGNS[sign].lines) shapes.push({ m: `translate(${X(0).toFixed(2)} ${Y(0).toFixed(2)}) scale(${(z * bump).toFixed(4)})`, kids: [{ d: path, stroke: solid ? 'accentInk' : orb ? 'ink' : 'accent', w: solid ? t * z : w * 0.8 }], op }); };
    inner(s[a].sign, 1 - clamp01(k / 0.3)); if (b !== a) inner(s[b].sign, clamp01((k - 0.7) / 0.3));
    const texts = []; if (named) for (const [i, op, dy] of k <= 0 ? [[a, 1, 0]] : [[a, 1 - clamp01(k / 0.45), -k], [b, clamp01((k - 0.5) / 0.4), 1 - k]]) if (s[i].name) texts.push({ text: s[i].name, x: cx, y: H - 1.15 * em + dy * 0.5 * em, face: 'display', size: H > 14 * em ? 'l' : 'm', max: W, op });
    paint(el, { shapes, texts }, { name: 'shape-morph', come: cameIn(q, ctx) });
  },
};
