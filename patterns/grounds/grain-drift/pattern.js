// grounds/grain-drift: broad areas of the brand's colours drift and mix lazily round the edges of the frame, under a fine
// film grain that steps at most eight times a second. The colour is drawn small and dithered, so it never bands; the
// grain is made once and only moved. Pure in ctx.t; the same again every `cycle` seconds.
import { groundCanvas, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const TAU = 2 * Math.PI, TILE = 256;
// where each area lives (shares of the frame), its size, and its turns round its own path in one cycle
const HOMES = [[0.08, 0.14, 0.56, 1], [0.94, 0.88, 0.54, -1], [0.86, 0.06, 0.4, 1]];

/** The grain: a sheet a tile larger than the frame, specks of ink and of canvas, built once and slid about. */
function grainSheet(el, W, H, seed, ink, canvas, amount) {
  let c = el.querySelector(':scope > canvas[data-grain]');
  if (!c) { c = el.ownerDocument.createElement('canvas'); c.dataset.grain = ''; c.style.cssText = 'position:absolute;left:0;top:0;display:block'; el.append(c); }
  const key = `${W} ${H} ${seed} ${ink} ${canvas} ${amount}`;
  if (c.dataset.key !== key) {
    const tile = Object.assign(el.ownerDocument.createElement('canvas'), { width: TILE, height: TILE }), t = tile.getContext('2d'), img = t.createImageData(TILE, TILE), rnd = random(seed + 500);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = rnd() + rnd() - 1, rgb = n > 0 ? ink : canvas;
      img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255 * 0.16 * amount * Math.abs(n);
    }
    t.putImageData(img, 0, 0);
    c.width = W + TILE; c.height = H + TILE; c.dataset.key = key;
    const x = c.getContext('2d');
    x.scale(1.5, 1.5);
    x.fillStyle = x.createPattern(tile, 'repeat');
    x.fillRect(0, 0, c.width / 1.5, c.height / 1.5);
    c.style.width = `${(c.width / W) * 100}%`; c.style.height = `${(c.height / H) * 100}%`;
  }
  return c;
}

const GROUND = {
  name: 'grain-drift',
  group: 'grounds',
  stillS: 4,
  params: {
    first: { type: 'string', default: 'accent', meaning: 'the palette role of the largest area of colour' },
    second: { type: 'string', default: 'line', meaning: 'the palette role of the area that answers it' },
    third: { type: 'string', default: 'accent', meaning: 'the palette role of the small third area' },
    strength: { type: 'number', default: 0.85, meaning: 'how strong the colour is, as a share of the most that leaves the words readable (0 to 1)' },
    grain: { type: 'number', default: 0.6, meaning: 'how much film grain lies over it (0 to 1)' },
    cycle: { type: 'number', default: 16, meaning: 'seconds until the picture is the first one again (6 to 60)' },
    seed: { type: 'number', default: 5, meaning: 'another arrangement of the colours (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h, ctx.w >= ctx.h ? 192 : 108);
    const cycle = num(v('cycle'), 6, 60), lap = Math.round((((ctx.t / cycle) % 1 + 1) % 1) * 1e6) / 1e6 % 1, seed = num(v('seed'), 1, 99), rnd = random(seed), strength = num(v('strength'), 0, 1), D = Math.sqrt(W * H);
    const areas = HOMES.map(([hx, hy, size, way], k) => {
      const role = v(['first', 'second', 'third'][k]), a = rnd() * TAU, b = rnd() * TAU, turn = TAU * way * lap;
      return { rgb: roleRgb(el, role), room: roomFor(el, role), x: hx * W + D * 0.2 * Math.cos(turn + a), y: hy * H + D * 0.16 * Math.sin(turn + b), r: size * D * (0.9 + 0.18 * Math.sin(turn + a + b)), tilt: a + turn * 0.5, q: rnd() * TAU };
    });
    const img = x.createImageData(W, H), wave = TAU * lap;
    for (let j = 0, at = 0; j < H; j++) {
      for (let i = 0; i < W; i++, at += 4) {
        // the place itself is bent a little, so the areas are never plain circles
        const px = i + 0.11 * D * Math.sin((j / D) * 4.3 + wave + seed), py = j + 0.1 * D * Math.sin((i / D) * 3.7 - wave + seed * 2);
        let sum = 0, r = 0, g = 0, b = 0, room = 0;
        for (const s of areas) {
          const dx = (px - s.x) / s.r, dy = (py - s.y) / s.r, cos = Math.cos(s.tilt), sin = Math.sin(s.tilt), u = dx * cos + dy * sin, w = dy * cos - dx * sin;
          const d = u * u * 0.72 + w * w * 1.5, n = Math.exp(-2.6 * d);
          sum += n; r += n * s.rgb[0]; g += n * s.rgb[1]; b += n * s.rgb[2]; room += n * s.room;
        }
        const dither = (((i * 37 + j * 91 + ((i * j) & 7)) & 15) / 16 - 0.47);
        if (sum < 1e-6) continue;
        img.data[at] = r / sum + dither; img.data[at + 1] = g / sum + dither; img.data[at + 2] = b / sum + dither;
        img.data[at + 3] = 255 * strength * (room / sum) * (1 - Math.exp(-2.2 * sum)) + dither;
      }
    }
    x.putImageData(img, 0, 0);
    const amount = num(v('grain'), 0, 1), fw = Math.round(ctx.w), fh = Math.round(ctx.h), sheet = grainSheet(el, fw, fh, seed, roleRgb(el, 'ink'), roleRgb(el, 'canvas'), amount);
    const steps = Math.floor(cycle * 8), step = random(seed * 4096 + Math.floor(lap * steps + 1e-4));
    sheet.style.transform = `translate(${(-Math.floor(step() * TILE) / sheet.width) * 100}%, ${(-Math.floor(step() * TILE) / sheet.height) * 100}%)`;
  },
};
export default GROUND;
