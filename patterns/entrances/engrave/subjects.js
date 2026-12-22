// Our own drawn subjects for entrances/engrave, each built from the primitives of burin.js on a 100 x 100 plate, light from the
// upper left. A subject is a function of a seeded source that returns its parts, back to front. Nothing here is traced from
// anything: every shape is a few numbers.
import { TAU, sphere, lathe, annulus, slab, family, marks, paper, ring, sample, smooth } from './burin.js';

const shadow = (cx, cy, rx, ry, dark = 0.55) => slab(ring(cx, cy, rx, ry, 40), { angle: 0, pitch: 0.7, outline: false, fill: false, weight: 0.8,
  tone: (x, y) => dark * (1 - Math.min(1, Math.hypot((x - cx) / rx, (y - cy) / ry))) ** 0.7 });
const sky = () => slab([[0, 0], [100, 0], [100, 100], [0, 100]], { angle: 0, pitch: 1.0, outline: false, fill: false, weight: 0.7,
  tone: (x, y) => 0.5 * Math.max(0, 1 - y / 70) ** 1.4 * (0.6 + 0.4 * smooth(10, 45, Math.abs(x - 50))) });
const ground = (y0) => slab([[0, y0], [100, y0], [100, 100], [0, 100]], { angle: 0, pitch: 0.9, outline: false, fill: false, weight: 0.8,
  tone: (x, y) => 0.18 + 0.4 * ((y - y0) / (100 - y0)) });
const ell = (cx, cy, rx, ry, n = 40) => ring(cx, cy, rx, ry, n);

export const SUBJECTS = {
  lamp: (rnd) => [shadow(50, 90, 30, 3.4),
    lathe([50, 89], [50, 81], [[0, 17], [0.5, 15.5], [1, 9]], { tilt: 0.3 }),
    lathe([50, 81], [50, 67], [[0, 5], [0.5, 3.4], [1, 5.5]], { tilt: 0.3, pitch: 0.6 }),
    lathe([50, 67], [50, 41], [[0, 5.5], [0.2, 15], [0.5, 22], [0.82, 16], [1, 7]], { tilt: 0.3, pitch: 0.75 }),
    lathe([50, 41], [50, 35], [[0, 7], [1, 8.4]], { tilt: 0.3, pitch: 0.6 }),
    lathe([50, 35], [50, 9], [[0, 6.5], [0.25, 11], [0.6, 8.5], [1, 6.5]], { tilt: 0.3, pitch: 1.5, glass: true, cross: false, weight: 0.8 }),
    slab(sample((u) => { const t = u * TAU, y = 24.5 + 10.5 * Math.cos(t) * 1, w = 4.2 * Math.sin(t) * Math.max(0, (y - 14) / 21) ** 0.8; return [50 + (Math.cos(t) < 0 ? w : w), y - (Math.cos(t) < 0 ? 0 : 0)]; }, 40), { angle: 90, pitch: 0.55, tone: (x) => 0.2 + 0.5 * Math.abs(x - 50) / 3.5, weight: 0.8 })],

  key: (rnd) => [shadow(54, 92, 20, 2.6, 0.4),
    annulus(50, 21, 12.5, 4.4, { pitch: 0.7 }),
    lathe([50, 40], [50, 46], [[0, 4.6], [0.5, 6.4], [1, 4.6]], { tilt: 0.25, pitch: 0.55 }),
    lathe([50, 46], [50, 82], [[0, 2.7], [1, 2.7]], { tilt: 0.25, pitch: 0.55 }),
    lathe([50, 55], [50, 59], [[0, 4.4], [0.5, 5.2], [1, 4.4]], { tilt: 0.25, pitch: 0.5 }),
    lathe([50, 69], [50, 72], [[0, 4], [1, 4]], { tilt: 0.25, pitch: 0.5 }),
    slab([[52, 76], [68, 76], [68, 81], [63, 81], [63, 85], [68, 85], [68, 90], [52, 90]], { angle: 35, pitch: 0.7, tone: (x) => 0.35 + 0.45 * (x - 52) / 16 })],

  clock: (rnd) => {
    const cx = 50, cy = 52, parts = [shadow(52, 93, 28, 2.8, 0.45), annulus(cx, 14, 5, 2.3, { pitch: 0.6 }), annulus(cx, cy, 36, 5.5, { pitch: 0.7 }),
      slab(ell(cx, cy, 30.5, 30.5, 64), { angle: 0, pitch: 0.8, outline: false, tone: (x, y) => 0.06 + 0.5 * smooth(0.72, 1, Math.hypot(x - cx, y - cy) / 30.5) * (0.4 + 0.6 * smooth(-12, 20, (x - cx) * 0.5 + (y - cy) * 0.9)) })];
    const tick = [], hair = [];
    for (let i = 0; i < 60; i++) { const a = (TAU * i) / 60, big = i % 5 === 0, r0 = big ? 22.5 : 26, r1 = 28.5; (big ? tick : hair).push([[cx + Math.sin(a) * r0, cy - Math.cos(a) * r0], [cx + Math.sin(a) * r1, cy - Math.cos(a) * r1]]); }
    parts.push(marks(tick, 1.5), marks(hair, 0.4), marks([ell(cx, cy, 20.5, 20.5, 60)], 0.3));
    const hand = (ang, len, wid) => { const c = Math.cos(ang), s = Math.sin(ang), P = (l, w) => [cx + s * l + c * w, cy - c * l + s * w]; return [P(-6, 0), P(3, wid), P(len * 0.6, wid * 0.5), P(len, 0), P(len * 0.6, -wid * 0.5), P(3, -wid)]; };
    parts.push(slab(hand(-0.55, 15, 2.2), { angle: 20, pitch: 0.5, tone: 0.82, weight: 0.9 }), slab(hand(0.9, 24, 1.6), { angle: -20, pitch: 0.5, tone: 0.82, weight: 0.9 }), sphere(cx, cy, 2.6, { pitch: 0.5 }));
    return parts;
  },

  eye: (rnd) => {
    const almond = (k) => sample((u) => { const x = 8 + 84 * u, t = (u - 0.5) * 2, h = 21 * (1 - t * t) * (1 + 0.1 * t); return [x, 50 + (k > 0 ? -h : h * 0.8)]; }, 40);
    const up = almond(1), lo = almond(-1), shape = [...up, ...lo.slice().reverse()];
    const ix = 50, iy = 50, parts = [slab(shape, { angle: 78, pitch: 0.7, tone: (x, y) => 0.1 + 0.55 * smooth(24, 46, Math.abs(x - 50)) + 0.5 * smooth(12, 0, 50 - y + 4) * (y < 50 ? 1 : 0.3), weight: 0.85 })];
    const rays = [];
    for (let i = 0; i < 110; i++) { const a = (TAU * i) / 110 + rnd() * 0.04, r0 = 5.5, r1 = 15.5 - rnd() * 1.8; rays.push(sample((u) => [ix + Math.cos(a) * (r0 + (r1 - r0) * u), iy + Math.sin(a) * (r0 + (r1 - r0) * u)], 8)); }
    parts.push(paper(ell(ix, iy, 15.6, 15.6, 48)), family(rays, { tone: (x, y) => 0.32 + 0.5 * smooth(8, 4.5, Math.hypot(x - ix, y - iy)) + 0.4 * smooth(-4, 14, (x - ix) * 0.4 + (y - iy) * 0.9) , pitch: 0.55 }), slab(ell(ix, iy, 15.6, 15.6, 48), { angle: 0, pitch: 5, tone: 0, fill: false }), slab(ell(ix, iy, 5.4, 5.4, 32), { angle: 0, pitch: 0.4, tone: 0.98, weight: 1.1 }), paper(ell(ix - 3, iy - 3.5, 1.8, 1.4, 16)));
    // the lids cover the top and bottom of the iris: a paper mask of the almond's outside is not needed as the iris is kept inside it
    const lidShade = [];
    for (let k = 0; k < 9; k++) lidShade.push(up.map((p, i) => [p[0], p[1] + 1.2 + k * 0.9 + 2 * Math.sin((i / 40) * Math.PI) * 0.6]).slice(6, 35));
    parts.push(family(lidShade, { tone: (x, y) => 0.75 - 0.05 * (y - 40), pitch: 0.8 }), marks([up.slice(0), up.map((p) => [p[0], p[1] - 0.9]).slice(4, 37)], 1.1), marks([lo], 0.55));
    const lashes = [];
    for (let i = 0; i < 16; i++) { const u = 0.1 + 0.8 * (i / 15), p = up[Math.round(u * 40)], dir = (u - 0.5) * 1.4; lashes.push(sample((s) => [p[0] + dir * 8 * s * s + (u < 0.5 ? -1 : 1) * 2 * s, p[1] - 9 * s - 1], 6)); }
    const brow = [];
    for (let i = 0; i < 70; i++) { const u = rnd(), x = 10 + 80 * u, y = 20 - 6 * Math.sin(u * 3.1) + rnd() * 6; brow.push(sample((s) => [x + s * 5, y - s * (u < 0.5 ? -1.4 : 1.4)], 4)); }
    parts.push(marks(lashes, 0.45));
    return parts;
  },

  house: (rnd) => [sky(), ground(80), shadow(55, 87, 38, 3, 0.4),
    slab([[16, 86], [16, 54], [60, 54], [60, 86]], { angle: 90, pitch: 0.8, tone: 0.3 }),
    slab([[60, 54], [86, 60], [86, 88], [60, 86]], { angle: 90, pitch: 0.7, tone: 0.6, crossAngle: 20 }),
    slab([[12, 56], [38, 28], [64, 56]], { angle: 50, pitch: 0.8, tone: 0.5 }),
    slab([[38, 28], [64, 56], [90, 62], [64, 34]], { angle: 40, pitch: 0.7, tone: 0.72, crossAngle: -30 }),
    slab([[54, 41], [54, 20], [61, 20], [61, 44]], { angle: 90, pitch: 0.7, tone: 0.5 }),
    slab([[28, 86], [28, 66], [31, 62], [36, 62], [39, 66], [39, 86]], { angle: 90, pitch: 0.5, tone: 0.8 }),
    slab([[44, 62], [54, 62], [54, 72], [44, 72]], { angle: 0, pitch: 0.5, tone: 0.78, weight: 0.9 }),
    marks([[[49, 62], [49, 72]], [[44, 67], [54, 67]]], 0.7),
    slab([[66, 66], [80, 68], [80, 77], [66, 75]], { angle: 0, pitch: 0.5, tone: 0.8, weight: 0.9 }),
    family([sample((u) => [57 + 3 * Math.sin(u * 6), 18 - 16 * u], 20), sample((u) => [61 + 4 * Math.sin(u * 5 + 1), 16 - 14 * u], 20)], { kind: 'mark', tone: 0.4 })],

  tree: (rnd) => {
    const rb = { tilt: 0.35, pitch: 0.85, bump: 0.1 };
    return [sky(), ground(84), shadow(52, 91, 28, 3, 0.5),
      lathe([50, 92], [50, 50], [[0, 9], [0.12, 5.2], [0.7, 3.6], [1, 4]], { tilt: 0.25, pitch: 0.55 }),
      lathe([50, 60], [30, 40], [[0, 2.6], [1, 1.2]], { tilt: 0.1, pitch: 0.5, cross: false }),
      lathe([50, 56], [70, 36], [[0, 2.4], [1, 1.2]], { tilt: 0.1, pitch: 0.5, cross: false }),
      sphere(50, 24, 17, { ...rb, rnd }), sphere(30, 37, 14, { ...rb, rnd }), sphere(70, 36, 14.5, { ...rb, rnd }), sphere(41, 45, 13, { ...rb, rnd }), sphere(61, 47, 12.5, { ...rb, rnd }), sphere(50, 37, 12, { ...rb, rnd })];
  },

  ship: (rnd) => {
    const deck = (u) => 64 - 2.5 * Math.sin(u * Math.PI * 0.5) + 2 * (1 - u) ** 2, keel = (u) => 71 + 9 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
    const hull = Array.from({ length: 13 }, (_, k) => sample((u) => [14 + 72 * u, deck(u) + (keel(u) - deck(u)) * (k / 12) * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.03)))], 36));
    const sail = (x0, x1, y0, y1, bulge) => Array.from({ length: 13 }, (_, k) => sample((u) => [x0 + (x1 - x0) * u + bulge * Math.sin(Math.PI * u) * Math.sin(Math.PI * (k / 12)), y0 + (y1 - y0) * (k / 12) + 1.2 * Math.sin(Math.PI * u)], 20));
    const sailTone = (x0, x1) => (x) => 0.12 + 0.5 * smooth(x0, x1, x);
    const waves = Array.from({ length: 14 }, (_, k) => sample((u) => [u * 100, 73 + k * 1.9 + 1.1 * Math.sin(u * 28 + k * 1.3)], 80));
    return [sky(), family(waves, { tone: (x, y) => 0.22 + 0.5 * ((y - 73) / 27), pitch: 0.7, weight: 0.9 }),
      marks([[[50, 12], [50, 64]], [[28, 28], [28, 64]], [[72, 30], [72, 64]], [[14, 62], [50, 14], [86, 62]], [[14, 62], [28, 28]], [[86, 62], [72, 30]]], 0.3),
      paper([...sample((u) => [14 + 72 * u, deck(u)], 36), ...sample((u) => [86 - 72 * u, keel(1 - u) * 1 + 0], 36)]),
      family(hull, { tone: (x, y) => 0.25 + 0.55 * smooth(64, 80, y) + 0.2 * smooth(50, 86, x), pitch: 0.7 }), marks([sample((u) => [14 + 72 * u, deck(u)], 36), sample((u) => [14 + 72 * u, keel(u) * 1], 36)], 0.9),
      family(sail(34, 66, 16, 34, 4), { tone: sailTone(34, 66), pitch: 0.75 }), marks([[[34, 16], [66, 16]], [[34, 34], [66, 34]]], 0.8),
      family(sail(34, 66, 38, 58, 5), { tone: sailTone(34, 66), pitch: 0.75 }), marks([[[34, 38], [66, 38]], [[34, 58], [66, 58]]], 0.8),
      family(sail(12, 44, 40, 58, 3.5), { tone: sailTone(12, 44), pitch: 0.75 }), family(sail(56, 88, 42, 58, 3.5), { tone: sailTone(56, 88), pitch: 0.75 }),
      slab([[50, 12], [60, 14.5], [50, 17]], { angle: 0, pitch: 0.5, tone: 0.6 })];
  },

  hand: (rnd) => {
    const f = (x0, y0, x1, y1, r) => lathe([x0, y0], [x1, y1], [[0, r], [0.6, r * 0.88], [1, r * 0.78]], { tilt: 0.15, pitch: 0.6, cross: true });
    const tip = (x, y, r) => sphere(x, y, r, { tilt: 0.1, pitch: 0.6 });
    return [shadow(50, 94, 26, 2.6, 0.4),
      f(33, 52, 26, 20, 4.4), tip(26, 20, 3.4), f(43, 46, 40, 12, 4.6), tip(40, 12, 3.6), f(55, 46, 58, 14, 4.5), tip(58, 14, 3.5), f(66, 52, 74, 26, 4), tip(74, 26, 3.1),
      slab(sample((u) => { const a = TAU * u, c = Math.cos(a), sn = Math.sin(a); return [50 + 23 * Math.sign(c) * Math.abs(c) ** 0.6, 66 + 17 * Math.sign(sn) * Math.abs(sn) ** 0.6]; }, 48), { angle: 75, pitch: 0.75, tone: (x, y) => 0.16 + 0.45 * smooth(36, 62, x - 20 + (y - 50) * 0.3), crossAngle: 20 }),
      f(32, 74, 12, 56, 4.8), tip(12, 56, 3.7),
      marks([[[26, 44], [33, 45.5]], [[26, 36], [32, 37]], [[50, 38], [56, 38]], [[44, 36], [49, 37]], [[60, 38], [66, 40]], [[34, 56], [66, 58]]], 0.35),
      lathe([50, 100], [50, 80], [[0, 20], [1, 15]], { tilt: 0.2, pitch: 0.8 })];
  },
};
export const NAMES = Object.keys(SUBJECTS);
