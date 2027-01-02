// grounds/tunnel: four gridded walls recede in perspective round a calm, open middle where the words stand. Thin streaks
// of light run down the walls into the depth at staggered times, and the square of wall each one is passing catches it.
// Pure in ctx.t; the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const END = 4.4, BANDS = 8;
const GROUND = {
  name: 'tunnel',
  group: 'grounds',
  quiet: ['role', 'light'],
  stillS: 4,
  params: {
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the walls\' grid' },
    light: { type: 'string', default: 'accent', meaning: 'the palette role of the streaks of light' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    grid: { type: 'number', default: 8, meaning: 'how many cells lie across the floor and the ceiling (4 to 16)' },
    streaks: { type: 'number', default: 22, meaning: 'how many streaks of light run down the walls (0 to 30)' },
    cycle: { type: 'number', default: 12, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 6, meaning: 'which lanes the streaks take, and when (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
    const cycle = num(v('cycle'), 6, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, rnd = random(num(v('seed'), 1, 99)), D = Math.min(W, H);
    const s = num(v('strength'), 0, 1), role = v('role'), light = v('light'), lineA = s * roomFor(el, role, true), lightA = s * roomFor(el, light, true);
    const across = Math.max(3, Math.round(num(v('grid'), 4, 16) * (W >= H ? 1 : 0.6))), down = Math.max(2, Math.round((across * H) / W)), cx = W / 2, cy = H / 2, a = cx * 1.02, b = cy * 1.02;
    // a point of wall `w` (top, right, bottom, left), `q` of the way along it, at depth z
    const pt = (w, q, z) => [cx + (w % 2 ? (w === 1 ? a : -a) : a * (2 * q - 1)) / z, cy + (w % 2 ? b * (2 * q - 1) : (w === 2 ? b : -b)) / z];
    const lanes = (w) => (w % 2 ? down : across);
    const fog = (z) => Math.max(0, Math.min(1, (END - z) / (END - 1.1))) ** 1.25;
    const line = (path, p0, p1) => { path.moveTo(...p0); path.lineTo(...p1); };
    const stroke = (path, colour, alpha, width) => { x.strokeStyle = colour; x.globalAlpha = alpha; x.lineWidth = width; x.stroke(path); };
    const ink = hex(roleRgb(el, role)), glow = hex(roleRgb(el, light)), thin = 0.002 * D;

    x.lineCap = 'butt';   // the canvas keeps what the last frame set
    // the lines that run into the depth, fainter band by band
    for (let k = 0; k < BANDS; k++) {
      const z0 = 0.98 + (k / BANDS) * (END - 0.98), z1 = 0.98 + ((k + 1) / BANDS) * (END - 0.98), path = new Path2D();
      for (let w = 0; w < 4; w++) for (let i = w % 2 ? 1 : 0; i < lanes(w) + (w % 2 ? 0 : 1); i++) line(path, pt(w, i / lanes(w), z0), pt(w, i / lanes(w), z1));
      stroke(path, ink, lineA * 0.5 * fog((z0 + z1) / 2), thin);
    }
    // the rings across, creeping into the depth a whole number of cells a cycle
    const gap = (2 * a) / across / b * 0.9, cells = Math.max(1, Math.round((cycle * 0.25) / gap)), part = (lap * cells) % 1;
    for (let m = 0; 1 + (m + part - 1) * gap < END; m++) {
      const z = 1 + (m + part - 1) * gap;
      if (z < 0.9) continue;
      stroke(new Path2D(`M${pt(0, 0, z)}L${pt(0, 1, z)}L${pt(2, 1, z)}L${pt(2, 0, z)}Z`), ink, lineA * 0.5 * fog(z), thin / Math.sqrt(z));
    }

    const many = Math.round(num(v('streaks'), 0, 30));
    x.lineCap = 'round';
    for (let k = 0; k < many; k++) {
      const w = (k + Math.floor(rnd() * 2) * 2) % 4, lane = (w % 2 ? 1 : 0) + Math.floor(rnd() * (lanes(w) - (w % 2 ? 1 : -1))), q = lane / lanes(w);
      const passes = Math.max(1, Math.round((cycle / 12) * (rnd() < 0.5 ? 2 : 3))), run = ((lap * passes + k * 0.618 + rnd() * 0.3) % 1) / 0.8, length = 0.8 + rnd() * 0.6;
      if (run >= 1) continue;   // resting until its next turn
      const head = 0.75 + run * (END - 0.4);
      const z0 = Math.max(0.75, head - length), z1 = Math.min(END, head);
      if (z1 > z0) {
        // one stroke shaded from head to tail, so no joints show
        const p0 = pt(w, q, z1), p1 = pt(w, q, z0), shade = x.createLinearGradient(...p0, ...p1), alpha = Math.sqrt(fog(z1)) * lightA, path = new Path2D();
        for (const [stop, a] of [[0, 1], [0.45, 0.65], [1, 0]]) shade.addColorStop(stop, glow + Math.round(255 * a).toString(16).padStart(2, '0'));
        line(path, p0, p1);
        stroke(path, shade, alpha * 0.24, (0.022 * D) / z0);
        stroke(path, shade, alpha, (0.0085 * D) / Math.sqrt(z0 * z1));
      }
      // the square of wall it is passing
      const cell = Math.floor((head - 1) / gap - part), z = 1 + (cell + part) * gap, side = q >= 1 - 1e-9 ? q - 1 / lanes(w) : q;
      if (z < 0.9 || z + gap >= END) continue;
      const square = new Path2D(`M${pt(w, side, z)}L${pt(w, side + 1 / lanes(w), z)}L${pt(w, side + 1 / lanes(w), z + gap)}L${pt(w, side, z + gap)}Z`);
      x.fillStyle = glow; x.globalAlpha = lightA * 0.17 * fog(z) * Math.sin(Math.PI * ((head - z) / gap % 1)); x.fill(square);
    }
    x.globalAlpha = 1;
  },
};
export default GROUND;
