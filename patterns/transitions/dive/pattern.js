// transitions/dive: the camera goes into one place of the outgoing scene and the next scene is already there, small, in that
// place; or, the other way, the incoming scene starts close on one of its places and pulls back until all of it is seen.
// Both sections share one zoom about one fixed point, so they move as one picture. The zoom grows by equal ratios, so its
// speed looks even whatever its size.
import { boxOf, clamp01, clean, cutClock, heavy, hide } from '../../../runtime/kit/cuts.js';

const r4 = (x) => Math.round(x * 10000) / 10000;
/** The part of a W x H frame the camera ends on: the frame's own shape, centred on the box, never under `least` of the frame. */
export function doorOf(box, W, H, least = 0.16) {
  const b = box ?? { x: W * 0.4, y: H * 0.4, w: W * 0.2, h: H * 0.2 }, w = Math.min(W * 0.5, Math.max(W * least, b.w, (b.h * W) / H)), h = (w * H) / W;
  return { x: Math.min(W - w, Math.max(0, b.x + b.w / 2 - w / 2)), y: Math.min(H - h, Math.max(0, b.y + b.h / 2 - h / 2)), w, h };
}
/** The zoom that turns the door into the whole frame: its size and the point that stays still. */
export const zoomOf = (door, W) => { const s = W / door.w; return { s, x: (door.x * s) / (s - 1), y: (door.y * s) / (s - 1) }; };

export default {
  name: 'dive',
  group: 'transitions',
  dur: 'slow',
  params: {
    way: { type: 'enum(in|out)', default: 'in', meaning: 'in: go into a place of the outgoing scene; out: pull back from a place of the incoming one' },
    at: { type: 'string', default: '', meaning: 'the place: a slot of that scene, or `head` for the speaker\'s head; empty is the middle of the frame' },
  },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const out = ctx.params?.way === 'out', host = out ? to : from, W = to.offsetWidth || 1, H = to.offsetHeight || 1, name = String(ctx.params?.at ?? '').trim(), box = boxOf(host, name);
    if (name && !box) { const w = to.ownerDocument.defaultView?.mm?.warnings, msg = `transitions/dive: "${name}" has no box in scene ${host?.dataset?.scene ?? '?'}; the camera goes to the middle of the frame`; if (Array.isArray(w) && !w.includes(msg)) w.push(msg); }
    const door = doorOf(box, W, H), z = zoomOf(door, W), q = heavy(cutClock(p, ctx)), e = out ? 1 - q : q, big = z.s ** e;
    // the scene that holds the door, and the scene that stands in it
    const room = out ? to : from, guest = out ? from : to, seen = clamp01((e - 0.02) / 0.14), origin = `${r4(z.x)}px ${r4(z.y)}px`;
    if (room) { room.style.transformOrigin = origin; room.style.transform = `scale(${r4(big)})`; }
    if (!guest) return;
    if (seen <= 0) { hide(guest); return; }
    guest.style.transformOrigin = origin; guest.style.transform = `scale(${r4(big / z.s)})`; guest.style.opacity = String(r4(seen));
    if (out) guest.style.zIndex = '3';
  },
};
