// entrances/play-board: a plan shown the way a coach shows it: a field from above, our discs and theirs, and the moves as arrows
// that are drawn and then walked. Places are written in hundredths: across the field, then up it towards the goal; on a wide frame
// the field lies on its side and we play to the right.
import { arrow, box, circle, clamp01, clock, inOut, line, list, mixN, numbers, out3, paint, sizeOf, slotOf, sounds, turn } from '../../../runtime/kit/figure.js';

/** Places written `20,30 50,40`: pairs of numbers between 0 and 100. */
export const spotsOf = (text) => { const v = numbers(text), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out.slice(0, 11); };
/** Moves written `1 > 40,70 | ball > 50,95`, in the order they happen; a mover can move twice. */
export const movesOf = (text) => list(text).map((r) => { const [who, to] = r.split('>').map((s) => s.trim()), at = numbers(to); return { who: who === 'ball' ? 'ball' : Number(who) - 1, to: at }; }).filter((m) => m.to.length === 2 && (m.who === 'ball' || m.who >= 0)).slice(0, 8);

export default {
  name: 'play-board',
  group: 'entrances',
  // what is heard: the discs set down, each move as it is walked, the ball as it is struck
  contactsOf: (prm, { d }) => { const m = movesOf(prm?.moves); return sounds(d, [[0.05, 'pop', -7]], m.map((v, i) => { const s = slotOf(i, m.length, 0.32, 0.97, 0.15); return [s.from + s.each * 0.42, v.who === 'ball' ? 'tap' : 'slide', -3]; })); },
  dur: 3.8,
  params: {
    field: { type: 'enum(football|court|plain)', default: 'football', meaning: 'the lines on the board: a football pitch, a basketball court, or only a middle line for any plan' },
    ours: { type: 'string', default: '', meaning: 'where our discs stand: `50,10 30,35 70,35` (across, then up the field, 0 to 100), up to eleven' },
    theirs: { type: 'string', default: '', meaning: 'where theirs stand, written the same way' },
    ball: { type: 'string', default: '', meaning: 'where the ball starts; empty has none' },
    moves: { type: 'string', default: '', meaning: 'what happens, in order: `1 > 40,70 | ball > 50,95`, a disc of ours by its number or the ball, up to eight' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, { W, H, u } = sizeOf(el);
    if (!W) return;
    const q = clock(p, ctx), wide = W > H * 1.05, ratio = prm.field === 'court' ? 1.6 : 1.45, FL = wide ? Math.min(W - 2 * u, (H - 2 * u) * ratio) : Math.min(H - 2 * u, (W - 2 * u) * ratio), FW = FL / ratio, x0 = (W - (wide ? FL : FW)) / 2, y0 = (H - (wide ? FW : FL)) / 2;
    const P = ([a, b]) => (wide ? [x0 + (b / 100) * FL, y0 + (a / 100) * FW] : [x0 + (a / 100) * FW, y0 + FL - (b / 100) * FL]), rect = (a, b, c, d) => { const [ax, ay] = P([a, b]), [bx, by] = P([c, d]); return box(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); }, ln = (a, b) => line(...P(a), ...P(b));
    const k = inOut(q / 0.2), lw = 0.35 * u, lines = [rect(0, 0, 100, 100), ln([0, 50], [100, 50])];
    if (prm.field === 'court') lines.push(circle(...P([50, 50]), FW * 0.12), rect(34, 0, 66, 20), rect(34, 80, 66, 100), circle(...P([50, 20]), FW * 0.12), circle(...P([50, 80]), FW * 0.12), circle(...P([50, 5.5]), FW * 0.025), circle(...P([50, 94.5]), FW * 0.025));
    else if (prm.field !== 'plain') lines.push(circle(...P([50, 50]), FW * 0.135), rect(20, 0, 80, 15.7), rect(20, 84.3, 80, 100), rect(37, 0, 63, 5.2), rect(37, 94.8, 63, 100));
    const shapes = [{ d: rect(0, 0, 100, 100), fill: 'surface', op: clamp01(q / 0.12) }, ...lines.map((d) => ({ d, stroke: 'muted', w: lw, draw: k }))], texts = [], ours = spotsOf(prm.ours), theirs = spotsOf(prm.theirs), ball = spotsOf(prm.ball)[0], moves = movesOf(prm.moves), r = Math.min(4.3 * u, FW * 0.052);
    const now = { ball }, trails = [];
    ours.forEach((o, i) => { now[i] = o; });
    moves.forEach((m, i) => {
      const from = now[m.who];
      if (!from) return;
      const t = turn(q, i, moves.length, 0.32, 0.97, 0.15), draw = inOut(t / 0.45), go = q >= 1 ? 1 : inOut((t - 0.4) / 0.6), a = P(from), b = P(m.to), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, pad = m.who === 'ball' ? r * 0.7 : r * 1.25, end = [b[0] - ((b[0] - a[0]) / L) * pad, b[1] - ((b[1] - a[1]) / L) * pad];
      if (draw > 0) trails.push(...arrow(...a, ...end, { k: draw, role: m.who === 'ball' ? 'ink' : 'accent', w: (m.who === 'ball' ? 0.45 : 0.75) * u, head: 4 }));
      if (go > 0) now[m.who] = [mixN(from[0], m.to[0], go), mixN(from[1], m.to[1], go)];
    });
    shapes.push(...trails);
    theirs.forEach((o, i) => { const e = out3(turn(q, i, theirs.length, 0.12, 0.32, 0.7)), [x, y] = P(o), s = r * 0.62 * e; if (e > 0) shapes.push({ d: line(x - s, y - s, x + s, y + s), stroke: 'ink', w: 0.9 * u }, { d: line(x + s, y - s, x - s, y + s), stroke: 'ink', w: 0.9 * u }); });
    ours.forEach((_, i) => { const e = out3(turn(q, i, ours.length, 0.1, 0.3, 0.7)), [x, y] = P(now[i]); if (e > 0) { shapes.push({ d: circle(x, y, r * e), fill: 'accent', stroke: 'canvas', w: 0.4 * u }); texts.push({ text: String(i + 1), x, y, face: 'display', role: 'accentInk', op: clamp01(e * 2 - 1) }); } });
    if (ball) { const [x, y] = P(now.ball), e = out3((q - 0.2) / 0.1); if (e > 0) shapes.push({ d: circle(x + (moves.some((m) => m.who === 'ball') ? 0 : r), y, r * 0.42 * e), fill: 'canvas', stroke: 'ink', w: 0.6 * u }); }
    paint(el, { shapes, texts }, { name: 'play-board' });
  },
};
