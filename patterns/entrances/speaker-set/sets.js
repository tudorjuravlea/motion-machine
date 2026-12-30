// The sets a cut-out speaker stands in, as lists of shapes in px for a frame of W by H. A shape is
// { d, fill, stroke, w, from, at, op, paper, dash }: an SVG path, its brand role, how far away it starts ([dx, dy] in
// px), `at: 'head'` when its own zero is the middle of the speaker's face, `paper` when it throws a small shadow.
// `counter` is whichever of ink and canvas
// stands furthest from the accent's own ink, so a word in that ink reads on the accent and beside it. One unit is a hundredth of the frame's short side. Pure: Node runs it as the browser does.
import { random } from '../../../runtime/kit/random.js';

export const KINDS = ['blocks', 'hills', 'sheet', 'print', 'studio', 'ribbon', 'dial'];
export const VARIANTS = 4;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r1 = (x) => Math.round(x * 10) / 10;

/** The share of the way piece i of n has come at progress q: each starts a little after the one before it. */
export function arriveAt(q, i, n) {
  if (q >= 1) return 1;
  const lag = n > 1 ? 0.45 / (n - 1) : 0;
  return clamp01((q - i * lag) / 0.55);
}

const poly = (pts) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;
const line = (pts) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}`;
const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const oval = (cx, cy, rx, ry = rx) => `M${r1(cx - rx)} ${r1(cy)}a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(rx * 2)} 0a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(-rx * 2)} 0Z`;
const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
const arc = (r, a, b, n = 48) => Array.from({ length: n + 1 }, (_, i) => polar(a + ((b - a) * i) / n, r));

/** A box whose four edges are torn: small seeded steps along each side. */
function torn(x, y, w, h, u, seed) {
  const rnd = random(seed), step = 2.4 * u, out = [];
  const side = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step)), nx = (y1 - y0) / len, ny = -(x1 - x0) / len;
    for (let i = 0; i < n; i++) { const k = i / n, j = (rnd() - 0.5) * 1.1 * u; out.push([x0 + (x1 - x0) * k + nx * j, y0 + (y1 - y0) * k + ny * j]); }
  };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
  return poly(out);
}
const tape = (x, y, u, a) => { const c = Math.cos(a), s = Math.sin(a), l = 7 * u, t = 2.2 * u; return poly([[-l, -t], [l, -t], [l, t], [-l, t]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c])); };

export function setOf(kind, variant, place, W, H) {
  const u = Math.min(W, H) / 100, v = Math.min(VARIANTS, Math.max(1, Math.round(Number(variant) || 1))), wide = W >= H, out = [];
  const R = Math.hypot(W, H) * 1.05;   // reaches every corner from anywhere in the frame
  const add = (d, o = {}) => out.push({ d, fill: 'none', from: [0, 0], ...o });
  const front = place === 'front';

  if (kind === 'blocks') {   // flat blocks on the frame's own halves and thirds
    if (front) return out;
    add(rect(0, 0, W, H), { fill: 'counter' });
    if (v === 1) add(rect(0, 0, W / 2, H), { fill: 'accent', from: [-W / 2, 0] });
    if (v === 2) add(oval(0, 0, 36 * u), { fill: 'accent', at: 'head', from: [W * 0.7, 0] });
    if (v === 3) add(rect(W / 2, 0, W / 2, H), { fill: 'accent', from: [0, -H] });
    if (v === 4) add(`${rect(0, 0, W, H)}${poly([[8 * u, 10 * u], [8 * u, H], [W - 8 * u, H], [W - 8 * u, 10 * u]])}`, { fill: 'accent', from: [0, -H] });
  }

  if (kind === 'hills') {   // layered paper: a far hill, a near hill, a thing in the sky, a hill in front
    if (front) { const y = H * (wide ? 0.83 : 0.82); add(`M${-W * 0.1} ${H * 1.1}V${r1(y + 6 * u)}Q${r1(W / 2)} ${r1(y - 12 * u)} ${r1(W * 1.1)} ${r1(y + 6 * u)}V${H * 1.1}Z`, { fill: 'surface', from: [0, H * 0.3], paper: true }); return out; }
    add(rect(0, 0, W, H), { fill: v === 3 ? 'hush' : 'soft' });
    if (v === 1) add(oval(W * 0.8, H * (wide ? 0.2 : 0.11), 10 * u), { fill: 'accent', from: [0, H * 0.3], paper: true });
    if (v === 2) {   // a shop's awning
      const n = 7, w = W / n, h = (wide ? 11 : 15) * u;
      for (let i = 0; i < n; i++) add(`M${r1(i * w)} ${-5 * u}V${r1(h)}a${r1(w / 2)} ${r1(w / 2)} 0 0 0 ${r1(w)} 0V${-5 * u}Z`, { fill: i % 2 ? 'surface' : 'accent', from: [0, -40 * u], paper: true });
    }
    if (v === 3) for (const [x, y, k, f] of [[0.18, 0.15, 0.8, 'canvas'], [0.84, 0.13, 0.75, 'canvas'], [0.52, 0.09, 1, 'surface']]) {
      const cx = W * x, cy = H * (wide ? y * 1.4 : y), s = 13 * u * k;
      add(`M${r1(cx - 1.6 * s)} ${r1(cy + 0.7 * s)}a${r1(0.7 * s)} ${r1(0.7 * s)} 0 0 1 ${r1(0.5 * s)} ${r1(-1.2 * s)}a${r1(0.9 * s)} ${r1(0.9 * s)} 0 0 1 ${r1(1.7 * s)} ${r1(-0.1 * s)}a${r1(0.7 * s)} ${r1(0.7 * s)} 0 0 1 ${r1(0.9 * s)} ${r1(1.3 * s)}Z`, { fill: f, from: [(x < 0.5 ? -1 : 1) * W * 0.5, 0], paper: true });
    }
    const hill = (y, rise, fill, dx) => add(`M${r1(-W * 0.2)} ${r1(H * 1.1)}V${r1(H * y)}Q${r1(W * (0.5 + dx))} ${r1(H * y - rise * u)} ${r1(W * 1.2)} ${r1(H * y)}V${r1(H * 1.1)}Z`, { fill, from: [0, H * 0.5], paper: true });
    hill(0.5, 38, v === 3 ? 'soft' : 'canvas', -0.12); hill(0.64, 30, v === 2 || v === 4 ? 'surface' : 'accent', 0.16);
    if (v === 4) { const s = 50 * u; add(`M0 ${r1(s * 0.95)}C${r1(-s * 1.5)} ${r1(-s * 0.1)} ${r1(-s * 0.9)} ${r1(-s * 1.15)} 0 ${r1(-s * 0.5)}C${r1(s * 0.9)} ${r1(-s * 1.15)} ${r1(s * 1.5)} ${r1(-s * 0.1)} 0 ${r1(s * 0.95)}Z`, { fill: 'accent', at: 'head', from: [0, -H * 0.6], paper: true }); }
  }

  if (kind === 'sheet') {   // a torn sheet taped on the page, a dot of paper, strips at the foot
    const m = 5 * u, foot = H * (wide ? 0.8 : 0.79);
    if (front) {
      add(torn(-3 * u, foot, W + 6 * u, 6.5 * u, u, 31), { fill: 'accent', from: [W, 0], paper: true });
      add(torn(-3 * u, foot + 5.6 * u, W + 6 * u, H, u, 32), { fill: 'surface', from: [-W, 0], paper: true });
      return out;
    }
    const low = v === 2 || v === 4, top = low ? H * (wide ? 0.3 : 0.27) : H * (wide ? 0.05 : 0.08);
    const fill = ['soft', 'hush', 'accent', 'surface'][v - 1];
    add(torn(m, top, W - 2 * m, H, u, 20 + v), { fill, from: [0, H], paper: true });
    if (!low) add(oval(W * (v === 1 ? 0.16 : 0.84), H * 0.38, 7 * u), { fill: v === 1 ? 'accent' : 'surface', from: [0, H * 0.5], paper: true });
    add(tape(m + 2 * u, top + 2 * u, u, -0.7), { fill: 'surface', op: 0.8 }); add(tape(W - m - 2 * u, top + 2 * u, u, 0.7), { fill: 'surface', op: 0.8 });
  }

  if (kind === 'print') {   // one printed pattern over the whole frame
    if (front) return out;
    add(rect(0, 0, W, H), { fill: 'counter' });
    if (v === 1) for (let r = 12 * u, i = 0; r < R; r += 11 * u, i++) if (i % 2) add(oval(0, 0, r), { stroke: 'accent', w: 11 * u, at: 'head' });
    if (v === 2) { const n = 18, d = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return poly([[0, 0], polar(a, R), polar(a + Math.PI / n, R)]); }).join(''); add(d, { fill: 'accent', at: 'head' }); }
    if (v === 3) { const w = 13 * u, d = []; for (let x = -H; x < W + H; x += w * 2) d.push(poly([[x, H], [x + w, H], [x + w + H, 0], [x + H, 0]])); add(d.join(''), { fill: 'accent', from: [-W * 0.4, 0] }); }
    if (v === 4) { const s = 6 * u, d = []; for (let j = 0; j * s < H + s; j++) for (let i = 0; i * s < W + s; i++) { const r = 2.3 * u * (1 - 0.62 * ((j * s) / H)); d.push(oval(i * s + (j % 2 ? s / 2 : 0), j * s, r)); } add(d.join(''), { fill: 'accent' }); }
  }

  if (kind === 'studio') {   // a lit wall behind the speaker (the wall's glow is the pattern's CSS), one thing on it
    if (front) return out;
    add(rect(0, 0, W, H), { fill: 'accent', glow: true });
    const x = 38 * u, y = 46 * u, c = 9 * u;
    if (v === 2) { add(`M${-x + c} ${-y}H${x - c}q${c} 0 ${c} ${c}V${R}H${-x}V${-y + c}q0 ${-c} ${c} ${-c}Z`, { fill: 'canvas', op: 0.45, at: 'head', from: [0, H * 0.3] }); add(`M${-x + c} ${-y}H${x - c}q${c} 0 ${c} ${c}V${R}M${-x + c} ${-y}q${-c} 0 ${-c} ${c}V${R}`, { stroke: 'ink', w: 0.7 * u, at: 'head', from: [0, H * 0.3] }); add(`M${-6 * u} ${-y + 4 * u}H${6 * u}`, { stroke: 'ink', w: 2.2 * u, at: 'head', from: [0, H * 0.3] }); }
    if (v === 3) { const p = [[-0.02, 0.2], [0.12, 0.16], [0.24, 0.27], [0.38, 0.23], [0.56, 0.38], [0.7, 0.34], [0.86, 0.52], [1.02, 0.58]].map(([a, b]) => [a * W, b * H]); add(line(p), { stroke: 'ink', w: 0.9 * u, draw: true }); }
    if (v === 4) for (const r of [34, 44, 54]) add(oval(0, 0, r * u), { stroke: 'ink', w: 0.35 * u, at: 'head', op: 0.7 - (r - 34) / 50 });
  }

  if (kind === 'ribbon') {   // upright ribs of light, and a band of light that runs round the speaker
    const band = (d, extra = {}) => { add(d, { stroke: 'accent', w: 5.5 * u, op: 0.55, draw: true, lit: true, ...extra }); add(d, { stroke: 'ink', w: 0.8 * u, draw: true, ...extra }); };
    const rx = 47 * u, ry = 11 * u, cy = 34 * u, a = { at: 'head' };
    if (front) { if (v === 1) band(`M${-rx} ${cy}a${rx} ${ry} 0 0 0 ${r1(rx * 0.22)} ${r1(ry * 0.72)}M${r1(rx * 0.78)} ${r1(cy + ry * 0.72)}a${rx} ${ry} 0 0 0 ${r1(rx * 0.22)} ${r1(-ry * 0.72)}`, a); return out; }
    const n = Math.ceil(W / (5 * u)); for (let i = 0; i < n; i++) add(rect(i * 5 * u, 0, 4.4 * u, H * 0.8), { fill: 'accent', rib: true, op: r1(10 * Math.max(0.06, 0.62 * Math.exp(-(((i + 0.5) / n - 0.5) ** 2) / 0.05))) / 10 });
    if (v === 1) band(`M${-rx} ${cy}a${rx} ${ry} 0 0 1 ${rx * 2} 0`, a);
    if (v === 2) band(`M${-W} ${10 * u}C${-40 * u} ${46 * u} ${-20 * u} ${-30 * u} 0 ${-26 * u}S${40 * u} ${40 * u} ${W} ${-18 * u}`, a);
    if (v === 3) for (const k of [1, 1.35, 1.7]) add(oval(0, 0, 32 * u * k, 25 * u * k), { stroke: 'ink', w: 0.3 * u, op: 0.8 / k, ...a });
    if (v === 4) band(`M${-W} ${-30 * u}C${-30 * u} ${-44 * u} ${-34 * u} ${20 * u} ${-44 * u} ${W}M${W} ${-34 * u}C${30 * u} ${-44 * u} ${34 * u} ${24 * u} ${44 * u} ${W}`, a);
  }

  if (kind === 'dial') {   // one fine instrument drawn round the head
    if (front) return out;
    const a = { at: 'head' }, ticks = (r, n, from, to, len) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n, k = i % 5 ? 0.5 : 1; return line([polar(t, r), polar(t, r + len * k)]); }).join('');
    if (v === 1) { const r = 47 * u; add(line(arc(r, -1.05, 1.05)), { stroke: 'hush', w: 1.2 * u, ...a }); add(line(arc(r, -1.05, 0.62)), { stroke: 'accent', w: 1.2 * u, draw: true, ...a }); add(ticks(r + 2.4 * u, 20, -1.05, 1.05, 2.4 * u), { stroke: 'ink', w: 0.3 * u, op: 0.6, ...a }); }
    if (v === 2) { const r = 45 * u; add(line(arc(r, -2.2, 2.2, 80)), { stroke: 'accent', w: 0.6 * u, draw: true, ...a }); add(ticks(r + 1.6 * u, 60, -2.2, 2.2, 2 * u), { stroke: 'ink', w: 0.25 * u, op: 0.6, ...a }); add(poly([[0, 0], ...arc(r, 0.35, 0.95, 12)]), { fill: 'accent', op: 0.28, ...a }); }
    if (v === 3) { const r = 46 * u, d = []; for (let i = -4; i <= 4; i++) { const la = (i / 9) * Math.PI, c = Math.cos(la), n = Math.round(22 * c); for (let k = 0; k <= n; k++) { const lo = -Math.PI / 2 + (Math.PI * k) / n; d.push(oval(Math.sin(lo) * c * r, Math.sin(la) * r * 0.98, 0.42 * u)); } } add(d.join(''), { fill: 'ink', op: 0.8, ...a }); add(oval(0, 0, r), { stroke: 'accent', w: 0.35 * u, ...a }); }
    if (v === 4) for (const [k, ph, s, o] of [[5, 0, 'accent', 1], [8, 1.4, 'ink', 0.5], [3.4, 2.6, 'ink', 0.35]]) add(line(Array.from({ length: 97 }, (_, i) => { const x = -W + (2 * W * i) / 96; return [x, Math.sin(x / (9 * u) + ph) * k * u * Math.exp(-((x / (46 * u)) ** 2)) - 10 * u]; })), { stroke: s, w: 0.6 * u, op: o, draw: true, ...a });
  }
  return out;
}
