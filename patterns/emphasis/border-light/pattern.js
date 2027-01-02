// emphasis/border-light: a small light runs round the border of a card or button, a soft tail behind it, turning each
// corner on its radius, and lays a faint glow on the surface it passes. A slot with a fill, an image or a border is
// lapped on its own edge; bare words get a thin card drawn round them while the light runs. Writes an SVG inside the
// slot; at p = 0 and p = 1 it writes nothing.
import { hash } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;
const LAYERS = 28;

const params = {
  laps: { type: 'number', default: 1.5, meaning: 'how many times the light goes round (1 to 4)' },
  tail: { type: 'number', default: 0.32, meaning: 'the length of the tail, as a share of the way round (0.1 to 0.6)' },
  weight: { type: 'number', default: 0.085, meaning: 'the thickness of the light, in type sizes (0.02 to 0.16)' },
  corner: { type: 'number', default: 0.6, meaning: 'how round the drawn card is, 0 square to 1 a pill (a slot with its own edge keeps its radius)' },
  color: { type: 'enum(accent|glow|ink)', default: 'accent', meaning: 'the colour of the light' },
  twin: { type: 'boolean', default: false, meaning: 'a second light runs opposite the first' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

export default {
  name: 'border-light',
  group: 'emphasis',
  dur: 3.2,
  params,
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const prm = { ...DEFAULTS, ...ctx.params }, doc = el.ownerDocument, cs = doc.defaultView.getComputedStyle(el);
    const em = parseFloat(cs.fontSize) || 40, box = el.getBoundingClientRect(), k = box.width / w || 1;
    const plate = cs.backgroundImage !== 'none' || !/^(transparent|rgba\(.*,\s*0\))$/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
    let x = 0, y = 0, cw = w, ch = h, rad = parseFloat(cs.borderTopLeftRadius) || 0;
    if (!plate) {
      // a card round the words, as roomy as the frame and the next words allow
      const range = doc.createRange(); range.selectNodeContents(el);
      const ink = range.getBoundingClientRect(), f = el.closest('[data-scene]')?.getBoundingClientRect() ?? box;
      const L = (ink.left - box.left) / k, R = (ink.right - box.left) / k, T = (ink.top - box.top) / k, B = (ink.bottom - box.top) / k;
      let below = (f.bottom - ink.bottom) / k, above = (ink.top - f.top) / k;
      for (const o of el.closest('[data-scene]')?.querySelectorAll('[data-slot]') ?? []) {
        if (o === el || o.contains(el) || el.contains(o) || !o.textContent.trim()) continue;
        const b = o.getBoundingClientRect();
        if (b.top >= ink.bottom - em * 0.2) below = Math.min(below, (b.top - ink.bottom) / k);
        if (b.bottom <= ink.top + em * 0.2) above = Math.min(above, (ink.top - b.bottom) / k);
      }
      const px = Math.max(em * 0.15, Math.min(em * 0.65, Math.min(ink.left - f.left, f.right - ink.right) / k - em * 0.2));
      const py = Math.max(0, Math.min(em * 0.3, below - em * 0.1, above - em * 0.1));
      x = L - px; y = T - py; cw = R - L + px * 2; ch = B - T + py * 2;
      rad = num(prm.corner, 0.6, 0, 1) * Math.min(ch, cw) / 2;
    }
    rad = Math.max(0, Math.min(rad, ch / 2, cw / 2));
    const d = `M ${r1(x + rad)} ${r1(y)} H ${r1(x + cw - rad)} A ${r1(rad)} ${r1(rad)} 0 0 1 ${r1(x + cw)} ${r1(y + rad)} V ${r1(y + ch - rad)} A ${r1(rad)} ${r1(rad)} 0 0 1 ${r1(x + cw - rad)} ${r1(y + ch)} H ${r1(x + rad)} A ${r1(rad)} ${r1(rad)} 0 0 1 ${r1(x)} ${r1(y + ch - rad)} V ${r1(y + rad)} A ${r1(rad)} ${r1(rad)} 0 0 1 ${r1(x + rad)} ${r1(y)} Z`;
    const make = (tag, into, attrs) => { const e = doc.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); into.append(e); return e; };
    const colour = `var(--mm-color-${['glow', 'ink'].includes(prm.color) ? prm.color : 'accent'})`;
    const thick = num(prm.weight, 0.085, 0.02, 0.16) * em, id = `mm-bl-${hash(`${ctx.scene} ${el.dataset.slot} ${el.textContent}`)}`;
    const here = smooth(q / 0.1) * smooth((1 - q) / 0.14);
    const svg = make('svg', el, { class: 'mm-border-light', width: w, height: h, 'aria-hidden': 'true' });
    const defs = make('defs', svg, {});
    const halo = make('radialGradient', defs, { id: `${id}-halo` });
    for (const [offset, o] of [[0, 1], [0.35, 0.4], [1, 0]]) make('stop', halo, { offset }).style.cssText = `stop-color:${colour};stop-opacity:${o}`;
    make('path', make('clipPath', defs, { id: `${id}-in` }), { d });
    const track = make('path', svg, { d });
    track.style.cssText = `stroke:${colour};stroke-width:${r1(thick * 0.45)}px;opacity:${(0.28 * here).toFixed(3)}`;
    const len = track.getTotalLength();
    const tail = num(prm.tail, 0.32, 0.1, 0.6) * len;
    // it leaves gently, runs, and draws its tail in as it stops
    const run = clamp01((q - 0.04) / 0.92), travel = (run * 0.5 + smooth(run) * 0.5) * num(prm.laps, 1.5, 1, 4) * len;
    const grow = Math.min(tail, travel) * smooth((1 - q) / 0.2);
    const heads = prm.twin === true || prm.twin === 'true' ? [0, len / 2] : [0];
    for (const from of heads) {
      const head = (from + travel) % len, at = track.getPointAtLength(head);
      make('circle', svg, { cx: r1(at.x), cy: r1(at.y), r: r1(Math.min(ch * 0.9, em * 1.6)), fill: `url(#${id}-halo)`, 'clip-path': `url(#${id}-in)` }).style.opacity = (0.2 * here).toFixed(3);
      const light = make('g', svg, { class: 'mm-border-light__tail' });
      light.style.color = colour;
      // many short dashes laid over one another, each shorter than the last, make one tail with no steps to see
      for (let i = 1; i <= LAYERS && grow > 1; i++) {
        const u = i / LAYERS, seg = grow * (1 - u) + 1;
        const path = make('path', light, { d });
        path.style.cssText = `stroke:${colour};stroke-width:${r1(thick * (0.35 + 0.75 * u))}px;stroke-dasharray:${r1(seg)} ${r1(len - seg)};stroke-dashoffset:${r1(seg - head)};opacity:${(here * (0.06 + 0.16 * u * u)).toFixed(3)}`;
      }
      make('circle', light, { cx: r1(at.x), cy: r1(at.y), r: r1(thick * 1.9), fill: `url(#${id}-halo)` }).style.opacity = here.toFixed(3);
      make('circle', light, { cx: r1(at.x), cy: r1(at.y), r: r1(thick * 0.75) }).style.cssText = `fill:${colour};opacity:${here.toFixed(3)}`;
    }
    if (cs.position === 'static') el.style.position = 'relative';
  },
};
