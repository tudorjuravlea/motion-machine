// entrances/unwrap: a thing wrapped in paper is opened. Four flaps of paper, a triangle each, cover the element; each turns
// back around its own outer edge, seen in perspective, one after the other (top, right, bottom, left), until all four lie flat
// outside the element, folded toward the corners of the room. The thing inside rises on a spring as the flaps clear it. The flaps
// are drawn over the element (a layer appended to it) in the palette roles and are lit by the angle they have turned to; the
// element's own content is untouched. At p = 1 the flaps lie open and the thing stands whole.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : d)); };

export const OPEN_DEG = 172;
export const STAGGER = 0.08;
// the flaps in the order they open, with the edge each turns about and the axis it turns on
export const FLAPS = [
  { name: 'top', origin: '50% 0%', axis: 'X', sign: 1, clip: 'polygon(0% 0%, 100% 0%, 50% 50%)' },
  { name: 'right', origin: '100% 50%', axis: 'Y', sign: 1, clip: 'polygon(100% 0%, 100% 100%, 50% 50%)' },
  { name: 'bottom', origin: '50% 100%', axis: 'X', sign: -1, clip: 'polygon(0% 100%, 100% 100%, 50% 50%)' },
  { name: 'left', origin: '0% 50%', axis: 'Y', sign: -1, clip: 'polygon(0% 0%, 0% 100%, 50% 50%)' },
];

/** How far flap `i` has turned back at progress p, in degrees: 0 closed, OPEN_DEG open; flap i starts i * STAGGER later. */
export function flapAngle(p, i) {
  const q = clamp01((p - i * STAGGER) / (1 - (FLAPS.length - 1) * STAGGER));
  return OPEN_DEG * q * q * (3 - 2 * q);
}

/** How lit a flap is, 0 (the paper's face, flat to us) to 1 (its back, turned over and in shade): by the angle it has turned to. */
export function shade(angle) { return clamp01(angle / OPEN_DEG); }

/** The scale of the thing inside, seconds `u` after the flaps start to clear it: a rise from `from` to 1 on a spring (spring(u) 0..1). */
export function riseScale(spring01, from) { return from + (1 - from) * spring01; }

const params = {
  rise: { type: 'number', default: 0.84, meaning: 'the size the thing inside starts at, as a share of its own, before it rises (0.5 to 1)' },
  paper: { type: 'enum(surface|line|accent)', default: 'surface', meaning: 'the colour of the paper' },
};

export default {
  name: 'unwrap',
  group: 'entrances',
  dur: 'slow',
  spring: 'ui',
  params,
  at(el, p, ctx) {
    el.querySelectorAll(':scope > .mm-unwrap').forEach((n) => n.remove());
    const from = num(ctx.params?.rise, 0.84, 0.5, 1);
    const paper = ['surface', 'line', 'accent'].includes(ctx.params?.paper) ? ctx.params.paper : 'surface';
    const doc = el.ownerDocument;
    const layer = doc.createElement('div');
    layer.className = 'mm-unwrap';
    layer.dataset.paper = paper;
    FLAPS.forEach((f, i) => {
      const a = flapAngle(p, i);
      const flap = doc.createElement('i');
      flap.className = `mm-unwrap__flap mm-unwrap__flap--${f.name}`;
      flap.style.clipPath = f.clip;
      flap.style.transformOrigin = f.origin;
      flap.style.transform = `rotate${f.axis}(${(f.sign * a).toFixed(2)}deg)`;
      flap.style.setProperty('--mm-unwrap-shade', shade(a).toFixed(3));
      layer.append(flap);
    });
    el.append(layer);
    if (p >= 1) { el.style.scale = 'none'; return; }
    // the thing rises once the first flap is well back
    const u = Math.max(0, (ctx.u ?? p * (ctx.d || 1)) - 0.25 * (ctx.d || 1));
    const s = riseScale(ctx.spring ? clamp01(ctx.spring(u, 'ui')) : clamp01(p), from);
    el.style.scale = String(Math.round(s * 1e4) / 1e4);
  },
};
