// text/letter-tiles: a word set in letters cut out of paper, one square a letter, each in another role of the
// brand and a little crooked. They drop onto the scene one after the other and stay as they land.
import { graphemesOf, plainOf } from '../../../runtime/kit/split.js';
import { random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const TONES = ['accent', 'ink', 'surface'];

/** Tile i of n at progress p: { y, tilt }: y in tiles over its place (0 at rest), tilt in degrees. */
export function tileAt(p, i, n, crooked = 1) {
  const lag = n > 1 ? 0.5 / (n - 1) : 0, k = p >= 1 ? 1 : clamp01((p - i * lag) / 0.5), e = 1 - (1 - k) ** 3, rnd = random(i * 7919 + 13);
  const rest = (rnd() - 0.5) * 12 * crooked;
  return { y: k >= 1 ? 0 : -(1 - e) * 6, tilt: rest + (1 - e) * (i % 2 ? 26 : -26), shown: k > 0 };
}

export default {
  name: 'letter-tiles',
  group: 'text',
  dur: 'slow',
  params: { crooked: { type: 'number', default: 1, meaning: 'how crooked the letters lie, 0 (straight) to 1' } },
  at(el, p, ctx) {
    const doc = el.ownerDocument, text = plainOf(el.textContent), crooked = Math.min(1, Math.max(0, Number(ctx.params?.crooked ?? 1)));
    const q = ctx.d > 0 && ctx.u != null ? clamp01(ctx.u / ctx.d) : clamp01(p), letters = graphemesOf(text), n = letters.length;
    if (!n) return;
    // the row keeps to the slot: tiles are wider than their letters
    const size = parseFloat(getComputedStyle(el).fontSize) || 40, room = el.clientWidth, fit = Math.min(size, room / (n * 0.98 + 0.4 * crooked));
    el.style.fontSize = `${fit.toFixed(2)}px`;
    el.textContent = '';
    letters.forEach((c, i) => {
      const s = doc.createElement('span'), a = tileAt(q, i, n, crooked);
      s.textContent = c;
      s.className = c.trim() ? `letter-tile letter-tile--${TONES[i % TONES.length]}` : 'letter-tile letter-tile--gap';
      s.style.translate = `0 ${a.y.toFixed(3)}em`; s.style.rotate = `${a.tilt.toFixed(2)}deg`;
      if (!a.shown) s.style.visibility = 'hidden';
      el.append(s);
    });
  },
};
