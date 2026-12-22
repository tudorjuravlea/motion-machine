// The things that can talk, drawn for the kit's character rig (runtime/kit/rig.js): a body, a face, two arms, two
// legs and a few parts of their own, every colour a palette role or a mix of two. Pure. The ground point is 0, 0
// and up is negative; a unit is about a tenth of the thing's height.
import { MOODS } from '../../../runtime/kit/rig.js';

const deep = { role: 'accent', mix: 'ink', share: 0.35 }, pale = { role: 'surface', mix: 'ink', share: 0.16 };
const legs = (x, y = -2) => [{ kind: 'leg', x: -x, y, width: 0.75 }, { kind: 'leg', x, y, width: 0.75 }];
const arms = (x, y, length = 2.2) => [{ kind: 'arm', x: -x, y, length, width: 0.7 }, { kind: 'arm', x, y, length, width: 0.7 }];
const thing = (box, body, face, limbs, parts) => ({ box, ground: [0, 0], views: { front: { body, face, limbs } }, parts: { limbs: 'ink', ...parts } });

export const THINGS = {
  mug: thing([9.4, 9.4], 'M-3.5 -8.4 H3.5 L3.1 -2 Q3 -1.4 2.4 -1.4 H-2.4 Q-3 -1.4 -3.1 -2 Z', { cx: 0, cy: -5.5, gap: 2.4, size: 1 }, [...legs(1.4), { kind: 'arm', x: -3.2, y: -4.4, length: 2.2, width: 0.7 }, { kind: 'arm', x: 3.2, y: -3.2, length: 2, width: 0.7 }], {
    body: 'accent',
    handle: { d: 'M3 -7.4 C6 -7.8 6 -3.7 2.9 -4.1', anchor: [3, -6], stroke: 0.75, color: 'accent', layer: 'back', swing: 0 },
    brew: { d: 'M-3.5 -8.4 C-3.5 -9.1 3.5 -9.1 3.5 -8.4 C3.5 -7.8 -3.5 -7.8 -3.5 -8.4 Z', anchor: [0, -8.4], color: 'ink', swing: 0 },
  }),
  calendar: thing([9, 9.6], 'M-3.9 -8.6 H3.9 Q4.3 -8.6 4.3 -8.2 V-1.9 Q4.3 -1.4 3.8 -1.4 H-3.8 Q-4.3 -1.4 -4.3 -1.9 V-8.2 Q-4.3 -8.6 -3.9 -8.6 Z', { cx: 0, cy: -4.8, gap: 2.6, size: 1 }, [...legs(1.8), ...arms(4.1, -4)], {
    body: 'surface', shade: pale,
    band: { d: 'M-3.9 -8.6 H3.9 Q4.3 -8.6 4.3 -8.2 V-6.7 H-4.3 V-8.2 Q-4.3 -8.6 -3.9 -8.6 Z', anchor: [0, -7.6], color: 'accent', swing: 0 },
    ringA: { d: 'M-2.2 -9.3 V-7.9', anchor: [-2.2, -8], stroke: 0.45, color: 'ink', swing: 0 }, ringB: { d: 'M2.2 -9.3 V-7.9', anchor: [2.2, -8], stroke: 0.45, color: 'ink', swing: 0 },
  }),
  envelope: thing([10.6, 8.4], 'M-4.6 -7.6 H4.6 Q4.9 -7.6 4.9 -7.2 V-1.8 Q4.9 -1.4 4.5 -1.4 H-4.5 Q-4.9 -1.4 -4.9 -1.8 V-7.2 Q-4.9 -7.6 -4.6 -7.6 Z', { cx: 0, cy: -3.6, gap: 2.4, size: 0.92 }, [...legs(2), ...arms(4.7, -3.6, 2)], {
    body: 'surface', shade: pale,
    flap: { d: 'M-4.7 -7.6 H4.7 L0.5 -4.9 Q0 -4.6 -0.5 -4.9 Z', anchor: [0, -7.6], color: 'accent', swing: 0 },
  }),
  battery: thing([7.4, 10], 'M-2.4 -8.8 H2.4 Q2.9 -8.8 2.9 -8.3 V-1.9 Q2.9 -1.4 2.4 -1.4 H-2.4 Q-2.9 -1.4 -2.9 -1.9 V-8.3 Q-2.9 -8.8 -2.4 -8.8 Z', { cx: 0, cy: -6.3, gap: 2.1, size: 0.9 }, [...legs(1.2), ...arms(2.8, -4.4)], {
    body: 'surface', shade: pale,
    cap: { d: 'M-1.1 -9.6 H1.1 V-8.8 H-1.1 Z', anchor: [0, -8.8], color: 'ink', layer: 'back', swing: 0 },
    charge: { d: 'M-2.4 -3.3 H2.4 V-1.9 H-2.4 Z', anchor: [0, -2.4], color: 'accent', swing: 0 },
  }),
  bulb: thing([9, 10.4], 'M0 -9.8 C-2.7 -9.8 -4.1 -7.9 -4.1 -6.2 C-4.1 -4.4 -2.4 -3.7 -2 -2.6 H2 C2.4 -3.7 4.1 -4.4 4.1 -6.2 C4.1 -7.9 2.7 -9.8 0 -9.8 Z', { cx: 0, cy: -6.6, gap: 2.3, size: 1 }, [...legs(0.9, -1.8), ...arms(3.2, -4.6)], {
    body: 'accent',
    screw: { d: 'M-1.8 -3 H1.8 L1.5 -1.4 H-1.5 Z', anchor: [0, -2.6], color: 'ink', swing: 0 },
  }),
  parcel: thing([10.6, 9.2], 'M-4.1 -7.4 H4.1 V-1.4 H-4.1 Z', { cx: 0, cy: -4.5, gap: 2.5, size: 1 }, [...legs(1.9), ...arms(4, -3.6)], {
    body: 'accent',
    flapA: { d: 'M-4.1 -7.4 L-5.7 -8.8 H-1.5 L-0.1 -7.4 Z', anchor: [-3, -7.4], color: deep, layer: 'back', swing: 0.25 }, flapB: { d: 'M4.1 -7.4 L5.7 -8.8 H1.5 L0.1 -7.4 Z', anchor: [3, -7.4], color: deep, layer: 'back', swing: 0.25 },
  }),
  plant: thing([10, 10.6], 'M-3.2 -5.8 H3.2 L2.5 -1.9 Q2.4 -1.4 1.9 -1.4 H-1.9 Q-2.4 -1.4 -2.5 -1.9 Z', { cx: 0, cy: -3.9, gap: 2, size: 0.85 }, [...legs(1.2), ...arms(2.9, -3.8, 2)], {
    body: 'accent',
    leafA: { d: 'M0 -5.6 C-3.4 -6 -4.8 -7.6 -4.7 -9.2 C-2.6 -9.2 -0.6 -8 0 -5.6 Z', anchor: [0, -5.6], color: deep, layer: 'back', swing: 0.8 }, leafB: { d: 'M0 -5.6 C3.4 -6 4.8 -7.6 4.7 -9.2 C2.6 -9.2 0.6 -8 0 -5.6 Z', anchor: [0, -5.6], color: deep, layer: 'back', swing: 0.8 },
    leafC: { d: 'M0 -5.6 C-1.7 -7.4 -1.5 -9.4 0 -10.6 C1.5 -9.4 1.7 -7.4 0 -5.6 Z', anchor: [0, -5.6], color: { role: 'accent', mix: 'ink', share: 0.5 }, layer: 'back', swing: 1 },
    rim: { d: 'M-3.6 -6.4 H3.6 V-5.4 H-3.6 Z', anchor: [0, -6], color: 'accent', swing: 0 },
  }),
};
export const NAMES = Object.keys(THINGS);
export { MOODS };

/** The syllables of a word, near enough for a mouth: its groups of vowels, a silent last e aside, at least one. */
export function syllables(word) {
  const w = String(word).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), digits = w.replace(/[^0-9]/g, '').length;
  return Math.max(1, digits * 1.5 | 0, (w.replace(/([^aeiouyl])e$/, '$1').match(/[aeiouy]+/g) ?? []).length);
}

/**
 * The mouth at `t` from the voice's words ({ text, at, end }, as the kit gives them): 'open' through the first half of each syllable, 'half' after it, ''
 * between words. Read on a grid of twelve drawings a second, as a hand-drawn mouth is.
 */
export function mouthAt(words, t) {
  const g = Math.floor(t * 12 + 1e-6) / 12, w = (words ?? []).find((x) => g >= x.at - 0.02 && g < x.end);
  if (!w) return '';
  const n = syllables(w.text), k = Math.max(0, (g - w.at) / Math.max(0.05, w.end - w.at)) * n;
  return k % 1 < 0.55 ? 'open' : 'half';
}
