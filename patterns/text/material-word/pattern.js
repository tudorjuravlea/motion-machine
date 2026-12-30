// text/material-word: one or two large words that look made of something: brushed metal, a print with a hard second
// colour, or a lit sign. The material is a gradient, a dot or a glow of the brand's own roles; the text stays text.
// It comes out of a blur and, for metal, a light runs across it once. At p = 1 it is still.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const FINISHES = ['metal', 'print', 'lit'];

export default {
  name: 'material-word',
  group: 'text',
  dur: 'standard',
  params: {
    finish: { type: 'enum(metal|print|lit)', default: 'metal', meaning: 'metal: a brushed gradient with one passing light; print: letters with a printed dot and a hard shadow in a second colour; lit: a glow round the letters' },
    tint: { type: 'enum(ink|accent)', default: 'ink', meaning: 'the role the letters are made in' },
  },
  at(el, p, ctx) {
    const doc = el.ownerDocument, finish = FINISHES.includes(ctx.params?.finish) ? ctx.params.finish : 'metal', q = clamp01(p);
    const s = doc.createElement('span');
    s.className = `material-word material-word--${finish}${ctx.params?.tint === 'accent' ? ' material-word--accent' : ''}`;
    while (el.firstChild) s.append(el.firstChild);
    el.append(s);
    s.style.setProperty('--light', `${(130 - 160 * q).toFixed(2)}%`);
    if (q >= 1) return;
    s.style.opacity = clamp01(q * 1.6).toFixed(3);
    s.style.filter = `blur(${((1 - q) * 0.12).toFixed(4)}em)`;
    s.style.scale = (1 + (1 - q) * 0.06).toFixed(4);
  },
};
