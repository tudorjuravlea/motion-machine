// text/word-band: one word repeated along a band that runs across the whole frame, like a sign round a building.
// It lights up as it arrives and runs at an even pace for as long as its scene lasts. The place is a function of
// the piece's time, so any seek draws the same band; in a deck it stands still.
import { plainOf } from '../../../runtime/kit/split.js';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Copies of a word `w` wide that cover `room` at every shift. */
export const copiesFor = (w, room) => Math.ceil(room / Math.max(1, w)) + 1;
/** How far the band stands to the left after `u` seconds at `speed` px a second, in px: 0 down to one copy. */
export const bandShift = (u, w, speed) => { const x = (u * speed) % w; return x ? -x : 0; };

export default {
  name: 'word-band',
  group: 'text',
  dur: 'standard',
  params: {
    speed: { type: 'number', default: 0.12, meaning: 'how fast it runs, in frame widths a second, 0 (still) to 0.5' },
    glow: { type: 'number', default: 1, meaning: 'how much the letters glow, 0 to 2' },
  },
  at(el, p, ctx) {
    const doc = el.ownerDocument, word = plainOf(el.textContent);
    if (!word) return;
    const q = clamp01(p), glow = Math.min(2, Math.max(0, Number(ctx.params?.glow ?? 1))), room = el.clientWidth;
    const row = doc.createElement('span');
    row.className = 'word-band__row'; row.dataset.bleed = '';   // a sign that runs past both edges is meant to be cut there
    el.textContent = '';
    el.append(row);
    const one = () => { const s = doc.createElement('span'); s.className = 'word-band__word'; s.textContent = word; return s; };
    row.append(one());
    const w = row.firstChild.offsetWidth, n = copiesFor(w, room);
    for (let i = 1; i < n; i++) { const s = one(); s.setAttribute('aria-hidden', 'true'); row.append(s); }
    const u = ctx.deck ? 0 : Math.max(0, (ctx.t ?? 0) - (ctx.span?.[0] ?? 0));
    row.style.translate = `${bandShift(u, w, Math.min(0.5, Math.max(0, Number(ctx.params?.speed ?? 0.12))) * room).toFixed(2)}px 0`;
    row.style.setProperty('--band-glow', String(glow));
    if (q < 1) row.style.opacity = q.toFixed(3);
  },
};
