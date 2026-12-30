// data/atlas: a map that tells a story. The view flies from one place to another; places light up as a route reaches them, or
// as a sweep passes; an area can be shaded. The land is runtime/kit/land.js (public-domain outlines), drawn in the Mercator
// projection, so a shape keeps its form at every zoom. Places are given as longitude and latitude, never by name alone.
import { LAND, PER_DEGREE } from '../../../runtime/kit/land.js';
import { circle, clamp01, clock, inOut, line, list, mixN, numbers, out3, paint, poly, sizeOf, sounds } from '../../../runtime/kit/figure.js';

const RAD = Math.PI / 180, TOP = 80;
/** The Mercator place of a longitude and latitude, in degrees at the equator, y going down. */
export const project = (lon, lat) => [lon, -Math.log(Math.tan(Math.PI / 4 + (Math.min(TOP, Math.max(-TOP, lat)) * RAD) / 2)) / RAD];
let land = null;
/** The land once projected, as path data. */
function landPath() {
  if (land) return land;
  let out = '';
  for (const ring of LAND.split('z')) {
    const n = ring.match(/-?\d+/g)?.map(Number);
    if (!n) continue;
    let x = n[0], y = n[1]; const pts = [project(x / PER_DEGREE, y / PER_DEGREE)];
    for (let i = 2; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; pts.push(project(x / PER_DEGREE, y / PER_DEGREE)); }
    out += `M${pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L')}Z`;
  }
  land = out;
  return out;
}
/** Places written `Lisbon: -9.1, 38.7 | Rio: -43.2, -22.9`: a name, its longitude and its latitude, up to eight. */
export const placesOf = (text) => list(text).map((r) => { const at = r.lastIndexOf(':'), [lon, lat] = numbers(r.slice(at + 1)); return { name: r.slice(0, at).trim(), lon, lat }; }).filter((p) => Number.isFinite(p.lon) && Number.isFinite(p.lat)).slice(0, 8);
/** A view `lon, lat, degrees across`; without one, the view that holds every place with room round it. */
export function viewOf(text, places, aspect) {
  const [lon, lat, across] = numbers(text);
  if (Number.isFinite(across)) { const [x, y] = project(lon, lat); return { x, y, w: Math.min(360, Math.max(12, across)) }; }
  if (!places.length) { const [x, y] = project(10, 25); return { x, y, w: 300 }; }
  const p = places.map((q) => project(q.lon, q.lat)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, w: Math.min(360, Math.max(30, w * 1.7, h * 1.9 * aspect)) };
}
/** The view k of the way from a to b: the width by its logarithm, the centre so that the flight looks even. */
export function flight(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const w = Math.exp(mixN(Math.log(a.w), Math.log(b.w), k)), e = Math.abs(b.w - a.w) > 1e-6 ? (a.w - w) / (a.w - b.w) : k;
  return { x: mixN(a.x, b.x, e), y: mixN(a.y, b.y, e), w };
}
/** Points along the way between two screen places: straight, or a curve that bends up. */
const way = (a, b, bend) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - d * bend]; return Array.from({ length: 41 }, (_, i) => { const t = i / 40, s = 1 - t; return [s * s * a[0] + 2 * s * t * m[0] + t * t * b[0], s * s * a[1] + 2 * s * t * m[1] + t * t * b[1]]; }); };

/** Where in the beat the places are told: when it starts and how long it takes; a flight comes first. */
const tellSpan = (fly) => (fly ? [0.45, 0.5] : [0.1, 0.8]);
/** When each place lights up, as a share of the telling: in turn, as the route gets there, or as the sweep passes over it. */
export function reachOf(places, prm) {
  const n = places.length, legs = prm.route === 'line' || prm.route === 'arc' ? n - 1 : 0;
  if (prm.look === 'radar') { const c = viewOf(prm.view, places, 1); return places.map((p) => { const [x, y] = project(p.lon, p.lat); return ((Math.atan2(y - c.y, x - c.x) / (2 * Math.PI) + 1.25) % 1) * 0.85; }); }
  return places.map((_, i) => (legs ? (i / legs) * 0.85 : n > 1 ? (i / n) * 0.8 : 0));
}

export default {
  name: 'atlas',
  group: 'data',
  // what is heard: the view as it flies or the sweep as it sets off, then each place
  contactsOf: (prm, { d }) => { const places = placesOf(prm?.places), fly = Boolean(String(prm?.from ?? '').trim()), [a, b] = tellSpan(fly); return sounds(d, fly || prm?.look === 'radar' ? [[0.02, 'slide', -3]] : [], reachOf(places, prm ?? {}).map((r) => [a + b * r, 'pop'])); },
  dur: 3.6,
  params: {
    places: { type: 'string', default: '', meaning: 'the places, in the order they are told: `Lisbon: -9.1, 38.7 | Rio: -43.2, -22.9` (longitude, latitude), up to eight' },
    view: { type: 'string', default: '', meaning: 'where the view ends: `longitude, latitude, degrees across` (12 to 360); empty holds every place' },
    from: { type: 'string', default: '', meaning: 'where the view starts, written the same way; empty starts on the final view' },
    route: { type: 'enum(none|line|arc)', default: 'none', meaning: 'the way from each place to the next: none, a straight line, a curve' },
    area: { type: 'string', default: '', meaning: 'a shaded area: longitude and latitude pairs round its edge, `-9 38, -7 37, …`' },
    look: { type: 'enum(map|radar)', default: 'map', meaning: 'map: land on a plain sea; radar: thin outlines, rings and one sweep that finds the places' },
    pick: { type: 'number', default: 0, meaning: 'the place in the accent with the larger name, counted from 1; 0 is the last' },
    full: { type: 'boolean', default: false, meaning: 'the map fills the frame to its edges (`layouts/drawing` stands the words on it)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, places = placesOf(prm.places), { W, H, u } = sizeOf(el);
    if (!W) return;
    const q = clock(p, ctx), aspect = W / H, end = viewOf(prm.view, places, aspect), from = String(prm.from ?? '').trim() ? viewOf(prm.from, places, aspect) : null;
    const v = from ? flight(from, end, inOut(q / 0.45)) : end, s = W / v.w, X = (a) => W / 2 + (a[0] - v.x) * s, Y = (a) => H / 2 + (a[1] - v.y) * s, scr = (lon, lat) => { const a = project(lon, lat); return [X(a), Y(a)]; };
    const radar = prm.look === 'radar', [t0, tl] = tellSpan(from), tell = clamp01((q - t0) / tl), pick = Math.round(Number(prm.pick ?? 0)) || places.length, shapes = [], texts = [];
    const m = `translate(${(W / 2 - v.x * s).toFixed(2)} ${(H / 2 - v.y * s).toFixed(2)}) scale(${s.toFixed(4)})`;
    const step = [1, 2, 5, 10, 20, 30].find((d) => v.w / d <= 8) ?? 45;
    for (let a = -180; a <= 180; a += step) { const x = X([a, 0]); if (x > 0 && x < W) shapes.push({ d: line(x, 0, x, H), stroke: 'hush', w: 0.12 * u }); }
    for (let b = Math.ceil(-TOP / step) * step; b <= TOP; b += step) { const y = Y(project(0, b)); if (y > 0 && y < H) shapes.push({ d: line(0, y, W, y), stroke: 'hush', w: 0.12 * u }); }
    shapes.push({ d: landPath(), fill: radar ? 'none' : 'surface', stroke: radar ? 'accent' : 'muted', w: (radar ? 0.2 : 0.16) * u, m });
    const area = numbers(prm.area), pts = []; for (let i = 0; i + 1 < area.length; i += 2) pts.push(scr(area[i], area[i + 1]));
    if (pts.length > 2) { const k = clamp01(tell / 0.3); shapes.push({ d: poly(pts), fill: 'shade', op: k }, { d: poly(pts), stroke: 'accent', w: 0.45 * u, draw: k }); }
    const at = places.map((c) => scr(c.lon, c.lat)), n = at.length, legs = prm.route === 'line' || prm.route === 'arc' ? n - 1 : 0, reach = reachOf(places, prm);
    if (radar) {
      const c = [W / 2, H / 2], R = Math.hypot(W, H) / 2;
      for (const k of [0.25, 0.5, 0.75]) shapes.push({ d: circle(...c, R * k), stroke: 'soft', w: 0.16 * u });
      if (tell > 0 && tell < 0.9) { const a0 = (tell / 0.85 - 0.25) * 2 * Math.PI, wedge = (w) => poly([c, ...Array.from({ length: 9 }, (_, i) => [c[0] + Math.cos(a0 - (w * i) / 8) * R, c[1] + Math.sin(a0 - (w * i) / 8) * R])]), op = clamp01((0.9 - tell) / 0.06); shapes.push({ d: wedge(0.5), fill: 'accent', op: 0.12 * op }, { d: wedge(0.22), fill: 'accent', op: 0.16 * op }, { d: line(...c, c[0] + Math.cos(a0) * R, c[1] + Math.sin(a0) * R), stroke: 'accent', w: 0.35 * u, op }); }
    }
    for (let i = 0; i < legs; i++) {
      const k = inOut((tell - reach[i]) / (reach[i + 1] - reach[i])), w = way(at[i], at[i + 1], prm.route === 'arc' ? 0.22 : 0);
      shapes.push({ d: poly(w, false), stroke: 'canvas', w: 1.5 * u, draw: k }, { d: poly(w, false), stroke: 'accent', w: 0.8 * u, draw: k });
      if (k > 0 && k < 1) { const e = w[Math.round(k * 40)]; shapes.push({ d: circle(...e, 1.3 * u), fill: 'accent' }); }
    }
    at.forEach((a, i) => {
      const k = q >= 1 ? 1 : clamp01((tell - reach[i] + 0.02) / 0.1);
      if (k <= 0 || a[0] < 0 || a[0] > W || a[1] < 0 || a[1] > H) return;   // a place outside the view is not named
      const hero = i + 1 === pick, r = (hero ? 1.9 : 1.3) * u, right = a[0] < W * 0.6;
      shapes.push({ d: circle(...a, r * (1 + 2.4 * out3(k))), stroke: 'accent', w: 0.3 * u, op: hero ? 1 - 0.55 * k : 1 - k }, { d: circle(...a, r * out3(k)), fill: hero ? 'accent' : 'ink', stroke: 'canvas', w: 0.4 * u });
      if (places[i].name) texts.push({ text: places[i].name, x: a[0] + (right ? 1 : -1) * (r + 1.8 * u), y: a[1], ax: right ? 0 : 1, face: hero ? 'display' : 'text', size: hero ? 'l' : 'm', plate: hero ? 'accent' : 'canvas', op: k });
    });
    paint(el, { shapes, texts }, { name: 'atlas', clip: true });
  },
};
