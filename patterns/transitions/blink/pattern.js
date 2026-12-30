// transitions/blink: the frame closes and opens like an eye: two lids meet over the old scene and part on the new one.
import { clean, cutClock, hide, inOut, over } from '../../../runtime/kit/cuts.js';

const SHUT = 0.4, OPEN = 0.48;
/** How open the eye is at q: 1 is the whole frame, 0 is shut. It shuts fast and opens slower. */
export const lidAt = (q) => (q < SHUT ? 1 - inOut(q / SHUT) ** 1.2 : q < OPEN ? 0 : inOut((q - OPEN) / (1 - OPEN)) ** 1.4);

export default {
  name: 'blink',
  group: 'transitions',
  dur: 'standard',
  params: { lid: { type: 'enum(ink|accent|canvas|surface)', default: 'ink', meaning: 'the palette role of the lids' } },
  at(incoming, p, ctx = {}) {
    const to = ctx.to ?? incoming, from = ctx.from;
    clean(from, to);
    if (p >= 1) return;
    const W = to.offsetWidth || 1, H = to.offsetHeight || 1, q = cutClock(p, ctx), k = lidAt(q), f = (x) => Math.round(x * 10) / 10, mid = H * 0.52;
    hide(q < (SHUT + OPEN) / 2 ? to : from);
    // each lid's edge bows away from the middle; wide open, both are past the frame's edges
    const up = mid - k * H * 1.05, dn = mid + k * H * 1.05, edge = 0.34 * H * k, e = -W * 0.05, r = W * 1.05;
    const lid = (y, bow, back) => `M${f(e)} ${f(y - bow * 0.1)}Q${f(W / 2)} ${f(y + bow)} ${f(r)} ${f(y - bow * 0.1)}V${f(back)}H${f(e)}Z`;
    over(to, k >= 1 ? [] : [{ d: lid(up + edge, -edge * 1.6, -H), fill: ctx.params?.lid ?? 'ink' }, { d: lid(dn - edge, edge * 1.6, 2 * H), fill: ctx.params?.lid ?? 'ink' }], 'blink');
  },
};
