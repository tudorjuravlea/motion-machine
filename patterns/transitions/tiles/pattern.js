// transitions/tiles: the frame is a wall of tiles that turn over one after another, spreading out from one point: a thing in
// the old scene, the speaker's head, or the middle. Each shows its back, in a palette role, before it shows the next scene.
import { boxOf, clamp01, clean, cutClock, cutTo, inOut, over } from '../../../runtime/kit/cuts.js';
import { box } from '../../../runtime/kit/figure.js';

const hash = (a, b) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** The wall: columns, rows and, tile by tile, when it sets off (0 to 1), from the point (cx, cy) outwards. */
export function wallOf(W, H, across, cx, cy) {
  const n = Math.min(24, Math.max(3, Math.round(across))), cols = W >= H ? Math.round((n * W) / H) : n, rows = W >= H ? n : Math.round((n * H) / W), far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - cx, y - cy))), out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ c, r, at: 0.95 * (Math.hypot(((c + 0.5) * W) / cols - cx, ((r + 0.5) * H) / rows - cy) / far) + 0.05 * hash(c, r) });
  return { cols, rows, tiles: out };
}

export default {
  name: 'tiles',
  group: 'transitions',
  dur: 'slow',
  params: {
    from: { type: 'string', default: '', meaning: 'where it starts: a slot of the outgoing scene, or `head` for the speaker\'s head; empty is the middle' },
    count: { type: 'number', default: 6, meaning: 'tiles along the frame\'s short side, 3 to 24' },
    back: { type: 'enum(accent|ink|surface|muted)', default: 'accent', meaning: 'the palette role of the tiles\' backs' },
  },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const prm = ctx.params ?? {}, W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), b = boxOf(from, String(prm.from ?? '').trim()), wall = wallOf(W, H, Number(prm.count ?? 6) || 6, b ? b.x + b.w / 2 : W / 2, b ? b.y + b.h / 2 : H / 2);
    const X = (c) => Math.round((c * W) / wall.cols), Y = (r) => Math.round((r * H) / wall.rows);
    let open = '', backs = '';
    for (const t of wall.tiles) {
      const k = clamp01((q - 0.56 * t.at) / 0.44); if (k <= 0) continue;
      const x = X(t.c), y = Y(t.r), w = X(t.c + 1) - x, h = Y(t.r + 1) - y, wide = k < 0.4 ? inOut(k / 0.4) : k < 0.6 ? 1 : 1 - inOut((k - 0.6) / 0.4);
      if (k >= 0.5) open += box(x, y, w, h);
      if (wide > 0.004) backs += box(x + (w * (1 - wide)) / 2, y, w * wide, h);
    }
    cutTo(to, open); over(to, backs ? [{ d: backs, fill: prm.back ?? 'accent' }] : [], 'tiles');
  },
};
