// emphasis/scribble-fill: a block behind the words is coloured in by hand with one long back-and-forth pen stroke that
// leaves small honest gaps; it holds, then the pen takes the ink back in the order it laid it. One block for each line of
// the text (or one oval round it all), seeded from the words, so every seek draws the same stroke. The stroke lies behind
// the words. Writes an SVG inside the slot; at p = 0 and p = 1 it writes nothing.
import { hash, random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => (1 - Math.cos(Math.PI * clamp01(x))) / 2;
const NS = 'http://www.w3.org/2000/svg';
const DRAW = 0.52, LIFT = 0.82;
const r1 = (x) => Math.round(x * 10) / 10;
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };

const params = {
  color: { type: 'enum(accent|glow|muted|ink)', default: 'accent', meaning: 'the colour of the pen' },
  strength: { type: 'number', default: 0.5, meaning: 'how solid the ink is behind the words (0.15 to 1)' },
  shape: { type: 'enum(block|oval)', default: 'block', meaning: 'a slab behind each line, or one oval round all of it' },
  nib: { type: 'number', default: 0.16, meaning: 'the width of the pen in type sizes (0.06 to 0.4)' },
  gaps: { type: 'number', default: 0.25, meaning: 'how much paper shows between the strokes (0 to 1)' },
  slant: { type: 'number', default: 62, meaning: 'the angle the hand strokes at, in degrees (20 to 90)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** The back-and-forth path that colours a shape: lines at `slant`, `step` apart, turned round at each edge. */
function scribble(inside, { cx, cy, hw, hh }, slant, step, jit, rnd) {
  const a = (slant * Math.PI) / 180, dx = Math.cos(a), dy = -Math.sin(a), nx = -dy, ny = dx;   // d: along a stroke, n: from one to the next
  const reach = Math.abs(hw * nx) + Math.abs(hh * ny), far = Math.abs(hw * dx) + Math.abs(hh * dy);
  const ends = [];
  for (let o = -reach + step * 0.6; o < reach; o += step * (0.85 + rnd() * 0.3)) {
    let lo = null, hi = null;
    for (let s = -far; s <= far; s += 2) {
      if (!inside(cx + nx * o + dx * s, cy + ny * o + dy * s)) continue;
      if (lo === null) lo = s; hi = s;
    }
    if (lo === null || hi - lo < step) continue;
    const at = (s, off) => [cx + nx * off + dx * s, cy + ny * off + dy * s];
    ends.push([at(hi + (rnd() - 0.4) * jit, o + (rnd() - 0.5) * step * 0.25), at(lo - (rnd() - 0.4) * jit, o + (rnd() - 0.5) * step * 0.25)]);
  }
  if (!ends.length) return '';
  const P = (p) => `${r1(p[0])} ${r1(p[1])}`;
  let d = `M ${P(ends[0][1])}`, from = ends[0][1];
  ends.forEach(([top, low], i) => {
    // up the stroke with a slight bow of the wrist, then back down to the next foot
    const up = [(from[0] + top[0]) / 2 + nx * (rnd() - 0.35) * step * 0.7, (from[1] + top[1]) / 2 + ny * (rnd() - 0.35) * step * 0.7];
    d += ` Q ${P(up)} ${P(top)}`;
    const next = ends[i + 1]?.[1] ?? low;
    const down = [(top[0] + next[0]) / 2, (top[1] + next[1]) / 2];
    d += ` C ${P([top[0] + nx * step * 0.4 + dx * step * 0.25, top[1] + ny * step * 0.4 + dy * step * 0.25])} ${P(down)} ${P(next)}`;
    from = next;
  });
  return d;
}

export default {
  name: 'scribble-fill',
  group: 'emphasis',
  dur: 2.8,
  params,
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const prm = { ...DEFAULTS, ...ctx.params };
    const doc = el.ownerDocument, em = parseFloat(doc.defaultView.getComputedStyle(el).fontSize) || 40;
    const box = el.getBoundingClientRect(), k = box.width / w || 1;
    const range = doc.createRange(); range.selectNodeContents(el);
    let lines = [];
    for (const r of [...range.getClientRects()].filter((r) => r.width > 0).sort((a, b) => a.top - b.top)) {
      const l = lines.at(-1), R = { L: (r.left - box.left) / k, R: (r.right - box.left) / k, T: (r.top - box.top) / k, B: (r.bottom - box.top) / k };
      if (l && R.T < l.B - (R.B - R.T) / 2) { l.L = Math.min(l.L, R.L); l.R = Math.max(l.R, R.R); l.B = Math.max(l.B, R.B); } else lines.push(R);
    }
    if (!lines.length) lines = [{ L: 0, R: w, T: 0, B: h }];
    const oval = prm.shape === 'oval';
    if (oval) lines = [{ L: Math.min(...lines.map((l) => l.L)), R: Math.max(...lines.map((l) => l.R)), T: lines[0].T, B: lines.at(-1).B }];
    const nib = num(prm.nib, 0.16, 0.06, 0.4) * em, gaps = num(prm.gaps, 0.25, 0, 1), slant = num(prm.slant, 62, 20, 90);
    const rnd = random(hash(el.textContent || 'shape'));
    const ds = lines.map((l) => {
      const cx = (l.L + l.R) / 2, cy = (l.T + l.B) / 2 + em * 0.02, ph = rnd() * 6;
      const hw = (l.R - l.L) / 2 * (oval ? 1.22 : 1) + em * (oval ? 0.3 : 0.16), hh = oval ? (l.B - l.T) / 2 * 1.18 + em * 0.1 : Math.min((l.B - l.T) * 0.4, em * 0.5);
      const inside = oval
        ? (x, y) => ((x - cx) / hw) ** 2 + ((y - cy) / hh) ** 2 <= 1
        : (x, y) => Math.abs(x - cx) <= hw && Math.abs(y - cy - Math.sin((x - cx) / (em * 1.6) + ph) * em * 0.03) <= hh;
      return scribble(inside, { cx, cy, hw: hw + 2, hh: hh + em * 0.05 }, slant, nib * (1.2 + gaps * 1.1), nib * 1.1, rnd);
    }).filter(Boolean);
    if (!ds.length) return;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-scribble-fill');
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    svg.setAttribute('aria-hidden', 'true');
    svg.style.opacity = String(num(prm.strength, 0.5, 0.15, 1));
    const paths = ds.map((d) => {
      const path = doc.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.style.stroke = `var(--mm-color-${['glow', 'muted', 'ink'].includes(prm.color) ? prm.color : 'accent'})`;
      path.style.strokeWidth = `${r1(nib)}px`;
      svg.append(path);
      return path;
    });
    if (doc.defaultView.getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.isolation = 'isolate';
    el.append(svg);
    const lens = paths.map((x) => x.getTotalLength()), total = lens.reduce((a, b) => a + b, 0);
    // laid down from the first foot; taken back from the same end, faster
    const head = smooth(q / DRAW) * total, tail = smooth((q - LIFT) / (1 - LIFT)) * total;
    let at = 0;
    paths.forEach((path, i) => {
      const len = lens[i], a = Math.min(len, Math.max(0, tail - at)), b = Math.min(len, Math.max(0, head - at));
      at += len;
      if (b - a < 0.5) { path.style.display = 'none'; return; }
      path.style.strokeDasharray = `${r1(b - a)} ${r1(len + 10)}`;
      path.style.strokeDashoffset = String(r1(-a));
    });
  },
};
