// transitions/tear-sheets: the sheets lying on the table are ripped apart and thrown off it, and the
// table stays whole. The incoming scene is drawn as itself from the first frame (its table is the same
// table), and over it every sheet of the outgoing scene, an element its layout marks `data-sheet`, is
// drawn as two or four pieces of one copy, each clipped by the same ragged line. The rip runs from one
// end of that line to the other, so the pieces open like a hinge, then they fly off the frame. A torn
// edge shows the paper's bare fibre (the lighter of ink and canvas) and each piece keeps a hard shadow.
// The copies are marked data-mm-overlay, so the kit removes them on every seek. The raggedness is an
// integer hash of the point and the `seed`: any seek draws the same rip, and at the end nothing is left.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r1 = (x) => Math.round(x * 10) / 10;
const POINTS = 22;     // points along a torn edge
const RIP = 0.42;      // the share of the cut in which the paper rips; then the pieces fly

const params = {
  rip: { type: 'enum(down|across|corner|quarters)', default: 'down', meaning: 'how each sheet is ripped: in two from top to bottom, in two from side to side, in two on a slant, or in four' },
  rough: { type: 'number', default: 1, meaning: 'how ragged the torn edge is, 0.3 to 2' },
  rim: { type: 'number', default: 1, meaning: 'how wide the bare fibre along the edge is, 0 (none) to 2' },
  seed: { type: 'number', default: 1, meaning: 'another number rips another edge' },
};

// A hash of two integers to [-1, 1).
function jag(a, b) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 2147483648 - 1;
}

const LEAN = { down: 84, across: 4, corner: 58, quarters: 86 };   // degrees of the (first) torn line from level

/**
 * The pieces a w by h sheet is ripped into, in the sheet's own pixels. Each is { edge, far, out, hinge }:
 * `edge` the ragged line it was torn along, `far` the points that close it round the rest of the sheet,
 * `out` the unit vector it is pulled along, `hinge` the end of the line that opens last.
 */
export function pieces(w, h, { rip = 'down', rough = 1, seed = 1 } = {}) {
  const cx = w / 2, cy = h / 2, big = Math.hypot(w, h) * 1.5, amp = Math.min(w, h, 260) * 0.05 * rough;
  const s = Math.round(seed) * 101;
  const line = (deg, k) => {
    const a = ((deg + jag(k, s) * 4) * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    // long enough to leave the sheet at both ends, and no longer, so the rip runs along the paper
    const L = Math.min(Math.abs(d[0]) > 1e-6 ? w / 2 / Math.abs(d[0]) : Infinity, Math.abs(d[1]) > 1e-6 ? h / 2 / Math.abs(d[1]) : Infinity) + amp * 2 + 24;
    const at = (i) => { const t = (i / POINTS) * 2 - 1, j = i === POINTS / 2 ? 0 : amp * (0.6 * jag(i, s + k) + 0.4 * jag(i >> 2, s + k + 9)); return [cx + d[0] * t * L + n[0] * j, cy + d[1] * t * L + n[1] * j]; };
    return { d, n, pts: Array.from({ length: POINTS + 1 }, (_, i) => at(i)) };
  };
  const one = line(LEAN[rip] ?? LEAN.down, 1);
  const push = (p, v) => [p[0] + v[0] * big, p[1] + v[1] * big];
  if (rip !== 'quarters') {
    return [1, -1].map((side) => {
      const out = [one.n[0] * side, one.n[1] * side], first = one.pts[0], last = one.pts[POINTS];
      const back = [-one.d[0], -one.d[1]];
      return { edge: one.pts, far: [push(last, one.d), push(push(last, one.d), out), push(push(first, back), out), push(first, back)], out, hinge: last };
    });
  }
  const two = line(LEAN[rip] - 88, 2), mid = POINTS / 2;
  const arm = (l, dir) => (dir > 0 ? l.pts.slice(mid) : l.pts.slice(0, mid + 1).reverse());   // from the centre outwards
  return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => {
    const a = [one.d[0] * u, one.d[1] * u], b = [two.d[0] * v, two.d[1] * v];
    const pa = arm(one, u), pb = arm(two, v), o = [a[0] + b[0], a[1] + b[1]], m = Math.hypot(...o) || 1;
    return { edge: [...pa.slice().reverse(), ...pb.slice(1)], far: [push(pb.at(-1), b), push(push([cx, cy], a), b), push(pa.at(-1), a)], out: [o[0] / m, o[1] / m], hinge: pa.at(-1) };
  });
}

/** How far a piece of a w by h sheet is thrown so it leaves a W by H frame, also when it goes up against its own fall. */
export const clearOf = (W, H, w, h) => Math.max(W, H) * 1.5 + Math.hypot(w, h) * 1.5;

/** Where a piece is at x (0..1 of the cut): { dx, dy, turn } in px and degrees, `clear` from clearOf. */
export function flight(x, piece, { gap, clear, spin }) {
  const open = clamp01(x / RIP), k = clamp01((x - RIP) / (1 - RIP)), go = k * k * 0.75 + k * 0.25;
  const along = gap * open + clear * go;
  return { dx: piece.out[0] * along, dy: piece.out[1] * along + clear * 0.3 * k * k, turn: spin * (open * 2.2 + go * 16) };
}

const lum = (hex) => {
  const m = /^#([0-9a-f]{6})/i.exec(String(hex ?? ''));
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
};
const poly = (pts) => `polygon(${pts.map(([x, y]) => `${r1(x)}px ${r1(y)}px`).join(', ')})`;
const strip = (edge, out, width) => [...edge, ...edge.slice().reverse().map(([x, y], i) => { const d = width * (1 + 0.45 * jag(i, 77)); return [x - out[0] * d, y - out[1] * d]; })];

// an element's place in `root`, from layout offsets: a move or an entrance does not feed back into it
function placeOf(el, root) {
  let x = 0, y = 0;
  for (let n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export default {
  name: 'tear-sheets',
  group: 'transitions',
  dur: 'slow',
  params,
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    if (p >= 1 || !from || !to.parentNode) return;
    const x = ctx.d > 0 && Number.isFinite(ctx.u) ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const prm = ctx.params ?? {}, num = (k, lo, hi) => Math.min(hi, Math.max(lo, Number(prm[k] ?? params[k].default)));
    const opt = { rip: prm.rip ?? 'down', rough: num('rough', 0.3, 2) || 1, seed: Number(prm.seed ?? 1) || 1 };
    const lay = () => {
      const doc = to.ownerDocument, view = doc.defaultView ?? globalThis;
      const sheets = [...from.querySelectorAll('[data-sheet]')].filter((el) => el.offsetWidth && !el.hasAttribute('data-empty') && el.style.visibility !== 'hidden' && el.style.opacity !== '0');
      if (!sheets.length) return;
      const camera = sheets[0].closest('.mm-camera') ?? from;
      let root = sheets[0];
      while (root.parentElement && root.parentElement !== camera) root = root.parentElement;
      const W = to.offsetWidth || 1, H = to.offsetHeight || 1, unit = Math.min(W, H);
      const cs = view.getComputedStyle(from), role = (r) => cs.getPropertyValue(`--mm-color-${r}`).trim();
      const light = lum(role('ink')) > lum(role('canvas')) ? 'ink' : 'canvas', dark = light === 'ink' ? 'canvas' : 'ink';
      const rim = num('rim', 0, 2) * unit * 0.011;
      const box = (className, style) => { const n = doc.createElement('div'); if (className) n.className = className; Object.assign(n.style, { position: 'absolute', ...style }); return n; };
      // the section and the layout's root again, empty: the sheets keep every style they had, and no table comes with them
      const shell = from.cloneNode(false), table = root === sheets[0] ? box('', { inset: '0' }) : root.cloneNode(false);
      shell.removeAttribute('data-scene');
      shell.setAttribute('data-mm-overlay', '');
      shell.setAttribute('aria-hidden', 'true');
      Object.assign(shell.style, { background: 'none', opacity: '', visibility: '', clipPath: '', pointerEvents: 'none' });
      table.setAttribute('data-torn', '');
      shell.appendChild(table);
      sheets.forEach((sheet, i) => {
        const at = placeOf(sheet, camera), m = unit * 0.05;
        const parts = pieces(at.w, at.h, { ...opt, seed: opt.seed + i });
        // the sheets go one just after another, never as one block
        const lag = sheets.length > 1 ? (0.22 * i) / (sheets.length - 1) : 0, own = clamp01((x - lag) / (1 - 0.22 * (sheets.length > 1 ? 1 : 0)));
        parts.forEach((piece, j) => {
          const f = flight(own, piece, { gap: unit * 0.022, clear: clearOf(W, H, at.w, at.h), spin: (j % 2 ? -1 : 1) * (1 + 0.4 * jag(i * 7 + j, opt.seed)) });
          const half = box('mm-tx-tear-sheets', { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px`, transformOrigin: `${r1(piece.hinge[0])}px ${r1(piece.hinge[1])}px`, transform: `translate(${r1(f.dx)}px, ${r1(f.dy)}px) rotate(${Math.round(f.turn * 100) / 100}deg)` });
          const shift = ([px, py]) => [px + m, py + m];
          const layer = (pts) => box('', { left: `${-m}px`, top: `${-m}px`, width: `${at.w + 2 * m}px`, height: `${at.h + 2 * m}px`, clipPath: poly(pts.map(shift)) });
          // the fibre stays inside the sheet's own outline: it is drawn on a box a little smaller than the sheet
          for (const [width, fill] of [[rim, `var(--mm-color-${light})`], [unit * 0.0028, `color-mix(in srgb, var(--mm-color-${dark}) 40%, var(--mm-color-${light}))`]]) {
            if (!(rim > 0)) break;
            const fibre = layer(strip(piece.edge, piece.out, width)), ink = box('', { inset: `${m + unit * 0.006}px`, background: fill });
            fibre.appendChild(ink);
            half.appendChild(fibre);
          }
          // one pixel wider than the rounded layout width, so a copied line never wraps where the original did not
          const cut = layer([...piece.edge, ...piece.far]), copy = sheet.cloneNode(true);
          Object.assign(copy.style, { position: 'absolute', left: `${m}px`, top: `${m}px`, right: 'auto', bottom: 'auto', width: `${at.w + 1}px`, height: `${at.h}px`, maxWidth: 'none', margin: '0', filter: 'none' });
          cut.appendChild(copy);
          half.appendChild(cut);
          table.appendChild(half);
        });
      });
      to.parentNode.insertBefore(shell, to.nextSibling);
    };
    if (ctx.afterSettle) ctx.afterSettle(lay); else lay();
  },
};
