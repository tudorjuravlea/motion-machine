// entrances/speaker-set: the set a cut-out speaker stands in, drawn in the brand's roles: flat blocks, layered
// paper, a torn sheet, a printed pattern, a lit wall, a ribbon of light, an instrument. The shapes come from
// sets.js; each piece slides in from its own side, or is drawn along its line, a little after the one before.
// What belongs to the head is placed by CSS on the face the kit found, so it follows the shot. At p = 1 nothing moves.
import { luminance } from '../../../runtime/kit/scheme.js';
import { KINDS, VARIANTS, arriveAt, setOf } from './sets.js';

const NS = 'http://www.w3.org/2000/svg';
/** Tones that are a role laid thin: they stand on a coat of canvas, so what is behind them never shows through. */
const THIN = ['soft', 'hush'];
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export default {
  name: 'speaker-set',
  group: 'entrances',
  dur: 'slow',
  params: {
    kind: { type: 'enum(blocks|hills|sheet|print|studio|ribbon|dial)', default: 'blocks', meaning: 'which set' },
    variant: { type: 'number', default: 1, meaning: 'which of the set\'s four pictures, 1 to 4: give each thought another' },
    place: { type: 'enum(back|front)', default: 'back', meaning: 'what stands behind the speaker, or what stands in front of them (hills, sheet and ribbon have something in front)' },
  },
  at(el, p, ctx) {
    if (p <= 0) return;
    const W = el.clientWidth, H = el.clientHeight, prm = ctx.params ?? {};
    if (!W || !H) return;
    const kind = KINDS.includes(prm.kind) ? prm.kind : 'blocks', list = setOf(kind, Math.min(VARIANTS, Number(prm.variant ?? 1)), prm.place === 'front' ? 'front' : 'back', W, H);
    const q = ctx.d > 0 && ctx.u != null ? clamp01(ctx.u / ctx.d) : clamp01(p), doc = el.ownerDocument;
    const role = (n) => luminance(getComputedStyle(el).getPropertyValue(`--mm-color-${n}`).trim()), far = (n) => Math.abs(role(n) - role('accentInk'));
    const counter = far('ink') > far('canvas') ? 'ink' : 'canvas';
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', `speaker-set speaker-set--${kind} speaker-set--on-${counter}`); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('aria-hidden', 'true');
    list.forEach((s, i) => {
      const k = arriveAt(q, i, list.length), e = k >= 1 ? 1 : 1 - (1 - k) ** 4;
      if (k <= 0) return;
      const g = doc.createElementNS(NS, 'g'), path = doc.createElementNS(NS, 'path');
      let node = path;
      if (s.at === 'head') g.setAttribute('class', 'speaker-set__head');
      path.setAttribute('d', s.d);
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('class', ['speaker-set__piece', `speaker-set__fill--${s.fill === 'counter' ? counter : s.fill}`, s.stroke && `speaker-set__line--${s.stroke}`, s.glow && 'speaker-set__glow', s.lit && 'speaker-set__lit', s.rib && 'speaker-set__rib'].filter(Boolean).join(' '));
      if (THIN.includes(s.fill)) {
        const coat = doc.createElementNS(NS, 'path');
        coat.setAttribute('d', s.d); coat.setAttribute('fill-rule', 'evenodd'); coat.setAttribute('class', 'speaker-set__fill--canvas');
        node = doc.createElementNS(NS, 'g'); node.append(coat, path);
      }
      if (s.paper) node.classList.add('speaker-set__paper');
      if (s.w) path.style.strokeWidth = `${s.w.toFixed(2)}px`;
      const still = !s.from[0] && !s.from[1], op = (s.op ?? 1) * (still && !s.draw ? e : 1);
      if (op < 1) node.style.opacity = op.toFixed(3);
      if (!still && e < 1) node.style.translate = `${((1 - e) * s.from[0]).toFixed(2)}px ${((1 - e) * s.from[1]).toFixed(2)}px`;
      if (s.draw && e < 1) { path.setAttribute('pathLength', '1'); path.style.strokeDasharray = '1'; path.style.strokeDashoffset = (1 - e).toFixed(4); }
      g.append(node); svg.append(g);
    });
    el.append(svg);
  },
};
