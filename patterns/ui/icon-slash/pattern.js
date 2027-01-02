// ui/icon-slash: an icon is crossed off. It stands alive, a slash shoots through it from corner to corner, the two
// halves are knocked apart along a clean gap, chips fly from the cut, and the word under it changes.
import { spring } from '../../../runtime/kit/springs.js';
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const p = (d) => `<path d="${d}"/>`;
const ICONS = {
  bell: p('M-27 18C-18 11-22-4-18-14C-13-29 13-29 18-14C22-4 18 11 27 18Z') + p('M0-26V-33') + p('M-8 27C-4 35 4 35 8 27'),
  mic: '<rect x="-12" y="-34" width="24" height="43" rx="12"/>' + p('M-24-4C-24 12-13 20 0 20S24 12 24-4') + p('M0 20V33') + p('M-13 33H13'),
  camera: '<rect x="-34" y="-20" width="48" height="40" rx="8"/>' + p('M14-6L34-17V17L14 6'),
  wifi: p('M-34-10C-15-29 15-29 34-10') + p('M-22 4C-10-8 10-8 22 4') + p('M-10 17C-5 11 5 11 10 17') + '<circle cy="29" r="2.5"/>',
  speaker: p('M-30-11H-17L0-27V27L-17 11H-30Z') + p('M12-12C18-6 18 6 12 12') + p('M22-22C34-10 34 10 22 22'),
  eye: p('M-36 0C-18-27 18-27 36 0C18 27-18 27-36 0Z') + '<circle r="11"/>',
};
const WORDS = { bell: ['Alerts on', 'Alerts off'], mic: ['Mic on', 'Muted'], camera: ['Camera on', 'Camera off'], wifi: ['Online', 'Offline'], speaker: ['Sound on', 'Sound off'], eye: ['Visible', 'Hidden'] };
const TRAVEL = 0.24;

export default {
  name: 'icon-slash',
  group: 'ui',
  dur: 3,
  params: {
    icon: { type: 'enum(bell|mic|camera|wifi|speaker|eye)', default: 'bell', meaning: 'the drawn icon; the beat\'s asset, your own icon or logo, takes its place' },
    words: { type: 'string', default: '', meaning: 'the word before and after, separated by |; empty uses the icon\'s own pair' },
    at: { type: 'number', default: 1, meaning: 'seconds before the slash strikes (0.2 to 8)' },
    gap: { type: 'number', default: 1, meaning: 'how wide the clean cut is (0.4 to 2.2)' },
    slash: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the palette role of the slash and its chips' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.6)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, prog, ctx) {
    const prm = ctx.params ?? {}, icon = ICONS[prm.icon] ? prm.icon : 'bell';
    const at = Math.min(num(prm.at, 0.2, 8, 1), ctx.d * 0.6), t = elapsed(prog, ctx), s = t - at;
    const cut = clamp(s / TRAVEL), go = 1 - (1 - cut) ** 3, hit = Math.max(0, s - TRAVEL * 0.7);
    const w = 7 * num(prm.weight, 0.5, 1.6, 1), gap = 6 * num(prm.gap, 0.4, 2.2, 1);
    const apart = hit > 0 ? 4.5 * spring(hit, { bounce: 0.55, period: 0.4 }) : 0, jolt = hit > 0 ? 7 * Math.sin(hit * 34) * Math.exp(-hit * 9) : 0;
    const idle = s < 0 ? Math.sin(t * 13) * 9 * Math.max(0, Math.sin((t / Math.max(0.4, at)) * Math.PI)) : 0;   // it rings or breathes, then holds its breath
    const brace = s > -0.25 && s < 0 ? -Math.sin(((s + 0.25) / 0.25) * Math.PI) * 0.06 : 0;

    el.replaceChildren();
    const root = part(el, 'mm-ui-icon-slash');
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const ns = 'http://www.w3.org/2000/svg', svg = root.appendChild(root.ownerDocument.createElementNS(ns, 'svg'));
    svg.setAttribute('viewBox', '-60 -60 120 120');
    svg.setAttribute('aria-hidden', 'true');
    const id = `mm-slash-${el.closest('[data-scene]')?.dataset.scene ?? 's'}-${el.dataset.slot ?? ''}`, src = el.dataset.asset;
    const body = src ? `<image href="${new URL(src, el.ownerDocument.baseURI).href}" x="-36" y="-36" width="72" height="72"/>` : ICONS[icon];
    const turned = `<g class="icon" stroke-width="${w.toFixed(2)}" transform="rotate(${(idle * (icon === 'bell' ? 1 : 0.25)).toFixed(2)} 0 -30) scale(${(1 + brace).toFixed(3)})">${body}</g>`;
    const end = (k) => [-42 + 84 * k, -42 + 84 * k], tip = end(go);
    const line = (width) => (cut > 0 ? `<path class="slash" d="M-42 -42L${tip[0].toFixed(2)} ${tip[1].toFixed(2)}" stroke-width="${width.toFixed(2)}"/>` : '');
    const half = (k, sign) => `<g transform="translate(${(sign * apart * 0.707 + jolt * 0.7).toFixed(2)} ${(-sign * apart * 0.707 + jolt * 0.7).toFixed(2)})"><g clip-path="url(#${id}-${k})">${turned}</g></g>`;
    const chips = hit > 0 && hit < 0.6 ? Array.from({ length: 8 }, (_, i) => {
      const a = (i < 4 ? Math.PI / 4 : -Math.PI * 3 / 4) + (i % 4 - 1.5) * 0.5, far = (1 - (1 - hit / 0.6) ** 2) * (13 + (i % 3) * 4), o = i < 4 ? 38 : -38;
      return `<circle class="chip" cx="${(o + Math.cos(a) * far).toFixed(2)}" cy="${(o + Math.sin(a) * far + 20 * hit * hit).toFixed(2)}" r="${((3.4 - (i % 2)) * (1 - hit / 0.6)).toFixed(2)}"/>`;
    }).join('') : '';
    // along the travelled part of the diagonal each half stops short of it: that is the clean gap
    const h = (w * 1.15 / 2 + gap).toFixed(2), x = (-59.4 + 118.8 * go + (go >= 1 ? 40 : 0)).toFixed(2);
    const clip = (k, d) => `<clipPath id="${id}-${k}"><path transform="rotate(45)" d="${d}"/></clipPath>`;
    svg.innerHTML = `<defs>${clip('a', `M-100 -100H100V0H${x}V-${h}H-100Z`)}${clip('b', `M-100 ${h}H${x}V0H100V100H-100Z`)}</defs>`
      + `<g style="color:color-mix(in srgb, var(--mm-color-muted) ${Math.round(clamp(hit / 0.5) * 100)}%, var(--mm-color-ink))" opacity="${(src ? 1 - 0.4 * clamp(hit / 0.5) : 1).toFixed(3)}">${cut > 0 ? half('a', 1) + half('b', -1) : turned}</g>`
      + `<g class="${prm.slash === 'ink' ? 'in-ink' : 'in-accent'}" transform="translate(${(jolt * 0.35).toFixed(2)} ${(jolt * 0.35).toFixed(2)})">${line(w * 1.15)}${chips}</g>`;
    if (src) ctx.afterSettle(() => Promise.all([...svg.querySelectorAll('image')].map((i) => i.decode().catch(() => {}))));

    const given = listOf(prm.words), box = part(root, 'mm-ui-icon-slash__words');
    const k = clamp((s - TRAVEL * 0.5) / 0.4), shown = [1 - clamp(k / 0.45), clamp((k - 0.4) / 0.6)];
    (src && !given.length ? [] : WORDS[icon].map((w0, i) => given[i] ?? w0)).forEach((text, i) => {
      const n = part(box, 'mm-ui-icon-slash__word', text);
      n.style.opacity = shown[i].toFixed(3);
      if (shown[i] < 1) n.style.transform = `translateY(${((i ? 0.5 : -0.5) * (1 - shown[i])).toFixed(3)}em)`;
    });
  },
};
