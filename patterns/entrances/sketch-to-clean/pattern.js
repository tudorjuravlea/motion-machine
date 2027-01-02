// entrances/sketch-to-clean: a rough, slightly wrong pencil sketch of a simple drawing (a flow of boxes and circles, a
// phone, a chart) is drawn quickly, then snaps into its clean drawing line by line: each line jumps to where it should
// have been, passes it by a hair, settles, and a short spark marks it done. The sketch's error is seeded, so every seek
// draws the same wrong lines. The drawing fills the slot and stays; at p = 1 only the clean lines are there.
import { random } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const N = 192;   // points each line is measured at while it is wrong and on its way; landed, it is the true line
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => (1 - Math.cos(Math.PI * clamp01(x))) / 2;
const back = (x, s) => { const u = clamp01(x) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  drawing: { type: 'enum(flow|phone|chart)', default: 'flow', meaning: 'what is drawn: boxes and circles joined by arrows, a phone, or a chart' },
  error: { type: 'number', default: 1, meaning: 'how wrong the sketch is (0.3 to 2)' },
  size: { type: 'number', default: 0.86, meaning: 'how much of the slot the drawing fills (0.4 to 0.95)' },
  weight: { type: 'number', default: 1, meaning: 'how heavy the clean line is (0.5 to 2)' },
  mark: { type: 'enum(accent|glow|ink)', default: 'accent', meaning: 'the colour of the lines that lead the eye' },
  spark: { type: 'boolean', default: true, meaning: 'short strokes burst where a line lands' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

// Each line of a drawing is a list of corners; `m` marks the ones in the leading colour.
const line = (pts, m) => ({ pts, m });
const box = (x, y, w, h, r = 2, m) => {
  const pts = [], arc = (cx, cy, a0) => { for (let i = 0; i <= 18; i++) { const a = ((a0 + i * 5) * Math.PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  arc(x + w - r, y + r, -90); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, 90); arc(x + r, y + r, 180);
  pts.push(pts[0]);
  return line(pts, m);
};
const circle = (cx, cy, r, m) => line(Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * Math.PI * 2 - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }), m);
const head = (x, y, dx, dy, m) => line([[x - dx * 4 - dy * 3, y - dy * 4 + dx * 3], [x, y], [x - dx * 4 + dy * 3, y - dy * 4 - dx * 3]], m);
const arrow = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); return [line([[x0, y0], [x1, y1]], true), head(x1, y1, (x1 - x0) / l, (y1 - y0) / l, true)]; };

const DRAWINGS = {
  flow: (tall) => (tall
    ? { w: 50, h: 100, lines: [box(9, 2, 32, 20, 3), line([[16, 9], [34, 9]]), line([[16, 15], [28, 15]]), ...arrow(25, 25, 25, 36), circle(25, 51, 12), line([[19, 51], [23, 56], [32, 46]], true), ...arrow(25, 66, 25, 77), box(9, 80, 32, 18, 9)] }
    : { w: 112, h: 40, lines: [box(1, 8, 30, 24, 3), line([[8, 16], [24, 16]]), line([[8, 23], [19, 23]]), ...arrow(35, 20, 43, 20), circle(57, 20, 11), line([[52, 20], [55.5, 24.5], [63, 16]], true), ...arrow(72, 20, 80, 20), box(84, 10, 27, 20, 10)] }),
  phone: () => ({ w: 52, h: 100, lines: [box(2, 1, 48, 98, 9), line([[19, 7], [33, 7]]), circle(12, 19, 5), line([[21, 17], [43, 17]]), line([[21, 22], [35, 22]]), box(8, 31, 36, 27, 3), line([[9, 55], [20, 43], [27, 50], [33, 45], [43, 55]], true), circle(36, 38, 3, true), line([[8, 66], [44, 66]]), line([[8, 72], [36, 72]]), box(8, 80, 36, 10, 5, true), line([[20, 95], [32, 95]])] }),
  chart: () => ({ w: 100, h: 74, lines: [line([[6, 2], [6, 70]]), line([[6, 70], [98, 70]]), box(15, 48, 13, 22, 1), box(36, 38, 13, 32, 1), box(57, 43, 13, 27, 1), box(78, 24, 13, 46, 1), line([[17, 37], [42, 26], [62, 30], [85, 9]], true), head(85, 9, 0.74, -0.67, true), circle(42, 26, 2.2, true), circle(62, 30, 2.2, true)] }),
};

/** A line as `n` points spread evenly along it, so sketch and clean can be mixed point by point. */
function spread(pts, n) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len.at(-1);
  let j = 1;
  return { total, pts: Array.from({ length: n }, (_, i) => {
    const s = (i / (n - 1)) * total;
    while (j < pts.length - 1 && len[j] < s) j++;
    const k = clamp01((s - len[j - 1]) / (len[j] - len[j - 1] || 1));
    return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k];
  }) };
}

export default {
  name: 'sketch-to-clean',
  group: 'entrances',
  dur: 3.2,
  params,
  at(el, p, ctx) {
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const prm = { ...DEFAULTS, ...ctx.params };
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const doc = el.ownerDocument, make = (tag, into, attrs) => { const n = doc.createElementNS(NS, tag); for (const a in attrs) n.setAttribute(a, attrs[a]); into.append(n); return n; };
    const dr = (DRAWINGS[prm.drawing] ?? DRAWINGS.flow)(h > w);
    const size = num(prm.size, 0.86, 0.4, 0.95), s = Math.min((w * size) / dr.w, (h * size * 0.82) / dr.h);
    const ox = (w - dr.w * s) / 2, oy = (h - dr.h * s) / 2;
    const err = num(prm.error, 1, 0.3, 2), pen = s * 0.95 * num(prm.weight, 1, 0.5, 2) * Math.min(1.3, Math.max(0.8, 100 / Math.max(dr.w, dr.h)));
    const mark = `var(--mm-color-${['glow', 'ink'].includes(prm.mark) ? prm.mark : 'accent'})`;
    const rnd = random(`sketch-to-clean ${prm.drawing}`);
    const svg = make('svg', el, { class: 'mm-s2c', width: w, height: h, 'aria-hidden': 'true' });
    const n = dr.lines.length;
    const ghosts = make('g', svg, {}), lines = make('g', svg, {}), sparks = make('g', svg, {});
    dr.lines.forEach((ln, i) => {
      const clean = spread(ln.pts, N);
      const cx = clean.pts.reduce((a, c) => a + c[0], 0) / N, cy = clean.pts.reduce((a, c) => a + c[1], 0) / N;
      // the wrong version: moved, turned, mis-sized, and unsteady, with the ends not quite meeting
      const turn = (rnd() - 0.5) * 0.2 * err, sc = 1 + (rnd() - 0.5) * 0.24 * err, shift = Math.min(5, 2 + clean.total * 0.08) * err, tx = (rnd() - 0.5) * shift, ty = (rnd() - 0.5) * shift;
      const a = rnd() * 6.3, b = rnd() * 6.3, amp = Math.min(1.4, 0.1 + clean.total * 0.03) * err, over = (rnd() - 0.3) * 0.08 * err;
      const rough = clean.pts.map(([x, y], k) => {
        const u = k / (N - 1), v = u * (1 + over) - over / 2, dx = (x - cx) * sc, dy = (y - cy) * sc;
        const wob = (Math.sin(v * 7 + a) * 0.7 + Math.sin(v * 15 + b) * 0.35) * amp;
        const prev = clean.pts[Math.max(0, k - 1)], next = clean.pts[Math.min(N - 1, k + 1)], tl = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
        const ex = ((next[0] - prev[0]) / tl) * (v - u) * clean.total, ey = ((next[1] - prev[1]) / tl) * (v - u) * clean.total;
        return [cx + dx * Math.cos(turn) - dy * Math.sin(turn) + tx + ex - ((next[1] - prev[1]) / tl) * wob, cy + dx * Math.sin(turn) + dy * Math.cos(turn) + ty + ey + ((next[0] - prev[0]) / tl) * wob];
      });
      const d = (pts) => `M ${pts.map(([x, y]) => `${r1(ox + x * s)} ${r1(oy + y * s)}`).join(' L ')}`;
      const drawn = smooth((q - (i / n) * 0.3) / 0.11);                 // sketched one after another
      const from = 0.45 + (i / Math.max(1, n - 1)) * 0.4, t = clamp01((q - from) / 0.13), go = t >= 1 ? 1 : t <= 0 ? 0 : back(t, 2.2);
      if (drawn <= 0.03) return;
      const now = go === 1 ? ln.pts : clean.pts.map(([x, y], k) => [rough[k][0] + (x - rough[k][0]) * go, rough[k][1] + (y - rough[k][1]) * go]);
      const done = clamp01(t * 2), colour = `color-mix(in srgb, ${ln.m ? mark : 'var(--mm-color-ink)'} ${r1(done * 100)}%, var(--mm-color-muted))`;
      const path = make('path', lines, { d: d(now) });
      path.style.stroke = colour;
      path.style.strokeWidth = `${r1(pen * (0.68 + 0.32 * done))}px`;
      if (drawn < 1) { const len = path.getTotalLength(); path.style.strokeDasharray = `${r1(drawn * len)} ${r1(len + 10)}`; }
      if (t > 0 && q < 1) {
        const fade = 1 - clamp01((q - from - 0.06) / 0.14);
        if (fade > 0) make('path', ghosts, { d: d(rough) }).style.cssText = `stroke:var(--mm-color-muted);stroke-width:${r1(pen * 0.4)}px;opacity:${(fade * 0.45).toFixed(3)}`;
        // the spark of a line landing: three short strokes off its first end
        const u = clamp01((q - from - 0.07) / 0.1);
        if (prm.spark !== false && prm.spark !== 'false' && u > 0 && u < 1) {
          const [x, y] = clean.pts[0], away = Math.atan2(y - cy || -1, x - cx || 0);
          for (const off of [-0.75, 0, 0.75]) {
            const c = Math.cos(away + off), z = Math.sin(away + off), r0 = pen * (1.6 + u * 3), r2 = r0 + pen * 2.4 * (1 - u);
            make('line', sparks, { x1: r1(ox + x * s + c * r0), y1: r1(oy + y * s + z * r0), x2: r1(ox + x * s + c * r2), y2: r1(oy + y * s + z * r2) }).style.cssText = `stroke:${mark};stroke-width:${r1(pen * 0.6)}px`;
          }
        }
      }
    });
  },
};
