// text/picture-gap: a sentence is set, then parts between two named words: the words glide aside and a picture
// (a palette plate when the beat brings none) unrolls in the gap from a rolled edge, corners rounded like the
// brand's surfaces, and settles from slightly close up. At p = 1 it is a plain sentence with the picture in it.
import { plainOf } from '../../../runtime/kit/split.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const bare = (w) => w.toLocaleLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');

/** The word the gap follows (0-based): the pair `between` names, else its one word, else the sentence's middle. */
export function seamAt(words, between) {
  const w = words.map(bare), [a, b] = String(between ?? '').split(/[\s,|]+/).map(bare).filter(Boolean), last = Math.max(0, words.length - 2);
  const pair = w.findIndex((x, i) => x === a && w[i + 1] === b);
  if (pair >= 0) return pair;
  const one = a ? w.indexOf(a) : -1;
  return one >= 0 ? Math.min(one, words.length - 1) : Math.min(last, Math.max(0, Math.ceil(words.length / 2) - 1));
}

export default {
  name: 'picture-gap',
  group: 'text',
  fragment: true,
  dur: 2.4,
  params: {
    between: { type: 'string', default: '', meaning: 'the two words the gap opens between, e.g. "see idea"; one word opens after it; empty is the middle' },
    width: { type: 'number', default: 1.9, meaning: 'how wide the picture is, in type sizes (0.8 to 5)' },
    height: { type: 'number', default: 0.86, meaning: 'how tall the picture is, in type sizes (0.6 to 1.8)' },
    plate: { type: 'enum(accent|surface|ink)', default: 'accent', meaning: 'the colour of the plate when there is no picture' },
    curl: { type: 'boolean', default: true, meaning: 'a rolled edge leads the picture as it unrolls' },
  },
  at(el, p, ctx) {
    const text = el.querySelector(':scope > [data-part="text"]'), plate = el.querySelector(':scope > .mm-pg__plate');
    if (!text || !plate) return;
    const words = plainOf(text.textContent).split(' ').filter(Boolean);
    if (!words.length) return;
    const prm = ctx.params ?? {}, doc = el.ownerDocument;
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const seam = seamAt(words, prm.between), spans = words.map((w) => { const s = doc.createElement('span'); s.className = 'mm-pg__word'; s.textContent = w; return s; });
    const keep = doc.createElement('span'); keep.className = 'mm-pg__keep';
    text.textContent = '';
    spans.forEach((s, i) => {
      if (i) text.append(' ');
      if (i === seam + 1) { keep.append(plate, s); text.append(keep); } else text.append(s);
    });
    if (seam >= words.length - 1) text.append(' ', plate);
    const picture = plate.querySelector('img'), curl = plate.querySelector('.mm-pg__curl');
    if (!picture.getAttribute('src')) picture.style.display = 'none';
    plate.dataset.plate = ['surface', 'ink'].includes(prm.plate) ? prm.plate : 'accent';
    const W = num(prm.width, 1.9, 0.8, 5), H = num(prm.height, 0.86, 0.6, 1.8), space = seam + 1 < words.length ? 0.24 : 0;
    const size = (k) => { plate.style.width = `${W * k}em`; plate.style.height = `${H * (k ? 1 : 0)}em`; plate.style.marginRight = `${space * k}em`; };
    if (q >= 1) { size(1); curl.remove(); return; }

    // where each word stands in the plain sentence and in the parted one: the way between is the opening
    const all = [...spans, plate];
    for (const s of spans) s.style.display = 'inline-block';
    const read = () => all.map((s) => s.getBoundingClientRect());
    // the parted sentence's line breaks hold all along, so words only ever slide along their line
    size(1);
    const tops = spans.map((s) => s.offsetTop);
    spans.forEach((s, i) => {
      if (!i || tops[i] - tops[i - 1] < s.offsetHeight / 2) return;
      const first = i === seam + 1 ? keep : s;
      first.previousSibling?.replaceWith(doc.createElement('br'));
    });
    const to = read();
    size(0); const from = read();
    size(1);
    const k = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1, open = smooth((q - 0.3) / 0.38), roll = smooth((q - 0.46) / 0.46);
    all.forEach((s, i) => {
      const isPlate = s === plate;
      const dx = ((from[i].left - to[i].left) / k) * (1 - open), dy = ((from[i].top - to[i].top) / k) * (1 - open);
      const show = isPlate ? 1 : clamp01((q - (i / all.length) * 0.16) / 0.14);
      s.style.translate = `${dx.toFixed(2)}px ${(dy + (1 - smooth(show)) * to[i].height / k * 0.18).toFixed(2)}px`;
      if (!isPlate && show < 1) s.style.opacity = show.toFixed(3);
    });
    plate.style.visibility = roll > 0 ? '' : 'hidden';
    plate.style.clipPath = `inset(0 ${((1 - roll) * 100).toFixed(2)}% 0 0 round var(--mm-radius-2))`;
    picture.style.scale = (1 + 0.18 * (1 - smooth((q - 0.46) / 0.54))).toFixed(4);
    if (prm.curl === false || prm.curl === 'false' || roll >= 1) curl.remove();
    else {
      curl.style.left = `${(roll * 100).toFixed(2)}%`;
      curl.style.scale = `${(1 - 0.6 * roll * roll).toFixed(3)} 1`;
    }
  },
};
