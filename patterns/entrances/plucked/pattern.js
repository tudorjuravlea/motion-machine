// entrances/plucked: the letters stand on a taut string. The string is pulled up near where the line begins and
// let go: the letters ride the wave as it runs to the far end, comes back and dies down, until the line is
// still and the string fades away. Wrapped lines swing together on strings of one width, and never touch.
// At rest the slot is its plain text (and the string, if kept).
import { clamp01, smooth, linear, lettersOf, stamp, hold } from '../../../runtime/kit/letters.js';

const NS = 'http://www.w3.org/2000/svg';
const params = {
  seconds: { type: 'number', default: 3, meaning: 'length of the pluck and the settling in seconds (1.5 to 8)' },
  height: { type: 'number', default: 0.55, meaning: 'how far the string is pulled, in letter heights (0.1 to 1.2)' },
  speed: { type: 'number', default: 1.4, meaning: 'how many times a second the string swings (0.5 to 3)' },
  damping: { type: 'number', default: 1, meaning: 'how fast the swinging dies, 0.4 (long ring) to 3' },
  pluck: { type: 'number', default: 0.14, meaning: 'where it is plucked, as a share of the line from its start (0.05 to 0.5)' },
  keep: { type: 'boolean', default: false, meaning: 'keep the string under the line at rest' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const MODES = 14, PULL = 0.18;

// A string held at both ends and plucked at `a`: its standing modes, each swinging at its own whole multiple
// of the first and dying faster the higher it is. x in 0..1, t in seconds after the release; 1 = the pull.
export function wave(x, t, a, speed, damping) {
  let y = 0;
  for (let n = 1; n <= MODES; n++) y += (Math.sin(n * Math.PI * a) / (n * n)) * Math.sin(n * Math.PI * x) * Math.cos(2 * Math.PI * speed * n * t) * Math.exp(-damping * (0.9 + 0.22 * n) * t);
  return (2 * y) / (Math.PI * Math.PI * a * (1 - a));
}

export default {
  name: 'plucked',
  group: 'entrances',
  durationOf: (prm) => num(prm?.seconds ?? DEFAULTS.seconds, 1.5, 8),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const keep = prm.keep === true || prm.keep === 'true';
    const q = linear(ctx, p);
    if (q >= 1 && !keep) return;
    const letters = lettersOf(el);
    if (!letters.length) return;
    const lines = [];
    for (const l of letters) {
      let b = lines.find((x) => Math.abs(x.base - l.base) < l.em * 0.4);
      if (!b) lines.push(b = { base: l.base, em: l.em, letters: [] });
      b.letters.push(l);
    }
    const doc = el.ownerDocument, seconds = num(prm.seconds, 1.5, 8), t = q * seconds;
    const a = num(prm.pluck, 0.05, 0.5), speed = num(prm.speed, 0.5, 3), damping = num(prm.damping, 0.4, 3), pull = num(prm.height, 0.1, 1.2);
    const still = 1 - smooth((q - 0.68) / 0.26), seen = smooth(q / 0.1);
    hold(el).style.visibility = q >= 1 ? '' : 'hidden';
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-plucked'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', String(el.clientWidth)); svg.setAttribute('height', String(el.clientHeight));
    const add = (tag, attrs) => { const n = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); svg.append(n); };
    // one width for every string, so the lines swing in phase; a short string is pulled less far
    const em = letters[0].em, x0 = Math.min(...letters.map((l) => l.x)) - em * 0.25, x1 = Math.max(...letters.map((l) => l.x + l.w)) + em * 0.25;
    const span = x1 - x0, reach = Math.min(pull * em, span * 0.09), thick = em * 0.04;
    const since = t - seconds * PULL, lift = since < 0 ? smooth(1 + since / (seconds * PULL * 0.7)) : 1;
    const at = (x, late = 0) => -reach * lift * still * wave((x - x0) / span, Math.max(0, since - late), a, speed, damping);
    const fade = (keep ? 1 : 1 - smooth((q - 0.8) / 0.18)) * seen;
    const g = doc.createElement('canvas').getContext('2d');
    let above = [];
    lines.sort((m, n) => m.base - n.base).forEach((line) => {
      const base = line.base + em * 0.17;
      const path = (late) => { let d = ''; for (let j = 0; j <= 80; j++) { const x = x0 + (span * j) / 80; d += `${j ? 'L' : 'M'}${x.toFixed(1)} ${(base + at(x, late)).toFixed(2)}`; } return d; };
      // two faint strings where it was a moment ago, as a fast string looks to the eye
      if (since > 0) for (const [late, o] of [[0.07, 0.22], [0.035, 0.4]]) add('path', { d: path(late), 'stroke-width': thick, opacity: (o * fade * still).toFixed(3) });
      add('path', { d: path(0), 'stroke-width': thick, opacity: fade.toFixed(3) });
      for (const x of [x0, x1]) add('circle', { cx: x, cy: base, r: thick * 2.2, opacity: fade.toFixed(3) });
      if (q >= 1) return;
      const placed = line.letters.map((L, i) => {
        const mid = L.x + L.w / 2, turn = Math.atan((at(mid + 2) - at(mid - 2)) / 4) * 0.8;
        g.font = `${L.cs.fontStyle} ${L.cs.fontWeight} ${L.em}px ${L.cs.fontFamily}`;
        const m = g.measureText(L.cs.textTransform === 'uppercase' ? L.ch.toUpperCase() : L.ch);
        const me = { L, i, mid, turn, dy: at(mid), top: L.base - m.actualBoundingBoxAscent, low: L.base + m.actualBoundingBoxDescent };
        // never into the line above: where the two stand over each other, keep the ink apart as measured
        let push = 0;
        for (const up of above) {
          const from = Math.max(L.x, up.L.x), to = Math.min(L.x + L.w, up.L.x + up.L.w);
          if (to <= from) continue;
          const gap = Math.min(me.top - up.low, em * 0.04);
          for (const x of [from, to]) push = Math.max(push, up.low + up.dy + (x - up.mid) * Math.sin(up.turn) + gap - (me.top + me.dy + (x - mid) * Math.sin(turn)));
        }
        me.dy += push;
        return me;
      });
      for (const { L, i, turn, dy } of placed) {
        const s = stamp(el, L);
        s.style.opacity = String(smooth((q - (i / line.letters.length) * 0.07) / 0.09));
        s.style.transformOrigin = `50% ${L.base - L.y}px`;
        s.style.translate = `0 ${dy.toFixed(2)}px`;
        s.style.rotate = `${turn.toFixed(4)}rad`;
      }
      above = placed;
    });
    el.prepend(svg);
  },
};
