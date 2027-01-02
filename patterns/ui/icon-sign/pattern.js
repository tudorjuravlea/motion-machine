// ui/icon-sign: an icon stands still while the small sign on its corner does the work: a plus turns into a minus,
// the minus into a cross, always turning forward, and the word under the icon says what the sign now means.
import { spring } from '../../../runtime/kit/springs.js';
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const p = (d) => `<path d="${d}"/>`;
const ICONS = {
  bag: p('M-32-14H32L27 34H-27Z') + p('M-14-6V-22C-14-40 14-40 14-22V-6'),
  folder: p('M-36-24H-12L-4-14H36V30H-36Z') + p('M-36-2H36'),
  file: p('M-28-36H10L28-18V36H-28Z') + p('M10-36V-18H28') + p('M-16-4H14M-16 10H4'),
  user: '<circle cy="-16" r="17"/>' + p('M-32 34C-30 2 30 2 32 34'),
  cart: p('M-40-30H-28L-19 16H24L33-16H-24') + '<circle cx="-14" cy="30" r="5"/><circle cx="18" cy="30" r="5"/>',
  bell: p('M-27 18C-18 11-22-4-18-14C-13-29 13-29 18-14C22-4 18 11 27 18Z') + p('M0-26V-33') + p('M-8 27C-4 35 4 35 8 27'),
};
// the two strokes of each sign, as angles in degrees and half their length; a tick is the one sign that also moves off the middle
const SIGNS = { plus: [[0, 10, 0, 0], [90, 10, 0, 0]], minus: [[0, 10, 0, 0], [0, 10, 0, 0]], cross: [[45, 10, 0, 0], [135, 10, 0, 0]], tick: [[45, 4.5, -5, 2.5], [130, 9, 2.5, -0.5]] };
const CHANGE = 0.55;

export default {
  name: 'icon-sign',
  group: 'ui',
  dur: 4.5,
  params: {
    icon: { type: 'enum(bag|folder|file|user|cart|bell)', default: 'bag', meaning: 'the drawn icon that stays still; the beat\'s asset, your own icon or logo, takes its place' },
    signs: { type: 'string', default: 'plus|minus|cross', meaning: 'the signs in order, separated by |: plus, minus, cross, tick' },
    words: { type: 'string', default: '', meaning: 'one word for each sign, separated by |; empty shows none' },
    hold: { type: 'number', default: 1.3, meaning: 'seconds each sign stays before the next (0.6 to 5)' },
    badge: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the palette role of the sign\'s disc' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.6)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    const prm = ctx.params ?? {}, list = listOf(prm.signs).filter((s) => SIGNS[s]);
    const signs = list.length ? list : ['plus', 'minus', 'cross'], each = Math.min(num(prm.hold, 0.6, 5, 1.3), ctx.d / signs.length), t = elapsed(prog, ctx);
    // where each stroke stands: every change turns forward to the next angle (a line looks the same every half turn)
    let now = SIGNS[signs[0]].map((s) => [...s]), at = 0, k = 1;
    for (let i = 1; i < signs.length && t > i * each; i++) {
      const s = t - i * each, q = s >= CHANGE * 1.6 ? 1 : spring(s, { bounce: 0.35, period: CHANGE });
      now = now.map(([a, len, x, y], j) => { const [b, l2, x2, y2] = SIGNS[signs[i]][j]; let to = b + 180 * Math.ceil((a - b) / 180); if (to - a < 1 && signs[i] !== signs[i - 1]) to += 180; return [a + (to - a) * q, len + (l2 - len) * q, x + (x2 - x) * q, y + (y2 - y) * q]; });
      at = i; k = clamp(s / CHANGE);
    }
    const w = 6.5 * num(prm.weight, 0.5, 1.6, 1), pop = 1 + 0.22 * Math.sin(Math.PI * k) * (at ? 1 : 0), ring = at && k < 1 ? k : 0;

    el.replaceChildren();
    const root = part(el, 'mm-ui-icon-sign');
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const ns = 'http://www.w3.org/2000/svg', svg = root.appendChild(root.ownerDocument.createElementNS(ns, 'svg'));
    svg.setAttribute('viewBox', '-60 -60 120 120');
    svg.setAttribute('aria-hidden', 'true');
    const id = `mm-sign-${el.closest('[data-scene]')?.dataset.scene ?? 's'}-${el.dataset.slot ?? ''}`, src = el.dataset.asset;
    const body = src ? `<image href="${new URL(src, el.ownerDocument.baseURI).href}" x="-40" y="-40" width="76" height="76"/>` : ICONS[prm.icon] ?? ICONS.bag;
    const strokes = now.map(([a, len, x, y]) => `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})" d="M${(-len).toFixed(2)} 0H${len.toFixed(2)}"/>`).join('');
    svg.innerHTML = `<defs><clipPath id="${id}"><path clip-rule="evenodd" d="M-80 -80H80V80H-80ZM28 2a24 24 0 1 0 0.01 0Z"/></clipPath></defs>`
      + `<g clip-path="url(#${id})"><g class="icon" stroke-width="${w.toFixed(2)}">${body}</g></g>`
      + `<g transform="translate(28 26)" class="${prm.badge === 'ink' ? 'in-ink' : 'in-accent'}">`
      + (ring ? `<circle class="ring" r="${(18 + 12 * (1 - (1 - ring) ** 3)).toFixed(2)}" stroke-width="${(3 * (1 - ring)).toFixed(2)}"/>` : '')
      + `<g transform="scale(${pop.toFixed(3)})"><circle class="disc" r="18.5"/><g class="sign" stroke-width="${(w * 0.75).toFixed(2)}">${strokes}</g></g></g>`;
    if (src) ctx.afterSettle(() => Promise.all([...svg.querySelectorAll('image')].map((i) => i.decode().catch(() => {}))));

    const words = listOf(prm.words);
    if (!words.length) return;
    const box = part(root, 'mm-ui-icon-sign__words');
    signs.forEach((_, i) => {
      const n = part(box, 'mm-ui-icon-sign__word', words[i] ?? '');
      const v = i === at ? clamp((k - 0.4) / 0.6 + (at ? 0 : 1)) : i === at - 1 ? 1 - clamp(k / 0.4) : 0;
      n.style.opacity = v.toFixed(3);
      if (v < 1) n.style.transform = `translateY(${((i < at ? -0.5 : 0.5) * (1 - v)).toFixed(3)}em)`;
    });
  },
};
