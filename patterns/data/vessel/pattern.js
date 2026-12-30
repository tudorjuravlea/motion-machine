// data/vessel: a share as a thing that fills. A glass, a jar or a tank is poured to its level, the surface rolls and calms, and
// the figure counts with it; a line can mark the level that would be enough.
import { box, cameIn, clamp01, clock, inOut, line, mixN, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

const num = (v, d) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
/** The inside of each vessel in shares of its box: half its width at a height h (0 the floor, 1 the brim). */
export const FORMS = { glass: (h) => 0.34 + 0.12 * h, jar: (h) => (h > 0.86 ? 0.36 + 0.02 * Math.cos(((h - 0.86) / 0.14) * 3.1416) : h < 0.06 ? 0.44 - 0.06 * (1 - h / 0.06) : 0.46 - 0.08 * Math.max(0, (h - 0.74) / 0.12)), tank: () => 0.48 };

export default {
  name: 'vessel',
  group: 'data',
  contactsOf: (prm, { d }) => sounds(d, [[0.12, 'loading', -4], [0.72, 'pop']]),
  dur: 3,
  params: {
    value: { type: 'number', default: 50, meaning: 'how much is in it' },
    from: { type: 'number', default: 0, meaning: 'how much was in it before' },
    max: { type: 'number', default: 100, meaning: 'how much it holds' },
    unit: { type: 'string', default: '%', meaning: 'written after the figure' },
    form: { type: 'enum(glass|jar|tank)', default: 'glass', meaning: 'the vessel' },
    label: { type: 'string', default: '', meaning: 'what it holds' },
    mark: { type: 'string', default: '', meaning: 'a level worth reaching, with its name: `80: enough`' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, { W, H, em } = sizeOf(el);
    if (!W) return;
    const q = clock(p, ctx), max = Math.max(1e-9, num(prm.max, 100)), a = num(prm.from, 0), b = num(prm.value, 50), k = inOut(clamp01((q - 0.1) / 0.62)), v = q >= 1 ? b : mixN(a, b, k), lv = clamp01(v / max), wide = W > H * 1.2, form = FORMS[prm.form] ?? FORMS.glass, label = String(prm.label ?? '').trim();
    const vh = wide ? H * 0.94 : H - 4.6 * em, vw = Math.min(wide ? W * 0.44 : W * 0.62, vh * 0.86), cx = wide ? vw * 0.52 : W / 2, base = wide ? H * 0.97 : vh, N = 24, half = (h) => form(h) * vw, inside = (h, g = 0) => [half(h) - g, base - h * vh];
    const side = Array.from({ length: N + 1 }, (_, i) => inside(i / N)), body = [...side.map(([w, y]) => [cx - w, y]).reverse(), ...side.map(([w, y]) => [cx + w, y])];
    const g = 0.28 * em, amp = 0.022 * vh * Math.sin(Math.PI * clamp01((q - 0.1) / 0.8)), wave = (ph) => { const w = half(lv); return Array.from({ length: 33 }, (_, i) => { const t = i / 32; return [cx - w + 2 * w * t, base - g - lv * (vh - g) + amp * (Math.sin(7 * t + ph + q * 16) + 0.5 * Math.sin(13 * t - q * 22 + ph))]; }); };
    const inner = [...Array.from({ length: N + 1 }, (_, i) => inside(i / N, g)).map(([w, y], i) => [cx - w, i ? y : y - g]).reverse(), ...Array.from({ length: N + 1 }, (_, i) => inside(i / N, g)).map(([w, y], i) => [cx + w, i ? y : y - g])];
    const shapes = [{ d: poly(body), fill: 'surface' }];
    if (lv > 0) shapes.push({ clip: poly(inner), kids: [{ d: poly([...wave(1.9).map(([x, y]) => [x, y - amp * 0.8]), [cx + vw, base], [cx - vw, base]]), fill: 'soft' }, { d: poly([...wave(0), [cx + vw, base], [cx - vw, base]]), fill: 'accent' }] });
    shapes.push({ d: poly(body, false), stroke: 'ink', w: 0.2 * em });
    const texts = [], m = /^\s*([\d.]+)\s*:?\s*(.*)$/.exec(String(prm.mark ?? '')), tx = wide ? cx + vw * 0.5 + 1.6 * em : W / 2, ax = wide ? 0 : 0.5, unit = String(prm.unit ?? '%'), dec = [a, b].some((n) => n % 1) ? 1 : 0;
    if (m) { const h = clamp01(Number(m[1]) / max), w = half(h), y = base - g - h * (vh - g); shapes.push({ d: line(cx - w * 0.9, y, cx + w + (wide ? 0.9 : 0.5) * em, y), stroke: 'ink', w: 0.1 * em, dash: [0.3 * em, 0.3 * em] }); if (m[2]) texts.push({ text: m[2], x: cx + w + (wide ? 1.1 : 0.7) * em, y, ax: 0, max: W - cx - w - 0.8 * em }); }
    const wy = m && wide && m[2] ? Math.max(H * 0.56, base - g - clamp01(Number(m[1]) / max) * (vh - g) + 2.6 * em) : H * 0.5;
    texts.push({ text: `${v.toFixed(dec)}${/^[%°]/.test(unit) || !unit ? unit : ` ${unit}`}`, x: tx, y: wide ? wy : H - 3 * em, ax, size: 'l', face: 'display' });
    if (label) texts.push({ text: label, x: tx, y: wide ? wy + 1.5 * em : H - 1.1 * em, ax, ay: wide ? 0 : 0.5, max: wide ? W - tx : W });
    paint(el, { shapes, texts }, { name: 'vessel', come: a ? 1 : cameIn(q, ctx) });
  },
};
