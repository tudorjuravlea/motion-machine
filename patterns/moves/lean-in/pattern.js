// moves/lean-in: the camera goes closer to a phrase of a page that fills the frame, and keeps going from phrase to phrase across
// scenes. A scene starts where the one before it ended (`from`, a data-focus name, or empty for the whole page) and settles on
// its own `focus` over the first part of the scene (`share`), then holds, so the text is still when it is read. The pose is
// the zoom that puts the focus at a chosen height of the frame, clamped so the page always covers the frame: the camera never
// shows what is past the page's edge. Pure in p; writes the camera's transform only.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** The pose that puts the point (cx, cy) of a W x H page at the horizontal middle and height `ay` of the frame at `zoom`, the page still covering the frame. { s, tx, ty }, with transform `translate(tx, ty) scale(s)` about the top left. Pure. */
export function poseOn(W, H, cx, cy, zoom, ay) {
  const s = Math.max(1, zoom);
  return { s, tx: clamp(W / 2 - s * cx, W - s * W, 0), ty: clamp(H * ay - s * cy, H - s * H, 0) };
}
export const WIDE = { s: 1, tx: 0, ty: 0 };

/** Between two poses at eased progress q, 0 to 1: the scale and the shift both move in a straight line, so the page that covers the frame at both ends covers it all the way. Pure. */
export function between(a, b, q) {
  return { s: a.s + (b.s - a.s) * q, tx: a.tx + (b.tx - a.tx) * q, ty: a.ty + (b.ty - a.ty) * q };
}

function centreIn(root, node) {
  let x = 0, y = 0, n = node;
  while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x: x + node.offsetWidth / 2, y: y + node.offsetHeight / 2 };
}

const params = {
  focus: { type: 'string', default: '', meaning: 'the data-focus element the scene settles on; empty settles on the whole page; auto takes the phrase that is neither done nor pending' },
  from: { type: 'string', default: '', meaning: 'the data-focus element the scene starts on (where the scene before it ended); empty starts on the whole page; auto takes the last phrase marked done' },
  zoom: { type: 'number', default: 1.5, meaning: 'how close the camera goes to a focus, 1.1 to 2.2' },
  height: { type: 'number', default: 0.42, meaning: 'where in the frame the focus stands, from the top, 0.25 to 0.6' },
  share: { type: 'number', default: 0.55, meaning: 'the share of the scene the camera takes to arrive, 0.2 to 1' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

export default {
  name: 'lean-in',
  group: 'moves',
  params,
  at(camera, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx?.params };
    const W = camera.offsetWidth, H = camera.offsetHeight;
    const travel = clamp(Number(ctx?.style?.motion?.travel ?? 1), 0, 1.5);
    const zoom = 1 + (clamp(Number(prm.zoom), 1.1, 2.2) - 1) * Math.min(1, travel);
    const ay = clamp(Number(prm.height), 0.25, 0.6);
    const pose = (name) => {
      const node = name ? camera.querySelector(`[data-focus="${name}"]`) : null;
      if (!node || !W || !H) return WIDE;
      const c = centreIn(camera, node);
      return poseOn(W, H, c.x, c.y, zoom, ay);
    };
    // 'auto': the live phrase is the focus (a phrase marked neither done nor pending), the last one marked done is where the scene starts
    const auto = (key) => {
      const all = Array.from(camera.querySelectorAll('[data-focus]'));
      const live = all.find((n) => n.getAttribute('data-p-done') !== 'true' && n.getAttribute('data-p-pending') !== 'true');
      const done = all.filter((n) => n.getAttribute('data-p-done') === 'true').pop();
      const n = key === 'focus' ? live : done;
      return n ? n.getAttribute('data-focus') : '';
    };
    const nameOf = (key) => (String(prm[key] || '') === 'auto' ? auto(key) : String(prm[key] || ''));
    const a = pose(nameOf('from')), b = pose(nameOf('focus'));
    const q = clamp(p / clamp(Number(prm.share), 0.2, 1), 0, 1);
    const e = q >= 1 ? 1 : ctx?.ease ? ctx.ease('move', q) : q;
    const m = between(a, b, e);
    camera.style.transformOrigin = '0 0';
    camera.style.transform = m.s === 1 && m.tx === 0 && m.ty === 0 ? 'none' : `translate(${m.tx.toFixed(3)}px, ${m.ty.toFixed(3)}px) scale(${m.s.toFixed(5)})`;
  },
};
