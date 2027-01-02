// exits/crumple: a page is crumpled in three sharp steps, each creasing it further, into a ball that arcs into a simple bin
// beside it; the bin takes it with a wobble and leaves. The page is the element on a sheet of paper. The first frame is the
// plain element; the last is the empty place.
import { takeCard } from '../../../runtime/kit/cardcopy.js';
import { linearOf } from '../../../runtime/kit/lift.js';
import { random, hash } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const snap = (x) => { const t = clamp01(x) - 1; return 1 + t * t * (2.4 * t + 1.4); };   // quick in, a hair past, back
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);
const NS = 'http://www.w3.org/2000/svg';
const COLS = 4, ROWS = 3;
const STEPS = [[0.1, 0.19], [0.27, 0.36], [0.44, 0.55]], THROW = [0.61, 0.82];

/** The page's corners of each facet, as flat, creased, folded and balled: four places for every point of a seeded grid, and the triangles between them. */
export function sheet({ x, y, w, h }, R, rnd) {
  const cx = x + w / 2, cy = y + h / 2, at = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const edgeX = i === 0 || i === COLS, edgeY = j === 0 || j === ROWS;
    const u = i / COLS + (edgeX ? 0 : (rnd() - 0.5) * 0.5 / COLS), v = j / ROWS + (edgeY ? 0 : (rnd() - 0.5) * 0.5 / ROWS);
    const flat = [x + u * w, y + v * h], dx = (u - 0.5) * 2, dy = (v - 0.5) * 2, a = Math.atan2(dy, dx);
    const creased = [cx + dx * w * 0.45 + (rnd() - 0.5) * w * 0.07, cy + dy * h * 0.45 + (rnd() - 0.5) * h * 0.2];
    const rim = edgeX || edgeY;
    const fr = rim ? 0.8 + rnd() * 0.35 : rnd() * 0.6, fa = a + (rnd() - 0.5) * (rim ? 0.5 : 2);
    // (inner points keep their order here, so the words squash without crossing each other)
    const fx = Math.max(R * 1.5, w * 0.3), fy = Math.max(R * 1.25, h * 0.34);
    const folded = rim ? [cx + Math.cos(fa) * fr * fx, cy + Math.sin(fa) * fr * fy] : [cx + dx * fx * 0.8 + (fr - 0.3) * R * 0.25, cy + dy * fy * 0.8 + (fa - a) * R * 0.08];
    const br = rim ? 0.82 + rnd() * 0.22 : rnd() * 0.65, ba = a + (rnd() - 0.5) * (rim ? 0.35 : 3);
    at.push({ rim, i, j, to: [flat, creased, folded, [cx + Math.cos(ba) * br * R, cy + Math.sin(ba) * br * R]] });
  }
  const id = (i, j) => j * (COLS + 1) + i, tris = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
    for (const t of (i + j) % 2 ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]) tris.push({ t, z: rnd(), lit: rnd() * 2 - 1 });
  }
  const ring = [...Array(COLS).keys()].map((i) => id(i, 0)).concat([...Array(ROWS).keys()].map((j) => id(COLS, j)), [...Array(COLS).keys()].map((i) => id(COLS - i, ROWS)), [...Array(ROWS).keys()].map((j) => id(0, ROWS - j)));
  return { at, tris, ring, cx, cy };
}

/** The matrix that carries the triangle `from` onto the triangle `to`. */
function onto([[x0, y0], [x1, y1], [x2, y2]], [[X0, Y0], [X1, Y1], [X2, Y2]]) {
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0) || 1;
  const solve = (P0, P1, P2) => {
    const a = ((P1 - P0) * (y2 - y0) - (P2 - P0) * (y1 - y0)) / det, c = ((P2 - P0) * (x1 - x0) - (P1 - P0) * (x2 - x0)) / det;
    return [a, c, P0 - a * x0 - c * y0];
  };
  const [a, c, e] = solve(X0, X1, X2), [b, d, f] = solve(Y0, Y1, Y2);
  return `matrix(${a.toFixed(5)},${b.toFixed(5)},${c.toFixed(5)},${d.toFixed(5)},${f2(e)},${f2(f)})`;
}

// the bin in two layers, so the ball drops between its back and its front
function bin(doc, front) {
  const s = doc.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 100 116'); s.setAttribute('class', 'mm-crumple__bin');
  const add = (tag, cls, attrs) => { const n = doc.createElementNS(NS, tag); n.setAttribute('class', cls); for (const k in attrs) n.setAttribute(k, attrs[k]); s.append(n); };
  if (!front) add('ellipse', 'mm-crumple__mouth', { cx: 50, cy: 14, rx: 46, ry: 11 });
  else {
    add('path', 'mm-crumple__wall', { d: 'M4 14 C4 20 24 25 50 25 C76 25 96 20 96 14 L84 104 C84 108 70 113 50 113 C30 113 16 108 16 104 Z' });
    for (const [a, b] of [[20, 29], [35, 40], [50, 50], [65, 60], [80, 71]]) add('line', 'mm-crumple__rib', { x1: a, y1: 34, x2: b, y2: 100 });
    add('path', 'mm-crumple__lip', { d: 'M4 14 C4 20 24 25 50 25 C76 25 96 20 96 14' });
  }
  return s;
}

export default {
  name: 'crumple',
  group: 'exits',
  dur: 3,
  params: {
    ball: { type: 'number', default: 1, meaning: 'how big the crumpled ball is (0.6 to 1.5)' },
    side: { type: 'enum(right|left)', default: 'right', meaning: 'the side the bin stands on' },
    arc: { type: 'number', default: 1, meaning: 'how high the throw goes (0.3 to 2)' },
    rim: { type: 'enum(accent|muted|ink)', default: 'accent', meaning: 'the colour role of the bin\'s rim' },
    seed: { type: 'number', default: 1, meaning: 'which way the creases fall (0 to 99)' },
  },
  at(el, p, ctx) {
    if (p <= 0) return;
    if (p >= 1) { el.style.visibility = 'hidden'; return; }
    const q = linearOf(ctx, p), prm = ctx.params ?? {};
    if (q <= 0) return;
    const { box, copy, em } = takeCard(el, { pad: [0.6, 0.55], plate: 'mm-crumple__paper' });
    const doc = el.ownerDocument, side = prm.side === 'left' ? -1 : 1;
    const a = el.getBoundingClientRect(), k = a.width / (el.offsetWidth || 1) || 1, f = el.closest('[data-scene]')?.getBoundingClientRect() ?? a;
    const F = { x0: (f.left - a.left) / k, y0: (f.top - a.top) / k, w: f.width / k, h: f.height / k };
    const R = Math.max(em * 0.65, Math.min(Math.min(F.w, F.h) * 0.145, 0.32 * Math.sqrt(box.w * box.h))) * num(prm.ball, 1, 0.6, 1.5);
    const rnd = random(hash(`crumple:${num(prm.seed, 1, 0, 99)}`)), S = sheet(box, R, rnd);

    // how crumpled: 0 flat, 1 creased, 2 folded, 3 a ball
    const level = STEPS.reduce((sum, [t0, t1]) => sum + snap((q - t0) / (t1 - t0)) * (q > t0 ? 1 : 0), 0);
    const step = Math.min(2, Math.max(0, Math.floor(level))), into = level - step;
    const pts = S.at.map((v) => [v.to[step][0] + (v.to[step + 1][0] - v.to[step][0]) * into, v.to[step][1] + (v.to[step + 1][1] - v.to[step][1]) * into]);

    // the bin: below the page and to one side, inside the frame
    const bw = R * 3, bh = bw * 1.16, margin = Math.min(F.w, F.h) * 0.05;
    const binX = Math.min(F.x0 + F.w - margin - bw / 2, Math.max(F.x0 + margin + bw / 2, S.cx + side * Math.max(box.w * 0.42, R * 3.4)));
    const binY = Math.min(F.y0 + F.h - margin - bh, S.cy + box.h / 2 + R * 1.3);
    const came = smooth((q - 0.4) / 0.14), gone = smooth((q - 0.92) / 0.08), hit = clamp01((q - THROW[1]) / 0.12);
    const wobble = Math.sin(hit * Math.PI * 4) * (1 - hit) * 7 * side;
    const stand = (front) => {
      const s = bin(doc, front);
      s.dataset.rim = ['muted', 'ink'].includes(prm.rim) ? prm.rim : 'accent';
      s.style.cssText = `left:${f2(binX - bw / 2)}px;top:${f2(binY + (1 - came) * R * 1.2 + gone * R)}px;width:${f2(bw)}px;height:${f2(bh)}px;z-index:${front ? 3 : 1};opacity:${(came * (1 - gone)).toFixed(3)};transform:rotate(${f2(wobble)}deg)`;
      el.append(s);
    };
    stand(false);

    // the throw: an arc from where the page stood, over the rim and down inside
    const fly = clamp01((q - THROW[0]) / (THROW[1] - THROW[0]));
    const up = (R * 2.4 + Math.abs(binY - S.cy) * 0.25) * num(prm.arc, 1, 0.3, 2), end = [binX, binY + bh * 0.62];
    const e = fly < 1 ? fly * (0.75 + 0.25 * fly) : 1;
    const dx = (end[0] - S.cx) * e, dy = (end[1] - S.cy) * e * e - Math.sin(Math.PI * e) * up * (1 - 0.35 * e);
    if (q < THROW[1] + 0.02) {
      const ball = doc.createElement('div');
      ball.setAttribute('aria-hidden', 'true');
      const crumpled = clamp01(level / 3);
      ball.style.cssText = `position:absolute;inset:0;z-index:2;pointer-events:none;transform-origin:${f2(S.cx)}px ${f2(S.cy)}px;transform:translate(${f2(dx)}px,${f2(dy)}px) rotate(${f2(side * e * 300)}deg) scale(${(1 - 0.14 * e).toFixed(4)});filter:drop-shadow(0 0 var(--mm-space-0) color-mix(in srgb, var(--mm-color-muted) ${Math.round(85 * crumpled)}%, transparent)) drop-shadow(0 ${f2(em * (0.06 + 0.1 * crumpled))}px ${f2(em * 0.14)}px color-mix(in srgb, var(--mm-device-shade) ${Math.round(38 * crumpled)}%, transparent))`;
      el.append(ball);
      // a backing under the facets, so no gap opens between them
      if (level > 0.01) {
        const back = doc.createElement('div');
        back.className = 'mm-crumple__back';
        const xs = S.ring.map((i) => pts[i][0]), ys = S.ring.map((i) => pts[i][1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
        back.style.cssText = `left:${f2(x0)}px;top:${f2(y0)}px;width:${f2(Math.max(...xs) - x0)}px;height:${f2(Math.max(...ys) - y0)}px;clip-path:polygon(${xs.map((x, i) => `${f2(x - x0)}px ${f2(ys[i] - y0)}px`).join(',')})`;
        ball.append(back);
      }
      const ink = 1 - 0.72 * clamp01((level - 1.35) / 0.9), paper = smooth(q / 0.08);
      if (level <= 0.001) { ball.append(copy(paper, 1)); }
      else for (const { t, z, lit } of [...S.tris].sort((m, n) => m.z - n.z)) {
        const from = t.map((i) => S.at[i].to[0]), to = t.map((i) => pts[i]);
        const mx = (from[0][0] + from[1][0] + from[2][0]) / 3, my = (from[0][1] + from[1][1] + from[2][1]) / 3;
        // a pixel of overlap, so no hairline of ground shows between two facets
        const clip = from.map(([x, y]) => { const d = Math.hypot(x - mx, y - my) || 1; return `${f2(x + (x - mx) * 1.2 / d)}px ${f2(y + (y - my) * 1.2 / d)}px`; }).join(',');
        const facet = copy(paper, ink);
        facet.style.clipPath = `polygon(${clip})`;
        facet.style.transformOrigin = '0 0';
        facet.style.transform = onto(from, to);
        const shade = doc.createElement('div');
        shade.className = 'mm-crumple__shade';
        shade.dataset.lit = lit > 0 ? 'up' : 'down';
        shade.style.opacity = (Math.min(1, level * 0.7) * Math.abs(lit) * (lit > 0 ? 0.7 : 1)).toFixed(3);
        facet.append(shade);
        ball.append(facet);
      }
    }
    stand(true);
  },
};
