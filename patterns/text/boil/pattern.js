// text/boil: words written by hand: uncovered from left to right as a pen would, then alive. Their edges wander
// by a fraction of the letter's size and shiver on the kit's boil clock, three drawings held in turn, as in
// a cartoon drawn on paper. The letters are the brand's own face, bent by a noise field; the text stays text.
import { hash } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export default {
  name: 'boil',
  group: 'text',
  dur: 'standard',
  params: {
    wander: { type: 'number', default: 1, meaning: 'how far the edges wander, 0 (the plain face) to 2 (a shaky hand)' },
    tilt: { type: 'number', default: -3, meaning: 'the line\'s slant in degrees, -8 to 8' },
  },
  at(el, p, ctx) {
    const q = ctx.d > 0 && ctx.u != null ? clamp01(ctx.u / ctx.d) : clamp01(p);
    // one line, as a hand writes a word: made smaller when the slot is narrower than the line
    let size = parseFloat(getComputedStyle(el).fontSize) || 40;
    el.style.whiteSpace = 'nowrap';
    const range = el.ownerDocument.createRange(); range.selectNodeContents(el);
    const cs = getComputedStyle(el), room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), k = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1, line = range.getBoundingClientRect().width / k;
    if (room > 0 && line > room) { size = Math.floor((size * room) / line); el.style.fontSize = `${size}px`; }
    const wander = Math.min(2, Math.max(0, Number(ctx.params?.wander ?? 1)));
    el.style.rotate = `${Math.min(8, Math.max(-8, Number(ctx.params?.tilt ?? -3)))}deg`;
    el.style.opacity = q > 0 ? '' : '0';
    if (q < 1) el.style.clipPath = `inset(-0.3em ${((1 - (1 - Math.cos(Math.PI * q)) / 2) * 106 - 3).toFixed(3)}% -0.3em -0.3em)`;
    if (!wander) return;
    const doc = el.ownerDocument, key = `${el.closest('[data-scene]')?.dataset.scene}/${el.dataset.slot}`, id = `mm-boil-${hash(key).toString(36)}`;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'mm-boil__defs');
    const f = doc.createElementNS(NS, 'filter'), n = doc.createElementNS(NS, 'feTurbulence'), m = doc.createElementNS(NS, 'feDisplacementMap');
    const set = (node, o) => { for (const [k, v] of Object.entries(o)) node.setAttribute(k, String(v)); };
    set(f, { id, x: '-5%', y: '-15%', width: '110%', height: '130%', 'color-interpolation-filters': 'sRGB' });
    set(n, { type: 'fractalNoise', baseFrequency: (1.7 / size).toFixed(5), numOctaves: 2, seed: (hash(key) % 900) + ctx.boil() * 31, result: 'n' });
    set(m, { in: 'SourceGraphic', in2: 'n', scale: (size * 0.11 * wander).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G' });
    f.append(n, m); svg.append(f); el.append(svg);
    el.style.filter = `url(#${id})`;
  },
};
