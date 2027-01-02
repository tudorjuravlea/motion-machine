// entrances/echo: faint outline copies of the words stand spread above and below (or along any direction) and
// close in on the line like an accordion, the outer ones fainter; each lands and is gone into it, and the line
// fills from outline to solid as the last ones arrive. The closing runs along the line as a zip, word after
// word. At p = 1 nothing is written: the slot is the plain text.
import { lift } from '../../../runtime/kit/lift.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };

const params = {
  copies: { type: 'number', default: 3, meaning: 'copies on each side of the line (1 to 7)' },
  spread: { type: 'number', default: 0.85, meaning: 'how far apart the copies start, in type sizes (0.1 to 1.5)' },
  angle: { type: 'number', default: 90, meaning: 'the direction they are spread along, in degrees: 90 is up and down, 0 left and right (-180 to 180)' },
  look: { type: 'enum(outline|faint)', default: 'outline', meaning: 'the copies as outlines, or as faint solid words' },
  tint: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the colour the outer copies turn toward' },
  zip: { type: 'number', default: 0.35, meaning: 'how much later each next word closes, 0 all together (0 to 0.6)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

export default {
  name: 'echo',
  group: 'entrances',
  dur: 1.6,
  params,
  at(el, p, ctx) {
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q >= 1 || !el.textContent.trim()) return;
    if (q <= 0) { el.style.opacity = '0'; return; }
    const prm = { ...DEFAULTS, ...ctx.params }, { items, em, box, k } = lift(el, 'word');
    if (!items.length) return;
    const n = Math.round(num(prm.copies, 3, 1, 7)), a = (num(prm.angle, 90, -180, 180) * Math.PI) / 180;
    const gap = num(prm.spread, 0.85, 0.1, 1.5) * em * (ctx.style?.motion?.travel ?? 1), ux = Math.cos(a), uy = Math.sin(a);
    const zip = num(prm.zip, 0.35, 0, 0.6), words = items.length, outline = prm.look !== 'faint';
    // the frame in the slot's own px, so no copy starts cut by an edge
    const f = el.closest('[data-scene]')?.getBoundingClientRect() ?? box, F = { x0: (f.left - box.left) / k, y0: (f.top - box.top) / k, x1: (f.right - box.left) / k, y1: (f.bottom - box.top) / k };
    const reach = (u, lo, hi, a0, a1) => (u > 1e-6 ? (a1 - hi) / u : u < -1e-6 ? (lo - a0) / -u : Infinity);
    const room = (sign) => Math.max(0, Math.min(...items.map((i) => Math.min(reach(sign * ux, i.x, i.x + i.w, F.x0, F.x1), reach(sign * uy, i.y, i.y + i.h, F.y0, F.y1)))));
    const step = [1, -1].map((s) => Math.min(gap, room(s) / n));

    items.forEach((it, w) => {
      const own = clamp01((q - (words > 1 ? (w / (words - 1)) * zip * 0.5 : 0)) / (1 - zip * 0.5));
      // the line itself: an outline first, solid by the end
      const solid = smooth((own - 0.5) / 0.45), s = it.node.style;
      s.webkitTextStroke = solid < 1 ? `${(0.016 * (1 - solid)).toFixed(4)}em ${it.color}` : '';
      s.color = solid >= 1 ? it.color : `color-mix(in srgb, ${it.color} ${(solid * 100).toFixed(1)}%, transparent)`;
      s.opacity = own >= 1 ? '' : clamp01(own * 3.5).toFixed(3);
      for (let c = 1; c <= n; c++) {
        // the inner copies arrive first, the outermost last
        const t = clamp01(own / (0.6 + 0.4 * (c / n))), away = (1 - t) ** 2.4 * c;
        if (t >= 1) continue;
        for (const side of [0, 1]) {
          const d = (side ? -1 : 1) * away * step[side];
          if (!step[side]) continue;
          const g = it.node.cloneNode(true), ink = prm.tint === 'ink' ? it.color : `color-mix(in srgb, var(--mm-color-accent) ${Math.round((c / n) * 100)}%, ${it.color})`;
          g.style.translate = `${(ux * d).toFixed(2)}px ${(uy * d).toFixed(2)}px`;
          g.style.color = outline ? 'transparent' : ink;
          g.style.webkitTextStroke = outline ? `0.014em ${ink}` : '';
          g.style.textShadow = 'none';
          const level = (outline ? 0.85 : 0.4) * (1 - (c - 1) / (n + 0.5));
          g.style.opacity = (level * clamp01(own * 5) * clamp01((1 - t) * 3)).toFixed(3);
          el.insertBefore(g, items[0].node);
        }
      }
    });
  },
};
