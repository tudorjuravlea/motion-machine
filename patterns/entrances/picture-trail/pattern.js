// entrances/picture-trail: pictures are dropped one after another along a curved path, each settling with a small turn
// and nudging the ones it lands on; the newest always lies on top, and the last one, the slot's own, grows into the hero
// and covers them all. With no other pictures named, the trail is plates painted in the brand's roles. Pure in p.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { listOf } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, k) => a + (b - a) * k;
const out = (x) => 1 - (1 - x) ** 3;
const glide = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const LAST_DROP = 0.56, DROP = 0.16, GROW = 0.72;   // when the hero is dropped, how long a drop takes, when the hero starts to grow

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
function plate(g, w, h, n, roles) {
  const [sky, sun, near] = [['accent', 'surface', 'ink'], ['surface', 'accent', 'muted'], ['muted', 'ink', 'accent'], ['ink', 'accent', 'muted']][n % 4];
  g.fillStyle = hex(roles(sky)); g.fillRect(0, 0, w, h);
  g.fillStyle = hex(roles(sun)); g.beginPath(); g.arc(w * (0.22 + 0.55 * ((n * 0.61) % 1)), h * 0.36, h * 0.15, 0, 2 * Math.PI); g.fill();
  g.fillStyle = hex(roles(near), 0.85); g.beginPath(); g.ellipse(w * (0.75 - 0.45 * ((n * 0.43) % 1)), h * 1.15, w * 0.62, h * 0.55, 0, 0, 2 * Math.PI); g.fill();
}

// an image covering the box [0, 0, w, h]
function cover(g, img, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
}

/** Where card i of n lies, as shares of the box: along one curve from left to right, each with its own small turn. */
export function spotOf(i, n, bend, turn) {
  const k = n > 1 ? i / (n - 1) : 0.5;
  return { x: 0.23 + 0.54 * k, y: 0.54 + bend * 0.2 * Math.sin(k * 1.6 * Math.PI + 0.25), a: turn * (i % 2 ? 1 : -1) * (0.55 + 0.45 * ((i * 0.618) % 1)) };
}

const params = {
  pictures: { type: 'string', default: '', meaning: 'the pictures dropped before this one, paths under assets/, separated by |; empty drops plates in the brand\'s colours' },
  count: { type: 'number', default: 6, meaning: 'how many pictures land, the hero included (3 to 10)' },
  size: { type: 'number', default: 0.46, meaning: 'the size of a dropped picture as a share of the hero (0.25 to 0.65)' },
  bend: { type: 'number', default: 1, meaning: 'how much the path curves, 0 (a straight line) to 1.4' },
  turn: { type: 'number', default: 8, meaning: 'the most a picture lies turned, in degrees (0 to 20)' },
};

export default {
  name: 'picture-trail',
  group: 'entrances',
  dur: 2.6,
  params,
  at(el, p, ctx) {
    if (p >= 1) return;
    const hero = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!hero?.naturalWidth || !hero.offsetWidth) return;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, colours = new Map(), roles = (r) => { if (!colours.has(r)) colours.set(r, roleRgb(el, r)); return colours.get(r); };
    ['ink', 'canvas', 'accent', 'surface', 'muted'].forEach(roles);
    const n = Math.round(num(v('count'), 3, 10, 6)), size = num(v('size'), 0.25, 0.65, 0.46), bend = num(v('bend'), 0, 1.4, 1), turn = num(v('turn'), 0, 20, 8);
    const list = listOf(v('pictures')).map(picture);
    const host = hero.parentElement, w = hero.offsetWidth, h = hero.offsetHeight, pad = Math.round(Math.min(w, h) * 0.22);
    const radius = parseFloat(doc.defaultView.getComputedStyle(el).borderTopLeftRadius) || 0;
    const ink = roles('ink'), canvasRgb = roles('canvas'), shade = ink.reduce((a, b) => a + b) < canvasRgb.reduce((a, b) => a + b) ? ink : canvasRgb;
    const c = doc.createElement('canvas');
    c.width = w + 2 * pad; c.height = h + 2 * pad;
    c.setAttribute('data-media', ''); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;left:${hero.offsetLeft - pad}px;top:${hero.offsetTop - pad}px;width:${c.width}px;height:${c.height}px;pointer-events:none`;
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    // the frame stands aside while the pictures fly over it; the kit puts all of it back on every seek
    el.style.overflow = 'visible'; el.style.background = 'transparent'; hero.style.visibility = 'hidden';
    host.append(c);
    const draw = () => {
      const g = c.getContext('2d'), have = list.filter((e) => e.ready), grow = glide(clamp01((q - GROW) / (1 - GROW)));
      g.clearRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      for (let i = 0; i < n; i++) {
        const born = (LAST_DROP * i) / (n - 1), k = clamp01((q - born) / DROP), last = i === n - 1;
        if (k <= 0) continue;
        const s = spotOf(i, n, bend, turn), fall = 1 - out(k);
        // what lands on top of this one presses it a little, and it comes back
        let press = 0;
        for (let j = i + 1; j < n; j++) { const a = (q - (LAST_DROP * j) / (n - 1)) / DROP; if (a > 0.55 && a < 1.6) press += Math.sin((Math.PI * (a - 0.55)) / 1.05) / (j - i); }
        const g1 = last ? grow : 0;
        const cw = w * mix(size, 1, g1), ch = h * mix(size, 1, g1), scale = (1 + 0.16 * fall * (1 - g1)) * (1 - 0.02 * press);
        const tip = ((s.a + 14 * fall * (i % 2 ? 1 : -1)) * (1 - g1) * Math.PI) / 180;
        // never above the box, where the headline stands
        const x = pad + w * mix(s.x, 0.5, g1), y = pad + Math.max((scale * (ch * Math.cos(tip) + cw * Math.abs(Math.sin(tip)))) / 2, h * (mix(s.y, 0.5, g1) - 0.07 * fall * (1 - g1) + 0.006 * press));
        g.save();
        g.globalAlpha = clamp01(k * 3) * (last ? 1 : 1 - clamp01((grow - 0.5) * 2));
        g.translate(x, y);
        g.rotate(tip);
        g.scale(scale, scale);
        const r = mix(radius || ch * 0.07, radius, g1), rim = ch * 0.028 * (1 - g1);
        g.translate(-cw / 2, -ch / 2);
        // higher above the ground: a wider, softer, fainter shadow
        g.shadowColor = hex(shade, (0.42 - 0.2 * fall) * (1 - g1)); g.shadowBlur = h * size * (0.07 + 0.2 * fall); g.shadowOffsetY = h * size * (0.035 + 0.16 * fall);
        g.fillStyle = hex(roles('surface')); g.beginPath(); g.roundRect(-rim, -rim, cw + 2 * rim, ch + 2 * rim, r + rim); g.fill();
        g.shadowColor = hex(shade, 0);
        g.lineWidth = Math.max(1, ch * 0.004); g.strokeStyle = hex(ink, 0.16 * (1 - g1)); g.stroke();
        g.beginPath(); g.roundRect(0, 0, cw, ch, r); g.clip();
        const e = last ? { img: hero } : have.length ? have[i % have.length] : null;
        if (e) cover(g, e.img, cw, ch); else plate(g, cw, ch, i, roles);
        g.restore();
      }
    };
    draw();
    const late = list.filter((e) => !e.ready);
    if (late.length) ctx.afterSettle?.(() => Promise.all(late.map((e) => e.done)).then(() => { if (c.isConnected) draw(); }));
  },
};
