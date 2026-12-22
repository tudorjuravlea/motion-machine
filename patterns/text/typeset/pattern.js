// text/typeset: a line set in type whose words each stand there from the one frame in which they are said. No fade, no rise,
// no pop: a word is not there, and then it is. The line is the slot's text, matched as a phrase in the words said inside the
// scene (as text/spoken does); a word the voice does not say arrives with the word before it, and the scene's end finds the
// line whole. One word may be marked with asterisks (`*never*`): it is set much heavier, in the accent, or both (`strong`).
// Words are spans that keep their place from the first frame (only opacity changes), so the line never reflows.
// A function of the film's clock alone: any seek order draws the same frame. Writes opacity on word spans; at rest, nothing.
import { spokenTimes } from '../../../runtime/kit/footage.js';

const params = {
  strong: { type: 'enum(heavy|accent|both)', default: 'heavy', meaning: 'how a word marked with asterisks is set: much heavier, in the accent, or both' },
  leadMs: { type: 'number', default: 0, meaning: 'milliseconds before its spoken moment that a word appears, 0 to 300; 0 is the frame it is said in' },
  opening: { type: 'number', default: 0, meaning: 'how many of the first words stand from the first frame of the scene, before they are said: for the opening line of a film, which must not start on an empty page' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** The words of a written line and which are marked: `*never*,` is the word `never,` marked. Pure. */
export function parseLine(text) {
  return String(text ?? '').split(/\s+/).filter(Boolean).map((tok) => {
    const m = /^([^*\p{L}\p{N}]*)\*([^*]+)\*([^*\p{L}\p{N}]*)$/u.exec(tok);
    return m ? { word: m[1] + m[2] + m[3], strong: true } : { word: tok.replace(/\*/g, ''), strong: false };
  });
}

/** Which words are on the page at `t`: a word is there from its time on (less the lead), and all of them once the scene is over. Pure. */
export function onPage(times, t, { leadS = 0, end = Infinity } = {}) {
  return times.map((at) => t >= end || t >= at - leadS - 1e-9);
}

/** With nothing said to follow: word i of n appears when the entrance has run i/n of the way. Pure. */
export function evenTimes(n) {
  return Array.from({ length: n }, (_, i) => i / n);
}

function paint(el, words, shown, prm) {
  const doc = el.ownerDocument;
  el.textContent = '';
  words.forEach((w, i) => {
    const span = doc.createElement('span');
    span.className = `mm-typeset__w${w.strong ? ` mm-typeset__w--${prm.strong === 'accent' ? 'accent' : prm.strong === 'both' ? 'both' : 'heavy'}` : ''}`;
    span.textContent = w.word;
    if (i) el.append(' ');
    el.append(span);
    if (!shown[i]) span.style.opacity = '0';
  });
}

export default {
  name: 'typeset',
  group: 'text',
  dur: 'hold',
  words: true,   // the kit loads the voice's words for a piece that uses this pattern
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const words = parseLine(el.textContent);
    if (!words.length) return;
    const leadS = Math.min(0.3, Math.max(0, Number(prm.leadMs) || 0)) / 1000;
    const clock = ctx.footage?.words?.length ? ctx.footage : ctx.voice?.words?.length ? ctx.voice : null;
    if (!clock || !ctx.span) {   // nothing is said to follow: the words come one after another across the entrance
      const q = p >= 1 ? 1 : Math.max(0, p);
      return paint(el, words, evenTimes(words.length).map((a) => q >= 1 || q >= a), prm);
    }
    const t = clock.t, start = ctx.u != null ? t - ctx.u : ctx.span[0];
    const said = spokenTimes(words.map((w) => w.word), clock.words, ctx.span, Math.max(ctx.span[0], start));
    for (let i = 0; i < Math.min(said.length, Math.max(0, Math.round(Number(prm.opening) || 0))); i++) said[i] = Math.min(said[i], Math.max(ctx.span[0], start));
    paint(el, words, onPage(said, t, { leadS, end: ctx.span[1] }), prm);
  },
};
