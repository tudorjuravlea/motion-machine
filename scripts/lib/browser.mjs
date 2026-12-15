// The page driver every verb and gate shares: a static server over the repo root, a Playwright
// Chromium launched with stable-raster flags, a piece opened in render mode at a format
// (with the G-TIME recorder when the gate asks for it), and a frame as PNG bytes (SPEC §2).
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { hostAllowed, loopbackHosts, staticFiles } from './static.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * Chromium flags that make rasterisation a function of the frame alone. Partial raster and
 * GPU rasterisation reuse tiles painted for earlier frames, so a scale entrance could leave a
 * one-pixel difference that depended on what was painted before; colour management is pinned to sRGB.
 * The last four keep many pages alive and at full speed: shared memory goes to /tmp (a container's
 * /dev/shm is often 64 MB, and a page that runs out stalls or crashes), and a page out of sight is not slowed.
 */
export const LAUNCH_ARGS = ['--disable-partial-raster', '--disable-gpu-rasterization', '--disable-gpu', '--disable-zero-copy',
  '--disable-checker-imaging', '--run-all-compositor-stages-before-draw', '--force-color-profile=srgb', '--disable-lcd-text',
  '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];

/**
 * A Chromium for rendering and checking: always these flags. `untrusted: true` is for a page from
 * the network: it opens with Chromium's sandbox on, so a renderer exploit stays in the sandbox.
 * `MM_NO_SANDBOX=1` turns the sandbox off for the one place that cannot run it (a container
 * that runs as root); nothing else does.
 */
export const launchBrowser = ({ untrusted = false, ...opts } = {}) => chromium.launch({
  ...opts,
  ...(untrusted ? { chromiumSandbox: process.env.MM_NO_SANDBOX !== '1' } : {}),
  args: [...LAUNCH_ARGS, ...(opts.args ?? [])],
});

/**
 * Flags for `mm export --draft` only: the graphics card rasterises and composites. Faster on a piece with 3D or
 * glow; the edges of letters and shapes differ slightly from the software draw, and a frame is not always the same
 * bytes on a second draw, so nothing here is used by the final export, the gate or the proof.
 */
export const DRAFT_ARGS = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  '--run-all-compositor-stages-before-draw', '--force-color-profile=srgb', '--disable-lcd-text',
  '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];

/** A Chromium that draws on the graphics card, for a draft of one's own piece (never a page from the network). */
export const launchDraftBrowser = (opts = {}) => chromium.launch({ ...opts, args: [...DRAFT_ARGS, ...(opts.args ?? [])] });

/** What draws in `browser`, as WebGL names it (`Apple M2`, `SwiftShader`, …); `none` when it will not say. */
export async function drawnBy(browser) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      if (!gl) return 'none';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    });
  } finally { await page.close(); }
}

/** Whether a renderer name (drawnBy) is software after all: no card, or a machine that refuses it. */
export const softwareDrawn = (name) => /^none$|swiftshader|llvmpipe|software|basic render/i.test(name);

/**
 * How much longer than usual to wait: the waits that depend on machine speed (the page-ready wait
 * and the slow-frame wait) are multiplied by `MM_TIMEOUT_SCALE` (a positive number; default 1).
 * A loaded machine, or a test run that starts many browsers at once, sets it above 1.
 */
export const timeoutScale = () => { const n = Number(process.env.MM_TIMEOUT_SCALE); return n > 0 ? n : 1; };

/**
 * G-TIME's runtime recorder, installed before any page script runs. It wraps the time and
 * randomness sources of SPEC §2.4 on the objects they live on, so a call is recorded however it is
 * reached (`globalThis['set'+'Timeout']`, `Reflect.apply`, a prototype method). Each record keeps
 * the call stack; the gate counts calls whose stack passes through a file the page served.
 *
 * `scheduler.postTask` and the per-load entropy a piece could read
 * (`performance.timeOrigin`, `performance.timing`, performance entries and marks,
 * `document.timeline.currentTime`, `Event.timeStamp`, `AudioContext.currentTime`, a no-argument
 * `Intl.DateTimeFormat` format, `URL.createObjectURL`'s fresh UUID) are recorded too. New realms and
 * threads are refused: `Worker`, `SharedWorker` and `navigator.serviceWorker.register` throw,
 * `createElement('iframe'|'frame')` throws, an iframe's `contentWindow`/`contentDocument` read null,
 * and any iframe, frame or SVG animation element (SMIL) that reaches the document by another path is
 * removed when the mutation is delivered. Those records carry `always: true`: no served frame need
 * be on the stack. `__mmTextLog` (G-LEGIBLE) records text the walk cannot read:
 * `attachShadow` (refused) and canvas `fillText`/`strokeText`.
 */
export const TIME_TRAP = `(() => {
  if (window.__mmTimeLog) return;
  const log = [], textLog = [];
  Object.defineProperty(window, '__mmTimeLog', { value: log });
  Object.defineProperty(window, '__mmTextLog', { value: textLog });
  const rec = (name, extra, into = log) => { if (into.length < 500) into.push({ name, stack: String(new Error().stack), ...extra }); };
  const refuse = (what) => new DOMException(what + ' is refused in render mode (G-TIME: a new realm or thread has its own clock)', 'NotSupportedError');
  const define = (obj, key, value) => { try { Object.defineProperty(obj, key, { value, writable: true, configurable: true }); } catch { obj[key] = value; } };
  const wrapFn = (obj, key, name, into = log) => {
    const orig = obj && obj[key];
    if (typeof orig !== 'function') return;
    define(obj, key, { [key](...a) { rec(name, undefined, into); return orig.apply(this, a); } }[key]);
  };
  const wrapGet = (proto, key, name, alt) => {
    const d = proto && Object.getOwnPropertyDescriptor(proto, key);
    if (!d || typeof d.get !== 'function') return;
    Object.defineProperty(proto, key, { ...d, get() { rec(name); return alt ? alt.call(this, d.get) : d.get.call(this); } });
  };
  for (const k of ['setTimeout', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback']) wrapFn(window, k, k);
  wrapFn(Math, 'random', 'Math.random');
  if (window.Performance) {
    wrapFn(Performance.prototype, 'now', 'performance.now');
    for (const k of ['getEntries', 'getEntriesByType', 'getEntriesByName', 'mark', 'measure']) wrapFn(Performance.prototype, k, 'performance.' + k);
    wrapGet(Performance.prototype, 'timeOrigin', 'performance.timeOrigin');
    wrapGet(Performance.prototype, 'timing', 'performance.timing');
  }
  if (window.Crypto) { wrapFn(Crypto.prototype, 'getRandomValues', 'crypto.getRandomValues'); wrapFn(Crypto.prototype, 'randomUUID', 'crypto.randomUUID'); }
  if (window.Scheduler) wrapFn(Scheduler.prototype, 'postTask', 'scheduler.postTask');
  if (window.AnimationTimeline) wrapGet(AnimationTimeline.prototype, 'currentTime', 'document.timeline.currentTime');
  wrapGet(Event.prototype, 'timeStamp', 'Event.timeStamp');
  if (window.BaseAudioContext) wrapGet(BaseAudioContext.prototype, 'currentTime', 'AudioContext.currentTime');
  if (window.HTMLVideoElement) wrapFn(HTMLVideoElement.prototype, 'requestVideoFrameCallback', 'requestVideoFrameCallback');
  wrapFn(URL, 'createObjectURL', 'URL.createObjectURL');
  const DTF = Intl.DateTimeFormat.prototype, fmt = Object.getOwnPropertyDescriptor(DTF, 'format'), parts = DTF.formatToParts;
  if (fmt && fmt.get) Object.defineProperty(DTF, 'format', { ...fmt, get() { const f = fmt.get.call(this); return (d) => { if (d === undefined) rec('Intl.DateTimeFormat (now)'); return f(d); }; } });
  if (parts) define(DTF, 'formatToParts', function formatToParts(d) { if (d === undefined) rec('Intl.DateTimeFormat (now)'); return parts.call(this, d); });
  const D = Date;
  const now = function now() { rec('Date.now'); return D.now(); };
  const P = new Proxy(D, {
    construct(t, a, nt) { rec('Date'); return Reflect.construct(t, a, nt === P ? t : nt); },
    apply(t, self, a) { rec('Date'); return Reflect.apply(t, self, a); },
    get(t, k) { return k === 'now' ? now : Reflect.get(t, k); },
  });
  Object.defineProperty(window, 'Date', { value: P, writable: true, configurable: true });

  // New realms and threads: refused, and recorded.
  for (const k of ['Worker', 'SharedWorker']) {
    if (typeof window[k] !== 'function') continue;
    define(window, k, new Proxy(window[k], { construct() { rec(k, { always: true }); throw refuse(k); }, apply() { rec(k, { always: true }); throw refuse(k); } }));
  }
  if (window.ServiceWorkerContainer) define(ServiceWorkerContainer.prototype, 'register', function register() { rec('serviceWorker.register', { always: true }); return Promise.reject(refuse('serviceWorker.register')); });
  const REALM = /^(iframe|frame)$/i;
  const ce = Document.prototype.createElement, ceNS = Document.prototype.createElementNS;
  define(Document.prototype, 'createElement', function createElement(tag, ...a) { if (REALM.test(String(tag))) { rec('iframe', { always: true }); throw refuse('<' + String(tag).toLowerCase() + '>'); } return ce.call(this, tag, ...a); });
  define(Document.prototype, 'createElementNS', function createElementNS(ns, tag, ...a) { if (REALM.test(String(tag).split(':').pop())) { rec('iframe', { always: true }); throw refuse('<' + String(tag).toLowerCase() + '>'); } return ceNS.call(this, ns, tag, ...a); });
  for (const C of [window.HTMLIFrameElement, window.HTMLFrameElement]) {
    if (!C) continue;
    for (const k of ['contentWindow', 'contentDocument']) wrapGet(C.prototype, k, 'iframe', () => null);
  }
  const SMIL = new Set(['animate', 'set', 'animateTransform', 'animateMotion', 'animateColor']);
  const sweep = (n) => {
    if (n.nodeType !== 1) return;
    const hit = (e) => (REALM.test(e.localName) ? 'iframe' : e.namespaceURI === 'http://www.w3.org/2000/svg' && SMIL.has(e.localName) ? 'SVG <' + e.localName + '>' : null);
    for (const e of [n, ...n.querySelectorAll('*')]) { const k = hit(e); if (k) { log.push({ name: k, stack: '', always: true }); e.remove(); } }
  };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) sweep(n); }).observe(document, { childList: true, subtree: true });

  // Text the walk cannot read.
  if (Element.prototype.attachShadow) define(Element.prototype, 'attachShadow', function attachShadow() { rec('attachShadow', { always: true }, textLog); throw refuse('attachShadow'); });
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    if (!C) continue;
    for (const k of ['fillText', 'strokeText']) wrapFn(C.prototype, k, 'canvas ' + k, textLog);
  }
})();`;

/** SPEC §12 viewports. */
export const VIEWPORTS = { '9x16': { width: 1080, height: 1920 }, '1x1': { width: 1080, height: 1080 }, '4x5': { width: 1080, height: 1350 }, '16x9': { width: 1920, height: 1080 } };

export { MIME } from './static.mjs';

/** Serves `root` on 127.0.0.1 (never 0.0.0.0) through the shared static handler (scripts/lib/static.mjs). */
export function serveRoot(root = ROOT, { port = 0 } = {}) {
  const serve = staticFiles(root);
  let hosts = new Set();
  const server = createServer((req, res) => {
    if (!hostAllowed(req, hosts)) { res.writeHead(403); return res.end(); }
    serve(req, res, String(req.url ?? '/').split('?')[0].split('#')[0] || '/');
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => {
      const { port: p } = server.address();
      hosts = loopbackHosts(p);
      ok({ url: `http://127.0.0.1:${p}`, port: p, close: () => new Promise((r) => { server.close(r); server.closeAllConnections?.(); }) });
    });
  });
}

/**
 * Opens pieces/<id>/index.html (or any folder under the repo) in render mode at `format`. `trap`
 * installs TIME_TRAP before the piece loads (the gate passes it; `mm serve` never does).
 */
// software WebGL (SwiftShader) can take longer than Playwright's 30 s default for one frame of a 3D
// device while other 3D pages share the CPU; a slow frame is not a broken piece
export const SLOW_FRAME_MS = 120_000 * timeoutScale();
/** How long a piece may take to define `window.mm` once its page has loaded (read at each open, so a test can set the scale late). */
export const readyMs = () => 30_000 * timeoutScale();

/** What `--alpha` lays over a piece: the canvas colour is not painted by the page, stage or scenes (the ground, finish and patterns still are). */
export const ALPHA_CSS = 'html, body, .mm-stage, .mm-scene { background: transparent !important; }';

export async function openPiece(dir, { format, render = true, browser, server, query = {}, trap = false, alpha = false } = {}) {
  const abs = resolve(dir);
  const rel = relative(ROOT, abs).split(sep).join('/');
  if (rel.startsWith('..')) throw new Error(`piece must live under the repo root: ${abs}`);
  const story = existsSync(join(abs, 'story.json')) ? JSON.parse(readFileSync(join(abs, 'story.json'), 'utf8')) : null;
  format ??= story?.formats?.[0] ?? '16x9';
  const viewport = VIEWPORTS[format];
  if (!viewport) throw new Error(`unknown format ${format}`);   // before a server or a browser exists
  const ownServer = !server; const ownBrowser = !browser;
  let page = null;
  try {
    server ??= await serveRoot(ROOT);
    browser ??= await launchBrowser();
    page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    page.setDefaultTimeout(SLOW_FRAME_MS);
    if (trap) await page.addInitScript(TIME_TRAP);
    const errors = [], broken = [];
    page.on('pageerror', (e) => errors.push(String(e.message ?? e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400 && /\.m?js$/.test(new URL(r.url()).pathname)) broken.push(`${r.url()} (${r.status()})`); });
    page.on('requestfailed', (r) => { if (/\.m?js$/.test(new URL(r.url()).pathname)) broken.push(`${r.url()} (${r.failure()?.errorText ?? 'failed'})`); });
    const q = new URLSearchParams({ format, ...(render ? { render: '1' } : {}), ...query });
    await page.goto(`${server.url}/${rel}/index.html?${q}`, { waitUntil: 'load' });
    try {
      await page.waitForFunction(() => window.mm && (typeof window.mm.seek === 'function' || window.mm.ready === false), null, { timeout: broken.length ? 2_000 : readyMs() });
    } catch {
      if (broken.length) throw new Error(`piece did not open: its module import failed: ${broken[0]}`);
      throw new Error(`piece did not open: window.mm never appeared${errors.length ? ` (${errors[0]})` : ''}`);
    }
    const failed = await page.evaluate(() => (window.mm.ready === false ? window.mm.error : null));
    if (failed) throw new Error(`piece failed to mount: ${failed}`);
    await page.evaluate(() => document.fonts.ready);
    if (alpha) await page.addStyleTag({ content: ALPHA_CSS });
    const mm = {
      seek: (t) => page.evaluate(async (x) => { window.mm.seek(x); await window.mm.settle?.(); }, t),
      goto: (n) => page.evaluate((x) => window.mm.goto(x), n),
      report: () => page.evaluate(() => window.mm.report()),
      meta: () => page.evaluate(() => ({ duration: window.mm.duration ?? null, presses: window.mm.presses ?? null, scenes: window.mm.scenes, format: window.mm.format,
        fonts: window.mm.fonts ?? [], warnings: window.mm.warnings ?? [], schedule: window.mm.schedule ?? null })),
    };
    const close = async () => { await page.close(); if (ownBrowser) await browser.close(); if (ownServer) await server.close(); };
    return { page, mm, story, format, viewport, errors, server, browser, close };
  } catch (e) {
    // whatever this call started is closed on the way out, so the process can exit
    await page?.close().catch(() => {});
    if (ownBrowser) await browser?.close().catch(() => {});
    if (ownServer) await server?.close().catch(() => {});
    throw e;
  }
}

/**
 * How long one frame may take, seek, settle and screenshot together, before its page is called stuck:
 * SLOW_FRAME_MS, or `MM_FRAME_MS` (milliseconds; a test sets it low). Playwright's default timeout does
 * not cover `page.evaluate`, so without this a page whose settle never resolves held an export forever.
 */
export const frameMs = () => { const n = Number(process.env.MM_FRAME_MS); return n > 0 ? n : SLOW_FRAME_MS; };

/** What a stuck page was still waiting for: the decodes its settle() holds, or that its main thread did not answer. */
async function waitingOn(page) {
  const busy = new Promise((r) => setTimeout(() => r(null), 2000));
  const got = await Promise.race([page.evaluate(() => (typeof window.mm?.waiting === 'function' ? window.mm.waiting() : [])).catch(() => null), busy]);
  if (got === null) return 'the page did not answer (its main thread is busy, or it crashed)';
  return got.length ? `waiting for ${got.slice(0, 5).join(', ')}${got.length > 5 ? ` and ${got.length - 5} more` : ''}` : 'no decode was pending';
}

/**
 * A page that stalled, crashed or closed under a frame: frames are pure functions of time, so a fresh
 * page redraws the same pixels. Anything else (an error the piece threw) is the piece's own and is not retried.
 */
export const pageGone = (e) => e?.stalled === true || e?.name === 'TimeoutError' || /crashed|Target closed|has been closed/i.test(String(e?.message ?? ''));

/**
 * Frame reuse (SPEC §8). A film holds for most of its length, and a photograph is nearly all a frame costs, so an
 * instant whose picture is the one last photographed on its page is handed the same bytes. The page answers for
 * itself after each seek: its markup and its fields' values are compared with those of the last photograph, and a
 * canvas, a video or an embedded page that shows is never trusted (what it draws is not in the markup). That answer
 * is checked once for every run of reused frames, against a real photograph of the run's last instant; a difference
 * stops the export. `frameReuse()` is one export's state: { drawn, reused, checked } and what each page last drew.
 * `trust: true` (a draft drawn on the graphics card, where two photographs of one picture can differ by a pixel) skips that check.
 */
export const frameReuse = ({ trust = false } = {}) => ({ drawn: 0, reused: 0, checked: 0, trust, pages: new WeakMap() });

// in the page: seek, wait, and (with `keep`) say whether what shows is what the last photograph showed
const SEEK = async ([x, keep]) => {
  window.mm.seek(x);
  await window.mm.settle?.();
  if (!keep) return false;
  let now = null;
  if (![...document.querySelectorAll('canvas, video, iframe, object, embed')].some((el) => el.checkVisibility({ visibilityProperty: true }))) {
    now = document.documentElement.outerHTML;
    for (const el of document.querySelectorAll('input, textarea, select')) now += `\n${el.value}\n${el.checked}`;
  }
  const same = now !== null && now === window.__mmDrawn;
  window.__mmDrawn = now;
  return same;
};
const shoot = (page, alpha) => page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', ...(alpha ? { omitBackground: true } : {}) });
const assertHeld = async (page, held, alpha, reuse) => {
  if (reuse.trust) return;
  reuse.checked++;
  if (!held.png.equals(await shoot(page, alpha))) throw new Error(`a reused frame is not the frame the page draws at ${held.at}: the picture changed with no change to the markup. Export with --redraw, which photographs every frame, and report the piece`);
};

/** The page's last run of reused frames is checked against a photograph of where the page stands (its last instant). */
export async function frameHeldCheck(page, reuse, { alpha = false } = {}) {
  const held = reuse?.pages.get(page);
  if (held?.at == null) return;
  const { at } = held;
  held.at = null;
  await assertHeld(page, { ...held, at }, alpha, reuse);
}

/**
 * Seeks to `t` (film seconds or deck fractional press) and returns the frame as PNG bytes; `alpha` keeps
 * the page's transparency (a page opened with `alpha`). Past `timeout` (frameMs) it throws an error with
 * `stalled: true` that says what the page was waiting for. With `reuse` (frameReuse) an instant the page
 * says is unchanged returns the bytes of the last photograph.
 */
export async function framePng(page, t, { alpha = false, timeout = frameMs(), reuse = null } = {}) {
  let timer;
  const stall = new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new Error(`frame at ${t} did not finish in ${Math.round(timeout / 100) / 10} s`), { stalled: true })), timeout); });
  try {
    return await Promise.race([stall, (async () => {
      const same = await page.evaluate(SEEK, [t, !!reuse]);   // pixels wait for decodes
      if (!reuse) return shoot(page, alpha);
      const held = reuse.pages.get(page);
      if (same && held) { held.at = t; reuse.reused++; return held.png; }
      if (held?.at != null && !reuse.trust) {   // the run ends here: its last instant is photographed and compared, then this one again
        const { at } = held;
        held.at = null;
        await page.evaluate(SEEK, [at, false]);
        await assertHeld(page, { ...held, at }, alpha, reuse);
        await page.evaluate(SEEK, [t, false]);
      }
      const png = await shoot(page, alpha);
      reuse.pages.set(page, { png, at: null });
      reuse.drawn++;
      return png;
    })()]);
  } catch (e) {
    if (e.stalled) e.message += `: ${await waitingOn(page)}`;
    throw e;
  } finally { clearTimeout(timer); }
}
