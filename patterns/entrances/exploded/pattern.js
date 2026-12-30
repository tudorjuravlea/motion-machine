// entrances/exploded: one thing comes apart into its layers, in the air, one over the other, each with its name on a line.
// Seen from the corner; every plate is a flat box in the brand's roles with a small drawing on it that says what it does.
// The whole stands together first, then the plates lift, the top one first, and the names arrive as each one stops.
import { box, circle, clamp01, clock, inOut, line, list, out3, paint, poly, sizeOf, slotOf, sounds, turn } from '../../../runtime/kit/figure.js';

export const MAX_LAYERS = 6;
export const MARKS = ['plain', 'lines', 'chips', 'cells', 'ring', 'rim'];
/** Layers written `Glass | Board: chips | Battery: cells`, the top one first; what is drawn on a plate is optional. */
export const layersOf = (text) => list(text).map((r) => { const at = r.lastIndexOf(':'), mark = r.slice(at + 1).trim(); return at > 0 && MARKS.includes(mark) ? { name: r.slice(0, at).trim(), mark } : { name: r, mark: 'plain' }; }).slice(0, MAX_LAYERS);
const COS = Math.cos(Math.PI / 6), SIN = 0.5;

export default {
  name: 'exploded',
  group: 'entrances',
  // what is heard: each layer as it lifts
  contactsOf: (prm, { d }) => { const n = layersOf(prm?.layers).length; return sounds(d, Array.from({ length: n }, (_, i) => [slotOf(i, n, 0.2, 0.85, 0.7).from, 'slide', -5])); },
  dur: 2.8,
  params: {
    layers: { type: 'string', default: '', meaning: 'the parts from top to bottom: `Glass | Board: chips | Battery: cells`; after the colon what is drawn on the plate (plain, lines, chips, cells, ring, rim), up to six' },
    shape: { type: 'enum(plate|tall|disc)', default: 'plate', meaning: 'the outline of the thing: a square plate, a tall one like a phone, a round one' },
    pick: { type: 'number', default: 0, meaning: 'the layer in the accent, counted from the top; 0 for none' },
    apart: { type: 'number', default: 1, meaning: 'how far the layers part, 0.4 to 1 (all the room there is)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, layers = layersOf(prm.layers), { W, H, u } = sizeOf(el);
    if (!W || !layers.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), n = layers.length, pick = Math.round(Number(prm.pick ?? 0)), disc = prm.shape === 'disc', [a, b] = prm.shape === 'tall' ? [0.62, 1] : disc ? [1.2, 1.2] : [0.9, 0.9];
    const wide = W > H * 1.1, room = wide ? W * 0.5 : W * 0.56, apart = Math.min(1, Math.max(0.4, Number(prm.apart ?? 1)));
    // a unit so the thing fits its room and, fully apart, the height
    const S = Math.min(room / ((disc ? 0.71 : 1) * (a + b) * COS), (H * 0.62) / ((a + b) * SIN)), t = S * 0.085, plateH = (a + b) * S * SIN, gap = Math.min(((H * 0.94 - plateH - t) / Math.max(1, n - 1)), S * 0.62) * apart, cx = wide ? W * 0.34 : room / 2 + u, mid = H / 2, shapes = [], texts = [];
    const iso = (x, y, cy) => [cx + (x - y) * COS * S, cy + (x + y) * SIN * S];   // x and y from the middle of the plate
    const outline = (cy, k = 1) => (disc ? Array.from({ length: 48 }, (_, i) => iso(Math.cos((i / 24) * Math.PI) * a * 0.5 * k, Math.sin((i / 24) * Math.PI) * a * 0.5 * k, cy)) : [iso(-a * k / 2, -b * k / 2, cy), iso(a * k / 2, -b * k / 2, cy), iso(a * k / 2, b * k / 2, cy), iso(-a * k / 2, b * k / 2, cy)]);
    const arrive = out3(q / 0.16);
    for (let i = n - 1; i >= 0; i--) {
      const l = layers[i], hero = i + 1 === pick, open = inOut(turn(q, i, n, 0.2, 0.85, 0.7)), named = q >= 1 ? 1 : clamp01((open - 0.75) / 0.25), from = mid + (i - (n - 1) / 2) * t, to = mid + (i - (n - 1) / 2) * (gap), cy = from + (to - from) * open + (1 - arrive) * 6 * u;
      const top = outline(cy - t / 2), low = top.map(([x, y]) => [x, y + t]), skin = hero ? 'accent' : 'surface', mark = hero ? 'accentInk' : 'surfaceInk';
      const side = disc ? [...[...top.slice(42), ...top.slice(0, 19)], ...[...low.slice(42), ...low.slice(0, 19)].reverse()] : [top[1], top[2], top[3], low[3], low[2], low[1]];
      const on = [{ d: poly(side), fill: skin, stroke: 'ink', w: 0.22 * u }, { d: poly(side), fill: 'shade' }, { d: poly(top), fill: skin, stroke: 'ink', w: 0.22 * u }];
      const at = (x, y) => iso(x * a, y * b, cy - t / 2), quad = (x, y, w, h) => poly([at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]), k = disc ? 0.66 : 1;
      if (l.mark === 'lines') for (const y of [-0.3, -0.15, 0, 0.15, 0.3]) on.push({ d: line(...at(-0.36 * k, y * k), ...at(0.36 * k, y * k)), stroke: mark, w: 0.35 * u });
      if (l.mark === 'chips') for (const [x, y, w, h] of [[-0.36, -0.36, 0.34, 0.3], [0.08, -0.34, 0.26, 0.16], [-0.34, 0.08, 0.2, 0.26], [0, 0.02, 0.34, 0.34]]) on.push({ d: quad(x * k, y * k, w * k, h * k), fill: mark });
      if (l.mark === 'cells') for (const y of [-0.36, -0.1, 0.16]) on.push({ d: quad(-0.36 * k, y * k, 0.72 * k, 0.2 * k), stroke: mark, w: 0.4 * u });
      if (l.mark === 'ring') on.push({ d: poly(Array.from({ length: 40 }, (_, j) => iso(Math.cos((j / 20) * Math.PI) * 0.26 * a, Math.sin((j / 20) * Math.PI) * 0.26 * a, cy - t / 2))), stroke: mark, w: 0.7 * u });
      if (l.mark === 'rim') on.push({ d: poly(outline(cy - t / 2, 0.84)), stroke: mark, w: 0.35 * u });
      shapes.push({ kids: on, op: arrive });
      if (named > 0) {   // the name stands to the right, on the line of its plate's corner
        const e = disc ? iso(a * 0.354, -a * 0.354, cy) : iso(a / 2, -b / 2, cy), x1 = wide ? W * 0.66 : Math.max(e[0] + 2 * u, W * 0.62);
        shapes.push({ d: line(...e, x1, e[1]), stroke: hero ? 'accent' : 'ink', w: 0.3 * u, draw: named }, { d: circle(...e, 0.7 * u), fill: hero ? 'accent' : 'ink', op: named });
        texts.push({ text: l.name, x: x1 + 1.4 * u, y: e[1], ax: 0, max: W - x1 - 1.4 * u, face: hero ? 'display' : 'text', role: 'ink', size: 'm', op: named });
      }
    }
    paint(el, { shapes, texts }, { name: 'exploded' });
  },
};
