// entrances/number-dock: a number fills the frame, holds, then shrinks to the corner its layout gave it.
// The entrance has two holds and one move: big and still for `hold` seconds (the first frame already shows
// the number, so the opening is the number), then a spring carries it, centre to centre, from the middle of
// the frame to its own place while it scales down. Writes translate and scale about the box's centre;
// nothing at p = 1. Type never overshoots, so a number (type) stops on its place; an object may pass it a hair.
import { boxOf, inkOf } from '../../../runtime/kit/room.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r2 = (x) => Math.round(x * 100) / 100;

/** Seconds the shrink takes after the hold. */
export const MOVE_S = 0.7;

const params = {
  hold: { type: 'number', default: 0.5, meaning: 'seconds the number stands big and still before it shrinks, 0 to 1.5' },
  fill: { type: 'number', default: 0.88, meaning: 'how much of the frame the big number covers, as a share of the frame\'s width and height, 0.4 to 1' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const holdOf = (prm) => Math.min(1.5, Math.max(0, Number(prm?.hold ?? DEFAULTS.hold) || 0));

/** The scale that makes `ink` (width, height) cover `fill` of the frame in one direction and no more in the other; at least 1. */
export function bigScale(ink, frame, fill) {
  const f = Math.min(1, Math.max(0.4, fill));
  const s = Math.min((frame.w * f) / Math.max(1, ink.w), (frame.h * f) / Math.max(1, ink.h));
  return Math.max(1, s);
}

/** How far through the move the entrance is at `u` seconds: 0 during the hold, 1 when it has arrived (linear time, before the spring). */
export const moveTime = (u, hold, d) => (d > hold ? clamp01((u - hold) / (d - hold)) : 1);

/** The pose at `k` (1 = big in the middle of the frame, 0 = docked): scale, and the move of the box's centre in px. */
export function pose(k, { scale, from, to }) {
  return { scale: 1 + (scale - 1) * k, dx: (from.x - to.x) * k, dy: (from.y - to.y) * k };
}

export default {
  name: 'number-dock',
  group: 'entrances',
  params,
  /** Its length: the hold, then the shrink. */
  durationOf: (prm) => holdOf(prm) + MOVE_S,
  at(el, pRaw, ctx) {
    if (pRaw >= 1) { el.style.translate = 'none'; el.style.scale = 'none'; return; }
    const prm = { ...DEFAULTS, ...ctx.params };
    const hold = holdOf(prm);
    const u = Math.max(0, Number(ctx.u) || 0), d = Number(ctx.d) > 0 ? Number(ctx.d) : hold + MOVE_S;
    const q = moveTime(u, hold, d);
    const x = q <= 0 ? 0 : q >= 1 ? 1 : ctx.spring(q * ctx.spring.settle('ui'), 'ui');
    const k = 1 - Math.min(1, x);
    const box = boxOf(el), ink = inkOf(el), stage = el.closest?.('.mm-stage');
    if (!box || !ink || !stage) return;
    const frame = { w: stage.offsetWidth, h: stage.offsetHeight };
    const to = { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 };
    const scale = bigScale({ w: ink.x1 - ink.x0, h: ink.y1 - ink.y0 }, frame, Number(prm.fill));
    const o = pose(k, { scale, from: { x: frame.w / 2, y: frame.h / 2 }, to });
    el.style.transformOrigin = '50% 50%';
    el.style.translate = `${r2(o.dx)}px ${r2(o.dy)}px`;
    el.style.scale = o.scale.toFixed(5);
  },
};
