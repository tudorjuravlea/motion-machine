// entrances/engrave: a picture made as an old-style line engraving, drawn on line by line. The picture is one of our own
// subjects (lamp, key, hand, ship, clock, eye, house, tree), built in burin.js and subjects.js from outlines and rows of
// hatching: the lines follow the form, their thickness follows a light from the upper left (a thin line in the light, a
// heavy one in the shadow, a second family of lines across the first in the darkest part), so the three tones come
// from line weight alone. Entrance p is the share of all the ink laid: the burin works at a steady pace from the first stroke
// to the last, a part's paper-coloured ground standing as its first line is cut. A pure function of p; at p = 1 the plate is whole.
// Writes one SVG filling the slot (the slot's own paper is the plate).
import { reveal } from './burin.js';
import { SUBJECTS, NAMES } from './subjects.js';

const NS = 'http://www.w3.org/2000/svg';
const params = {
  subject: { type: `enum(${NAMES.join('|')})`, default: 'lamp', meaning: 'which of our own drawings to engrave' },
  weight: { type: 'number', default: 1, meaning: 'how heavy the lines are, 0.6 (fine) to 1.5 (bold)' },
  drawS: { type: 'number', default: 2.4, meaning: 'seconds the burin takes from the first line to the last, 1 to 6' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const cache = new Map();

/** The parts of a subject at a line weight, built once and kept (the geometry does not depend on the clock). Pure given `rnd`. */
export function build(subject, weight, rnd) {
  const key = `${subject}|${weight}`;
  if (cache.has(key)) return cache.get(key);
  const make = SUBJECTS[subject] ?? SUBJECTS.lamp;
  const parts = make(rnd);
  for (const part of parts) for (const k of part.strokes) k.w = k.w.map((x) => x * weight);
  cache.set(key, parts);
  return parts;
}

export default {
  name: 'engrave',
  group: 'entrances',
  durationOf: (prm) => Math.min(6, Math.max(1, Number(prm?.drawS) || DEFAULTS.drawS)),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const weight = Math.min(1.5, Math.max(0.6, Number(prm.weight) || 1));
    const parts = build(String(prm.subject), weight, ctx.random);
    const r = reveal(parts, Math.min(1, Math.max(0, p)));
    const doc = el.ownerDocument;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-engrave');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');
    parts.forEach((part, i) => {
      if (r[i].fill && part.fill) {
        const f = doc.createElementNS(NS, 'path');
        f.setAttribute('class', 'mm-engrave__paper');
        f.setAttribute('d', part.fill);
        svg.append(f);
      }
      if (r[i].d) {
        const d = doc.createElementNS(NS, 'path');
        d.setAttribute('class', 'mm-engrave__ink');
        d.setAttribute('d', r[i].d);
        svg.append(d);
      }
    });
    el.append(svg);
  },
};
