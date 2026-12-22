// entrances/desk-sting: a programme's title stands big in the middle of the frame between two bars that sweep in and lock,
// then shrinks to the corner mark its layout gave it (`dir: open`), or grows back from that corner to stand between the
// bars and stay (`dir: close`). The title is the slot's own box scaled about its centre, so whatever plate the layout gives
// the mark is the plate of the title. The bars are two overlay rules drawn fresh on every seek.
// `dir: bar` is the lower third's move: the slot's plate grows from its left edge and only then do the words come up
// in it, so no word is ever cut by the growing edge.
// Everything is a function of the time since the entrance began. Open leaves nothing written at p = 1 (the mark is
// in its corner); close leaves the big pose written, which is where it rests.
import { boxOf, inkOf } from '../../../runtime/kit/room.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r2 = (x) => Math.round(x * 100) / 100;
const r4 = (x) => String(Math.round(x * 10000) / 10000);

/** Seconds the bars take to sweep in and lock (open), and the shrink or the growth of the mark. */
export const SWEEP_S = 0.3;
export const MOVE_S = 0.7;
/** The title lands from this much larger (a share), over the first LAND_S seconds. */
const LAND = 0.08, LAND_S = 0.3;
/** `dir: bar`: seconds the plate takes to reach its full width, and the words after it. */
export const BAR_S = 0.3;
export const WORDS_S = 0.15;

const params = {
  dir: { type: 'enum(open|close|bar)', default: 'open', meaning: 'open: the title stands big, then shrinks to the corner and stays there; close: the mark grows from the corner and stays big; bar: a plate grows from the left to its full width, then its words come up' },
  hold: { type: 'number', default: 0.25, meaning: 'open only: seconds the title stands locked between the bars before it shrinks, 0 to 1' },
  fill: { type: 'number', default: 0.8, meaning: 'how much of the frame\'s width the big title covers, 0.4 to 0.95' },
  bars: { type: 'enum(on|off)', default: 'on', meaning: 'the two bars that sweep in and lock beside the big title' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const dirOf = (prm) => (prm?.dir === 'close' || prm?.dir === 'bar' ? prm.dir : 'open');
const holdOf = (prm) => Math.min(1, Math.max(0, Number(prm?.hold ?? DEFAULTS.hold) || 0));

/** Its length: open is the sweep, the hold and the shrink; close is the growth; bar is the plate, then the words. */
export const lengthOf = (prm) => {
  const dir = dirOf(prm);
  return dir === 'bar' ? BAR_S + WORDS_S : dir === 'close' ? MOVE_S + 0.2 : SWEEP_S + holdOf(prm) + MOVE_S;
};

/** `dir: bar` at `u` seconds: `plate` is the share of the width shown, `words` how strong the words are (0 until the plate is whole). */
export function plateAt(u) {
  const share = (v) => clamp01(Math.round(v * 1e9) / 1e9);
  return { plate: share(u / BAR_S), words: share((u - BAR_S) / WORDS_S) };
}

/** The most of the frame's height the big title's plate takes, so a wide frame keeps room for a line under it. */
const TALL = 0.22;

/** The scale that makes `ink` (width) cover `fill` of the frame's width, or less when the plate (`ink.h`) would pass TALL of its height; at least 1. */
export function bigScale(ink, frame, fill) {
  const f = Math.min(0.95, Math.max(0.4, fill));
  const tall = ink.h && frame.h ? (frame.h * TALL) / ink.h : Infinity;
  return Math.max(1, Math.min((frame.w * f) / Math.max(1, ink.w), tall));
}

/** How far the move is at `u` seconds, 0 to 1, in linear time (before the spring): open moves after sweep and hold, close from the start. */
export function moveTime(dir, u, hold) {
  const q = dir === 'close' ? u / MOVE_S : (u - SWEEP_S - hold) / MOVE_S;
  return clamp01(Math.round(q * 1e9) / 1e9);
}

/** The pose at `u`: `k` is how big the title is (1 big and in the middle, 0 docked in the corner). `x` turns linear move time into the spring's progress. */
export function kAt(dir, u, hold, x = (q) => q) {
  const q = moveTime(dir, u, hold);
  const s = q <= 0 ? 0 : q >= 1 ? 1 : x(q);
  return dir === 'close' ? Math.min(1, s) : 1 - Math.min(1, s);
}

/** The share of the title scale added while it lands, open only: 0 once it has landed. */
export const landAt = (dir, u) => (dir === 'close' ? 0 : LAND * (1 - clamp01(u / LAND_S)) ** 2);

/**
 * Where each bar is: the part of its length that shows, `a` to `b` (0 the start, 1 the end of the bar). The first bar
 * starts at the left edge, the second at the right (mirror it). Open: sweeps in over SWEEP_S, stays, and is swept off the
 * other way as the move begins. Close: sweeps in once the mark has all but arrived (so no bar crosses the title on its way) and stays, which is where it rests.
 */
export function barAt(dir, u, hold) {
  if (dir === 'close') return { a: 0, b: clamp01(Math.round(((u - MOVE_S * 0.85) / 0.3) * 1e9) / 1e9) };
  const into = clamp01(u / SWEEP_S);
  const leave = clamp01(Math.round(((u - SWEEP_S - hold) / (MOVE_S * 0.25)) * 1e9) / 1e9);
  return leave > 0 ? { a: leave, b: 1 } : { a: 0, b: 0.3 + 0.7 * into };
}

function bar(doc, side, y, h, x0, w, role, shown) {
  const el = doc.createElement('div');
  el.className = 'mm-desk-sting__bar';
  el.setAttribute('data-mm-overlay', '');
  const a = side === 'left' ? shown.a : 1 - shown.b, b = side === 'left' ? shown.b : 1 - shown.a;
  el.style.cssText = `left:${r2(x0)}px;top:${r2(y)}px;width:${r2(w)}px;height:${r2(h)}px;background:var(--mm-color-${role});clip-path:inset(0 ${r4((1 - b) * 100)}% 0 ${r4(a * 100)}%)`;
  return el;
}

export default {
  name: 'desk-sting',
  group: 'entrances',
  params,
  durationOf: lengthOf,
  at(el, pRaw, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const dir = dirOf(prm), hold = holdOf(prm);
    if (dir === 'bar') {
      if (pRaw >= 1) { el.style.clipPath = 'none'; return; }
      const at = plateAt(Math.max(0, pRaw) * lengthOf(prm));
      const shown = ctx.ease ? ctx.ease('enter', at.plate) : at.plate;
      el.style.clipPath = at.plate >= 1 ? 'none' : `inset(0 ${r4((1 - shown) * 100)}% 0 0)`;
      if (at.words < 1) el.style.webkitTextFillColor = `color-mix(in srgb, currentColor ${r2(at.words * 100)}%, transparent)`;
      return;
    }
    const box = boxOf(el), ink = inkOf(el), stage = el.closest?.('.mm-stage');
    if (!box || !ink || !stage) return;
    const total = lengthOf(prm);
    const u = pRaw >= 1 ? total : Math.max(0, Number(ctx.u) >= 0 ? Number(ctx.u) : pRaw * total);
    const q = moveTime(dir, u, hold);
    const k = kAt(dir, u, hold, (x) => ctx.spring(x * ctx.spring.settle('ui'), 'ui'));
    if (dir === 'open' && k <= 0 && u >= total) { el.style.translate = 'none'; el.style.scale = 'none'; return; }
    const frame = { w: stage.offsetWidth, h: stage.offsetHeight };
    const to = { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 };
    const fill = Math.min(0.95, Math.max(0.4, Number(prm.fill) || DEFAULTS.fill));
    const big = bigScale({ w: ink.x1 - ink.x0, h: box.y1 - box.y0 }, frame, fill);
    const scale = (1 + (big - 1) * k) * (1 + landAt(dir, u));
    el.style.transformOrigin = '50% 50%';
    el.style.translate = `${r2((frame.w / 2 - to.x) * k)}px ${r2((frame.h / 2 - to.y) * k)}px`;
    el.style.scale = scale.toFixed(5);
    if (prm.bars === 'off' || (dir === 'open' && q >= 1)) return;
    const shown = barAt(dir, u, hold);
    if (shown.b <= shown.a) return;
    // the bars stand a gap above and below the big title and are as wide as its plate
    const h = (box.y1 - box.y0) * big, bh = Math.max(4, Math.min(frame.w, frame.h) * 0.014), gap = bh * 1.6;
    const w = Math.min(frame.w * fill, (box.x1 - box.x0) * big), x0 = (frame.w - w) / 2;
    const ease = (v) => (ctx.ease ? ctx.ease('enter', clamp01(v)) : clamp01(v));
    const sh = { a: ease(shown.a), b: ease(shown.b) };
    stage.append(
      bar(el.ownerDocument, 'left', frame.h / 2 - h / 2 - gap - bh, bh, x0, w, 'accent', sh),
      bar(el.ownerDocument, 'right', frame.h / 2 + h / 2 + gap, bh, x0, w, 'ink', sh),
    );
  },
};
