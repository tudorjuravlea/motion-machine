// ui/foil-balloons: the letters of a short word float up on their strings as shiny foil balloons, overshoot, settle
// and bob, each on its own breath; once they have all arrived a glint runs across the word.
import { luminance } from '../../../runtime/kit/scheme.js';
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { spring } from '../../../runtime/kit/springs.js';
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const f = (x) => x.toFixed(2);
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const STAGGER = 0.14;

// where a string can be tied: the ink at the foot of the letter nearest its middle, as a share of the type size
const feet = new Map();
function foot(doc, font, ch) {
  const key = `${font} ${ch}`;
  if (!feet.has(key)) {
    const c = doc.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = c.canvas.height = 200;
    c.font = font; c.textAlign = 'center'; c.fillText(ch, 100, 140);
    const ink = c.getImageData(0, 133, 200, 9).data;
    let at = 0;
    for (let d = 0; d < 90; d++) {
      const x = [100 + d, 100 - d].find((col) => Array.from({ length: 9 }, (_, y) => ink[(y * 200 + col) * 4 + 3]).some((a) => a > 128));
      if (x !== undefined) { at = (x - 100 + Math.sign(x - 100) * 4) / 100; break; }
    }
    feet.set(key, at);
  }
  return feet.get(key);
}

export default {
  name: 'foil-balloons',
  group: 'ui',
  dur: 5,
  params: {
    word: { type: 'string', default: '', meaning: 'a short word or two; empty uses the slot text' },
    colors: { type: 'string', default: 'accent', meaning: 'the palette roles of the foil, letter by letter, separated by \\|' },
    puff: { type: 'number', default: 1, meaning: 'how inflated the letters are (0.4 to 1.6)' },
    strings: { type: 'number', default: 1, meaning: 'how long the strings hang (0 to 1.6)' },
    bob: { type: 'number', default: 1, meaning: 'how much they float once there (0 to 2)' },
    rise: { type: 'number', default: 1.2, meaning: 'seconds a balloon takes to come up (0.6 to 3)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    if (el.dataset.mmLabel === undefined) el.dataset.mmLabel = el.textContent.trim();
    const prm = ctx.params ?? {}, t = elapsed(prog, ctx), word = String(prm.word || el.dataset.mmLabel).trim();
    el.replaceChildren();
    if (!word) return;
    const root = part(el, 'mm-ui-foil'), W = root.offsetWidth, H = root.offsetHeight;
    if (!W || !H) return;
    const doc = el.ownerDocument, cs = doc.defaultView.getComputedStyle(root), pen = doc.createElement('canvas').getContext('2d');
    pen.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    const puff = num(prm.puff, 0.4, 1.6, 1), long = num(prm.strings, 0, 1.6, 1), bob = num(prm.bob, 0, 2, 1), rise = num(prm.rise, 0.6, 3, 1.2);

    // lines: a wide room keeps the words in one; a tall one gives each word its own
    const words = word.split(/\s+/), lines = W > H * 1.2 ? [words.join(' ')] : words;
    const wide = (s) => [...s].reduce((n, ch) => n + pen.measureText(ch).width / 100 + 0.17, 0);
    const em = Math.min((W * 0.94) / Math.max(...lines.map(wide)), (H * 0.86) / (lines.length * 1.05 + 0.75 * long)) * num(prm.size, 0.3, 1, 1);
    const top = (H - em * (lines.length * 1.05 + 0.75 * long)) / 2;

    // which of the canvas and the ink is the light one: the foil's shine takes it, its shade takes the other
    const lum = (r) => luminance(`#${roleRgb(root, r).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
    const [light, dark] = lum('canvas') > lum('ink') ? ['canvas', 'ink'] : ['ink', 'canvas'];
    const roles = listOf(prm.colors).length ? listOf(prm.colors) : ['accent'];
    const mix = (role, other, share) => `color-mix(in srgb, var(--mm-color-${role}) ${share}%, var(--mm-color-${other}))`;

    const id = `mm-foil-${el.closest('[data-scene]')?.dataset.scene ?? 's'}-${el.dataset.slot ?? ''}`;
    let defs = roles.map((r, k) => `<linearGradient id="${id}-g${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(-em * 0.76)}" x2="${f(em * 0.18)}" y2="${f(em * 0.06)}">`
      + [[0, mix(r, light, 45)], [0.3, mix(r, light, 90)], [0.5, mix(r, dark, 100)], [0.62, mix(r, dark, 66)], [0.72, mix(r, light, 60)], [0.86, mix(r, dark, 90)], [1, mix(r, dark, 70)]]
        .map(([at, c]) => `<stop offset="${at}" style="stop-color:${c}"/>`).join('') + '</linearGradient>').join('');
    // the shine: the letter's shape is blurred into a swell and lit from up and left
    defs += `<filter id="${id}-shine" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">`
      + `<feGaussianBlur in="SourceAlpha" stdDeviation="${f(em * 0.035 * puff)}" result="swell"/>`
      + `<feSpecularLighting in="swell" surfaceScale="${f(em * 0.09 * puff)}" specularConstant="0.9" specularExponent="22" style="lighting-color:var(--mm-color-${light})" result="spec"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>`
      + '<feComposite in="spec" in2="SourceAlpha" operator="in" result="lit"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="lit"/></feMerge></filter>';

    const total = lines.join('').replace(/ /g, '').length, arrived = 0.15 + (total - 1) * STAGGER + rise;
    const glint = clamp((t - arrived + 0.2) / 1.1), glintX = -W * 0.1 + W * 1.2 * glint;
    let body = '', tails = '', n = 0;
    lines.forEach((line, row) => {
      let x = (W - wide(line) * em) / 2;
      for (const ch of line) {
        const cw = (pen.measureText(ch).width / 100 + 0.17) * em, cx = x + cw / 2;
        x += cw;
        if (ch === ' ') continue;
        const i = n++, s = t - 0.15 - i * STAGGER;
        const up = s <= 0 ? 0 : spring(s, { bounce: 0.32, period: rise * 0.9 }), speed = s <= 0 ? 0 : (spring(s + 0.02, { bounce: 0.32, period: rise * 0.9 }) - up) / 0.02;
        const base = top + em * (0.82 + row * 1.05), calm = clamp(s / rise);
        const y = base + (H - base + em * 1.1) * (1 - up) + Math.sin(t * 2.1 + i * 1.7) * em * 0.03 * bob * calm;
        const tilt = Math.sin(t * 1.5 + i * 2.3) * 3.5 * bob * calm + (i % 2 ? 1 : -1) * speed * 3;
        const px = cx + Math.sin(t * 1.1 + i) * em * 0.012 * bob;
        const k = i % roles.length, paint = `url(#${id}-g${k})`, stroke = f(em * 0.075 * puff);
        const glyph = `<text x="0" y="0" text-anchor="middle">${esc(ch)}</text>`;
        const tie = foot(doc, pen.font, ch) * em, lean = (tilt * Math.PI) / 180;
        const kx = px + tie * Math.cos(lean) - em * 0.36 * Math.sin(lean), ky = y - em * 0.36 + tie * Math.sin(lean) + em * 0.36 * Math.cos(lean) + em * 0.035 * puff;
        const knot = `M${f(kx)} ${f(ky)}`;
        if (long > 0) {
          const len = em * (row < lines.length - 1 ? 0.25 : 0.75) * long, sway = Math.sin(t * 1.9 + i * 1.3) * em * 0.07 * bob - speed * (i % 2 ? 1 : -1) * em * 0.05;   // a higher line's strings stop above the next
          tails += `<path class="string" d="${knot}C${f(kx + sway)} ${f(ky + len * 0.35)} ${f(kx - sway)} ${f(ky + len * 0.65)} ${f(kx + sway * 0.4)} ${f(ky + len)}" stroke-width="${f(Math.max(1.5, em * 0.008))}"/>`;
        }
        defs += `<clipPath id="${id}-c${i}">${glyph}</clipPath>`;
        body += `<path d="${knot}l${f(-em * 0.032)} ${f(em * 0.055)}h${f(em * 0.064)}Z" style="fill:${mix(roles[k], dark, 80)}"/>`
          + `<g transform="translate(${f(px)} ${f(y)}) rotate(${f(tilt)} 0 ${f(-em * 0.36)})">`
          + `<g filter="url(#${id}-shine)" style="fill:${paint};stroke:${paint};stroke-width:${stroke}px">${glyph}</g>`
          + (glint > 0 && glint < 1 ? `<g clip-path="url(#${id}-c${i})"><path class="glint" style="fill:var(--mm-color-${light})" d="M${f(glintX - px)} ${f(-em)}h${f(em * 0.16)}l${f(-em * 0.4)} ${f(em * 1.2)}h${f(-em * 0.16)}Z"/></g>` : '')
          + '</g>';
      }
    });
    const svg = root.appendChild(doc.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', word);
    svg.style.fontSize = `${f(em)}px`;
    svg.innerHTML = `<defs>${defs}</defs>${tails}${body}`;
  },
};
