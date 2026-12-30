// data/story-rail: where the film is. A thin track with one mark for each stop, filled as far as the story has come, and a
// tag that rides at its head; or a bar in sections with the chapter's name and its number. Drawn the same in every scene
// (set `from` where the last scene's `to` was), it stays put across cuts and only the head moves.
import { box, circle, clamp01, clock, inOut, line, list, mixN, paint, sizeOf, sounds } from '../../../runtime/kit/figure.js';

export const MAX_STOPS = 9;
/** The stops written `1998: First shop | 2004: Online`; one without a colon is only a name. */
export const stopsOf = (text) => list(text).slice(0, MAX_STOPS).map((r) => { const at = r.indexOf(':'); return at < 0 ? { tag: r, name: '' } : { tag: r.slice(0, at).trim(), name: r.slice(at + 1).trim() }; });
/** Where the head is at q, in stops counted from 0. */
export const headAt = (prm, n, q) => { const lim = (v) => Math.min(n - 1, Math.max(0, Number(v) - 1 || 0)), to = lim(prm.to ?? 1); return mixN(prm.from ? lim(prm.from) : to, to, inOut(clamp01(q / 0.7))); };

export default {
  name: 'story-rail',
  group: 'data',
  // what is heard: a tick at each stop the head passes, a low thump where it stays; nothing when it only stands
  contactsOf: (prm, { d }) => {
    const n = stopsOf(prm?.stops).length; if (!n || !Number(prm?.from) || Number(prm.from) === Number(prm.to)) return [];
    const a = headAt(prm, n, 0), b = headAt(prm, n, 1), out = [];
    for (let k = 1; k <= 60; k++) { const x = headAt(prm, n, (0.7 * (k - 1)) / 60), y = headAt(prm, n, (0.7 * k) / 60); for (let s = 0; s < n; s++) if (s !== Math.round(b) && s !== Math.round(a) && (x - s) * (y - s) <= 0 && x !== y && y !== s) out.push([(0.7 * k) / 60, 'tick', -4]); }
    return sounds(d, out, [[0.7, 'pop']]);
  },
  dur: 1.6,
  params: {
    stops: { type: 'string', default: '', meaning: 'the stops in order: `1998: First shop | 2004: Online`, up to nine' },
    from: { type: 'number', default: 0, meaning: 'the stop the head stood on before, counted from 1; 0 (or the same as `to`) leaves it standing' },
    to: { type: 'number', default: 1, meaning: 'the stop it moves to' },
    look: { type: 'enum(track|chapters)', default: 'track', meaning: 'track: a line with marks and a tag that rides on it; chapters: a bar in sections, the chapter\'s name and its number' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, stops = stopsOf(prm.stops), { W, H: all, em } = sizeOf(el), H = Math.min(all, 3.6 * em), y0 = (all - H) / 2, n = stops.length;
    if (!W || !n) { el.replaceChildren(); return; }
    const q = clock(p, ctx), head = headAt(prm, n, q), now = Math.round(head), shapes = [], texts = [], w = 0.14 * em;
    if (prm.look === 'chapters') {
      const gap = 0.24 * em, each = (W - gap * (n - 1)) / n, y = y0 + H - 0.42 * em, h = 0.26 * em;
      for (let i = 0; i < n; i++) { const x = i * (each + gap), k = clamp01(head + 1 - i); shapes.push({ d: box(x, y, each, h, h / 2), fill: 'shade' }); if (k > 0) shapes.push({ d: box(x, y, each * k, h, h / 2), fill: 'accent' }); }
      const two = (x) => String(x).padStart(2, '0');
      texts.push({ text: stops[now].name || stops[now].tag, x: 0, y: y0 + H * 0.36, ax: 0, face: 'display', max: W - 4.6 * em }, { text: `${two(now + 1)} / ${two(n)}`, x: W, y: y0 + H * 0.36, ax: 1, face: 'mono' });
    } else {
      const pad = 0.5 * em, y = y0 + H - 0.5 * em, X = (s) => pad + ((W - 2 * pad) * s) / Math.max(1, n - 1), hx = X(head), r = 0.2 * em;
      shapes.push({ d: line(pad, y, W - pad, y), stroke: 'hush', w }, ...(hx > pad ? [{ d: line(pad, y, hx, y), stroke: 'accent', w: w * 1.3 }] : []));
      stops.forEach((s, i) => shapes.push({ d: circle(X(i), y, i <= head + 1e-6 ? r : r * 0.8), fill: i <= head + 1e-6 ? 'accent' : 'canvas', stroke: i <= head + 1e-6 ? 'accent' : 'muted', w: w * 0.7 }));
      shapes.push({ d: circle(hx, y, r * 1.9), fill: 'accent' }, { d: circle(hx, y, r * 0.8), fill: 'accentInk' });
      const lean = clamp01((hx - pad) / Math.max(1, W - 2 * pad)), s = stops[now];
      texts.push({ text: s.name ? `${s.tag}  ${s.name}` : s.tag, x: hx + (0.5 - lean) * -2 * pad * 0.5, y: y0 + H * 0.34, ax: lean, face: 'display', plate: 'accent', max: W });
    }
    paint(el, { shapes, texts }, { name: 'story-rail' });
  },
};
