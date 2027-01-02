// What a drawing board adds to a moment (ui/spec-sheet, ui/moment-wall with `board`): measures written beside it while they change, and thin coats
// drawn as hatching.
import { circle, clamp, g, line, mix, n2, path, poly, text } from './core.js';

const arrow = (x, y, dir) => poly([[x, y], [x - 3.4 * dir, y - 1.3], [x - 3.4 * dir, y + 1.3]], { fill: 'mute' });

/** What is written beside the moment now: dimension lines, radii, the path of a hop, the cross on a tap. */
export function marks(list, size) {
  return list.map((m) => {
    if (m.dim) { const [a, b] = m.dim, c = (a + b) / 2, say = `${m.name ? `${m.name} ` : ''}${m.value}`, w = say.length * size * 0.62 + 4, out = b - a < w + 12; return [line(a, m.y - 5, a, m.y + 2, { stroke: 'mute', w: 0.6 }), line(b, m.y - 5, b, m.y + 2, { stroke: 'mute', w: 0.6 }), out ? line(a, m.y, b, m.y, { stroke: 'mute', w: 0.6 }) : line(a, m.y, c - w / 2, m.y, { stroke: 'mute', w: 0.6 }) + line(c + w / 2, m.y, b, m.y, { stroke: 'mute', w: 0.6 }), arrow(a, m.y, -1), arrow(b, m.y, 1), text(say, c, out ? m.y + size : m.y, size, { face: 'mono' })].join(''); }
    if (m.rise) { const [a, b] = m.rise, side = m.side ?? 1; return [line(m.x - 2, a, m.x + 2, a, { stroke: 'mute', w: 0.6 }), line(m.x, a, m.x, b, { stroke: 'mute', w: 0.6 }), line(m.x - 2, b, m.x + 2, b, { stroke: 'mute', w: 0.6 }), text(`${m.name} ${m.value}`, m.x + 4 * side, (a + b) / 2, size, { face: 'mono', ax: side > 0 ? 0 : 1 })].join(''); }
    if (m.hop) { const [a, b] = m.hop, h = Math.min(16, 5 + Math.abs(b - a) * 0.13), dir = Math.sign(b - a); return m.k <= 0 ? '' : path(`M${n2(a)} ${n2(m.y)}Q${n2((a + b) / 2)} ${n2(m.y - h * 1.6)} ${n2(mix(a, b, 0.97))} ${n2(m.y - 1)}`, { stroke: 'mute', w: 0.8, dash: '2.4 2', op: m.k < 0.95 ? 0.55 : 1 }) + (m.k >= 0.95 ? g({ x: b, y: m.y, r: 62 * dir }, arrow(0, 0, dir)) : ''); }
    if (m.note) return path(`M${m.from.map(n2).join(' ')}L${m.to.map(n2).join(' ')}h${m.to[0] < m.from[0] ? -5 : 5}`, { stroke: 'mute', w: 0.6 }) + text(m.note, m.to[0] + (m.to[0] < m.from[0] ? -7 : 7), m.to[1], size, { face: 'mono', ax: m.to[0] < m.from[0] ? 1 : 0 });
    if (m.ring) return circle(...m.ring, m.r, { stroke: 'mute', w: 0.6, dash: '1.6 1.4' }) + text(`${m.name} ${m.value}`, m.ring[0], m.ring[1] + m.r + size, size, { face: 'mono' });
    if (m.tap) { const [x, y] = m.tap, r = 7.5 - 1.6 * m.k; return g({ x, y, op: clamp(m.k * 1.6) }, circle(0, 0, r, { stroke: 'accent', w: 0.8, dash: '2 1.5' }), [0, 90, 180, 270].map((q) => g({ r: q }, line(0, -r - 3, 0, -r + 2.4, { stroke: 'accent', w: 0.8 }))).join('')); }
    return '';
  }).join('');
}
/** The hatching as an SVG pattern, and the element's thin coat (`soft`) painted with it. */
export function hatch(el, key) {
  el.style.setProperty('--mo-soft', `url(#mo-${key}-hatch)`);
  return `<pattern id="mo-${key}-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="3" height="3" class="mo-coat"/><path d="M0 0V3" class="mo-stroke"/></pattern>`;
}
