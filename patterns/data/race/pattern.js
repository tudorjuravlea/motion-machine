// data/race: a ranking that runs through the years. Each row is a name and its figure for every year given; between two
// years a figure moves in a straight line, and a bar changes places only when its figure has passed the other's, over a
// short overlap, so two names are never read on top of each other for long. The year stands large at the foot.
// The bars start at zero and share one scale. In a deck, and at the end, it stands on the last year.
import { box, clamp01, clock, inOut, line, list, mixN, numbers, out3, paint, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_ROWS = 10;
/** The rows written `Name: 1, 2, 3 | Name: …`, each with one figure for every year; a short row keeps its last figure. */
export function rowsOf(text, years) {
  return list(text).map((r) => { const at = r.lastIndexOf(':'), v = numbers(r.slice(at + 1)); return { name: r.slice(0, at).trim(), v: Array.from({ length: years }, (_, i) => v[Math.min(i, v.length - 1)] ?? 0) }; }).filter((r) => r.name).slice(0, MAX_ROWS);
}
const at = (v, k) => { const i = Math.min(v.length - 1, Math.floor(k)), j = Math.min(v.length - 1, i + 1); return mixN(v[i], v[j], k - i); };
const orderAt = (rows, k) => rows.map((r, i) => [i, at(r.v, k)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i);
/** Each row's figure and place (0 is the top; between two whole places while it passes another) at k, counted in years. */
export function standing(rows, k, soft = 0.12) {
  const n = 7, out = rows.map((r) => ({ name: r.name, v: at(r.v, k), place: 0 })), last = Math.max(0, (rows[0]?.v.length ?? 1) - 1);
  for (let s = 0; s < n; s++) orderAt(rows, Math.min(last, Math.max(0, k + (s / (n - 1) - 0.5) * 2 * soft * (k >= last || k <= 0 ? 0 : 1)))).forEach((i, p) => { out[i].place += p / n; });
  return out;
}
/** A figure as it is written: whole, or with one decimal when the data has decimals. */
const put = (v, dec, unit) => (/^[$€£]/.test(unit) ? unit[0] : '') + v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + unit.replace(/^[$€£]/, '');

export default {
  name: 'race',
  group: 'data',
  // what is heard: the bars drawn out, then each year as it comes round
  contactsOf: (prm, { d }) => { const n = String(prm?.years ?? '').split(',').filter((s) => s.trim()).length; return n ? sounds(d, [[0.02, 'slide', -5]], Array.from({ length: Math.max(0, n - 1) }, (_, i) => [0.14 + (0.8 * (i + 1)) / (n - 1), 'tick', -6])) : []; },
  dur: 6,
  params: {
    years: { type: 'string', default: '', meaning: 'the years (or months, or rounds), a comma list in order' },
    rows: { type: 'string', default: '', meaning: 'who runs: `Name: 1, 2, 3 | Name: 2, 2, 4`, one figure for each year, up to ten names' },
    pick: { type: 'string', default: '', meaning: 'the name followed in the accent; empty follows whoever ends first' },
    unit: { type: 'string', default: '', meaning: 'what the figures are in: `$` stands before the figure, anything else after it' },
    show: { type: 'number', default: 6, meaning: 'how many places are in view, 2 to 10' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, years = String(prm.years ?? '').split(',').map((s) => s.trim()).filter(Boolean), rows = rowsOf(prm.rows, years.length);
    const { W, H, u } = sizeOf(el);
    if (!W || !rows.length || !years.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), arrive = out3(q / 0.12), k = clamp01((q - 0.14) / 0.8) * (years.length - 1), st = standing(rows, k);
    const show = Math.min(rows.length, Math.max(2, Math.min(MAX_ROWS, Math.round(Number(prm.show ?? 6))))), foot = Math.max(11 * u, H * 0.13), each = (H - foot) / show;
    const top = Math.max(...st.map((s) => s.v), 1e-9), pick = String(prm.pick ?? '').trim() || rows[orderAt(rows, years.length - 1)[0]].name, unit = String(prm.unit ?? '');
    const dec = rows.some((r) => r.v.some((v) => v % 1)) ? 1 : 0, wide = W > H * 1.2, nameW = wide ? W * 0.2 : 0, room = (W - nameW) * (wide ? 0.82 : 0.74), h = each * (wide ? 0.62 : 0.42), shapes = [], texts = [];
    for (const s of st.sort((a, b) => b.place - a.place)) {
      const seen = clamp01((show - 0.35 - s.place) / 0.35) * arrive;
      if (seen <= 0) continue;
      const y = s.place * each, w = Math.max(u * 0.6, (s.v / top) * room * arrive), hero = s.name === pick, by = y + (wide ? (each - h) / 2 : each * 0.44);
      shapes.push({ d: box(nameW, by, w, h, u * 0.6), fill: hero ? 'accent' : 'surface', op: seen }, ...(hero ? [] : [{ d: box(nameW, by, u * 0.7, h), fill: 'ink', op: seen }]));
      texts.push({ text: s.name, x: wide ? nameW - 2 * u : 0, y: wide ? by + h / 2 : by - 0.6 * u, ax: wide ? 1 : 0, ay: wide ? 0.5 : 1, face: hero ? 'display' : 'text', max: wide ? nameW : 0, op: seen },
        { text: put(s.v, dec, unit), x: nameW + w + 1.6 * u, y: by + h / 2, ax: 0, face: 'display', role: 'ink', op: seen });
    }
    const i = Math.min(years.length - 1, Math.round(k)), x1 = W * 0.62;
    shapes.push({ d: line(0, H - u, x1, H - u), stroke: 'hush', w: u * 0.5 }, { d: line(0, H - u, x1 * (years.length > 1 ? k / (years.length - 1) : 1), H - u), stroke: 'accent', w: u * 0.8, op: arrive });
    texts.push({ text: years[i], x: W, y: H - u, ax: 1, ay: 1, size: 'xl', face: 'display', op: inOut(q / 0.1) });
    paint(el, { shapes, texts }, { name: 'race' });
  },
};
