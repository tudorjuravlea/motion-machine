// grounds/cells: a very fine grid where single cells fade up in colour, hold and fade out while the light moves on to a
// neighbour or elsewhere, now and then as a small cluster; the grid lines round a lit cell run on, brighter.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * a)].map((v) => v.toString(16).padStart(2, '0')).join('');
const quiet = (f) => `radial-gradient(ellipse 72% 68% at 50% 50%, color-mix(in srgb, var(--mm-color-ink) ${f}%, transparent), var(--mm-color-ink) 100%)`;
const ease = (v) => { const t = v < 0 ? 0 : v > 1 ? 1 : v; return t * t * (3 - 2 * t); };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const routes = new Map();
// where each light goes, step by step, once round: [column, row, the others of its cluster]
function route(seed, cols, rows, lights, steps) {
  const key = `${seed} ${cols} ${rows} ${lights} ${steps}`;
  if (routes.has(key)) return routes.get(key);
  const rnd = random(seed), far = (i, j) => Math.hypot(((i + 0.5) / cols - 0.5) * 2, ((j + 0.5) / rows - 0.5) * 2);
  const anywhere = () => { let i, j; for (let k = 0; k < 20; k++) { i = Math.floor(rnd() * cols); j = Math.floor(rnd() * rows); if (far(i, j) > 0.72) break; } return [i, j]; };
  const beside = ([i, j]) => { const [di, dj] = SIDES[Math.floor(rnd() * 4)]; return [Math.min(cols - 1, Math.max(0, i + di)), Math.min(rows - 1, Math.max(0, j + dj))]; };
  const out = Array.from({ length: lights }, () => {
    let at = anywhere();
    const off = rnd();
    return { off, steps: Array.from({ length: steps }, () => {
      const next = beside(at);
      at = rnd() < 0.62 && far(...next) > 0.55 ? next : anywhere();
      const more = [];
      if (rnd() < 0.2) for (let n = 1 + Math.floor(rnd() * 3), from = at; n > 0; n--) more.push((from = beside(from)));
      return { at, more };
    }) };
  });
  routes.set(key, out);
  return out;
}
const GROUND = {
  name: 'cells',
  group: 'grounds',
  stillS: 3,
  quiet: ['role', 'grid'],
  params: {
    role: { type: 'string', default: 'accent', meaning: 'the palette role of a lit cell' },
    grid: { type: 'string', default: 'line', meaning: 'the palette role of the fine grid' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    size: { type: 'number', default: 0.075, meaning: 'a cell\'s side, share of the frame\'s short side (0.03 to 0.2)' },
    lights: { type: 'number', default: 16, meaning: 'how many lights are on the move (1 to 40)' },
    cycle: { type: 'number', default: 16, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 6, meaning: 'another set of paths for the lights (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H);
    const cycle = num(v('cycle'), 6, 60), turns = ctx.t / cycle, lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const side = Math.max(8, Math.round(num(v('size'), 0.03, 0.2) * S)), hair = Math.max(1, Math.round(S / 1080));
    const cols = Math.ceil(W / side) + 1, rows = Math.ceil(H / side) + 1, x0 = -Math.round((cols * side - W) / 2), y0 = -Math.round((rows * side - H) / 2);
    const steps = Math.max(4, Math.round(cycle / 2)), lit = new Map();
    const light = (cell, a) => { const k = cell[1] * cols + cell[0]; if (a > (lit.get(k) ?? 0)) lit.set(k, a); };
    for (const { off, steps: way } of route(num(v('seed'), 1, 99), cols, rows, Math.round(num(v('lights'), 1, 40)), steps)) {
      const now = lap * steps + off, n = Math.floor(now), f = now - n;
      for (const [step, age] of [[way[(n + steps - 1) % steps], f + 1], [way[n % steps], f]]) {
        // up in the first third of its step, held, then gone by the middle of the next one
        const a = (d) => ease((age - d) / 0.34) * (1 - ease((age - d - 0.8) / 0.75));
        light(step.at, a(0));
        step.more.forEach((cell, k) => light(cell, 0.6 * a(0.12 * (k + 1))));
      }
    }
    const strength = num(v('strength'), 0, 1), rgb = roleRgb(el, v('role')), top = strength * roomFor(el, v('role'), true);
    const line = roleRgb(el, v('grid')), faint = 0.75 * strength * roomFor(el, v('grid'), true);
    x.fillStyle = hex(line, faint);
    for (let i = 0; i < cols; i++) x.fillRect(x0 + i * side, 0, hair, H);
    for (let j = 0; j < rows; j++) x.fillRect(0, y0 + j * side, W, hair);
    const tail = Math.round(side * 0.6);
    for (const [k, a] of lit) {
      const X = x0 + (k % cols) * side, Y = y0 + Math.floor(k / cols) * side;
      x.fillStyle = hex(rgb, top * a * 0.85); x.fillRect(X + hair, Y + hair, side - hair, side - hair);
      // its four grid lines, clear where they cross so nothing is painted twice
      x.clearRect(X - tail, Y, side + 2 * tail + hair, hair); x.clearRect(X - tail, Y + side, side + 2 * tail + hair, hair);
      x.clearRect(X, Y - tail, hair, side + 2 * tail + hair); x.clearRect(X + side, Y - tail, hair, side + 2 * tail + hair);
      x.fillStyle = hex(line.map((v0, i) => Math.round(v0 + (rgb[i] - v0) * a)), faint + (top - faint) * a);   // from the grid's own look to the lit one
      x.fillRect(X - tail, Y, side + 2 * tail + hair, hair); x.fillRect(X - tail, Y + side, side + 2 * tail + hair, hair);
      x.fillRect(X, Y - tail, hair, Math.max(0, tail)); x.fillRect(X, Y + hair, hair, side - hair); x.fillRect(X, Y + side + hair, hair, tail);
      x.fillRect(X + side, Y - tail, hair, Math.max(0, tail)); x.fillRect(X + side, Y + hair, hair, side - hair); x.fillRect(X + side, Y + side + hair, hair, tail);
    }
    if (!c.style.maskImage) c.style.maskImage = quiet(36);
  },
};
export default GROUND;
