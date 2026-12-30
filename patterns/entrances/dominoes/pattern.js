// entrances/dominoes: one thing causes the next: a row of tiles, each named, falls from the first to the last. A tile turns about
// its own front corner, speeds up as it goes, starts the next at the moment they touch and comes to rest leaning on it. One tile
// may be taken out: the row then stops there, and what stands after it goes on standing.
import { clamp01, clock, line, list, out3, paint, poly, sizeOf, sounds, turn } from '../../../runtime/kit/figure.js';

export const MAX_TILES = 7;
/**
 * The row as numbers in a room W by H: each tile's front foot `x`, its height, its thickness, the angle at which it touches the
 * next (`touch`) and the one it rests at (`rest`), in degrees. `out` is the index of the tile taken out, or -1.
 */
export function rowOf(n, W, H, { grow = true, out = -1 } = {}) {
  const k = (i) => (grow && n > 1 ? 0.52 + 0.48 * (i / (n - 1)) : 0.8), unit = Math.min(H, (W * 0.98) / Array.from({ length: n }, (_, i) => k(i) * 0.5).concat(k(n - 1) * 0.86).reduce((a, b) => a + b, 0)), tiles = [];
  let x = 0;
  for (let i = 0; i < n; i++) { const h = unit * k(i), t = h * 0.15; x += (i ? tiles[i - 1].h * 0.34 : 0) + t; tiles.push({ x, h, t }); }
  const wide = x + tiles.at(-1).h, left = (W - wide) / 2;
  tiles.forEach((a, i) => {
    a.x += left;
    const next = tiles[i + 1], free = !next || i + 1 === out;
    a.touch = free ? 90 : (Math.asin(Math.min(0.96, (next.x + left - next.t - a.x) / a.h)) * 180) / Math.PI;
    a.rest = free ? 90 : (Math.atan((next.x + left - a.x) / next.t) * 180) / Math.PI;
  });
  return tiles;
}
/** How the falls follow each other: how long each tile falls before it touches the next (a whole fall is 1), and the whole. */
function leads(tiles, out) {
  const last = out >= 0 ? out - 1 : tiles.length - 1, lead = tiles.slice(0, last + 1).map((a) => (Math.min(a.touch, a.rest) / a.rest) ** (1 / 2.2));
  return { last, lead, total: lead.slice(0, -1).reduce((s, v) => s + v, 0) + 1 };
}
/** When each fall is heard, as shares of the whole: every tile as it touches the next, the last as it lies down. */
export function hitsOf(tiles, out = -1) { const { lead, total } = leads(tiles, out); let t = 0; return lead.map((v, i) => { t += i === lead.length - 1 ? 1 : v; return t / total; }); }
/** Each tile's angle at q (0 to 1): the falls follow each other, each slow to start and faster as it goes. */
export function anglesAt(tiles, q, out = -1) {
  const { last, lead, total } = leads(tiles, out); let from = 0;
  return tiles.map((a, i) => { if (i > last) return 0; const v = clamp01(q * total - from); from += lead[i]; return q >= 1 ? a.rest : a.rest * v ** 2.2; });
}

export default {
  name: 'dominoes',
  group: 'entrances',
  // what is heard: the row set up, each tile as it hits the next, and the last as it lands
  contactsOf: (prm, { d }) => { const n = list(prm?.names).slice(0, MAX_TILES).length; if (!n) return []; const out = Math.round(Number(prm.out ?? 0)) - 1; return sounds(d, [[0.03, 'slide', -6]], hitsOf(rowOf(n, 1000, 1000, { grow: prm.grow !== false, out }), out).map((h, i, all) => [0.24 + 0.72 * h, i === all.length - 1 ? 'pop' : 'tap', i === all.length - 1 ? 0 : -4])); },
  dur: 3.4,
  params: {
    names: { type: 'string', default: '', meaning: 'what each tile stands for, from the first cause to the last effect: `Rain | Flood | Road shut`, up to seven' },
    out: { type: 'number', default: 0, meaning: 'the tile taken out, counted from 1, so the row stops before it; 0 lets every one fall' },
    grow: { type: 'boolean', default: true, meaning: 'each tile larger than the one before: a small cause, a large effect' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, names = list(prm.names).slice(0, MAX_TILES), n = names.length, { W, H, u } = sizeOf(el);
    if (!W || !n) { el.replaceChildren(); return; }
    const q = clock(p, ctx), out = Math.round(Number(prm.out ?? 0)) - 1, foot = 24 * u, floor = Math.min(H - foot, H / 2 + 34 * u), tiles = rowOf(n, W, floor - 4 * u, { grow: prm.grow !== false, out }), ang = anglesAt(tiles, clamp01((q - 0.24) / 0.72), out), shapes = [], texts = [];
    shapes.push({ d: line(0, floor, W, floor), stroke: 'ink', w: 0.5 * u, draw: clamp01(q / 0.12) });
    tiles.forEach((a, i) => {
      const e = out3(turn(q, i, n, 0, 0.22, 0.6)), last = i === n - 1, gone = i === out, d = poly([[a.x - a.t, floor - a.h * e], [a.x, floor - a.h * e], [a.x, floor], [a.x - a.t, floor]]), cx = a.x - a.t / 2;
      if (e <= 0) return;
      if (gone) shapes.push({ d, stroke: 'muted', w: 0.4 * u, dash: [1.4 * u, 1.4 * u] });
      else shapes.push({ d, fill: last ? 'accent' : 'ink', stroke: 'canvas', w: 0.35 * u, m: ang[i] > 0 ? `rotate(${ang[i].toFixed(3)} ${a.x.toFixed(2)} ${floor.toFixed(2)})` : undefined });
      // the names stand in even columns, whatever the tiles do, each tied to its tile's foot
      const col = W / n, x = col * (i + 0.5), y = floor + 9 * u;
      shapes.push({ d: poly([[cx, floor + 1.2 * u], [cx, floor + 2.6 * u], [x, y - 2.6 * u], [x, y - u]], false), stroke: last ? 'accent' : 'muted', w: 0.28 * u, op: e });
      texts.push({ text: names[i], x, y, ay: 0, face: last ? 'display' : 'text', role: gone ? 'muted' : 'ink', max: col * 0.94, op: e });
    });
    paint(el, { shapes, texts }, { name: 'dominoes' });
  },
};
