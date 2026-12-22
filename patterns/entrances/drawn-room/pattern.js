// entrances/drawn-room: a room drawn in wandering pen lines, for a person cut out of their own
// recording to stand in. The strokes come from rooms.js, are drawn by a few pens at once, and shiver on
// the kit's boil clock (runtime/kit/rough.js): the drawing is alive, the things in it stand still. One or two things a
// room wear the accent; what stands in front hides the lines behind it with the ground's colour.
import { polyOf, stroke as rough } from '../../../runtime/kit/rough.js';
import { ROOMS, roomOf, schedule } from './rooms.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export default {
  name: 'drawn-room',
  group: 'entrances',
  dur: 'slow',
  params: {
    kind: { type: 'enum(study|kitchen|street|shop|stage)', default: 'study', meaning: 'which room' },
    place: { type: 'enum(back|front)', default: 'back', meaning: 'the room behind the person, or the table, counter or fence in front of them' },
    weight: { type: 'number', default: 1, meaning: 'the line\'s thickness, 0.5 to 2' },
    roughness: { type: 'number', default: 1, meaning: 'how far the pen wanders, 0 (ruled) to 2 (a quick scrawl)' },
  },
  at(el, p, ctx) {
    if (p <= 0) return;
    const W = el.clientWidth, H = el.clientHeight, prm = ctx.params ?? {};
    if (!W || !H) return;
    const kind = ROOMS.includes(prm.kind) ? prm.kind : 'study', place = prm.place === 'front' ? 'front' : 'back';
    const strokes = roomOf(kind, place, W, H), plan = schedule(strokes), q = ctx.d > 0 && ctx.u != null ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const pen = (Math.min(W, H) / 100) * 0.62 * Math.min(2, Math.max(0.5, Number(prm.weight ?? 1))), seed = Math.floor(ctx.random() * 4294967296), frame = ctx.boil();
    const doc = el.ownerDocument, svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'drawn-room'); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--mm-drawn-pen', `${pen.toFixed(2)}px`);
    strokes.forEach((s, i) => {
      const k = clamp01((q - plan[i][0]) / Math.max(1e-6, plan[i][1] - plan[i][0]));
      if (k <= 0) return;
      const form = s.round ? { kind: 'ellipse', cx: s.round[0], cy: s.round[1], rx: s.round[2], ry: s.round[3] } : polyOf(s.pts, s.closed);
      const d = rough(form, { seed: (seed + i * 7907) >>> 0, roughness: Math.min(2, Math.max(0, Number(prm.roughness ?? 1))) * 0.8, boil: 0.8, frame, pen });
      if (s.fill) {   // the plate that hides what is behind, inside the line; a coloured one washes in as its line closes
        const f = doc.createElementNS(NS, s.round ? 'ellipse' : 'polygon');
        if (s.round) ['cx', 'cy', 'rx', 'ry'].forEach((a, j) => f.setAttribute(a, String(s.round[j]))); else f.setAttribute('points', s.pts.map((v) => v.map((n) => n.toFixed(1)).join()).join(' '));
        f.setAttribute('class', `drawn-room__fill drawn-room__fill--${s.fill}`);
        f.style.opacity = String(s.fill === 'ground' ? (k > 0.15 ? 1 : 0) : clamp01((k - 0.5) * 2));
        svg.append(f);
      }
      const path = doc.createElementNS(NS, 'path');
      path.setAttribute('d', d); path.setAttribute('class', `drawn-room__line${s.tone === 'accent' ? ' drawn-room__line--accent' : ''}`);
      if (k < 1) { path.setAttribute('pathLength', '1'); path.style.strokeDasharray = '1'; path.style.strokeDashoffset = (1 - k).toFixed(4); }
      svg.append(path);
    });
    el.append(svg);
  },
};
