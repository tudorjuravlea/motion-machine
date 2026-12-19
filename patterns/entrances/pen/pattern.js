// entrances/pen: what a layout draws inside the slot as strokes (every path with
// data-stroke and pathLength="1") is drawn by a pen, one after the other in document order, and the
// slot's words arrive as the pen lifts. A slot with no strokes is uncovered from left to right, as if
// written. A drawing is authored in its SVG's own viewBox and redrawn here in the px of its box, so a
// stretched drawing keeps an even line. Writes stroke-dash on the strokes, opacity on the words' holder, clip-path on a plain slot.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const pen = (x) => (1 - Math.cos(Math.PI * clamp01(x))) / 2;   // a pen lands and lifts softly

const params = {
  share: { type: 'number', default: 0.65, meaning: 'the share of the entrance the pen draws for, 0.3 to 1; the words arrive over the rest' },
};

/** An absolute path (M, L, C, Q, S, T, Z) with every x times kx and every y times ky. */
export function scalePath(d, kx, ky) {
  let i = 0;
  return String(d).replace(/-?\d*\.?\d+/g, (n) => String(Math.round(Number(n) * (i++ % 2 ? ky : kx) * 100) / 100));
}

// The drawing in the px of its box: the viewBox's shape no longer stretches the line.
function fit(svg) {
  const vb = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  const w = svg.clientWidth, h = svg.clientHeight;
  if (vb.length !== 4 || !(vb[2] > 0) || !(vb[3] > 0) || !w || !h) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  for (const s of svg.querySelectorAll('[data-stroke]')) s.setAttribute('d', scalePath(s.getAttribute('d'), w / vb[2], h / vb[3]));
}

export default {
  name: 'pen',
  group: 'entrances',
  dur: 'slow',
  params,
  at(el, p, ctx = {}) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const strokes = [...el.querySelectorAll('[data-stroke]')];
    if (!strokes.length) { el.style.clipPath = q >= 1 ? 'none' : `inset(-0.12em ${((1 - pen(q)) * 100).toFixed(3)}% -0.12em -0.12em)`; return; }
    for (const svg of new Set(strokes.map((s) => s.closest('svg')))) if (svg) fit(svg);
    const share = Math.min(1, Math.max(0.3, Number(ctx.params?.share ?? params.share.default)));
    const drawn = pen(q / share) * strokes.length;
    strokes.forEach((s, i) => {
      const k = q >= 1 ? 1 : clamp01(drawn - i);
      s.style.strokeDasharray = k >= 1 ? 'none' : '1 1';
      s.style.strokeDashoffset = k >= 1 ? '0' : String(Math.round((1 - k) * 1e4) / 1e4);
      s.style.visibility = k > 0 ? '' : 'hidden';   // a round cap would leave a dot
    });
    const words = el.querySelector(':scope > [data-text]');
    if (words) { const o = share >= 1 ? clamp01(q * 4 - 3) : clamp01((q - share * 0.8) / (1 - share * 0.8)); words.style.opacity = o >= 1 ? '' : o.toFixed(4); }
  },
};
