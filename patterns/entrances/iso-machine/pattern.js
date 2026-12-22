// entrances/iso-machine: a machine that works, seen from the corner. Four tones of the brand's own ink on its
// ground, one part lit in the accent. It runs on the piece's clock, so it goes on working across a cut; the beat
// moves the view to the part it names, from the part before it, and the light goes with it.
import { MACHINES, PARTS, facesOf, frameOf, solidsAt } from './machines.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const REST = 0.66;   // the instant of the cycle a deck stands at
const part = (v) => (PARTS.includes(v) ? v : '');

export default {
  name: 'iso-machine',
  group: 'entrances',
  dur: 'slow',
  params: {
    kind: { type: 'enum(press|sorter|coffee)', default: 'press', meaning: 'which machine: a stamping press, a sorting belt, a coffee machine' },
    lit: { type: 'enum(none|feed|work|drive|out)', default: 'none', meaning: 'the part in the accent: where things come in, where the work is done, what drives it, where things come out' },
    from: { type: 'enum(build|none|feed|work|drive|out)', default: 'build', meaning: 'where the view and the light come from: build puts the machine together, none starts from the whole of it, a part starts from that part' },
    near: { type: 'number', default: 1.28, meaning: 'how close the view comes to the lit part, 1 (the whole machine stays) to 2.5' },
    period: { type: 'number', default: 2.4, meaning: 'seconds of one working cycle, 1 to 8' },
  },
  at(el, p, ctx) {
    if (p <= 0) return;
    const W = el.clientWidth, H = el.clientHeight, prm = ctx.params ?? {};
    if (!W || !H) return;
    const kind = MACHINES.includes(prm.kind) ? prm.kind : 'press', lit = part(prm.lit), before = part(prm.from), build = !prm.from || prm.from === 'build';
    const period = Math.min(8, Math.max(1, Number(prm.period ?? 2.4))), cycle = ctx.deck ? REST : ctx.t / period, q = clamp01(p);
    const all = frameOf(kind), zoom = Math.min(2.5, Math.max(1, Number(prm.near ?? 1.28)));
    const fit = Math.min((W * 0.94) / (all[2] - all[0]), (H * 0.94) / (all[3] - all[1]));
    const view = (name) => { const b = name ? frameOf(kind, name) : all, whole = [(all[0] + all[2]) / 2, (all[1] + all[3]) / 2], mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], k = name ? zoom : 1, pull = name ? clamp01((zoom - 1) * 1.5) : 0; return [whole[0] + (mid[0] - whole[0]) * pull, whole[1] + (mid[1] - whole[1]) * pull, k]; };
    const a = view(before), b = view(lit), go = build ? clamp01((q - 0.45) / 0.55) : q, e = go * go * (3 - 2 * go), [cx, cy, k] = a.map((v, i) => v + (b[i] - v) * e);
    const s = fit * k, doc = el.ownerDocument, svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'iso-machine'); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('aria-hidden', 'true');
    const list = solidsAt(kind, cycle), rank = (o) => o.at[0] + o.at[2] * 0.9, hi = Math.max(...list.map(rank)), lo = Math.min(...list.map(rank));
    for (const o of list) {
      let drop = 0, seen = 1;
      if (build && q < 1) {   // each piece comes down into its place, the base first, then from where things come in
        const r = o.item ? 1 : clamp01((rank(o) - lo) / (hi - lo)), u = clamp01((q / 0.7 - r * 0.62) / 0.38);
        if (u <= 0) continue;
        drop = (1 - (1 - (1 - u) ** 3)) * 3.2; seen = clamp01(u * 3);
      }
      const g = doc.createElementNS(NS, 'g');
      g.setAttribute('class', `iso-machine__solid${o.item ? ' iso-machine__solid--thing' : o.base ? ' iso-machine__solid--base' : ''}`);
      if (seen < 1) g.style.opacity = seen.toFixed(3);
      const light = o.part === lit && o.part ? (before === lit ? 1 : e) : o.part === before && o.part ? 1 - e : 0;
      for (const f of facesOf(o)) {
        const d = `M${f.pts.map(([x, y]) => `${(W / 2 + (x - cx) * s).toFixed(1)} ${(H / 2 + (y - drop - cy) * s).toFixed(1)}`).join('L')}Z`;
        const put = (cls, opacity) => { const n = doc.createElementNS(NS, 'path'); n.setAttribute('d', d); n.setAttribute('class', cls); if (opacity < 1) n.style.opacity = opacity.toFixed(3); g.append(n); };
        put('iso-machine__face', 1);
        if (light > 0 && f.shade !== 'dark') put('iso-machine__light', light);
        put(`iso-machine__shade iso-machine__shade--${f.shade}`, 1);
      }
      svg.append(g);
    }
    el.append(svg);
  },
};
