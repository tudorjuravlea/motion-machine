// transitions/smear: the first scene's picture stretches into long streaks along one direction until they fill the frame,
// streak by streak they turn into the next picture's colours, and settle as that picture. A few thin sparks of a brand
// colour run with them at the height of it. A scene with no picture smears as stripes of the brand's own colours.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { clamp01, clean, cutClock, hide, inOut } from '../../../runtime/kit/cuts.js';
import { hash, random } from '../../../runtime/kit/random.js';
import { boxOf } from '../../../runtime/kit/room.js';

const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const mix = (a, b, k) => a + (b - a) * k;
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** How stretched the streaks are at q: 0 at both ends, whole across the middle. */
export const stretchAt = (q) => inOut(clamp01(Math.min(q, 1 - q) / 0.44));

// what a scene smears: its largest picture where it stands, or stripes of the brand over the whole frame
function source(section, W, H, vertical, rnd) {
  const doc = section.ownerDocument, img = [...section.querySelectorAll('img[src]')].filter((i) => i.naturalWidth && i.offsetWidth).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
  const b = img ? boxOf(img) : null;
  const box = b ? { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 } : { x: 0, y: 0, w: W, h: H };
  const c = doc.createElement('canvas');
  c.width = Math.round(vertical ? box.h : box.w); c.height = Math.round(vertical ? box.w : box.h);
  const g = c.getContext('2d');
  if (vertical) g.setTransform(0, 1, 1, 0, 0, 0);   // along is always the canvas's x
  if (b) {
    const radius = parseFloat(doc.defaultView.getComputedStyle(img.parentElement).borderTopLeftRadius) || 0;
    const s = Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight);
    g.beginPath(); g.roundRect(0, 0, box.w, box.h, radius); g.clip();
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (box.w - img.naturalWidth * s) / 2, (box.h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  } else {
    const roles = ['canvas', 'canvas', 'surface', 'surface', 'accent', 'muted'].map((r) => roleRgb(section, r)), long = vertical ? box.h : box.w, across = vertical ? box.w : box.h;
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < across;) {
      const th = across * (0.006 + 0.05 * rnd() ** 2), tone = roles[Math.floor(rnd() * roles.length)], fade = g.createLinearGradient(0, 0, long, 0), at = rnd();
      for (const [stop, alpha] of [[0, 0.25], [0.15 + 0.7 * at, 1], [1, 0.25]]) fade.addColorStop(stop, hex(tone, alpha));
      g.fillStyle = hex(roles[0]); g.fillRect(0, Math.floor(y), long, Math.ceil(th) + 1);
      g.fillStyle = fade; g.fillRect(0, Math.floor(y), long, Math.ceil(th) + 1);
      y += th;
    }
  }
  return { c, box, bare: !b };
}

const params = {
  direction: { type: 'enum(right|left|down|up)', default: 'right', meaning: 'which way the streaks run' },
  thickness: { type: 'number', default: 9, meaning: 'how thick a streak is, in thousandths of the frame\'s short side (2 to 30)' },
  ragged: { type: 'number', default: 1, meaning: 'how unevenly the streaks set off, 0 (together) to 2' },
  sparks: { type: 'number', default: 14, meaning: 'how many thin bright streaks run with them (0 to 40)' },
  spark: { type: 'enum(accent|ink|surface)', default: 'accent', meaning: 'the palette role of those streaks' },
};

export default {
  name: 'smear',
  group: 'transitions',
  dur: 1.3,
  params,
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const q = cutClock(p, ctx);
    hide(q < 0.5 ? to : from);
    const stage = to.parentElement, W = to.offsetWidth, H = to.offsetHeight;
    if (!stage || !W || q <= 0) return;
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const dir = v('direction'), vertical = dir === 'down' || dir === 'up', sign = dir === 'left' || dir === 'up' ? -1 : 1;
    const seed = hash(`smear ${ctx.scene ?? ''}`), rnd = random(seed);
    const a = from ? source(from, W, H, vertical, random(seed + 1)) : null, b = source(to, W, H, vertical, random(seed + 2));
    const doc = to.ownerDocument, canvas = doc.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.setAttribute('data-mm-overlay', ''); canvas.setAttribute('data-media', ''); canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:5';
    const g = canvas.getContext('2d');
    if (vertical) g.setTransform(0, 1, 1, 0, 0, 0);
    g.imageSmoothingQuality = 'high';
    const L = vertical ? H : W, across = vertical ? W : H, th = Math.max(2, (Math.min(W, H) * num(v('thickness'), 2, 30, 9)) / 1000), ragged = num(v('ragged'), 0, 2, 1);
    const all = stretchAt(q), grow = inOut(clamp01(all * 1.6 - 0.55));   // it leaves the picture's place late and is back early, off the words
    const rows = Math.ceil(across / th);
    // the page dims to its canvas before the streaks grow over it, so no word is ever left half covered
    g.fillStyle = hex(roleRgb(to, 'canvas'), inOut(clamp01((all - 0.04) / 0.3)));
    g.fillRect(0, 0, L, across);
    // the rows, and a second, fainter lay of them half a row over, which softens one streak into the next
    for (const [lay, strength] of [[0, 1], [0.5, 0.45]]) {
      const own = random(seed + 9);
      for (let i = 0; i < rows; i++) {
        const lag = own(), pick = own(), shift = own(), turn = 0.5 + (own() - 0.5) * 0.14;
        const src = (q < turn && a) || b;
        const k = clamp01(all * (1 + 0.5 * ragged) - 0.5 * ragged * lag * (1 - all * all));
        const box = src.box, u0 = vertical ? box.y : box.x, v0 = vertical ? box.x : box.y, uw = vertical ? box.h : box.w, vh = vertical ? box.w : box.h;
        // where this row lies: in the picture's place at rest, spread over the whole frame at the height of the smear
        const at0 = (i + lay) / rows, at1 = Math.min(1, (i + 1 + lay) / rows);
        const y0 = Math.floor(mix(v0 + at0 * vh, at0 * across, grow)), y1 = Math.ceil(mix(v0 + at1 * vh, at1 * across, grow));
        const far = clamp01(k * 2.2), end0 = mix(mix(u0, 0, far * (sign > 0 ? 0.35 : 1)), 0, grow), end1 = mix(mix(u0 + uw, L, far * (sign > 0 ? 1 : 0.35)), L, grow);
        // ever less of the row, ever longer: its own colours drawn out along it
        const take = Math.max(2, src.c.width * mix(1, 0.05, clamp01(k * 1.05) ** 0.55)), from0 = (src.c.width - take) * mix(sign > 0 ? 0 : 1, 0.12 + 0.76 * pick, clamp01(k * 1.3));
        const th0 = Math.max(1, src.c.height / rows), sy = Math.min(src.c.height - th0, at0 * src.c.height);
        g.globalAlpha = (lay ? strength * clamp01(k * 3) : 1) * (src.bare ? clamp01(all * 2.5) : 1);
        g.drawImage(src.c, from0, sy, take, th0, end0 + sign * (shift - 0.5) * th * 6 * k * (1 - grow), y0, end1 - end0, y1 - y0);
      }
    }
    // sparks: thin lines of one role that cross the frame as the streaks do
    const tint = roleRgb(to, v('spark')), n = Math.round(num(v('sparks'), 0, 40, 14));
    for (let i = 0; i < n; i++) {
      const y = rnd() * across, long = L * (0.18 + 0.5 * rnd()), when = 0.24 + 0.4 * rnd(), k = (q - when) / 0.24 + 0.5;
      if (k <= 0 || k >= 1) continue;
      const head = sign > 0 ? -long + (L + 2 * long) * k : L + long - (L + 2 * long) * k;
      const line = g.createLinearGradient(head, 0, head - sign * long, 0);
      line.addColorStop(0, hex(tint, 0.95 * Math.sin(Math.PI * k))); line.addColorStop(1, hex(tint, 0));
      g.globalAlpha = 1; g.fillStyle = line;
      g.fillRect(Math.min(head, head - sign * long), y, long, th * (0.4 + rnd() * 0.8));
    }
    stage.append(canvas);
  },
};
