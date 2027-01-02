// grounds/light-streaks: thin streaks of light with long fading tails cross the frame at one angle, alone or in loose
// pairs, at staggered times and depths: the near ones longer, faster and softer. Pure in ctx.t, the same every `cycle` s.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * Math.min(1, a))].map((v) => v.toString(16).padStart(2, '0')).join('');
const quiet = (f) => `radial-gradient(ellipse 72% 68% at 50% 50%, color-mix(in srgb, var(--mm-color-ink) ${f}%, transparent), var(--mm-color-ink) 100%)`;
const GROUND = {
  name: 'light-streaks',
  group: 'grounds',
  stillS: 3,
  quiet: ['role'],
  params: {
    angle: { type: 'number', default: 24, meaning: 'the way they travel, in degrees down from level, to the right (-180 to 180)' },
    amount: { type: 'number', default: 36, meaning: 'how many streaks there are (4 to 80)' },
    length: { type: 'number', default: 0.26, meaning: 'a middle streak\'s tail, share of the frame\'s longer side (0.05 to 0.6)' },
    role: { type: 'string', default: 'accent', meaning: 'the palette role of the light' },
    strength: { type: 'number', default: 1, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    cycle: { type: 'number', default: 12, meaning: 'seconds until the picture is the first one again (4 to 60)' },
    seed: { type: 'number', default: 8, meaning: 'another arrangement of the same shower (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H), L = Math.max(W, H), rnd = random(num(v('seed'), 1, 99));
    const turns = ctx.t / num(v('cycle'), 4, 60), lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const th = (num(v('angle'), -180, 180) * Math.PI) / 180, ax = Math.cos(th), ay = Math.sin(th);
    const along = Math.abs(W * ax) + Math.abs(H * ay), across = Math.abs(W * ay) + Math.abs(H * ax);
    const many = Math.round(num(v('amount'), 4, 80)), len = num(v('length'), 0.05, 0.6) * L, rgb = roleRgb(el, v('role')), top = num(v('strength'), 0, 1) * roomFor(el, v('role'), true);
    x.lineCap = 'round';
    for (let i = 0, lane = 0, phase = 0; i < many; i++) {
      // every third or so keeps the one before it company: the next lane over, a little behind
      const with_ = i > 0 && rnd() < 0.35, z = rnd(), r1 = rnd(), r2 = rnd();
      lane = with_ ? lane + (0.012 + 0.018 * r1) : ((i * 0.618034 + 0.14 * r1) % 1);
      phase = with_ ? phase - 0.025 - 0.04 * r2 : r2;
      const passes = 1 + Math.round(z * 1.6), tail = len * (0.45 + 1.2 * z), way = along + tail * 2 + L * 0.5;
      const head = ((((phase + passes * lap) % 1) + 1) % 1) * way - tail * 0.5 - along / 2, off = (lane - 0.5) * across;
      const hx = W / 2 + ax * head - ay * off, hy = H / 2 + ay * head + ax * off, tx = hx - ax * tail, ty = hy - ay * tail;
      // near ones are soft: a wide faint glow under a fine core; far ones are only a hair
      const core = S * (0.0017 + 0.002 * z), bright = top * (0.85 + 0.15 * z);
      for (const [wide, share] of z > 0.55 ? [[core * 5, 0.12], [core * 2.2, 0.22], [core, 0.85]] : [[core, 1]]) {
        const fade = x.createLinearGradient(tx, ty, hx, hy);
        fade.addColorStop(0, hex(rgb, 0)); fade.addColorStop(0.55, hex(rgb, bright * share * 0.4)); fade.addColorStop(0.97, hex(rgb, bright * share)); fade.addColorStop(1, hex(rgb, bright * share * 0.5));
        x.strokeStyle = fade; x.lineWidth = wide; x.beginPath(); x.moveTo(tx, ty); x.lineTo(hx, hy); x.stroke();
      }
    }
    if (!c.style.maskImage) c.style.maskImage = quiet(48);
  },
};
export default GROUND;
