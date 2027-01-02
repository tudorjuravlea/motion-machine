// The library's small films: each card's own iframe (preview.html), at most MAX mounted, only the ones on
// screen, all drawn by one clock. With reduced motion, and for 3D and recordings, a card stands still and
// plays while it is pointed at or focused.
import { windowOf } from '../library-pick.js';

export const MAX = 12;
export const SIZES = { '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350], '16x9': [1920, 1080] };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Mounts `give` ({ story, style, base, patternsBase, format, of }) in `box`, framed on its element; { seek, window, destroy }. */
export function mountPreview(box, give) {
  const [w, h] = SIZES[give.format] ?? SIZES['16x9'], f = document.createElement('iframe');
  Object.assign(f, { title: '', tabIndex: -1, className: 'lib-frame', give });
  f.setAttribute('aria-hidden', 'true');
  let mm = null, gone = false;
  const ready = new Promise((ok, no) => { f.up = ok; f.down = (r) => no(new Error(r)); }).then((m) => {
    if (gone) return null;
    mm = m;
    const win = windowOf(m.schedule, give.of);
    m.seek(win.rest);
    place(m);
    f.classList.add('is-up');
    return win;
  });
  /** The whole frame in the box; for one element, closer, so its motion can be judged at this size. */
  function place(m) {
    const W = box.clientWidth, H = box.clientHeight, whole = Math.min(W / w, H / h);
    let s = whole, cx = w / 2, cy = h / 2;
    const b = give.of === 'cut' || give.of === 'scene' ? null : m.report().elements.filter((e) => e.visible).map((e) => e.box)
      .reduce((a, x) => (a ? { l: Math.min(a.l, x.x), t: Math.min(a.t, x.y), r: Math.max(a.r, x.x + x.w), b: Math.max(a.b, x.y + x.h) } : { l: x.x, t: x.y, r: x.x + x.w, b: x.y + x.h }), null);
    if (b && b.r > b.l && b.b > b.t) {
      s = Math.max(whole, Math.min((W * 0.74) / (b.r - b.l), (H * 0.56) / (b.b - b.t), whole * 4));
      const mid = (lo, hi, size, view) => (view >= size ? size / 2 : Math.min(size - view / 2, Math.max(view / 2, (lo + hi) / 2)));
      cx = mid(b.l, b.r, w, W / s); cy = mid(b.t, b.b, h, H / s);
    }
    Object.assign(f.style, { transform: `translate(${W / 2 - cx * s}px, ${H / 2 - cy * s}px) scale(${s})` });
  }
  Object.assign(f.style, { width: `${w}px`, height: `${h}px` });
  f.src = `preview.html?format=${give.format}`;
  box.append(f);
  return { ready, seek: (t) => mm?.seek(t), destroy() { gone = true; mm = null; f.remove(); } };
}

/** The cards on screen in `scroller`. `paused()` holds every card still (the film is playing). */
export function createCards(scroller, { paused }) {
  const cards = new Map();   // box -> { give, heavy, seen, live, win, started, on }
  let raf = 0, timer = 0;
  const io = new IntersectionObserver((list) => {
    for (const e of list) { const c = cards.get(e.target); if (c) c.seen = e.isIntersecting; }
    clearTimeout(timer); timer = setTimeout(settle, 60);
  }, { root: scroller, rootMargin: '40px' });

  function settle() {
    const show = [...cards].filter(([, c]) => c.seen).slice(0, MAX), keep = new Set(show.map(([b]) => b));
    for (const [box, c] of cards) if (c.live && !keep.has(box)) { c.live.destroy(); c.live = c.win = null; box.dataset.state = 'off'; }
    for (const [box, c] of show) {
      if (c.live || c.failed) continue;
      let live;
      box.dataset.state = 'loading';
      try { live = c.live = mountPreview(box, c.give()); } catch (e) { fail(box, c, e); continue; }
      live.ready.then((win) => { if (c.live !== live || !win) return; c.win = win; c.started = performance.now(); box.dataset.state = 'up'; }, (e) => { if (c.live === live) fail(box, c, e); });
    }
    if (!raf && cards.size) raf = requestAnimationFrame(tick);
  }
  function fail(box, c, e) {
    c.live?.destroy(); c.live = null; c.failed = true;
    box.dataset.state = 'failed';
    box.textContent = `Cannot play here: ${e.reason ?? e.message}`;
  }
  function tick(now) {
    raf = cards.size ? requestAnimationFrame(tick) : 0;
    if (document.hidden || paused()) return;
    for (const c of cards.values()) {
      if (!c.win) continue;
      const plays = c.on || !(c.heavy || calm.matches);
      if (!plays) { if (c.moved) { c.live.seek(c.win.rest); c.moved = false; } continue; }
      if (!c.moved) c.started = now;
      c.moved = true;
      const len = c.win.to - c.win.from;
      c.live.seek(Math.min(c.win.to, c.win.from + (((now - c.started) / 1000) % (len + 0.35))));
    }
  }
  return {
    /** A card's picture box: `give()` builds its film when it comes on screen; `host` is what is pointed at or focused. */
    add(box, { give, heavy, host }) {
      const c = { give, heavy, seen: false, live: null, win: null, on: false };
      cards.set(box, c);
      io.observe(box);
      for (const [ev, on] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) host.addEventListener(ev, () => { c.on = on; });
    },
    clear() { clearTimeout(timer); for (const [box, c] of cards) { io.unobserve(box); c.live?.destroy(); } cards.clear(); cancelAnimationFrame(raf); raf = 0; },
  };
}
