// What the moving backgrounds (patterns/grounds/) share: a soft canvas behind the scene, the brand's roles as
// numbers, and a noise that comes back to where it began. Nothing here reads a clock.
import { random } from './random.js';
import { luminance } from './scheme.js';

const cache = new Map();
/** A palette role as [r, g, b], read where `el` stands, so a scene that wears the palette inverted gives its own. */
export function roleRgb(el, role) {
  const css = el.ownerDocument.defaultView.getComputedStyle(el).getPropertyValue(`--mm-color-${role}`).trim();
  if (!cache.has(css)) {
    const x = Object.assign(el.ownerDocument.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    x.fillStyle = css;
    x.fillRect(0, 0, 1, 1);
    cache.set(css, [...x.getImageData(0, 0, 1, 1).data].slice(0, 3));
  }
  return cache.get(css);
}

const KEEP = 8, OPEN = 2.6;
/**
 * The most of `role` (0 to 1) that may lie over the canvas while the main text keeps KEEP:1 (or, where the palette gives less, nine tenths of what it gives): a background's strength 1.
 * `open`: for a pattern whose module says `quiet: true`, where the kit softens the background behind the words (quietFor), so the rest may be bolder.
 */
export function roomFor(el, role, open = false) {
  const [canvas, ink, rgb] = ['canvas', 'ink', role].map((r) => roleRgb(el, r)), key = `room ${open} ${canvas} ${ink} ${rgb}`;
  if (!cache.has(key)) {
    const lum = (c) => luminance(`#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`), text = lum(ink);
    const reads = (s) => { const l = lum(canvas.map((v, i) => v + (rgb[i] - v) * s)); return (Math.max(l, text) + 0.05) / (Math.min(l, text) + 0.05); };
    const keep = Math.min(open ? OPEN : KEEP, 0.9 * reads(0));
    let s = 0;
    while (s < 1 && reads(s + 0.01) >= keep) s += 0.01;
    cache.set(key, Math.min(1, s));
  }
  return cache.get(key);
}

/** How much of the canvas covers an open background behind words, so that `roles` at their open strength are back at what words allow. */
export const quietFor = (el, roles) => 1 - Math.min(1, ...roles.map((r) => roomFor(el, r) / Math.max(0.01, roomFor(el, r, true))));

/** Lays soft patches of the canvas over background `el` where `camera`'s words stand, measured once before anything moves. `w`: the frame's width. */
export function quietWords(el, camera, w, roles) {
  const k = quietFor(el, roles), of = el.getBoundingClientRect(), scale = of.width / w || 1, doc = el.ownerDocument;
  if (k <= 0) return;
  el.style.isolation = 'isolate';   // the patches stay under the words
  for (const slot of camera.querySelectorAll('[data-slot][data-fx]')) {
    const range = doc.createRange();
    range.selectNodeContents(slot);
    const b = range.getBoundingClientRect(), size = parseFloat(doc.defaultView.getComputedStyle(slot).fontSize), soft = Math.max(28, size * 0.7), out = soft * 1.5;
    if (!slot.textContent.trim() || b.width < 1) continue;
    const q = doc.createElement('i');
    q.style.cssText = `position:absolute;z-index:1;background:var(--mm-color-canvas);opacity:${k.toFixed(3)};filter:blur(${soft}px);border-radius:${out}px;left:${(b.left - of.left) / scale - out}px;top:${(b.top - of.top) / scale - out}px;width:${b.width / scale + out * 2}px;height:${b.height / scale + out * 2}px`;
    el.append(q);
  }
}

/** The background's one canvas, `cols` wide in the frame's shape and stretched over it: few columns are soft and quick, the frame's own width is sharp. */
export function groundCanvas(el, w, h, cols = w) {
  let c = el.querySelector(':scope > canvas');
  if (!c) { c = el.ownerDocument.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(c); }
  const W = Math.round(cols), H = Math.max(1, Math.round((cols * h) / w));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, W, H);
  return { c, x, W, H };
}

const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const SIZE = 256;
/**
 * A smooth noise n(x, y, lap) in 0..1 from `seed`; `lap` 0..1 goes once round, and n(x, y, 1) is n(x, y, 0), so a
 * background drawn at lap = t / cycle closes its loop. `reach`: how much changes on the way round.
 */
export function loopNoise(seed = 1, reach = 1) {
  const rnd = random(seed), table = Float64Array.from({ length: SIZE }, () => rnd()), order = Array.from({ length: SIZE }, (_, i) => i);
  for (let i = SIZE - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const at = (x, y, z) => table[order[(order[(order[x & 255] + y) & 255] + z) & 255]];
  const value = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z), mix = (a, b, k) => a + (b - a) * k;
    const face = (k) => mix(mix(at(X, Y, k), at(X + 1, Y, k), u), mix(at(X, Y + 1, k), at(X + 1, Y + 1, k), u), v);
    return mix(face(Z), face(Z + 1), w);
  };
  return (x, y, lap) => {
    const a = 2 * Math.PI * (lap - Math.floor(lap));
    return (value(x + reach * Math.cos(a) + 31, y + 7, reach * Math.sin(a) + 11) + value(x - 53, y + reach * Math.sin(a) + 3, reach * Math.cos(a) + 71)) / 2;
  };
}
