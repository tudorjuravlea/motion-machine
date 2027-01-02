// grounds/needles: a field of compass needles that all turn to a point wandering on a closed path. The far ones hear of
// it later, so a wave runs through the field; round the point they grow long and take the accent. Pure in ctx.t.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, LEVELS = 7;
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * a)].map((v) => v.toString(16).padStart(2, '0')).join('');
const quiet = (f) => `radial-gradient(ellipse 72% 68% at 50% 50%, color-mix(in srgb, var(--mm-color-ink) ${f}%, transparent), var(--mm-color-ink) 100%)`;
const GROUND = {
  name: 'needles',
  group: 'grounds',
  stillS: 3,
  quiet: ['role', 'glow'],
  params: {
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the needles' },
    glow: { type: 'string', default: 'accent', meaning: 'the palette role of the ones near the point' },
    strength: { type: 'number', default: 0.95, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    spacing: { type: 'number', default: 0.055, meaning: 'between two needles, share of the frame\'s short side (0.025 to 0.15)' },
    length: { type: 'number', default: 0.76, meaning: 'a near needle\'s length, share of the spacing (0.2 to 0.95)' },
    lag: { type: 'number', default: 2.4, meaning: 'seconds the turn takes to cross the frame (0 to 6)' },
    cycle: { type: 'number', default: 14, meaning: 'seconds until the point is back where it began (6 to 60)' },
    seed: { type: 'number', default: 5, meaning: 'another path for the point (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H), rnd = random(num(v('seed'), 1, 99)), f1 = rnd() * TAU, f2 = rnd() * TAU, way = rnd() < 0.5 ? -1 : 1;
    const cycle = num(v('cycle'), 6, 60), turns = ctx.t / cycle, lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const point = (l) => { const a = way * TAU * l + f1, r = 1 + 0.22 * Math.sin(3 * a + f2); return [W * (0.5 + 0.31 * r * Math.cos(a)), H * (0.5 + 0.3 * r * Math.sin(a))]; };
    const gap = num(v('spacing'), 0.025, 0.15) * S, long = num(v('length'), 0.2, 0.95) * gap, late = num(v('lag'), 0, 6) / cycle, diag = Math.hypot(W, H);
    const [nx, ny] = point(lap), cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1, x0 = (W - (cols - 1) * gap) / 2, y0 = (H - (rows - 1) * gap) / 2;
    const paths = Array.from({ length: LEVELS + 1 }, () => new Path2D());
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const X = x0 + i * gap, Y = y0 + j * gap, far = Math.hypot(nx - X, ny - Y) / diag, [tx, ty] = point(lap - late * far);
        const dx = tx - X, dy = ty - Y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, near = Math.exp(-((d / (0.38 * S)) ** 2));
        // a ring of longer needles travels out with the news
        const ring = 0.5 + 0.5 * Math.cos(TAU * (far * 3.2 - 5 * lap));
        const half = (long / 2) * (0.55 + 0.2 * ring * ring + 0.36 * near), wide = gap * (0.048 + 0.04 * near), q = paths[Math.round(near * LEVELS)];
        q.moveTo(X + ux * half, Y + uy * half); q.lineTo(X - uy * wide, Y + ux * wide); q.lineTo(X - ux * half, Y - uy * half); q.lineTo(X + uy * wide, Y - ux * wide); q.closePath();
        q.moveTo(X + ux * half + wide * 0.9, Y + uy * half); q.arc(X + ux * half, Y + uy * half, wide * 0.9, 0, TAU);   // the head that points
      }
    }
    const strength = num(v('strength'), 0, 1), low = roleRgb(el, v('role')), hi = roleRgb(el, v('glow')), base = strength * roomFor(el, v('role'), true), top = strength * roomFor(el, v('glow'), true);
    for (let k = 0; k <= LEVELS; k++) {
      const q = k / LEVELS;
      x.fillStyle = hex(low.map((v0, i) => Math.round(v0 + (hi[i] - v0) * Math.min(1, q * 1.4))), base + (top - base) * q); x.fill(paths[k]);
    }
    if (!c.style.maskImage) c.style.maskImage = quiet(38);
  },
};
export default GROUND;
