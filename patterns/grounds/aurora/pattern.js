// grounds/aurora: curtains of light that hang, fold and wander slowly behind the scene. Each curtain is a soft lower
// edge that waves, with light fading upward from it and folds brighter than the rest. Drawn small and stretched, so it
// stays soft; pure in ctx.t, and the same again every `cycle` seconds.
import { groundCanvas, loopNoise, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const noises = new Map();
const noise = (seed) => { if (!noises.has(seed)) noises.set(seed, loopNoise(seed, 0.9)); return noises.get(seed); };
const GROUND = {
  name: 'aurora',
  group: 'grounds',
  stillS: 3,
  params: {
    role: { type: 'string', default: 'accent', meaning: 'the palette role of the light at its lower edge' },
    tip: { type: 'string', default: 'accent', meaning: 'the palette role it turns into as it rises' },
    strength: { type: 'number', default: 0.8, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    curtains: { type: 'number', default: 3, meaning: 'how many curtains hang (1 to 5)' },
    height: { type: 'number', default: 0.55, meaning: 'how far the light reaches up, share of the frame height (0.1 to 1)' },
    cycle: { type: 'number', default: 16, meaning: 'seconds until the picture is the first one again (4 to 60)' },
    seed: { type: 'number', default: 4, meaning: 'another arrangement of the same sky (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h, ctx.w >= ctx.h ? 240 : 150);
    const low = roleRgb(el, v('role')), tip = roleRgb(el, v('tip')), lap = ctx.t / num(v('cycle'), 4, 60), n = noise(num(v('seed'), 1, 99)), many = Math.round(num(v('curtains'), 1, 5));
    const strength = num(v('strength'), 0, 1) * Math.min(roomFor(el, v('role')), roomFor(el, v('tip'))), reach = num(v('height'), 0.1, 1) * H, img = x.createImageData(W, H), light = new Float64Array(W * H), rise = new Float64Array(W * H);
    for (let k = 0; k < many; k++) {
      for (let i = 0; i < W; i++) {
        const u = i / H, edge = H * (0.5 + 0.42 * ((k + 0.5) / many - 0.5) + 0.5 * (n(u * 1.1 + k * 9, k * 4, lap) - 0.35)), fold = n(u * 6 + 1.2 * n(u * 2, k + 20, lap), k * 6 + 40, lap), body = n(u * 1.6 + k * 5, 60 + k, lap), rays = 0.5 + 0.5 * n(u * 12 + 2 * fold, k * 3 + 80, lap) + 0.5 * n(u * 31, k * 3 + 90, lap);   // folds, and the fine rays in them
        const bright = (0.1 + 2.2 * fold * fold) * rays * Math.max(0, Math.min(1, body * 3.4 - 1.15)), tall = reach * (0.35 + 0.9 * fold + 0.35 * rays);
        for (let j = Math.max(0, Math.floor(edge - tall)); j < Math.min(H, edge + H * 0.05); j++) {
          const up = (edge - j) / tall, a = up >= 0 ? (1 - up) ** 2 * (0.6 + 0.8 * Math.exp(-9 * up)) : Math.max(0, 1 + (up * tall) / (H * 0.05)) ** 2, at = j * W + i;
          light[at] += bright * a; rise[at] += bright * a * Math.max(0, up);
        }
      }
    }
    for (let i = 0; i < light.length; i++) {
      const l = light[i], q = l > 0 ? Math.min(1, (rise[i] / l) * 1.6) : 0;
      for (let b = 0; b < 3; b++) img.data[i * 4 + b] = low[b] + (tip[b] - low[b]) * q;
      img.data[i * 4 + 3] = 255 * strength * (1 - Math.exp(-1.9 * l));   // curtains over each other never pass the strength
    }
    x.putImageData(img, 0, 0);
    c.style.imageRendering = 'auto';
  },
};
export default GROUND;
