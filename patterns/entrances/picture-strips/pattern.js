// entrances/picture-strips: several pictures stand side by side as narrow tall strips. One opens wide while the others make room,
// then the next, each lit as it opens and dimmed as it closes; the last is the slot's own picture, which opens on and on
// until it is the whole frame. With no other pictures named, the strips are plates painted in the brand's roles.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { listOf } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, k) => a + (b - a) * k;
const glide = (x) => { const t = clamp01(x); return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
const out = (x) => 1 - (1 - clamp01(x)) ** 3;
const RISE = 0.17, FILL = 0.82;   // the strips have stood up; the last one starts to take the whole frame

const pictures = new Map();
function picture(src) {
  if (!pictures.has(src)) {
    const img = new Image(), e = { img, ready: false };
    img.src = src;
    e.done = img.decode().then(() => { e.ready = true; }, () => {});
    pictures.set(src, e);
  }
  return pictures.get(src);
}

// a plain plate in the brand's roles: a sky, a sun and a hill
function plate(g, x, w, h, n, roles) {
  const [sky, sun, near] = [['accent', 'surface', 'ink'], ['surface', 'accent', 'muted'], ['muted', 'ink', 'accent'], ['ink', 'accent', 'muted']][n % 4];
  g.fillStyle = hex(roles(sky)); g.fillRect(x, 0, w, h);
  g.fillStyle = hex(roles(sun)); g.beginPath(); g.arc(x + w * (0.4 + 0.2 * ((n * 0.61) % 1)), h * (0.3 + 0.08 * (n % 3)), h * 0.13, 0, 2 * Math.PI); g.fill();
  g.fillStyle = hex(roles(near), 0.85); g.beginPath(); g.ellipse(x + w * (0.7 - 0.4 * ((n * 0.43) % 1)), h * 1.12, w * 0.7, h * 0.52, 0, 0, 2 * Math.PI); g.fill();
}

/** Which of n strips is open at q, as a number that glides from one to the next and rests on each. */
export function openAt(q, n) {
  const s = clamp01((q - RISE) / (FILL - RISE)) * (n - 1), i = Math.min(n - 2, Math.floor(s));
  return i + glide((s - i - 0.48) / 0.52);
}

const params = {
  pictures: { type: 'string', default: '', meaning: 'the pictures opened before this one, paths under assets/, separated by |; empty stands plates in the brand\'s colours' },
  count: { type: 'number', default: 5, meaning: 'how many strips when no pictures are named, the slot\'s own included (3 to 8)' },
  open: { type: 'number', default: 0.62, meaning: 'how much of the width the open strip takes (0.4 to 0.8)' },
  gap: { type: 'number', default: 1, meaning: 'the space between strips, 0 (none) to 3' },
  dim: { type: 'number', default: 0.5, meaning: 'how far a closed strip falls back into the canvas (0 to 0.8)' },
  mark: { type: 'enum(accent|ink|surface|none)', default: 'accent', meaning: 'the palette role of the short line under the open picture, or none' },
};

export default {
  name: 'picture-strips',
  group: 'entrances',
  dur: 3.6,
  params,
  at(el, p, ctx) {
    if (p >= 1) return;
    const hero = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!hero?.naturalWidth || !hero.offsetWidth) return;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, colours = new Map(), roles = (r) => { if (!colours.has(r)) colours.set(r, roleRgb(el, r)); return colours.get(r); };
    ['ink', 'canvas', 'accent', 'surface', 'muted'].forEach(roles);
    const list = listOf(v('pictures')).slice(0, 7).map(picture);
    const n = list.length ? list.length + 1 : Math.round(num(v('count'), 3, 8, 5));
    const share = num(v('open'), 0.4, 0.8, 0.62), dim = num(v('dim'), 0, 0.8, 0.5);
    const host = hero.parentElement, w = hero.offsetWidth, h = hero.offsetHeight;
    const radius = parseFloat(doc.defaultView.getComputedStyle(el).borderTopLeftRadius) || 0;
    const c = doc.createElement('canvas');
    c.width = w; c.height = h;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${hero.offsetLeft}px;top:${hero.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none`;
    el.style.background = 'transparent'; hero.style.visibility = 'hidden';
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.append(c);
    const draw = () => {
      const g = c.getContext('2d'), fill = glide((q - FILL) / (1 - FILL)), at = openAt(q, n);
      g.clearRect(0, 0, w, h);
      g.imageSmoothingQuality = 'high';
      const gap = Math.min(w, h) * 0.018 * num(v('gap'), 0, 3, 1) * (1 - fill), wide = w * share;
      // every strip's width: the closed ones share what the open one leaves
      const lit = Array.from({ length: n }, (_, i) => clamp01(1 - Math.abs(i - at)));
      const room = w - gap * (n - 1), narrow = (room - wide) / (n - 1);
      const widths = lit.map((k, i) => { const own = narrow + (wide - narrow) * k; return i === n - 1 ? mix(own, w, fill) : own * (1 - fill); });
      let x = 0;
      for (let i = 0; i < n; i++) {
        const sw = widths[i], up = out((q - (RISE * 0.75 * i) / n) / (RISE * 0.6)), last = i === n - 1;
        if (sw > 0.5 && up > 0) {
          g.save();
          const y = (1 - up) * h * (i % 2 ? -1 : 1), r = mix(Math.max(radius, Math.min(w, h) * 0.035), radius, last ? fill : 0);
          g.beginPath(); g.roundRect(x, 0, sw, h, Math.min(r, sw / 2)); g.clip();
          g.translate(0, y);
          const e = last ? { img: hero, ready: true } : list[i];
          // the picture is laid out for the open width and waits behind its strip; the last one ends square on the frame
          const pw = last ? mix(wide, w, fill) : wide, centre = last ? mix(x + sw / 2, w / 2, glide((sw / w - share) / (1 - share))) : x + sw / 2;
          if (e?.ready) {
            const s = Math.max(pw / e.img.naturalWidth, h / e.img.naturalHeight) * (1 + 0.06 * (1 - lit[i]) * (last ? 1 - fill : 1));
            g.drawImage(e.img, centre - (e.img.naturalWidth * s) / 2, (h - e.img.naturalHeight * s) / 2, e.img.naturalWidth * s, e.img.naturalHeight * s);
          } else plate(g, centre - pw / 2, pw, h, i, roles);
          const veil = dim * (1 - lit[i]) * (last ? 1 - fill : 1);
          if (veil > 0.004) { g.fillStyle = hex(roles('canvas'), veil); g.fillRect(x, 0, sw, h); }
          const open = clamp01(lit[i] * 2 - 1) * (1 - clamp01(fill * 3));
          if (v('mark') !== 'none' && open > 0 && q > RISE) {
            const m = h * 0.05, th = Math.max(3, h * 0.014), len = Math.min(sw * 0.24, w * 0.14) * out(open);
            g.fillStyle = hex(roles('canvas'), 0.75 * open); g.beginPath(); g.roundRect(x + m - th * 0.7, h - m - th * 1.7, len + th * 1.4, th * 2.4, th * 1.2); g.fill();
            g.fillStyle = hex(roles(v('mark')), open); g.beginPath(); g.roundRect(x + m, h - m - th, len, th, th / 2); g.fill();
          }
          g.restore();
        }
        x += sw + gap * (sw > 0.5 ? 1 : 0);
      }
    };
    draw();
    const late = list.filter((e) => !e.ready);
    if (late.length) ctx.afterSettle?.(() => Promise.all(late.map((e) => e.done)).then(() => { if (c.isConnected) draw(); }));
  },
};
