// data/step-drawing: a drawing of our own that shows a step happening, made of lines and flat shapes in the palette roles. `subject`:
//   water    molecules packed close, loose and always moving (no bonds)
//   freeze   the same molecules move out of the loose pack into an open grid joined by bonds; finished and still at p = 1
//   balance  a balance that tips while we watch: the heavy side goes down, then sways a little
//   float    a glass of water with ice: the ice rises from the bottom and bobs up to the surface; at p = 1 it floats and bobs gently
// Everything is a function of p (the entrance) and of time (ctx.t, film seconds) alone, so any instant is the same in any seek order. In a
// deck, or with no time, the drawing is still: the loose pack as it stands at time 0, the grid, the tipped balance, the floating ice.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : d)); };
const ease = (x) => 1 - (1 - clamp01(x)) ** 3;
const NS = 'http://www.w3.org/2000/svg';

export const SUBJECTS = ['water', 'freeze', 'balance', 'float'];
export const SIZE = { water: [40, 40, 320, 320], freeze: [40, 40, 320, 320], balance: [20, 60, 360, 300], float: [80, 50, 240, 320] };
export const GRID = 4;

// a fixed pseudo-random number in 0..1 for (a, b): the loose pack is worked out beforehand, never drawn at random
const hash = (a, b) => { let h = (Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 5, 0x85ebca6b)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** Molecule k (0..15) at the open grid: [x, y] in the 400 box, spacing 80. */
export const gridAt = (k) => [80 + (k % GRID) * 80, 80 + Math.floor(k / GRID) * 80];
/** Molecule k in the loose pack at time t: a close spacing of 58 with a fixed scatter, and a wander of its own that never stops. */
export function looseAt(k, t) {
  const c = k % GRID, r = Math.floor(k / GRID);
  const bx = 200 + (c - 1.5) * 58 + (hash(k, 1) - 0.5) * 34, by = 200 + (r - 1.5) * 58 + (hash(k, 2) - 0.5) * 34;
  const w1 = 1.4 + hash(k, 3) * 1.6, w2 = 1.3 + hash(k, 4) * 1.7, ph1 = hash(k, 5) * 6.283, ph2 = hash(k, 6) * 6.283;
  return [bx + 11 * Math.sin(w1 * t + ph1), by + 11 * Math.cos(w2 * t + ph2)];
}
/** Molecule k as the freeze progress e (0 loose, 1 in the grid) and time t draw it: it moves along from where it wanders to its place in the grid. */
export function freezeAt(k, e, t) {
  const [lx, ly] = looseAt(k, t), [gx, gy] = gridAt(k), m = ease(e);
  // in the grid a molecule still shivers a little about its place, so the finished grid is alive
  const sx = 2.5 * m * Math.sin(5 * t + k * 1.7), sy = 2.5 * m * Math.cos(4.3 * t + k * 2.3);
  return [lx + (gx - lx) * m + sx, ly + (gy - ly) * m + sy];
}
/** How long each subject takes to happen, in seconds: the loose pack is there at once, the others take their time. */
export const LENGTH_S = { water: 0.6, freeze: 4.4, balance: 2.2, float: 2.4 };

/** The beam angle of the balance in degrees at progress p: level, then tipping to the heavy side (left down is negative). */
export const beamAngle = (p, tip = -9, t = 0) => tip * ease(p) + 0.9 * ease(p) * Math.sin(1.7 * t) + 0;
/** The height of the ice above the bottom of the glass, 0 (sunk) to 1 (at the surface), at progress p, with a bob of `t` that grows as it rises. */
export function iceLift(p, t) { const e = ease(p); return e + 0.035 * e * Math.sin(2.4 * t); }

const el = (doc, name, attrs = {}) => { const n = doc.createElementNS ? doc.createElementNS(NS, name) : doc.createElement(name); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };
const f1 = (x) => Math.round(x * 10) / 10;

function molecules(doc, svg, e, t, bonds) {
  const pts = Array.from({ length: GRID * GRID }, (_, k) => (bonds ? freezeAt(k, e, t) : looseAt(k, t)));
  if (bonds && e > 0.02) {
    const g = el(doc, 'g', { class: 'sd-line', opacity: f1(clamp01((e - 0.55) / 0.45) * 100) / 100 });
    pts.forEach((a, k) => {
      if (k % GRID < GRID - 1) g.append(el(doc, 'path', { d: `M${f1(a[0])} ${f1(a[1])}L${f1(pts[k + 1][0])} ${f1(pts[k + 1][1])}`, 'stroke-width': 5 }));
      if (k < GRID * (GRID - 1)) g.append(el(doc, 'path', { d: `M${f1(a[0])} ${f1(a[1])}L${f1(pts[k + GRID][0])} ${f1(pts[k + GRID][1])}`, 'stroke-width': 5 }));
    });
    svg.append(g);
  }
  pts.forEach((a, k) => { const big = ((k % GRID) + Math.floor(k / GRID)) % 2 === 0; svg.append(el(doc, 'circle', { class: big ? 'sd-accent' : 'sd-surface', cx: f1(a[0]), cy: f1(a[1]), r: big ? 17 : 11, 'stroke-width': 4 })); });
}

function balance(doc, svg, p, tip, t) {
  const a = beamAngle(p, tip, t) * Math.PI / 180, L = 130, px = 200, py = 120;
  const lx = px - L * Math.cos(a), ly = py + L * Math.sin(a), rx = px + L * Math.cos(a), ry = py - L * Math.sin(a);
  svg.append(el(doc, 'path', { class: 'sd-line', d: `M${px} ${py}V330M130 342H270`, 'stroke-width': 9 }));
  svg.append(el(doc, 'path', { class: 'sd-line', d: `M${f1(lx)} ${f1(ly)}L${f1(rx)} ${f1(ry)}`, 'stroke-width': 9 }));
  const pan = (x, y, heavy) => {
    svg.append(el(doc, 'path', { class: 'sd-line', d: `M${f1(x)} ${f1(y)}L${f1(x - 50)} ${f1(y + 100)}M${f1(x)} ${f1(y)}L${f1(x + 50)} ${f1(y + 100)}`, 'stroke-width': 4 }));
    svg.append(el(doc, 'path', { class: 'sd-surface', d: `M${f1(x - 58)} ${f1(y + 100)}Q${f1(x)} ${f1(y + 150)} ${f1(x + 58)} ${f1(y + 100)}Z`, 'stroke-width': 5 }));
    svg.append(heavy ? el(doc, 'rect', { class: 'sd-accent', x: f1(x - 30), y: f1(y + 56), width: 60, height: 44, rx: 6, 'stroke-width': 5 }) : el(doc, 'circle', { class: 'sd-ink', cx: f1(x), cy: f1(y + 84), r: 16 }));
  };
  pan(lx, ly, true); pan(rx, ry, false);
  svg.append(el(doc, 'circle', { class: 'sd-accent', cx: px, cy: py, r: 14, 'stroke-width': 5 }));
}

function glass(doc, svg, p, t) {
  const water = 140, bottom = 340, lift = iceLift(p, t);
  svg.append(el(doc, 'path', { class: 'sd-water', d: `M106.5 ${water}L293.5 ${water}L276 330Q274 350 254 350L146 350Q126 350 124 330Z` }));
  const cube = (x, w, turn, k) => { const y = bottom - w - 10 - (bottom - w - 10 - (water - w * 0.45)) * lift - (k ? 4 : 0); return el(doc, 'rect', { class: 'sd-ice', x, y: f1(y), width: w, height: w, rx: 12, transform: `rotate(${turn} ${x + w / 2} ${f1(y + w / 2)})`, 'stroke-width': 5 }); };
  svg.append(cube(134, 66, -9, 0), cube(206, 58, 7, 1));
  svg.append(el(doc, 'path', { class: 'sd-accent-line', d: `M106.5 ${water}L293.5 ${water}`, 'stroke-width': 5 }));
  svg.append(el(doc, 'path', { class: 'sd-line', d: 'M100 70L300 70L276 330Q274 350 254 350L146 350Q126 350 124 330Z', 'stroke-width': 8 }));
}

const params = {
  subject: { type: 'enum(water|freeze|balance|float)', default: 'water', meaning: 'what is drawn: loose molecules, molecules freezing into a grid, a balance that tips, ice rising to float in a glass' },
  dur: { type: 'number', default: 0, meaning: 'seconds the step takes to happen, 0.5 to 8; 0 takes the subject\'s own time (water 0.6, freeze 4.4, balance 2.2, float 2.4)' },
  tip: { type: 'number', default: -9, meaning: 'for the balance: degrees it tips to (negative: the left side goes down), -20 to 20' },
};

export default {
  name: 'step-drawing',
  group: 'data',
  dur: 'slow',
  ambient: true,
  params,
  durationOf: (prm) => (Number(prm?.dur) > 0 ? Math.min(8, Math.max(0.5, Number(prm.dur))) : LENGTH_S[prm?.subject] ?? LENGTH_S.water),
  at(el0, p, ctx) {
    const subject = SUBJECTS.includes(ctx.params?.subject) ? ctx.params.subject : 'water';
    const doc = el0.ownerDocument, t = ctx.deck ? 0 : Number.isFinite(ctx.t) ? ctx.t : Number.isFinite(ctx.u) ? ctx.u : 0;
    const [x, y, w, h] = SIZE[subject];
    const svg = el(doc, 'svg', { class: `sd sd--${subject}`, viewBox: `${x} ${y} ${w} ${h}`, 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet' });
    const q = clamp01(p);
    if (subject === 'water') molecules(doc, svg, 0, t, false);
    else if (subject === 'freeze') molecules(doc, svg, q, t, true);
    else if (subject === 'balance') balance(doc, svg, q, num(ctx.params?.tip, -9, -20, 20), t);
    else glass(doc, svg, q, t);
    el0.classList.add('mm-step-drawing');
    el0.replaceChildren(svg);
  },
};
