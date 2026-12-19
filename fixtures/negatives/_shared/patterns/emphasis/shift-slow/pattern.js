// Gate fixture stub (W-DEADSTOP): a slow drift of 10 px and back. With `whole` it is placed on whole pixels, so it waits and jumps; without,
// by a transform at any fraction. At p = 1 nothing remains.
export default {
  name: 'shift-slow',
  group: 'emphasis',
  params: { whole: { type: 'boolean', default: false, meaning: 'place it on whole pixels' } },
  dur: 1.2,
  at(el, p, ctx) {
    const x = Math.sin(Math.PI * p) * 10, whole = ctx.params?.whole === true;
    el.style.position = p >= 1 || !whole ? '' : 'relative';
    el.style.left = p >= 1 || !whole ? '' : `${Math.round(x)}px`;
    el.style.translate = p >= 1 || whole ? 'none' : `${x.toFixed(3)}px 0`;
  },
};
