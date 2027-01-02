// Thirty-six sheets of paper that fold into something, hold it, and open again. The head of the file is a small folding engine:
// a flat model is a list of steps, a step is folds made together, and a fold says which point of the paper lands where (the crease is
// the line half-way between the two). What no list of flat folds gives (a crane, a tube, a fan) is a mesh with one openness, 0 to 1.
// Both are drawn by one painter: turned, seen with a slight perspective, painted back to front, shaded by how each face lies to the light.
import { clamp, ease, g, mix, n2, paint, path, seg } from './core.js';

const RAD = Math.PI / 180, LIGHT = [-0.4, -0.25, 0.882], FAR = 620, DUR = 6, FOLD = [0.04, 0.46], OPEN = [0.87, 0.985];
const area = (p) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
const facing = (p) => (area(p) < 0 ? [...p].reverse() : p);

/** A fold: the point (ax, ay) lands on (bx, by). `turn` is how far it goes (degrees, or a function of its own 0 to 1), `back` folds it behind, `pick` chooses layers by the folds they have been through. */
const to = (ax, ay, bx, by, o = {}) => { const vx = (ax - bx) / 2, vy = (ay - by) / 2, l = Math.hypot(vx, vy); return { mx: (ax + bx) / 2, my: (ay + by) / 2, nx: vx / l, ny: vy / l, turn: 180, ...o }; };
const both = (f) => [f(1), f(-1)];
/** The part of a polygon on one side of a crease (side 1 is the part that moves). */
function part(p, f, side) {
  const d = p.map(([x, y]) => side * ((x - f.mx) * f.nx + (y - f.my) * f.ny)), out = [];
  p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j]; if (d[i] >= -1e-6) out.push(a); if ((d[i] > 1e-6 && d[j] < -1e-6) || (d[i] < -1e-6 && d[j] > 1e-6)) { const k = d[i] / (d[i] - d[j]); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } });
  return out.length > 2 && Math.abs(area(out)) > 0.05 ? out : null;
}
/** The sheet p of the way (0 to 1) through its steps. A face keeps its flat, folded place and the turns still missing; the list runs from the bottom layer to the top one. */
function folded(sheet, steps, p) {
  let faces = [{ f: facing(sheet), miss: [], h: '' }];
  steps.forEach((step, s) => step.forEach((f, j) => {
    const late = (j / step.length) * 0.3, k = ease.io(seg(p * steps.length - s, late, late + 0.7)), a = f.turn?.call ? f.turn(k) : f.turn * k;
    if (k <= 0) return;
    const rest = [], moved = [];
    for (const c of faces) {
      const go = !f.pick || f.pick(c.h) ? part(c.f, f, 1) : null, stay = go ? part(c.f, f, -1) : c.f;
      if (stay) rest.push({ ...c, f: stay });
      if (go) moved.push({ f: go.map(([x, y]) => { const d = 2 * ((x - f.mx) * f.nx + (y - f.my) * f.ny); return [x - d * f.nx, y - d * f.ny]; }), miss: a < 179.9 ? [...c.miss, { f, a: a * RAD }] : c.miss, h: `${c.h} ${s}${'abcd'[j]}` });
    }
    if (a > 90) moved.reverse();
    faces = f.back ? [...moved, ...rest] : [...rest, ...moved];
  }));
  return faces.map((c) => ({ p: c.f.map(([x, y]) => c.miss.reduceRight(([X, Y, Z], { f, a }) => {
    const e = (X - f.mx) * f.nx + (Y - f.my) * f.ny, way = f.back ? -1 : 1, n = -e * Math.cos(a) + way * Z * Math.sin(a), z = -way * e * Math.sin(a) - Z * Math.cos(a);
    return [X + (n - e) * f.nx, Y + (n - e) * f.ny, z];
  }, [x, y, 0])) }));
}

/** Faces [{ p: [[x, y, z]], b (nudge to the front), role }] as they are seen: screen points, shade, side. */
function seen(faces, { tilt = 0, spin = 0, mesh }) {
  const c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD), C = Math.cos(spin * RAD), S = Math.sin(spin * RAD), low = Math.min(...faces.flatMap((f) => f.p.map((q) => q[2])));
  const eye = (x, y, z) => { const d = y * s + z * c, k = FAR / (FAR - d); return [x * k, (y * c - z * s) * k, d]; };
  const list = faces.map((f) => {
    const w = f.p.map(([x, y, z = 0]) => [x * C - y * S, x * S + y * C, z]), q = w.map((v) => eye(...v)), up = area(q) > 0, m = [0, 0, 0];
    w.forEach((a, i) => { const b = w[(i + 1) % w.length]; m[0] += a[1] * b[2] - a[2] * b[1]; m[1] += a[2] * b[0] - a[0] * b[2]; m[2] += a[0] * b[1] - a[1] * b[0]; });
    const l = (Math.hypot(...m) || 1) * (up ? 1 : -1), lit = (m[0] * LIGHT[0] + m[1] * LIGHT[1] + m[2] * LIGHT[2]) / l;
    return { q, up, role: f.role, shade: clamp((LIGHT[2] - lit) * 0.4, 0, 0.46), deep: q.reduce((t, v) => t + v[2], 0) / q.length + (f.b ?? 0), cast: w.map(([x, y, z]) => eye(x + (z - low) * 0.28, y + (z - low) * 0.22, low)) };
  });
  return mesh ? list.sort((a, b) => a.deep - b.deep) : list;
}
function frame(list) { const xs = list.flatMap((f) => f.q.map((q) => q[0])), ys = list.flatMap((f) => f.q.map((q) => q[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, s: Math.min(128 / (x1 - x0), 98 / (y1 - y0)) }; }

/** One item: model(p) gives the faces, `keys` the number of steps; the camera keeps whatever there is in the middle of the cell. `up` is the side shown first. */
function paper(title, model, keys, { up = 'card', grow = 1.8, hits, ...cam } = {}) {
  const back = up === 'card' ? 'accent' : 'card', fits = Array.from({ length: keys + 1 }, (_, i) => frame(seen(model(i / keys), cam))).map((f, i, all) => ({ ...f, s: Math.min(f.s, all[0].s * grow) }));
  const len = FOLD[1] - FOLD[0], heard = Math.min(3, keys), steps = Array.from({ length: heard }, (_, i) => [n2(FOLD[0] + (len * i) / heard + 0.02), 'slide']);
  return {
    title, dur: DUR, rest: 0.66, hits: hits ?? [...steps, [FOLD[1] - 0.02, 'pop-in'], [OPEN[0], 'whoosh']],
    draw(u) {
      const p = seg(u, ...FOLD) * (1 - ease.sin(seg(u, ...OPEN))), i = Math.min(keys - 1, Math.floor(p * keys)), k = ease.sin(p * keys - i), a = fits[i], b = fits[i + 1], list = seen(model(p), cam), now = frame(list);
      // A flap in the air may reach out of the cell: the camera steps back and moves over just enough.
      const s = Math.min(mix(a.s, b.s, k), now.s * 1.06), hold = (at, mid, half, room) => clamp(at, mid + half - room / s, mid - half + room / s), x = hold(mix(a.x, b.x, k), now.x, now.w, 79), y = hold(mix(a.y, b.y, k), now.y, now.h, 52), d = (q) => `M${q.map(([X, Y]) => `${n2((X - x) * s)} ${n2((Y - y) * s)}`).join('L')}Z`;
      return [g({ x: 1.2, y: 2, op: 0.17 }, path(list.map((f) => d(facing(f.cast))).join(''), { fill: 'ink' })), list.map((f) => {
        const o = d(f.q), role = f.role ?? (f.up ? up : back);
        // A flat model shows every edge of its paper; a mesh shows its creases by shade alone, so a flat sheet has none.
        return path(o, { fill: role, stroke: role, w: cam.mesh ? 0.9 : 0.5 }) + (f.shade > 0.01 ? path(o, { fill: 'ink', stroke: cam.mesh ? 'ink' : null, w: 0.9, op: f.shade }) : '') + (cam.mesh ? '' : path(o, { fill: 'none', stroke: 'dim', w: 0.8 }));
      })].flat().join('');
    },
  };
}
const flat = (title, sheet, steps, o) => paper(title, (p) => folded(sheet, steps, p), steps.length, o);
const mesh = (title, model, o) => paper(title, (p) => model(ease.sin(p)), 6, { mesh: true, tilt: 35, ...o });
/** Faces whose corners travel: `pts` { name: [place, place, …] } one place a key, `faces` lists of names. `lift` is how high they rise on the way. */
function travel(pts, faces, n, lift = 0) {
  return (k) => {
    const i = Math.min(n - 2, Math.floor(k * (n - 1))), q = k * (n - 1) - i, at = {};
    for (const key in pts) { const a = pts[key][i], b = pts[key][i + 1], far = Math.hypot(a[0] - b[0], a[1] - b[1]); at[key] = [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2] ?? 0, b[2] ?? 0, q) + Math.sin(Math.PI * q) * far * lift]; }
    return faces.map(({ c, b = 0, role }) => { const flatly = c.map((v) => pts[v][0]), turned = area(flatly) < -0.01; return { p: (turned ? [...c].reverse() : c).map((v) => at[v]), b: b * Math.min(1, k * 4), role }; });
  };
}
const quarter = ([x, y, z = 0], i) => [[x, y, z], [-y, x, z], [-x, -y, z], [y, -x, z]][i % 4];
/** A strip standing on its edge: panels [length, heading in degrees]. */
function wall(panels, h) { let x = 0, y = 0; return panels.map(([l, a], i) => { const X = x + l * Math.cos(a * RAD), Y = y + l * Math.sin(a * RAD), p = [[X, Y, 0], [x, y, 0], [x, y, h], [X, Y, h]]; x = X; y = Y; return { p, b: i * 0.01 }; }); }

const rectOf = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]], DIAMOND = [[0, -50], [50, 0], [0, 50], [-50, 0]], lean = { tilt: 24 };
const has = (id) => (h) => h.includes(id), not = (id) => (h) => !h.includes(id);
const PLANE = [both((s) => to(33 * s, -45, 0, -12)), both((s) => to(33 * s, -12, 0, 1.67)), both((s) => to(33 * s, 20, -33 * s, 20, { turn: (k) => 78 * Math.sin(Math.PI * k) + 13 * k }))];
const HALF_UP = [to(0, 50, 0, -50)], BLINTZ = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

// The crane: every corner of the square is a tip (head, tail, two wings), the middles of its sides gather under the body.
const crane = (() => {
  const S = 40, cut = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), H = [[-S, S, 0], [-3, 52, 0], [-45, -30, 0]], T = [[S, -S, 0], [3, 52, 0], [49, -40, 0]], c = [[0, 0, 0], [0, 6, 0], [1, 33, 0]];
  const m1 = [[0, S, 0], [-20, 0, 4], [-13, 43, 6]], m2 = [[-S, 0, 0], [-20, 0, -4], [-13, 43, -6]], m3 = [[S, 0, 0], [20, 0, 4], [15, 45, 6]], m4 = [[0, -S, 0], [20, 0, -4], [15, 45, -6]];
  const near = (m) => m.map((v, i) => cut(v, H[i], 0.86)), pts = { c, m1, m2, m3, m4, t: T, h: [H[0], H[1], [-64, -25, 0]], n1: near(m1), n2: near(m2), nc: near(c), w1: [[S, S, 0], [0, -50, 6], [-3, 14, 52]], w2: [[-S, -S, 0], [0, -50, -6], [26, -46, -30]],
    e1: [[S / 2, S, 0], [-10, -25, 6], [-22, 2, 14]], e3: [[S, S / 2, 0], [10, -25, 6], [25, 4, 14]], e2: [[-S, -S / 2, 0], [-10, -25, -6], [-24, -4, -10]], e4: [[-S / 2, -S, 0], [10, -25, -6], [24, -4, -10]] };
  const wing = (w, a, b, x, y, n) => [[a, x], [x, w], [w, y], [y, b]].map((v) => ({ c: ['c', ...v], b: n }));
  return travel(pts, [{ c: ['c', 'm2', 'n2', 'nc'] }, { c: ['c', 'm1', 'n1', 'nc'] }, { c: ['n1', 'h', 'n2', 'nc'], b: 3 }, { c: ['c', 'm4', 't'] }, { c: ['c', 'm3', 't'] }, ...wing('w2', 'm2', 'm4', 'e2', 'e4', -12), ...wing('w1', 'm1', 'm3', 'e1', 'e3', 12)].map((f) => ({ ...f, role: 'accent' })), 3, 0.12);
})();
// The windmill: the middles of the sides come to the centre and the corners swing round onto the axes.
const windmill = (() => {
  const pts = { o: [[0, 0], [0, 0]] }, faces = [], a = 25;
  for (let i = 0; i < 4; i++) {
    const q = (x, y, z = 0) => quarter([x * a, y * a, z * a], i), put = (n, from, end) => { pts[n + i] = [q(...from), q(...end)]; }, j = (i + 1) % 4;
    put('q', [1, -1], [1, -1]); put('n', [0, -2], [0, 0]); put('c', [2, -2], [0, -2, 0.36]); put('r', [1, -2], [0, -1]); put('l', [2, -1], [0, -1]); put('s', [0, -1], [0, -1]);
    const white = i % 2; // two blades show the back of the paper, two the front
    faces.push({ c: ['o', `s${i}`, `q${i}`, `s${j}`] }, { c: [`s${i}`, `q${i}`, `n${i}`], b: white ? 18 : 9 }, { c: [`q${i}`, `r${i}`, `n${i}`], b: white ? 9 : 18 }, { c: [`s${j}`, `q${i}`, `n${j}`], b: 18 }, { c: [`q${i}`, `l${i}`, `n${j}`], b: 9 }, { c: [`q${i}`, `r${i}`, `c${i}`], b: white ? 9 : 27 }, { c: [`q${i}`, `l${i}`, `c${i}`], b: white ? 27 : 9 });
  }
  return travel(pts, faces, 2, 0.35);
})();
/** A square whose corners stay and whose sides sink in: [corner, side, centre] as [how far out, height], at the end. */
const starred = (r, [tip, tz], [side, sz], cz, more = () => [], extra = () => ({})) => {
  const pts = { o: [[0, 0, 0], [0, 0, cz]] }, faces = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; pts[`t${i}`] = [quarter([r, r], i), quarter([tip, tip, tz], i)]; pts[`m${i}`] = [quarter([r, 0], i), quarter([side, 0, sz], i)]; Object.assign(pts, extra(i)); faces.push({ c: ['o', `m${i}`, `t${i}`], b: 1, role: 'accent' }, { c: ['o', `t${i}`, `m${j}`], b: 1, role: 'accent' }, ...more(i, (i + 3) % 4)); }
  return travel(pts, faces, 2);
};
const teller = starred(25, [29, 20], [10, 9], 4, (i, h) => [
  { c: [`t${h}`, `m${i}`, `q${i}`], role: 'card' }, { c: [`t${i}`, `q${i}`, `m${i}`], role: 'card' }, { c: [`t${h}`, `q${i}`, `p${i}`], role: 'accent', b: 0.5 }, { c: [`t${i}`, `p${i}`, `q${i}`], role: 'accent', b: 0.5 }],
(i) => ({ [`q${i}`]: [quarter([25, 0], i), quarter([27, 0, 7], i)], [`p${i}`]: [quarter([25, 0], i), quarter([33, 0, -6], i)] }));
const TELL = [BLINTZ.map(([x, y]) => to(50 * x, 50 * y, 0, 0)), BLINTZ.map(([x, y]) => to(x === y ? 50 * x : 0, x === y ? 0 : 50 * y, 0, 0, { back: true }))];

const miura = (k) => {
  const G = 58 * RAD, q = k * 52 * RAD, a = 15, b = 18, t = Math.cos(q) * Math.tan(G), S = (b * t) / Math.hypot(1, t), V = b / Math.hypot(1, t), L = a * Math.sqrt(1 - (Math.sin(q) * Math.sin(G)) ** 2), H = a * Math.sin(q) * Math.sin(G), v = (i, j) => [i * S, j * L + (i % 2) * V, (j % 2) * H];
  return Array.from({ length: 35 }, (_, n) => { const i = n % 5, j = Math.floor(n / 5); return { p: [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)] }; });
};
const hypar = (k) => {
  const N = 7, v = (i, c) => { const r = i / N, [x, y] = quarter([50 * r * (1 - 0.16 * k), 0], c); return [x, y, k * ((c % 2 ? -24 : 24) * r * r + (i % 2 ? 2.6 : -2.6))]; };
  return Array.from({ length: N * 4 }, (_, n) => { const i = Math.floor(n / 4), c = n % 4; return { p: i ? [v(i, c), v(i + 1, c), v(i + 1, c + 1), v(i, c + 1)] : [v(0, 0), v(1, c), v(1, c + 1)], b: i * 0.01 }; });
};
const fan = (k) => {
  const rays = [0, 13.1, 26.2, 39.3, 52.4, 65, 77.5, 90], all = [...rays.slice(1).reverse().map((a) => -a), ...rays], v = all.map((a, i) => { const r = Math.abs(a) < 52.5 ? 50 / Math.cos(a * RAD) : 65 / Math.sin(Math.abs(a) * RAD), q = a * (1 - 0.3 * k) * RAD; return [r * Math.sin(q), -r * Math.cos(q), (i % 2 ? 0 : 0.17 * r) * k]; });
  return v.slice(1).map((b, i) => ({ p: [[0, 0, 0], v[i], b] }));
};
const spiral = (k) => { let a = mix(162, 140, k); return wall([50, 48, 40, 32, 25, 18, 11].map((l, i) => { if (i) a += 90 * ease.sin(seg(k, 0.5 - i * 0.08, 1 - i * 0.06)); return [l, a]; }), 42).map((f) => ({ ...f, p: [...f.p].reverse() })); };
const accordion = (k) => wall(Array.from({ length: 8 }, (_, i) => [17, 12 + (i % 2 ? 104 * k : 0)]), 34);
const stairs = (k) => { let y = 0, z = 0; return Array.from({ length: 8 }, (_, i) => { const a = (i % 2 ? 0 : 90 * k) * RAD, Y = y + 15 * Math.sin(a), Z = z - 15 * Math.cos(a), p = [[-34, y, z], [34, y, z], [34, Y, Z], [-34, Y, Z]]; y = Y; z = Z; return { p }; }); };
const tube = (k) => {
  const n = 6, rows = 5, W = 100, turn = Math.max(0.001, k) * 2 * Math.PI, R = W / turn, v = (i, j) => { const q = (clamp(i, 0, n) / n - 0.5) * turn; return [R * Math.sin(q), (j - rows / 2) * 15, R * (Math.cos(q) - 1)]; }, out = [];
  for (let j = 0; j < rows; j++) { const even = j % 2 ? j + 1 : j, odd = j % 2 ? j : j + 1; for (let i = 0; i <= n; i++) { if (i < n) out.push({ p: facingBy([i, even], [i + 1, even], [i + 0.5, odd]) }); out.push({ p: facingBy([i - 0.5, odd], [i + 0.5, odd], [i, even]) }); } }
  function facingBy(...c) { return facing(c.map(([a, b]) => [clamp(a, 0, n), b])).map(([a, b]) => v(a, b)); }
  return out;
};
const tray = (k) => {
  const a = 42, b = 24, h = 20, q = k * 84 * RAD, C = h * Math.cos(q), Z = h * Math.sin(q), out = [{ p: [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]], b: -30 }], f = (...p) => out.push({ p: facing(p.map((v) => [v[0], v[1], v[2]])) });
  for (const s of [1, -1]) { f([-a, s * b, 0], [a, s * b, 0], [a, s * (b + C), Z], [-a, s * (b + C), Z]); f([s * a, -b, 0], [s * a, b, 0], [s * (a + C), b, Z], [s * (a + C), -b, Z]); }
  // A corner is pinched in two and laid inside the long wall.
  for (const s of [1, -1]) for (const t of [1, -1]) { const c = [s * a, t * b, 0], e = [s * mix(a + h, a - h * 0.7, k), t * mix(b + h, b - 5, k), h * ease.out(k)]; const turn = (v) => (s * t > 0 ? v : v.reverse()); out.push({ p: turn([c, [s * (a + C), t * b, Z], e]), b: 1 }, { p: turn([c, e, [s * a, t * (b + C), Z]]), b: 1 }); }
  return out;
};
/** A strip x wide, folded so that its run turns from heading h0 to h1 at (x, y). */
const bend = (x, y, h0, h1, o) => { const d = (a) => [x + 10 * Math.sin(a * RAD), y - 10 * Math.cos(a * RAD)]; return to(...d(h0), ...d(h1), o); };

const items = {
  'paper-crane': mesh('Paper crane', crane, { up: 'accent', tilt: 0, grow: 1.4 }),
  heart: flat('Heart', DIAMOND, [[to(0, -50, 0, 0)], [to(0, 50, 0, -25)], both((s) => to(37.5 * s, 12.5, 0, -25)), [...both((s) => to(12.5 * s, -37.5, 12.5 * s, -27.5, { back: true })), ...both((s) => to(31.25 * s, -18.75, 23.5 * s, -18.75, { back: true }))]], { tilt: 16 }),
  // Pressed in half along the middle, then the wings open again and leave the keel as a dark line.
  'paper-plane': paper('Paper plane', (p) => { const w = 1.1 * seg(p, 0.84, 1); return [...folded(rectOf(33, 45), PLANE, p), ...(w ? [{ p: [[-0.1, -45, 0], [0.1, -45, 0], [w, 45, 0], [-w, 45, 0]], role: 'ink' }] : [])]; }, 3, { spin: 48, tilt: 30 }),
  envelope: flat('Envelope', DIAMOND, [both((s) => to(50 * s, 0, 10 * s, 0)), [to(0, 50, 0, -10)], [to(0, -50, 0, 10)]], { tilt: 16 }),
  pinwheel: mesh('Pinwheel', windmill, { tilt: 18, spin: -17 }),
  shirt: flat('Shirt', rectOf(32, 51), [both((s) => to(32 * s, 0, 0, 0)), both((s) => to(16 * s, -51, 9 * s, -37.5)), both((s) => to(0, 51, 25.9 * s, 38.4, { pick: has(s > 0 ? '0a' : '0b') })), [to(0, 51, 0, -41, { back: true })]]),
  cup: flat('Cup', DIAMOND, [HALF_UP, [to(-50, 0, 20.7, -29.3)], [to(50, 0, -20.7, -29.3)], [to(0, -50, 0, -8.6, { pick: has('0a') }), to(0, -50, 0, -8.6, { back: true, pick: not('0a') })]], { up: 'accent', ...lean }),
  tulip: flat('Tulip', DIAMOND, [HALF_UP, both((s) => to(50 * s, 0, 19.2 * s, -46.2))], lean),
  'miura-fold': mesh('Miura fold', miura, { up: 'accent', spin: 26, tilt: 28 }),
  house: flat('House', rectOf(50, 50), [both((s) => to(50 * s, -50, 0, 0)), [to(0, 50, 0, 34, { back: true })]]),
  whale: flat('Whale', DIAMOND, [both((s) => to(0, -50 * s, -20.7, 0)), [to(-50, 0, -20, 0)], [to(0, 30, 0, -30, { back: true })], [to(50, 0, 30.7, -25.1)]], { up: 'accent', tilt: 14 }),
  cicada: flat('Cicada', DIAMOND, [HALF_UP, both((s) => to(50 * s, 0, 0, -50)), both((s) => to(0, -50, 18 * s, 9.6, { pick: has(s > 0 ? '1a' : '1b') })), [to(0, -50, 0, 0, { pick: (h) => h.includes('0a') && !/1[ab]/.test(h) })], [to(0, -50, 0, -8)], both((s) => to(26 * s, -25, 4 * s, -21.4, { back: true }))], { tilt: 14 }),
  'fortune-teller': paper('Fortune teller', (p) => (p < 2 / 3 ? folded(rectOf(50, 50), TELL, p * 1.5) : teller(ease.sin(p * 3 - 2))), 3, { tilt: 32, spin: -18 }),
  necktie: flat('Necktie', rectOf(19, 52), [both((s) => to(19 * s, 52, 0, 33, { back: true })), both((s) => to(19 * s, -52, -2.6 * s, -49.2, { back: true })), [to(0, -52, 0, -20)], [to(0, -20, 0, -37, { pick: has('2a') })]], { up: 'accent' }),
  'dog-ear': flat('Dog ear', rectOf(37, 47), [[to(37, -47, 7, -17)]], { spin: 8 }),
  hypar: mesh('Hypar', hypar, { up: 'accent', spin: 24, tilt: 42 }),
  cat: flat('Cat', DIAMOND, [HALF_UP, [to(0, -50, 0, 16, { back: true })], both((s) => to(50 * s, 0, 20 * s, -30)), [to(0, 16, 0, -16, { back: true })]], { tilt: 12 }),
  triangle: flat('Triangle', [[-7, -119], [7, -119], [7, 56], [-7, 56]], [[bend(0, 0, 0, 120)], [bend(48.5, 28, 120, 240)], [bend(2, 54.8, 240, 360)]], { grow: 3.4 }),
  'samurai-hat': flat('Samurai hat', DIAMOND, [[to(0, -50, 0, 50)], both((s) => to(50 * s, 0, 0, 50)), both((s) => to(0, 50, 0, 0, { pick: has(s > 0 ? '1a' : '1b') })), both((s) => to(0, 0, 19.5 * s, 7.5, { pick: has(s > 0 ? '2a' : '2b') })), [to(0, 50, 0, 6, { pick: (h) => h.includes('0a') && !/1[ab]/.test(h) })], [to(0, 50, 0, 6, { back: true })]], { ...lean, grow: 2.2 }),
  rocket: flat('Rocket', rectOf(35, 52), [both((s) => to(35 * s, -52, 0, -17)), both((s) => to(35 * s, 0, 0, 0)), both((s) => to(0, 52, 24 * s, 41, { pick: has(s > 0 ? '1a' : '1b') }))], { up: 'accent' }),
  blintz: flat('Blintz', rectOf(50, 50), [BLINTZ.map(([x, y]) => to(50 * x, 50 * y, 0, 0, { turn: 138 }))], { spin: -17, tilt: 34 }),
  'ice-cream': flat('Ice cream', DIAMOND, [both((s) => to(50 * s, 0, 0, -20.7)), [to(0, -50, 0, -20, { back: true })], both((s) => to(29.3 * s, -20.7, 15 * s, -15, { back: true }))], { tilt: 12 }),
  dog: flat('Dog', DIAMOND, [[to(0, -50, 0, 50)], both((s) => to(50 * s, 0, 38 * s, 28)), [to(0, 50, 0, 20, { pick: has('0a') })]], { tilt: 14 }),
  'fan-fold': mesh('Fan fold', fan, { tilt: 24 }),
  'photo-frame': flat('Photo frame', DIAMOND, [[to(0, -50, 0, 0), to(50, 0, 0, 0), to(0, 50, 0, 0), to(-50, 0, 0, 0)], [to(0, 0, 0, -25, { pick: has('0a') }), to(0, 0, 25, 0, { pick: has('0b') }), to(0, 0, 0, 25, { pick: has('0c') }), to(0, 0, -25, 0, { pick: has('0d') })]], { tilt: 10, grow: 2 }),
  'spiral-fold': mesh('Spiral fold', spiral, { up: 'accent', grow: 3 }),
  sailboat: flat('Sailboat', DIAMOND, [[to(0, 50, 0, -40)], [to(0, 5, 0, -25)]], { tilt: 12 }),
  'check-mark': flat('Check mark', rectOf(7, 50), [[bend(0, 18, 180, 90)]], { spin: -42, hits: [[0.2, 'slide'], [0.43, 'check'], [OPEN[0], 'whoosh']] }),
  'star-base': mesh('Star base', starred(42, [42, 0], [15, 9], 27), { up: 'accent', spin: -14, tilt: 26 }),
  'paper-hat': flat('Paper hat', rectOf(38, 54), [[to(0, -54, 0, 54, { back: true })], both((s) => to(38 * s, 0, 0, 38)), [to(0, 54, 0, 22, { pick: not('0a') }), to(0, 54, 0, 22, { back: true, pick: has('0a') })]], { grow: 1.9 }),
  'half-fold': flat('Half fold', rectOf(52, 32), [[to(52, 0, -52, 0, { turn: 116 })]], { spin: -13, tilt: 36 }),
  'baking-tray': mesh('Baking tray', tray, { up: 'accent', spin: 20, tilt: 42 }),
  lightning: flat('Lightning', rectOf(8, 56), [[bend(0, -18, 180, 52)], [bend(23.6, -36.4, 52, 180, { back: true, pick: has('0a') })]], { spin: 28 }),
  'diamond-tube': mesh('Diamond tube', tube, { spin: -24, tilt: 42 }),
  accordion: mesh('Accordion', accordion, { up: 'accent', grow: 3 }),
  stairs: mesh('Stairs', stairs, { up: 'accent', spin: 30, tilt: 30 }),
};

export default { name: 'folds', title: 'Paper folds', box: [167, 110], items };
