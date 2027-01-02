// ui/weather: a weather icon that is alive and loops softly: a sun turning its rays, a breathing cloud, falling rain
// and snow, streaming wind, a storm that flashes, drifting fog, a sun behind a passing cloud. One, or all eight.
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const f = (x) => x.toFixed(2);
const wave = (u, k = 1, o = 0) => Math.sin(TAU * (u * k + o));
const p = (d, cls = '', extra = '') => `<path d="${d}"${cls ? ` class="${cls}"` : ''}${extra}/>`;
const CLOUD = 'M-28 14C-42 14-44-6-29-9C-30-22-14-29-5-20C0-36 28-34 28-13C44-14 45 14 28 14Z';
const cloud = (x, y, s = 1, cls = 'cloud') => p(CLOUD, cls, ` transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"`);
const sun = (u, x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><circle class="sun" r="${f(15 + 0.8 * wave(u, 2))}"/>`
  + Array.from({ length: 8 }, (_, i) => p(`M0 -24V${f(-31 - 3.5 * wave(u, 2, i / 4))}`, 'hot', ` transform="rotate(${f(i * 45 + 90 * u)})"`)).join('') + '</g>';
const fall = (u, xs, y0, y1, turns, shape) => xs.map(([x, o]) => { const q = (u * turns + o) % 1; return `<g opacity="${f(clamp(Math.sin(q * Math.PI) * 1.8))}">${shape(x, y0 + (y1 - y0) * q, q)}</g>`; }).join('');
const flake = (u) => (x, y, q) => `<g transform="translate(${f(x + 3 * wave(q, 1, u))} ${f(y)}) rotate(${f(q * 120)})">${p('M0-5V5M-4.3-2.5L4.3 2.5M-4.3 2.5L4.3-2.5', 'hot thin')}</g>`;

const KINDS = {
  sun: (u) => sun(u, 0, 0, 1.25),
  cloud: (u) => `<g opacity="0.55">${cloud(13 + 4 * wave(u, 1, 0.5), -11, 0.72)}</g>${cloud(-4 + 3 * wave(u), 7 + 1.5 * wave(u, 2), 1.05)}`,
  rain: (u) => fall(u, [[-18, 0], [-3, 0.55], [12, 0.2], [25, 0.75], [-28, 0.4]], 6, 44, 3, (x, y) => p(`M${x} ${f(y)}l-3 8`, 'hot')) + cloud(1.5 * wave(u), -12),
  snow: (u) => fall(u, [[-24, 0], [-11, 0.55], [2, 0.25], [15, 0.8], [27, 0.4]], 9, 43, 1, flake(u)) + cloud(1.5 * wave(u), -12),
  storm: (u) => {
    // two quick flashes in a round, and the cloud jumps with them
    const flash = Math.max(...[0.18, 0.28].map((at) => (u >= at ? Math.exp(-(u - at) * 28) : 0)));
    return fall(u, [[-26, 0], [-14, 0.5], [20, 0.25], [30, 0.7]], 6, 42, 3, (x, y) => p(`M${x} ${f(y)}l-3 8`, 'thin hot'))
      + p('M6-2L-9 22H2L-6 44L17 15H5L13-2Z', 'bolt', ` opacity="${f(0.85 + 0.15 * flash)}" transform="translate(0 ${f(3 * flash)})"`)
      + `<g transform="translate(${f(1.5 * wave(u, 9) * flash)} 0)">${cloud(0, -14)}</g>`;
  },
  wind: (u) => [['M-40-14H12C28-14 28-34 15-32C8-31 7-24 12-22', 0, 'hot'], ['M-42 3H27C45 3 45 26 30 25C22 24 22 16 27 15', 0.33, ''], ['M-32 19H2C14 19 13 33 4 31', 0.66, 'hot']]
    .map(([d, o, cls]) => p(d, cls, ` pathLength="100" stroke-dasharray="74 26" stroke-dashoffset="${f(-100 * ((u + o) % 1))}"`)).join('')
    + fall(u, [[-6, 0.1], [4, 0.6]], 0, 1, 1, (x, y, q) => p('M0 0q6-6 11 0q-5 6-11 0Z', 'hot thin', ` transform="translate(${f(-46 + 88 * q)} ${f(x + 5 * wave(q, 2))}) rotate(${f(q * 360)})"`)),
  fog: (u) => cloud(2 * wave(u), -14) + [[12, -30, 26, ''], [23, -22, 34, 'hot'], [34, -32, 14, ''], [45, -14, 30, 'hot']]
    .map(([y, a, b, cls], i) => p(`M${a} ${y}H${b}`, cls, ` transform="translate(${f(7 * wave(u, 1, i * 0.23))} ${i > 2 ? -2 : 0})"`)).join(''),
  partly: (u) => sun(u, 12, -14, 0.9) + cloud(-6 + 7 * wave(u), 12, 0.92),
};
const NAMES = Object.keys(KINDS);

export default {
  name: 'weather',
  group: 'ui',
  dur: 6,
  params: {
    kind: { type: 'enum(sun|cloud|rain|snow|wind|storm|fog|partly|all)', default: 'partly', meaning: 'the weather, or all eight together' },
    words: { type: 'string', default: '', meaning: 'the words under the icons, separated by |, in the order shown; empty shows none' },
    cycle: { type: 'number', default: 4, meaning: 'seconds for one round; the beat holds whole rounds (2 to 12)' },
    coat: { type: 'boolean', default: true, meaning: 'clouds filled with the surface role, so they hide what is behind them; off is line only' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.6)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    const prm = ctx.params ?? {}, all = prm.kind === 'all', shown = all ? NAMES : [KINDS[prm.kind] ? prm.kind : 'partly'];
    const rounds = Math.max(1, Math.round(ctx.d / num(prm.cycle, 2, 12, 4))), u = ((elapsed(prog, ctx) / ctx.d) * rounds) % 1, words = listOf(prm.words);
    el.replaceChildren();
    const root = part(el, `mm-ui-weather${all ? ' mm-ui-weather--all' : ''}${prm.coat === false || prm.coat === 'false' ? ' mm-ui-weather--line' : ''}`);
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const grid = part(root, 'mm-ui-weather__grid'), w = 4.6 * num(prm.weight, 0.5, 1.6, 1);
    shown.forEach((name, i) => {
      const cell = part(grid, 'mm-ui-weather__cell');
      const svg = cell.appendChild(root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg'));
      svg.setAttribute('viewBox', '-52 -52 104 104');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.setProperty('--w', f(w));
      svg.innerHTML = KINDS[name]((u + (all ? (i * 3) / 8 : 0)) % 1);
      if (words[i]) part(cell, 'mm-ui-weather__word', words[i]);
    });
  },
};
