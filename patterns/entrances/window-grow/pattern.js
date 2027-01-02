// entrances/window-grow: a small rounded window onto the picture opens in the middle and grows
// until it fills the picture's frame. The picture behind it moves and shrinks less than the window does, so it is seen
// as a place beyond the window (from another spot the window drifts to the middle on a gentle arc); a rim in the accent and a soft shadow leave as the window arrives. Pure in p.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const mix = (a, b, k) => a + (b - a) * k;
const back = (x) => { const t = clamp01(x) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const swell = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const SPOTS = { center: [0.5, 0.5], left: [0.2, 0.5], right: [0.8, 0.5], 'top-left': [0.22, 0.28], 'top-right': [0.78, 0.28], 'bottom-left': [0.22, 0.72], 'bottom-right': [0.78, 0.72] };

/** The window at q in a w by h frame: its box, and the picture's scale and shift inside the frame. */
export function windowAt(q, w, h, { size, spot, lag, zoom, round }) {
  const open = back(q / 0.2), grow = swell(clamp01((q - 0.14) / 0.86)), drift = swell(clamp01((q - 0.12) / 0.7));
  const first = w * size, ww = mix(first * open, w, grow), wh = mix(Math.min(h * 0.8, first * 0.87) * open, h, grow);
  const [sx, sy] = SPOTS[spot] ?? SPOTS.center;
  const cx = w * mix(sx, 0.5, drift), cy = h * mix(sy, 0.5, drift) - Math.sin(Math.PI * drift) * h * 0.08 * (sx === 0.5 && sy === 0.5 ? 0 : 1);
  return {
    x: cx - ww / 2, y: cy - wh / 2, w: ww, h: wh,
    r: mix(Math.min(ww, wh) * 0.5 * round, 0, grow),
    scale: 1 + zoom * (1 - swell(clamp01((q - 0.1) / 0.9))),
    // the picture follows its window by only part of the way
    dx: (cx - w / 2) * (1 - lag), dy: (cy - h / 2) * (1 - lag), grow,
  };
}

const params = {
  size: { type: 'number', default: 0.45, meaning: 'how wide the window is before it grows, as a share of the picture\'s width (0.2 to 0.7)' },
  from: { type: 'enum(center|left|right|top-left|top-right|bottom-left|bottom-right)', default: 'center', meaning: 'where in the frame the window opens' },
  lag: { type: 'number', default: 0.65, meaning: 'how much slower the picture moves than its window, 0 (they move together) to 1 (the picture stays put)' },
  zoom: { type: 'number', default: 0.12, meaning: 'how much closer the picture is seen through the small window (0 to 0.8)' },
  round: { type: 'number', default: 0.6, meaning: 'how round the window is, 0 (square corners) to 1 (a pill)' },
  rim: { type: 'enum(accent|ink|surface|none)', default: 'accent', meaning: 'the palette role of the window\'s rim, or none' },
};

export default {
  name: 'window-grow',
  group: 'entrances',
  dur: 2,
  params,
  at(el, p, ctx) {
    if (p >= 1) return;
    const img = el.matches('img[src]') ? el : el.querySelector('img[src]');
    if (!img?.naturalWidth || !img.offsetWidth) return;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const v = (k) => ctx.params?.[k] ?? params[k].default;
    const doc = el.ownerDocument, host = img.parentElement, cs = doc.defaultView.getComputedStyle(el), w = img.offsetWidth, h = img.offsetHeight;
    const a = windowAt(q, w, h, { size: num(v('size'), 0.2, 0.7, 0.45), spot: v('from'), lag: num(v('lag'), 0, 1, 0.65), zoom: num(v('zoom'), 0, 0.8, 0.12), round: num(v('round'), 0, 1, 0.6) });
    const frame = parseFloat(cs.borderTopLeftRadius) || 0, rest = 1 - clamp01((a.grow - 0.55) / 0.45);
    const win = doc.createElement('div');
    win.className = 'mm-window';
    win.setAttribute('aria-hidden', 'true');
    const r = Math.max(a.r, frame * a.grow);
    Object.assign(win.style, { left: `${img.offsetLeft + a.x}px`, top: `${img.offsetTop + a.y}px`, width: `${Math.max(0, a.w)}px`, height: `${Math.max(0, a.h)}px`, borderRadius: `${r}px` });
    const view = doc.createElement('img');
    view.setAttribute('data-media', '');
    view.alt = '';
    view.src = img.getAttribute('src');
    // the picture never leaves the window bare: what it is shifted by, its scale covers
    const cover = Math.max(a.scale, 1 + 2 * Math.max(0, Math.abs(a.dx) + a.w / 2 - w / 2) / w, 1 + 2 * Math.max(0, Math.abs(a.dy) + a.h / 2 - h / 2) / h);
    const hold = (d, half, win2, mid) => Math.min(half - win2 + mid, Math.max(win2 - half + mid, d));
    const dx = hold(a.dx, (w * cover) / 2, a.w / 2, a.x + a.w / 2 - w / 2), dy = hold(a.dy, (h * cover) / 2, a.h / 2, a.y + a.h / 2 - h / 2);
    Object.assign(view.style, { left: `${(w - w * cover) / 2 + dx - a.x}px`, top: `${(h - h * cover) / 2 + dy - a.y}px`, width: `${w * cover}px`, height: `${h * cover}px`, objectFit: doc.defaultView.getComputedStyle(img).objectFit });
    win.append(view);
    if (v('rim') !== 'none') {
      const rim = doc.createElement('i');
      rim.style.borderColor = `var(--mm-color-${v('rim')})`;
      rim.style.borderWidth = `${Math.max(2, Math.min(w, h) * 0.012) * rest}px`;
      rim.style.opacity = String(rest);
      win.append(rim);
    }
    win.style.setProperty('--mm-window-lift', String(rest));
    if (doc.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    el.style.overflow = 'visible'; el.style.background = 'transparent'; img.style.visibility = 'hidden';
    host.append(win);
    ctx.afterSettle?.(() => view.decode().catch(() => {}));
  },
};
