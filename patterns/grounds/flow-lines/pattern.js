// grounds/flow-lines: a field of hair-thin parallel lines that sway like long grass in slow wind; a gust runs along them
// once a lap, and round a slow wandering point they part and take the accent. Pure in ctx.t, the same every `cycle` seconds.
import { groundCanvas, loopNoise, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, LEVELS = 6;
const noises = new Map();
const noise = (seed) => { if (!noises.has(seed)) noises.set(seed, loopNoise(seed, 0.8)); return noises.get(seed); };
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * a)].map((v) => v.toString(16).padStart(2, '0')).join('');
const quiet = (f) => `radial-gradient(ellipse 72% 68% at 50% 50%, color-mix(in srgb, var(--mm-color-ink) ${f}%, transparent), var(--mm-color-ink) 100%)`;
const GROUND = {
  name: 'flow-lines',
  group: 'grounds',
  stillS: 4,
  quiet: ['role', 'glow'],
  params: {
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the lines' },
    glow: { type: 'string', default: 'accent', meaning: 'the palette role they take round the wandering point' },
    strength: { type: 'number', default: 0.8, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    lines: { type: 'number', default: 76, meaning: 'how many lines cross the frame (20 to 200)' },
    sway: { type: 'number', default: 0.06, meaning: 'how far the lines lean in the wind, share of the frame\'s short side (0 to 0.15)' },
    angle: { type: 'number', default: 82, meaning: 'the way the lines run, in degrees from level (0 to 180)' },
    cycle: { type: 'number', default: 16, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 7, meaning: 'another arrangement of the same field (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H), n = noise(num(v('seed'), 1, 99));
    const turns = ctx.t / num(v('cycle'), 6, 60), lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const th = (num(v('angle'), 0, 180) * Math.PI) / 180, ax = Math.cos(th), ay = -Math.sin(th), bx = -ay, by = ax;   // a: along a line, b: across
    const along = Math.abs(W * ax) + Math.abs(H * ay), across = Math.abs(W * bx) + Math.abs(H * by);
    const count = Math.round(num(v('lines'), 20, 200)), gap = across / count, amp = num(v('sway'), 0, 0.15) * S, steps = 30, R = 0.26 * S;
    const px = W * (0.5 + 0.38 * Math.cos(TAU * lap + 2.5)), py = H * (0.5 + 0.34 * Math.sin(TAU * lap + 2.5));
    const pa = (px - W / 2) * ax + (py - H / 2) * ay, pb = (px - W / 2) * bx + (py - H / 2) * by, gust = -0.5 + 2 * lap;
    const strength = num(v('strength'), 0, 1), low = roleRgb(el, v('role')), hi = roleRgb(el, v('glow'));
    const rest = new Path2D(), faint = new Path2D(), lit = Array.from({ length: LEVELS }, () => new Path2D());
    const X = new Float64Array(steps + 1), Y = new Float64Array(steps + 1), G = new Float64Array(steps + 1);
    for (let i = -2; i < count + 2; i++) {
      const b0 = (i + 0.5) * gap - across / 2;
      for (let j = 0; j <= steps; j++) {
        const u = j / steps, a = (u - 0.5) * along * 1.06, wind = 1 + 1.4 * Math.exp(-(((u + 0.25 * (b0 / across) - gust) / 0.16) ** 2));
        let b = b0 + amp * wind * (3.2 * (n(u * 1.5, b0 / S * 2.1, lap) - 0.5) + 0.22 * Math.sin(TAU * (u * 0.9 + b0 / S * 0.8 - 2 * lap)));
        const da = (a - pa) / (1.7 * R), db = (b - pb) / R, near = Math.exp(-da * da - db * db);
        b += 0.85 * R * db * Math.exp(-da * da - db * db * 0.8);   // the lines part round the point
        X[j] = W / 2 + a * ax + b * bx; Y[j] = H / 2 + a * ay + b * by; G[j] = near;
      }
      // each stretch goes to one brightness only, so no line is ever painted twice
      const deep = i % 3 === 1 ? 1 : 0;
      for (let j = 1, was = -1; j < steps; j++) {
        const level = Math.round(Math.min(1, G[j] * 1.5) * LEVELS), path = level ? lit[level - 1] : deep ? faint : rest;
        const key = level ? level + 1 : deep;
        if (key !== was) path.moveTo((X[j - 1] + X[j]) / 2, (Y[j - 1] + Y[j]) / 2);
        path.quadraticCurveTo(X[j], Y[j], (X[j] + X[j + 1]) / 2, (Y[j] + Y[j + 1]) / 2);
        was = key;
      }
    }
    const base = strength * roomFor(el, v('role'), true), top = strength * roomFor(el, v('glow'), true), thin = Math.max(1, S / 760);
    x.lineCap = 'butt'; x.lineWidth = thin;
    x.strokeStyle = hex(low, base); x.stroke(rest);
    x.strokeStyle = hex(low, base * 0.55); x.stroke(faint);
        for (let k = 0; k < LEVELS; k++) {
      const q = (k + 1) / LEVELS;
      x.strokeStyle = hex(low.map((v0, i) => Math.round(v0 + (hi[i] - v0) * Math.min(1, q * 1.5))), base + (top - base) * q); x.lineWidth = thin * (1 + 0.8 * q); x.stroke(lit[k]);
    }
    if (!c.style.maskImage) c.style.maskImage = quiet(34);
  },
};
export default GROUND;
