// ui/moment: one small interface moment, large: a button that is pressed, an icon that turns into another, a loader, a number
// that rolls, a word that bends. What it draws comes from runtime/kit/moments; this gives it its place, its words and its time.
import { find, heardAs, loops, opts, svg } from '../../../runtime/kit/moments/index.js';
import { elapsed, heard, holdIn, part } from '../../../runtime/kit/ui.js';
import { PICTURE, PICTURE_BOX } from './picture.js';

export default {
  name: 'moment',
  group: 'ui',
  dur: 4,
  contactsOf: (prm, { d }) => heard(loops(find(prm.kind ?? 'tab-bars/sliding-pill'), d, prm.pace).times().map(heardAs)),
  params: {
    kind: { type: 'string', default: 'tab-bars/sliding-pill', meaning: 'which moment, as set/name; the card lists the sets' },
    words: { type: 'string', default: '', meaning: 'the words in it, separated by |; an empty one keeps its own' },
    pace: { type: 'number', default: 1, meaning: 'how fast it plays: 2 is twice as fast' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in, 0.2 to 1' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, it = find(prm.kind), scene = el.closest('[data-scene]')?.dataset.scene ?? 's';
    el.replaceChildren();
    if (el.clientHeight >= ctx.unit * 0.7) holdIn(el);   // a line of words has no height of its own: there the drawing takes the layout's
    const root = part(el, 'mm-ui-moment mo-field');
    root.style.scale = String(Math.min(1, Math.max(0.2, prm.size)));
    const u = loops(it, ctx.d, prm.pace).u(elapsed(p, ctx)), o = opts(el, it, `${scene}-${el.dataset.slot ?? ''}`, prm.words), asset = el.dataset.asset, own = asset && PICTURE[it.ref];
    root.innerHTML = own ? svg({ box: PICTURE_BOX }, own(u, { ...o, asset })) : svg(it, it.draw(u, o));
    if (own) ctx.afterSettle?.(() => { const img = el.ownerDocument.createElement('img'); img.src = asset; return img.decode().catch(() => {}); });
  },
};
