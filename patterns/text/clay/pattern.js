// text/clay: words modelled in clay: pressed flat, then pulled up to their height in a few poses, and
// handled again a few times a second like everything on the set. The letters are the brand's own face under the light
// and the finger marks of runtime/kit/clay.js; the text stays text.
import { hash } from '../../../runtime/kit/random.js';
import { clayFilter } from '../../../runtime/kit/clay.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const POSES = [[1.1, 0.16], [1.07, 0.42], [0.97, 1.1], [1.02, 0.95], [1, 1]];   // [width, height] of each pose

export default {
  name: 'clay',
  group: 'text',
  dur: 'standard',
  params: {
    dents: { type: 'number', default: 0.7, meaning: 'how deep the finger marks are, 0 to 2' },
  },
  at(el, p, ctx) {
    const q = ctx.d > 0 && ctx.u != null ? clamp01(ctx.u / ctx.d) : clamp01(p);
    el.style.opacity = q > 0 ? '' : '0';
    if (q <= 0) return;
    const [w, h] = POSES[q >= 1 ? POSES.length - 1 : Math.floor(q * (POSES.length - 1))];
    if (w !== 1 || h !== 1) { el.style.transformOrigin = '50% 100%'; el.style.transform = `scale(${w}, ${h})`; }
    const size = parseFloat(getComputedStyle(el).fontSize) || 40, key = hash(`${el.closest('[data-scene]')?.dataset.scene}/${el.dataset.slot}`), id = `mm-claytext-${key.toString(36)}`;
    const hand = ctx.deck ? 0 : Math.floor((ctx.t ?? 0) * 4 + 1e-6) % 3, holder = el.ownerDocument.createElement('span');
    holder.className = 'mm-clay__defs'; holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = `<svg width="0" height="0">${clayFilter(id, { unit: size * 0.036, dents: Number(ctx.params?.dents ?? 0.7), seed: (key % 500) + hand * 17, lift: 'var(--mm-color-canvas)' })}</svg>`;
    el.append(holder);
    el.style.filter = `url(#${id})`;
  },
};
