// entrances/spiral-portrait: a picture drawn by one single spiral line, from the middle out, thick where the picture is
// strong and thin where it is not. The spiral is round at the heart and squares up toward the edge, so one line fills the
// whole frame. Then the line swells in the picture's own colours until it closes, or stays as the drawing it is. Pure in p.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { luminance } from '../../../runtime/kit/scheme.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const DRAWN = 0.7;   // the line has reached the edge

const cache = new Map();
/** The line, point by point: its centre, the step from it to one side at full pitch, its tone (0 to 1) and how far out it is. */
function spiral(img, w, h, turns, square) {
  const key = `${img.src} ${w} ${h} ${turns} ${square}`;
  if (cache.has(key)) return cache.get(key);
  const R = Math.min(w, h) / 2, pitch = R / turns, cell = Math.max(2, pitch * 0.8), gw = Math.round(w / cell), gh = Math.round(h / cell);
  const c = img.ownerDocument.createElement('canvas');
  c.width = gw; c.height = gh;
  const g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  g.imageSmoothingQuality = 'high';
  g.scale(gw / w, gh / h);
  g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  const px = g.getImageData(0, 0, gw, gh).data;
  const light = Float32Array.from({ length: gw * gh }, (_, i) => (0.2126 * px[4 * i] + 0.7152 * px[4 * i + 1] + 0.0722 * px[4 * i + 2]) / 255);
  const sorted = Float32Array.from(light).sort(), lo = sorted[Math.floor(sorted.length * 0.02)], hi = sorted[Math.floor(sorted.length * 0.98)];
  const span = hi - lo > 0.05 ? hi - lo : 1, points = [];
  // one turn beyond the short side's radius lets the squared line reach into the corners
  for (let a = Math.PI; a < 2 * Math.PI * (turns + 0.6);) {
    const r = (pitch * a) / (2 * Math.PI), far = Math.min(1, r / R), n = 2 + square * 9 * far ** 3, cos = Math.cos(a), sin = Math.sin(a);
    const k = (Math.abs(cos) ** n + Math.abs(sin) ** n) ** (-1 / n), ux = cos * k * (1 + square * (w / (2 * R) - 1)), uy = sin * k * (1 + square * (h / (2 * R) - 1));
    const x = w / 2 + r * ux, y = h / 2 + r * uy;
    const i = Math.min(gh - 1, Math.max(0, Math.floor((y / h) * gh))) * gw + Math.min(gw - 1, Math.max(0, Math.floor((x / w) * gw)));
    points.push({ x, y, ux: ux * pitch, uy: uy * pitch, tone: clamp01((light[i] - lo) / span), far: r / (R * 1.3) });
    a += Math.min(0.2, 3.2 / Math.max(1, r * Math.hypot(ux, uy)));
  }
  cache.set(key, points);
  while (cache.size > 6) cache.delete(cache.keys().next().value);
  return points;
}

// the line as a closed path, `width` giving each point's thickness as a share of the pitch
function path(g, points, upto, width) {
  g.beginPath();
  for (let i = 0; i < upto; i++) { const p = points[i], k = width(p, i) / 2; g[i ? 'lineTo' : 'moveTo'](p.x + p.ux * k, p.y + p.uy * k); }
  for (let i = upto - 1; i >= 0; i--) { const p = points[i], k = width(p, i) / 2; g.lineTo(p.x - p.ux * k, p.y - p.uy * k); }
  g.closePath();
}

const params = {
  lines: { type: 'number', default: 32, meaning: 'how many turns the line makes from the middle to the edge: more is finer (16 to 80)' },
  weight: { type: 'number', default: 0.92, meaning: 'the thickest the line grows, as a share of the room between turns (0.4 to 1)' },
  square: { type: 'number', default: 1, meaning: 'how far the spiral squares up to fill the frame, 0 (a round portrait) to 1' },
  colour: { type: 'enum(ink|accent|muted|picture)', default: 'ink', meaning: 'the line\'s colour: a palette role, or the picture\'s own colours' },
  rest: { type: 'enum(picture|line)', default: 'picture', meaning: 'what stays: the picture, which the line swells into, or the spiral drawing' },
  pen: { type: 'enum(accent|ink|none)', default: 'accent', meaning: 'the palette role of the pen\'s point while it draws, or none' },
};

export default {
  name: 'spiral-portrait',
  group: 'entrances',
  dur: 3.4,
  params,
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const keep = v('rest') === 'line';
    if (p >= 1 && !keep) return;
    const img = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!img?.naturalWidth || !img.offsetWidth) return;
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const doc = el.ownerDocument, host = img.parentElement, w = img.offsetWidth, h = img.offsetHeight;
    const weight = num(v('weight'), 0.4, 1, 0.92), square = num(v('square'), 0, 1, 1);
    const points = spiral(img, w, h, Math.round(num(v('lines'), 16, 80, 32)), square);
    const ink = roleRgb(el, 'ink'), canvas = roleRgb(el, 'canvas');
    // a light line on a dark ground carries the light; a dark line on a light ground carries the dark
    const lum = (c) => luminance(hex(c).slice(0, 7)), glows = lum(ink) > lum(canvas);
    const c = doc.createElement('canvas');
    c.width = w; c.height = h;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none`;
    const g = c.getContext('2d'), s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const picture = () => g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    g.imageSmoothingQuality = 'high';
    const end = keep ? 0.94 : DRAWN, reach = clamp01(q / end), head = reach < 1 ? (reach * reach * (3 - 2 * reach) * 0.35 + reach * 0.65) ** 0.62 : 1;
    const upto = Math.max(2, Math.round(points.length * head));
    const least = v('colour') === 'picture' ? 0.45 : 0.14;   // the picture's own dark colours need room to be seen
    const carried = (pt, i) => weight * (least + (1 - least) * (glows ? pt.tone : 1 - pt.tone) ** 1.15) * (reach < 1 ? clamp01((upto - i) / 160) : 1);
    const swell = keep ? 0 : clamp01((q - DRAWN) / (1 - DRAWN));
    if (v('colour') === 'picture') {
      g.save(); path(g, points, upto, carried); g.clip(); picture(); g.restore();
    } else {
      g.fillStyle = hex(roleRgb(el, v('colour')));
      path(g, points, upto, carried); g.fill();
    }
    if (swell > 0) {
      // from the middle out the line grows until its turns meet, and what it covers is the picture itself
      g.save();
      path(g, points, points.length, (pt) => 1.7 * smooth(0, 0.38, swell - pt.far * 0.55));
      g.arc(w / 2, h / 2, (Math.min(w, h) / 2) * 0.09 * smooth(0, 0.3, swell), 0, 2 * Math.PI);   // the line's own start
      g.clip(); g.clearRect(0, 0, w, h); picture(); g.restore();
      // what the turns leave at the rim comes in last
      g.globalAlpha = smooth(0.82, 1, swell); picture(); g.globalAlpha = 1;
    }
    if (v('pen') !== 'none' && reach < 1 && reach > 0) {
      const pt = points[upto - 1];
      g.fillStyle = hex(roleRgb(el, v('pen')));
      g.beginPath(); g.arc(pt.x, pt.y, Math.max(4, Math.min(w, h) * 0.014), 0, 2 * Math.PI); g.fill();
    }
    img.style.visibility = 'hidden'; el.style.background = 'transparent';
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.append(c);
  },
};
