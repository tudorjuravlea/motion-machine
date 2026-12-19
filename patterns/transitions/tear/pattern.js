// transitions/tear: the outgoing scene is a sheet of paper that tears open and shows the incoming
// one behind it. The incoming section is clipped to the opening (an irregular polygon), so every
// pixel shows one scene; on the outgoing section an SVG marked data-mm-overlay draws the torn rim,
// a little larger than the opening, in the lighter of ink and canvas (the paper's bare fibre), over
// a hard shadow. The opening has one of four shapes: a hole that widens, a slit that parts, a band
// that opens across the frame, a burst with spikes. The raggedness comes from an integer hash of the
// point and the cut's `seed`, so any seek draws the same tear, and at the end nothing is left.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r1 = (x) => Math.round(x * 10) / 10;
const SVG = 'http://www.w3.org/2000/svg';
const N = 72;   // points round a hole or a burst
const M = 36;   // points along each side of a slit or a band

const params = {
  shape: { type: 'enum(hole|slit|band|burst)', default: 'hole', meaning: 'how the paper opens: a widening hole, an upright slit that parts, a band across the frame, a spiked burst' },
  rough: { type: 'number', default: 1, meaning: 'how ragged the edge is, 0.3 to 2' },
  rim: { type: 'number', default: 1, meaning: 'how wide the bare torn rim is, 0 (none) to 2' },
  seed: { type: 'number', default: 1, meaning: 'another number tears another edge' },
};

// A hash of two integers to [-1, 1).
function jag(a, b) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 2147483648 - 1;
}

/**
 * The opening at progress q of the cut, in frame pixels: [[x, y], ...]. `grow` pushes the edge
 * outwards (the rim). At q = 1 the opening holds the whole frame, whatever the jags.
 */
export function opening(W, H, q, { shape = 'hole', rough = 1, seed = 1, grow = 0 } = {}) {
  const amp = Math.min(W, H) * 0.028 * rough, s = Math.round(seed) * 101;
  const edge = (k) => amp * (0.65 * jag(k, s) + 0.35 * jag(k >> 2, s + 1));
  const cx = W / 2, cy = H / 2, pts = [];
  if (shape === 'slit' || shape === 'band') {
    const across = shape === 'band';   // a band opens up and down, a slit to the sides
    const half = (across ? H : W) / 2 + amp * 1.5, len = across ? W : H;
    const reach = (u) => (across ? q * half : Math.max(0, Math.min(1, q * 1.7 - 0.7 * (2 * u - 1) ** 2)) * half);
    const side = (dir, off) => Array.from({ length: M + 1 }, (_, i) => {
      const u = i / M, r = reach(u), d = r > 0 ? Math.max(0, r + edge(i + off) * Math.min(1, r / (amp * 2 || 1))) + grow : 0;
      const along = -grow + u * (len + 2 * grow);
      return across ? [along, cy + dir * d] : [cx + dir * d, along];
    });
    pts.push(...side(-1, 0), ...side(1, 500).reverse());
  } else {
    const R = Math.hypot(W, H) / 2 / Math.cos(Math.PI / N) + amp * 1.5;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      let r = R * q;
      if (shape === 'burst') { const k = Math.abs(((i % 8) / 4) - 1); r *= 1 - (1 - q) * 0.62 * (1 - k); }   // nine spikes, gone once the sheet is open
      r = r > 0 ? Math.max(0, r + edge(i) * Math.min(1, r / (amp * 2 || 1))) + grow : 0;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts.map(([x, y]) => [r1(x), r1(y)]);
}

// relative luminance of a #rrggbb role, for the paper's bare side
function lum(hex) {
  const m = /^#([0-9a-f]{6})/i.exec(String(hex ?? ''));
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}

function clear(el) {
  if (!el) return;
  el.style.removeProperty('clip-path');
  if (!el.getAttribute('style')) el.removeAttribute('style');
}

export default {
  name: 'tear',
  group: 'transitions',
  dur: 'slow',
  params,
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clear(to);
    if (p >= 1) return;
    const q = clamp01(p), prm = ctx.params ?? {};
    const W = to.offsetWidth || 1, H = to.offsetHeight || 1;
    const opt = { shape: prm.shape ?? 'hole', rough: Math.min(2, Math.max(0.3, Number(prm.rough ?? 1) || 1)), seed: Number(prm.seed ?? 1) || 1 };
    if (q <= 0) { to.style.clipPath = 'inset(50%)'; return; }
    to.style.clipPath = `polygon(${opening(W, H, q, opt).map(([x, y]) => `${x}px ${y}px`).join(', ')})`;
    if (!from) return;
    const unit = Math.min(W, H), rim = Math.min(2, Math.max(0, Number(prm.rim ?? 1))) * unit * 0.016 * Math.min(1, q * 8);
    const seen = getComputedStyle(from), role = (r) => seen.getPropertyValue(`--mm-color-${r}`).trim() || ctx.style?.color?.[r];   // as the section wears them: its scheme may swap the two
    const c = { ink: role('ink'), canvas: role('canvas') }, light = lum(c.ink) > lum(c.canvas) ? 'ink' : 'canvas', dark = light === 'ink' ? 'canvas' : 'ink';
    const doc = from.ownerDocument, svg = doc.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'mm-tx-tear');
    svg.setAttribute('data-mm-overlay', '');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // the rim's outer edge has jags of its own, so it is wide here and thin there
    const text = (grow, seed) => opening(W, H, q, { ...opt, seed, grow }).map((v) => v.join(',')).join(' '), outer = text(rim * 1.6, opt.seed + 40);
    for (const [points, fill, dx, dy] of [[outer, `color-mix(in srgb, var(--mm-color-${dark}) 34%, transparent)`, unit * 0.008, unit * 0.012], [outer, `var(--mm-color-${light})`, 0, 0], [text(unit * 0.003, opt.seed), `color-mix(in srgb, var(--mm-color-${dark}) 45%, transparent)`, 0, 0]]) {
      const poly = doc.createElementNS(SVG, 'polygon');
      poly.setAttribute('points', points);
      if (dx) poly.setAttribute('transform', `translate(${r1(dx)} ${r1(dy)})`);
      poly.setAttribute('style', `fill: ${fill}`);
      svg.appendChild(poly);
    }
    from.appendChild(svg);
  },
};
