// grounds/picture-wall: a tilted wall of pictures in rows that slide slowly past each other, neighbours in opposite
// directions, fading into the canvas at every edge. With no pictures it hangs plates painted in the brand's roles, and the
// rows further from the middle move a little in front: the wall is gently curved. Pure in ctx.t, the same again every cycle.
import { groundCanvas, roleRgb } from '../../../runtime/kit/atmosphere.js';
import { listOf } from '../../../runtime/kit/ui.js';

const num = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(Number(v)) && v !== '' ? Number(v) : d));
const hex = (c, a = 1) => `#${[...c, 255 * a].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const PER = 3, SHAPE = 1.5;   // pictures in a row before it repeats; a tile's width over its height
const pictures = new Map(), sprites = new Map();
function picture(src) {
  if (!pictures.has(src)) {
    const img = new Image(), e = { img, ready: false };
    img.src = src;
    e.done = img.decode().then(() => { e.ready = true; }, () => {});
    pictures.set(src, e);
  }
  return pictures.get(src);
}

// a plain plate in the brand's roles: a sky, a sun and two hills, each arrangement its own
function plate(g, w, h, n, roles) {
  const [sky, sun, near] = [['surface', 'accent', 'muted'], ['accent', 'ink', 'muted'], ['muted', 'ink', 'accent'], ['soft', 'accent', 'muted'], ['ink', 'accent', 'muted']][n % 5];
  const role = (r) => hex(roles(r === 'soft' ? 'line' : r));
  g.fillStyle = role(sky); g.fillRect(0, 0, w, h);
  g.fillStyle = role(sun); g.beginPath(); g.arc(w * (0.2 + 0.6 * ((n * 0.37) % 1)), h * (0.34 + 0.1 * (n % 3)), h * (0.13 + 0.05 * (n % 2)), 0, 2 * Math.PI); g.fill();
  g.fillStyle = role(near);
  for (const [at, top, reach, alpha] of [[0.25 + 0.4 * ((n * 0.61) % 1), 0.56, 0.75, 0.55], [0.8 - 0.5 * ((n * 0.29) % 1), 0.72, 0.9, 1]]) {
    g.globalAlpha = alpha; g.beginPath(); g.ellipse(w * at, h * (top + 0.5), w * reach * 0.6, h * 0.5, 0, 0, 2 * Math.PI); g.fill();
  }
  g.globalAlpha = 1;
}

// one tile, drawn once: rounded, with its shadow, and the picture covering it
function sprite(doc, entry, n, w, h, roles) {
  const ink = roles('ink'), canvas = roles('canvas'), shade = ink.reduce((a, v) => a + v) < canvas.reduce((a, v) => a + v) ? ink : canvas;
  const key = `${entry?.img.src ?? n} ${w} ${h} ${['ink', 'canvas', 'accent', 'surface', 'muted', 'line'].map((r) => roles(r).join())}`;
  if (sprites.has(key)) return sprites.get(key);
  const m = Math.ceil(h * 0.12), c = doc.createElement('canvas');
  c.width = w + 2 * m; c.height = h + 2 * m;
  const g = c.getContext('2d'), r = h * 0.07;
  g.translate(m, m);
  g.shadowColor = hex(shade, 0.45); g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03;
  g.fillStyle = hex(roles('surface')); g.beginPath(); g.roundRect(0, 0, w, h, r); g.fill();
  g.shadowColor = hex(shade, 0); g.save(); g.clip();
  if (entry) {
    const { img } = entry, s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) * 0.2, img.naturalWidth * s, img.naturalHeight * s);
  } else plate(g, w, h, n, roles);
  g.restore();
  g.lineWidth = Math.max(1, h * 0.006); g.strokeStyle = hex(ink, 0.14); g.beginPath(); g.roundRect(0, 0, w, h, r); g.stroke();
  sprites.set(key, { c, m });
  while (sprites.size > 60) sprites.delete(sprites.keys().next().value);
  return sprites.get(key);
}

const GROUND = {
  name: 'picture-wall',
  group: 'grounds',
  stillS: 3,
  quiet: ['under'],
  params: {
    pictures: { type: 'string', default: '', meaning: 'the pictures on the wall, paths under assets/, separated by |; empty hangs plain plates in the brand\'s colours' },
    rows: { type: 'number', default: 4, meaning: 'how many rows fit the frame\'s short side: fewer is bigger pictures (2 to 7)' },
    tilt: { type: 'number', default: -9, meaning: 'how far the wall leans, in degrees (-25 to 25)' },
    strength: { type: 'number', default: 0.85, meaning: 'how strongly the pictures show over the canvas (0 to 1)' },
    under: { type: 'enum(ink|muted|accent)', default: 'ink', meaning: 'the palette role of the words in front: the wall softens behind them as much as that role needs' },
    cycle: { type: 'number', default: 20, meaning: 'seconds until the wall is the first one again; longer is slower (8 to 60)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const doc = el.ownerDocument, colours = new Map();
    const roles = (r) => { if (!colours.has(r)) colours.set(r, roleRgb(el, r)); return colours.get(r); };
    ['ink', 'canvas', 'accent', 'surface', 'muted', 'line'].forEach(roles);
    const list = listOf(v('pictures')).map(picture);
    const lap = ((ctx.t / num(v('cycle'), 8, 60, 20)) % 1 + 1) % 1;
    const draw = () => {
      const { x, W, H } = groundCanvas(el, ctx.w, ctx.h);
      el.firstElementChild?.setAttribute('data-media', '');
      const short = Math.min(W, H), h = Math.round(short / num(v('rows'), 2, 7, 4)), w = Math.round(h * SHAPE), gap = Math.round(h * 0.09);
      const D = Math.hypot(W, H), period = PER * (w + gap), half = Math.ceil(D / 2 / (h + gap));
      const have = list.filter((e) => e.ready);
      x.save();
      x.globalAlpha = num(v('strength'), 0, 1, 0.85);
      x.translate(W / 2, H / 2);
      x.rotate((num(v('tilt'), -25, 25, -9) * Math.PI) / 180);
      for (let j = -half; j <= half; j++) {
        const row = j + 16, dir = row % 2 ? 1 : -1, y = j * (h + gap) - h / 2;
        const from = -D / 2 - period + (((dir * lap * period + row * 0.43 * (w + gap)) % period) + period) % period;
        for (let k = 0, at = from; at < D / 2; k++, at = from + k * (w + gap)) {
          const n = row * 2 + (k % PER), e = have.length ? have[n % have.length] : null;
          if (at + w < -D / 2) continue;
          const s = sprite(doc, e, n, w, h, roles);
          x.drawImage(s.c, Math.round((at - s.m) * 20) / 20, y - s.m);
        }
      }
      x.restore();
      // the middle sits further back, and every edge goes back into the canvas
      x.globalCompositeOperation = 'destination-out';
      x.save(); x.translate(W / 2, H / 2); x.scale(W / 2, H / 2);
      const soft = x.createRadialGradient(0, 0, 0, 0, 0, 1.1);
      for (const [stop, a] of [[0, 0.62], [0.45, 0.55], [0.75, 0.22], [1, 0]]) soft.addColorStop(stop, hex(roles('ink'), a));
      x.fillStyle = soft; x.fillRect(-1, -1, 2, 2); x.restore();
      const band = short * 0.2;
      for (const [x0, y0, x1, y1] of [[0, 0, 0, band], [0, H, 0, H - band], [0, 0, band, 0], [W, 0, W - band, 0]]) {
        const g = x.createLinearGradient(x0, y0, x1, y1);
        for (const [stop, a] of [[0, 1], [0.35, 0.65], [0.7, 0.2], [1, 0]]) g.addColorStop(stop, hex(roles('ink'), a));
        x.fillStyle = g; x.fillRect(0, 0, W, H);
      }
      x.globalCompositeOperation = 'source-over';
    };
    draw();
    const late = list.filter((e) => !e.ready);
    if (late.length) ctx.afterSettle?.(() => Promise.all(late.map((e) => e.done)).then(draw));
  },
};
export default GROUND;
