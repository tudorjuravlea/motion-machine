// data/journey: how it feels, step by step. The steps of a journey stand in a row and one smooth line over them is the mood,
// drawn as the story goes; its lowest and highest points carry a few words. The figures are how people said it felt.
import { box, cameIn, circle, clamp01, clock, line, list, out3, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_STAGES = 7;
/** The steps written `Find it: 3 | Pay: -4 no receipt`: a name, a mood from -5 to 5, and what happened there if it matters. */
export const stagesOf = (text) => list(text).slice(0, MAX_STAGES).map((r) => { const m = /^(.*?):\s*([-−]?\d+(?:\.\d+)?)\s*(.*)$/.exec(r); return m ? { name: m[1].trim(), v: Math.max(-5, Math.min(5, Number(m[2].replace('−', '-')))), note: m[3].trim() } : null; }).filter(Boolean);
/** A smooth line through the points that never goes past a neighbour: flat at every turn. */
export function moodLine(pts, per = 16) {
  const n = pts.length, d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0])), m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))), out = [];
  for (let i = 0; i < n - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0; for (let k = 0; k < per; k++) { const t = k / per, a = t * t; out.push([x0 + h * t, (2 * a * t - 3 * a + 1) * y0 + (a * t - 2 * a + t) * h * m[i] + (-2 * a * t + 3 * a) * y1 + (a * t - a) * h * m[i + 1]]); } }
  return [...out, pts[n - 1]];
}

export default {
  name: 'journey',
  group: 'data',
  contactsOf: (prm, { d }) => { const s = stagesOf(prm?.stages), n = s.length, low = s.reduce((a, x, i) => (x.v < s[a].v ? i : a), 0); return n > 1 ? sounds(d, s.map((_, i) => [0.06 + (0.8 * i) / (n - 1), i === low ? 'pop' : 'tick', i === low ? undefined : -4])) : []; },
  dur: 5,
  params: {
    stages: { type: 'string', default: '', meaning: 'the steps: `Find it: 3 | Pay: -4 no receipt | Get it: 4`, a mood from -5 (awful) to 5 (great) and, if it matters, what happened; two to seven' },
    pick: { type: 'number', default: 0, meaning: 'the step in the accent, counted from 1; 0 takes the lowest one' },
    moods: { type: 'string', default: 'Good | Bad', meaning: 'the names of the top and the foot of the picture' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, st = stagesOf(prm.stages), { W, H, em } = sizeOf(el), n = st.length;
    if (!W || n < 2) { el.replaceChildren(); return; }
    const q = clock(p, ctx), low = st.reduce((a, x, i) => (x.v < st[a].v ? i : a), 0), pick = Math.min(n, Math.round(Number(prm.pick) || 0)) - 1, hero = pick >= 0 ? pick : low, cw = W / n, names = 2.7 * em, y0 = 2.4 * em, y1 = H - names - 2.6 * em, mid = (y0 + y1) / 2, X = (i) => cw * (i + 0.5), Y = (v) => mid - (v / 5) * ((y1 - y0) / 2);
    const curve = moodLine(st.map((s, i) => [X(i), Y(s.v)])), go = clamp01((q - 0.06) / 0.8), upto = go * (curve.length - 1), whole = Math.floor(upto), head = curve.slice(0, whole + 1);
    if (whole < curve.length - 1) { const t = upto - whole, a = curve[whole], b = curve[whole + 1]; head.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    const [up = '', down = ''] = String(prm.moods ?? 'Good | Bad').split('|').map((s) => s.trim()), shapes = [{ d: box(X(hero) - cw / 2, 0, cw, H, 0.4 * em), fill: 'soft', op: clamp01((go * (n - 1) - hero + 0.15) / 0.15) }, { d: line(0, mid, W, mid), stroke: 'hush', w: 0.09 * em, dash: [0.3 * em, 0.4 * em] }], texts = [{ text: up, x: 0, y: 0.75 * em, ax: 0, role: 'ink' }, { text: down, x: 0, y: H - names - 0.55 * em, ax: 0, role: 'ink' }];
    if (head.length > 1) shapes.push({ d: poly(head, false), stroke: 'ink', w: 0.24 * em });
    st.forEach((s, i) => {
      const k = out3(clamp01((go * (n - 1) - i + 0.24) / 0.24)), on = i === hero;
      texts.push({ text: s.name, x: X(i), y: H - names * 0.45, face: on ? 'display' : 'text', role: k > 0.5 ? 'ink' : 'muted', max: cw * 0.94 });
      if (k <= 0) return;
      shapes.push({ d: circle(X(i), Y(s.v), 0.42 * em * k), fill: on ? 'accent' : 'canvas', stroke: 'ink', w: 0.16 * em });
      if (s.note) { const lean = i === 0 ? 0.25 : i === n - 1 ? 0.75 : 0.5; texts.push({ text: s.note, x: X(i), y: Y(s.v) + (s.v >= 0 ? -0.8 : 0.8) * em, ax: lean, ay: s.v >= 0 ? 1 : 0, plate: on ? 'accent' : 'surface', max: Math.max(cw * 1.5, 6 * em), op: k }); }
    });
    paint(el, { shapes, texts }, { name: 'journey', come: cameIn(q, ctx) });
  },
};
