// text/masked-fill: the words are there as a faint outline and a fill rises inside the letterforms,
// bottom to top, led by a thin accent edge. The fill is a background clipped to the text, cloned
// per line box, so a wrapped slot fills every line together. At p = 1 the slot is its plain text
// again: nothing clipped, nothing left behind. Writes a span inside the slot.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

const params = {
  fill: { type: 'enum(ink|accent|drift|picture)', default: 'ink', meaning: 'what rises inside the letters: a colour, slowly drifting brand colours, or the picture of the beat\'s asset' },
  edge: { type: 'boolean', default: true, meaning: 'a thin accent edge leads the fill' },
};

function linear(ctx, p) {
  if (p >= 1) return 1;   // the kit calls an entrance finished within its tolerance of the end
  if (ctx.u != null && ctx.d > 0) return clamp01(ctx.u / ctx.d);
  return clamp01(p);
}

// A picture or drifting colours in the letters. They stay at rest and keep moving slowly; the outline under them (drawn from
// an attribute, so the words are in the page once) shows only while the fill is rising.
function painted(el, text, q, asset, u) {
  const doc = el.ownerDocument, box = doc.createElement('span'), paint = doc.createElement('span');
  box.className = 'mm-mf-stack';
  paint.className = 'mm-mf-paint';
  paint.textContent = text;
  const s = Math.sin(u * 0.55), c = Math.cos(u * 0.4);
  if (asset) {
    paint.style.backgroundImage = `url(${JSON.stringify(asset)})`;
    paint.style.backgroundSize = '115% auto';
    paint.style.backgroundPosition = `${(50 + 40 * s).toFixed(2)}% ${(50 + 30 * c).toFixed(2)}%`;
  } else {
    const blob = (x, y, colour) => `radial-gradient(30% 80% at ${x.toFixed(2)}% ${y.toFixed(2)}%, ${colour}, transparent)`;
    paint.style.backgroundImage = [blob(25 + 22 * s, 40 + 35 * c, 'var(--mm-color-ink)'), blob(72 + 20 * c, 62 - 30 * s, 'var(--mm-color-muted)'),
      'linear-gradient(var(--mm-accent-text), var(--mm-accent-text))'].join(', ');
  }
  if (q < 1) {
    const ghost = doc.createElement('span');
    ghost.className = 'mm-mf-ghost';
    ghost.dataset.t = text;
    ghost.setAttribute('aria-hidden', 'true');
    box.append(ghost);
    paint.style.clipPath = `inset(${((1 - q) * 100).toFixed(3)}% -0.1em -0.1em -0.1em)`;
  }
  box.append(paint);
  el.textContent = '';
  el.append(box);
}

export default {
  name: 'masked-fill',
  group: 'text',
  dur: 'slow',
  params,
  at(el, p, ctx) {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const q = linear(ctx, p);
    const fill = ctx.params?.fill;
    if (text && (fill === 'drift' || fill === 'picture')) { painted(el, text, q, fill === 'picture' ? el.dataset.asset : null, ctx.u ?? 0); return; }
    if (q >= 1 || !text) { el.textContent = text; return; }
    const own = getComputedStyle(el).color;   // the slot's own text colour (surfaceInk, accentInk …)
    const span = el.ownerDocument.createElement('span');
    span.className = 'mm-masked-fill';
    span.style.setProperty('--mm-mf-fill', own);
    span.textContent = text;
    el.textContent = '';
    el.append(span);
    span.style.setProperty('--mm-mf-p', q.toFixed(5));
    if (ctx.params?.fill === 'accent') span.dataset.fill = 'accent';
    if (ctx.params?.edge === false || ctx.params?.edge === 'false') span.dataset.edge = 'none';
  },
};
