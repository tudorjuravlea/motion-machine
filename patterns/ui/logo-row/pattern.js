// ui/logo-row: names or logos go by without end, evenly spaced, each on its own plate: along a line, over an arc, or
// round a tilted orbit with a few words in the middle. The one in the middle (or in front) stands a little larger.
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const mod = (x, m) => ((x % m) + m) % m;
const fade = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };

// the points of an ellipse at equal distances along it, so the plates keep even spacing all round
function ellipse(rx, ry) {
  const pts = Array.from({ length: 241 }, (_, i) => [rx * Math.cos((i / 240) * TAU), ry * Math.sin((i / 240) * TAU)]), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (share) => { const s = mod(share, 1) * len[240]; let i = 1; while (len[i] < s) i++; const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
}

export default {
  name: 'logo-row',
  group: 'ui',
  dur: 6,
  params: {
    names: { type: 'string', default: '', meaning: 'the names, separated by |; empty uses the slot text' },
    logos: { type: 'string', default: '', meaning: 'paths of your logos under assets/, separated by |; they stand in the row before the names' },
    path: { type: 'enum(line|arc|orbit)', default: 'line', meaning: 'the way they travel' },
    speed: { type: 'number', default: 0.6, meaning: 'places moved each second; below 0 goes the other way (-3 to 3)' },
    rows: { type: 'number', default: 1, meaning: 'rows of a line or an arc; the second runs the other way (1 to 3)' },
    title: { type: 'string', default: '', meaning: 'a few words in the middle of an orbit' },
    plate: { type: 'boolean', default: true, meaning: 'each on a plate of the surface role; off stands them bare' },
    size: { type: 'number', default: 1, meaning: 'how large they are (0.5 to 1.6)' },
  },
  at(el, prog, ctx) {
    if (el.dataset.mmLabel === undefined) el.dataset.mmLabel = el.textContent.trim();
    const prm = ctx.params ?? {}, t = elapsed(prog, ctx), path = prm.path === 'arc' || prm.path === 'orbit' ? prm.path : 'line';
    const asset = el.dataset.asset ? [el.dataset.asset] : [], logos = listOf(prm.logos).length ? listOf(prm.logos) : asset;
    const list = [...logos.map((src) => ({ src })), ...listOf(prm.names || el.dataset.mmLabel).map((name) => ({ name }))];
    el.replaceChildren();
    if (!list.length) return;
    const plain = prm.plate === false || prm.plate === 'false';
    const root = part(el, `mm-ui-logo-row mm-ui-logo-row--${path}${plain ? ' mm-ui-logo-row--plain' : ''}`);
    // the way runs the whole width of the frame and is centred on it, wherever the slot stands
    const scene = el.closest('[data-scene]') ?? el, sr = scene.getBoundingClientRect(), k = sr.width / (scene.offsetWidth || 1) || 1;
    root.style.left = `${((sr.left - el.getBoundingClientRect().left) / k - el.clientLeft).toFixed(2)}px`;
    root.style.width = `${scene.offsetWidth}px`;
    const W = root.offsetWidth, H = root.offsetHeight;
    if (!W || !H) return;
    root.style.fontSize = `${Math.min(W, scene.offsetHeight) * (scene.offsetHeight > scene.offsetWidth ? (path === 'orbit' ? 0.044 : 0.06) : 0.064) * num(prm.size, 0.5, 1.6, 1)}px`;
    const doc = el.ownerDocument;
    const make = (it) => {
      const n = part(root, `mm-ui-logo-row__item${it.src ? ' mm-ui-logo-row__item--logo' : ''}`);
      if (!it.src) n.appendChild(doc.createElement('span')).textContent = it.name;
      if (it.src) { const img = n.appendChild(doc.createElement('img')); img.alt = ''; img.src = new URL(it.src, doc.baseURI).href; }
      return n;
    };
    // every plate is as wide as the widest, so the spacing is the same everywhere
    const probe = list.map(make), em = parseFloat(doc.defaultView.getComputedStyle(root).fontSize);
    const wide = Math.max(em * 4.2, ...probe.map((n) => (n.querySelector('img') ? em * 4.2 : n.offsetWidth)));
    probe.forEach((n) => n.remove());
    const tall = em * 2.5, gap = em * 0.7, step = wide + gap, speed = num(prm.speed, -3, 3, 0.6);
    const place = (n, x, y, scale, turn, alpha) => {
      n.style.width = `${wide}px`; n.style.height = `${tall}px`;
      n.style.opacity = alpha.toFixed(3);
      if (alpha <= 0) n.style.visibility = 'hidden';
      n.style.transform = `translate(${(W / 2 + x - wide / 2).toFixed(2)}px, ${(H / 2 + y - tall / 2).toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    };

    if (path === 'orbit') {
      const rx = Math.max(wide * 0.75, W / 2 - wide * 0.58 - (scene.offsetHeight > scene.offsetWidth ? wide * 0.06 : 0)), ry = clamp(H * 0.34, tall * 1.9, Math.max(tall * 1.9, rx * 0.85));
      const round = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
      const many = list.length * Math.max(1, Math.floor(round / (step * 0.92) / list.length)), at = ellipse(rx, ry);
      for (let i = 0; i < many; i++) {
        const [x, y] = at((i + t * speed) / many), near = (y / ry + 1) / 2, n = make(list[i % list.length]);
        place(n, x, y, 0.68 + 0.42 * near, 0, 0.55 + 0.45 * near);
        n.style.zIndex = String(Math.round(near * 100));
      }
      if (prm.title) { const h = part(root, 'mm-ui-logo-row__title', String(prm.title)); h.style.fontSize = `${em * 1.5}px`; h.style.maxWidth = `${Math.max(wide, 2 * rx - wide * 1.5)}px`; }
      return;
    }
    const rows = Math.round(num(prm.rows, 1, 3, 1)), many = list.length * Math.max(1, Math.ceil((W + 2 * step) / (step * list.length))), loop = many * step;
    const R = W * (scene.offsetHeight > scene.offsetWidth ? 1.1 : 0.85), sag = path === 'arc' ? R * (1 - Math.cos(W / 2 / R)) : 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < many; i++) {
      const x = mod(i * step + (t - ctx.d) * speed * step * (r % 2 ? -1 : 1) + r * step * 0.5 + loop / 2, loop) - loop / 2;
      const a = path === 'arc' ? x / R : 0, px = path === 'arc' ? R * Math.sin(a) : x;
      const y = (r - (rows - 1) / 2) * tall * 1.45 + (path === 'arc' ? R * (1 - Math.cos(a)) - sag / 2 : 0);
      const mid = fade(1 - Math.abs(px) / step), scale = 1 + 0.16 * mid, n = make(list[mod(i + r * Math.ceil(list.length / 2), list.length)]);
      place(n, px, y, scale, (a * 180) / Math.PI, Math.abs(px) - wide * 0.65 < W / 2 ? 1 : 0);
      // both ends fade alike (a mask); a copy of a name that runs past the frame's edge is scenery, not words to read
      const name = n.querySelector('span');
      if (name && Math.abs(px) + (name.offsetWidth * scale) / 2 > W / 2) name.setAttribute('aria-hidden', 'true');
    }
    if (logos.length) ctx.afterSettle(() => Promise.all([...root.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))));
  },
};
