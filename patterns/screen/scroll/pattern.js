// screen/scroll: glides a captured page (mm capture site) from wherever the screen is to a mark or
// a css px offset, eased with the style's move curve. `settle` adds a small momentum overshoot near
// the end, bounded by the style's motion.overshootMax and back to the exact target at p = 1. The
// target is clamped to the page, so a page shorter than the screen never moves.
// With `hand` a finger drags the page, lets go and it coasts, or a wheel's notches add up into one glide. With `axis: x`
// a still picture several screens wide turns one screen per flick. With `bounce` it runs past the end and springs back.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const GRAB = 0.3, COAST = 3;   // the share of the action the finger is down, and how sharply the page then slows
// how far the finger has pulled the page at the release, so that the coast leaves at exactly the finger's speed
const HELD = (COAST * GRAB) / (2 * (1 - GRAB) + COAST * GRAB);

/** The share of the way a finger has taken the page: pulled faster and faster, let go, coasting to a stop. */
export function flung(p) {
  if (p <= GRAB) return HELD * clamp01(p / GRAB) ** 2;
  return HELD + (1 - HELD) * (1 - (1 - clamp01((p - GRAB) / (1 - GRAB))) ** COAST);
}

/** The share of the way after `n` wheel notches, each a short ease of its own that starts before the last has ended. */
export function notched(p, n) {
  const gap = n > 1 ? 0.6 / (n - 1) : 0, len = 1 - gap * (n - 1);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += 1 - (1 - clamp01((p - i * gap) / len)) ** 3;
  return sum / n;
}

/** Screens turned after p of a move of `n` flicks, each one screen and at rest before the next. */
const flickAt = (p, n) => { const x = clamp01(p) * n, i = Math.min(n - 1, Math.floor(x)); return { i, q: clamp01((x - i) / 0.85) }; };

// past an end the page keeps going a little and comes back: nothing for the first half, a swell, then nothing
const over = (p, k) => k * Math.sin(Math.PI * clamp01((p - 0.5) / 0.5)) ** 2;

export function targetY(state, to, align, box) {
  const meta = state.content.meta;
  const k = box.w / meta.viewport.w;
  const visible = box.h / k;
  const max = Math.max(0, meta.height - visible);
  let y;
  if (typeof to === 'number' || /^-?\d+(\.\d+)?$/.test(String(to))) y = Number(to);
  else {
    const m = meta.marks?.[to];
    if (!m) return { y: Math.min(max, Math.max(0, state.scrollY)), max };   // G-PATTERN-REF names the unknown mark
    y = align === 'center' ? m.y + m.h / 2 - visible / 2 : m.y;
  }
  return { y: Math.min(max, Math.max(0, y)), max };
}

export default {
  name: 'scroll',
  group: 'screen',
  dur: 'slow',
  params: {
    to: { type: 'string', default: '0', meaning: 'a mark label from media.json, or a page offset in css px; with axis x, the screen to stop on, from 1' },
    align: { type: 'enum', values: ['top', 'center'], default: 'top', meaning: 'where the mark lands on the screen' },
    settle: { type: 'number', default: 0.4, meaning: 'momentum overshoot near the end, 0 to 1, times motion.overshootMax (hand none)' },
    hand: { type: 'enum', values: ['none', 'finger', 'wheel'], default: 'none', meaning: 'what moves the page: none glides; finger drags, lets go and it coasts; wheel steps add up' },
    notches: { type: 'number', default: 4, meaning: 'hand wheel: how many steps of the wheel (2 to 8)' },
    axis: { type: 'enum', values: ['y', 'x'], default: 'y', meaning: 'x turns sideways through a still picture several screens wide, one screen per flick' },
    screens: { type: 'number', default: 3, meaning: 'axis x: how many screens wide the picture is (2 to 8)' },
    bounce: { type: 'number', default: 0, meaning: 'at the first or last place, runs past and springs back, 0 to 1' },
  },
  reduce(state, p, ctx) {
    const prm = ctx.params, bounce = num(prm.bounce, 0, 0, 1);
    if (prm.axis === 'x') {
      if (state.content.kind !== 'still') return state;
      const screens = Math.round(num(prm.screens, 3, 2, 8)), from = state.screenX ?? 0;
      const to = Math.round(num(prm.to, screens, 1, screens)) - 1, n = Math.max(1, Math.abs(Math.round(to - from)));
      const end = to === screens - 1 ? 1 : to === 0 ? -1 : 0;
      const { i, q } = flickAt(p, n), next = { ...state, screens, screenX: from + ((to - from) * (i + flung(q))) / n, overX: -end * over(p, bounce * 0.14), overY: 0 };
      if (prm.hand === 'finger') next.touch = { q: q / GRAB, way: to < from ? -1 : 1 };
      return next;
    }
    if (state.content.kind !== 'page') return state;
    const { y: to, max } = targetY(state, prm.to, prm.align, ctx.box);
    const from = state.scrollY;
    let y;
    if (prm.hand === 'finger') y = from + (to - from) * flung(p);
    else if (prm.hand === 'wheel') y = from + (to - from) * notched(p, Math.round(num(prm.notches, 4, 2, 8)));
    else {
      const settle = Math.min(1, Math.max(0, Number(prm.settle) || 0));
      const bump = settle * (ctx.style.motion.overshootMax ?? 0) * Math.sin(Math.PI * clamp01((p - 0.55) / 0.45));
      y = from + (to - from) * (ctx.ease('move', p) + bump);
    }
    const next = { ...state, scrollY: Math.min(max, Math.max(0, y)) };
    if (prm.hand === 'finger') next.touch = { q: p / GRAB, way: to < from ? -1 : 1 };
    if (bounce > 0) Object.assign(next, { overX: 0, overY: max > 0 && (to >= max - 0.5 || to <= 0.5) && to !== from ? (to > from ? -1 : 1) * over(p, bounce * 0.1) : 0 });
    return next;
  },
  // sideways and past-the-end places are this pattern's own: the kit puts the content's style back on every seek
  paint(screenEl, state) {
    if (state.screenX === undefined && state.overY === undefined) return;
    for (const el of screenEl.querySelectorAll('.mm-screen__content')) {
      if (el.style.visibility === 'hidden') continue;
      const w = screenEl.clientWidth, h = screenEl.clientHeight;
      const x = -(state.screenX ?? 0) * w + (state.overX ?? 0) * w, y = (state.overY ?? 0) * h;
      if (state.screens) el.style.width = `${state.screens * 100}%`;
      if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) el.style.transform = `translate(${Math.round(x * 100) / 100}px, ${Math.round(y * 100) / 100}px)`;
    }
  },
  // the finger: down for the pull, then lifted off as the page coasts on
  draw(el, p, ctx) {
    el.replaceChildren();
    const touch = ctx.state.touch;
    if (ctx.params.hand !== 'finger' || !touch || touch.q >= 1.4 || p >= 1) return;
    const sideways = ctx.params.axis === 'x', pull = clamp01(touch.q) ** 2, dot = el.ownerDocument.createElement('i');
    dot.className = 'mm-scroll-finger';
    dot.style.left = `${sideways ? 50 + (28 - 46 * pull) * touch.way : 62}%`;
    dot.style.top = `${sideways ? 62 : 55 + (18 - 36 * pull) * touch.way}%`;
    dot.style.opacity = String(Math.round(Math.min(clamp01(touch.q * 5), clamp01((1.4 - touch.q) * 2.5)) * 1000) / 1000);
    el.append(dot);
  },
};
