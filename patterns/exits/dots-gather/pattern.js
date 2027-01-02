// exits/dots-gather: the words come apart into dots that still have their letters' shapes; the dots drift off on
// a swirl, left to right, turn to the accent and gather into one round point (or a short line) under the middle of
// where the words stood, which sends out one ring. Run backwards, the point bursts and the dots write the words.
// A canvas declared media; its words are only a sampling target drawn off screen. Closed forms of p.
import { lift, inked, linearOf } from '../../../runtime/kit/lift.js';
import { flowOf } from '../../../runtime/kit/points.js';
import { random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const SWEEP = 0.28, TRIP = 0.54;   // shares of the exit: how long the release takes to cross the line, and one dot's trip

export default {
  name: 'dots-gather',
  group: 'exits',
  dur: 2,
  canvasText: true,
  params: {
    to: { type: 'enum(point|line)', default: 'point', meaning: 'where the dots gather: one round point, or a short line' },
    dots: { type: 'number', default: 1800, meaning: 'how many dots the words break into (400 to 4000)' },
    drift: { type: 'number', default: 0.9, meaning: 'how far they wander on the way, in type sizes (0 to 2)' },
    length: { type: 'number', default: 2.4, meaning: 'the line\'s length, in type sizes (0.5 to 6)' },
    tint: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the colour the dots take as they gather' },
  },
  at(el, p, ctx) {
    if (p <= 0 || p >= 1 || !el.textContent.trim()) return;
    const q = linearOf(ctx, p), prm = ctx.params ?? {}, doc = el.ownerDocument;
    const { items, em, box, k } = lift(el);
    if (!items.length) return;
    inked(el, items);
    const cs = doc.defaultView.getComputedStyle(el), accent = cs.getPropertyValue('--mm-color-accent').trim();

    // where the words are, and the frame, in the slot's own px
    const x0 = Math.min(...items.map((i) => i.x)), x1 = Math.max(...items.map((i) => i.x + i.w));
    const y0 = Math.min(...items.map((i) => i.y)), y1 = Math.max(...items.map((i) => i.y + i.h));
    const pad = Math.ceil(em * 2), W = Math.ceil(x1 - x0) + pad * 2, H = Math.ceil(y1 - y0) + pad * 2, left = x0 - pad, top = y0 - pad;
    const canvas = doc.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${em}px ${cs.fontFamily}`;
    for (const i of items) g.fillText(cs.textTransform === 'uppercase' ? i.text.toUpperCase() : i.text, i.x - left, i.base - top);
    const px = g.getImageData(0, 0, W, H).data, on = (x, y) => px[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 110;
    let area = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (on(x, y)) area += 4;
    if (!area) return;
    const step = Math.max(2, Math.sqrt(area / num(prm.dots, 1800, 400, 4000))), rnd = random(7), dots = [];
    items.forEach((it) => {
      it.go = ((it.x + it.w / 2 - x0) / Math.max(1, x1 - x0)) * SWEEP + 0.03 + (it.line ? 0.05 : 0);
      for (let y = it.y - top + step / 2; y < it.y - top + it.h; y += step) for (let x = it.x - left + step / 2; x < it.x - left + it.w; x += step) {
        if (on(x, y)) dots.push({ x, y, it, a: rnd(), b: rnd(), c: rnd() });
      }
    });

    const line = prm.to === 'line', len = num(prm.length, 2.4, 0.5, 6) * em, R = em * 0.17;
    const tx = (x0 + x1) / 2 - left, ty = (y0 + y1) / 2 - top + (y1 - y0) * 0.12;
    const order = line ? [...dots].sort((a, b) => a.x - b.x) : dots;
    const wander = num(prm.drift, 0.9, 0, 2) * em * (ctx.style?.motion?.travel ?? 1), flow = [0, 0, 0];
    const LEVELS = 8, paths = Array.from({ length: LEVELS + 1 }, () => []);
    order.forEach((d, n) => {
      const start = d.it.go + d.a * 0.07;
      if (q < start) { paths[0].push([d.x, d.y, step * 0.66]); return; }
      const s = clamp01((q - start) / TRIP), e = smooth(s);
      // its place in the point (a sunflower fills the disc evenly) or along the line
      const turn = n * 2.399963, far = R * Math.sqrt((n + 0.5) / order.length);
      const hx = line ? tx + (n / Math.max(1, order.length - 1) - 0.5) * len : tx + Math.cos(turn) * far;
      const hy = line ? ty + (d.b - 0.5) * em * 0.09 : ty + Math.sin(turn) * far;
      flowOf(d.x / em + d.b * 0.6, d.y / em + d.c * 0.6, d.b * 2, s * 2.4, flow);
      const air = Math.sin(Math.PI * s) * wander * 0.45;
      paths[Math.round(smooth(s * 1.15) * LEVELS)].push([d.x + (hx - d.x) * e + flow[0] * air, d.y + (hy - d.y) * e + flow[1] * air - Math.sin(Math.PI * s) * em * 0.35 * d.c,
        step * (0.66 - 0.3 * Math.sin(Math.PI * s) * d.c)]);
    });
    g.clearRect(0, 0, W, H);
    const colour = items[0].color, mix = (l) => (prm.tint === 'ink' || !l ? colour : `color-mix(in srgb, ${accent} ${Math.round((l / LEVELS) * 100)}%, ${colour})`);
    paths.forEach((list, l) => {
      g.fillStyle = mix(l);
      g.beginPath();
      for (const [x, y, r] of list) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
      g.fill();
    });
    // all home: the point (or the line) is one solid shape, and one ring leaves it
    const home = clamp01((q - (SWEEP + TRIP + 0.07)) / (1 - SWEEP - TRIP - 0.07));
    if (home > 0) {
      const ink = mix(LEVELS);
      g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
      g.globalAlpha = clamp01(home * 5);
      g.beginPath();
      if (line) g.roundRect(tx - len / 2, ty - em * 0.055, len, em * 0.11, em * 0.055); else g.arc(tx, ty, R * 1.04, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = (1 - home) * 0.8;
      g.lineWidth = em * 0.04 * (1 - home) + 1;
      const grow = em * 0.7 * (1 - (1 - home) ** 3);
      g.beginPath();
      if (line) g.roundRect(tx - len / 2 - grow * 0.4, ty - em * 0.055 - grow * 0.4, len + grow * 0.8, em * 0.11 + grow * 0.8, em * 0.055 + grow * 0.4); else g.arc(tx, ty, R + grow, 0, Math.PI * 2);
      g.stroke();
    }
    canvas.setAttribute('data-media', ''); canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:absolute;pointer-events:none;left:${left}px;top:${top}px;width:${W}px;height:${H}px`;
    el.append(canvas);
    // each letter gives way to its own dots as they start to move
    for (const i of items) { const a = 1 - clamp01((q - i.go + 0.05) / 0.07); i.node.style.opacity = a >= 1 ? '' : a.toFixed(3); }
  },
};
