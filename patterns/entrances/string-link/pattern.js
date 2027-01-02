// entrances/string-link: two things (shapes, a picture or words) appear, and many fine strings fly from the outline of
// one to the outline of the other, pulled taut with a twist that gives them a waist; they sway, settle to stillness, and a
// glint runs across them from the first to the second: the two are connected. Side by side in a wide slot, one over the
// other in a tall one. Fills the slot and stays.
import { hash } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;
const TAU = Math.PI * 2;

const params = {
  from: { type: 'string', default: 'circle', meaning: 'the first thing: circle, square, triangle, picture, or your own word' },
  to: { type: 'string', default: 'square', meaning: 'the second thing: circle, square, triangle, picture, or your own word' },
  strings: { type: 'number', default: 52, meaning: 'how many strings (12 to 100)' },
  sway: { type: 'number', default: 1, meaning: 'how far the strings swing before they settle (0 to 2)' },
  twist: { type: 'number', default: 0.22, meaning: 'how far round the far end is turned, which pinches a waist (0 to 0.45)' },
  color: { type: 'enum(accent|glow|ink)', default: 'accent', meaning: 'the colour of the strings at the first end; they turn to ink at the second' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** Where the outline of a shape is at angle `a`, from its centre; `rx`, `ry` its half sizes. */
function edge(kind, a, rx, ry) {
  const c = Math.cos(a), s = Math.sin(a);
  if (kind === 'circle') return [c * rx, s * ry];
  if (kind === 'triangle') {
    // an upright triangle: the nearest of its three sides along this direction
    let r = Infinity;
    for (const n of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) { const k = Math.cos(a - n); if (k > 1e-6) r = Math.min(r, 0.56 / k); }
    return [c * r * rx, s * r * ry];
  }
  const e = kind === 'word' ? 2 / 3.4 : 2 / 9;   // a soft capsule round a word, a box with small corners otherwise
  return [Math.sign(c) * Math.abs(c) ** e * rx, Math.sign(s) * Math.abs(s) ** e * ry];
}

export default {
  name: 'string-link',
  group: 'entrances',
  dur: 3.6,
  params,
  at(el, p, ctx) {
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const prm = { ...DEFAULTS, ...ctx.params };
    const W = el.offsetWidth, H = el.offsetHeight;
    el.replaceChildren();
    if (!W || !H || q <= 0) return;
    const doc = el.ownerDocument, tall = H > W * 1.05;
    const make = (tag, into, attrs) => { const e = doc.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); into.append(e); return e; };
    const R = tall ? Math.min(W * 0.31, H * 0.15) : Math.min(H * 0.27, W * 0.15);
    const centres = tall ? [[W / 2, H * 0.26], [W / 2, H * 0.74]] : [[W * 0.23, H / 2], [W * 0.77, H / 2]];
    const svg = make('svg', el, { class: 'mm-link', width: W, height: H, 'aria-hidden': 'true' });
    const things = [String(prm.from).trim() || 'circle', String(prm.to).trim() || 'square'].map((name, i) => {
      const key = name.toLowerCase(), kind = ['circle', 'square', 'triangle', 'picture'].includes(key) ? key : 'word';
      const [cx, cy] = centres[i];
      let rx = R, ry = R, tag = null;
      if (kind === 'triangle') { rx = ry = R * 1.15; }
      if (kind === 'square') { rx = ry = R * 0.9; }
      if (kind === 'picture') { rx = R * 1.12; ry = R * 0.84; }
      if (kind === 'word') {
        tag = doc.createElement('div');
        tag.className = 'mm-link__word';
        tag.textContent = name;
        tag.style.cssText = `left:${r1(cx)}px;top:${r1(cy)}px;font-size:${r1(R * 0.42)}px`;
        el.append(tag);
        const most = (tall ? W * 0.8 : W * 0.34) - R * 0.5;
        if (tag.offsetWidth > most) tag.style.fontSize = `${r1(R * 0.42 * most / tag.offsetWidth)}px`;
        rx = Math.max(R * 0.8, tag.offsetWidth / 2 + R * 0.28); ry = Math.max(R * 0.46, tag.offsetHeight / 2 + R * 0.12);
      }
      return { kind, cx, cy: kind === 'triangle' ? cy + ry * 0.12 : cy, rx, ry, tag };
    });
    const [A, B] = things;
    const colour = `var(--mm-color-${['glow', 'ink'].includes(prm.color) ? prm.color : 'accent'})`;
    const id = `mm-link-${hash(`${ctx.scene} ${el.dataset.slot} ${prm.from} ${prm.to}`)}`;
    const grad = make('linearGradient', make('defs', svg, {}), { id, gradientUnits: 'userSpaceOnUse', x1: A.cx, y1: A.cy, x2: B.cx, y2: B.cy });
    for (const [offset, c] of [[0, colour], [0.5, colour], [1, 'var(--mm-color-ink)']]) make('stop', grad, { offset }).style.stopColor = c;

    const n = Math.round(num(prm.strings, 52, 12, 100)), swing = num(prm.sway, 1, 0, 2), twist = num(prm.twist, 0.22, 0, 0.45);
    const dx = B.cx - A.cx, dy = B.cy - A.cy, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
    const thin = Math.max(1.3, R * 0.01);
    const strings = make('g', svg, {}), glints = make('g', svg, {});
    const time = q * 3.6, calm = (1 - smooth((q - 0.55) / 0.4)), glint = (q - 0.66) / 0.3;
    for (let i = 0; i < n; i++) {
      const u = i / n, a = u * TAU - Math.PI / 2;
      const [ax, ay] = edge(A.kind, a, A.rx, A.ry), [bx, by] = edge(B.kind, a + twist * TAU, B.rx, B.ry);
      const p0 = [A.cx + ax, A.cy + ay], p1 = [B.cx + bx, B.cy + by];
      const from = 0.16 + u * 0.24, fly = smooth((q - from) / 0.22);
      if (fly <= 0) continue;
      // a plucked string: swinging wide when it lands, less each swing, then still
      const since = Math.max(0, time - (from + 0.16) * 3.6);
      const off = R * 0.3 * swing * calm * Math.exp(-since * 0.9) * Math.sin(since * 9 + i * 0.37) * Math.min(1, since * 6 + 0.25);
      const mx = (p0[0] + p1[0]) / 2 + nx * off * 2, my = (p0[1] + p1[1]) / 2 + ny * off * 2;
      const d = `M ${r1(p0[0])} ${r1(p0[1])} Q ${r1(mx)} ${r1(my)} ${r1(p1[0])} ${r1(p1[1])}`;
      const path = make('path', strings, { d, pathLength: 1 });
      path.style.cssText = `stroke:url(#${id});stroke-width:${r1(thin)}px;opacity:0.8${fly < 1 ? `;stroke-dasharray:${fly.toFixed(3)} 2` : ''}`;
      const g = glint * 1.5 - 0.25 - Math.sin(u * Math.PI) * 0.12;
      if (q < 1 && g > -0.14 && g < 1) make('path', glints, { d, pathLength: 1 }).style.cssText = `stroke:${colour};stroke-width:${r1(thin * 2.6)}px;stroke-dasharray:0.14 2;stroke-dashoffset:${(-g).toFixed(3)}`;
    }

    // the two things, over the strings' ends
    things.forEach((t, i) => {
      const born = smooth((q - (i ? 0.08 : 0)) / 0.18);
      const pts = Array.from({ length: 121 }, (_, j) => edge(t.kind, (j / 120) * TAU - Math.PI / 2, t.rx, t.ry));
      const d = `M ${pts.map(([x, y]) => `${r1(t.cx + x)} ${r1(t.cy + y)}`).join(' L ')} Z`;
      const solid = t.kind === 'word' || t.kind === 'picture';
      if (solid) make('path', svg, { d }).style.cssText = `fill:var(--mm-color-canvas);stroke:none;opacity:${born.toFixed(3)}`;
      if (t.kind === 'picture') {
        const g = make('g', svg, {});
        g.style.opacity = born.toFixed(3);
        make('path', g, { d: `M ${r1(t.cx - t.rx * 0.8)} ${r1(t.cy + t.ry * 0.68)} L ${r1(t.cx - t.rx * 0.22)} ${r1(t.cy - t.ry * 0.14)} L ${r1(t.cx + t.rx * 0.1)} ${r1(t.cy + t.ry * 0.3)} L ${r1(t.cx + t.rx * 0.36)} ${r1(t.cy + t.ry * 0.02)} L ${r1(t.cx + t.rx * 0.8)} ${r1(t.cy + t.ry * 0.68)} Z` }).style.cssText = `fill:${colour};stroke:none`;
        make('circle', g, { cx: r1(t.cx + t.rx * 0.46), cy: r1(t.cy - t.ry * 0.42), r: r1(t.ry * 0.17) }).style.fill = 'var(--mm-color-ink)';
      }
      const line = make('path', svg, { d, pathLength: 1 });
      line.style.cssText = `stroke:${i ? 'var(--mm-color-ink)' : colour};stroke-width:${r1(Math.max(2.5, R * 0.028))}px${born < 1 ? `;stroke-dasharray:${born.toFixed(3)} 2` : ''}`;
      if (t.tag && born < 1) t.tag.style.opacity = born.toFixed(3);
    });
  },
};
