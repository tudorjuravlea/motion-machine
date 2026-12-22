// entrances/pixel-run: a side-view pixel world and the small hero who runs through it, drawn from grids
// of big square cells in the brand's palette roles and mixes of them. One pattern, several moments
// (the `moment` param): on the `world` slot of layouts/game-run the five scenes of a game (title, level,
// trouble, goal, clear) draw the sky, hills, ground, blocks, the hero, a coin and the overlay (level,
// lives, score, a progress bar that fills to scene n of N); on a words slot, `crate` drops an obstacle
// carrying the words (closed-form bounce, runtime/kit/bounce.js) and `flag` hoists a flag carrying them.
//
// Time: the camera and the words move smoothly; the hero lives on a stepped clock of 12 frames a second,
// aligned to the moment of contact so the frame of the landing is the landing. A hop is a real arc
// (the launch speed and gravity follow from its height and its length). The world is a pure function of
// the seconds since the scene's start and of the instants its words arrive (read from the slots' own
// `data-at`): the hero lands on the block at the instant the step's words arrive, the crate's first
// contact is the second the hero is hurt, the flag is touched as the goal's words arrive. At rest the
// world is still. The pictures are on a canvas declared media (data-media); the words are plain DOM.
import { boxOf, inkOf } from '../../../runtime/kit/room.js';
import { bounceAt, bounceLength, bounceOf, contactLevelDb, contacts } from '../../../runtime/kit/bounce.js';
import { hash } from '../../../runtime/kit/random.js';

export const STEPS_PER_S = 12;
export const AIR = 7 / STEPS_PER_S;     // a hop's flight, seven steps
export const ENTER_S = 0.7;             // the hero runs in from the left edge
export const RUN_S = 1.4;               // the length of the world's own entrance
export const COIN_RISE_S = 0.4, COIN_FLY_S = 0.5, HOIST_S = 0.6, CRATE_FALL_S = 0.5;
export const SPEED = 18;                // cells a second the world scrolls while the hero runs
export const MOMENTS = ['title', 'level', 'trouble', 'goal', 'clear', 'crate', 'flag'];
/** The two hops of the clear scene: [launch, landing] seconds from its start. */
export const CLEAR_HOPS = [[0.3, 0.3 + AIR], [1.05, 1.05 + AIR]];

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const q = clamp01(x); return q * q * (3 - 2 * q); };
const outCubic = (x) => 1 - (1 - clamp01(x)) ** 3;

// ---- pure: time, motion ----

/** The time the hero's own clock shows at `u`: whole steps of 1/12 s, a step starting at `anchor`. */
export const stepped = (u, anchor = 0) => anchor + Math.floor((u - anchor) * STEPS_PER_S + 1e-9) / STEPS_PER_S;

/**
 * A hop from the ground to a surface `up` high, over `air` seconds, peaking `peak` above the ground
 * (peak >= up): { g, v0, at(t) } with the height at t seconds into the flight; it is `up` at t = air.
 */
export function hop({ up = 0, peak, air = AIR }) {
  const top = Math.max(peak, up, 1e-6);
  const g = (2 * (Math.sqrt(top) + Math.sqrt(top - up)) ** 2) / (air * air);
  const v0 = Math.sqrt(2 * g * top);
  return { g, v0, at: (t) => (t <= 0 ? 0 : t >= air ? up : v0 * t - 0.5 * g * t * t) };
}

/**
 * The scroll still to come at `u` (px): the world runs at `speed` px a second, slows over `decel` seconds
 * with a smooth stop and is still from `stop`; every layer stands at its rest where this is 0.
 */
export function scrollLeft(u, { speed, stop, decel }) {
  if (u >= stop) return 0;
  const a = stop - decel;
  if (u >= a) { const s = clamp01((u - a) / decel); return speed * decel * (0.5 - (s - s ** 3 + 0.5 * s ** 4)); }
  return speed * (a - u) + 0.5 * speed * decel;
}

/** The instants a scene's words fix, from the slots' `data-at`: { land, hit, touch } (null when absent). */
export function instantsOf(moment, { step = null, problem = null, goal = null, fall = CRATE_FALL_S } = {}) {
  return {
    land: moment === 'level' ? (step ?? RUN_S) : null,
    hit: moment === 'trouble' ? (problem ?? RUN_S) + fall : null,
    touch: moment === 'goal' ? (goal ?? RUN_S) : null,
  };
}

/** The scroll's parameters for a moment: it stops as the hero lands, is hit, or touches the pole. */
export function scrollOf(moment, ins, speed) {
  if (moment === 'level') return { speed, stop: ins.land, decel: AIR };
  if (moment === 'trouble') return { speed, stop: ins.hit + 0.1, decel: 0.4 };
  if (moment === 'goal') return { speed, stop: ins.touch, decel: 0.7 };
  if (moment === 'title') return { speed, stop: 1.0, decel: 0.5 };
  return { speed: 0, stop: 0, decel: 1 };
}

/**
 * The hero at `u`, in cells: { x (centre, from the frame's left edge as a share of `heroX` travel), dx (cells
 * left of its place), lift (cells above the ground), pose, frame, eyes }. Everything is read at the stepped
 * time, so it moves 12 frames a second.
 *   pose: run, stand, crouch, jump, land, hurt, cheer
 */
export function heroAt(moment, u, ins, { up = 0 } = {}) {
  const anchor = moment === 'level' ? ins.land : moment === 'trouble' ? ins.hit : moment === 'goal' ? ins.touch : 0;
  const ts = stepped(u, anchor);
  const enter = 1 - outCubic(ts / ENTER_S);                  // 1 at the left edge, 0 in place
  let dx = -enter * 16, lift = 0, pose = enter > 0 ? 'run' : 'run', eyes = 'open';
  const frame = ((Math.round((ts - anchor) * STEPS_PER_S) % 4) + 4) % 4;
  const bob = (f) => (f % 2 === 0 ? 0.5 : 0);
  if (moment === 'level') {
    const t0 = ins.land - AIR, h = hop({ up, peak: up + 4 });
    if (ts < t0 - 1 / STEPS_PER_S) { pose = 'run'; lift = bob(frame); }
    else if (ts < t0) { pose = 'crouch'; }
    else if (ts < ins.land) { pose = 'jump'; lift = h.at(ts - t0); }
    else if (ts < ins.land + 1 / STEPS_PER_S) { pose = 'land'; lift = up; }
    else { pose = 'stand'; lift = up; eyes = 'happy'; }
  } else if (moment === 'trouble') {
    if (ts < ins.hit) { pose = 'run'; lift = bob(frame); }
    else {
      const k = Math.round((ts - ins.hit) * STEPS_PER_S);
      pose = k < 7 ? 'hurt' : 'stand'; eyes = k < 12 ? 'shut' : 'open';
      dx += -1 * outCubic(k / 4);
      lift = k < 4 ? 3 * Math.sin(Math.PI * (k / 4)) : 0;
    }
  } else if (moment === 'goal') {
    if (ts < ins.touch) { pose = 'run'; lift = bob(frame); }
    else {
      const t = ts - ins.touch, h = hop({ up: 0, peak: 4 });
      if (t < AIR) { pose = 'cheer'; lift = h.at(t); eyes = 'happy'; }
      else if (t < AIR + 1 / STEPS_PER_S) { pose = 'land'; eyes = 'happy'; }
      else { pose = 'stand'; eyes = 'happy'; }
    }
  } else if (moment === 'title') {
    if (ts < 0.9) { pose = 'run'; lift = bob(frame); }
    else if (ts < 0.9 + 1 / STEPS_PER_S) { pose = 'land'; dx = 0; }
    else { pose = 'stand'; dx = 0; }
  } else if (moment === 'clear') {
    dx = 0; eyes = 'happy'; pose = 'stand';
    for (const [a, b] of CLEAR_HOPS) {
      if (ts >= a - 1 / STEPS_PER_S && ts < a) pose = 'crouch';
      else if (ts >= a && ts < b) { pose = 'cheer'; lift = hop({ up: 0, peak: 5 }).at(ts - a); }
      else if (ts >= b && ts < b + 1 / STEPS_PER_S) pose = 'land';
    }
  }
  if (pose === 'stand' && eyes === 'open' && ts > 1.6 && ((ts - 1.6) % 2.4) < 1 / STEPS_PER_S) eyes = 'shut';   // a blink
  return { dx, lift, pose, frame, eyes, ts };
}

/**
 * How much of the step's block has risen out of the ground (0..1) at `u`: it starts one step after the hero
 * leaves the ground and is whole two steps before the landing, so the hero is never inside it.
 */
export function riseAt(u, land) {
  return clamp01((stepped(u, land) - (land - AIR)) / (AIR - 2 / STEPS_PER_S));
}

/** The floating platforms, in cells: x and width from the left edge, `up` above the ground. Tall and wide frames differ. */
export const PLATFORMS = {
  tall: [{ x: 1, up: 24, w: 8, coin: true }, { x: 30, up: 29, w: 9, coin: true }, { x: 14, up: 36, w: 7 }, { x: 31, up: 19, w: 8 }, { x: 2, up: 33, w: 5 }],
  wide: [{ x: 2, up: 20, w: 8, coin: true }, { x: 66, up: 22, w: 9, coin: true }, { x: 55, up: 12, w: 7 }, { x: 35, up: 24, w: 6 }, { x: 68, up: 9, w: 8 }],
  square: [{ x: 1, up: 20, w: 6, coin: true }, { x: 37, up: 22, w: 7, coin: true }, { x: 35, up: 12, w: 8 }],
};

/** True when two boxes { x0, y0, x1, y1 } overlap. */
export const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** The coin that pops as the hero lands: seconds from the landing → { x, y } in cells above the block's top, spin frame, shown. */
export function coinAt(s, { rise = COIN_RISE_S, fly = COIN_FLY_S, to = { x: 0, y: 0 } } = {}) {
  if (s < 0 || s >= rise + fly) return { show: false, x: 0, y: 0, spin: 0, arrive: s >= rise + fly };
  const spin = Math.floor(s * STEPS_PER_S) % 4;
  if (s < rise) { const q = s / rise; return { show: true, x: 0, y: 7 * Math.sin((Math.PI / 2) * q), spin, arrive: false }; }
  const q = (s - rise) / fly, e = q * q * (3 - 2 * q) * 0.6 + q * q * 0.4;
  return { show: true, x: to.x * e, y: 7 + (to.y - 7) * e, spin, arrive: false };
}

/** The score the overlay shows `s` seconds after a coin is collected, counting up over `over` seconds in whole steps. */
export function countAt(s, from, to, over = 0.3) {
  if (!(s > 0)) return from;
  const q = Math.min(1, Math.floor(s * STEPS_PER_S) / Math.max(1, Math.round(over * STEPS_PER_S)));
  return Math.round(from + (to - from) * q);
}

/** A small hash of two integers in [0, 1): the same everywhere, for the world's fixed scatter. */
export const cellRandom = (a, b = 0) => (hash(`${a}:${b}`) % 10007) / 10007;

/** The height, in cells, of a hill's column `i` (the far or the near range) or of a skyline building column. */
export function hillHeight(i, layer) {
  if (layer === 0) return 6 + Math.round(3 * Math.sin(i * 0.17) + 2 * Math.sin(i * 0.43 + 1));
  return 3 + Math.round(2 * Math.sin(i * 0.31 + 2) + 1.5 * Math.sin(i * 0.77));
}

/** A skyline: the building under column `i` of a layer, { start, w, h } in cells (buildings 3 to 6 wide, 5 to 14 tall). */
export function buildingAt(i, layer) {
  let at = 0, k = 0;
  for (;;) {
    const w = 3 + Math.floor(cellRandom(`b${layer}`, k) * 4), h = (layer === 0 ? 8 : 5) + Math.floor(cellRandom(`h${layer}`, k) * (layer === 0 ? 7 : 5));
    if (i < at + w || k > i + 8) return { start: at, w, h };
    at += w; k++;
  }
}

// ---- colour ----

const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export function parseHex(s) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(s).trim()) ?? /^#?([0-9a-f]{3})$/i.exec(String(s).trim());
  if (!m) return [128, 128, 128];
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1], n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** `a` mixed toward `b` by `k` (0 is a, 1 is b), in sRGB, as [r, g, b]. */
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const css = (c) => '#' + c.map(hex2).join('');
export const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const ROLES = ['canvas', 'ink', 'muted', 'surface', 'line', 'accent', 'accentInk'];
/** The tones of the world from the style's roles: only roles and mixes of two of them. */
export function tonesOf(role, prm = {}) {
  const c = Object.fromEntries(ROLES.map((r) => [r, parseHex(role(r))]));
  const pick = (name, d) => (ROLES.includes(name) ? name : d);
  const body = c[pick(prm.body, 'accent')], land = c[pick(prm.ground, 'muted')];
  const byLum = (list) => list.slice().sort((a, b) => lum(a) - lum(b));
  const dark = byLum([c.ink, c.canvas, c.accentInk])[0], light = byLum([c.ink, c.canvas, c.surface, c.accentInk]).at(-1);
  const night = lum(c.canvas) < lum(c.ink);   // on a dark canvas dark legs vanish and a pale ground glares
  return {
    ink: css(c.ink), canvas: css(c.canvas), surface: css(c.surface), accent: css(c.accent), muted: css(c.muted),
    dark: css(dark), light: css(light), pupil: css(dark),
    limb: css(night ? mix(body, dark, 0.3) : dark),
    body: css(body), shade: css(mix(body, dark, 0.3)), glint: css(mix(body, light, 0.38)), cheek: css(mix(body, light, 0.62)),
    far: css(mix(c.canvas, c.accent, 0.13)), near: css(mix(c.canvas, c.accent, 0.25)), cloud: css(mix(c.canvas, c.muted, 0.2)), sun: css(mix(c.canvas, c.accent, 0.42)),
    top: css(land), topLit: css(mix(land, light, 0.3)), dirt: css(mix(land, dark, night ? 0.72 : 0.5)), brick: css(mix(land, dark, night ? 0.55 : 0.28)),
    face: css(c.surface), faceShade: css(mix(c.surface, c.ink, 0.13)), cap: css(c.accent), capLit: css(mix(c.accent, light, 0.35)), bolt: css(mix(c.surface, c.ink, 0.35)),
    empty: css(mix(c.canvas, c.ink, 0.12)), winLit: css(mix(c.canvas, c.accent, 0.38)),
  };
}

// ---- the hero and the small things, as grids of cells ----

const BODY = [
  '.....kk.....',
  '....kddk....',
  '..kkkkkkkk..',
  '.kahaaaaaak.',
  'kahhaaaaaaak',
  'kaaWWaaWWaak',
  'kaaWPaaWPaak',
  'kaaWPaaWPaak',
  'kaccaaaaccak',
  'kaaaakkaaaak',
  'kdaaaaaaaadk',
  '.kddddddddk.',
  '..kkkkkkkk..',
];
const EYES = {
  shut: { 5: 'kaaaaaaaaaak', 6: 'kaakkaakkaak', 7: 'kaaaaaaaaaak' },
  happy: { 5: 'kaaakaaakaak', 6: 'kaakakakakak', 7: 'kaaaaaaaaaak', 9: 'kaaakkkkaaak' },
};
export const HERO_W = 14;   // cells, with the room a squash widens into

/** The hero's rows (equal length, 14 cells) for a pose and eyes; a squash drops two rows and widens the middle. */
export function heroRows(pose, eyes) {
  const rows = BODY.map((r, i) => (eyes === 'open' ? r : EYES[eyes]?.[i] ?? r));
  const squashed = pose === 'crouch' || pose === 'land';
  const kept = squashed ? rows.filter((_, i) => i !== 3 && i !== 10) : rows;
  return kept.map((r, i) => {
    const wide = squashed && i >= 2 && i <= 7;
    return wide ? r[0] + r + r[r.length - 1] : '.' + r + '.';
  });
}

/** The legs of a pose: [{ x, h }] in cells from the sprite's left edge, each 2 wide, `h` tall, with a foot. */
export function legsOf(pose, frame) {
  if (pose === 'run') return [[{ x: 4, h: 3 }, { x: 8, h: 2 }], [{ x: 5, h: 3 }, { x: 7, h: 3 }], [{ x: 4, h: 2 }, { x: 9, h: 3 }], [{ x: 3, h: 3 }, { x: 8, h: 3 }]][frame % 4];
  if (pose === 'jump' || pose === 'cheer') return [{ x: 4, h: 1 }, { x: 9, h: 1 }];
  if (pose === 'crouch' || pose === 'land') return [{ x: 3, h: 2 }, { x: 10, h: 2 }];
  return [{ x: 4, h: 3 }, { x: 9, h: 3 }];
}

const COIN = [
  [' .kkkk. ', '.kaaaak.', 'kaahhaak', 'kaahaaak', 'kaaaaaak', '.kaaaak.', ' .kkkk. '].map((r) => r.replace(/ /g, '.')),
  ['...kk...', '..kaak..', '.kahaak.', '.kahaak.', '.kaaaak.', '..kaak..', '...kk...'],
  ['...kk...', '..kaak..', '..kaak..', '..kaak..', '..kaak..', '..kaak..', '...kk...'],
  ['...kk...', '..kaak..', '.kaahak.', '.kaahak.', '.kaaaak.', '..kaak..', '...kk...'],
];
const HEART = ['.kk.kk.', 'khakaak', 'kaaaaak', '.kaaak.', '..kak..', '...k...'];
const STAR = ['..k..', '.kak.', 'kaaak', '.kak.', '..k..'];

// ---- drawing ----

const hpOf = (P) => Math.max(2, Math.round(P * 0.5));   // the overlay's small cell

function rect(g, x, y, w, h, color) {
  const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
  if (x1 <= x0 || y1 <= y0) return;
  g.fillStyle = color;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function grid(g, rows, legend, x, y, cell) {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const col = legend[rows[r][c]];
    if (col) rect(g, x + c * cell, y + r * cell, cell, cell, col);
  }
}

function drawHero(g, T, st, x, feetY, P) {
  const rows = heroRows(st.pose, st.eyes), left = x - (HERO_W / 2) * P, legs = legsOf(st.pose, st.frame);
  const legH = Math.max(...legs.map((l) => l.h));
  const top = feetY - (rows.length + legH) * P;
  const legend = { k: T.dark, a: T.body, d: T.shade, h: T.glint, c: T.cheek, W: T.light, P: T.pupil };
  grid(g, rows, legend, left, top, P);
  const wide = st.pose === 'crouch' || st.pose === 'land' ? 0 : 1;
  for (const l of legs) {
    const x0 = left + l.x * P, y0 = top + rows.length * P;
    rect(g, x0, y0, 2 * P, l.h * P, T.limb);
    rect(g, x0 + 2 * P, y0 + (l.h - 1) * P, P, P, T.limb);   // the foot points the way it runs
  }
}

function drawCoin(g, T, x, y, spin, P) {
  grid(g, COIN[spin % 4], { k: T.dark, a: T.accent, h: T.capLit }, x - 4 * P, y - 3.5 * P, P);
}
function drawStar(g, T, x, y, P, s = 1) {
  const c = Math.max(1, Math.round(P * 0.5 * s));
  grid(g, STAR, { k: T.dark, a: T.capLit }, x - 2.5 * c, y - 2.5 * c, c);
}

function drawBackdrop(g, T, prm, W, G, P, R, tall) {
  for (const L of [{ k: 0.18, col: T.far, id: 0 }, { k: 0.42, col: T.near, id: 1 }]) {
    const off = R * L.k, first = Math.floor(-off / P) - 1, last = first + Math.ceil(W / P) + 2;
    for (let i = first; i <= last; i++) {
      const sx = i * P + off, col = ((i % 240) + 240) % 240;   // the world's column i, moved by this layer's share of the scroll
      if (prm.backdrop === 'skyline') {
        const b = buildingAt(col, L.id), inside = col - b.start;
        rect(g, sx, G - b.h * P, P, b.h * P, L.col);
        if (inside > 0 && inside < b.w - 1) for (let y = 2; y < b.h - 1; y += 3) if (cellRandom(`w${L.id}`, b.start * 31 + y * 7 + inside) > 0.55) rect(g, sx + P * 0.25, G - (b.h - y) * P, P * 0.5, P, L.id ? T.far : T.winLit);
      } else {
        const h = Math.round(hillHeight(((i % 400) + 400) % 400, L.id) * tall) * P;
        rect(g, sx, G - h, P, h, L.col);
      }
    }
  }
}

const CLOUD = ['....kkkk......', '..kkaaaakkk...', '.kaaaaaaaaakk.', 'kaaaaaaaaaaaak', '.kkkkkkkkkkkk.'];
function drawClouds(g, T, W, H, P, R, top) {
  const spots = [[6, 3], [27, 1], [45, 4], [62, 2]];
  const span = (W / P + 16) * P;
  for (const [cx, cy] of spots) {
    const x = ((((cx * P - R * 0.1) % span) + span) % span) - 8 * P;
    grid(g, CLOUD, { k: T.cloud, a: T.cloud }, x, top + cy * P, P);
  }
}

function drawGround(g, T, W, H, G, P, R) {
  const rows = Math.ceil((H - G) / P);
  rect(g, 0, G, W, H - G, T.dirt);
  rect(g, 0, G, W, P, T.top);
  const off = R, tile = 4 * P;
  for (let r = 0; r < rows; r++) {
    const y = G + r * P;
    if (r === 0) { for (let x = -((off % (2 * P)) + 2 * P); x < W + P; x += 2 * P) rect(g, x + 0, y, P, P, T.topLit); continue; }
    if (r % 2 === 1) {   // a seam between two courses of blocks
      rect(g, 0, y, W, P * 0.5, T.brick);
    }
    const shift = (Math.floor(r / 2) % 2) * 2 * P;
    for (let x = -(((off + shift) % tile) + tile); x < W + tile; x += tile) rect(g, x + tile - P * 0.5, y, P * 0.5, P, T.brick);
  }
}

function drawPlatforms(g, T, W, H, G, P, R, keep) {
  const list = PLATFORMS[H > W ? 'tall' : W > H ? 'wide' : 'square'];
  for (const q of list) {
    const x = q.x * P, y = G - q.up * P, w = q.w * P;
    const room = { x0: x - P, y0: y - 5 * P, x1: x + w + P, y1: y + 3 * P };
    if (keep.some((b) => b && overlaps(room, b))) continue;   // never behind the words or in the hero's way
    const at = x + R * 0.6;
    rect(g, at, y, w, 2 * P, T.dark);
    for (let i = 0; i < q.w; i += 2) rect(g, at + i * P + P * 0.2, y + P * 0.35, Math.min(2, q.w - i) * P - P * 0.4, P * 1.3, T.top);
    rect(g, at + P * 0.2, y + P * 0.35, w - P * 0.4, P * 0.35, T.topLit);
    if (q.coin) for (let i = 1; i + 1 < q.w; i += 3) grid(g, COIN[0], { k: T.dark, a: T.sun, h: T.cloud }, at + (i - 0.5) * P, y - 3.8 * P, P * 0.45);
  }
}

function drawSlab(g, T, x, y, w, h, P) {
  rect(g, x, y, w, h, T.ink);
  rect(g, x + P, y + P, w - 2 * P, h - 2 * P, T.face);
  rect(g, x + P, y + h - 2 * P, w - 2 * P, P, T.faceShade);
  rect(g, x + w - 2 * P, y + P, P, h - 2 * P, T.faceShade);
  rect(g, x + P, y + P, w - 2 * P, P, T.cap);
  rect(g, x + P, y + 2 * P, w - 2 * P, P * 0.5, T.capLit);
  for (const [bx, by] of [[1, 1], [w / P - 2, 1], [1, h / P - 2], [w / P - 2, h / P - 2]]) if (by > 1) rect(g, x + bx * P, y + by * P, P, P, T.bolt);
}

function drawPole(g, T, x, topY, G, P) {
  rect(g, x, topY, P, G - topY, T.ink);
  rect(g, x - P * 0.5, topY - P, P * 2, P, T.cap);
  rect(g, x - P * 0.5, topY - 2 * P, P * 2, P, T.ink);
}

// ---- the moments ----

const params = {
  moment: { type: 'enum(title|level|trouble|goal|clear|crate|flag)', default: 'level', meaning: 'which moment: the world of a title, level, trouble, goal or clear scene (on the layout\'s `world` slot), a `crate` that drops carrying its words, or a `flag` hoisted carrying them' },
  word: { type: 'string', default: 'LEVEL', meaning: 'the word before the level number in the overlay; brand knob' },
  body: { type: 'enum(accent|ink|muted|surface)', default: 'accent', meaning: 'the palette role the hero is made of; brand knob' },
  ground: { type: 'enum(muted|ink|accent|line)', default: 'muted', meaning: 'the palette role the ground is made of; brand knob' },
  backdrop: { type: 'enum(hills|skyline)', default: 'hills', meaning: 'what stands behind the ground; brand knob' },
  fall: { type: 'number', default: 0.5, meaning: 'seconds the crate takes to fall to its first contact (0.3 to 1)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const crateOf = (prm) => bounceOf({ material: 'wood', weight: 'heavy', fall: Math.min(1, Math.max(0.3, Number(prm?.fall) || CRATE_FALL_S)) });

const atOf = (sc, slot) => { const n = sc?.querySelector(`[data-slot="${slot}"][data-fx]`); return n && Number.isFinite(Number(n.dataset.at)) ? Number(n.dataset.at) : null; };
const fallOf = (sc) => { const n = sc?.querySelector('[data-slot="problem"][data-fx]'); return Math.min(1, Math.max(0.3, Number(n?.getAttribute('data-p-fall')) || CRATE_FALL_S)); };

function frameOf(el) {
  const stage = el.closest('.mm-stage');
  const root = el.closest('.game-run') ?? el, cs = getComputedStyle(root);
  const num = (n, d) => parseFloat(cs.getPropertyValue(n)) || d;
  const W = stage?.offsetWidth || 1080, H = stage?.offsetHeight || 1920;
  const cells = num('--gr-cells', 40), P = Math.min(W, H) / cells;
  return { W, H, P, G: H - num('--gr-ground-rows', 19) * P, root, cs };
}

function canvasIn(host, cls, W, H) {
  let c = host.querySelector(`:scope > canvas.${cls}`);
  if (!c) {
    c = host.ownerDocument.createElement('canvas');
    c.className = cls;
    c.setAttribute('data-media', '');
    c.setAttribute('aria-hidden', 'true');
    host.prepend(c);
  }
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}

function drawWorld(el, ctx, prm) {
  const moment = MOMENTS.includes(prm.moment) ? prm.moment : 'level';
  const F = frameOf(el), { W, H, P, G } = F, u = Math.max(0, Number(ctx.u) || 0);
  const scene = el.closest('[data-scene]'), stage = el.closest('.mm-stage');
  const T = tonesOf((r) => F.cs.getPropertyValue(`--mm-color-${r}`), prm);
  const ins = instantsOf(moment, { step: atOf(scene, 'step'), problem: atOf(scene, 'problem'), goal: atOf(scene, 'goal'), fall: fallOf(scene) });
  const g = canvasIn(el, 'game-run__canvas', W, H).getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, W, H);

  // where the scene stands among the scenes: the overlay's honest numbers
  const scenes = [...(stage?.querySelectorAll(':scope > section[data-scene]') ?? [])];
  const n = Math.max(1, scenes.indexOf(scene) + 1), N = Math.max(1, scenes.length);
  const stageOf = (sc) => Boolean(sc.querySelector('[data-slot="step"][data-fx], [data-slot="problem"][data-fx], [data-slot="goal"][data-fx]'));
  const before = scenes.slice(0, n - 1);
  const coinsBefore = before.filter((s) => s.querySelector('[data-slot="step"][data-fx]')).length;
  const hitsBefore = before.filter((s) => s.querySelector('[data-slot="problem"][data-fx]')).length;
  const stages = before.filter(stageOf).length + (stageOf(scene) ? 1 : 0);

  // geometry
  const slab = moment === 'level' ? boxOf(scene.querySelector('[data-slot="step"][data-fx]')) : null;
  const flag = moment === 'goal' ? boxOf(scene.querySelector('[data-slot="goal"][data-fx]')) : null;
  const crate = moment === 'trouble' ? boxOf(scene.querySelector('[data-slot="problem"][data-fx]')) : null;
  const wide = W > H;
  let heroX = W / 2;
  if (moment === 'title' || moment === 'clear') heroX = wide ? W * 0.2 : W / 2;
  if (slab) heroX = (slab.x0 + slab.x1) / 2;
  if (crate) heroX = wide ? W * 0.2 : crate.x0 - 8.5 * P;
  const poleX = flag ? Math.floor(flag.x0 / P) * P - P : 0;
  if (flag) heroX = poleX - 7.5 * P;
  const slabH = slab ? Math.ceil((slab.y1 - slab.y0) / P) * P : 0;

  const sc = scrollOf(moment, ins, SPEED * P), R = scrollLeft(u, sc);
  const hero = heroAt(moment, u, ins, { up: slabH / P });

  drawBackdrop(g, T, prm, W, G, P, R, H > W ? 1.7 : 1);
  // the sun and the clouds
  const skyTop = Math.round((parseFloat(F.cs.getPropertyValue('--mm-safe')) || 72) / P + 5) * P;
  grid(g, ['..kkkk..', '.kkkkkk.', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', '.kkkkkk.', '..kkkk..'], { k: T.sun }, W - 9 * P - R * 0.03, skyTop + 2 * P, P * 0.9);
  drawClouds(g, T, W, H, P, R, skyTop);
  // the platforms keep clear of every words box and of the hero
  const words = [...scene.querySelectorAll('[data-slot][data-fx]:not([data-slot="world"])')].map((w) => (w.matches('[data-slot="step"], [data-slot="problem"], [data-slot="goal"]') ? boxOf(w) : inkOf(w)));
  const hud = el.closest('.game-run')?.querySelector('.game-run__hud');
  drawPlatforms(g, T, W, H, G, P, R, [...words, hud && boxOf(hud), { x0: heroX - 8 * P, y0: G - 30 * P, x1: heroX + 8 * P, y1: G },
    flag && { x0: poleX - P, y0: flag.y0 - 5 * P, x1: flag.x1, y1: G }]);
  drawGround(g, T, W, H, G, P, R);

  // blocks and the pole stand in the world and arrive with its scroll
  if (slab) {
    const x0 = Math.floor(slab.x0 / P) * P, w = Math.ceil((slab.x1 - x0) / P) * P;
    const up = Math.round((riseAt(u, ins.land) * slabH) / P) * P;
    if (up > 0) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, G);
      g.clip();
      drawSlab(g, T, x0, G - up, w, slabH, P);
      g.restore();
    }
  }
  if (flag) drawPole(g, T, poleX + R, flag.y0 - 3 * P, G, P);

  // the hero
  const x = Math.round((heroX + hero.dx * P) / P) * P;
  drawHero(g, T, hero, x, G - hero.lift * P, P);

  // a coin pops as the hero lands, flies to the score and is counted
  const score = el.querySelector('.game-run__score'), scoreBox = score ? boxOf(score) : null;
  let scoreNow = coinsBefore * 100;
  if (slab) {
    const s = u - ins.land;
    const iconX = scoreBox ? scoreBox.x0 - 4 * hpOf(P) : W - 3 * P, iconY = scoreBox ? (scoreBox.y0 + scoreBox.y1) / 2 : P * 4;
    const sx = x + 11.5 * P, sy = G - slabH - 3 * P;
    const to = { x: (iconX - sx) / P, y: (sy - iconY) / P };
    const coin = coinAt(s, { to });
    if (coin.show) {
      drawCoin(g, T, sx + coin.x * P, sy - coin.y * P, coin.spin, P);
      const k = Math.floor(s * STEPS_PER_S);
      if (s < 0.42) for (const [i, a] of [[0, -0.9], [1, -0.3], [2, 0.3], [3, 0.9]]) drawStar(g, T, sx + Math.sin(a * 2) * P * (1.4 + k * 0.45), sy - P * (2 + Math.cos(a * 2) * (0.6 + k * 0.4)), P, Math.max(0.4, 1 - k * 0.14));
    }
    scoreNow = countAt(u - (ins.land + COIN_RISE_S + COIN_FLY_S), coinsBefore * 100, coinsBefore * 100 + 100);
  }
  if (moment === 'clear') {
    const left = Math.max(0, 3 - hitsBefore);
    scoreNow = coinsBefore * 100 + countAt(u - 0.5, 0, left * 100, 1.0);
    for (const [a, b] of CLEAR_HOPS) {
      const s = u - b;
      if (s >= 0 && s < 0.5) for (let i = 0; i < 6; i++) { const ang = (i / 6) * Math.PI * 2 + (b > 1 ? 0.5 : 0); const d = P * (3 + s * 12); drawStar(g, T, heroX + Math.cos(ang) * d * 1.1, G - 8 * P + Math.sin(ang) * d * 0.8, P, Math.max(0.4, 1 - s * 1.6)); }
    }
  }

  // the overlay: its words first, so the boxes measured are the boxes shown
  const level = el.querySelector('.game-run__level');
  if (level) level.textContent = `${String(prm.word ?? 'LEVEL')} ${Math.max(1, stages)}`;
  if (score) score.textContent = String(scoreNow).padStart(4, '0');
  const lives = el.querySelector('.game-run__lives'), lbox = lives ? boxOf(lives) : null;
  const hp = Math.max(2, Math.floor((lbox ? lbox.x1 - lbox.x0 : 9 * P) / 25));
  const lost = moment === 'trouble' ? ins.hit : null;
  const livesNow = 3 - hitsBefore - (lost != null && u >= lost ? 1 : 0);
  if (lbox) {
    const left = lbox.x0, top = (lbox.y0 + lbox.y1) / 2 - 3 * hp;
    for (let i = 0; i < 3; i++) {
      const full = i < livesNow;
      let shake = 0;
      if (lost != null && i === livesNow && u >= lost && u < lost + 0.4) shake = (Math.floor((u - lost) * STEPS_PER_S) % 2 ? 1 : -1) * hp * 0.5;
      grid(g, HEART, { k: T.ink, a: full ? T.accent : T.empty, h: full ? T.capLit : T.empty }, left + i * 9 * hp + shake, top, hp);
    }
  }
  if (scoreBox) grid(g, COIN[0], { k: T.ink, a: T.accent, h: T.capLit }, scoreBox.x0 - 9 * hp, (scoreBox.y0 + scoreBox.y1) / 2 - 3.5 * hp, hp);

  const bar = el.querySelector('.game-run__bar'), fill = el.querySelector('.game-run__fill');
  if (bar && fill) {
    const q = ctx.ease('move', clamp01((u - 0.15) / 0.7)), f = (n - 1) / N + (1 / N) * q;
    const wBar = bar.clientWidth || W, shown = q >= 1 ? f : Math.floor((f * wBar) / P) * P / wBar;
    fill.style.width = `${Math.round(shown * 1e4) / 100}%`;
  }
}

/** The face of a carrier drawn round the words' own box in a child canvas: { margin, w, h } in px. */
function carrierCanvas(el, cls, P) {
  const box = boxOf(el);
  if (!box) return null;
  const w = Math.round((box.x1 - box.x0) / P) * P, h = Math.ceil((box.y1 - box.y0) / P) * P, m = 4 * P;
  const c = canvasIn(el, cls, w + 2 * m, h + 2 * m);
  Object.assign(c.style, { position: 'absolute', left: `${-m}px`, top: `${-(m + (h - (box.y1 - box.y0)))}px`, width: `${w + 2 * m}px`, height: `${h + 2 * m}px`, zIndex: '-1', pointerEvents: 'none' });
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  return { g, w, h, m, box };
}

function drawCrate(el, ctx, prm) {
  const F = frameOf(el), { P } = F, u = Math.max(0, Number(ctx.u) || 0);
  const T = tonesOf((r) => F.cs.getPropertyValue(`--mm-color-${r}`), prm);
  const box = boxOf(el);
  if (!box) return;
  const b = crateOf(prm), st = bounceAt(u, b), done = u >= bounceLength(b);
  const fall = box.y1 + 6 * P;
  el.style.translate = done || st.lift <= 0 ? 'none' : `0 ${(-fall * st.lift).toFixed(2)}px`;
  el.style.opacity = '';
  // it comes out from under the overlay, never across it
  const hud = boxOf(el.closest('.game-run')?.querySelector('.game-run__hud'));
  const top = box.y0 - 4 * P - (done || st.lift <= 0 ? 0 : fall * st.lift);
  el.style.clipPath = hud && top < hud.y1 ? `inset(${Math.round(hud.y1 + P - box.y0 + (done ? 0 : fall * st.lift))}px ${-6 * P}px ${-6 * P}px)` : '';
  const cv = carrierCanvas(el, 'game-run__crate', P);
  if (!cv) return;
  const { g, w, h, m } = cv;
  // spikes along the top, a heavy edge and bolts: the thing in the way
  rect(g, m, m, w, h, T.ink);
  rect(g, m + P, m + P, w - 2 * P, h - 2 * P, T.face);
  rect(g, m + P, m + h - 2 * P, w - 2 * P, P, T.faceShade);
  for (let x = 0; x + 3 * P <= w; x += 3 * P) {
    rect(g, m + x + P, m - 2 * P, P, P, T.ink);
    rect(g, m + x, m - P, 3 * P, P, T.ink);
  }
  for (const [bx, by] of [[1, 1], [w / P - 2, 1], [1, h / P - 2], [w / P - 2, h / P - 2]]) rect(g, m + bx * P, m + by * P, P, P, T.bolt);
}

function drawFlag(el, ctx, prm) {
  const F = frameOf(el), { P, G } = F, u = Math.max(0, Number(ctx.u) || 0);
  const T = tonesOf((r) => F.cs.getPropertyValue(`--mm-color-${r}`), prm);
  const box = boxOf(el);
  if (!box) return;
  const q = outCubic(stepped(u, 0) / HOIST_S), drop = Math.max(0, G - 3 * P - box.y1) * (1 - q);
  el.style.translate = q >= 1 ? 'none' : `0 ${drop.toFixed(2)}px`;
  el.style.opacity = '';
  const cv = carrierCanvas(el, 'game-run__flag', P);
  if (!cv) return;
  const { g, w, h, m } = cv;
  rect(g, m, m, w, h, T.ink);
  rect(g, m + P, m + P, w - 2 * P, h - 2 * P, T.accent);
  rect(g, m + P, m + h - 2 * P, w - 2 * P, P, T.shade);
  rect(g, m + P, m + P, w - 2 * P, P * 0.5, T.capLit);
  for (let i = 0; i < 3; i++) rect(g, m + w - (i + 1) * P, m + h / 2 - (3 - i) * P, P, (3 - i) * 2 * P, T.canvas);   // the swallow tail
}

export default {
  name: 'pixel-run',
  group: 'entrances',
  params,
  /** The entrance's own length (the words after it wait this long when no voice places them). */
  durationOf: (prm) => (prm?.moment === 'crate' ? bounceLength(crateOf(prm)) : prm?.moment === 'flag' ? HOIST_S : prm?.moment === 'clear' ? 1.2 : RUN_S),
  /** What is heard: the crate's contacts, the hero's two landings in the clear scene. */
  contactsOf: (prm) => (prm?.moment === 'crate'
    ? contacts(crateOf(prm)).map((c, n) => ({ t: c.t, n, levelDb: contactLevelDb(c.speed) }))
    : prm?.moment === 'clear' ? CLEAR_HOPS.map(([, t], n) => ({ t, n })) : []),
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    if (prm.moment === 'crate') drawCrate(el, ctx, prm);
    else if (prm.moment === 'flag') drawFlag(el, ctx, prm);
    else drawWorld(el, ctx, prm);
  },
};
