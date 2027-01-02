// All the small interface moments, by set. `find('buttons/ripple')` gives one; the patterns ui/moment, ui/moment-wall and
// ui/spec-sheet draw them through `opts` and `loops`, so a moment looks and sounds the same wherever it stands.
import tabBars from './tab-bars.js';
import buttons from './buttons.js';
import folds from './folds.js';
import hovers from './hovers.js';
import buttonStyles from './button-styles.js';
import microButtons from './micro-buttons.js';
import icons from './icons.js';
import menus from './menus.js';
import details from './details.js';
import thinking from './thinking.js';
import numbers from './numbers.js';
import charts from './charts.js';
import priceCut from './price-cut.js';
import renderRing from './render-ring.js';
import lights from './lights.js';
import taps from './taps.js';
import watch from './watch.js';
import yearChange from './year-change.js';
import cursors from './cursors.js';
import success from './success.js';
import keyboards from './keyboards.js';
import textEffects from './text-effects.js';
import wordStyles from './word-styles.js';

export const SETS = Object.fromEntries([tabBars, buttons, hovers, buttonStyles, microButtons, icons, menus, details, thinking, numbers, charts, priceCut, renderRing, lights, taps, watch, yearChange, cursors, success, keyboards, textEffects, wordStyles, folds].map((s) => [s.name, s]));
export const KINDS = Object.values(SETS).flatMap((s) => Object.keys(s.items).map((k) => `${s.name}/${k}`));
/** One moment by `set/kind`: its own fields and the box it is drawn in. Throws with the names there are, so a typo is found at once. */
export function find(ref) {
  const [set, kind] = String(ref ?? '').trim().split('/'), s = SETS[set];
  if (!s) throw new Error(`moment: no set "${set}" (${Object.keys(SETS).join(', ')})`);
  if (!s.items[kind]) throw new Error(`moment: no "${kind}" in ${set} (${Object.keys(s.items).join(', ')})`);
  return { ref: `${set}/${kind}`, set, kind, box: s.box, ...s.items[kind] };
}
/** How a beat of d seconds plays a loop: a whole number of turns and then to `rest`, at a pace as near its own as that allows. */
export function loops(it, d, pace = 1) {
  const turns = Math.max(0, Math.round((d * pace) / it.dur - it.rest)), total = turns + it.rest || 1;
  return { total, u: (t) => { const q = Math.min(1, Math.max(0, t / d)) * total; return q >= total - 1e-9 ? it.rest : q % 1; }, times: () => it.hits.flatMap(([u, cue]) => Array.from({ length: Math.ceil(total) }, (_, k) => ({ t: ((k + u) / total) * d, cue }))).filter((h) => h.t < d).sort((a, b) => a.t - b.t) };
}
/** The sounds of a moment for a pattern's contactsOf; a thing that appears is the deep thump, never a high pop. */
export const heardAs = ({ t, cue }) => (cue === 'pop-in' ? { t, cue, variant: 'deep', levelDb: -5 } : { t, cue, levelDb: cue.startsWith('key') ? -6 : -3 });
const grounds = new Map();
/** Whether the ground is the darker of ground and ink: a lamp and a shadow need to know which of the two is the light. */
function groundIsDark(css, doc) {
  const key = `${css.getPropertyValue('--mm-color-canvas')}|${css.getPropertyValue('--mm-color-ink')}`;
  if (!grounds.has(key)) {
    const c = Object.assign(doc.createElement('canvas'), { width: 2, height: 1 }).getContext('2d', { willReadFrequently: true });
    key.split('|').forEach((v, i) => { c.fillStyle = v.trim(); c.fillRect(i, 0, 1, 1); });
    const d = c.getImageData(0, 0, 2, 1).data, l = (i) => 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2];
    grounds.set(key, l(0) < l(4));
  }
  return grounds.get(key);
}
let pen = null;
const faces = new WeakMap();
/** What a moment's draw is given in a page: its words, its own ids and how wide words are in the brand's faces. */
export function opts(el, it, key, words, extra = {}) {
  const win = el.ownerDocument.defaultView, css = win.getComputedStyle(el), cache = faces.get(el) ?? faces.set(el, new Map()).get(el);
  pen ??= el.ownerDocument.createElement('canvas').getContext('2d');
  const own = String(words ?? '').split('|').map((w) => w.trim()), given = own.some(Boolean);
  const dark = groundIsDark(css, el.ownerDocument), face = (f) => { const v = (n) => css.getPropertyValue(`--mm-${n}-${f}`).trim(); return { family: v('font'), weight: v('weight') || css.getPropertyValue('--mm-weight-text').trim() }; };
  return {
    ...extra, dur: it.dur, dark, w: given ? (it.words ?? own).map((w, i) => own[i] || w) : it.words ?? [], id: (x) => `mo-${key}-${x}`,
    m(str, size, { face: f = 'display', weight } = {}) {
      const k = `${f}|${weight ?? ''}|${str}`;
      if (!cache.has(k)) { const a = face(f); pen.font = `${weight ?? a.weight} 100px ${a.family}`; cache.set(k, pen.measureText(str).width / 100); }
      return cache.get(k) * size;
    },
  };
}
/** The moment as one SVG, its box fitted to the element it stands in; `mini`: one of many, so the words in it are part of the picture. */
export const svg = (it, body, cls = '', pad = 0, mini = false) => { const [w, h] = it.box; return `<svg class="mo ${cls}" viewBox="${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}" data-micro${mini ? ' data-mini' : ''}>${body}</svg>`; };
