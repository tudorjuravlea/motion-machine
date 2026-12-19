// entrances/paper-land: a cut piece of paper is carried in from outside the frame and set down. It
// travels in a straight line from one edge, turned a few degrees, and its hard shadow, far off while
// it is in the air, slides in under it as it lands (--mm-paper-lift, 1 in the air to 0 at rest, read by
// pattern.css). At p = 1 it lies level with only the thin shadow of a sheet on a sheet. Writes
// translate, rotate and --mm-paper-lift. Text on it never overshoots: the kit holds p at 1.
import { boxOf } from '../../../runtime/kit/room.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r2 = (x) => Math.round(x * 100) / 100;

const params = {
  from: { type: 'enum(top|bottom|left|right)', default: 'top', meaning: 'the frame edge the piece comes in from' },
  turn: { type: 'number', default: 4, meaning: 'how far it is turned in the air, degrees, 0 to 12; it lands level' },
};

/** How far outside its place a box starts so that nothing of it shows: [dx, dy] px. */
export function startOf(box, W, H, from, margin) {
  if (from === 'bottom') return [0, H - box.y0 + margin];
  if (from === 'left') return [-(box.x1 + margin), 0];
  if (from === 'right') return [W - box.x0 + margin, 0];
  return [0, -(box.y1 + margin)];
}

export default {
  name: 'paper-land',
  group: 'entrances',
  dur: 'slow',
  params,
  at(el, p, ctx) {
    if (p >= 1) { el.style.translate = 'none'; el.style.rotate = 'none'; el.style.removeProperty('--mm-paper-lift'); return; }
    const q = clamp01(p), k = 1 - q, unit = ctx.unit;
    const box = boxOf(el) ?? { x0: 0, y0: 0, x1: unit * 2, y1: unit * 2 };
    const stage = el.closest?.('.mm-stage'), W = stage?.offsetWidth || unit * 8, H = stage?.offsetHeight || unit * 8;
    const [dx, dy] = startOf(box, W, H, ctx.params?.from ?? params.from.default, unit * 0.6);
    const turn = Math.min(12, Math.max(0, Number(ctx.params?.turn ?? params.turn.default) || 0)) * (ctx.random() < 0.5 ? -1 : 1);
    el.style.translate = `${r2(dx * k)}px ${r2(dy * k)}px`;
    el.style.rotate = `${r2(turn * k)}deg`;
    el.style.setProperty('--mm-paper-lift', String(Math.round(Math.sqrt(k) * 1e4) / 1e4));
  },
};
