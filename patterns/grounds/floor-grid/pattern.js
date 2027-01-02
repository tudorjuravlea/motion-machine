// grounds/floor-grid: a floor of lines in perspective that runs towards the viewer without end and fades into a soft
// light on the horizon. Now and then one row of cells lights and travels with the floor, and the horizon swells as it
// sets off. The floor goes a whole number of cells a cycle. Pure in ctx.t; the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const hex = (c, a = 1) => `#${[...c, 255 * num(a, 0, 1)].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const NEAR = 0.92, FAR = 9;
const GROUND = {
  name: 'floor-grid',
  group: 'grounds',
  quiet: ['role', 'light'],
  stillS: 2.5,
  params: {
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the lines' },
    light: { type: 'string', default: 'accent', meaning: 'the palette role of the horizon light and the lit rows' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    cell: { type: 'number', default: 0.3, meaning: 'the size of a cell, share of the floor\'s height at the near edge (0.15 to 0.8)' },
    speed: { type: 'number', default: 2, meaning: 'cells that pass under the viewer each second (0.2 to 6)' },
    horizon: { type: 'number', default: 0.68, meaning: 'where the horizon lies, share of the frame height from the top (0.4 to 0.8)' },
    cycle: { type: 'number', default: 10, meaning: 'seconds until the picture is the first one again (4 to 60)' },
    seed: { type: 'number', default: 2, meaning: 'which rows light (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
    const cycle = num(v('cycle'), 4, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, unit = Math.min(W, H) / 1080;
    const s = num(v('strength'), 0, 1), lineRgb = roleRgb(el, v('role')), lightRgb = roleRgb(el, v('light')), lineA = s * roomFor(el, v('role'), true) * 0.8, lightA = s * roomFor(el, v('light'), true) * 0.75;
    const hy = H * num(v('horizon'), 0.4, 0.8), deep = H - hy, half = W / 2, cell = num(v('cell'), 0.15, 0.8);
    // a whole number of cells a cycle, and two of those rows lit
    const K = Math.max(2, Math.round(num(v('speed'), 0.2, 6) * cycle)), travel = lap * K, gone = Math.floor(travel + 1e-6), part = travel - gone;
    const first = Math.floor(random(num(v('seed'), 1, 99))() * K), lit = [first, (first + Math.round(K * 0.55)) % K];
    const Y = (Z) => hy + deep / Z;

    // how lately a lit row left the far end, for the horizon to answer
    const since = Math.min(...lit.map((id) => ((((Math.ceil(5 / cell) - (id - gone) + part) % K) + K) % K) / K));
    const swell = 1 + 0.35 * Math.exp(-(((since - 0.06) / 0.05) ** 2));

    // the horizon's light is soft, so it is painted once on a small sheet of its own and only turned up and down
    let sky = el.querySelector(':scope > canvas[data-sky]');
    if (!sky) { sky = el.ownerDocument.createElement('canvas'); sky.dataset.sky = ''; sky.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(sky); }
    const sw = Math.round(W / 8), sh = Math.round(H / 8), key = `${sw} ${sh} ${hy} ${lightRgb} ${lightA}`;
    if (sky.dataset.key !== key) {
      sky.width = sw; sky.height = sh; sky.dataset.key = key;
      const g = sky.getContext('2d');
      g.translate(sw / 2, (hy / H) * sh); g.scale(sw * 0.62, sh * 0.2);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, a] of [[0, 0.62], [0.25, 0.4], [0.5, 0.17], [0.75, 0.05], [1, 0]]) glow.addColorStop(at, hex(lightRgb, a * lightA));
      g.fillStyle = glow; g.fillRect(-1, -1, 2, 2);
    }
    sky.style.opacity = String(Math.round((swell / 1.35) * 1000) / 1000);

    // the lit rows: brightest ahead of the viewer, fading to the sides and into the distance
    for (let m = Math.floor(NEAR / cell); m * cell < FAR; m++) {
      const id = (((m + gone) % K) + K) % K;
      if (!lit.includes(id)) continue;
      const z0 = Math.max(NEAR, (m - part) * cell), z1 = (m - part + 1) * cell;
      if (z1 <= z0) continue;
      const fade = Math.max(0, Math.min(1, (6 - z0) / 4)) ** 1.5, band = x.createLinearGradient(0, 0, W, 0);
      for (const [at, a] of [[0, 0.1], [0.5, 0.45], [1, 0.1]]) band.addColorStop(at, hex(lightRgb, a * lightA * fade));
      x.fillStyle = band; x.fillRect(0, Y(z1), W, Y(z0) - Y(z1));
      x.fillStyle = hex(lightRgb, 0.6 * lightA * fade);
      for (const z of [z0, z1]) x.fillRect(0, Y(z) - 1.4 * unit / z, W, 2.8 * unit / z);
    }

    // lines away from the viewer: one path, fading out before the horizon
    const fall = x.createLinearGradient(0, hy, 0, H);
    for (const [at, a] of [[0, 0], [0.12, 0], [0.3, 0.4], [0.65, 0.85], [1, 1]]) fall.addColorStop(at, hex(lineRgb, a * lineA));
    x.strokeStyle = fall; x.lineWidth = 1.7 * unit; x.beginPath();
    const side = Math.ceil((FAR * half) / (deep * cell));
    for (let i = -side; i <= side; i++) { const X = (i + 0.5) * cell * deep; x.moveTo(half + X / NEAR, Y(NEAR)); x.lineTo(half + X / FAR, Y(FAR)); }
    x.stroke();

    // lines across: each thins and fades as its neighbours close up, so the distance never turns to moire
    for (let m = Math.floor(NEAR / cell); m * cell < FAR; m++) {
      const Z = (m - part) * cell;
      if (Z < NEAR) continue;
      const apart = (deep * cell) / (Z * Z), a = num((apart - 3 * unit) / (16 * unit), 0, 1), thick = Math.max(1, (2.6 * unit) / Math.sqrt(Z));
      if (!a) continue;
      x.fillStyle = hex(lineRgb, lineA * a * Math.min(1, 0.35 + 0.8 / Z));
      x.fillRect(0, Y(Z) - thick / 2, W, thick);
    }
  },
};
export default GROUND;
