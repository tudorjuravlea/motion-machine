// emphasis/confetti: on a milestone's landing, palette chips burst up from the top of the text, turn
// and flutter, and fall under gravity, gone before the window ends. Opt-in: it draws only for a brand
// with a `particles` block, and keeps to that block's count and area (runtime/kit/emit.js). Pure in
// the window's seconds; at p = 0 and p = 1 it writes nothing.
import { admitted, burstAt, clearOf, drawBurst, particlesOf, u01 } from '../../../runtime/kit/emit.js';

const params = {
  count: { type: 'number', default: 32, meaning: 'chips in the burst, 1 to 64, never more than the brand\'s particles.max' },
  flight: { type: 'enum(flat|tumble)', default: 'flat', meaning: 'flat: chips turning in the plane; tumble: pieces that flip and sway in three dimensions and drift down against the air' },
};

// Where the words of the scene are, line by line, in stage pixels.
function wordBoxes(scene, sb, k) {
  const out = [];
  for (const slot of scene.querySelectorAll('[data-slot]')) {
    if (!slot.textContent.trim() || !slot.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = slot.ownerDocument.createRange(); range.selectNodeContents(slot);
    for (const r of range.getClientRects()) if (r.width > 0) out.push([(r.left - sb.left) / k, (r.top - sb.top) / k, r.width / k, r.height / k]);
  }
  return out;
}

// Pieces that tumble: thrown harder, slowed much more by the air, then falling slowly, swaying side to side, each flipping about
// an axis of its own (its back face is paler). The same budget, roles and clearance of words as the flat burst.
function tumble(el, p, ctx) {
  const allow = particlesOf(ctx.style), stage = el.closest('.mm-stage'), scene = el.closest('[data-scene]');
  if (!allow || !stage || !scene || !(p > 0 && p < 1) || !(ctx.u >= 0)) return;
  const sb = stage.getBoundingClientRect(), k = sb.width / stage.offsetWidth || 1, W = stage.offsetWidth, H = stage.offsetHeight, S = Math.min(W, H);
  const eb = el.getBoundingClientRect(), range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  const rs = [...range.getClientRects()].filter((r) => r.width > 0);
  const x = rs.length ? (Math.min(...rs.map((r) => r.left)) - sb.left) / k : (eb.left - sb.left) / k;
  const w = rs.length ? (Math.max(...rs.map((r) => r.right)) - sb.left) / k - x : eb.width / k;
  const y = ((rs.length ? Math.min(...rs.map((r) => r.top)) : eb.top) - sb.top) / k;
  const seed = Math.floor(ctx.random() * 4294967296) >>> 0;
  const size = [0.022 * S, 0.036 * S], at = (i, slot) => u01(seed, i, 20 + slot);
  const want = Math.max(1, Math.min(64, Math.round(Number(ctx.params?.count ?? params.count.default))));
  const n = admitted(want, { max: allow.max, area: allow.area, frame: [W, H], peakArea: (i) => (size[0] + (size[1] - size[0]) * at(i, 0)) ** 2 * 0.6 });
  const parts = burstAt(ctx.u, { seed, count: n, origin: (u) => [x + u * w, y - S * 0.02, 0, -1], spread: 0.95, speed: [0.9 * S, 1.9 * S], drag: 4.2,
    gravity: 1.9 * S, life: [1.6, 2.4], size, stagger: 0.08, fade: 0.2, roles: allow.roles.length, window: ctx.d });
  if (!parts.length) return;
  const clear = wordBoxes(scene, sb, k), doc = el.ownerDocument, cs = getComputedStyle(el), canvas = doc.createElement('canvas');
  canvas.className = 'mm-emit';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = W; canvas.height = H;
  const sx = eb.width / (el.offsetWidth || 1) || 1, sy = eb.height / (el.offsetHeight || 1) || 1;
  Object.assign(canvas.style, { left: `${-(eb.left - sb.left) / sx}px`, top: `${-(eb.top - sb.top) / sy}px`, width: `${(W * k) / sx}px`, height: `${(H * k) / sy}px` });
  if (cs.position === 'static') el.style.position = 'relative';
  el.append(canvas);
  const c = canvas.getContext('2d'), colours = allow.roles.map((role) => cs.getPropertyValue(`--mm-color-${role}`).trim() || cs.color);
  for (const q of parts) {
    const i = q.i, age = ctx.u, phase = at(i, 1) * 2 * Math.PI, rate = 5 + 7 * at(i, 2);
    const sway = Math.sin(age * (2.6 + 2.4 * at(i, 3)) + phase) * 0.04 * S * Math.min(1, age / 0.7);
    const flip = Math.cos(age * rate + phase), roll = 0.45 + 0.55 * Math.abs(Math.cos(age * rate * 0.37 + phase * 2));
    const px = q.x + sway;
    const a = q.alpha * clearOf(px, q.y, clear, q.size * 0.6, S * 0.02) * (flip < 0 ? 0.55 : 1);
    if (!(a > 0.004)) continue;
    c.save();
    c.globalAlpha = a; c.fillStyle = colours[q.role];
    c.translate(px, q.y);
    c.rotate(phase + Math.sin(age * 2.2 + phase) * 0.9);
    c.scale(roll, Math.sign(flip || 1) * Math.max(0.08, Math.abs(flip)));
    c.fillRect(-q.size / 2, -q.size * 0.3, q.size, q.size * 0.6);
    c.restore();
  }
}

export default {
  name: 'confetti',
  group: 'emphasis',
  dur: 'hold',
  emitter: true,
  params,
  at(el, p, ctx) {
    if (ctx.params?.flight === 'tumble') { tumble(el, p, ctx); return; }
    drawBurst(el, p, ctx, ([x, y, w], S) => ({
      shape: 'chip', count: params.count.default,
      origin: (u) => [x + u * w, y - S * 0.02, 0, -1],
      spread: 0.7, speed: [0.7 * S, 1.3 * S], drag: 2.2, gravity: 0.9 * S,
      life: [1.0, 1.5], size: [0.012 * S, 0.02 * S], spin: [-9, 9], stagger: 0.06, fade: 0.3,
    }));
  },
};
