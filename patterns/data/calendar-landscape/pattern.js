// data/calendar-landscape: a month of days lies flat like a calendar, then the view tips over and each day rises into a
// column as tall as its value, a wave from the first day to the last: a small landscape seen from above at an angle,
// the higher the day the stronger its colour. The highest day is lit and named. Every value comes from the `values`
// param; with none, nothing is drawn.
const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const back = (x) => { const u = clamp01(x) - 1; return 1 + 2.1 * u * u * u + 1.1 * u * u; };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  values: { type: 'string', default: '', meaning: 'one number for each day in order, separated by commas, up to 42' },
  columns: { type: 'number', default: 7, meaning: 'days in a row (4 to 10)' },
  start: { type: 'number', default: 0, meaning: 'empty places before the first day, for the weekday it falls on (0 to 6)' },
  label: { type: 'string', default: '', meaning: 'a few words for the highest day, under its value' },
  suffix: { type: 'string', default: '', meaning: 'text after the highest value, such as a unit' },
  color: { type: 'enum(accent|glow|ink)', default: 'accent', meaning: 'the colour a high day turns' },
  height: { type: 'number', default: 1, meaning: 'how tall the landscape stands (0.4 to 1.8)' },
  turn: { type: 'number', default: -32, meaning: 'how far the grid is turned as it is seen, in degrees (-45 to 45)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

export default {
  name: 'calendar-landscape',
  group: 'data',
  dur: 2.8,
  params,
  at(el, p, ctx) {
    const q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const prm = { ...DEFAULTS, ...ctx.params };
    const days = String(prm.values).split(',').map((s) => s.trim()).filter((s) => s !== '' && Number.isFinite(Number(s))).slice(0, 42).map((s) => ({ text: s, v: Math.max(0, Number(s)) }));
    const W = el.offsetWidth, H = el.offsetHeight;
    el.classList.add('mm-calendar');
    el.replaceChildren();
    if (!days.length || !W || !H) return;
    const doc = el.ownerDocument;
    const cols = Math.round(num(prm.columns, 7, 4, 10)), off = Math.round(num(prm.start, 0, 0, 6)) % cols, rows = Math.ceil((days.length + off) / cols);
    const max = Math.max(...days.map((d) => d.v)) || 1, peak = days.findIndex((d) => d.v === max);
    const tall = 2.3 * num(prm.height, 1, 0.4, 1.8);                       // the highest column, in day widths
    const turned = (num(prm.turn, -32, -45, 45) * Math.PI) / 180;
    const view = (k) => ({ a: turned * k, e: ((90 - 55 * k) * Math.PI) / 180 });  // from straight above to a low angle
    const point = (V, x, y, z) => {
      const X = x * Math.cos(V.a) - y * Math.sin(V.a), Y = x * Math.sin(V.a) + y * Math.cos(V.a);
      return [X, Y * Math.sin(V.e) - z * Math.cos(V.e)];
    };
    const place = (i) => { const c = i + off; return [(c % cols) - cols / 2 + 0.5, Math.floor(c / cols) - rows / 2 + 0.5]; };
    // one scale for the whole entrance, from the finished view, with room over the top for the name
    const F = view(1), G = view(0);
    const extent = (V, z) => {
      const pts = days.flatMap((d, i) => { const [x, y] = place(i); return [-0.5, 0.5].flatMap((i2) => [-0.5, 0.5].flatMap((j) => [point(V, x + i2, y + j, 0), point(V, x + i2, y + j, z(d))])); });
      return { x0: Math.min(...pts.map((c) => c[0])), x1: Math.max(...pts.map((c) => c[0])), y0: Math.min(...pts.map((c) => c[1])), y1: Math.max(...pts.map((c) => c[1])) };
    };
    const em = Math.min(W, H) * 0.052, headroom = em * 4.2;
    const end = extent(F, (d) => (d.v / max) * tall), flat = extent(G, () => 0);
    const sEnd = Math.min((W * 0.86) / (end.x1 - end.x0), (H * 0.9 - headroom) / (end.y1 - end.y0));
    const sFlat = Math.min((W * 0.8) / (flat.x1 - flat.x0), (H * 0.76) / (flat.y1 - flat.y0), sEnd * 1.25);
    const tip = smooth((q - 0.12) / 0.42);
    const V = view(tip), s = sFlat + (sEnd - sFlat) * tip;
    const ox = W / 2 - ((1 - tip) * (flat.x0 + flat.x1) / 2 + tip * (end.x0 + end.x1) / 2) * s;
    const oy = H / 2 + (headroom / 2) * tip - ((1 - tip) * (flat.y0 + flat.y1) / 2 + tip * (end.y0 + end.y1) / 2) * s;
    const at = (x, y, z) => { const [X, Y] = point(V, x, y, z); return [ox + X * s, oy + Y * s]; };

    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-calendar__land'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('aria-hidden', 'true');
    const colour = `var(--mm-color-${['glow', 'ink'].includes(prm.color) ? prm.color : 'accent'})`;
    const mix = (a, share, b) => `color-mix(in srgb, ${a} ${r1(share)}%, ${b})`;
    const face = (pts, fill) => {
      const e = doc.createElementNS(NS, 'path');
      e.setAttribute('d', `M ${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L ')} Z`);
      e.style.fill = fill; e.style.stroke = fill;
      svg.append(e);
      return e;
    };
    const lit = smooth((q - 0.78) / 0.16);
    let top = null;
    // the far days first, so the near ones stand in front of them
    const order = days.map((d, i) => { const [x, y] = place(i); return { d, i, x, y, far: x * Math.sin(V.a) + y * Math.cos(V.a) }; }).sort((a, b) => a.far - b.far);
    for (const { d, i, x, y } of order) {
      const born = smooth((q - (i / days.length) * 0.08) / 0.1);
      if (born <= 0) continue;
      const rise = clamp01((q - 0.3 - (i / Math.max(1, days.length - 1)) * 0.3) / 0.28);
      const z = (d.v / max) * tall * (rise >= 1 ? 1 : back(rise)), half = 0.42 * (0.6 + 0.4 * born);
      const c = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([i2, j]) => [x + i2, y + j]);
      const low = c.map(([a, b]) => at(a, b, 0)), high = c.map(([a, b]) => at(a, b, z));
      // the share of the colour follows the value, and only as far as the column has risen
      const share = d.v ? 22 + 70 * (d.v / max) ** 1.6 * smooth(rise) : 0;
      let body = mix(colour, share, 'var(--mm-color-surface)');
      if (i === peak) body = mix(colour, share + (100 - share) * lit, 'var(--mm-color-surface)');
      if (!d.v) body = mix('var(--mm-color-muted)', 22, 'var(--mm-color-canvas)');
      if (born < 1) body = mix(body, born * 100, 'var(--mm-color-canvas)');
      if (z > 0.005) {
        // of the four sides, the two turned toward the eye
        for (const [m, n, shade] of [[3, 2, 74], [V.a < 0 ? 0 : 2, V.a < 0 ? 3 : 1, 52]]) face([low[m], low[n], high[n], high[m]], mix(body, shade, 'var(--mm-color-canvas)'));
      }
      const roof = face(high, body);
      roof.style.stroke = mix(body, 65, 'var(--mm-color-ink)'); roof.style.strokeWidth = `${r1(Math.max(0.6, s * 0.012))}px`;
      if (i === peak) top = { x, y, z, body };
    }
    el.append(svg);

    // the name of the highest day, over it on a short stem
    if (top && lit > 0) {
      // the name stands clear over the whole landscape; its stem reaches down to the day
      const [px, py] = at(top.x, top.y, top.z), crest = Math.min(py - em, oy + end.y0 * s - em * 0.35), stem = (py - crest) * lit;
      const line = doc.createElementNS(NS, 'path');
      line.setAttribute('d', `M ${r1(px)} ${r1(py)} v ${r1(-stem)}`);
      line.style.cssText = `stroke:var(--mm-color-ink);stroke-width:${r1(Math.max(1.5, em * 0.09))}px;fill:none`;
      const dot = doc.createElementNS(NS, 'circle');
      dot.setAttribute('cx', r1(px)); dot.setAttribute('cy', r1(py)); dot.setAttribute('r', r1(em * 0.18 * lit));
      dot.style.fill = 'var(--mm-color-ink)';
      svg.append(line, dot);
      const tag = doc.createElement('div');
      tag.className = 'mm-calendar__peak';
      const value = doc.createElement('b');
      value.textContent = `${days[peak].text}${prm.suffix}`;
      tag.append(value);
      if (prm.label) { const words = doc.createElement('span'); words.textContent = prm.label; tag.append(words); }
      tag.style.left = `${r1(px)}px`;
      tag.style.bottom = `${r1(H - crest + em * 0.1 - (1 - lit) * em * 0.6)}px`;
      if (lit < 1) tag.style.opacity = lit.toFixed(3);
      el.append(tag);
      // a long name over an edge day is held inside the slot
      const half = tag.offsetWidth / 2, clear = Math.min(W - half, Math.max(half, px));
      tag.style.left = `${r1(clear)}px`;
    }
  },
};
