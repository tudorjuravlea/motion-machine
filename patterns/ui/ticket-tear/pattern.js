// ui/ticket-tear: a ticket is torn along its perforation, hole by hole, the ticket tugging and shedding a crumb of paper at
// every snap; the freed stub turns away and falls, and what is left settles into the middle with its ragged edge.
import { elapsed, part, roomIn } from '../../../runtime/kit/ui.js';
import { random, hash } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);

/** How far down the perforation the tear has run, in links of n + 1: each link gives way quickly, then holds. */
export function tornAt(t, n, wait, dur) {
  const u = clamp01((t - wait) / dur) * (n + 1), k = Math.floor(u);
  return u >= n + 1 ? n + 1 : k + smooth((u - k) / 0.45);
}

/** The shared edge of the two halves, top to bottom: x off the perforation at each y. `side` -1 bites into the ticket, 1 into the stub. */
export function edgeOf(side, { th, n, r, bite, jag }, torn) {
  const pts = [], pitch = th / (n + 1);
  const arc = (y, rad, from, to) => { for (let i = 0; i <= 8; i++) { const a = from + ((to - from) * i) / 8; pts.push([side * rad * Math.sin(a), y - rad * Math.cos(a)]); } };
  arc(0, bite, Math.PI / 2, Math.PI);
  for (let j = 0; j <= n; j++) {
    const a = j === 0 ? bite : j * pitch + r, b = j === n ? th - bite : (j + 1) * pitch - r;
    jag[j].forEach((dx, i) => { const y = a + ((b - a) * (i + 1)) / (jag[j].length + 1); if (y < torn * pitch) pts.push([dx, y]); });
    if (j < n) arc((j + 1) * pitch, r, 0, Math.PI);
  }
  arc(th, bite, 0, Math.PI / 2);
  return pts;
}

export default {
  name: 'ticket-tear',
  group: 'ui',
  dur: 5,
  params: {
    title: { type: 'string', default: '', meaning: 'the ticket\'s main words; empty uses the slot text' },
    line: { type: 'string', default: '', meaning: 'a smaller line under the title' },
    mark: { type: 'string', default: '', meaning: 'a short word over the title' },
    stub: { type: 'string', default: '', meaning: 'the words on the stub that is torn off' },
    holes: { type: 'number', default: 9, meaning: 'holes along the perforation, each a snap (5 to 14)' },
    wait: { type: 'number', default: 1, meaning: 'seconds the whole ticket is read before it is torn (0 to 3)' },
    tear: { type: 'number', default: 1.9, meaning: 'seconds the tear takes (0.6 to 3)' },
    size: { type: 'number', default: 1, meaning: 'the ticket\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, title = String(prm.title || el.textContent.trim());
    el.replaceChildren();
    roomIn(el);
    const root = part(el, 'mm-ticket'), W = el.clientWidth, H = el.clientHeight;
    const tw = Math.min(W * 0.96, H * 1.5) * num(prm.size, 1, 0.5, 1), th = tw * 0.5, sw = tw * 0.28, tx = tw - sw;
    const n = Math.round(num(prm.holes, 9, 5, 14)), wait = num(prm.wait, 1, 0, 3), dur = num(prm.tear, 1.9, 0.6, 3), t = elapsed(p, ctx);
    const rnd = random(hash('ticket')), jag = Array.from({ length: n + 1 }, () => Array.from({ length: 5 }, () => (rnd() - 0.5) * tw * 0.022));
    const geo = { th, n, r: Math.min(tw * 0.011, th / (n + 1) * 0.24), bite: th * 0.075, jag };
    const torn = tornAt(t, n, wait, dur), q = torn / (n + 1), pitch = th / (n + 1);
    const free = Math.max(0, t - wait - dur), settle = smooth((free - 0.35) / 0.9);
    const tug = torn > 0 && q < 1 ? Math.sin(Math.PI * clamp01((torn % 1) * 1.6)) * tw * 0.006 : 0;
    const x0 = (W - tw) / 2, y0 = (H - th) / 2, shift = (sw / 2) * settle;

    const half = (cls, left, width, clip) => {
      const wrap = part(root, `mm-ticket__half mm-ticket__${cls}`);
      wrap.style.cssText = `left:${f2(x0 + left)}px;top:${f2(y0)}px;width:${f2(width)}px;height:${f2(th)}px;font-size:${f2(tw * 0.05)}px`;
      const paper = part(wrap, 'mm-ticket__paper');
      paper.style.clipPath = `polygon(${clip.map(([x, y]) => `${f2(x)}px ${f2(y)}px`).join(',')})`;
      return { wrap, paper };
    };
    const main = half('main', 0, tx + geo.bite, [[0, 0], ...edgeOf(-1, geo, torn).map(([x, y]) => [tx + x, y]), [0, th]]);
    main.wrap.style.transform = `translateX(${f2(shift - tug)}px) rotate(${f2(-0.6 * settle)}deg)`;
    if (prm.mark) part(main.paper, 'mm-ticket__mark', String(prm.mark));
    const head = part(main.paper, 'mm-ticket__title', title);
    if (prm.line) part(main.paper, 'mm-ticket__line', String(prm.line));
    main.paper.style.width = `${f2(tx)}px`;
    for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.55; f -= 0.08) head.style.fontSize = `${180 * f}%`;

    const b = geo.bite;
    const stub = half('stub', tx - b, sw + b, [...edgeOf(1, geo, torn).reverse().map(([x, y]) => [b + x, y]), [sw + b, 0], [sw + b, th]]);
    part(stub.paper, 'mm-ticket__stubwords', String(prm.stub ?? '')).style.cssText = `left:${f2(b)}px;width:${f2(sw)}px`;
    // attached, it hinges at the tear's front; free, it turns away, falls and is gone
    const front = Math.min(th, torn * pitch), fall = free * free;
    stub.wrap.style.transformOrigin = `${f2(b)}px ${f2(q < 1 ? front : th * 0.5)}px`;
    stub.wrap.style.transform = q < 1
      ? `rotate(${f2(8 * q)}deg)`
      : `translate(${f2(tw * (0.02 + 0.1 * free))}px, ${f2(th * (1.5 * fall - 0.12 * free))}px) perspective(${f2(tw * 1.6)}px) rotate(${f2(8 + 40 * free)}deg) rotateY(${f2(Math.min(70, 75 * free))}deg)`;
    stub.wrap.style.opacity = f2(1 - smooth((free - 0.55) / 0.4));
    if (free > 1) stub.wrap.style.visibility = 'hidden';

    // crumbs: two from every snap, falling from the hole that gave
    for (let j = 1; j <= n; j++) for (let k = 0; k < 2; k++) {
      const age = t - wait - (dur * j) / (n + 1), r = [rnd(), rnd(), rnd()];
      if (age <= 0 || age >= 0.7) continue;
      const c = part(root, 'mm-ticket__crumb'), s = tw * (0.006 + 0.008 * r[0]);
      c.style.cssText = `width:${f2(s)}px;height:${f2(s * 0.7)}px;left:${f2(x0 + tx + (r[1] - 0.5) * tw * 0.16 * age + shift)}px;top:${f2(y0 + j * pitch - tw * 0.05 * r[2] * age + th * 1.3 * age * age)}px;opacity:${f2(1 - smooth((age - 0.35) / 0.35))};transform:rotate(${f2(age * 500 * (r[2] - 0.5))}deg)`;
    }
  },
};
