// grounds/silk: a large piece of silk over the frame, breathing: long soft folds with a bright ridge and a shaded valley
// cross on the diagonal and slide through each other, and once a cycle a thin sheen runs along the ridges. On a light
// canvas the valleys take the colour and the ridges stay light. Pure in ctx.t; the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, ALONG = 256, luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const GROUND = {
  name: 'silk',
  group: 'grounds',
  stillS: 5,
  params: {
    role: { type: 'string', default: 'accent', meaning: 'the palette role the silk catches the light in' },
    strength: { type: 'number', default: 0.85, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    folds: { type: 'number', default: 3, meaning: 'how many long folds cross the frame (1.5 to 7)' },
    angle: { type: 'number', default: -32, meaning: 'the direction the folds run, in degrees from level (-90 to 90)' },
    sheen: { type: 'number', default: 0.8, meaning: 'how bright the sheen that runs along the ridges is (0 to 1)' },
    cycle: { type: 'number', default: 14, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 7, meaning: 'another way of lying (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h, ctx.w >= ctx.h ? 360 : 208);
    const role = v('role'), tone = roleRgb(el, role), light = luma(roleRgb(el, 'canvas')) > luma(tone), s = num(v('strength'), 0, 1) * roomFor(el, role), glint = num(v('sheen'), 0, 1);
    const cycle = num(v('cycle'), 6, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, rnd = random(num(v('seed'), 1, 99)), folds = num(v('folds'), 1.5, 7), angle = num(v('angle'), -90, 90) * Math.PI / 180, D = Math.hypot(W, H);
    // three sets of folds, a little out of line with each other, each sliding its own way a whole number of folds a cycle
    const waves = [[0, 1, 1, 1], [0.24, 0.62, 0.7, -1], [-0.13, 1.7, 0.16, 1]].map(([turn, many, amp, way]) => {
      const a = angle + turn + (rnd() - 0.5) * 0.14, at = rnd() * TAU, q1 = rnd() * TAU, q2 = rnd() * TAU, warp = new Float64Array(ALONG + 1);
      for (let i = 0; i <= ALONG; i++) { const along = i / ALONG - 0.5; warp[i] = at + way * TAU * lap + 0.85 * Math.sin(TAU * 0.75 * along + q1 + TAU * lap) + 0.3 * Math.sin(TAU * 1.6 * along + q2 - TAU * lap); }
      return { cos: Math.cos(a), sin: Math.sin(a), f: TAU * folds * many, amp, warp };
    });
    const total = waves.reduce((n, w) => n + w.amp, 0), img = x.createImageData(W, H), front = -0.8 + 1.6 * lap, main = waves[0];
    for (let j = 0, at = 0; j < H; j++) {
      const V = (j - H / 2) / D;
      for (let i = 0; i < W; i++, at += 4) {
        const U = (i - W / 2) / D;
        let slope = 0, height = 0;
        for (const w of waves) {
          const along = U * w.cos + V * w.sin, across = V * w.cos - U * w.sin, k = (along + 0.5) * ALONG, n = k | 0, ph = w.f * across + w.warp[n] + (w.warp[n + 1] - w.warp[n]) * (k - n);
          slope += w.amp * Math.cos(ph); height += w.amp * Math.sin(ph);
        }
        slope /= total; height /= total;
        const nx = -2.1 * slope, len = Math.sqrt(nx * nx + 1), face = Math.max(0, (0.6 * nx + 0.8) / len), half = Math.max(0, (0.48 * nx + 0.877) / len);
        const h2 = half * half, h4 = h2 * h2, h8 = h4 * h4, h16 = h8 * h8, ridge = h16 * h16 * h8, body = face * face * face * (0.72 + 0.4 * height);
        const along = U * main.cos + V * main.sin, far = (along - front + 0.06 * height) / 0.11, run = glint * Math.exp(-far * far) * h16 * h16;
        const lit = light ? Math.max(0, 0.92 - 1.05 * body - 0.4 * ridge - 0.6 * run) : Math.min(1, 0.5 * body + 0.36 * ridge + 0.55 * run);
        const mid = 1 - 0.42 * Math.exp(-((U / 0.3) ** 2) - (V / 0.17) ** 2);
        img.data[at] = tone[0]; img.data[at + 1] = tone[1]; img.data[at + 2] = tone[2];
        img.data[at + 3] = 255 * s * lit * mid + (((i * 37 + j * 91) & 15) / 16 - 0.47);
      }
    }
    x.putImageData(img, 0, 0);
  },
};
export default GROUND;
