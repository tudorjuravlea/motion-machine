// text/poster-lines: the one line that is the idea, set like a poster: broken into short lines, each sized to fill the same
// width, stacked tight. Every word appears as it is said and stays, so the poster is whole when the sentence is. A word
// written *so* is larger and in the accent.
import { spokenTimes } from '../../../runtime/kit/footage.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** The lines of the text: where a `|` says, else broken so that no line is much longer than the others. */
export function linesOf(text, want = 0) {
  if (text.includes('|')) return text.split('|').map((l) => l.trim().split(/\s+/).filter(Boolean)).filter((l) => l.length);
  const words = text.split(/\s+/).filter(Boolean), total = words.join(' ').length, n = Math.min(words.length, Math.max(1, want || Math.round(total / 9))), out = [[]]; let left = total;
  for (const w of words) { const cur = out.at(-1), len = cur.join(' ').length, aim = (left + len) / (n - out.length + 1); if (cur.length && out.length < n && len + w.length / 2 > aim) out.push([w]); else cur.push(w); left -= w.length + 1; }
  return out;
}

export default {
  name: 'poster-lines',
  group: 'text',
  dur: 'hold',
  words: true,
  params: {
    lines: { type: 'number', default: 0, meaning: 'how many lines, when the text does not say with `|`; 0 works it out from the length' },
    leadMs: { type: 'number', default: 50, meaning: 'milliseconds before its spoken moment that a word appears, 0 to 300' },
    most: { type: 'number', default: 0.38, meaning: 'the tallest type a line may have, as a share of the slot\'s width, 0.1 to 0.6: a short word does not grow past it' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, raw = (el.textContent || '').trim(), doc = el.ownerDocument; if (!raw) return;
    const rows = linesOf(raw, Math.round(Number(prm.lines) || 0)), bare = (w) => w.replaceAll('*', ''), root = doc.createElement('span'), base = parseFloat(doc.defaultView.getComputedStyle(el).fontSize) || 40, all = rows.flat();
    root.className = 'mm-poster'; el.replaceChildren(root); el.style.width = '100%';   // the lines fill the slot's room, whatever its words would have taken
    const W = el.clientWidth, H = el.parentElement?.clientHeight * 0.9 || 0;
    let hero = false; const spans = [], made = rows.map((ws) => { const l = doc.createElement('span'); l.className = 'mm-poster__line'; ws.forEach((w, i) => { if (w.startsWith('*')) hero = true; const s = doc.createElement('span'); s.className = `mm-poster__w${hero ? ' mm-poster__w--hero' : ''}`; s.textContent = bare(w); if (/\*[.,!?;:]*$/.test(w)) hero = false; if (i) l.append(' '); l.append(s); spans.push(s); }); root.append(l); return l; });
    // every line to the same width, none over `most`; then all of them down together if the stack is too tall for the slot
    const most = Math.min(0.6, Math.max(0.1, Number(prm.most ?? 0.38) || 0.38)), sizes = made.map((l) => Math.min(W * most, (base * W * 0.985) / Math.max(1, l.getBoundingClientRect().width / (el.getBoundingClientRect().width / W || 1)))), tall = sizes.reduce((s, x) => s + x * 0.98, 0), fit = H > 0 && tall > H ? H / tall : 1;
    made.forEach((l, i) => { l.style.fontSize = `${(sizes[i] * fit).toFixed(2)}px`; });
    const said = ctx.footage?.words?.length ? ctx.footage : ctx.voice?.words?.length ? ctx.voice : null, lead = Math.min(0.3, Math.max(0, Number(prm.leadMs ?? 50) || 0)) / 1000;
    const at = said && ctx.span ? spokenTimes(all.map(bare), said.words, ctx.span, Math.max(ctx.span[0], said.t - (ctx.u ?? 0))) : null;
    spans.forEach((s, i) => { const k = at ? (said.t >= ctx.span[1] ? 1 : clamp01((said.t - (at[i] - lead)) / 0.16)) : p >= 1 ? 1 : clamp01((clamp01(p) - (0.86 * i) / spans.length) * spans.length); const e = ctx.ease('enter', k); if (k >= 1) return; s.style.transform = `translateY(${((1 - e) * 0.18).toFixed(4)}em) scale(${(1.12 - 0.12 * e).toFixed(4)})`; s.style.opacity = Math.min(1, k * 3).toFixed(3); });
  },
};
