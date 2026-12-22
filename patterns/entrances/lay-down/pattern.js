// entrances/lay-down: a thing is set down on a surface seen from above. It starts a little larger (nearer the lens) and turned a few
// degrees, with its shadow far and soft (--mm-lay-lift, 1 in the air to 0 at rest, read by the layout), and lands: the size, the turn and the
// shadow close in together and stop. It never passes its place. Writes scale, rotate, opacity and --mm-lay-lift; nothing is left written at rest.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r4 = (x) => Math.round(x * 1e4) / 1e4;
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : d)); };

const params = {
  turn: { type: 'number', default: 5, meaning: 'degrees it is turned in the air, 0 to 15; it lands level, the side it turns to is fixed for each element' },
  size: { type: 'number', default: 1.14, meaning: 'how much larger it starts, as a multiple of its own size (1 to 1.4)' },
};

/** The size, turn (degrees) and lift (1 in the air, 0 down) at progress p: they close in together on an ease-out curve. */
export function pose(p, { turn = 5, size = 1.14, side = 1 } = {}) {
  const q = clamp01(p), k = (1 - q) ** 3;
  return { scale: 1 + (size - 1) * k, turn: turn * side * k, lift: Math.sqrt(k) };
}

export default {
  name: 'lay-down',
  group: 'entrances',
  dur: 'standard',
  params,
  at(el, p, ctx) {
    if (p >= 1) { el.style.scale = 'none'; el.style.rotate = 'none'; el.style.opacity = ''; el.style.removeProperty('--mm-lay-lift'); return; }
    const side = ctx.random() < 0.5 ? -1 : 1;
    const g = pose(p, { turn: num(ctx.params?.turn, 5, 0, 15), size: num(ctx.params?.size, 1.14, 1, 1.4), side });
    el.style.scale = String(r4(g.scale));
    el.style.rotate = `${r4(g.turn)}deg`;
    el.style.opacity = String(r4(clamp01(p * 5)));
    el.style.setProperty('--mm-lay-lift', String(r4(g.lift)));
  },
};
