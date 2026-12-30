// entrances/stick-cast: people drawn as sticks who act: each stands in one pose and moves into another. A body is a head, a spine
// and four limbs of two bones, kept as angles, so any pose blends into any other and the bones never change length.
// One of them wears the accent; one may speak in a bubble. Their names stand under their feet.
import { box, circle, clamp01, clock, inOut, line, list, mixN, out3, paint, poly, sizeOf, slotOf, sounds, turn } from '../../../runtime/kit/figure.js';

/**
 * A pose: the spine's lean, then for each arm and leg the angle of its two bones, in degrees from straight down, turning
 * towards the right; `y` lowers the hips (a share of the body), `jump` lifts them.
 */
export const POSES = {
  stand: { lean: 0, al: [-14, -8], ar: [14, 8], ll: [-7, -5], lr: [7, 5] },
  wave: { lean: 2, al: [-14, -8], ar: [128, 168], ll: [-7, -5], lr: [7, 5] },
  think: { lean: 5, al: [-20, 62], ar: [34, 158], ll: [-7, -5], lr: [8, 4] },
  walk: { lean: 5, al: [-30, -8], ar: [30, 48], ll: [-26, -38], lr: [27, 12] },
  run: { lean: 17, al: [-62, -10], ar: [52, 130], ll: [-34, -96], lr: [66, 4] },
  point: { lean: 3, al: [-14, -8], ar: [88, 92], ll: [-9, -5], lr: [9, 5] },
  carry: { lean: -5, al: [52, 96], ar: [58, 98], ll: [-10, -6], lr: [12, 6] },
  cheer: { lean: 0, al: [-146, -166], ar: [146, 166], ll: [-16, -10], lr: [16, 10], jump: 0.05 },
  shrug: { lean: 0, al: [-40, -128], ar: [40, 128], ll: [-7, -5], lr: [7, 5] },
  sit: { lean: -3, al: [20, 70], ar: [28, 76], ll: [82, 2], lr: [88, 6] },
  fall: { lean: 64, al: [120, 150], ar: [100, 70], ll: [-70, -100], lr: [-40, -76] },
};
const LIMB = { spine: 0.32, arm: [0.17, 0.17], leg: [0.23, 0.23], head: 0.085, neck: 0.04 };
const dir = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
const blend = (a, b, k) => ({ lean: mixN(a.lean, b.lean, k), jump: mixN(a.jump ?? 0, b.jump ?? 0, k), ...Object.fromEntries(['al', 'ar', 'll', 'lr'].map((l) => [l, [0, 1].map((i) => mixN(a[l][i], b[l][i], k))])) });
/** The joints of a body one unit tall, its lowest foot on y = 0 and its hips near x = 0, y going down. */
export function bodyOf(pose) {
  const add = (p, a, r) => { const [x, y] = dir(a); return [p[0] + x * r, p[1] + y * r]; }, hip = [0, 0], [sx, sy] = dir(pose.lean), neck = [sx * LIMB.spine, -sy * LIMB.spine], head = [neck[0] + sx * (LIMB.neck + LIMB.head), neck[1] - sy * (LIMB.neck + LIMB.head)];
  const limb = (from, [a, b], [r0, r1]) => { const j = add(from, a, r0); return [from, j, add(j, b, r1)]; }, sh = [neck[0] - sx * 0.035, neck[1] + sy * 0.035];
  const out = { spine: [hip, neck], head, al: limb(sh, pose.al, LIMB.arm), ar: limb(sh, pose.ar, LIMB.arm), ll: limb(hip, pose.ll, LIMB.leg), lr: limb(hip, pose.lr, LIMB.leg) };
  const low = Math.max(...[out.ll, out.lr, out.al, out.ar].flat().map((p) => p[1])) + (pose.jump ?? 0), up = ([x, y]) => [x, y - low];
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, k === 'head' ? up(v) : v.map(up)]));
}
/** The cast written `wave Ana | stand > run Ben`: a pose, or a pose and the one it becomes, then a name (or none). */
export const castOf = (text) => list(text).map((r) => { const m = /^(\w+)(?:\s*>\s*(\w+))?\s*(.*)$/.exec(r); return { from: POSES[m[2] ? m[1] : 'stand'] ?? POSES.stand, to: POSES[m[2] ?? m[1]] ?? POSES.stand, name: m[3] }; }).slice(0, 4);

export default {
  name: 'stick-cast',
  group: 'entrances',
  // what is heard: each one as they come, then the bubble
  contactsOf: (prm, { d }) => { const n = castOf(prm?.cast ?? 'wave').length; return sounds(d, Array.from({ length: n }, (_, i) => [slotOf(i, n, 0.05, 0.55, 0.6).from + 0.04, 'pop', -7]), String(prm?.say ?? '').trim() ? [[0.64, 'pop']] : []); },
  dur: 1.6,
  params: {
    cast: { type: 'string', default: 'wave', meaning: 'who is there and what they do: `wave Ana | stand > run Ben`, up to four; poses: stand, wave, think, walk, run, point, carry, cheer, shrug, sit, fall' },
    pick: { type: 'number', default: 1, meaning: 'who wears the accent, counted from the left; 0 for nobody' },
    say: { type: 'string', default: '', meaning: 'a few words in a bubble over the one in the accent' },
    prop: { type: 'enum(none|box|chart|door|sign)', default: 'none', meaning: 'one thing beside them: a box, a rising chart, a door, a sign' },
    weight: { type: 'number', default: 1, meaning: 'how thick the line is, 0.5 to 2' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, cast = castOf(prm.cast), { W, H, u } = sizeOf(el);
    if (!W || !cast.length) { el.replaceChildren(); return; }
    const q = clock(p, ctx), n = cast.length, prop = prm.prop && prm.prop !== 'none' ? prm.prop : null, seats = n + (prop ? 1 : 0), named = cast.some((c) => c.name), say = String(prm.say ?? '').trim(), pick = Math.round(Number(prm.pick ?? 1));
    const foot = named ? 10 * u : 3 * u, head = say ? 20 * u : 3 * u, tall = Math.min(H - foot - head, (W / seats) * 1.6, 78 * u), floor = Math.min(H - foot, (H + tall + head - foot) / 2), seat = Math.min(W / seats, tall * 0.95), x0 = W / 2 - (seat * seats) / 2, w = tall * 0.034 * Math.min(2, Math.max(0.5, Number(prm.weight ?? 1))), shapes = [], texts = [];
    shapes.push({ d: line(Math.max(0, x0 - 4 * u), floor, Math.min(W, x0 + seat * seats + 4 * u), floor), stroke: 'ink', w: w * 0.6, draw: inOut(q / 0.25) });
    cast.forEach((c, i) => {
      const come = turn(q, i, n, 0.05, 0.55, 0.6), act = inOut(clamp01((q - 0.3) / 0.62) * 1.0), cx = x0 + seat * (i + 0.5), hero = i + 1 === pick, k = q >= 1 ? 1 : act, b = bodyOf(blend(c.from, c.to, k)), e = out3(come), S = tall, at = ([x, y]) => [cx + x * S, floor - w / 2 + y * S], role = hero ? 'accent' : 'ink';
      if (come <= 0) return;
      const kids = ['ll', 'lr', 'al', 'ar', 'spine'].map((l) => ({ d: poly(b[l].map(at), false), stroke: l === 'spine' || l[0] === 'a' ? role : 'ink', w, draw: e }));
      kids.push({ d: circle(...at(b.head), LIMB.head * S * e), fill: 'canvas', stroke: 'ink', w });
      shapes.push({ kids });
      if (c.name) texts.push({ text: c.name, x: cx, y: floor + 2 * u, ay: 0, face: hero ? 'display' : 'text', max: seat, op: e });
      if (hero && say) {
        const s = q >= 1 ? 1 : clamp01((q - 0.62) / 0.2), hy = at(b.head)[1] - LIMB.head * S - w, bx = Math.min(W * 0.72, Math.max(W * 0.28, cx)), by = hy - 4.4 * u;
        if (s > 0) { shapes.push({ d: poly([[cx - 1.6 * u, by], [cx + 1.6 * u, by], [cx, hy - 1.4 * u]]), fill: 'accent', op: s }); texts.push({ text: say, x: bx, y: by + u, ay: 1, plate: 'accent', face: 'display', max: W * 0.56, op: s }); }
      }
    });
    if (prop) {
      const cx = x0 + seat * (n + 0.5), s = tall, k = out3((q - 0.15) / 0.35), top = (h) => floor - h * s, o = { stroke: 'ink', w: w * 0.8, draw: k };
      if (prop === 'box') shapes.push({ d: box(cx - 0.17 * s, top(0.34), 0.34 * s, 0.34 * s), fill: 'surface', op: k }, { d: `${box(cx - 0.17 * s, top(0.34), 0.34 * s, 0.34 * s)}${line(cx, top(0.34), cx, top(0.22))}`, ...o });
      if (prop === 'door') shapes.push({ d: box(cx - 0.2 * s, top(0.98), 0.4 * s, 0.98 * s), fill: 'surface', op: k }, { d: box(cx - 0.2 * s, top(0.98), 0.4 * s, 0.98 * s), ...o }, { d: circle(cx + 0.13 * s, top(0.47), 0.022 * s), fill: 'ink', op: k });
      if (prop === 'sign') shapes.push({ d: line(cx, floor, cx, top(0.55)), ...o }, { d: poly([[cx - 0.24 * s, top(0.9)], [cx + 0.16 * s, top(0.9)], [cx + 0.27 * s, top(0.74)], [cx + 0.16 * s, top(0.58)], [cx - 0.24 * s, top(0.58)]]), fill: 'surface', stroke: 'ink', w: w * 0.8, op: k });
      if (prop === 'chart') [0.3, 0.46, 0.64, 0.9].forEach((h, i) => { const g = out3((q - 0.2 - i * 0.12) / 0.25) * h; shapes.push({ d: box(cx + (-0.24 + i * 0.125) * s, top(g), 0.1 * s, g * s), fill: i === 3 ? 'accent' : 'ink' }); });
    }
    paint(el, { shapes, texts }, { name: 'stick-cast' });
  },
};
