// text/spoken: a line whose words each appear at the moment they are said. The line is the slot's text; its words are
// matched as a phrase in the words said inside the scene (the footage's, or the voice's `<track>.words.json`, on the
// film's clock), and each word arrives `leadMs` before its own, by `enter`: pop (a little large, then settling), rise
// (a short travel up) or fade. A word the voice does not say arrives with the word before it, so the line is whole by
// the end of the scene. With no words at all the line arrives word by word, evenly over the entrance.
// The words are spans that keep their place from the first frame (opacity and transform only), so nothing reflows.
// A function of the film's clock alone, so any seek order draws the same frame. Writes opacity and transform on word spans.
import { spokenTimes } from '../../../runtime/kit/footage.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const WORD_S = 0.22;   // how long a word takes to arrive

const params = {
  enter: { type: 'enum(pop|rise|fade)', default: 'pop', meaning: 'how a word arrives: pop (from a little large), rise (a short travel up) or fade' },
  leadMs: { type: 'number', default: 60, meaning: 'milliseconds before its spoken moment that a word starts to arrive, 0 to 300' },
  scale: { type: 'number', default: 1.15, meaning: 'enter pop: the scale a word starts at, 1 to 1.5' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

function paint(el, text, arrives, k, prm) {
  const doc = el.ownerDocument;
  const scale = Math.min(1.5, Math.max(1, Number(prm.scale) || 1));
  el.textContent = '';
  text.forEach((w, i) => {
    const span = doc.createElement('span');
    span.className = 'mm-spoken__w';
    span.textContent = w;
    if (i) el.append(' ');
    el.append(span);
    const q = k(arrives[i]);   // 0 to 1, eased
    if (q >= 1) return;
    span.style.opacity = prm.enter === 'fade' ? q.toFixed(4) : clamp01(q * 2.5).toFixed(4);
    if (prm.enter === 'rise') span.style.transform = `translateY(${((1 - q) * 0.35).toFixed(4)}em)`;
    else if (prm.enter !== 'fade') span.style.transform = `scale(${(scale + (1 - scale) * q).toFixed(4)})`;
  });
}

export default {
  name: 'spoken',
  group: 'text',
  dur: 'hold',
  words: true,   // the kit loads the voice's words (`<track>.words.json`) for a piece that uses this pattern
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const text = (el.textContent || '').split(/\s+/).filter(Boolean);
    if (!text.length) return;
    const lead = Math.min(0.3, Math.max(0, Number(prm.leadMs) || 0)) / 1000;
    const clock = ctx.footage?.words?.length ? ctx.footage : ctx.voice?.words?.length ? ctx.voice : null;
    if (!clock || !ctx.span) {   // nothing is said to follow: the words arrive evenly over the entrance
      const n = text.length;
      return paint(el, text, text.map((_, i) => i / n), (a) => ctx.ease('enter', clamp01((clamp01(p) - a) * n)), prm);
    }
    const t = clock.t, start = ctx.u != null ? t - ctx.u : ctx.span[0];
    const said = spokenTimes(text, clock.words, ctx.span, Math.max(ctx.span[0], start));
    // the scene's end finds the line whole: a word said inside the scene has arrived by then
    const k = (at) => (t >= ctx.span[1] ? 1 : ctx.ease('enter', clamp01((t - (at - lead)) / WORD_S)));
    paint(el, text, said, k, prm);
  },
};
