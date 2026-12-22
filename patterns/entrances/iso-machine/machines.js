// Three machines seen from the corner, as lists of solids for an instant of their cycle. Pure: no DOM, no clock.
// Axes: x runs down to the right, y down to the left, z up. A solid is a box { at: [x, y, z], size: [w, d, h] }, a
// standing cylinder { at: centre of its foot, r, h } or a wheel that faces left { at: [x, y, z] its back's
// centre, r, deep, turn }. `part` is what a film names: feed, work, drive, out; '' is the frame that holds them.
export const MACHINES = ['press', 'sorter', 'coffee'];
export const PARTS = ['feed', 'work', 'drive', 'out'];

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const k = clamp(x); return k * k * k * (k * (6 * k - 15) + 10); };
const span = (c, a, b) => smooth((c - a) / (b - a));
const box = (part, at, size, o) => ({ kind: 'box', part, at, size, ...o });
const rod = (part, at, r, h, o) => ({ kind: 'rod', part, at, r, h, ...o });
const wheel = (part, at, r, deep, turn) => ({ kind: 'wheel', part, at, r, deep, turn });

/** The belt of the press and the sorter: things stand `gap` apart and step on by one gap in the first 45 % of a cycle. */
const STEP = 3;
const stepped = (n, c) => n + span(c, 0, 0.45);

function press(n, c) {
  const down = span(c, 0.5, 0.6) - span(c, 0.7, 0.9), z = 4.5 - 2.15 * down, out = [];
  out.push(box('', [-0.6, -1.8, 0], [14.2, 6.4, 0.5], { base: true }));
  for (const x of [0.4, 3.4, 8, 11.2]) out.push(box(x < 6 ? 'feed' : 'out', [x, 1, 0.5], [0.5, 2, 1.1]));
  out.push(box('feed', [0, 0.8, 1.6], [4.6, 2.4, 0.4]), box('work', [4.7, 0.6, 0.5], [2.6, 2.8, 1.5]), box('out', [7.4, 0.8, 1.6], [5, 2.4, 0.4]));
  out.push(box('', [4.7, -1.6, 0.5], [2.6, 1.6, 6.3]), box('', [4.5, -1.6, 6.8], [3, 5, 1.5]));
  out.push(rod('work', [6, 2, z + 0.7], 0.42, 6.8 - z - 0.7), box('work', [5.1, 1.1, z], [1.8, 1.8, 0.7]));
  out.push(wheel('drive', [6, 3.4, 7.55], 1.5, 0.45, n + c));
  const s = stepped(n, c);
  for (let k = Math.floor(s) - 4; k <= Math.floor(s) + 1; k++) {   // blank k stands under the die when s - k = 2
    const at = (s - k) * STEP; if (at < 0.7 || at > 11.7) continue;
    const under = Math.abs(at - 6) < 0.06, struck = at > 6.05 || (under && (c >= 0.6 || c < 0.3)), h = struck ? 0.45 : 1.05 - (under ? 0.6 * span(c, 0.56, 0.6) : 0);
    out.push(box('thing', [at - 0.7, 1.3, 2], [1.4, 1.4, h], { item: true }));
    if (struck) out.push(rod('thing', [at, 2, 2 + h], 0.4, 0.22, { item: true }));
  }
  return out;
}

function sorter(n, c) {
  const out = [], push = span(c, 0.52, 0.68) - span(c, 0.74, 0.92), s = stepped(n, c);
  out.push(box('', [-0.6, -2.6, 0], [15.2, 10.2, 0.5], { base: true }));
  for (const x of [0.4, 4, 8.6]) out.push(box(x < 5 ? 'feed' : '', [x, 1, 0.5], [0.5, 2, 1.9]));
  out.push(box('feed', [0, 0.8, 2.4], [4.7, 2.4, 0.4]), box('', [4.7, 0.8, 2.4], [4.6, 2.4, 0.4]));
  const arm = n % 2 === 0 ? push * 2.5 : 0;   // every second thing is a round one, and the gate pushes it off
  out.push(box('work', [5.2, -2.3, 0.5], [1.6, 1.4, 3.2]), box('work', [5.75, -0.9, 3.1], [0.5, 0.8 + arm, 0.45]), box('work', [5.1, -0.1 + arm, 2.85], [1.8, 0.35, 1.2]));
  out.push(box('', [4.6, -0.6, 0.5], [0.35, 0.35, 5]), box('', [4.6, -0.6, 5.5], [0.35, 3, 0.35]), rod('work', [4.78, 1.95, 4.9], 0.42, 0.6));
  out.push(wheel('drive', [1.6, 3.2, 1.7], 1.05, 0.5, (n + span(c, 0, 0.45)) * 1.5));
  const bin = (x, y, part) => { out.push(box(part, [x, y, 0.5], [2.9, 0.22, 1.7]), box(part, [x, y + 0.22, 0.5], [0.22, 2.46, 1.7]), box(part, [x + 0.22, y + 0.22, 0.5], [2.46, 2.46, 0.2]), box(part, [x + 2.68, y + 0.22, 0.5], [0.22, 2.46, 1.7]), box(part, [x, y + 2.68, 0.5], [2.9, 0.22, 1.7])); };
  bin(4.55, 4.3, 'out'); bin(10.6, 0.55, 'out');
  for (let k = Math.floor(s) - 7; k <= Math.floor(s) + 1; k++) {   // in its bin a thing lies until the next one covers it
    const i = s - k, at = i * STEP, round = k % 2 !== 0; if (at < 0.7) continue;
    let x = at, y = 2, z = 2.8;
    if (round && at >= 5.99) { const here = i < 2.5 && c >= 0.3; if (i > 4.001 || (i > 3.999 && (c > 0.72 || c < 0.3))) continue; x = 6; y = 2 + 3.75 * (here ? span(c, 0.52, 0.68) : 1); z = 2.8 - 2.05 * (here ? span(c, 0.6, 0.74) : 1); }
    if (!round && at > 9) { const q = clamp((at - 9) / STEP); x = 9 + 3.05 * q; z = 2.8 - 2.05 * smooth((q - 0.45) / 0.55); if (i > 5.95) continue; }
    out.push(round ? rod('thing', [x, y, z], 0.66, 1.1, { item: true }) : box('thing', [x - 0.6, y - 0.6, z], [1.2, 1.2, 1.1], { item: true }));
  }
  return out;
}

function coffee(n, c) {
  const out = [], cup = 10.6 - 4.3 * (span(c, 0.02, 0.24) - span(c, 0.8, 1)), fill = clamp((c - 0.3) / 0.42), pours = c > 0.28 && c < 0.74;
  out.push(box('', [-0.6, -0.8, 0], [13.2, 6.2, 0.5], { base: true }), box('', [0, 0, 0.5], [4, 4.6, 7.2]), box('', [4, 1, 6.2], [3.7, 2.6, 1.5]));
  out.push(box('out', [4.4, 1.2, 0.5], [7.8, 2.2, 0.45]));
  out.push(rod('feed', [2, 2.3, 7.7], 0.95, 0.5), rod('feed', [2, 2.3, 8.2], 1.75, 2.1));
  for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.36 * Math.sqrt(i); out.push(rod('thing', [2 + Math.cos(a) * r, 2.3 + Math.sin(a) * r, 10.3 + 0.12 * Math.abs(Math.sin((n + c) * 2 * Math.PI * 3 + i)) * (c > 0.2 && c < 0.75 ? 1 : 0)], 0.27, 0.22, { item: true })); }
  out.push(rod('work', [6.3, 2.3, 5.4], 0.95, 0.8), rod('work', [6.3, 2.3, 4.5], 0.32, 0.9));
  const top = 0.95 + 0.25 + 1.35 * fill;
  if (pours) out.push(rod('thing', [6.3, 2.3, top], 0.12, 4.5 - top, { item: true }));
  out.push(rod('out', [cup, 2.3, 0.95], 0.95, 1.8, { hollow: fill * (c > 0.28 ? 1 : 0) }), box('out', [cup + 0.95, 2.15, 1.35], [0.5, 0.3, 0.9]));
  out.push(wheel('drive', [2, 4.6, 4.2], 1.35, 0.45, (n + c) * 2));
  out.push(box('', [1.1, 4.6, 6.2], [1.8, 0.12, 0.7]));
  return out;
}

/** The solids of a machine at cycle `t` (a whole number is the start of a cycle), in the order they are drawn. */
export function solidsAt(kind, t) {
  const n = Math.floor(t + 1e-9), c = clamp(t - n);
  return ordered((kind === 'sorter' ? sorter : kind === 'coffee' ? coffee : press)(n, c));
}

/** The box a solid fills: [min, max]. */
export function boundsOf(s) {
  const [x, y, z] = s.at;
  if (s.kind === 'box') return [[x, y, z], [x + s.size[0], y + s.size[1], z + s.size[2]]];
  if (s.kind === 'rod') return [[x - s.r, y - s.r, z], [x + s.r, y + s.r, z + s.h]];
  return [[x - s.r, y, z - s.r], [x + s.r, y + s.deep, z + s.r]];
}

/** Back to front: a solid that ends where another begins, on any axis, is behind it. */
export function ordered(list) {
  const b = list.map(boundsOf), E = 1e-3, n = list.length, done = Array(n).fill(0), out = [];
  const ends = (i, j) => [0, 1, 2].some((a) => b[i][1][a] <= b[j][0][a] + E);   // when each ends where the other begins, they never meet in the picture
  const behind = (i, j) => ends(i, j) && !ends(j, i);
  const visit = (i) => { if (done[i]) return; done[i] = 1; for (let j = 0; j < n; j++) if (!done[j] && behind(j, i)) visit(j); out.push(list[i]); };
  for (let i = 0; i < n; i++) visit(i);
  return out;
}

const C = Math.cos(Math.PI / 6), S = 0.5;
export const project = ([x, y, z]) => [(x - y) * C, (x + y) * S - z];

/** The faces of a solid, back to front, as { shade: 'top'|'left'|'right'|'dark', pts } on the flat. */
export function facesOf(s) {
  const P = (list) => list.map(project), [x, y, z] = s.at;
  if (s.kind === 'box') {
    const [w, d, h] = s.size, X = x + w, Y = y + d, Z = z + h;
    return [{ shade: 'left', pts: P([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]]) }, { shade: 'right', pts: P([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]]) }, { shade: 'top', pts: P([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]) }];
  }
  const arc = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n)), q = Math.PI / 4;
  if (s.kind === 'rod') {
    const at = (Z, r = s.r) => (a) => [x + r * Math.cos(a), y + r * Math.sin(a), Z], Z = z + s.h;
    const faces = [{ shade: 'left', pts: P([...arc(3 * q, q, 12, at(z)), ...arc(q, 3 * q, 12, at(Z))]) }, { shade: 'right', pts: P([...arc(q, -q, 12, at(z)), ...arc(-q, q, 12, at(Z))]) }, { shade: 'top', pts: P(arc(0, 2 * Math.PI, 40, at(Z))) }];
    if (s.hollow != null) { faces.push({ shade: 'dark', pts: P(arc(0, 2 * Math.PI, 40, at(Z, s.r * 0.8))) }); if (s.hollow > 0) faces.push({ shade: 'liquid', pts: P(arc(0, 2 * Math.PI, 40, at(Z, s.r * (0.3 + 0.5 * s.hollow)))) }); }
    return faces;
  }
  const at = (Y, r = s.r, cx = 0, cz = 0) => (a) => [x + cx + r * Math.cos(a), Y, z + cz + r * Math.sin(a)], Y = y + s.deep, turn = -s.turn * 2 * Math.PI;
  const faces = [{ shade: 'right', pts: P([...arc(-q, 3 * q, 24, at(Y)), ...arc(3 * q, -q, 24, at(y))]) }, { shade: 'left', pts: P(arc(0, 2 * Math.PI, 48, at(Y))) }];
  for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 2; faces.push({ shade: i ? 'dark' : 'top', pts: P(arc(0, 2 * Math.PI, 20, at(Y, s.r * 0.22, Math.cos(a) * s.r * 0.58, Math.sin(a) * s.r * 0.58))) }); }
  return faces;
}

/** The flat box [x0, y0, x1, y1] round the solids of one part ('' for all of them), over a whole cycle. */
export function frameOf(kind, part = '') {
  let r = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of part ? [0, 0.6] : [0, 0.25, 0.5, 0.75]) for (const s of solidsAt(kind, c)) { if (part && s.part !== part) continue; for (const f of facesOf(s)) for (const [x, y] of f.pts) r = [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)]; }
  return r;
}
