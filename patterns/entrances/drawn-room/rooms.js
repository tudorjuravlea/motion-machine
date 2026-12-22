// The five rooms, as lists of strokes in px for a frame of W by H. One unit is a hundredth of the frame's
// short side; things at the left count from the left edge, things at the right from the right edge, things that
// hang from the top, things that stand from the floor: so a room fits a tall frame and a wide one, and its
// middle stays free for the person. A stroke is { pts, closed, round: [cx, cy, rx, ry], tone, fill }: `fill` hides
// what is drawn behind it. Pure: Node runs it as the browser does.
export const ROOMS = ['study', 'kitchen', 'street', 'shop', 'stage'];

export function roomOf(kind, place, W, H) {
  const u = Math.min(W, H) / 100, wide = W > H, out = [];
  const X = (x) => (x >= 0 ? x * u : W + x * u);
  const floor = H * (wide ? 0.74 : 0.66), top = wide ? 0 : H * 0.05;
  const line = (pts, o = {}) => out.push({ pts, closed: false, tone: 'ink', ...o });
  const box = (x, y, w, h, o = {}) => out.push({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true, tone: 'ink', fill: 'ground', ...o });
  const oval = (cx, cy, rx, ry, o = {}) => out.push({ round: [cx, cy, rx, ry], closed: true, tone: 'ink', fill: 'ground', ...o });
  const shape = (pts, o = {}) => out.push({ pts, closed: true, tone: 'ink', fill: 'ground', ...o });

  if (place === 'front') {
    const y = H * (wide ? 0.86 : 0.83), t = 3 * u;   // the table, the counter or the wall in front of the person
    if (kind === 'stage') {
      const x = X(wide ? -62 : -24);
      line([[x, y + 22 * u], [x, y - 26 * u]]); line([[x - 11 * u, y + 13 * u], [x, y + 5 * u], [x + 11 * u, y + 13 * u]]);
      shape([[x - 3.4 * u, y - 37 * u], [x + 3.4 * u, y - 37 * u], [x + 2.6 * u, y - 27 * u], [x - 2.6 * u, y - 27 * u]], { tone: 'accent', fill: 'accent' });
      oval(x, y - 38 * u, 4.6 * u, 5 * u, { fill: 'ground' });
      line([[x - 4 * u, y - 39.5 * u], [x + 4 * u, y - 39.5 * u]]); line([[x - 4 * u, y - 36.5 * u], [x + 4 * u, y - 36.5 * u]]);
      return out;
    }
    if (kind === 'street') {
      for (let i = 0, n = Math.ceil(W / (9 * u)); i < n; i++) { const x = i * 9 * u + u; shape([[x, y + 30 * u], [x, y - 3 * u], [x + 3.4 * u, y - 8 * u], [x + 6.8 * u, y - 3 * u], [x + 6.8 * u, y + 30 * u]]); }
      line([[0, y + 4 * u], [W, y + 4 * u]]);
      const x = X(17); for (const [a, l] of [[-0.9, 13], [-0.3, 17], [0.35, 16], [0.95, 12]]) { const ex = x + Math.sin(a) * l * u, ey = y - Math.cos(a) * l * u; line([[x, y - 2 * u], [(x + ex) / 2 - u, (y + ey) / 2], [ex, ey + 3 * u]]); oval(ex, ey, 3.4 * u, 3.4 * u, { tone: 'accent', fill: 'accent' }); }
      return out;
    }
    shape([[-2 * u, y], [W + 2 * u, y], [W + 2 * u, H + 3 * u], [-2 * u, H + 3 * u]]);
    line([[0, y + t], [W, y + t]]);
    if (kind === 'study') {
      const m = X(13);   // a mug, its steam, and a pot of pencils
      shape([[m - 6 * u, y - 13 * u], [m + 6 * u, y - 13 * u], [m + 5 * u, y], [m - 5 * u, y]], { tone: 'accent', fill: 'accent' });
      line([[m + 5.6 * u, y - 10.5 * u], [m + 10 * u, y - 10 * u], [m + 9.4 * u, y - 4.6 * u], [m + 5.2 * u, y - 3.4 * u]], { tone: 'accent' });
      for (const s of [-2.4, 2.4]) line([[m + s * u, y - 16 * u], [m + (s + 1.6) * u, y - 19 * u], [m + (s - 1.2) * u, y - 22 * u], [m + (s + 1) * u, y - 25.5 * u]]);
      const p = X(-14);
      for (const [a, l] of [[-0.28, 17], [0, 20], [0.3, 16]]) line([[p + a * 8 * u, y - 10 * u], [p + (a * 8 + Math.sin(a) * l) * u, y - 10 * u - l * 0.55 * u]]);
      shape([[p - 6 * u, y - 12 * u], [p + 6 * u, y - 12 * u], [p + 5 * u, y], [p - 5 * u, y]]);
    } else if (kind === 'kitchen') {
      const p = X(17);   // a pot on the counter, steam over it; a board with a loaf
      for (const s of [-5, 0, 5]) line([[p + s * u, y - 19 * u], [p + (s + 2) * u, y - 23 * u], [p + (s - 1.6) * u, y - 27 * u], [p + (s + 1.4) * u, y - 31 * u]]);
      shape([[p - 11 * u, y - 15 * u], [p + 11 * u, y - 15 * u], [p + 10 * u, y], [p - 10 * u, y]], { tone: 'accent', fill: 'accent' });
      line([[p - 11 * u, y - 10.5 * u], [p - 15 * u, y - 10.5 * u], [p - 15 * u, y - 7 * u], [p - 10.6 * u, y - 7 * u]]); line([[p + 11 * u, y - 10.5 * u], [p + 15 * u, y - 10.5 * u], [p + 15 * u, y - 7 * u], [p + 10.6 * u, y - 7 * u]]);
      const b = X(-18); box(b - 13 * u, y - 2.6 * u, 26 * u, 2.6 * u);
      shape([[b - 10 * u, y - 2.6 * u], [b - 10.6 * u, y - 8 * u], [b - 5 * u, y - 11.5 * u], [b + 5 * u, y - 11.5 * u], [b + 10.6 * u, y - 8 * u], [b + 10 * u, y - 2.6 * u]]);
      for (const s of [-4.5, 0, 4.5]) line([[b + (s - 1) * u, y - 10 * u], [b + (s + 1.4) * u, y - 6.6 * u]]);
    } else {
      const t2 = X(-18);   // the shop: a till with its drawer, a bell
      shape([[t2 - 10 * u, y - 12 * u], [t2 + 10 * u, y - 12 * u], [t2 + 12 * u, y], [t2 - 12 * u, y]], { tone: 'accent', fill: 'accent' });
      box(t2 - 7 * u, y - 20 * u, 14 * u, 8 * u); for (const s of [-5, 0, 5]) line([[t2 + (s - 1) * u, y - 6 * u], [t2 + (s + 1) * u, y - 6 * u]]);
      const b = X(14); shape([[b - 6.5 * u, y - 1.5 * u], [b - 5 * u, y - 7 * u], [b, y - 9 * u], [b + 5 * u, y - 7 * u], [b + 6.5 * u, y - 1.5 * u]]); line([[b, y - 9 * u], [b, y - 11.5 * u]]); line([[b - 8 * u, y - 0.6 * u], [b + 8 * u, y - 0.6 * u]]);
    }
    return out;
  }

  const T = (y) => top + y * u;
  if (kind !== 'street') line([[0, floor], [W, floor]]);
  const plant = (x, s = 1) => {
    for (const [a, l] of [[-1, 17], [-0.5, 22], [0, 25], [0.5, 22], [1, 17]]) { const ex = x + Math.sin(a) * l * s * u, ey = floor - 11 * s * u - Math.cos(a) * l * s * u, mx = (x + ex) / 2, my = (floor - 11 * s * u + ey) / 2, nx = Math.cos(a) * 2.6 * s * u, ny = Math.sin(a) * 2.6 * s * u; shape([[x, floor - 11 * s * u], [mx - nx, my - ny], [ex, ey], [mx + nx, my + ny]]); }
    shape([[x - 7 * s * u, floor - 12 * s * u], [x + 7 * s * u, floor - 12 * s * u], [x + 5 * s * u, floor], [x - 5 * s * u, floor]]);
  };
  const shelf = (x, y, w, things) => { box(x, y, w, 1.8 * u); let at = x + 2 * u; for (const [tw, th, tone] of things) { const c = tone ? { tone: 'accent', fill: 'accent' } : {}; box(at, y - th * u, tw * u, th * u, c); if (tw > 4) line([[at + 0.8 * u, y - th * 0.7 * u], [at + (tw - 0.8) * u, y - th * 0.7 * u]]); at += (tw + 0.7) * u; } };
  const right = (w) => W - (w + 4) * u;

  if (kind === 'study') {
    box(4 * u, T(22), 30 * u, 40 * u); line([[19 * u, T(22)], [19 * u, T(62)]]); line([[4 * u, T(41)], [34 * u, T(41)]]); line([[2 * u, T(63.5)], [36 * u, T(63.5)]]);
    oval(26.5 * u, T(31), 4 * u, 4 * u, { tone: 'accent', fill: 'accent' });
    shelf(right(31), T(44), 31 * u, [[4, 15], [3.4, 17], [5, 13], [4, 18, 1], [3, 14], [5, 16]]);
    shelf(right(31), T(68), 31 * u, [[5, 16], [4, 14], [3.4, 18], [8, 8], [4, 15]]);
    if (wide) { const l = X(-56); line([[l, 0], [l, T(9)]]); shape([[l - 4 * u, T(9)], [l + 4 * u, T(9)], [l + 10 * u, T(18)], [l - 10 * u, T(18)]]); line([[l - 3 * u, T(20.5)], [l + 3 * u, T(20.5)]]); }   // in a tall frame a word stands there
    plant(X(12), 0.95);
  } else if (kind === 'kitchen') {
    line([[3 * u, T(22)], [40 * u, T(22)]]);
    for (const [x, r, a] of [[10, 6.5], [23, 5, 1], [34, 4]]) { line([[x * u, T(22)], [x * u, T(22 + 13)]]); oval(x * u, T(35 + r), r * u, r * u, a ? { tone: 'accent', fill: 'accent' } : {}); oval(x * u, T(35 + r), r * 0.72 * u, r * 0.72 * u, a ? { fill: 'accent' } : {}); }
    for (const [y, row] of [[40, [[6, 10], [6, 12], [6, 8], [6, 11]]], [62, [[8, 9], [5, 13], [9, 7]]]]) shelf(right(31), T(y), 31 * u, row);
    box(5 * u, floor - 40 * u, 25 * u, 40 * u); line([[5 * u, floor - 25 * u], [30 * u, floor - 25 * u]]); line([[26 * u, floor - 36 * u], [26 * u, floor - 29 * u]]); line([[26 * u, floor - 21 * u], [26 * u, floor - 9 * u]]);
    const r = X(-18); box(r - 13 * u, floor - 30 * u, 26 * u, 30 * u); box(r - 9 * u, floor - 20 * u, 18 * u, 13 * u); for (const s of [-8, -2.7, 2.7, 8]) oval(r + s * u, floor - 25 * u, 1.5 * u, 1.5 * u);
  } else if (kind === 'street') {
    const sun = X(-20); oval(sun, T(20), 9 * u, 9 * u, { tone: 'accent', fill: 'accent' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI + 0.2; line([[sun + Math.cos(a) * 12 * u, T(20) + Math.sin(a) * 12 * u], [sun + Math.cos(a) * 15.5 * u, T(20) + Math.sin(a) * 15.5 * u]], { tone: 'accent' }); }
    for (const [x, y, s] of [[16, 15, 1], [wide ? 60 : 48, 9, 0.7]]) shape([[(x - 9 * s) * u, T(y + 4 * s)], [(x - 10.5 * s) * u, T(y)], [(x - 5 * s) * u, T(y - 2.5 * s)], [(x - 1) * u, T(y - 6 * s)], [(x + 5 * s) * u, T(y - 2.6 * s)], [(x + 10 * s) * u, T(y)], [(x + 9 * s) * u, T(y + 4 * s)]]);
    const ground = floor + 14 * u;
    const house = (x, w, h, roof, tone) => { box(x, ground - h * u, w * u, h * u); shape([[x - 2 * u, ground - h * u], [x + (w / 2) * u, ground - (h + roof) * u], [x + (w + 2) * u, ground - h * u]], tone ? { tone: 'accent', fill: 'accent' } : {});
      const ww = w * 0.26; for (let r = 0; r * 15 + 22 < h; r++) for (const c of [0.14, 0.6]) { const wx = x + w * c * u, wy = ground - (h - 5 - r * 15) * u; box(wx, wy, ww * u, 9 * u); line([[wx + (ww / 2) * u, wy], [wx + (ww / 2) * u, wy + 9 * u]]); } box(x + w * 0.38 * u, ground - 13 * u, w * 0.24 * u, 13 * u); };
    if (wide) { house(34 * u, 26, 58, 12); house(W - 62 * u, 26, 50, 13); }
    house(2 * u, 29, 56, 13, 1); house(W - 33 * u, 31, 44, 12);
    line([[0, ground], [W, ground]]);
  } else if (kind === 'shop') {
    const n = wide ? 14 : 8, w = W / n, deep = (wide ? 9 : 5) * u;   // a striped awning over the whole front
    for (let i = 0; i < n; i++) shape([[i * w, -2 * u], [(i + 1) * w, -2 * u], [(i + 1) * w, deep], [(i + 0.8) * w, deep + 3 * u], [(i + 0.5) * w, deep + 4 * u], [(i + 0.2) * w, deep + 3 * u], [i * w, deep]], i % 2 ? {} : { tone: 'accent', fill: 'accent' });
    for (let r = 0; r < 4; r++) { const y = T(38 + r * 20); if (y > floor - 2 * u) break; shelf(3 * u, y, 30 * u, [[[6, 11], [6, 9], [6, 12], [6, 8]], [[5, 9], [8, 12], [5, 7], [6, 11]], [[8, 8], [8, 11], [8, 9]], [[6, 10], [6, 12], [6, 10]]][r]); shelf(right(30), y, 30 * u, [[[8, 9], [5, 13], [8, 10]], [[6, 12], [6, 8, 1], [6, 11], [6, 9]], [[5, 10], [5, 12], [5, 8], [5, 11]], [[9, 9], [9, 11]]][r]); }
  } else {   // the stage: two curtains, a row of flags, one lamp
    const c = wide ? 34 : 24;
    for (const s of [1, -1]) { const x0 = s > 0 ? -2 * u : W + 2 * u, X1 = (k) => x0 + s * k * u; shape([[X1(0), -2 * u], [X1(c), -2 * u], [X1(c - 2), H * 0.22], [X1(c - 8), H * 0.44], [X1(c - 13), floor], [X1(0), floor]]); for (const k of [0.24, 0.5, 0.76]) line([[X1(c * k), 0], [X1(c * k * 0.9), H * 0.24], [X1(c * k * 0.62), floor - 2 * u]]); line([[X1(1), H * 0.45], [X1(c - 7), H * 0.45]], { tone: 'accent' }); }
    const n = wide ? 11 : 7, a = c * u, b = W - c * u; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = a + (b - a) * k, y = T(7) + Math.sin(Math.PI * k) * 7 * u, h = ((b - a) / n) * 0.36; shape([[x - h, y], [x + h, y], [x, y + h * 2.3]], i % 2 ? {} : { tone: 'accent', fill: 'accent' }); }
    line([[a, T(7)], [(a + b) / 2, T(14)], [b, T(7)]]);
  }
  return out;
}

/** The length of a stroke, for the pen that draws them one after another. */
export function lengthOf(s) {
  if (s.round) { const [, , a, b] = s.round; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); }
  let n = 0; const p = s.closed ? [...s.pts, s.pts[0]] : s.pts;
  for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return n;
}

/** How much of stroke i is drawn at q (0 to 1): `hands` pens share the strokes, each taking the next one when it is free. */
export function schedule(strokes, hands = 4) {
  const free = Array(hands).fill(0), slot = strokes.map((s) => { const h = free.indexOf(Math.min(...free)), from = free[h]; free[h] += 40 + lengthOf(s); return [from, free[h]]; });
  const end = Math.max(...free, 1);
  return slot.map(([a, b]) => [a / end, b / end]);
}
