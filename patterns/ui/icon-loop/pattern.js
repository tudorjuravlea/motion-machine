// ui/icon-loop: an everyday object does its own job round and round, without a seam: two gears turn each other, a bell
// rings, a clock's hands go round, a pen writes a line, a cup steams, a rocket hovers on its flame. Or all six at once.
import { elapsed, part } from '../../../runtime/kit/ui.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const io = (x) => x * x * (3 - 2 * x);
const f = (x) => x.toFixed(2);
const p = (d, cls = '', extra = '') => `<path d="${d}"${cls ? ` class="${cls}"` : ''}${extra}/>`;
const c = (x, y, r, cls = '', extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0, r))}"${cls ? ` class="${cls}"` : ''}${extra}/>`;
const cog = (teeth, out, root) => { const pt = (r, q) => `${f(r * Math.sin(TAU * q))} ${f(-r * Math.cos(TAU * q))}`; return `M${Array.from({ length: teeth }, (_, i) => [[root, -0.33], [out, -0.18], [out, 0.18], [root, 0.33]].map(([r, o]) => pt(r, (i + o) / teeth)).join('L')).join('L')}Z`; };
const BIG = cog(9, 29, 22), SMALL = cog(6, 20, 13.5);

const OBJECTS = {
  // nine teeth drive six: in one turn of the large one the small one passes nine teeth, so both are home again
  gear: (u) => `<g transform="translate(-12 10) rotate(${f(360 * u)})">${p(BIG)}${c(0, 0, 8, 'hot')}</g>`
    + `<g transform="translate(23.5 -23) rotate(${f(-540 * u + 12)})">${p(SMALL, 'hot')}${c(0, 0, 4, 'hot')}</g>`,
  bell: (u) => {
    const ring = u < 0.72 ? Math.sin((u / 0.72) * Math.PI) : 0, a = 17 * ring * Math.sin(u * TAU * 5);
    const waves = [0, 1].map((i) => { const q = clamp((u - 0.1 - i * 0.12) / 0.55); return q > 0 && q < 1 ? `<g opacity="${f(Math.sin(q * Math.PI))}">${p(`M${f(-30 - 9 * q - i * 2)} -16q-7 10 0 20M${f(30 + 9 * q + i * 2)} -16q7 10 0 20`, 'hot')}</g>` : ''; }).join('');
    return `${waves}<g transform="rotate(${f(a)} 0 -30)">${p('M-25 17C-17 11-20-3-17-12C-12-27 12-27 17-12C20-3 17 11 25 17Z')}${p('M0-24V-31')}</g>`
      + c(-11 * ring * Math.sin(u * TAU * 5 - 1.1), 26, 5.5, 'dot');
  },
  clock: (u) => c(0, 0, 36) + [0, 1, 2, 3].map((i) => p('M0-29V-26', 'thin', ` transform="rotate(${i * 90})"`)).join('')
    + p('M0 0V-16', '', ` transform="rotate(${f(360 * u + 300)})"`) + p('M0 0V-24', 'hot', ` transform="rotate(${f(1440 * u)})"`) + c(0, 0, 3.5, 'dot'),
  pen: (u) => {
    // the line is written, stands a moment, is wiped from its start while the pen goes back
    const head = io(clamp(u / 0.62)), tail = io(clamp((u - 0.72) / 0.26));
    const y = (k) => 24 - 9 * Math.sin(k * TAU * 2.5) * Math.sin(Math.PI * clamp(k * 1.25)) - 5 * k;
    const pts = Array.from({ length: 41 }, (_, i) => tail + (head - tail) * (i / 40)).map((k) => `${f(-34 + 64 * k)} ${f(y(k))}`);
    const back = io(clamp((u - 0.66) / 0.32)), k = head * (1 - back), lift = 11 * Math.sin(Math.PI * back);
    return (head - tail > 0.005 ? p(`M${pts.join('L')}`, 'hot') : '')
      + `<g transform="translate(${f(-34 + 64 * k)} ${f(y(k) - lift)}) rotate(${f(36 + 5 * Math.sin(k * TAU * 2.5))})">${p('M0 0L-7-14V-50Q-7-55 0-55Q7-55 7-50V-14Z')}${p('M-7-14H7M-7-42H7', 'thin')}</g>`;
  },
  cup: (u) => {
    const steam = [-13, 1, 15].map((x, i) => {
      const q = (u * 2 + i * 0.37) % 1, y = -9 - 22 * q;
      const d = Array.from({ length: 13 }, (_, j) => { const s = j / 12; return `${f(x + 3.2 * Math.sin((s * 0.9 - q * 1.6 + i * 0.3) * TAU))} ${f(y - 20 * s)}`; }).join('L');
      return `<g opacity="${f(Math.sin(q * Math.PI) ** 0.7)}">${p(`M${d}`, 'hot')}</g>`;
    }).join('');
    return steam + p('M-27-3H21V20Q21 35 6 35H-12Q-27 35-27 20Z') + p('M21 5H26Q35 5 35 13T26 22H20') + p('M-36 43H30', 'thin');
  },
  rocket: (u) => {
    const bob = 3.5 * Math.sin(u * TAU * 2), lean = 2.5 * Math.sin(u * TAU), flame = 13 + 4 * Math.sin(u * TAU * 9) + 2.5 * Math.sin(u * TAU * 14 + 1);
    const stars = [[-34, 0], [31, 0.4], [-24, 0.7], [38, 0.15]].map(([x, o]) => { const q = (u * 2 + o) % 1; return `<g opacity="${f(Math.sin(q * Math.PI))}">${p(`M${x} ${f(-42 + 74 * q)}v7`, 'thin')}</g>`; }).join('');
    const puffs = [0, 1, 2, 3, 4].map((i) => { const q = (u * 3 + i / 5) % 1; return c((i % 2 ? 1 : -1) * 13 * q * (0.4 + (i % 3) * 0.3), 28 + 22 * q, 2 + 4 * q, 'puff', ` opacity="${f(1 - q)}"`); }).join('');
    return `${stars}${puffs}<g transform="translate(0 ${f(bob - 6)}) rotate(${f(lean)})">${p(`M-7 22Q-7 ${f(26 + flame * 0.5)} 0 ${f(23 + flame * 1.5)}Q7 ${f(26 + flame * 0.5)} 7 22Z`, 'dot')}`
      + p('M0-38C12-30 16-14 13 18H-13C-16-14-12-30 0-38Z') + c(0, -11, 7, 'hot') + p('M-13 2L-24 16V27L-12 18M13 2L24 16V27L12 18') + '</g>';
  },
};
const NAMES = Object.keys(OBJECTS);

export default {
  name: 'icon-loop',
  group: 'ui',
  dur: 6,
  params: {
    object: { type: 'enum(gear|bell|clock|pen|cup|rocket|all)', default: 'gear', meaning: 'which object works, or all six together' },
    cycle: { type: 'number', default: 3, meaning: 'seconds for one round; the beat holds whole rounds (1.5 to 10)' },
    word: { type: 'string', default: '', meaning: 'a word under a single object; empty shows none' },
    disc: { type: 'boolean', default: true, meaning: 'a soft disc of the accent behind each object' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.6)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    const prm = ctx.params ?? {}, all = prm.object === 'all', shown = all ? NAMES : [OBJECTS[prm.object] ? prm.object : 'gear'];
    const rounds = Math.max(1, Math.round(ctx.d / num(prm.cycle, 1.5, 10, 3))), u = ((elapsed(prog, ctx) / ctx.d) * rounds) % 1;
    el.replaceChildren();
    const root = part(el, `mm-ui-icon-loop${all ? ' mm-ui-icon-loop--all' : ''}`);
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const grid = part(root, 'mm-ui-icon-loop__grid'), w = 5.2 * num(prm.weight, 0.5, 1.6, 1);
    shown.forEach((name, i) => {
      const svg = grid.appendChild(root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg'));
      svg.setAttribute('viewBox', '-56 -56 112 112');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.setProperty('--w', f(w));
      svg.innerHTML = (prm.disc === false || prm.disc === 'false' ? '' : c(0, 0, 52, 'coat')) + `<g class="lines">${OBJECTS[name]((u + (all ? i / 6 : 0)) % 1)}</g>`;
    });
    if (!all && prm.word) part(root, 'mm-ui-icon-loop__word', String(prm.word));
  },
};
