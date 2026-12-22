// entrances/thread: the one dashed thread of a film. It crosses its strip from the left edge to the right, and where it
// leaves one scene is where it enters the next: the height at each edge is a fixed function of the scene's place in the
// film (anchorY), and the curve between leaves flat at both ends, so the thread runs on from scene to scene, only the
// dashes being laid from the left as the entrance runs. Dashes are laid along a path measured from its start, so they
// do not slide as it grows. A pure function of p; at p = 1 the thread is whole.
// Writes one SVG filling the slot, a dashed path in the accent role.
const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

const params = {
  index: { type: 'number', default: -1, meaning: 'the scene\'s place in the film, from 0; -1 reads it from the page' },
  waves: { type: 'number', default: 1.5, meaning: 'how many ripples the thread makes in a scene, 0 to 4' },
  drawS: { type: 'number', default: 2.4, meaning: 'seconds the thread takes to cross, 0.8 to 6' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** Where the thread stands, as a share of the strip's height (0.2 to 0.8), when it leaves scene `k` (k = -1 is where the first scene's thread comes in). Pure. */
export function anchorY(k) {
  return 0.5 + 0.28 * Math.sin(1.9 * k + 0.6) * Math.cos(0.7 * k + 0.2);
}

/** The height (a share of the strip) of the thread of scene `k` at `x` across the strip (0 to 1): from the end of the last scene to the end of this one, flat at both edges, rippling between. Pure. */
export function threadY(k, x, waves = 1.5) {
  const a = anchorY(k - 1), b = anchorY(k), u = clamp01(x);
  return a + (b - a) * smooth(u) + 0.1 * Math.sin(Math.PI * u) ** 1 * Math.sin(2 * Math.PI * waves * u) * Math.sin(Math.PI * u);
}

/** The points of the thread of scene `k` across a strip `w` wide and `h` high, up to share `q` of its length across: a run `[x, y]` every few units. Pure. */
export function trace(k, w, h, q, waves = 1.5, step = 6) {
  const n = Math.max(2, Math.ceil(w / step)), last = Math.floor(clamp01(q) * n), pts = [];
  for (let i = 0; i <= last; i++) pts.push([(w * i) / n, h * threadY(k, i / n, waves)]);
  if (last < n && q > 0) { const u = clamp01(q); pts.push([w * u, h * threadY(k, u, waves)]); }
  return pts;
}

function indexOf(el, given) {
  if (given >= 0) return given;
  const sc = el.closest('[data-scene]');
  const all = sc && sc.parentNode ? Array.from(sc.parentNode.querySelectorAll(':scope > [data-scene]')) : [];
  const i = all.indexOf(sc);
  return i < 0 ? 0 : i;
}

export default {
  name: 'thread',
  group: 'entrances',
  durationOf: (prm) => Math.min(6, Math.max(0.8, Number(prm?.drawS) || DEFAULTS.drawS)),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const k = indexOf(el, Math.round(Number(prm.index)));
    const waves = Math.min(4, Math.max(0, Number(prm.waves)));
    const pts = trace(k, w, h, clamp01(p), waves);
    if (pts.length < 2) return;
    const doc = el.ownerDocument;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-thread');
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-hidden', 'true');
    const path = doc.createElementNS(NS, 'path');
    path.setAttribute('d', `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`);
    svg.append(path);
    el.append(svg);
  },
};
