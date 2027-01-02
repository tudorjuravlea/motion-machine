// emphasis/pen-stroke: a broad-nibbed pen draws an underline, a swash, a loop round the words or an arrow at them. It runs
// fast and thin on the straights, slows and swells in the turns, and tapers where it lands and lifts. The mark holds, then
// its tail follows the way it was drawn and is gone. Seeded from the words. Writes an SVG inside the slot; at p = 0 and
// p = 1 it writes nothing.
import { hash, random } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => (1 - Math.cos(Math.PI * clamp01(x))) / 2;
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  mark: { type: 'enum(underline|swash|loop|arrow)', default: 'loop', meaning: 'what the pen draws: a line under, a sweeping curve under, a loop round, or an arrow at the words' },
  color: { type: 'enum(accent|glow|ink|muted)', default: 'accent', meaning: 'the colour of the ink' },
  weight: { type: 'number', default: 0.13, meaning: 'the widest the stroke gets, in type sizes (0.05 to 0.28)' },
  swell: { type: 'number', default: 0.75, meaning: 'how far thick and thin differ, 0 is an even line (0 to 1)' },
  pace: { type: 'number', default: 0.34, meaning: 'the share of the beat the pen writes for (0.15 to 0.7)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

const cubic = (a, b, c, d) => Array.from({ length: 90 }, (_, i) => { const t = i / 89, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });

/** The strokes of a mark round the words' box (L R T B, em the type size), each a list of points in drawing order. */
function strokes(mark, { L, R, T, B }, em, rnd, F, floor) {
  const W = R - L, cx = (L + R) / 2, cy = (T + B) / 2, j = () => (rnd() - 0.5) * em * 0.08;
  if (mark === 'underline') return [cubic([L - em * 0.1, B + em * 0.1 + j()], [L + W * 0.3, B - em * 0.02], [L + W * 0.72, B + em * 0.02], [R + em * 0.15, B + em * 0.04 + j()])];
  if (mark === 'swash') {
    // as deep as the room over the next words allows
    const y = (v) => B + em * v * Math.min(1, Math.max(0.3, (floor - B) / (em * 0.4)));
    const a = cubic([L - em * 0.1, y(0.02)], [L + W * 0.25, y(0.42)], [L + W * 0.55, y(-0.08)], [R + em * 0.1, y(0.02)]);
    return [a.concat(cubic([R + em * 0.1, y(0.02)], [R + em * 0.42, y(0.08)], [R + em * 0.12, y(0.34)], [R - W * 0.28, y(0.27)]).slice(1))];
  }
  if (mark === 'arrow') {
    // from above and to the right, down in one bend to just over the last letters
    const tip = [R - Math.min(W * 0.2, em * 0.8), T - em * 0.02], tail = [Math.min(F.x1 - em * 0.2, tip[0] + em * 2), Math.max(F.y0 + em * 0.2, tip[1] - em * 1.05)];
    const c1 = [tail[0] - em * 0.75, tail[1] - em * 0.22], c2 = [tip[0] + em * 0.18, tip[1] - em * 0.75];
    const dir = Math.atan2(tip[1] - c2[1], tip[0] - c2[0]), barb = (side) => [tip[0] - Math.cos(dir + side) * em * 0.46, tip[1] - Math.sin(dir + side) * em * 0.46];
    const head = (side) => { const b = barb(side); return cubic(b, [b[0] + (tip[0] - b[0]) * 0.35, b[1] + (tip[1] - b[1]) * 0.3], [b[0] + (tip[0] - b[0]) * 0.7, b[1] + (tip[1] - b[1]) * 0.68], tip); };
    return [cubic(tail, c1, c2, tip), head(0.6), head(-0.6)];
  }
  // a squared-off oval: it clears the corners of the words and stays inside the frame and off the next line
  // the lower edge keeps its ink and a little air above the next words, even if it has to tuck in under the letters
  const half = (B - T) / 2, ry = half + em * 0.3, low = Math.max(half * 0.84, Math.min(ry, floor - cy - em * 0.19) / 1.04);
  const rx = Math.max(W / 2 + em * 0.12, Math.min(W / 2 + em * 0.55, cx - F.x0 - em * 0.2, F.x1 - cx - em * 0.2)), a0 = -2.2 + rnd() * 0.2, tilt = -0.012;
  const sq = (v) => Math.sign(v) * Math.abs(v) ** 0.68;
  return [Array.from({ length: 220 }, (_, i) => {
    const u = i / 219, a = a0 + u * Math.PI * 2 * 1.13, k = 0.97 + 0.06 * u + 0.008 * Math.sin(a * 2 + 1);
    const x = sq(Math.cos(a)) * rx * k, y = sq(Math.sin(a)) * (Math.sin(a) > 0 ? low : ry) * k;
    return [cx + x - y * tilt, cy + y + x * tilt * 0.6];
  })];
}

/** A stroke measured for the pen: points `gap` apart, the time each is reached (0..1) and the nib's width there (0..1). */
function write(pts, gap, swell) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len.at(-1), n = Math.max(8, Math.ceil(total / gap)), at = [];
  for (let i = 0, j = 1; i <= n; i++) {
    const s = (i / n) * total;
    while (j < pts.length - 1 && len[j] < s) j++;
    const k = clamp01((s - len[j - 1]) / (len[j] - len[j - 1] || 1));
    at.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k]);
  }
  const span = Math.max(2, Math.round(n * 0.05));
  const dir = (i) => { const a = at[Math.max(0, i - 2)], b = at[Math.min(n, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // how much it turns here, which slows the hand
  const turn = at.map((_, i) => { let t = dir(Math.min(n, i + span)) - dir(Math.max(0, i - span)); t = Math.atan2(Math.sin(t), Math.cos(t)); return Math.abs(t); });
  const time = [0], width = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, slow = clamp01(turn[i] * 1.6), ends = Math.min(1, u / 0.14, (1 - u) / 0.22);
    // a broad nib held at 40 degrees: wide across it, narrow along it
    const nib = Math.abs(Math.sin(dir(i) + 0.7));
    const body = 0.15 + 0.55 * nib + 0.3 * slow + 0.25 * Math.sin(Math.PI * u);
    width.push((1 - swell + swell * Math.min(1, body)) * (0.2 + 0.8 * Math.sqrt(clamp01(ends))));
    if (i) time.push(time[i - 1] + (0.6 + 1.4 * slow + 0.8 * (1 - clamp01(Math.min(u, 1 - u) / 0.1))));
  }
  return { at, width, time: time.map((t) => t / time[n]), total };
}

export default {
  name: 'pen-stroke',
  group: 'emphasis',
  dur: 2.8,
  params,
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const prm = { ...DEFAULTS, ...ctx.params }, doc = el.ownerDocument;
    const em = parseFloat(doc.defaultView.getComputedStyle(el).fontSize) || 40;
    const box = el.getBoundingClientRect(), k = box.width / w || 1;
    const range = doc.createRange(); range.selectNodeContents(el);
    const rs = [...range.getClientRects()].filter((r) => r.width > 0);
    const local = (l, r, t, b) => ({ L: (l - box.left) / k, R: (r - box.left) / k, T: (t - box.top) / k, B: (b - box.top) / k });
    const ink = rs.length ? local(Math.min(...rs.map((r) => r.left)), Math.max(...rs.map((r) => r.right)), Math.min(...rs.map((r) => r.top)), Math.max(...rs.map((r) => r.bottom))) : { L: 0, R: w, T: 0, B: h };
    const f = el.closest('[data-scene]')?.getBoundingClientRect() ?? box;
    const F = { x0: (f.left - box.left) / k, y0: (f.top - box.top) / k, x1: (f.right - box.left) / k };
    const mark = ['underline', 'swash', 'arrow'].includes(prm.mark) ? prm.mark : 'loop';
    const nibW = num(prm.weight, 0.13, 0.05, 0.28) * em, swell = num(prm.swell, 0.75, 0, 1);
    // where the next words below begin, so the ink never runs through them
    let floor = (f.bottom - box.top) / k;
    for (const other of el.closest('[data-scene]')?.querySelectorAll('[data-slot]') ?? []) {
      if (other === el || el.contains(other) || !other.textContent.trim()) continue;
      const top = (other.getBoundingClientRect().top - box.top) / k;
      if (top >= ink.B - em * 0.1) floor = Math.min(floor, top);
    }
    const list = strokes(mark, ink, em, random(hash(el.textContent || 'pen')), F, floor).map((pts) => write(pts, Math.max(1.2, nibW * 0.12), swell));
    // the pen's time is shared between the strokes by their length; the short head of an arrow still gets a moment
    const need = list.map((s) => s.total + em), all = need.reduce((a, b) => a + b, 0);
    const pace = num(prm.pace, 0.34, 0.15, 0.7), lift = Math.max(0.8, pace + 0.08);
    const head = smooth(q / pace) * 0.35 + clamp01(q / pace) * 0.65, tail = smooth((q - lift) / (1 - lift));
    let d = '', before = 0;
    list.forEach((s, i) => {
      const t0 = before / all, share = need[i] / all;
      before += need[i];
      const a = clamp01((tail - t0) / share), b = clamp01((head - t0) / share);
      if (b <= a) return;
      for (let j = 0; j < s.at.length; j++) {
        const t = s.time[j];
        if (t < a || t > b) continue;
        // the ink thins where the tail is catching it up
        const r = Math.max(0.6, (nibW / 2) * s.width[j] * (tail > 0 ? 0.3 + 0.7 * clamp01((t - a) * 8) : 1));
        const [x, y] = s.at[j];
        d += `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0z`;
      }
    });
    if (!d) return;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-pen-stroke');
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    svg.setAttribute('aria-hidden', 'true');
    const path = doc.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.style.fill = `var(--mm-color-${['glow', 'ink', 'muted'].includes(prm.color) ? prm.color : 'accent'})`;
    svg.append(path);
    if (doc.defaultView.getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.append(svg);
  },
};
