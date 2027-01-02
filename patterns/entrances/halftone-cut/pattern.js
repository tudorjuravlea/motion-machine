// entrances/halftone-cut: a picture becomes a cut-out printed in coarse dots: black dots on white paper, the dot growing with the
// darkness of the picture under it, a rough white border round the cut shape, and a hard shadow down and to the right. It snaps in by
// a few whole steps (scale and a small turn, no fade), like a piece stuck down by hand. The picture is the `img` of the slot
// (a beat's `asset`, a photograph or a drawing); the dots are made by an SVG filter from the picture's own tones, so any
// picture takes it the same way, and the filter is a pure function of the picture and the params.
// Writes the filter on the `img` (kept at rest: the dots are the look), and scale and rotate on the slot while it arrives.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, Number.isFinite(n) && v !== '' && v != null ? n : d)); };
const r2 = (x) => Math.round(x * 100) / 100;

const params = {
  dot: { type: 'number', default: 16, meaning: 'the size of the printed dot grid, px of the page (1080 on its short side): 6 fine to 30 coarse' },
  border: { type: 'number', default: 16, meaning: 'the width of the white border round the cut shape, px of the page, 0 to 40' },
  rough: { type: 'number', default: 1, meaning: 'how ragged the border is, 0 (clean) to 2' },
  contrast: { type: 'number', default: 1.25, meaning: 'how hard the tones are pushed before they are printed, 0.6 to 2' },
  steps: { type: 'number', default: 4, meaning: 'how many whole steps the cut-out takes to snap in, 2 to 6' },
  ink: { type: 'enum(ink|accent)', default: 'ink', meaning: 'the colour of the printed dots: the ink role, or the accent for one spot-colour object' },
  develop: { type: 'boolean', default: false, meaning: 'after it lands, the dots swell and merge until they are the picture itself' },
  paper: { type: 'enum(surface|none)', default: 'surface', meaning: 'what the dots are printed on: pale paper with its white border, or nothing (the dots stand straight on the scene, with no border)' },
};

/** The tile of the dot grid as an SVG picture: five soft circles (one in the middle, one in each corner) whose opacity is the dot's reach. */
export function tileSvg(size) {
  const s = r2(size), h = r2(size / 2), r = h;
  const c = ([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><defs><radialGradient id="g"><stop offset="0" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>`
    + [[h, h], [0, 0], [s, 0], [0, s], [s, s]].map(c).join('') + '</svg>';
}

/** The filter that prints a picture as dots with a rough white border: an SVG `<filter>` as markup, with `id`. */
export function filterMarkup(id, o) {
  const dot = num(o.dot, 16, 6, 30), border = num(o.border, 16, 0, 40), rough = num(o.rough, 1, 0, 2), con = num(o.contrast, 1.25, 0.6, 2), seed = Math.round(num(o.seed, 3, 0, 999));
  const role = o.ink === 'accent' ? 'accent' : 'ink', bare = o.paper === 'none';
  const tile = `data:image/svg+xml;utf8,${encodeURIComponent(tileSvg(dot))}`;
  const grey = '0.2126 0.7152 0.0722 0 0';
  const grow = num(o.grow, 0, 0, 1);   // 0 the print, 1 the picture: the picture shows through dots that swell until they meet
  const photo = !(grow > 0) ? '' : grow >= 1 ? '<feMergeNode in="SourceGraphic"/>' : '<feMergeNode in="photo"/>';
  const through = !(grow > 0) || grow >= 1 ? ''
    : `<feComposite in="reach" in2="reach" operator="arithmetic" k1="0" k2="40" k3="0" k4="${r2(41.5 * grow - 40)}" result="swell"/>`
      + `<feColorMatrix in="swell" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="holes"/>`
      + `<feComposite in="SourceGraphic" in2="holes" operator="in" result="photo"/>`;
  return `<filter id="${id}" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB" primitiveUnits="userSpaceOnUse">`
    + `<feFlood style="flood-color:var(--mm-color-surface)" result="paper"/>`
    + `<feMerge result="flat"><feMergeNode in="paper"/><feMergeNode in="SourceGraphic"/></feMerge>`
    + `<feColorMatrix in="flat" type="matrix" values="${grey} ${grey} ${grey} 0 0 0 1 0" result="luma"/>`
    + `<feComponentTransfer in="luma" result="inv"><feFuncR type="linear" slope="${-con}" intercept="${r2(0.5 * con + 0.5)}"/><feFuncG type="linear" slope="${-con}" intercept="${r2(0.5 * con + 0.5)}"/><feFuncB type="linear" slope="${-con}" intercept="${r2(0.5 * con + 0.5)}"/></feComponentTransfer>`
    + `<feImage href="${tile}" x="0" y="0" width="${dot}" height="${dot}" preserveAspectRatio="none" result="t0"/>`
    + `<feTile in="t0" result="tile"/>`
    + `<feColorMatrix in="tile" type="matrix" values="0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 1" result="reach"/>`
    + `<feComposite in="reach" in2="inv" operator="arithmetic" k1="0" k2="40" k3="40" k4="-40" result="hard"/>`
    + `<feColorMatrix in="hard" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="dots"/>`
    + `<feFlood style="flood-color:var(--mm-color-${role})"/>`
    + `<feComposite in2="dots" operator="in" result="ink"/>`
    + through
    + `<feMerge result="print">${bare ? '' : '<feMergeNode in="paper"/>'}<feMergeNode in="ink"/>${photo}</feMerge>`
    + `<feComposite in="print" in2="SourceAlpha" operator="in" result="cut"/>`
    + (bare ? `<feMerge><feMergeNode in="cut"/></feMerge>`
      : `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(border * 0.75)}" result="soft"/>`
        + `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="1" seed="${seed}" result="noise"/>`
        + `<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="grain"/>`
        + `<feComposite in="soft" in2="grain" operator="arithmetic" k1="0" k2="1" k3="${r2(rough * 0.16)}" k4="${r2(-rough * 0.08)}" result="rough"/>`
        + `<feComponentTransfer in="rough" result="edge"><feFuncA type="linear" slope="9" intercept="-0.8"/></feComponentTransfer>`
        + `<feComposite in="paper" in2="edge" operator="in" result="rim"/>`
        + `<feMerge><feMergeNode in="rim"/><feMergeNode in="cut"/></feMerge>`)
    + `</filter>`;
}

export default {
  name: 'halftone-cut',
  group: 'entrances',
  dur: 'standard',
  params,
  at(el, p, ctx) {
    const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
    const img = el.querySelector?.('img');
    const doc = el.ownerDocument;
    if (img && doc) {
      const scene = el.closest?.('[data-scene]')?.dataset.scene ?? 's', id = `mm-ht-${scene}-${el.dataset.slot ?? 'x'}`.replace(/[^a-z0-9-]/gi, '-');
      const seed = (el.dataset.slot ?? '').split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7);
      const defs = doc.createElement('span');
      defs.className = 'mm-halftone__defs';
      // half a second after landing, over 1.6 s, in whole hundredths
      const grow = (prm.develop === true || prm.develop === 'true') && ctx.d > 0 ? Math.round(clamp01(((ctx.u ?? 0) - ctx.d - 0.5) / 1.6) * 100) / 100 : 0;
      defs.innerHTML = `<svg width="0" height="0" aria-hidden="true" focusable="false"><defs>${filterMarkup(id, { ...prm, seed, grow })}</defs></svg>`;
      el.append(defs);
      img.style.filter = prm.paper === 'none' ? `url(#${id})` : `url(#${id}) drop-shadow(var(--mm-space-2) var(--mm-space-2) 0 color-mix(in srgb, var(--mm-color-ink) 32%, transparent))`;
    }
    if (p >= 1) return;
    const steps = Math.round(num(prm.steps, 4, 2, 6)), q = Math.ceil(clamp01(p) * steps - 1e-9) / steps;
    const turn = (ctx.random() < 0.5 ? -1 : 1) * 5;
    el.style.scale = String(r2(1.12 - 0.12 * q));
    el.style.rotate = `${r2(turn * (1 - q))}deg`;
    if (q <= 0) el.style.opacity = '0';
  },
};
