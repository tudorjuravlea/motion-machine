// grounds/contours: a living height map. Thin smooth contour lines of a hilly land slowly reshape, every fifth line
// heavier; they rise from flat in the scene's first second, and a pulse of accent runs along one height, echoing on the
// heights either side. Real iso-lines at frame width; pure in ctx.t and ctx.u; the same again every `cycle` seconds.
import { groundCanvas, loopNoise, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const noises = new Map();
const noise = (seed) => { if (!noises.has(seed)) noises.set(seed, loopNoise(seed, 0.55)); return noises.get(seed); };
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
// which two sides of a cell (0 top, 1 right, 2 bottom, 3 left) a line joins, for each set of corners above it
const JOINS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];
const WAKE = 6;
const GROUND = {
  name: 'contours',
  group: 'grounds',
  quiet: ['role', 'pulse'],
  stillS: 5,
  params: {
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the contour lines' },
    pulse: { type: 'string', default: 'accent', meaning: 'the palette role of the pulse that runs along one height' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    lines: { type: 'number', default: 16, meaning: 'how many heights are drawn between the lowest and the highest ground (6 to 30)' },
    hills: { type: 'number', default: 2.4, meaning: 'how many hills fit the short side of the frame (1 to 6)' },
    cycle: { type: 'number', default: 20, meaning: 'seconds until the picture is the first one again (8 to 60)' },
    seed: { type: 'number', default: 12, meaning: 'another land (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
    const cycle = num(v('cycle'), 8, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, n = noise(num(v('seed'), 1, 99)), D = Math.min(W, H);
    const up = num(ctx.u ?? 1, 0, 1), rise = 0.3 + 0.7 * (1 - (1 - up) ** 2), scale = num(v('hills'), 1, 6), step = 0.62 / num(v('lines'), 6, 30);
    // the land is sampled on every other point and filled in between with a smooth curve: as round, and four times less work
    const mx2 = Math.ceil((W / D) * 33), my2 = Math.ceil((H / D) * 33), nx = mx2 * 2, ny = my2 * 2, cw = W / nx, ch = H / ny, field = new Float64Array((nx + 1) * (ny + 1)), wide = mx2 + 3;
    const coarse = new Float64Array(wide * (my2 + 3)), half = (p0, p1, p2, p3) => (9 * (p1 + p2) - p0 - p3) / 16;
    for (let j = 0, at = 0; j < my2 + 3; j++) for (let i = 0; i < wide; i++, at++) {
      const a = ((i - 1) * 2 * cw / D) * scale, b = ((j - 1) * 2 * ch / D) * scale;
      coarse[at] = 0.5 + rise * (0.82 * n(a, b, lap) + 0.18 * n(a * 2.1 + 40, b * 2.1 + 9, lap) - 0.5) * 1.15;
    }
    const rows = new Float64Array((nx + 1) * (my2 + 3));
    for (let j = 0; j < my2 + 3; j++) for (let i = 0; i <= nx; i++) {
      const o = j * wide + (i >> 1) + 1;
      rows[j * (nx + 1) + i] = i & 1 ? half(coarse[o - 1], coarse[o], coarse[o + 1], coarse[o + 2]) : coarse[o];
    }
    for (let j = 0; j <= ny; j++) for (let i = 0, w = nx + 1; i <= nx; i++) {
      const o = ((j >> 1) + 1) * w + i;
      field[j * w + i] = j & 1 ? half(rows[o - w], rows[o], rows[o + w], rows[o + 2 * w]) : rows[o];
    }
    const chosen = Math.round(0.5 / step), paths = new Map();
    const path = (key) => { let q = paths.get(key); if (!q) paths.set(key, (q = new Path2D())); return q; };
    const pt = [0, 0];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const o = j * (nx + 1) + i, a = field[o], b = field[o + 1], c = field[o + nx + 2], d = field[o + nx + 1], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
      for (let k = Math.ceil(lo / step); k * step < hi; k++) {
        const L = k * step, join = JOINS[(a > L) | ((b > L) << 1) | ((c > L) << 2) | ((d > L) << 3)];
        const side = (s) => { pt[0] = (i + (s === 0 ? (L - a) / (b - a) : s === 2 ? (L - d) / (c - d) : s === 1 ? 1 : 0)) * cw; pt[1] = (j + (s === 1 ? (L - b) / (c - b) : s === 3 ? (L - a) / (d - a) : s === 2 ? 1 : 0)) * ch; return pt; };
        for (let s = 0; s < join.length; s += 2) {
          const [x0, y0] = side(join[s]), [x1, y1] = side(join[s + 1]), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          let key = k % 5 === 0 ? 'heavy' : 'fine';
          const line = path(key);
          line.moveTo(x0, y0); line.lineTo(x1, y1);
          if (Math.abs(k - chosen) > 1) continue;
          // the pulse crosses from the top left; behind its head a wake fades, later and fainter on the heights beside it
          const behind = (((lap * 2 - (mx + 0.6 * my) / (W + 0.6 * H) - (k === chosen ? 0 : 0.06)) % 1) + 1) % 1, lit = Math.round(WAKE * Math.exp(-behind * 4.5) * Math.min(1, behind * 60));
          if (!lit && k !== chosen) continue;
          key = `${k === chosen ? 'run' : 'echo'} ${lit}`;
          const glow = path(key);
          glow.moveTo(x0, y0); glow.lineTo(x1, y1);
        }
      }
    }
    const role = v('role'), accent = v('pulse'), s = num(v('strength'), 0, 1), lineA = s * roomFor(el, role, true), pulseA = s * roomFor(el, accent, true);
    const lineC = hex(roleRgb(el, role)), pulseC = hex(roleRgb(el, accent));
    x.lineCap = 'butt';
    const stroke = (q, colour, width, alpha) => { x.strokeStyle = colour; x.lineWidth = width * D; x.globalAlpha = alpha; x.stroke(q); };
    for (const [key, q] of paths) {
      const [kind, level] = key.split(' '), i = Number(level);
      if (kind === 'fine') stroke(q, lineC, 0.0017, lineA * 0.62);
      else if (kind === 'heavy') stroke(q, lineC, 0.0036, lineA * 0.9);
      else {
        const glow = i / WAKE, part = kind === 'run' ? 1 : 0.5;
        if (kind === 'run') stroke(q, pulseC, 0.0033, pulseA * 0.6 * (1 - i / WAKE));
        if (i) { stroke(q, pulseC, 0.012, pulseA * 0.24 * glow * part); stroke(q, pulseC, 0.005, pulseA * glow * part); }
      }
    }
    x.globalAlpha = 1;
  },
};
export default GROUND;
