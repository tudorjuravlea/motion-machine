// A plaster head for the lighting studies (lights.js): our own sculpture, a handful of soft solids, looked at once to learn which way each
// point faces and how deep it lies. After that a light is only arithmetic, and what it does is drawn as contour shapes, tone upon tone.
import { clamp, mix, n2, path } from './core.js';

const GW = 124, GH = 120, SPAN = 2.5, TOP = 1.2, STEP = SPAN / (GW - 1), UNIT = 46;
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const ball = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k = len(X, Y, Z), m = len(X / a, Y / b, Z / c); return m < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / m; };
function rod(x, y, z, a, b, ra, rb) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return len(x - a[0] - d[0] * q, y - a[1] - d[1] * q, z - a[2] - d[2] * q) - mix(ra, rb, q); }
const join = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); };
const carve = (a, b, k) => -join(-a, b, k);
/** How far a point is from the plaster. The head looks along +z and is turned towards the left shoulder when it is looked at. */
function solid(x, y, z) {
  const m = Math.abs(x);
  let d = ball(x, y, z, 0, 0.42, -0.06, 0.4, 0.45, 0.5);                                 // skull
  d = join(d, ball(x, y, z, 0, 0.2, 0.13, 0.31, 0.41, 0.31), 0.1);                        // face
  d = join(d, ball(x, y, z, 0, -0.1, 0.25, 0.17, 0.13, 0.17), 0.12);                      // jaw
  d = join(d, ball(x, y, z, 0, -0.155, 0.37, 0.075, 0.06, 0.06), 0.06);                   // chin
  d = join(d, ball(m, y, z, 0.17, 0.12, 0.28, 0.1, 0.09, 0.1), 0.08);                     // cheeks
  d = join(d, rod(m, y, z, [0.05, 0.37, 0.415], [0.21, 0.37, 0.33], 0.036, 0.026), 0.05); // brows
  d = carve(d, ball(m, y, z, 0.125, 0.285, 0.47, 0.085, 0.058, 0.09), 0.05);              // eye sockets
  d = join(d, ball(m, y, z, 0.122, 0.285, 0.345, 0.062, 0.042, 0.05), 0.012);             // eyes
  d = join(d, rod(x, y, z, [0, 0.35, 0.42], [0, 0.155, 0.535], 0.026, 0.04), 0.035);      // nose
  d = join(d, ball(m, y, z, 0.04, 0.14, 0.475, 0.034, 0.027, 0.04), 0.02);                // nostrils
  d = join(d, ball(x, y, z, 0, 0.038, 0.43, 0.088, 0.021, 0.04), 0.014);                  // lips
  d = join(d, ball(x, y, z, 0, -0.008, 0.425, 0.07, 0.026, 0.042), 0.012);
  d = carve(d, rod(m, y, z, [0, 0.017, 0.478], [0.085, 0.017, 0.43], 0.007, 0.005), 0.01);
  d = join(d, ball(m, y, z, 0.385, 0.2, -0.02, 0.035, 0.1, 0.06), 0.02);                  // ears
  d = join(d, rod(x, y, z, [0, 0.05, -0.1], [0, -0.55, -0.16], 0.18, 0.2), 0.08);         // neck
  d = join(d, rod(m, y, z, [0.13, -0.05, -0.1], [0.04, -0.56, 0.07], 0.026, 0.03), 0.05); // the two cords of the neck
  let s = join(ball(x, y, z, 0, -0.98, -0.16, 0.74, 0.4, 0.34), rod(m, y, z, [0.1, -0.5, -0.18], [0.74, -0.84, -0.18], 0.15, 0.21), 0.16);                                // shoulders
  s = join(s, rod(m, y, z, [0.05, -0.64, 0.1], [0.42, -0.6, -0.06], 0.02, 0.02), 0.09);  // collar bones
  d = join(d, s, 0.2);
  const wave = 0.009 * Math.sin(30 * Math.atan2(x, y - 0.35) + 9 * z) , back = z < 0.27 + 0.1 * (y - 0.6) ? 0 : (z - 0.27 - 0.1 * (y - 0.6)) * 1.2;   // hair: a cap combed back, a band and a knot
  d = join(d, ball(x, y, z, 0, 0.5, -0.1, 0.455, 0.455, 0.53) + wave + back + Math.max(0, 0.12 - y - 0.25 * z) * 1.1, 0.02);
  d = join(d, ball(x, y, z, 0, 0.52, -0.68, 0.2, 0.2, 0.18) + 0.008 * Math.sin(24 * Math.atan2(x, y - 0.52)), 0.03);
  const r = Math.hypot(y - 0.5, x * 0.98) - 0.475; return join(d, Math.hypot(r, z - 0.13 - 0.1 * (y - 0.5)) - 0.03, 0.012);
}
const YAW = -0.72, C = Math.cos(YAW), S = Math.sin(YAW), BIG = 1.17, seen = (x, y, z) => BIG * solid((x * C - z * S) / BIG, (y + 0.02) / BIG, (x * S + z * C) / BIG);
let made = null;
/** What the eye sees of the head, worked out once: for each point of the grid its depth, its facing, how sheltered it is, and whether it is there. */
export function bust() {
  if (made) return made;
  const n = GW * GH, z = new Float32Array(n).fill(-9), N = new Float32Array(n * 3), ao = new Float32Array(n), near = new Float32Array(n), from = new Int32Array(n).fill(-1);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i, x = -SPAN / 2 + i * STEP, y = TOP - j * STEP; let q = 1.1, low = 9;
    for (let s = 0; s < 70 && q > -1.3; s++) { const d = seen(x, y, q); low = Math.min(low, d); if (d < 0.002) { z[k] = q; break; } q -= Math.max(0.004, d * 0.8); }
    near[k] = z[k] > -9 ? -0.5 : low / STEP;
    if (z[k] > -9) {
      const e = 0.006, a = seen(x + e, y, q) - seen(x - e, y, q), b = seen(x, y + e, q) - seen(x, y - e, q), c = seen(x, y, q + e) - seen(x, y, q - e), l = len(a, b, c) || 1;
      N.set([a / l, b / l, c / l], k * 3); from[k] = k;
      let o = 0; for (const h of [0.03, 0.08, 0.16]) o += (h - seen(x + (a / l) * h, y + (b / l) * h, q + (c / l) * h)) / h; ao[k] = clamp(1 - o * 0.42);
    }
  }
  for (let r = 0; r < 4; r++) { const was = from.slice(); for (let k = 0; k < n; k++) if (was[k] < 0) for (const o of [1, -1, GW, -GW]) if (was[k + o] >= 0) { from[k] = was[k + o]; break; } }   // the edge lends its tone to the points just outside it
  return (made = { z, N, ao, from, edge: outline(Float32Array.from(near, (_, k) => { let s = 0, w = 0; for (const [o, q] of [[0, 4], [1, 2], [-1, 2], [GW, 2], [-GW, 2], [GW + 1, 1], [GW - 1, 1], [1 - GW, 1], [-1 - GW, 1]]) if (near[k + o] != null) { s -= q * clamp(near[k + o], -0.5, 0.5); w += q; } return s / w; }), 0) });
}
/** The shapes where a field on the grid is above a level, as one path (marching squares, its ends joined up). */
export function outline(f, level) {
  const at = (i, j) => (i < 0 || j < 0 || i >= GW || j >= GH ? level - 1 : f[j * GW + i]), next = new Map(), pt = new Map();
  const X = (i) => (-SPAN / 2 + i * STEP) * UNIT, Y = (j) => -(TOP - j * STEP) * UNIT + 1;
  const cut = (i, j, down) => { const id = (j + 1) * 1000 * 2 + (i + 1) * 2 + down; if (!pt.has(id)) { const a = at(i, j), b = down ? at(i, j + 1) : at(i + 1, j), q = clamp((level - a) / (b - a || 1), 0.02, 0.98); pt.set(id, [X(i + (down ? 0 : q)), Y(j + (down ? q : 0))]); } return id; };
  for (let j = -1; j < GH; j++) for (let i = -1; i < GW; i++) {
    const c = (at(i, j) > level ? 8 : 0) | (at(i + 1, j) > level ? 4 : 0) | (at(i + 1, j + 1) > level ? 2 : 0) | (at(i, j + 1) > level ? 1 : 0);
    if (!c || c === 15) continue;
    const T = () => cut(i, j, 0), B = () => cut(i, j + 1, 0), L = () => cut(i, j, 1), R = () => cut(i + 1, j, 1);
    for (const [a, b] of { 1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[T, R]], 5: [[B, L], [T, R]], 6: [[T, B]], 7: [[T, L]], 8: [[L, T]], 9: [[B, T]], 10: [[L, T], [R, B]], 11: [[R, T]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] }[c]) next.set(a(), b());
  }
  let d = '';
  while (next.size) {
    const start = next.keys().next().value, pts = []; let k = start;
    while (k != null && next.has(k)) { pts.push(pt.get(k)); const to = next.get(k); next.delete(k); k = to; }
    if (pts.length < 8) continue;
    const thin = pts.filter((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return i % 3 === 0 || Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 0.3; });
    d += `M${thin.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L')}Z`;
  }
  return d;
}
const LEVELS = [0.07, 0.19, 0.32, 0.46, 0.6, 0.75, 0.9];
/** One colour of light on the head. `lamps`: { x, y, z (where it hangs, the eye at +z), k strength, soft 0 to 1 (no hard shadow, light creeps round), cut(x, y, z) what stands in its way, 0 to 1 }; `fill` is light from everywhere. */
export function lit(role, lamps, { fill = 0, op = 1, line = 0 } = {}) {
  const b = bust(), n = GW * GH, f = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    if (b.z[k] <= -9) continue;
    const x = -SPAN / 2 + (k % GW) * STEP, y = TOP - Math.floor(k / GW) * STEP, z = b.z[k], a = b.N[k * 3], c = b.N[k * 3 + 1], e = b.N[k * 3 + 2];
    let v = fill * (0.35 + 0.65 * b.ao[k]) * (line ? 1 - line * (1 - e) ** 1.6 : 0.8 + 0.2 * c);
    for (const l of lamps) {
      if (l.k <= 0) continue;
      const X = l.x - x, Y = l.y - y, Z = l.z - z, r = len(X, Y, Z), w = (l.soft ?? 0) * 0.45, q = ((a * X + c * Y + e * Z) / r + w) / (1 + w);
      if (q <= 0) continue;
      let open = 1;
      if ((l.soft ?? 0) < 1) { const s = 0.05, dx = (X / r) * s, dy = (Y / r) * s, dz = (Z / r) * s; for (let h = 1; h <= 15; h++) { const i = Math.round((x + dx * h + SPAN / 2) / STEP), j = Math.round((TOP - y - dy * h) / STEP); if (i < 0 || j < 0 || i >= GW || j >= GH) break; const over = b.z[j * GW + i] - (z + dz * h); if (over > 0.03 && over < 0.55) { open = Math.min(open, (l.soft ?? 0) + Math.max(0, 1 - (over - 0.03) / 0.05) * (1 - (l.soft ?? 0))); if (open <= 0) break; } } }
      v += l.k * q * open * (0.55 + 0.45 * b.ao[k]) * (l.cut ? l.cut(x, y, z) : 1) * (l.fall ? 1 / (1 + l.fall * r * r) : 1);
    }
    f[k] = v;
  }
  for (let k = 0; k < n; k++) if (b.z[k] <= -9 && b.from[k] >= 0) f[k] = f[b.from[k]];
  let left = 1;
  return LEVELS.map((t, i) => { const want = (i + 1) / LEVELS.length, al = 1 - (1 - want) / left; left = 1 - want; const d = outline(f, t); return d ? path(d, { fill: role, op: al * op }) : ''; }).join('');
}
