// grounds/starfield: three depths of stars stream gently towards the viewer and twinkle, the nearest few with a fine
// glint. With `jump` set, at that second they stretch into long streaks, rush for about a second and settle again.
// Quieter where the words stand. Pure in ctx.t and ctx.u; the calm drift is the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, NEAR = 0.2, LEVELS = 8;
const smooth = (t) => { const q = num(t, 0, 1); return q * q * (3 - 2 * q); };
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const GROUND = {
  name: 'starfield',
  group: 'grounds',
  quiet: ['role', 'tint'],
  stillS: 4,
  params: {
    role: { type: 'string', default: 'ink', meaning: 'the palette role of most stars' },
    tint: { type: 'string', default: 'accent', meaning: 'the palette role of one star in four' },
    strength: { type: 'number', default: 0.95, meaning: 'how strong they are, as a share of the most that leaves the words readable (0 to 1)' },
    count: { type: 'number', default: 800, meaning: 'how many stars there are (100 to 2000)' },
    jump: { type: 'number', default: -1, meaning: 'the second of the scene at which the stars rush into streaks, -1 for never (-1 to 60)' },
    cycle: { type: 'number', default: 18, meaning: 'seconds until the calm drift is the first picture again (8 to 60)' },
    seed: { type: 'number', default: 9, meaning: 'another sky (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
    const cycle = num(v('cycle'), 8, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, rnd = random(num(v('seed'), 1, 99)), unit = Math.min(W, H) / 1080;
    // the jump: a quick stretch and a slower settling; what it has flown stays flown
    const jump = num(v('jump'), -1, 60), since = jump < 0 ? -1 : (ctx.u ?? 0) - jump, rush = since <= 0 ? 0 : since < 0.4 ? smooth(since / 0.4) : 1 - smooth((since - 0.4) / 0.9), flown = since <= 0 ? 0 : 0.55 * smooth(since / 1.3);
    const role = v('role'), tint = v('tint'), s = num(v('strength'), 0, 1), colours = [role, tint].map((r) => ({ hex: hex(roleRgb(el, r)), top: s * roomFor(el, r, true) }));
    const paths = new Map();
    const path = (key) => { let q = paths.get(key); if (!q) paths.set(key, (q = new Path2D())); return q; };
    const count = Math.round(num(v('count'), 100, 2000)), half = [W / 2, H / 2];
    for (let i = 0; i < count; i++) {
      const X = rnd() * 2 - 1, Y = rnd() * 2 - 1, layer = i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2, start = rnd(), beat = 4 + Math.floor(rnd() * 9), when = rnd(), which = rnd() < 0.25 ? 1 : 0, size = 0.7 + 0.6 * rnd();
      const q = (start + lap * (layer === 2 ? 2 : 1) + flown * (1 + layer * 0.4)) % 1, z = 1 - q * (1 - NEAR);
      const sx = half[0] + (X * half[0]) / z, sy = half[1] + (Y * half[1]) / z;
      if (sx < -W * 0.2 || sx > W * 1.2 || sy < -H * 0.2 || sy > H * 1.2) continue;
      const open = smooth((Math.hypot((sx - half[0]) / W, (sy - half[1]) / H) - 0.08) / 0.34), born = smooth(q / 0.12) * smooth((1 - q) / 0.08);
      const twinkle = 0.72 + 0.28 * Math.sin(TAU * (beat * lap + when)), bright = born * (0.65 + 0.35 * open) * twinkle * [0.6, 0.8, 1][layer];
      const level = Math.round(num(bright, 0, 1) * LEVELS);
      if (!level) continue;
      const r = (([1.1, 1.55, 2.2][layer] * size) / Math.sqrt(z)) * unit;
      if (rush > 0.01) {
        const far = Math.min(1.5, z + rush * 0.4 * (0.6 + 0.2 * layer)), line = path(`streak ${which} ${level} ${layer}`);
        line.moveTo(sx, sy); line.lineTo(half[0] + (X * half[0]) / far, half[1] + (Y * half[1]) / far);
      } else {
        const dot = path(`dot ${which} ${level}`);
        dot.moveTo(sx + r, sy); dot.arc(sx, sy, r, 0, TAU);
        // a few of the nearest catch a fine cross of light at the top of their twinkle
        if (layer === 2 && size > 1.05) {
          const ray = r * 6 * smooth((twinkle - 0.8) / 0.2) * open, glint = path(`glint ${which} ${level}`);
          if (ray > r) { glint.moveTo(sx - ray, sy); glint.lineTo(sx + ray, sy); glint.moveTo(sx, sy - ray); glint.lineTo(sx, sy + ray); }
          const halo = path(`halo ${which} ${level}`);
          halo.moveTo(sx + r * 3, sy); halo.arc(sx, sy, r * 3, 0, TAU);
        }
      }
    }
    x.lineCap = 'round';
    for (const [key, shape] of paths) {
      const [kind, which, level, layer] = key.split(' '), colour = colours[which], alpha = (colour.top * level) / LEVELS;
      x.globalAlpha = kind === 'halo' ? alpha * 0.14 : kind === 'glint' ? alpha * 0.6 : alpha;
      if (kind === 'dot' || kind === 'halo') { x.fillStyle = colour.hex; x.fill(shape); }
      else { x.strokeStyle = colour.hex; x.lineWidth = (kind === 'glint' ? 1.1 : [2, 2.8, 4][layer]) * unit; x.stroke(shape); }
    }
    x.globalAlpha = 1;
  },
};
export default GROUND;
