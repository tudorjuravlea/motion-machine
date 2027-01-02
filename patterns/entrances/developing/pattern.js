// entrances/developing: a picture is made in front of you. Grain in the brand's colours boils, a soft and wobbly draft
// of the picture comes up through it in patches, the draft tightens, and the finished picture settles over it. A thin
// line along the foot of the picture counts the making and leaves when it is done. Pure in the entrance's seconds.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const STEPS_PER_S = 12;
const PROGRESS = [[0, 0], [0.16, 0.18], [0.3, 0.27], [0.52, 0.6], [0.66, 0.68], [0.86, 1]];   // it hurries and hesitates

/** How far the line has come at q. */
export function progressAt(q) {
  const i = PROGRESS.findIndex(([t]) => t >= q);
  if (i <= 0) return i === 0 ? 0 : 1;
  const [t0, v0] = PROGRESS[i - 1], [t1, v1] = PROGRESS[i];
  return v0 + (v1 - v0) * smooth(0, 1, (q - t0) / (t1 - t0));
}

// smooth seeded noise on an n x n lattice, sampled for every cell of a gw x gh grid
function field(gw, gh, n, rnd) {
  const v = Float32Array.from({ length: (n + 2) ** 2 }, () => rnd()), out = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const fx = (x / gw) * n, fy = (y / gh) * n, i = Math.floor(fx), j = Math.floor(fy), u = smooth(0, 1, fx - i), w = smooth(0, 1, fy - j), r = n + 2;
    const a = v[j * r + i], b = v[j * r + i + 1], c = v[(j + 1) * r + i], d = v[(j + 1) * r + i + 1];
    out[y * gw + x] = (a + (b - a) * u) * (1 - w) + (c + (d - c) * u) * w;
  }
  return out;
}

const cache = new Map();
function prepare(img, w, h, gw, gh, seed) {
  const key = `${img.src} ${w} ${h} ${gw} ${seed}`;
  if (cache.has(key)) return cache.get(key);
  const doc = img.ownerDocument, s = Math.max(gw / img.naturalWidth, gh / img.naturalHeight);
  const pixels = (cols) => {   // the picture at `cols` wide, drawn back up to the grid
    const small = doc.createElement('canvas'), big = doc.createElement('canvas');
    small.width = cols; small.height = Math.max(1, Math.round((cols * gh) / gw)); big.width = gw; big.height = gh;
    const a = small.getContext('2d'), b = big.getContext('2d', { willReadFrequently: true }), k = cols / gw;
    a.imageSmoothingQuality = b.imageSmoothingQuality = 'high';
    a.drawImage(img, ((gw - img.naturalWidth * s) / 2) * k, ((gh - img.naturalHeight * s) / 2) * k, img.naturalWidth * s * k, img.naturalHeight * s * k);
    b.drawImage(small, 0, 0, gw, gh);
    return b.getImageData(0, 0, gw, gh).data;
  };
  const rnd = random(seed);
  const e = { soft: pixels(18), mid: pixels(64), cloud: field(gw, gh, 4, rnd), hue: field(gw, gh, 7, rnd), patch: field(gw, gh, 5, rnd), dx: field(gw, gh, 9, rnd), dy: field(gw, gh, 9, rnd) };
  cache.set(key, e);
  while (cache.size > 4) cache.delete(cache.keys().next().value);
  return e;
}

const params = {
  grain: { type: 'number', default: 3, meaning: 'the size of a grain of noise, as a share of the picture\'s width in thousandths (2 to 10)' },
  noise: { type: 'enum(accent|ink|muted)', default: 'accent', meaning: 'the palette role the noise leans on' },
  wobble: { type: 'number', default: 1, meaning: 'how loose the rough draft is, 0 (only soft) to 2' },
  patches: { type: 'number', default: 1, meaning: 'how unevenly the picture comes up, 0 (all at once) to 2' },
  line: { type: 'enum(accent|ink|surface|none)', default: 'accent', meaning: 'the palette role of the progress line, or none' },
};

export default {
  name: 'developing',
  group: 'entrances',
  dur: 2.8,
  params,
  at(el, p, ctx) {
    if (p >= 1) return;
    const img = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!img?.naturalWidth || !img.offsetWidth) return;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, host = img.parentElement, w = img.offsetWidth, h = img.offsetHeight;
    const cell = Math.max(2, (w * num(v('grain'), 2, 10, 3)) / 1000), gw = Math.round(w / cell), gh = Math.round(h / cell);
    const seed = Math.floor(ctx.random() * 1e6), e = prepare(img, w, h, gw, gh, seed);
    const roles = Object.fromEntries(['ink', 'canvas', 'accent', 'muted', 'surface'].map((r) => [r, roleRgb(el, r)]));
    const lead = roles[v('noise')] ?? roles.accent, other = v('noise') === 'muted' ? roles.accent : roles.muted;
    const wobble = num(v('wobble'), 0, 2, 1), patches = num(v('patches'), 0, 2, 1);
    const c = doc.createElement('canvas'), small = doc.createElement('canvas');
    c.width = w; c.height = h; small.width = gw; small.height = gh;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none`;
    const sg = small.getContext('2d'), out = sg.createImageData(gw, gh), o = out.data, t = q * (ctx.d || 2.8), step = Math.floor(t * STEPS_PER_S);
    const sharpen = smooth(0.48, 0.74, q), loose = wobble * (1 - smooth(0.3, 0.72, q)) * gw * 0.09;
    for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
      // grain that changes twelve times a second
      let z = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(step + seed + 7, 0x85ebca6b);
      z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d); z ^= z >>> 13;
      const r1 = (z & 255) / 255, r2 = ((z >>> 8) & 255) / 255;
      const xx = Math.min(gw - 1, Math.max(0, Math.round(x + (e.dx[i] - 0.5) * loose))), yy = Math.min(gh - 1, Math.max(0, Math.round(y + (e.dy[i] - 0.5) * loose)));
      const at = 4 * (yy * gw + xx), here = 4 * i;
      const signal = smooth(0, 1, (q - 0.06 - (e.patch[i] - 0.5) * 0.4 * patches) / 0.5), grain = 1 - smooth(0.1, 0.72, q);
      const tone = clamp01((e.cloud[i] - 0.5) * 1.3 + 0.5 + (r1 - 0.5) * 0.9), warm = clamp01((e.hue[i] - 0.5) * 2 + 0.5 + (r2 - 0.5) * 0.8);
      for (let b = 0; b < 3; b++) {
        const coloured = other[b] + (lead[b] - other[b]) * warm, noise = tone < 0.5 ? roles.canvas[b] + (coloured - roles.canvas[b]) * tone * 2 : coloured + (roles.surface[b] + (roles.ink[b] - roles.surface[b]) * (r2 > 0.7) - coloured) * (tone - 0.5) * 1.3;
        const draft = e.soft[at + b] + (e.mid[here + b] - e.soft[at + b]) * sharpen;
        o[here + b] = noise + (draft - noise) * signal + (r1 - 0.5) * 90 * grain * signal;
      }
      o[here + 3] = 255;
    }
    sg.putImageData(out, 0, 0);
    const g = c.getContext('2d'), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.imageSmoothingQuality = 'high';
    g.drawImage(small, 0, 0, w, h);
    g.globalAlpha = smooth(0.66, 0.9, q);
    g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    // the line of progress, on a dark or light strip of the canvas so that it reads on any picture
    const away = smooth(0.9, 1, q);
    if (v('line') !== 'none') {
      const th = Math.max(3, Math.min(w, h) * 0.012), m = Math.min(w, h) * 0.05, len = w - 2 * m, y = h - m - th + away * (m + th * 2), done = progressAt(q);
      g.globalAlpha = smooth(0, 0.06, q) * (1 - away);
      const bar = (width, pad, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(m - pad, y - pad, width + 2 * pad, th + 2 * pad, th / 2 + pad); g.fill(); };
      bar(len, th * 0.7, hex(roles.canvas, 0.82));
      bar(len, 0, hex(roles.ink, 0.18));
      bar(Math.max(th, len * done), 0, hex(roles[v('line')] ?? roles.accent));
    }
    img.style.visibility = 'hidden';
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.append(c);
  },
};
