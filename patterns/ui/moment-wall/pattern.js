// ui/moment-wall: up to forty-two small moments side by side, all alive at once, with a light that walks from one to the next. The lit one is the
// one that is heard. A wall says "there are many ways to do this"; ui/moment shows one of them large.
import { SETS, find, heardAs, opts, svg } from '../../../runtime/kit/moments/index.js';
import { hatch, marks } from '../../../runtime/kit/moments/board.js';
import { elapsed, heard, part } from '../../../runtime/kit/ui.js';

/** The moments a wall shows: the named ones, or a stretch of one set. */
export function kindsOf({ kinds = '', set: name = 'tab-bars', from = 1, count = 12 }) {
  const named = String(kinds).split(/[,|]/).map((s) => s.trim()).filter(Boolean);
  if (named.length) return named.slice(0, 42).map(find);
  const set = SETS[name];
  if (!set) throw new Error(`moment-wall: no set "${name}" (${Object.keys(SETS).join(', ')})`);
  return Object.keys(set.items).slice(Math.max(0, from - 1), Math.max(0, from - 1) + Math.min(42, count)).map((k) => find(`${name}/${k}`));
}
/** How many columns let n boxes of this shape stand largest in a room W by H; `foot` is the height of a name under each. */
export function columns(n, [w, h], W, H, foot = 0) {
  let best = { c: 1, s: 0 };
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(W / c / w, (H / r - foot) / h); if (s > best.s + 1e-9) best = { c, s }; }
  return best.c;
}
/** Which cell the light is on at t, and since when; the last one keeps it. */
const lit = (t, d, n) => { const each = d / n, i = Math.min(n - 1, Math.floor(t / each)); return { i, s: t - i * each, each }; };

export default {
  name: 'moment-wall',
  group: 'ui',
  dur: 8,
  contactsOf(prm, { d }) {
    const all = kindsOf(prm), each = d / all.length;
    if (prm.walk === false) return [];
    return heard(all.flatMap((it, i) => { const h = it.hits.filter(([u]) => u * it.dur < each - 0.05); return (h.length ? h.slice(0, 3) : [[0, 'tick']]).map(([u, cue]) => heardAs({ t: i * each + u * it.dur, cue })); }));
  },
  params: {
    set: { type: 'string', default: 'tab-bars', meaning: 'the set the wall shows' },
    from: { type: 'number', default: 1, meaning: 'the first moment of the set shown, counted from 1' },
    count: { type: 'number', default: 12, meaning: 'how many, 42 at most' },
    kinds: { type: 'string', default: '', meaning: 'moments by name instead, as set/name, separated by commas' },
    names: { type: 'boolean', default: true, meaning: 'the name of each under it' },
    walk: { type: 'boolean', default: true, meaning: 'a light that goes from one to the next; off, all stand alike and are silent' },
    board: { type: 'boolean', default: false, meaning: 'each cell as a sheet on a drawing board: corner marks, its number, its measures, hatched coats and how it is made' },
    columns: { type: 'number', default: 0, meaning: 'columns; 0 takes as many as let the moments stand largest' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, all = kindsOf(prm), t = elapsed(p, ctx), now = lit(t, ctx.d, all.length), scene = el.closest('[data-scene]')?.dataset.scene ?? 's';
    el.replaceChildren();
    const root = part(el, `mm-ui-wall mo-field${prm.board ? ' is-board' : ''}`), em = parseFloat(el.ownerDocument.defaultView.getComputedStyle(root).fontSize);
    root.style.setProperty('--cols', String(prm.columns || columns(all.length, all[0].box, el.clientWidth, el.clientHeight, prm.names ? em * (prm.board ? 5.4 : 1.9) : 0)));
    all.forEach((it, i) => {
      const on = prm.walk && i === now.i, cell = part(root, `mm-ui-wall__cell${on ? ' is-lit' : ''}`), pic = part(cell, 'mm-ui-wall__pic');
      const own = (t - i * now.each) / it.dur;   // each one's loop begins as its light comes on
      const u = p >= 1 ? it.rest : ((own % 1) + 1) % 1, key = `${scene}-${i}`, o = opts(el, it, key, '', { bare: prm.board && !!it.mark });
      pic.innerHTML = svg(it, (prm.board ? hatch(pic, key) : '') + it.draw(u, o) + (prm.board && it.mark ? marks(it.mark(u, o), it.box[0] * 0.036) : ''), '', 0, true);
      if (!prm.names) return;
      const name = part(cell, 'mm-ui-wall__name'); name.setAttribute('data-micro', '');
      if (prm.board) part(name, 'mm-ui-wall__no', String(i + 1).padStart(2, '0'));
      part(name, 'mm-ui-wall__title', it.title);
      if (prm.board && it.tech) part(cell, 'mm-ui-wall__tech', it.tech).setAttribute('data-micro', '');
    });
  },
};
