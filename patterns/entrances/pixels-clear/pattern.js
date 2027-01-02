// entrances/pixels-clear: a picture starts as a few big squares that divide into four, and four again, until it is sharp.
// The dividing runs across it as a wave, so one side is already clear while the other is still blocks; a square that has
// just divided keeps a hairline gap for a moment, and its parts turn from the parent's colour to their own. Pure in p.
import { random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const back = (x) => { const t = clamp01(x) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const FINEST = 7, FADE = 0.05;   // a square this small gives way to the picture; how long parts take to colour
const WAVES = { across: (x, y) => 0.85 * x + 0.15 * y, down: (x, y) => 0.85 * y + 0.15 * x, corner: (x, y) => (x + y) / 2, out: (x, y) => Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 1.5) };

const cache = new Map();
/** The mean colour of every square at every level: level 0 the big ones (nx by ny), each next one half as wide and high. */
function pyramid(img, w, h, nx, ny, levels) {
  const key = `${img.src} ${w} ${h} ${nx} ${ny} ${levels}`;
  if (cache.has(key)) return cache.get(key);
  const gw = nx * 2 ** levels, gh = ny * 2 ** levels, c = img.ownerDocument.createElement('canvas');
  c.width = gw; c.height = gh;
  const g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  g.imageSmoothingQuality = 'high';
  g.scale(gw / w, gh / h);
  g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  const out = [{ cols: gw, data: Float32Array.from(g.getImageData(0, 0, gw, gh).data) }];
  for (let L = levels - 1; L >= 0; L--) {
    const below = out[0], cols = below.cols / 2, data = new Float32Array(cols * ny * 2 ** L * 4);
    for (let i = 0; i < below.data.length / 4; i++) {
      const at = 4 * (Math.floor(i / below.cols / 2) * cols + Math.floor((i % below.cols) / 2));
      for (let b = 0; b < 4; b++) data[at + b] += below.data[4 * i + b] / 4;
    }
    out.unshift({ cols, data });
  }
  cache.set(key, out);
  while (cache.size > 6) cache.delete(cache.keys().next().value);
  return out;
}

const params = {
  blocks: { type: 'number', default: 3, meaning: 'how many big squares fit the picture\'s short side at the start (2 to 8)' },
  wave: { type: 'enum(across|down|corner|out)', default: 'corner', meaning: 'which way the dividing runs: left to right, top to bottom, from the top corner, or from the middle out' },
  spread: { type: 'number', default: 0.42, meaning: 'how far behind the first square the last one divides, as a share of the entrance (0 to 0.55)' },
  ragged: { type: 'number', default: 0.35, meaning: 'how uneven the wave front is, 0 (a clean line) to 1' },
  gap: { type: 'number', default: 1, meaning: 'how wide the hairline between freshly divided squares is, 0 (none) to 3' },
};

export default {
  name: 'pixels-clear',
  group: 'entrances',
  dur: 2.2,
  params,
  at(el, p, ctx) {
    if (p >= 1) return;
    const img = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!img?.naturalWidth || !img.offsetWidth) return;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, host = img.parentElement, w = img.offsetWidth, h = img.offsetHeight;
    const aim = Math.min(w, h) / Math.round(num(v('blocks'), 2, 8, 3)), nx = Math.max(1, Math.round(w / aim)), ny = Math.max(1, Math.round(h / aim));
    const bw = w / nx, bh = h / ny, levels = Math.max(1, Math.round(Math.log2(Math.min(bw, bh) / FINEST)));
    const tree = pyramid(img, w, h, nx, ny, levels), wave = WAVES[v('wave')] ?? WAVES.corner, spread = num(v('spread'), 0, 0.55, 0.42), ragged = num(v('ragged'), 0, 1, 0.35), gap = num(v('gap'), 0, 3, 1);
    const c = doc.createElement('canvas');
    c.width = w; c.height = h;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none`;
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const g = c.getContext('2d'), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    // when each square divides: its place in the wave, later for each finer level, a little on its own
    const step = (0.92 - 0.16 - spread) / (levels + 0.6);
    const splitAt = (L, i, j) => {
      const x = (i + 0.5) / (nx * 2 ** L), y = (j + 0.5) / (ny * 2 ** L), own = random((i * 73856093) ^ (j * 19349663) ^ (L * 83492791))();
      return 0.16 + spread * wave(x, y) + step * L + ragged * step * 1.4 * (own - 0.5);
    };
    const fill = (L, i, j) => { const { cols, data } = tree[L], at = 4 * (j * cols + i); return [data[at], data[at + 1], data[at + 2]]; };
    const colour = (rgb) => `#${rgb.map((v2) => Math.round(v2).toString(16).padStart(2, '0')).join('')}`;
    const visit = (L, i, j, born, from) => {
      const sw = bw / 2 ** L, sh = bh / 2 ** L, x = i * sw, y = j * sh, size = Math.min(sw, sh);
      const t = splitAt(L, i, j), rgb = fill(L, i, j);
      if (q >= t) {
        if (L === levels) { if (q >= t + step) return; paint(x, y, sw, sh, rgb, 1 - clamp01((q - t) / step), 0); return; }
        const parts = [[2 * i, 2 * j], [2 * i + 1, 2 * j], [2 * i, 2 * j + 1], [2 * i + 1, 2 * j + 1]];
        for (const [a, b] of parts) visit(L + 1, a, b, t, rgb);
        return;
      }
      const k = from ? clamp01((q - born) / FADE) : 1;
      // small squares touch: a mesh of hairlines would grey the picture
      paint(x, y, sw, sh, from ? rgb.map((c2, b) => from[b] + (c2 - from[b]) * k) : rgb, 1, size < 26 ? 0 : gap * size * 0.015 * (born ? 1 - clamp01((q - born) / (step * 1.6)) : 1));
    };
    const paint = (x, y, sw, sh, rgb, alpha, edge) => {
      const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + sw), y1 = Math.round(y + sh);
      // a gap shows the ground under the frame
      if (edge > 0.05) g.clearRect(x0, y0, x1 - x0, y1 - y0);
      g.globalAlpha = alpha;
      g.fillStyle = colour(rgb);
      g.fillRect(x0 + edge, y0 + edge, x1 - x0 - 2 * edge, y1 - y0 - 2 * edge);
      g.globalAlpha = 1;
    };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      // the big squares pop in along the same wave
      const born = 0.14 * wave((i + 0.5) / nx, (j + 0.5) / ny), k = back((q - born) / 0.1);
      if (q >= born + 0.1) { visit(0, i, j, 0, null); continue; }
      g.clearRect(Math.round(i * bw), Math.round(j * bh), Math.ceil(bw), Math.ceil(bh));
      if (k > 0) {
        g.fillStyle = colour(fill(0, i, j));
        g.fillRect((i + (1 - k) / 2) * bw, (j + (1 - k) / 2) * bh, bw * k, bh * k);
      }
    }
    img.style.visibility = 'hidden';
    host.style.background = 'transparent';
    host.append(c);
  },
};
