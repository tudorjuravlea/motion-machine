// ui/icon-strike: a tool winds up, strikes and settles: a hammer, a stamp, a lightning bolt, a cursor's click. The
// hit is felt all round it: the floor ripples away from the blow, the small things beside it jump and tumble back.
import { elapsed, part } from '../../../runtime/kit/ui.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const f = (x) => x.toFixed(2);
const out = (x) => 1 - (1 - x) ** 3;
const p = (d, cls = '', extra = '') => `<path d="${d}"${cls ? ` class="${cls}"` : ''}${extra}/>`;
const FIRST = 0.35, UP = 0.55, DOWN = 0.12, FLOOR = 28;
// each tool, drawn where it strikes: `lift` is how far it is drawn back, 0 at the blow and 1 wound up
const TOOLS = {
  // a hammer seen from the side: the head across the end of a plain handle, turning round the handle's far end
  hammer: (lift) => `<g transform="rotate(${f(50 * lift)} 57 7)"><rect class="solid" x="9" y="2.5" width="52" height="9" rx="4.5"/>${p('M-8-14Q-8-17-5-17H5Q8-17 8-14V11H12V18Q12 21 9 21H-9Q-12 21-12 18V11H-8Z', 'solid')}${p('M-8-14Q-8-17-5-17H5Q8-17 8-14V11H12V18Q12 21 9 21H-9Q-12 21-12 18V11H-8Z', 'hot')}${p('M-8 11H8', 'hot')}</g>`,
  stamp: (lift) => `<g transform="translate(0 ${f(-34 * lift)}) rotate(${f(-13 * lift)} 0 10)"><circle class="solid" cy="-20" r="10"/>${p('M-5-12C-3-2-6 4-9 8H9C6 4 3-2 5-12Z', 'solid')}<rect class="hot" x="-19" y="8" width="38" height="14" rx="4"/>${p('M-16 27H16', 'hot')}</g>`,
  bolt: (lift) => `<g transform="translate(0 ${f(-30 * lift)}) translate(0 28) scale(${f(1 - 0.12 * lift)} ${f(1 + 0.1 * lift)}) translate(0 -28)">${p('M6-34L-17 2H-3L-8 28L18-9H3L15-34Z', 'hot')}</g>`,
  click: (lift) => { const down = clamp(1 - lift * 6); return `<rect class="hot key" x="-24" y="${f(10 + 7 * down)}" width="48" height="${f(18 - 7 * down)}" rx="${f(5.5)}"/>`
    + `<g transform="translate(${f(1 + 22 * lift)} ${f(13 + 7 * down - 40 * lift)}) scale(${f(0.78 - 0.08 * clamp(1 - lift * 5))})">${p('M0 0V30L8 23L13 35L20 32L15 21H26Z', 'solid')}</g>`; },
};
const THINGS = [[-50, 6.5, 'square'], [-35, 5, 'dot'], [-22, 4, 'tri'], [22, 4, 'dot'], [36, 6, 'tri'], [52, 5, 'square']];
const thing = (kind, r) => (kind === 'dot' ? `<circle r="${r}"/>` : kind === 'square' ? `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="1.2"/>` : p(`M0 ${-r}L${r * 1.15} ${r}H${-r * 1.15}Z`));

export default {
  name: 'icon-strike',
  group: 'ui',
  dur: 4,
  params: {
    tool: { type: 'enum(hammer|stamp|bolt|click)', default: 'hammer', meaning: 'what strikes; the beat\'s asset, your own icon or logo, takes its place and strikes as the stamp does' },
    word: { type: 'string', default: '', meaning: 'a word that the first blow knocks into view under the floor' },
    hits: { type: 'number', default: 2, meaning: 'how many times it strikes (1 to 5)' },
    every: { type: 'number', default: 1.6, meaning: 'seconds from one blow to the next (1.1 to 4)' },
    force: { type: 'number', default: 1, meaning: 'how hard: how far things fly and the floor bends (0.3 to 1.6)' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.6)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    const prm = ctx.params ?? {}, src = el.dataset.asset, tool = TOOLS[prm.tool] ? prm.tool : 'hammer';
    const every = num(prm.every, 1.1, 4, 1.6), hits = Math.round(num(prm.hits, 1, 5, 2)), force = num(prm.force, 0.3, 1.6, 1);
    const t = elapsed(prog, ctx) * Math.max(1, (FIRST + UP + DOWN + (hits - 1) * every + 1.1) / ctx.d);
    const blow = (i) => FIRST + UP + DOWN + i * every;
    const n = t < blow(0) ? 0 : Math.min(hits, 1 + Math.floor((t - blow(0)) / every)), s = n ? t - blow(n - 1) : -1;   // blows so far, and seconds since the last
    // drawn back slowly, held a moment, brought down fast; after the blow it rebounds a little and rests.
    // The hammer rests raised: it leaves the plate again and waits in the air
    const rest = tool === 'hammer' && !src ? 0.55 : 0, away = rest ? out(clamp((s - 0.12) / 0.45)) : 0;
    let lift = n ? rest * away + 0.16 * Math.abs(Math.sin(s * 15)) * Math.exp(-s * 9) * (rest ? 0 : 1) : rest;
    if (n < hits) { const w = t - (blow(n) - DOWN - UP); if (w > 0) lift = w < UP ? rest + (1 - rest) * out(clamp(w / (UP * 0.75))) : 1 - ((w - UP) / DOWN) ** 2; }
    lift = clamp(lift);
    const shake = n && s < 0.4 ? 2.4 * force * Math.sin(s * 55) * Math.exp(-s * 11) : 0;

    const floorAt = (x) => {
      if (!n) return FLOOR;
      const front = s * 95, near = x - Math.sign(x || 1) * front;
      return FLOOR + force * (6.5 * Math.exp(-s * 4.5) * Math.exp(-((near / 9) ** 2)) * Math.sin(near * 0.22 * Math.sign(x || 1) + 1.6) + 4 * Math.exp(-s * 10) * Math.exp(-((x / 20) ** 2)));
    };
    const floor = p(`M${Array.from({ length: 63 }, (_, i) => -62 + i * 2).map((x) => `${x} ${f(floorAt(x))}`).join('L')}`, 'floor');
    const things = THINGS.map(([x, r, kind], i) => {
      let up = 0, side = 0, turn = 0;
      for (let k = 0; k < n; k++) {
        const q = t - blow(k) - Math.abs(x) / 340, high = force * (36 - Math.abs(x) * 0.42) * (0.85 + ((i * 7) % 3) * 0.15), air = 2 * Math.sqrt((2 * high) / 620);
        if (q <= 0) continue;
        if (q < air) { up = Math.max(up, 4 * high * (q / air) * (1 - q / air)); side = Math.sin((Math.PI * q) / air) * Math.sign(x) * 4 * force; turn = (kind === 'dot' ? 0 : Math.sign(x) * 360 * (q / air)); }
        else if (q < air * 1.35) up = Math.max(up, 4 * high * 0.1 * ((q - air) / (air * 0.35)) * (1 - (q - air) / (air * 0.35)));
      }
      return `<g class="thing${i % 2 ? ' hot' : ''}" transform="translate(${f(x + side)} ${f(floorAt(x) - r - 2.4 - up)}) rotate(${f(turn)})">${thing(kind, r)}</g>`;
    }).join('');
    const hit = n && s < 0.38 ? s / 0.38 : 0, cy = tool === 'click' ? 20 : FLOOR;
    const burst = hit ? (tool === 'click' ? `<circle class="ring" cx="1" cy="${cy}" r="${f(10 + 34 * force * out(hit))}" stroke-width="${f(3.4 * (1 - hit))}"/>` : '')
      + [-178, -150, -122, -58, -30, -2].map((a) => { const r0 = 22 + 24 * force * out(hit), r1 = r0 + 11 * force * (1 - hit), c = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180); return p(`M${f(r0 * c)} ${f(cy - 2 + r0 * sn * 0.75)}L${f(r1 * c)} ${f(cy - 2 + r1 * sn * 0.75)}`, 'spark', ` stroke-width="${f(3.4 * (1 - hit))}"`); }).join('') : '';

    // the plate the hammer lands on gives a little with the floor, and the hammer with it while they touch
    const dip = floorAt(0) - FLOOR, plate = tool === 'hammer' && !src ? `<rect class="hot" x="-17" y="${f(21 + dip)}" width="34" height="7" rx="2.5"/>` : '';

    el.replaceChildren();
    const root = part(el, 'mm-ui-icon-strike');
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const svg = root.appendChild(root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('viewBox', '-66 -52 132 96');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--w', f(4.4 * num(prm.weight, 0.5, 1.6, 1)));
    const striker = src ? `<g transform="translate(0 ${f(-34 * lift)}) rotate(${f(-13 * lift)} 0 10)"><image href="${new URL(src, el.ownerDocument.baseURI).href}" x="-24" y="-20" width="48" height="48" preserveAspectRatio="xMidYMax meet"/></g>` : plate + (plate && lift < 0.02 ? `<g transform="translate(0 ${f(dip)})">${TOOLS[tool](lift)}</g>` : TOOLS[tool](lift));
    svg.innerHTML = `<g transform="translate(${f(shake * 0.4)} ${f(shake)})">${floor}${things}${striker}${burst}</g>`;
    if (src) ctx.afterSettle(() => Promise.all([...svg.querySelectorAll('image')].map((i) => i.decode().catch(() => {}))));

    if (prm.word) {
      const word = part(root, 'mm-ui-icon-strike__word', String(prm.word)), q = clamp((t - blow(0)) / 0.45);
      word.style.opacity = f(clamp(q * 3));
      if (q < 1) word.style.transform = `scale(${f(1 + 0.25 * Math.sin(q * Math.PI * 2) * (1 - q) + 0.15 * (1 - q))})`;
    }
  },
};
