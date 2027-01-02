// entrances/logo-splash: a drop falls on a water line and splashes; the logo is pushed up out of the water, whole in
// width from the first moment, overshoots, wobbles and drips as it settles. At rest it is the plain element.
import { linear } from '../../../runtime/kit/letters.js';
import { random } from '../../../runtime/kit/random.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const f = (x) => x.toFixed(1);
const out = (x) => 1 - (1 - clamp(x)) ** 3;
const HIT = 0.22, LIFT = 0.31, UP = 0.44;   // the drop lands, the crown stands, then the logo comes up

const drop = (x, y, r, angle, stretch) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * stretch)}" ry="${f(r / Math.sqrt(stretch))}" transform="rotate(${f(angle)} ${f(x)} ${f(y)})"/>`;
const tear = (x, y, r, long) => `<path d="M${f(x)} ${f(y - r * 2.4 * long)}C${f(x + r * 0.3)} ${f(y - r * long)} ${f(x + r)} ${f(y - r * 0.7)} ${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 0 1 ${f(x - r)} ${f(y)}C${f(x - r)} ${f(y - r * 0.7)} ${f(x - r * 0.3)} ${f(y - r * long)} ${f(x)} ${f(y - r * 2.4 * long)}Z"/>`;
// back ease: runs past 1 by about a tenth and comes back
const over = (a) => 1 + 2.7 * (a - 1) ** 3 + 1.7 * (a - 1) ** 2;
// the box of what is drawn in the element (its picture, or its words' lines), in the scene's own pixels
function inkBox(el, scene) {
  const s = scene.getBoundingClientRect(), k = s.width / (scene.offsetWidth || 1) || 1;
  let rects = [...el.querySelectorAll('img, svg')].map((n) => n.getBoundingClientRect());
  if (!rects.length) { const r = el.ownerDocument.createRange(); r.selectNodeContents(el); rects = [...r.getClientRects()]; }
  rects = rects.filter((r) => r.width > 1 && r.height > 1);
  if (!rects.length) rects = [el.getBoundingClientRect()];
  const own = el.getBoundingClientRect();
  const x0 = Math.min(...rects.map((r) => r.left)), x1 = Math.max(...rects.map((r) => r.right)), y0 = Math.min(...rects.map((r) => r.top)), y1 = Math.max(...rects.map((r) => r.bottom));
  return { x: (x0 - s.left) / k, y: (y0 - s.top) / k, w: (x1 - x0) / k, h: (y1 - y0) / k, ex: (own.left - s.left) / k, ey: (own.top - s.top) / k };
}

export default {
  name: 'logo-splash',
  group: 'entrances',
  dur: 2.2,
  params: {
    color: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the palette role of the liquid' },
    drops: { type: 'number', default: 14, meaning: 'loose droplets thrown out by the splash (0 to 30)' },
    size: { type: 'number', default: 1, meaning: 'how big the falling drop is (0.5 to 2)' },
    crown: { type: 'number', default: 1, meaning: 'how high the splash leaps (0.4 to 2)' },
    wobble: { type: 'number', default: 1, meaning: 'how much it wobbles as it settles (0 to 2)' },
    seed: { type: 'number', default: 3, meaning: 'another splash of the same kind (1 to 99)' },
  },
  at(el, p, ctx) {
    const q = linear(ctx, p);
    if (q >= 1) return;
    const scene = el.closest('[data-scene]');
    if (!scene) return;
    const prm = ctx.params ?? {}, box = inkBox(el, scene);
    const W = scene.offsetWidth, H = scene.offsetHeight, unit = Math.min(W, H);
    const rnd = random(`splash ${Math.round(num(prm.seed, 1, 99, 3))} ${el.dataset.slot ?? ''}`);
    const R = unit * 0.03 * num(prm.size, 0.5, 2, 1), high = num(prm.crown, 0.4, 2, 1);
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;

    // the water line lies just under the logo and never above its foot; it drains away once the logo stands
    const low = box.y + box.h, line = Math.max(low + 2, Math.min(H - R * 1.5, low + Math.max(box.h * 0.08, R * 1.8))) + unit * 0.12 * clamp((q - 0.86) / 0.12);
    const a = clamp((q - LIFT) / UP), sink = (line - box.y + box.h * 0.1) * (1 - (a > 0 ? over(a) : 0));
    const wave = R * 0.45 * Math.exp(-4 * clamp((q - HIT) / 0.7)), water = (x) => line + wave * Math.sin((x - cx) / (R * 1.5) - q * 38);
    const across = (x0, x1, dx, dy) => Array.from({ length: 49 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 48; return `${f(x - dx)} ${f(water(x) - dy)}`; }).join('L');
    let wet = '', ring = '', soak = '';

    if (q < HIT) {
      const k = (q / HIT) ** 2;
      wet += tear(cx, -R * 3 + (line + R * 2) * k, R, 1 + 1.6 * (q / HIT));
    }
    // the water's surface, a little wider than the logo, and two ripples spreading on it
    const calm = clamp((q - 0.76) / 0.2), half = (box.w / 2 + R * 4) * out((q - HIT) / 0.16);
    if (q > HIT && calm < 1) ring += `<path d="M${across(cx - half, cx + half, 0, 0)}" stroke-width="${f(R * 0.5 * (1 - calm))}"/>`;
    for (const k of [(q - HIT) / 0.4, (q - HIT - 0.14) / 0.4, (q - LIFT - UP * 0.8) / 0.25]) {
      if (k <= 0 || k >= 1) continue;
      const rx = (box.w * 0.72 + R * 3) * out(k) + R;
      ring += `<ellipse cx="${f(cx)}" cy="${f(line)}" rx="${f(rx)}" ry="${f(Math.min(rx * 0.22, R * 2.4))}" stroke-width="${f(R * 0.45 * (1 - k))}"/>`;
    }
    const pool = (q - HIT) / 0.5;
    if (pool > 0 && pool < 1) soak += `<ellipse cx="${f(cx)}" cy="${f(line)}" rx="${f((R * 2 + box.w * 0.45 * out(pool)) * (1 - pool * pool))}" ry="${f(R * 0.9 * (1 - pool))}"/>`;
    // the crown that stands up where the drop went in: pointed tongues, the outer ones leaning and lower, a bead on each
    const up = (q - HIT) / 0.13;
    if (up > 0 && up < 1) {
      const rise = Math.sin(Math.PI * up ** 0.7), C = R * 1.4;
      for (let i = -3; i <= 3; i++) {
        const at = cx + i * C * (0.8 + 1.2 * out(up)), tall = C * (3.2 - 0.45 * Math.abs(i)) * high * rise, tip = at + i * C * (0.35 + 0.9 * up), w = C * 0.62 * (1 - 0.5 * up);
        wet += `<path d="M${f(at - w)} ${f(line)}Q${f(at)} ${f(line - tall * 0.35)} ${f(tip)} ${f(line - tall)}Q${f(at)} ${f(line - tall * 0.15)} ${f(at + w)} ${f(line)}Z"/>${drop(tip, line - tall - C * 0.5 * up, C * 0.3 * rise, -90 + i * 16, 1.2)}`;
      }
    }
    // loose droplets thrown out sideways and falling back, never over the logo's place
    for (let i = 0, n = Math.round(num(prm.drops, 0, 30, 14)); i < n; i++) {
      const side = i % 2 ? 1 : -1, vx = side * unit * (0.15 + 0.75 * rnd()), vy = -unit * (0.25 + 0.5 * rnd()) * high, r = R * (0.22 + 0.32 * rnd()), t = (q - HIT) * 1.3, g = unit * 2.4;
      if (t <= 0 || t >= 0.62) continue;
      const x = cx + side * R * 5 + vx * t, y = line + vy * t + (g * t * t) / 2;
      if (!(Math.abs(x - cx) < box.w / 2 + R * 2 && y < line + r * 2 && y > box.y - r * 2)) wet += drop(x, y, r * (1 - (t / 0.62) ** 3), (Math.atan2(vy + g * t, vx) * 180) / Math.PI, 1.6);
    }
    // drips that fall back from the logo's lower edge into the water
    for (let i = 0; i < 6; i++) {
      const x = box.x + box.w * ((i + 0.2 + 0.6 * rnd()) / 6), born = LIFT + UP * (0.5 + 0.7 * rnd()), t = (q - born) / 0.14;
      if (t <= 0 || t >= 1) continue;
      const from = low + Math.min(0, sink) - R * 0.2;
      wet += tear(x, from + Math.max(0, line - from) * t * t, R * 0.32 * (1 - 0.4 * t), 1 + 0.8 * t);
    }

    // the logo: pushed up from under the water, hidden only below the line (far wider and higher than itself)
    if (q < 0.98) {
      const edge = line - box.ey - sink;
      el.style.clipPath = `path('M${f(-W)} ${f(-H * 2)}H${f(2 * W)}V${f(edge)}L${across(box.x + box.w * 1.5 + R * 10, box.x - box.w * 0.5 - R * 10, box.ex, box.ey + sink)}Z')`;
      if (q <= LIFT) el.style.clipPath = "path('M0 0Z')";
    }
    el.style.translate = `0 ${f(sink)}px`;
    // words come up in the liquid's colour and dry into their own
    const own = el.ownerDocument.defaultView.getComputedStyle(el).color, liquid = Math.round(100 * (1 - clamp((q - 0.6) / 0.36)));
    if (liquid) el.style.color = `color-mix(in srgb, var(--mm-color-${prm.color === 'ink' ? 'ink' : 'accent'}) ${liquid}%, ${own})`;
    const w = clamp((q - LIFT - UP * 0.6) / (1 - LIFT - UP * 0.6)), swing = num(prm.wobble, 0, 2, 1) * Math.sin(w * Math.PI * 4) * (1 - w) ** 1.5;
    if (swing) {
      el.style.transformOrigin = `${f(cx - box.ex)}px ${f(low - box.ey)}px`;
      el.style.scale = `${(1 + 0.045 * swing).toFixed(4)} ${(1 - 0.06 * swing).toFixed(4)}`;
      el.style.rotate = `${(1.2 * swing).toFixed(3)}deg`;
    }

    const doc = el.ownerDocument, svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', `mm-logo-splash mm-logo-splash--${prm.color === 'ink' ? 'ink' : 'accent'}`);
    svg.setAttribute('data-mm-overlay', '');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<g class="ring">${ring}</g><g class="soak">${soak}</g><g class="wet">${wet}</g>`;
    let top = el;
    while (top.parentElement && top.parentElement !== scene) top = top.parentElement;
    scene.insertBefore(svg, top);   // behind the scene's content: the liquid never covers a word
  },
};
