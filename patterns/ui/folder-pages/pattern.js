// ui/folder-pages: a folder opens its front, and two or three pages rise out of it one after another and fan apart, each
// with a coloured index tab; if asked they slip back in, the front one last to come being first to go, and the folder shuts.
import { elapsed, feel, listOf, part, roomIn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);

/** How open the front is (0 to 1) and how far each of `n` pages is out, `t` seconds into a beat of `d`. */
export function folderAt(t, d, n, back) {
  const leave = d - 1.25;
  const open = smooth((t - 0.35) / 0.55) * (back ? 1 - smooth((t - leave - 0.65) / 0.5) : 1);
  const pages = Array.from({ length: n }, (_, i) => {
    const up = feel(t - 0.7 - i * 0.28, 'panel');
    return back ? up * (1 - smooth((t - leave - (n - 1 - i) * 0.14) / 0.5)) : up;
  });
  return { open, pages };
}

export default {
  name: 'folder-pages',
  group: 'ui',
  dur: 4.5,
  params: {
    pages: { type: 'string', default: '', meaning: 'the large words on each page, separated by |, two or three pages; empty uses the slot text' },
    notes: { type: 'string', default: '', meaning: 'a smaller line on each page, separated by |' },
    label: { type: 'string', default: '', meaning: 'the words on the front of the folder' },
    fan: { type: 'number', default: 1, meaning: 'how far the pages spread (0.6 to 1.2)' },
    back: { type: 'boolean', default: false, meaning: 'the pages slip back and the folder shuts before the beat ends' },
    tone: { type: 'enum(accent|muted|line)', default: 'accent', meaning: 'the colour role of the folder' },
    size: { type: 'number', default: 1, meaning: 'the folder\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, words = listOf(prm.pages || el.textContent.trim()).slice(0, 3), notes = listOf(prm.notes);
    el.replaceChildren();
    const n = words.length;
    if (!n) return;
    roomIn(el);
    const root = part(el, 'mm-folder'), W = el.clientWidth, H = el.clientHeight;
    root.dataset.tone = ['muted', 'line'].includes(prm.tone) ? prm.tone : 'accent';
    const fw = Math.min(W * 0.96, H * 0.94) * num(prm.size, 1, 0.5, 1), fh = fw * 0.56, pw = fw * 0.39, ph = fw * 0.48;
    const rise = ph * 0.76, x0 = (W - fw) / 2, top = (H - fh - rise) / 2 + rise;   // the folder's top edge
    const back = prm.back === true || prm.back === 'true', fan = num(prm.fan, 1, 0.6, 1.2);
    const { open, pages } = folderAt(elapsed(p, ctx), ctx.d, n, back);
    const place = (node, x, y, w, h) => { node.style.cssText = `left:${f2(x)}px;top:${f2(y)}px;width:${f2(w)}px;height:${f2(h)}px;font-size:${f2(fw * 0.042)}px`; return node; };

    place(part(root, 'mm-folder__tab'), x0, top - fh * 0.1, fw * 0.36, fh * 0.16);
    place(part(root, 'mm-folder__back'), x0, top, fw, fh);
    words.forEach((word, i) => {
      const u = pages[i], off = i - (n - 1) / 2;
      const x = x0 + fw / 2 - pw / 2 + off * pw * (0.12 + 0.68 * u * fan) * (n === 2 ? 1.15 : 1);
      const y = top + fh * 0.1 + i * fh * 0.02 - (rise + fh * 0.1 - Math.abs(off) * ph * 0.09) * u;
      const page = place(part(root, 'mm-folder__page'), x, y, pw, ph);
      page.style.transform = `rotate(${f2(off * 7.5 * fan * clamp01(u))}deg)`;
      part(page, 'mm-folder__index').style.left = `${12 + i * 22}%`;
      const head = part(page, 'mm-folder__words', word);
      // a page under another keeps its words clear of the part that is covered
      if (i < n - 1) head.style.width = '66%';
      if (notes[i]) part(page, 'mm-folder__note', notes[i]).style.width = i < n - 1 ? '66%' : '';
      for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.6; f -= 0.07) head.style.fontSize = `${140 * f}%`;
    });

    const front = place(part(root, 'mm-folder__front'), x0, top + fh * 0.14, fw, fh * 0.86);
    front.style.transform = `perspective(${f2(fw * 2.2)}px) rotateX(${f2(-30 * open)}deg)`;
    if (prm.label) part(front, 'mm-folder__label', String(prm.label));
  },
};
