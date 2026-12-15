// The crop that follows a speaker's head, pure and in Node so the same masks give the same crop on every run.
// A wide recording becomes a vertical (or square, or 4x5) one by cutting the largest window of the target shape
// out of each frame and moving it along ONE axis: sideways when the window is narrower than the frame (a 9x16
// window from 16:9), up and down when it is shorter (a 16:9 window from a taller frame). Where the head is comes
// from `headBox` (footage-face.mjs): its centre in the frame's pixels. A frame whose mask holds no head, or one
// under MIN_HEAD of the frame's area, has no target; it holds the last known one, and leading ones take the first.
//
// The path is a follow with a dead zone, in these steps for each frame:
//   1. The window starts on the first head, clamped inside the frame.
//   2. While the head stays within DEAD_ZONE of the crop's size either side of the window's anchor, the window
//      does not move: a speaker who sways is not followed. The anchor is the window's middle, except along y,
//      where it is HEAD_AT of the window's height from its top, so the head sits above the middle.
//   3. When the head leaves the dead zone the window follows: a critically damped ease toward putting the head on
//      the anchor, with time constant FOLLOW_S seconds (no overshoot), at no more than MAX_SPEED of the crop's size
//      a second. The window stops following once it is within SETTLE of the crop's size of that place, and the
//      dead zone rules again. A window pushed against the frame's edge stops there.
//   4. At a frame that opens a new scene (`scenes`, in seconds) the window jumps straight to the head: easing
//      across a cut would slide the picture.
// Positions are whole pixels and EVEN (the frames are 4:2:0, so a crop starts on an even pixel): the float path is
// rounded to the nearest even number, so one frame's move can differ from the float path by up to 2 px. The crop's
// own size is even too: `cropSize` rounds the exact shape to the nearest even number (half up), so 9x16 from
// 1920x1080 is 608x1080 (607.5 rounds to 608). With no head in any frame the window stays centred.

/** The shapes `--to` takes, width over height. */
export const TARGETS = { '9x16': [9, 16], '4x5': [4, 5], '1x1': [1, 1], '16x9': [16, 9] };
/** A head box under this share of the frame's area is no head. */
export const MIN_HEAD = 0.01;
/** The head may move this share of the crop's size either side of the anchor before the window follows. */
export const DEAD_ZONE = 0.12;
/** The follow's time constant, seconds. */
export const FOLLOW_S = 0.6;
/** The window never moves faster than this share of the crop's size a second (jumps at a scene change excepted). */
export const MAX_SPEED = 0.35;
/** Along y the head's centre sits this share of the window's height from its top. */
export const HEAD_AT = 0.38;
/** A follow ends when the window is this share of the crop's size from the place it is easing to. */
export const SETTLE = 0.01;

const r4 = (x) => Math.round(x * 10000) / 10000;
const even = (n) => 2 * Math.round(n / 2);
const down = (n) => 2 * Math.floor(n / 2);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** { w, h } of the largest window of shape `to` that fits a frame, both even. */
export function cropSize(frameW, frameH, to) {
  const t = TARGETS[to];
  if (!t) throw new Error(`--to takes ${Object.keys(TARGETS).join(', ')}, not "${to}"`);
  const r = t[0] / t[1];
  if (frameW / frameH >= r) { const h = down(frameH); return { w: Math.min(down(frameW), even(h * r)), h }; }
  const w = down(frameW);
  return { w, h: Math.min(down(frameH), even(w / r)) };
}

/** The head's centre [x, y] in the frame's pixels from a `headBox` (shares of the frame), or null when there is no head. */
export function headCentre(box, frameW, frameH) {
  if (!box) return null;
  const [x0, y0, x1, y1] = box;
  if ((x1 - x0) * (y1 - y0) < MIN_HEAD) return null;
  return [((x0 + x1) / 2) * frameW, ((y0 + y1) / 2) * frameH];
}

/**
 * The window's position along its axis for every frame: { axis: 'x' | 'y' | null, pos, headless, noHead, jumps, maxMove }.
 * `centres[i]` is frame i's head centre [x, y] or null. `pos[i]` is the window's left (axis x) or top (axis y) edge in
 * whole even pixels; `headless` counts the frames with no head, `noHead` is true when none had one (the window then
 * stays centred), `jumps` lists the frames where the window jumped at a scene change, and `maxMove` is the largest
 * move between two frames outside those jumps, in pixels.
 */
export function cropPath(centres, { frameW, frameH, cropW, cropH, fps, scenes = [] }) {
  const n = centres.length;
  const axis = cropW < frameW ? 'x' : cropH < frameH ? 'y' : null;
  const L = axis === 'x' ? frameW : frameH, C = axis === 'x' ? cropW : cropH;
  const max = axis ? down(L - C) : 0;
  const heads = centres.map((c) => (c ? c[axis === 'y' ? 1 : 0] : null));
  const headless = heads.filter((h) => h == null).length;
  const out = { axis, pos: new Array(n).fill(0), headless, noHead: n > 0 && headless === n, jumps: [], maxMove: 0 };
  if (!axis || !n) return out;
  if (out.noHead) { out.pos.fill(even(max / 2)); return out; }
  let last = heads.find((h) => h != null);
  const h = heads.map((x) => (last = x ?? last));
  const anchor = axis === 'y' ? HEAD_AT : 0.5, dt = 1 / fps, w = 1 / FOLLOW_S, cap = MAX_SPEED * C;
  const goal = (head) => clamp(head - anchor * C, 0, max);
  const cuts = new Set(scenes.map((s) => Math.round(s * fps)));
  const q = (p) => clamp(even(p), 0, max);
  let p = goal(h[0]), v = 0, following = false;
  out.pos[0] = q(p);
  for (let i = 1; i < n; i++) {
    const T = goal(h[i]);
    if (cuts.has(i)) { p = T; v = 0; following = false; out.jumps.push(i); }
    else {
      if (!following && Math.abs(h[i] - (p + anchor * C)) > DEAD_ZONE * C) following = true;
      if (following && Math.abs(p - T) < SETTLE * C) { following = false; v = 0; }
      if (following) {
        const d = p - T, e = Math.exp(-w * dt), k = v + w * d;
        let np = T + (d + k * dt) * e, nv = (v - w * k * dt) * e;
        if (Math.abs(nv) > cap) nv = Math.sign(nv) * cap;
        if (Math.abs(np - p) > cap * dt) np = p + Math.sign(np - p) * cap * dt;
        if ((np - T) * (p - T) < 0) { np = T; nv = 0; }   // never past the place it eases to
        p = np; v = nv;
      }
    }
    out.pos[i] = q(p);
    if (!cuts.has(i)) out.maxMove = Math.max(out.maxMove, Math.abs(out.pos[i] - out.pos[i - 1]));
  }
  return out;
}

/** The crop box { x, y, w, h } of every frame, in the source's pixels, from a `cropPath` result. */
export const cropBoxes = (path, { cropW, cropH }) => path.pos.map((p) => ({ x: path.axis === 'x' ? p : 0, y: path.axis === 'y' ? p : 0, w: cropW, h: cropH }));

/** A head box (shares of the source frame) as shares of the cropped frame, kept inside it; null stays null, a head cropped out entirely is null. */
export function faceInCrop(box, c, frameW, frameH) {
  if (!box) return null;
  const x0 = clamp((box[0] * frameW - c.x) / c.w, 0, 1), x1 = clamp((box[2] * frameW - c.x) / c.w, 0, 1);
  const y0 = clamp((box[1] * frameH - c.y) / c.h, 0, 1), y1 = clamp((box[3] * frameH - c.y) / c.h, 0, 1);
  return x1 > x0 && y1 > y0 ? [r4(x0), r4(y0), r4(x1), r4(y1)] : null;
}

/** The box `c` ({ x, y, w, h }, even) cut from a planar 4:2:0 frame (Y, then U, then V) of W x H. */
export function cropYuv420(buf, W, H, c) {
  const out = Buffer.alloc((c.w * c.h * 3) / 2);
  let o = 0;
  const plane = (base, pw, x, y, w, h) => { for (let r = 0; r < h; r++) { const s = base + (y + r) * pw + x; buf.copy(out, o, s, s + w); o += w; } };
  plane(0, W, c.x, c.y, c.w, c.h);
  plane(W * H, W / 2, c.x / 2, c.y / 2, c.w / 2, c.h / 2);
  plane((W * H * 5) / 4, W / 2, c.x / 2, c.y / 2, c.w / 2, c.h / 2);
  return out;
}

/** The box `c` cut from a one-byte-a-pixel mask of W x H. */
export function cropGray(buf, W, c) {
  const out = new Uint8Array(c.w * c.h);
  for (let r = 0; r < c.h; r++) out.set(buf.subarray((c.y + r) * W + c.x, (c.y + r) * W + c.x + c.w), r * c.w);
  return out;
}
