// A scene's own background (SPEC §3): it wins over the style's, a cut carries each scene's own, a deck holds it still,
// it loops, and words on it stay as readable as the gate asks.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, serveRoot, openPiece, launchBrowser, framePng } from '../../scripts/lib/browser.mjs';
import { decodePng } from '../../scripts/check/_pixels.mjs';

// every pattern in the group is held to the same four tests; GROUND=aurora,dots looks at those alone
const NAMES = process.env.GROUND?.split(',') ?? readdirSync(join(ROOT, 'patterns/grounds'));
const PAGE = join(ROOT, 'tests/kit/media');
let server, browser, o, scenes;
const open = (preset, format = '16x9') => openPiece(PAGE, { server, browser, format, query: { story: 'ground-scene', preset } });
before(async () => { server = await serveRoot(ROOT); browser = await launchBrowser(); o = await open('obsidian-premium'); ({ scenes } = await o.mm.meta()); });
after(async () => { await o?.close(); await browser?.close(); await server?.close(); });
const start = (id) => scenes.find((s) => s.id === id).start;
const shows = (t) => o.page.evaluate((x) => { window.mm.seek(x); return Object.fromEntries([...document.querySelectorAll('.mm-scene')].filter((s) => getComputedStyle(s).visibility !== 'hidden').map((s) => { const g = s.querySelector(':scope > .mm-ground'); return [s.dataset.scene, g ? g.dataset.ground ?? g.dataset.kind : null]; })); }, t);
const hide = (page, on) => page.evaluate((h) => { document.getElementById('only-ground')?.remove(); if (h) { const s = document.createElement('style'); s.id = 'only-ground'; s.textContent = '.mm-camera, .mm-finish { visibility: hidden !important; }'; document.head.append(s); } }, on);

test('a scene without one keeps the style\'s, "none" is the flat canvas', async () => {
  assert.deepEqual(await shows(start('own') + 2), { own: 'bloom' });
  assert.deepEqual(await shows(start('plain') + 2), { plain: null });
});
test('two scenes have different backgrounds across a cut', async () => {
  assert.deepEqual(await shows(start('sky') + 0.05), { own: 'bloom', sky: 'grounds/aurora' });
  assert.deepEqual(await shows(start('light') + 0.05), { sky: 'grounds/aurora', light: 'grounds/bloom' });
});
test('every background moves only with the clock, closes its loop, and comes back in any seek order', async () => {
  const k = await open('obsidian-premium');
  try {
    await hide(k.page, true);
    const at = (t) => framePng(k.page, t), s = start('sky');
    const a = await at(s + 0.5), b = await at(s + 1.5), again = await at(s + 0.5);
    assert.ok(a.equals(again)); assert.ok(!a.equals(b));
    // every pattern of the group, on a canvas of its own: a lap later is the same picture, half a lap is not (unless it stands still)
    const off = await k.page.evaluate(async (names) => {
      const box = document.createElement('div'), sc = document.querySelector('.mm-scene'), bad = [], style = (await (await fetch('/styles/presets/obsidian-premium.json')).json());
      const look = (el) => [...el.querySelectorAll('canvas')].map((c) => c.toDataURL()).join() + el.innerHTML;
      for (const n of names) {
        const mod = (await import(`/patterns/grounds/${n}/pattern.js`)).default;
        const draw = (t, el = document.createElement('div')) => { el.className = 'mm-ground'; el.style.cssText = 'position:absolute;width:320px;height:180px'; if (!el.isConnected) sc.append(el); mod.at(el, 0, { params: {}, t, u: 2, d: 5, w: 320, h: 180, style, ease: (_, p) => p, windowS: 1 }); return [look(el), el]; };
        const cycle = mod.params.cycle?.default, [first, el] = draw(0.7);
        if (draw(3.1, el)[0] !== draw(3.1)[0] || draw(0.7, el)[0] !== first) bad.push(`${n}: another picture in another seek order`);
        if (cycle && draw(0.7 + cycle)[0] !== first) bad.push(`${n}: a lap of ${cycle} s does not close`);
        if (cycle && draw(0.7 + cycle / 3)[0] === first) bad.push(`${n}: does not move`);
        sc.querySelectorAll(':scope > .mm-ground').forEach((g) => { if (g.style.width === '320px') g.remove(); });
      }
      return bad;
    }, NAMES);
    assert.deepEqual(off, []);
  } finally { await k.close(); }
});
test('words on every background keep the contrast the gate asks, small grey ones too, on dark, light and loud brands', async () => {
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const faint = [];
  for (const preset of ['obsidian-premium', 'calm-product', 'kinetic']) {
    const k = await open(preset);
    try {
      await hide(k.page, true);
      const rgbs = await k.page.evaluate(() => { const own = document.querySelector('[data-scene="sky"] .mm-camera'); return ['ink', 'muted'].map((role) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(own).getPropertyValue(`--mm-color-${role}`); x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); }); });
      const [li, lm] = rgbs.map(lum), ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      for (const name of NAMES) {
        const boxes = await k.page.evaluate(async (n) => {
          const mod = (await import(`/patterns/grounds/${n}/pattern.js`)).default, sc = document.querySelector('.mm-scene');
          document.querySelectorAll('.mm-ground').forEach((g) => g.remove());
          window.mm.seek(2);
          const el = document.createElement('div'); el.className = 'mm-ground'; sc.prepend(el);
          const params = Object.fromEntries(Object.entries(mod.params).map(([p, d]) => [p, d.default]));
          const st = await (await fetch(document.querySelector('.mm-scene') && '/styles/presets/calm-product.json')).json();
          mod.at(el, 0.5, { params, t: 3, u: 3, w: innerWidth, h: innerHeight, style: st, ease: (_, p) => p, windowS: 1 });
          if (!mod.quiet) return [[0, 0, innerWidth, innerHeight]];
          // a bold one is softened by the kit behind the words, so there it is measured: under each line of them
          (await import('/runtime/kit/atmosphere.js')).quietWords(el, sc.querySelector('.mm-camera'), innerWidth, mod.quiet.map((p) => params[p]));
          return [...sc.querySelectorAll('[data-slot][data-fx]')].map((s) => { const r = document.createRange(); r.selectNodeContents(s); const b = r.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
        }, name);
        const img = decodePng(await k.page.screenshot()), step = boxes.length > 1 ? 2 : 10;
        let low = Infinity, small = Infinity;
        for (const [x0, y0, x1, y1] of boxes) for (let y = Math.round(y0); y < y1 - 1; y += step) for (let x = Math.round(x0); x < x1 - 1; x += step) { const i = 4 * (y * img.width + x), l = lum([img.data[i], img.data[i + 1], img.data[i + 2]]); low = Math.min(low, ratio(l, li)); small = Math.min(small, ratio(l, lm)); }
        if (low < 4.5 || small < 4.5) faint.push(`${name} on ${preset}: ink ${low.toFixed(2)}, muted ${small.toFixed(2)}`);
      }
    } finally { await k.close(); }
  }
  assert.deepEqual(faint, []);
});
