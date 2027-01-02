// exits/dust-away: a picture blows away as fine dust. A ragged front works in from the windward side; behind it every
// grain of the picture is lifted, carried off by the wind, curls with the gusts its neighbours feel, shrinks and is gone.
// The first frame is the plain picture, the last the bare slot. Pure in p.
import { loopNoise } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';
import { boxOf } from '../../../runtime/kit/room.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const LIFE = 0.44;   // how long a grain flies, as a share of the exit

const cache = new Map();
/** The picture cut into grains: their colour, when the front reaches them and how each flies. */
function grains(img, w, h, cell, radius, front, dir, seed) {
  const key = `${img.src} ${w} ${h} ${cell} ${radius} ${front} ${dir} ${seed}`;
  if (cache.has(key)) return cache.get(key);
  const c = img.ownerDocument.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  g.beginPath(); g.roundRect(0, 0, w, h, radius); g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  const src = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), nx = Math.ceil(w / cell), ny = Math.ceil(h / cell);
  const rnd = random(seed), noise = loopNoise(seed, 0.4);
  const born = new Float32Array(nx * ny), speed = new Float32Array(nx * ny), jit = new Float32Array(nx * ny), tear = new Float32Array(nx * ny);
  for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) {
    const across = dir > 0 ? k / nx : 1 - k / nx;
    // the front: across the picture, torn by two sizes of noise (read once for four grains), and grain by grain
    const block = (j & ~1) * nx + (k & ~1);
    const torn = tear[i] = i !== block ? tear[block] : (noise((k * cell) / h * 3.2, (j * cell) / h * 3.2, 0) - 0.5) * 1.1 + (noise((k * cell) / h * 13, (j * cell) / h * 13, 0.3) - 0.5) * 0.45;
    born[i] = clamp01(across * 0.8 + 0.1 + torn * front * 0.55 + (rnd() - 0.5) * 0.07) * (0.98 - LIFE);
    speed[i] = 0.45 + rnd() ** 2 * 1.1;
    jit[i] = rnd() - 0.5;
  }
  const out = { src, nx, ny, born, speed, jit, noise };
  cache.set(key, out);
  while (cache.size > 4) cache.delete(cache.keys().next().value);
  return out;
}

const params = {
  wind: { type: 'enum(right|left)', default: 'right', meaning: 'which way the wind blows; the picture goes from the other side first' },
  reach: { type: 'number', default: 0.55, meaning: 'how far the dust is carried, as a share of the picture\'s width (0.15 to 1)' },
  grain: { type: 'number', default: 4, meaning: 'the size of a grain of dust, as a share of the picture\'s width in thousandths (2 to 10)' },
  gust: { type: 'number', default: 1, meaning: 'how much the dust curls in the gusts, 0 (straight) to 2' },
  lift: { type: 'number', default: 0.3, meaning: 'how much the wind carries the dust up (1) or lets it sink (-1)' },
  front: { type: 'number', default: 1, meaning: 'how torn the edge is where the picture comes apart, 0 (a straight line) to 2' },
};

export default {
  name: 'dust-away',
  group: 'exits',
  dur: 2.2,
  params,
  at(el, p, ctx) {
    if (p <= 0) return;
    const img = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (p >= 1 || !img?.naturalWidth || !img.offsetWidth) { if (p >= 1) el.style.visibility = 'hidden'; return; }
    const q = clamp01(p) ** 0.8;
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, host = img.parentElement, w = img.offsetWidth, h = img.offsetHeight;
    const dir = v('wind') === 'left' ? -1 : 1, reach = num(v('reach'), 0.15, 1, 0.55) * w, gust = num(v('gust'), 0, 2, 1), lift = num(v('lift'), -1, 1, 0.3), front = num(v('front'), 0, 2, 1);
    const cell = Math.max(2, Math.round((w * num(v('grain'), 2, 10, 4)) / 1000), Math.ceil(Math.sqrt((w * h) / 18000))), radius = parseFloat(doc.defaultView.getComputedStyle(el).borderTopLeftRadius) || 0;
    const e = grains(img, w, h, cell, radius, front, dir, 1 + Math.floor(ctx.random() * 1e6));
    // room for the dust: out to the frame's sides, a little below, and no higher than the words above allow
    const box = boxOf(img), frame = el.closest('.mm-stage'), fw = frame?.offsetWidth ?? w * 2;
    const left = Math.round(Math.max(0, Math.min(box?.x0 ?? 0, w))), right = Math.round(Math.max(0, Math.min(fw - (box?.x1 ?? w), w)));
    const top = Math.round(h * 0.03), foot = Math.round(h * 0.12), W = w + left + right, H = h + top + foot;
    const c = doc.createElement('canvas');
    c.width = W; c.height = H;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${img.offsetLeft - left}px;top:${img.offsetTop - top}px;width:${W}px;height:${H}px;pointer-events:none`;
    const g = c.getContext('2d'), data = g.createImageData(W, H), dst = new Uint32Array(data.data.buffer), { src, nx, ny } = e;
    const put = (x, y, size, colour, alpha) => {
      const a = ((colour >>> 24) * alpha) & 255;
      if (a < 6) return;
      const value = (colour & 0xffffff) | (a << 24);
      for (let b = Math.max(0, y); b < Math.min(H, y + size); b++) for (let at = Math.max(0, x), end = Math.min(W, x + size); at < end; at++) if ((dst[b * W + at] >>> 24) <= a) dst[b * W + at] = value >>> 0;
    };
    const flying = [];
    for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) {
      const age = (q - e.born[i]) / LIFE;
      if (age >= 1) continue;
      if (age > 0) { flying.push(i, k, j, age); continue; }
      // still in place: the picture's own pixels
      for (let b = j * cell; b < Math.min(h, (j + 1) * cell); b++) dst.set(src.subarray(b * w + k * cell, b * w + Math.min(w, (k + 1) * cell)), (b + top) * W + left + k * cell);
    }
    for (let n = 0; n < flying.length; n += 4) {
      const i = flying[n], k = flying[n + 1], j = flying[n + 2], age = flying[n + 3], x0 = k * cell, y0 = j * cell;
      const colour = src[Math.min(h - 1, y0 + (cell >> 1)) * w + Math.min(w - 1, x0 + (cell >> 1))];
      const carried = age ** 1.7 * reach * e.speed[i];
      // the gust is a field of the air, so neighbours turn together
      const air = (x0 + dir * carried) / h, curl = Math.sin(air * 5.3 + (y0 / h) * 3.1 - q * 7) + 0.6 * Math.sin(air * 11.7 - (y0 / h) * 8.3 + q * 5);
      const x = x0 + dir * carried, y = y0 + curl * gust * h * 0.07 * age - lift * h * 0.22 * age * age + e.jit[i] * h * 0.12 * age;
      const size = Math.max(2, Math.round(cell * (1 - 0.55 * age) + e.jit[i] * 1.6 * Math.min(1, age * 4)));
      const over = clamp01(1 + y / (h * 0.03));   // gone before it can reach the words above
      put(Math.round(x) + left, Math.round(y) + top, size, colour, (1 - age ** 2) * over);
    }
    g.putImageData(data, 0, 0);
    img.style.visibility = 'hidden';
    el.style.overflow = 'visible'; el.style.background = 'transparent';
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.append(c);
  },
};
