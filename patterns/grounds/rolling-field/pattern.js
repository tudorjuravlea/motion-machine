// grounds/rolling-field: a field of small rounded slats (or dots) on a floor seen in perspective. Waves roll through it,
// each one rising and leaning with them, the crests catching the accent, and once a cycle a broader swell crosses the
// whole field. The floor lies in the lower part of the frame. Pure in ctx.t; the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, FAR = 4.4, TONES = 6;
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const GROUND = {
  name: 'rolling-field',
  group: 'grounds',
  quiet: ['role', 'crest'],
  stillS: 4,
  params: {
    shape: { type: 'string', default: 'slat', meaning: 'what stands on the floor (slat or dot)' },
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the field at rest' },
    crest: { type: 'string', default: 'accent', meaning: 'the palette role the wave crests catch' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    across: { type: 'number', default: 18, meaning: 'how many stand across the nearest row of a wide frame (10 to 22)' },
    height: { type: 'number', default: 0.5, meaning: 'how high the waves lift them (0 to 1)' },
    cycle: { type: 'number', default: 12, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 3, meaning: 'another set of waves (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
    const cycle = num(v('cycle'), 6, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, rnd = random(num(v('seed'), 1, 99)), dot = v('shape') === 'dot';
    const wide = W >= H, dx = 2 / (num(v('across'), 10, 22) * (wide ? 1 : 0.6)), dz = dx * (wide ? 1.2 : 0.9), lift = num(v('height'), 0, 1) * 0.22;
    const horizon = H * (wide ? 0.54 : 0.57), drop = H * 1.07 - horizon, half = W / 2;
    // three trains of waves, each rolling a whole number of lengths a cycle
    const waves = [[2.2, 1.9, 0.55, 2], [-1.3, 3.1, 0.3, 3], [4.1, -0.8, 0.15, -4]].map(([kx, kz, a, laps]) => ({ kx: kx * (0.8 + 0.4 * rnd()), kz: kz * (0.8 + 0.4 * rnd()), a, w: TAU * laps * lap + rnd() * TAU }));
    const gust = -8 + 18 * lap;
    const wave = (X, Z) => {
      let y = 0;
      for (const w of waves) y += w.a * Math.sin(w.kx * X + w.kz * Z - w.w);
      return y;
    };
    const s = num(v('strength'), 0, 1), role = v('role'), crest = v('crest'), c0 = roleRgb(el, role), c1 = roleRgb(el, crest), under = roleRgb(el, 'canvas'), a0 = roomFor(el, role, true), a1 = roomFor(el, crest, true);
    const tones = Array.from({ length: TONES }, (_, i) => { const q = i / (TONES - 1); return { rgb: c0.map((n, k) => n + (c1[k] - n) * q), share: s * (a0 * 0.5 * (1 - q) + a1 * 0.9 * q) }; });
    x.lineCap = 'round';
    for (let r = Math.floor((FAR - 1) / dz); r >= 0; r--) {
      const Z = 1 + r * dz, near = 1 / Z, paths = tones.map(() => new Path2D()), reach = Math.ceil((Z * 1.06) / dx), fog = Math.min(1, ((FAR - Z) / (FAR - 1)) * 1.15 + 0.08);
      for (let i = -reach; i <= reach; i++) {
        const X = (i + (r % 2) * 0.5) * dx, swell = 1 + 0.9 * Math.exp(-(((X + 0.5 * Z - gust) / 0.8) ** 2)), y = wave(X, Z), Y = y * lift * swell;
        const q = Math.max(0, Math.min(1, (y * swell + 0.1) * 1.15)), q3 = q * q * (3 - 2 * q), path = paths[Math.round(q3 * (TONES - 1))];
        const sx = half + X * half * near, sy = horizon + drop * (1 - Y) * near;
        if (dot) {
          const rx = dx * half * near * (0.13 + 0.1 * q3);
          path.moveTo(sx + rx, sy); path.ellipse(sx, sy, rx, rx * 0.72, 0, 0, TAU);
        } else {
          const lean = (wave(X + 0.05, Z) - y) / 0.05 * lift * swell, tall = (0.06 + 0.05 * q3) * drop * near, side = Math.max(-0.9, Math.min(0.9, -lean * 2.4));
          path.moveTo(sx, sy); path.lineTo(sx + tall * Math.sin(side), sy - tall * Math.cos(side));
        }
      }
      const thick = dx * half * near * 0.16;
      tones.forEach((t, i) => {
        // mixed with the canvas here, not laid over it: pieces that overlap never add up to more than one of them
        const colour = hex(under.map((n, k) => n + (t.rgb[k] - n) * t.share * fog));
        if (dot) { x.fillStyle = colour; x.fill(paths[i]); } else { x.lineWidth = thick * (1 + (0.6 * i) / (TONES - 1)); x.strokeStyle = colour; x.stroke(paths[i]); }   // the crests swell too
      });
    }
  },
};
export default GROUND;
