// A brand with a tall typeface, large headings, large captions and a painted light ground, on the layouts of the drawn and
// speaker styles: the words stay inside the safe margin and clear of each other, and a scene drawn the other way round
// leaves the light ground's own colours out, so its light words stand on the dark canvas.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, launchBrowser, openPiece, serveRoot } from '../../scripts/lib/browser.mjs';
import { runCheck } from '../../scripts/check.mjs';
import { composeToFile } from '../../scripts/compose.mjs';
import { newPiece } from '../../scripts/new.mjs';

const OUT = join(ROOT, 'out', 'tall-type-test');
let server, browser, style;
before(async () => {
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
  style = join(OUT, 'tall.style.json');
  composeToFile({ brand: 'linen', motion: 'calm', out: style });
  const s = JSON.parse(readFileSync(style, 'utf8'));
  assert.equal(s.type.display.family, 'Manrope', 'the tall face this test needs (1.37 em from ascent to descent)');
  s.scale = { ...s.scale, display: 1.2, h1: 0.8, h2: 0.5 };
  s.composition = { ...s.composition, headlineScale: 1.1, accentText: false };
  s.patterns = { ...s.patterns, 'text/caption-karaoke': { size: 'subhead', group: 4, chars: 26 } };
  s.ground = { kind: 'blobs', blur: 0.1, blobs: [{ color: '#ffffff', x: 0, y: 0, w: 1, h: 1, alpha: 0.9 }] };
  writeFileSync(style, JSON.stringify(s, null, 2));
  server = await serveRoot(ROOT); browser = await launchBrowser();
});
after(async () => { await browser?.close(); await server?.close(); rmSync(OUT, { recursive: true, force: true }); });

function demo(layout, edit = (s) => s, as = layout) {
  const dir = join(OUT, as), from = join(ROOT, 'patterns', layout.includes('/') ? layout : `layouts/${layout}`, 'demo');
  newPiece({ kind: 'film', style, dir });
  if (existsSync(join(from, 'assets'))) cpSync(join(from, 'assets'), join(dir, 'assets'), { recursive: true });
  const story = edit(JSON.parse(readFileSync(join(from, 'story.json'), 'utf8')));
  story.formats = ['9x16', '1x1', '16x9'];
  writeFileSync(join(dir, 'story.json'), JSON.stringify(story, null, 2));
  return dir;
}

for (const layout of ['drawing', 'talking-info', 'talking-set', 'talking-page', 'data/race', 'data/lineup', 'data/what-if', 'entrances/shape-morph']) test(`${layout}: tall words keep inside the margin and off each other`, async () => {
  const { rules } = await runCheck(demo(layout), { browser, server, only: ['G-EDGE', 'G-OVERLAP'] });
  for (const id of ['G-EDGE', 'G-OVERLAP']) { const r = rules.find((x) => x.id === id); assert.equal(r?.status, 'PASS', `${id}: ${JSON.stringify(r?.evidence)}`); }
});

test('a scene drawn the other way round leaves a painted ground out; the others keep it', async () => {
  const dir = demo('drawing', (s) => { s.scenes[0].scheme = 'inverse'; if (s.scenes.length < 2) s.scenes.push({ ...s.scenes[0], id: 'second', scheme: 'base' }); else s.scenes[1].scheme = 'base'; return s; }, 'inverse');
  const o = await openPiece(dir, { format: '9x16', server, browser });
  try { assert.deepEqual(await o.page.evaluate(() => [...document.querySelectorAll('[data-scene]')].slice(0, 2).map((e) => e.querySelectorAll('.mm-ground__blob').length)), [0, 1]); } finally { await o.close(); }
});

for (const [id, as, word] of [['layouts/talking-page', 'page-ink', '.talking-page__line[data-p-voice="mark"]:not([data-empty])'], ['text/poster-lines', 'poster-ink', '.mm-poster__w--hero'], ['data/lineup', 'lineup-ink', '.fig-t-accent']])
  test(`${id}: a brand that keeps its words in ink (accentText false) gets no coloured word`, async () => {
    const o = await openPiece(demo(id, (s) => s, as), { format: '9x16', server, browser });
    try {
      await o.mm.seek((await o.mm.meta()).schedule.duration - 0.1);
      const { ink, seen } = await o.page.evaluate((w) => { const c = (e) => getComputedStyle(e).color, p = document.createElement('i'); p.style.color = 'var(--mm-color-ink)'; document.body.append(p); return { ink: c(p), seen: [...document.querySelectorAll(w)].map(c) }; }, word);
      assert.ok(seen.length, 'the demo has no such word');
      assert.deepEqual([...new Set(seen)], [ink]);
    } finally { await o.close(); }
  });
