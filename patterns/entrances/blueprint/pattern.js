// entrances/blueprint: a thing drawn the way an engineer explains it: a fine grid, the outline drawn in one go, then its sizes on
// dimension lines, then the forces on it as arrows with their names. Everything is placed in a square of 100 by 100, y going down.
import { arrow, box, clamp01, clock, inOut, line, list, numbers, paint, sizeOf, slotOf, sounds, turn } from '../../../runtime/kit/figure.js';

/** Ready outlines, each with the box it fills: [x0, y0, x1, y1]. */
export const FORMS = {
  beam: { at: [8, 40, 92, 72], d: 'M8 40H92V48H8ZM20 48L13 62H27ZM80 48L73 62H87ZM6 62H34M66 62H94' },
  arch: { at: [6, 34, 94, 76], d: 'M6 34H94V42H6ZM6 42V76H16C16 56 32 48 50 48S84 56 84 76H94V42M30 42V52M50 42V48M70 42V52' },
  wheel: { at: [20, 20, 80, 80], d: 'M50 20A30 30 0 1 1 49.9 20ZM50 27A23 23 0 1 1 49.9 27ZM50 45A5 5 0 1 1 49.9 45ZM50 27V45M50 55V73M27 50H45M55 50H73M33.7 33.7L46.5 46.5M53.5 53.5L66.3 66.3M66.3 33.7L53.5 46.5M46.5 53.5L33.7 66.3' },
  house: { at: [18, 18, 82, 80], d: 'M24 44V80H76V44M18 48L50 18L82 48M42 80V58H58V80M30 54H37V62H30ZM63 54H70V62H63Z' },
  bottle: { at: [36, 14, 64, 84], d: 'M45 14H55V30C55 36 64 38 64 46V80Q64 84 60 84H40Q36 84 36 80V46C36 38 45 36 45 30ZM45 20H55M36 52H64M36 70H64' },
};
/** Arrows written `Load: 50,14 > 50,38`: a name, where it starts and where it points. */
export const forcesOf = (text) => list(text).map((r) => { const at = r.lastIndexOf(':'), [a, b] = r.slice(at + 1).split('>').map(numbers); return { name: r.slice(0, at).trim(), a, b }; }).filter((f) => f.a?.length === 2 && f.b?.length === 2).slice(0, 5);

export default {
  name: 'blueprint',
  group: 'entrances',
  // what is heard: the line as it is drawn, the sizes, then each force as it lands
  contactsOf: (prm, { d }) => { const n = forcesOf(prm?.forces).length; return sounds(d, [[0.04, 'slide', -5]], prm?.across || prm?.up ? [[0.5, 'tick']] : [], Array.from({ length: n }, (_, i) => { const s = slotOf(i, n, 0.62, 0.98, 0.3); return [s.from + s.each * 0.6, 'pop']; })); },
  dur: 3.2,
  params: {
    shape: { type: 'enum(beam|arch|wheel|house|bottle|own)', default: 'beam', meaning: 'what is drawn: a beam on two feet, an arched bridge, a wheel, a house, a bottle, or `own`, the outline in `path`' },
    path: { type: 'string', default: '', meaning: 'with `own`: SVG path data in a square of 100 by 100' },
    across: { type: 'string', default: '', meaning: 'the width written on a dimension line under it (`12 m`); empty draws none' },
    up: { type: 'string', default: '', meaning: 'the height written on a dimension line beside it; empty draws none' },
    forces: { type: 'string', default: '', meaning: 'arrows and their names, in the same square: `Load: 50,14 > 50,38 | Push: …`, up to five' },
    grid: { type: 'boolean', default: true, meaning: 'the fine grid behind the drawing' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, { W, H, u } = sizeOf(el);
    if (!W) return;
    const own = prm.shape === 'own' && prm.path, form = FORMS[prm.shape] ?? FORMS.beam, q = clock(p, ctx), S = Math.min(W, H) / 100, ox = (W - 100 * S) / 2, oy = (H - 100 * S) / 2, X = (x) => ox + x * S, Y = (y) => oy + y * S, shapes = [], texts = [];
    const [x0, y0, x1, y1] = own ? [8, 8, 92, 84] : form.at;
    if (prm.grid !== false) { const g = 5 * S, k = clamp01(q / 0.15); for (let i = 0, x = ox % g; x <= W; x += g, i++) shapes.push({ d: line(x, 0, x, H), stroke: 'hush', w: 0.12 * u, op: k }); for (let y = oy % g; y <= H; y += g) shapes.push({ d: line(0, y, W, y), stroke: 'hush', w: 0.12 * u, op: k }); }
    const m = `translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${S.toFixed(4)})`, d = own ? prm.path : form.d, k = inOut((q - 0.05) / 0.4);
    shapes.push({ d, fill: 'surface', m, op: clamp01((k - 0.7) / 0.3) }, { d, stroke: 'ink', w: 0.7 * u, m, draw: k });
    const dim = clamp01((q - 0.45) / 0.18), tick = 1.4;
    if (prm.across) { const y = Math.min(95, y1 + 9); shapes.push({ d: line(X(x0), Y(y), X(x1), Y(y)), stroke: 'muted', w: 0.35 * u, draw: dim }, ...[x0, x1].map((x) => ({ d: line(X(x), Y(y - tick), X(x), Y(y + tick)), stroke: 'muted', w: 0.35 * u, op: dim }))); texts.push({ text: prm.across, x: X((x0 + x1) / 2), y: Y(y), plate: 'canvas', face: 'mono', op: clamp01(dim * 2 - 1) }); }
    if (prm.up) { const x = Math.max(4, x0 - 7); shapes.push({ d: line(X(x), Y(y1), X(x), Y(y0)), stroke: 'muted', w: 0.35 * u, draw: dim }, ...[y0, y1].map((y) => ({ d: line(X(x - tick), Y(y), X(x + tick), Y(y)), stroke: 'muted', w: 0.35 * u, op: dim }))); texts.push({ text: prm.up, x: X(x), y: Y((y0 + y1) / 2), plate: 'canvas', face: 'mono', op: clamp01(dim * 2 - 1) }); }
    const fs = forcesOf(prm.forces);
    fs.forEach((f, i) => {
      const e = inOut(turn(q, i, fs.length, 0.62, 0.98, 0.3)), a = [X(f.a[0]), Y(f.a[1])], b = [X(f.b[0]), Y(f.b[1])], up = Math.abs(f.b[1] - f.a[1]) > Math.abs(f.b[0] - f.a[0]), s = up ? Math.sign(f.a[1] - f.b[1]) : Math.sign(f.a[0] - f.b[0]);
      shapes.push(...arrow(...a, ...b, { k: e, w: 1.1 * u, head: 3.4 }));
      if (f.name) texts.push({ text: f.name, x: a[0] + (up ? 0 : s * 1.4 * u), y: a[1] + (up ? s * 1.2 * u : 0), ax: up ? 0.5 : s > 0 ? 0 : 1, ay: up ? (s > 0 ? 0 : 1) : 0.5, plate: 'accent', face: 'display', op: clamp01(e * 3) });
    });
    paint(el, { shapes, texts }, { name: 'blueprint', clip: true });
  },
};
