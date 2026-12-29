// What a brand's exchange form does not give, measured on its slides (SPEC §8): the type scale, the spacing, the layout and
// the mono font. One module on purpose: when the form carries these itself, this is the only place to change.
//
// The slides may be a stranger's. They are served from memory to a sandboxed page that has no network and no file
// outside their folder, against a clock. A deck made by this engine states its sizes in its styles and they are read
// from there; any other is measured as it is drawn: sizes as shares of a deck's base size, the alignment of its
// headlines, the gaps between its blocks. A value that one slide alone gives, or that the slides disagree on, is a guess.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { UsageError } from './cli.mjs';
import { listInside, readInside } from './path-safe.mjs';
import { MIME } from './static.mjs';
import { isSafeFamily } from './style-values.mjs';

const W = 1920, H = 1080, BASE = 128;   // the frame and base size of a 16x9 deck (runtime/kit/kit.js)
const SIZES = ['display', 'h1', 'h2', 'body', 'caption', 'micro'];
const MAX_PAGES = 40, MAX_FILE = 50 * 1024 * 1024, MAX_STEPS = 80;
const COMPACT = 0.6;   // the kit's spacing multiplier for a compact brand
export const isSlides = (path) => /\.html?$/i.test(path) && !/^effects\//i.test(path) && !path.split('/').some((p) => p.startsWith('.') || p === 'node_modules');


/** A page as { name, read(path) } from a file on disk; `read` reaches its folder and nothing above it. */
function diskPage(file) {
  const abs = resolve(file), dir = dirname(abs);
  return { name: basename(abs), read: (path) => { try { return statSync(resolve(dir, path)).size > MAX_FILE ? null : readInside(dir, path); } catch { return null; } } };
}

/** The pages of `--slides <file|folder>`: the file, or every page of the folder (its index.html alone when it has one). */
export function slidePages(path) {
  if (!existsSync(path)) throw new UsageError(`--slides not found: ${path}`);
  if (!statSync(path).isDirectory()) {
    if (!isSlides(basename(path))) throw new UsageError(`--slides names an HTML file or a folder of them, not ${basename(path)}`);
    return [diskPage(path)];
  }
  if (existsSync(resolve(path, 'index.html'))) return [diskPage(resolve(path, 'index.html'))];
  return listInside(path).files.filter(isSlides).sort().slice(0, MAX_PAGES).map((f) => diskPage(resolve(path, f)));
}

/** The pages among the files of a zip. */
export function heldPages(files) {
  const all = [...files.keys()].filter(isSlides).sort();
  return (all.includes('index.html') ? ['index.html'] : all.slice(0, MAX_PAGES)).map((name) => ({ name, read: (path) => files.get(path) ?? null }));
}

// ---------------------------------------------------------------- in the page (no closures over module scope)

/** What a deck made by this engine states: its type sizes, spacing, radius, layout and mono font; null for any other page. */
function readStated() {
  const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(`--mm-${n}`).trim(), px = (n) => parseFloat(v(n));
  const stage = document.querySelector('.mm-stage');
  if (!stage || !v('size-body') || !v('headline-scale')) return null;
  const list = (n) => { const out = []; for (let i = 0; v(`${n}-${i}`); i++) out.push(px(`${n}-${i}`)); return out; };
  return {
    frame: [stage.offsetWidth, stage.offsetHeight], slides: document.querySelectorAll('.mm-scene').length,
    sizes: Object.fromEntries(['display', 'h1', 'h2', 'body', 'caption', 'micro'].map((r) => [r, px(`size-${r}`)])),
    headline: Number(v('headline-scale')), density: Number(v('density')), align: v('align'), mono: v('font-mono').replace(/^["']|["']$/g, ''),
    space: list('space'), radius: list('radius'), tracking: { display: px('tracking-display'), text: px('tracking-text') },
  };
}

/** The slides on the page now: each a list of the texts it shows, sizes and places as shares of the slide's height and width. */
function readSlides() {
  const shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const all = [...document.body.querySelectorAll('*')].filter((e) => !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(e.tagName) && shown(e));
  const like = all.map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ r }) => r.width >= innerWidth * 0.3 && r.height >= innerHeight * 0.3 && r.width / r.height > 1.2 && r.width / r.height < 2.6);
  const root = document.scrollingElement;
  let frames = [];
  if (root.scrollHeight > innerHeight * 1.4 || root.scrollWidth > innerWidth * 1.4) {   // slides laid out one after the other
    const wide = like.filter(({ r }) => r.width >= innerWidth * 0.6);
    frames = wide.filter((a) => wide.some((b) => b.e !== a.e && !a.e.contains(b.e) && !b.e.contains(a.e) && Math.abs(b.r.width - a.r.width) < 4 && Math.abs(b.r.height - a.r.height) < b.r.height * 0.1));
    frames = frames.filter((a) => !frames.some((b) => b.e !== a.e && b.e.contains(a.e)));
  }
  if (!frames.length) {
    const inView = like.filter(({ r }) => r.width <= innerWidth + 2 && r.height <= innerHeight + 2).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    frames = [inView ?? { e: document.body, r: { x: 0, y: 0, left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight } }];
  }
  return frames.map(({ e: frame, r: f }) => {
    const zoom = frame.offsetHeight ? f.height / frame.offsetHeight : 1, blocks = new Map();
    for (const e of all) {
      if (!frame.contains(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      const cs = getComputedStyle(e), code = !!e.closest('code, pre, kbd, samp'), head = e.closest('h1, h2, h3');
      let own = head ?? e;   // the block the words belong to: a headline split into words, or a bold word in a line, is one block
      while (!head && own !== frame && getComputedStyle(own).display.startsWith('inline') && own.parentElement) own = own.parentElement;
      const range = document.createRange(); range.selectNodeContents(own);
      const r = range.getBoundingClientRect(), text = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(' ').replace(/\s+/g, ' ').trim();
      if (r.right <= f.left || r.left >= f.right || r.bottom <= f.top || r.top >= f.bottom || !r.width) continue;
      const size = (parseFloat(cs.fontSize) * zoom) / f.height, b = blocks.get(own);
      if (b) { b.text += ` ${text}`; if (size > b.size) b.size = size; continue; }
      blocks.set(own, { text, size, code, head: !!head, family: cs.fontFamily, track: (parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize), centred: cs.textAlign === 'center',
        x: (r.left - f.left) / f.width, right: (r.right - f.left) / f.width, y: (r.top - f.top) / f.height, bottom: (r.bottom - f.top) / f.height });
    }
    return [...blocks.values()].filter((b) => b.text.trim());
  }).filter((s) => s.length);
}

// ---------------------------------------------------------------- opening a page

/** Opens one page and returns { stated } or { slides }: the texts of every slide, stepped with the arrow key when it shows one at a time. */
async function openPage(browser, { name, read }) {
  const origin = 'http://slides.invalid';
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    let body = null;
    if (url.origin === origin) { try { body = read(decodeURIComponent(url.pathname.slice(1))); } catch { body = null; } }
    if (!body) return url.origin === origin ? route.fulfill({ status: 404, body: '' }) : route.abort();
    return route.fulfill({ body, contentType: MIME[extname(url.pathname).toLowerCase()] ?? 'application/octet-stream' });
  });
  await ctx.routeWebSocket(/.*/, (ws) => ws.close());
  const page = await ctx.newPage();
  await page.goto(`${origin}/${name.split('/').map(encodeURIComponent).join('/')}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const stated = await page.evaluate(readStated);
  if (stated) return { stated };

  const settled = async () => {   // what the page shows once two readings agree
    let last = '', now;
    for (let i = 0; i < 20; i++) { now = await page.evaluate(readSlides); const s = JSON.stringify(now); if (s === last) break; last = s; await page.waitForTimeout(120); }
    return now;
  };
  const key = (slides) => JSON.stringify(slides.map((s) => s.map((b) => b.text)));
  const slides = await settled();
  if (slides.length !== 1) return { slides };
  const seen = new Set([key(slides)]);
  for (let i = 0, idle = 0; i < MAX_STEPS && idle < 3; i++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(400);   // an entrance may begin late: the slide before must be gone
    const next = await settled(), k = key(next);
    if (!next.length || seen.has(k)) { idle++; continue; }
    idle = 0; seen.add(k);
    const before = slides.at(-1).map((b) => b.text), after = next[0].map((b) => b.text);
    if (before.every((t) => after.includes(t))) slides[slides.length - 1] = next[0]; else slides.push(next[0]);   // the same slide, one step further
  }
  return { slides };
}

// ---------------------------------------------------------------- from texts to values

const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** The value most slides give, of [slide, value, weight] rows: { value, slides, share }; values within `tol` of each other are one. */
function common(rows, tol = 0.05) {
  const groups = [];
  for (const [slide, value, weight = 1] of [...rows].sort((a, b) => a[1] - b[1])) {
    const g = groups.at(-1);
    if (g && value <= g.values[0] * (1 + tol)) { g.values.push(value); g.on.add(slide); g.weight += weight; } else groups.push({ values: [value], on: new Set([slide]), weight });
  }
  const best = groups.sort((a, b) => b.on.size - a.on.size || b.weight - a.weight)[0];
  return best && { value: median(best.values), slides: best.on.size, share: best.on.size / new Set(rows.map((r) => r[0])).size };
}
const sure = (c) => c.slides > 1 && c.share >= 0.5;

/** The values a list of slides gives. */
function fromSlides(slides, monoName, familyOf) {
  const scale = {}, guesses = [], composition = {}, tracking = {};
  const isCode = (b) => b.code || monoName.test(b.family);
  const titles = slides.map((s, i) => {
    const words = s.filter((b) => !isCode(b)), heads = words.filter((b) => b.head), top = (heads.length ? heads : words).reduce((a, b) => (!a || b.size > a.size ? b : a), null);
    const rest = words.filter((b) => b !== top).map((b) => b.size);
    return top && (top.head || (rest.length && top.size > median(rest) * 1.25)) ? [i, top] : null;
  }).filter(Boolean);
  const isTitle = new Set(titles.map(([, b]) => b));
  const put = (role, found, certain = found && sure(found)) => { if (!found) return; scale[role] = round((found.value * H) / BASE); if (!certain) guesses.push(`scale.${role}`); };
  const rows = (keep) => slides.flatMap((s, i) => s.filter((b) => !isTitle.has(b) && !isCode(b) && keep(b)).map((b) => [i, b.size, b.text.length]));

  const bodies = slides.map((s, i) => { const c = common(s.filter((b) => !isTitle.has(b) && !isCode(b) && !b.head).map((b) => [b.size, b.size, b.text.length])); const t = s.filter((b) => !isTitle.has(b) && !isCode(b) && !b.head).sort((a, b) => b.text.length - a.text.length)[0]; return c && t ? [i, t.size] : null; }).filter(Boolean);
  const body = bodies.length ? common(bodies) : null;
  if (titles.length) {
    const h1 = common(titles.map(([i, b]) => [i, b.size])), largest = Math.max(...titles.map(([, b]) => b.size));
    const big = titles.filter(([, b]) => b.size >= largest * 0.95);
    put('h1', h1);
    if (largest > h1.value * 1.05) put('display', { value: largest, slides: big.length, share: 1 });
    const mid = rows((b) => b.size < h1.value * 0.92 && (!body || b.size > body.value * 1.15));
    if (mid.length) put('h2', common(mid));
  }
  put('body', body);
  if (body) {
    const small = rows((b) => b.size < body.value * 0.93);
    if (small.length) {
      const least = Math.min(...small.map((r) => r[1])), caps = small.filter((r) => r[1] > least * 1.05);
      put('caption', common(caps.length ? caps : small));
      if (caps.length) put('micro', common(small.filter((r) => r[1] <= least * 1.05)));
    }
  }

  if (titles.length) {
    const way = titles.map(([, b]) => (b.centred || (Math.abs((b.x + b.right) / 2 - 0.5) < 0.02 && b.x > 0.12) ? 'center' : 'left')), centre = way.filter((w) => w === 'center').length;
    composition.align = centre * 2 > way.length ? 'center' : 'left';
    if (way.length < 2 || Math.max(centre, way.length - centre) / way.length < 0.75) guesses.push('composition.align');
    tracking.display = round(median(titles.map(([, b]) => b.track)));
  }
  // the gap under each block, to the nearest block below it in the same column
  const gaps = slides.flatMap((s, i) => s.flatMap((a) => {
    const under = s.filter((b) => b !== a && b.y >= a.bottom - 0.002 && b.x < a.right && b.right > a.x).map((b) => b.y - a.bottom);
    const gap = under.length ? Math.min(...under) * H : null;
    return gap !== null && gap >= 2 && gap <= 200 ? [[i, gap]] : [];
  }));
  if (gaps.length && body) {
    const per = slides.map((_, i) => gaps.filter((g) => g[0] === i).map((g) => g[1])).filter((g) => g.length).map((g) => (median(g) / (body.value * H) < 0.95 ? 'compact' : 'airy')), tight = per.filter((d) => d === 'compact').length;
    composition.density = tight * 2 > per.length ? 'compact' : 'airy';
    if (per.length < 2 || Math.max(tight, per.length - tight) / per.length < 0.75) guesses.push('composition.density');
  }
  const steps = [];
  for (const g of [...gaps].sort((a, b) => a[1] - b[1])) { const s = steps.at(-1); if (s && g[1] <= s.from * 1.15) { s.on.add(g[0]); s.all.push(g[1]); } else steps.push({ from: g[1], on: new Set([g[0]]), all: [g[1]] }); }
  const space = steps.filter((s) => s.on.size > 1).map((s) => Math.round(median(s.all)));

  const code = slides.flatMap((s, i) => s.filter(isCode).map((b) => [i, familyOf(b.family)]));
  const names = [...new Set(code.map((c) => c[1]))].map((n) => ({ n, on: new Set(code.filter((c) => c[1] === n).map((c) => c[0])).size })).sort((a, b) => b.on - a.on);
  const mono = names[0] && isSafeFamily(names[0].n) ? { family: names[0].n } : null;
  if (mono && names[0].on < 2) guesses.push('type.mono');
  const texts = slides.flatMap((s) => s.filter((b) => !isTitle.has(b) && !isCode(b)).map((b) => b.track));
  if (texts.length) tracking.text = round(median(texts));
  return { scale, composition, guesses, mono, tracking, space: space.length >= 5 && space.length <= 9 ? space : null, radius: null };
}

/** The values a deck of this engine states, the headline scale multiplied into its headline sizes; null when they make no sense. */
function fromStated(s) {
  const base = (BASE * s.frame[1]) / H, share = (role) => s.sizes[role] / base, px = (list) => list.map((v) => round((v * H) / s.frame[1], 1));
  if (Math.abs(s.frame[0] / s.frame[1] - W / H) > 0.02 || !(s.headline >= 0.5 && s.headline <= 2) || !SIZES.every((r) => share(r) > 0 && share(r) <= 2)) return null;
  const of = (role) => round(share(role) * (role === 'display' || role === 'h1' ? s.headline : 1));
  const space = px(s.space), radius = px(s.radius), good = (list, lo, hi) => (list.length >= lo && list.length <= hi && list.every((v) => v >= 0) ? list : null);
  return {
    scale: Object.fromEntries(SIZES.map((r) => [r, Math.min(2, of(r))])), guesses: [], space: good(space, 5, 9), radius: good(radius, 3, 7),
    composition: { align: s.align === 'center' ? 'center' : 'left', density: s.density <= (1 + COMPACT) / 2 ? 'compact' : 'airy' },
    mono: isSafeFamily(s.mono) ? { family: s.mono } : null,
    tracking: Object.fromEntries(Object.entries(s.tracking).filter(([, v]) => v >= -0.2 && v <= 0.5)),
  };
}

/**
 * Measures the slides of `pages` (files on disk, or { name, read }) and returns { slides, stated, scale, space, radius,
 * composition, mono, tracking, guesses }, null when there is nothing to measure. What the slides do not show is absent;
 * `guesses` names what one slide alone gives or the slides disagree on. The headline scale cannot be told from slides:
 * it is 1, a guess, and the headline sizes are what is drawn.
 */
export async function measureSlides(pages, { limit = 60_000 } = {}) {
  const [{ launchBrowser }, { familyOf, MONO_NAME }] = await Promise.all([import('./browser.mjs'), import('../capture-brand.mjs')]);
  const until = Date.now() + limit, slides = [];
  let stated = null, count = 0;
  for (const p of pages.map((x) => (typeof x === 'string' ? diskPage(x) : x))) {
    const left = until - Date.now();
    if (left <= 0) break;
    const browser = await launchBrowser({ untrusted: true, args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
    let clock;
    try {
      const got = await Promise.race([openPage(browser, p), new Promise((r) => { clock = setTimeout(r, left, null); })]);
      const own = got?.stated && fromStated(got.stated);
      if (own) { stated ??= own; count += got.stated.slides; } else if (got?.slides) slides.push(...got.slides);
    } catch { /* a page that does not open gives nothing */ } finally { clearTimeout(clock); await Promise.race([browser.close().catch(() => {}), new Promise((r) => { setTimeout(r, 3000).unref(); })]); }
  }
  const m = stated ?? (slides.length ? fromSlides(slides, MONO_NAME, familyOf) : null);
  if (!m || (!stated && !Object.keys(m.scale).length)) return null;
  return { ...m, slides: stated ? count : slides.length, stated: !!stated, composition: { ...m.composition, headlineScale: 1 }, guesses: [...m.guesses, 'composition.headlineScale'] };
}
