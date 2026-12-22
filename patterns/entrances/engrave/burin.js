// The engraver's geometry for entrances/engrave. Pure: numbers in, numbers and path strings out; no document, no clock, no
// randomness but a seeded source handed in. A plate is 100 x 100 units, y down; one unit is about 9 px on a tall frame.
//
// A drawing is a list of PARTS in painter's order, back to front. A part may hold a paper-coloured FILL (it hides what was
// engraved behind it) and STROKES in drawing order: the outline first, then the hatching, then the cross-hatching. A stroke is
// a run of points with a tone (0 light to 1 dark) at each, and is turned into a RIBBON, a thick-and-thin line whose width
// follows the tone: three tones by line weight, a line thinning to nothing where the light falls, and a second family
// of lines across the first only in the darkest part. The hatching follows the form (rings round a cylinder, latitudes
// round a sphere, circles round a ring), as an engraver's burin does.
export const TAU = Math.PI * 2;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The light, from the upper left and in front: x right, y up, z toward the viewer. */
export const LIGHT = norm3([-0.5, 0.62, 0.62]);

/** How dark a surface with normal `n` is under light `l`: 0 where it faces the light, near 0.9 where it turns away. */
export function darkness(n, l = LIGHT) {
  const lit = clamp01(dot3(norm3(n), l));
  return clamp01(1 - (0.1 + 0.9 * Math.pow(lit, 0.9)));
}

/** The width of a hatching line of pitch `pitch` where the tone is `t`: nothing in the light, a hair in the half-tone, nearly the pitch in the dark. */
export function lineWidth(t, pitch, weight = 1) {
  if (t <= 0.1) return 0;
  return pitch * weight * (0.06 + 0.68 * smooth(0.14, 0.95, t)) * smooth(0.1, 0.24, t);
}
/** The width of an outline where the tone is `t`: a firm line, heavier on the side turned from the light. */
export function outlineWidth(t, weight = 1) { return weight * (0.3 + 0.42 * clamp01(t)); }

const r2 = (x) => Math.round(x * 100) / 100;

/** A ribbon: the closed outline of a line through `pts` whose width at each point is `w[i]`; the ends come to a point where the width does. Pure. */
export function ribbon(pts, w) {
  const n = pts.length;
  if (n < 2) return '';
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const h = Math.max(0, w[i]) / 2;
    left.push([pts[i][0] - dy * h, pts[i][1] + dx * h]);
    right.push([pts[i][0] + dy * h, pts[i][1] - dx * h]);
  }
  const loop = [...left, ...right.reverse()];
  return `M${loop.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')}Z`;
}

/** Split a sampled line into the runs where `keep(i)` holds (at least two points), so a line that dies out in the light is not drawn as an empty ribbon. */
export function runs(pts, tone, keep) {
  const out = [];
  let cur = null;
  for (let i = 0; i < pts.length; i++) {
    if (keep(i)) { (cur ??= { pts: [], t: [] }).pts.push(pts[i]); cur.t.push(tone[i]); }
    else if (cur) { if (cur.pts.length > 1) out.push(cur); cur = null; }
  }
  if (cur && cur.pts.length > 1) out.push(cur);
  return out;
}

const lenOf = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };

/** A stroke ready to draw: its points and widths. kind is 'out' (outline), 'hatch', 'cross' or 'mark' (a given width). */
export function stroke(kind, pts, tone, pitch = 0.8, weight = 1) {
  const w = tone.map((t) => (kind === 'out' ? outlineWidth(t, weight) : kind === 'cross' ? lineWidth(t, pitch * 0.85, weight) * smooth(0.6, 0.72, t) : lineWidth(t, pitch, weight)));
  return { kind, pts, w, len: lenOf(pts) };
}

/** A dense run of points along a curve, the step about `step` units. */
export function sample(f, n) { return Array.from({ length: n + 1 }, (_, i) => f(i / n)); }

// ---- primitives. Each returns { fill, strokes } for one part; `fill` is a path string or null. ----

const poly = (pts) => `M${pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')}Z`;
const eo = (...polys) => polys.map(poly).join('');   // paths joined: the fill rule is even-odd, so a hole shows the paper behind

/** The silhouette of a closed run of points as an outline stroke, its tone from how far the edge turns from the light. */
function outlineOf(pts, l, closed = true) {
  const n = pts.length;
  const tone = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    // outward normal for a clockwise-on-screen walk is (dy, -dx); the test works for either winding when the polygon's area sign is used
    let nx = b[1] - a[1], ny = -(b[0] - a[0]);
    const l2 = Math.hypot(nx, ny) || 1; nx /= l2; ny /= l2;
    return darkness([nx, -ny, 0.15], l);
  });
  const sign = areaSign(pts);
  const t2 = sign < 0 ? tone.map((t, i) => { const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; let nx = -(b[1] - a[1]), ny = (b[0] - a[0]); const l2 = Math.hypot(nx, ny) || 1; return darkness([nx / l2, -ny / l2, 0.15], l); }) : tone;
  const p = closed ? [...pts, pts[0]] : pts, t = closed ? [...t2, t2[0]] : t2;
  return stroke('out', p, t);
}
function areaSign(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.sign(a) || 1; }

const ring = (cx, cy, rx, ry, n = 56, a0 = 0, a1 = TAU) => sample((u) => [cx + Math.cos(a0 + (a1 - a0) * u) * rx, cy + Math.sin(a0 + (a1 - a0) * u) * ry], n).slice(0, a1 - a0 >= TAU - 1e-9 ? n : n + 1);
export { ring };

/** A sphere of radius r at (cx, cy) seen from a little above: latitude arcs, curved with the form, and the meridians across the darkest part. `bump` roughens the outline and wobbles the lines, for foliage. */
export function sphere(cx, cy, r, { tilt = 0.4, pitch = 0.8, light = LIGHT, bump = 0, rnd = () => 0.5, weight = 1, cross = true } = {}) {
  const st = Math.sin(tilt), ct = Math.cos(tilt);
  const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  const rr = (a) => r * (1 + bump * (0.6 * Math.sin(3 * a + ph[0]) + 0.4 * Math.sin(5 * a + ph[1])));
  const at = (phi, th) => {   // the point of the unit sphere, then the wobble, as screen x, y, z' and the normal
    const X = Math.cos(phi) * Math.sin(th), Y = Math.sin(phi), Z = Math.cos(phi) * Math.cos(th);
    return { x: X, y: Y * ct - Z * st, z: Y * st + Z * ct, n: [X, Y * ct - Z * st, Y * st + Z * ct] };
  };
  const n = Math.max(3, Math.round((2 * r) / pitch));
  const strokes = [];
  const outline = ring(cx, cy, r, r, 64).map((p, i, a) => { const t = (i / a.length) * TAU; const k = rr(t) / r; return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; });
  strokes.push(outlineOf(outline, light));
  for (let k = 0; k < n; k++) {
    const phi = Math.asin(-1 + (2 * (k + 0.5)) / n), pts = [], tone = [];
    for (let i = 0; i <= 72; i++) {
      const th = -Math.PI + (TAU * i) / 72, q = at(phi, th);
      const wob = bump ? 1 + bump * 0.5 * Math.sin(6 * th + k * 1.7 + ph[2]) : 1;
      pts.push(q.z >= -0.02 ? [cx + q.x * r * wob, cy - q.y * r * wob] : null);
      tone.push(darkness(q.n, light));
    }
    const idx = pts.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
    const seq = pts.map((p) => p);
    for (const run of runs(seq.map((p) => p ?? [0, 0]), tone, (i) => seq[i] !== null && lineWidth(tone[i], pitch) > 0.02)) strokes.push(stroke('hatch', run.pts, run.t, pitch, weight));
    void idx;
  }
  if (cross) {
    for (let m = 0; m < 9; m++) {
      const th = -Math.PI / 2 + (Math.PI * (m + 0.5)) / 9, pts = [], tone = [];
      for (let i = 0; i <= 40; i++) { const phi = -Math.PI / 2 + (Math.PI * i) / 40, q = at(phi, th); pts.push([cx + q.x * r, cy - q.y * r]); tone.push(darkness(q.n, light)); }
      for (const run of runs(pts, tone, (i) => tone[i] > 0.66)) strokes.push(stroke('cross', run.pts, run.t, pitch, weight));
    }
  }
  return { fill: poly(outline), strokes };
}

/** Linear interpolation through [[s, r]...] sorted by s, smoothed (cosine) between the knots. */
export function profile(knots) {
  return (s) => {
    if (s <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      if (s <= knots[i][0]) { const [s0, r0] = knots[i - 1], [s1, r1] = knots[i], u = (s - s0) / (s1 - s0 || 1), k = (1 - Math.cos(Math.PI * u)) / 2; return r0 + (r1 - r0) * k; }
    }
    return knots[knots.length - 1][1];
  };
}

/** A body turned on a lathe: a radius `prof` (knots [[s, r]], s from 0 at `a` to 1 at `b`) round the axis from a to b, seen a little from above. Rings round the body, curved as the form is, and lengthwise lines across the dark side. `glass` makes it clear: lighter lines, only toward the edges. */
export function lathe(a, b, prof, { tilt = 0.4, pitch = 0.8, light = LIGHT, weight = 1, glass = false, cap = false, cross = true, bottom = true } = {}) {
  const rad = typeof prof === 'function' ? prof : profile(prof);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ax = dx / L, ay = dy / L;
  const px = -ay, py = ax;   // across the axis, to the right when the axis points up the screen
  const st = Math.sin(tilt);
  const P = (s, th) => { const r = rad(s); return [a[0] + dx * s + px * r * Math.sin(th) - ax * r * st * Math.cos(th), a[1] + dy * s + py * r * Math.sin(th) - ay * r * st * Math.cos(th)]; };
  const N = (s, th) => {   // x right, y up, z toward the viewer; the radius' slope tilts it
    const h = 0.01, slope = (rad(Math.min(1, s + h)) - rad(Math.max(0, s - h))) / ((Math.min(1, s + h) - Math.max(0, s - h)) * L || 1);
    const p3 = [px, -py, 0], a3 = [ax, -ay, 0], c = Math.cos(th), sn = Math.sin(th);
    return [sn * p3[0] + c * st * a3[0] - slope * a3[0], sn * p3[1] + c * st * a3[1] - slope * a3[1], c * Math.cos(tilt)];
  };
  const gl = glass ? 0.55 : 1, strokes = [];
  const left = sample((u) => P(u, -Math.PI / 2), 40), right = sample((u) => P(u, Math.PI / 2), 40);
  const frontBottom = sample((u) => P(0, -Math.PI / 2 + Math.PI * u), 32), topRing = sample((u) => P(1, -Math.PI + TAU * u), 48);
  const edgeTone = (pts, side) => pts.map((p, i) => darkness(N(i / (pts.length - 1), side * Math.PI / 2), light) * gl);
  strokes.push(stroke('out', left, edgeTone(left, -1)), stroke('out', right, edgeTone(right, 1)));
  if (bottom) strokes.push(stroke('out', frontBottom, frontBottom.map((_, i) => darkness(N(0, -Math.PI / 2 + Math.PI * i / 32), light))));
  strokes.push(stroke('out', topRing, topRing.map(() => 0.25 * gl)));
  const n = Math.max(2, Math.round(L / (pitch * (glass ? 1.7 : 1))));
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) / n, pts = [], tone = [];
    for (let i = 0; i <= 40; i++) { const th = -Math.PI / 2 + (Math.PI * i) / 40; pts.push(P(s, th)); tone.push(darkness(N(s, th), light) * gl); }
    for (const run of runs(pts, tone, (i) => lineWidth(tone[i], pitch) > 0.02)) strokes.push(stroke('hatch', run.pts, run.t, pitch, weight));
  }
  if (cross) {
    for (let m = 0; m < 7; m++) {
      const th = -Math.PI / 2 + (Math.PI * (m + 0.5)) / 7, pts = sample((u) => P(u, th), 30), tone = pts.map((_, i) => darkness(N(i / 30, th), light) * gl);
      for (const run of runs(pts, tone, (i) => tone[i] > 0.62)) strokes.push(stroke('cross', run.pts, run.t, pitch, weight));
    }
  }
  const back = sample((u) => P(1, -Math.PI / 2 - Math.PI * u), 24), front = sample((u) => P(0, Math.PI / 2 - Math.PI * u), 24);
  return { fill: poly([...left, ...back, ...right.slice().reverse(), ...front]), strokes };
}

/** A ring, a torus seen from the front, of mean radius R and tube radius rho: circles round it, each lit by where on the tube it lies. */
export function annulus(cx, cy, R, rho, { pitch = 0.8, light = LIGHT, weight = 1 } = {}) {
  const strokes = [];
  const outer = ring(cx, cy, R + rho, R + rho, 72), inner = ring(cx, cy, R - rho, R - rho, 72);
  strokes.push(outlineOf(outer, light), stroke('out', [...inner, inner[0]], [...inner, inner[0]].map((p) => darkness([-(p[0] - cx), (p[1] - cy), 0.2], light)).map((t) => 0.3 + t * 0.5)));
  const n = Math.max(2, Math.round((2 * rho) / pitch));
  for (let k = 0; k < n; k++) {
    const beta = -1 + (2 * (k + 0.5)) / n, r = R + beta * rho, pts = [], tone = [];
    for (let i = 0; i <= 72; i++) { const a = (TAU * i) / 72, ux = Math.cos(a), uy = Math.sin(a); pts.push([cx + ux * r, cy + uy * r]); tone.push(darkness([ux * beta, -uy * beta, Math.sqrt(Math.max(0, 1 - beta * beta))], light)); }
    for (const run of runs(pts, tone, (i) => lineWidth(tone[i], pitch) > 0.02)) strokes.push(stroke('hatch', run.pts, run.t, pitch, weight));
  }
  return { fill: eo(outer, inner), strokes, evenodd: true };
}

/** Straight scanlines through a polygon: `angle` degrees from the horizontal, `pitch` apart; the tone from `tone(x, y)`. Returns the lines as separate point runs. */
export function scan(polyPts, angle, pitch, tone) {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const rot = (p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c], back = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  const q = polyPts.map(rot), ys = q.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), out = [];
  for (let y = y0 + pitch / 2; y < y1; y += pitch) {
    const xs = [];
    for (let i = 0; i < q.length; i++) {
      const p = q[i], r = q[(i + 1) % q.length];
      if ((p[1] <= y && r[1] > y) || (r[1] <= y && p[1] > y)) xs.push(p[0] + ((y - p[1]) / (r[1] - p[1])) * (r[0] - p[0]));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const len = xs[k + 1] - xs[k], n = Math.max(2, Math.ceil(len / 1.2)), pts = [], t = [];
      for (let i = 0; i <= n; i++) { const pt = back([xs[k] + (len * i) / n, y]); pts.push(pt); t.push(tone(pt[0], pt[1])); }
      out.push({ pts, t });
    }
  }
  return out;
}

/** A flat shape: its outline, and straight hatching across it; `toneFn(x, y)` gives the tone; `fill: false` for a shadow or a sky that hides nothing. */
export function slab(polyPts, { angle = 0, pitch = 0.8, tone = 0.4, outline = true, fill = true, weight = 1, light = LIGHT, crossAngle = null } = {}) {
  const f = typeof tone === 'function' ? tone : () => tone;
  const strokes = [];
  if (outline) strokes.push(outlineOf(polyPts, light));
  for (const run of scan(polyPts, angle, pitch, f)) for (const r of runs(run.pts, run.t, (i) => lineWidth(run.t[i], pitch) > 0.02)) strokes.push(stroke('hatch', r.pts, r.t, pitch, weight));
  if (crossAngle !== null) for (const run of scan(polyPts, crossAngle, pitch * 1.1, f)) for (const r of runs(run.pts, run.t, (i) => run.t[i] > 0.66)) strokes.push(stroke('cross', r.pts, r.t, pitch, weight));
  return { fill: fill ? poly(polyPts) : null, strokes };
}

/** Lines you give, each as points, shaded by `toneFn(x, y)` or a constant tone, as a family of hatching (hulls, waves, sails, radiating strokes). */
export function family(lines, { tone = 0.4, pitch = 0.8, weight = 1, kind = 'hatch' } = {}) {
  const f = typeof tone === 'function' ? tone : () => tone, strokes = [];
  for (const pts of lines) { const t = pts.map((p) => f(p[0], p[1])); for (const r of runs(pts, t, (i) => (kind === 'mark' ? true : lineWidth(t[i], pitch) > 0.02))) strokes.push(kind === 'mark' ? { kind: 'mark', pts: r.pts, w: r.t.map(() => tone), len: lenOf(r.pts) } : stroke(kind, r.pts, r.t, pitch, weight)); }
  return { fill: null, strokes };
}

/** Lines of one given width (details: ticks, rigging, lashes). */
export function marks(lines, width = 0.5) {
  return { fill: null, strokes: lines.map((pts) => ({ kind: 'mark', pts, w: pts.map((_, i) => width * (0.55 + 0.45 * Math.sin((Math.PI * i) / Math.max(1, pts.length - 1)))), len: lenOf(pts) })) };
}

/** A fill of paper only: a highlight left white. */
export const paper = (polyPts) => ({ fill: poly(polyPts), strokes: [] });

// ---- the reveal ----

/** The path strings to draw at progress p (0 to 1) of the whole engraving: for each part, whether its fill stands and the path of its ink so far. Strokes are drawn one after another at a steady speed, the part's fill appearing as its first stroke begins; a stroke in progress is a ribbon cut at the burin's point. Pure. */
export function reveal(parts, p) {
  const total = parts.reduce((s, part) => s + part.strokes.reduce((m, k) => m + k.len, 0), 0) || 1;
  let left = clamp01(p) * total;
  return parts.map((part) => {
    const out = { fill: false, d: '' };
    const sum = part.strokes.reduce((m, k) => m + k.len, 0);
    if (left <= 0 && p < 1) return out;
    out.fill = true;
    if (left >= sum || p >= 1) { out.d = part.d ??= part.strokes.map((k) => (k.d ??= ribbon(k.pts, k.w))).join(''); left -= sum; return out; }
    const ds = [];
    for (const k of part.strokes) {
      if (left >= k.len) { ds.push((k.d ??= ribbon(k.pts, k.w))); left -= k.len; continue; }
      if (left > 0) {
        const cut = cutAt(k, left);
        ds.push(ribbon(cut.pts, cut.w));
      }
      left = 0; break;
    }
    out.d = ds.join('');
    return out;
  });
}

/** A stroke cut to its first `len` units: the points so far, then the point on the next segment. */
export function cutAt(k, len) {
  const pts = [k.pts[0]], w = [k.w[0]];
  let acc = 0;
  for (let i = 1; i < k.pts.length; i++) {
    const seg = Math.hypot(k.pts[i][0] - k.pts[i - 1][0], k.pts[i][1] - k.pts[i - 1][1]);
    if (acc + seg >= len) {
      const u = seg ? (len - acc) / seg : 1;
      pts.push([k.pts[i - 1][0] + (k.pts[i][0] - k.pts[i - 1][0]) * u, k.pts[i - 1][1] + (k.pts[i][1] - k.pts[i - 1][1]) * u]);
      w.push(k.w[i - 1] + (k.w[i] - k.w[i - 1]) * u);
      return { pts, w };
    }
    acc += seg; pts.push(k.pts[i]); w.push(k.w[i]);
  }
  return { pts, w };
}

/** The whole engraving drawn at p as SVG paths, for tests and sheets: one fill and one ink path for each part. */
export function toSvg(parts, p = 1, { ink = '#1a1712', paper: bg = '#fffdf8' } = {}) {
  const r = reveal(parts, p);
  return parts.map((part, i) => `${r[i].fill && part.fill ? `<path d="${part.fill}" fill="${bg}" fill-rule="evenodd"/>` : ''}${r[i].d ? `<path d="${r[i].d}" fill="${ink}"/>` : ''}`).join('');
}
