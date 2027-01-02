// ui/moment on the beat's own picture or logo: the moments that peel and the one that turns to chrome, drawn over the
// image instead of their sample words. Each keeps its sample's length, resting place and sounds.
import { at, box, clip, ease, g, grad, mix, n2, path, poly, seg, wave } from '../../../runtime/kit/moments/core.js';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const W = 128, R = W / 2, SIDE = R + 10;
const image = (o, s = '') => `<image href="${attr(o.asset)}" x="${-R}" y="${-R}" width="${W}" height="${W}" preserveAspectRatio="xMidYMid meet"${s}/>`;
const frac = (x) => ((x % 1) + 1) % 1;

// the picture on a sticker with a cut edge, so a peel has a corner to take whatever shape the picture is
const die = (o) => box(0, 0, SIDE * 2, SIDE * 2, 14, { fill: 'card', stroke: 'mute', w: 1 }) + image(o);

/** The sticker's corner lifts along a diagonal, shows its backing in the accent, and lays down again. */
function corner(u, o) {
  const t = u * o.dur, k = at(t, 0.35, 0.85, 'io') * (1 - at(t, 1.95, 2.3, 'io'));
  if (k <= 0.03) return die(o);
  const c = 66 * k, S = SIDE, id = o.id('p'), back = o.id('b');
  // what is left lying: everything but the lower right corner; the flap is that corner folded over the crease
  return clip(id, poly([[-S - 2, -S - 2], [S + 2, -S - 2], [S + 2, S - c], [S - c, S + 2], [-S - 2, S + 2]], {})) + g({ clip: id }, die(o))
    + grad(back, [[0, 'paper'], [0.55, 'accent'], [1, 'accent']], [1, 1, 0, 0])
    + path(`M${n2(S - c)} ${S}Q${n2(S - c * 0.98)} ${n2(S - c * 0.62)} ${n2(S - c * 0.86)} ${n2(S - c * 0.86)}Q${n2(S - c * 0.62)} ${n2(S - c * 0.98)} ${S} ${n2(S - c)}Z`, { fill: `url(#${back})`, stroke: 'mute', w: 0.7 });
}

/** The whole sticker peels away and flies, and a fresh one is pressed on. */
function sticker(u, o) {
  const k = at(u, 0.1, 0.44, 'io'), fly = at(u, 0.42, 0.72, 'io'), land = seg(u, 0.7, 0.8), S = SIDE, cut = mix(2 * S, -2 * S, k), id = o.id('s');
  if (k <= 0) return die(o);
  const lying = k < 1 ? clip(id, poly([[-S - 4, -3 * S], [S + 4, -3 * S], [S + 4, cut - S], [-S - 4, cut + S]], {})) + g({ clip: id }, die(o)) : '';
  const curl = k > 0.06 && k < 0.94 ? clip(`${id}c`, box(0, 0, S * 2, S * 2, 14, {})) + g({ clip: `${id}c` }, path(`M${S} ${n2(cut - S)}Q-4 ${n2(cut - S * 0.8)} ${-S} ${n2(cut + S)}Z`, { fill: 'card', stroke: 'mute', w: 1.2 })) : '';
  const flying = u > 0.42 && fly < 1 ? g({ x: 24 * fly, y: -120 * fly, r: 22 * fly, op: 1 - ease.in(fly) }, die(o)) : '';
  const fresh = land > 0 ? g({ s: mix(1.3, 1, ease.over(land)), op: Math.min(1, land * 3) }, die(o)) : '';
  return lying + curl + flying + fresh;
}

/** The picture's own shape turns to polished metal of the brand's roles, and a glint runs across it. */
function chrome(u, o) {
  const id = o.id('m'), m = 0.56 + 0.07 * wave(u), x = mix(-170, 170, frac(u + 0.3)), shape = o.id('a');
  return `<mask id="${shape}" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160" style="mask-type:alpha">${image(o)}</mask>`
    + grad(id, [[0, 'mute', 0.8], [m - 0.26, 'paper'], [m - 0.03, 'mute'], [m, 'ink'], [m + 0.1, 'accent'], [m + 0.22, 'paper'], [1, 'mute']])
    // an edge in the ink role all round, as the word has, so pale metal still stands off a pale ground
    + [[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8], [-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([dx, dy]) => g({ x: dx, y: dy }, g({ mask: shape }, box(0, 0, W, W, 0, { fill: 'ink' })))).join('')
    + g({ mask: shape }, box(0, 0, W, W, 0, { fill: `url(#${id})` }), image(o, ' style="mix-blend-mode:luminosity" opacity="0.4"'),
      g({ x, kx: -28 }, box(0, 0, 17, 220, 0, { fill: 'paper', op: 0.75 }), box(18, 0, 5, 220, 0, { fill: 'paper', op: 0.6 })));
}

export const PICTURE = { 'buttons/peel': corner, 'year-change/peel': sticker, 'word-styles/chrome': chrome };
export const PICTURE_BOX = [160, 160];
