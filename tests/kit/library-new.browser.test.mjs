// The animations made for the studio's library: each one's own demo is drawn on a brand, in a wide and a tall frame.
// The same instant is the same picture in any seek order, something moves, and at rest no words leave the frame.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, serveRoot, openPiece, launchBrowser, framePng } from '../../scripts/lib/browser.mjs';

// ONLY=text/smoke,exits/smoke looks at those alone
const NAMES = process.env.ONLY?.split(',') ?? JSON.parse(readFileSync(join(ROOT, 'tests/kit/media/library-new.json'), 'utf8'));
let server, browser;
before(async () => { server = await serveRoot(ROOT); browser = await launchBrowser(); });
after(async () => { await browser?.close(); await server?.close(); });

for (const ref of NAMES) test(`${ref} draws the same picture in any order, moves, and keeps its words in the frame`, async () => {
  assert.ok(existsSync(join(ROOT, 'patterns', ref, 'demo/story.json')), 'it has a demo');
  for (const [format, preset] of [['16x9', 'obsidian-premium'], ['9x16', 'calm-product']]) {
    const o = await openPiece(join(ROOT, 'tests/kit/media'), { server, browser, format, query: { story: `../../../patterns/${ref}/demo/story`, preset } });
    try {
      assert.deepEqual([...(await o.mm.meta()).warnings, ...o.errors], [], `${format}: everything loads`);
      const { duration, rests } = await o.page.evaluate(() => ({ duration: window.mm.schedule.duration, rests: window.mm.schedule.rests }));
      const times = [0.15, 0.4, 0.65, 0.9].map((s) => s * duration), there = [];
      for (const t of times) there.push(await framePng(o.page, t));
      for (const i of [2, 0, 3, 1]) assert.ok((await framePng(o.page, times[i])).equals(there[i]), `${format}: ${times[i].toFixed(2)} s is another picture when reached from elsewhere`);
      assert.ok(there.some((p) => !p.equals(there[0])), `${format}: nothing moves`);
      await o.mm.seek(rests.at(-1) ?? duration / 2);
      const out = await o.page.evaluate(() => {
        const bad = [], walk = document.createTreeWalker(document.querySelector('.mm-stage') ?? document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const e = n.parentElement;
          if (!n.data.trim() || e.closest('[aria-hidden="true"], [data-chrome], svg, script, style') || getComputedStyle(e).visibility === 'hidden' || Number(getComputedStyle(e).opacity) === 0) continue;
          const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
          if (b.width && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)) bad.push(n.data.trim().slice(0, 30));
        }
        return bad;
      });
      assert.deepEqual(out, [], `${format}: words outside the frame at rest`);
    } finally { await o.close(); }
  }
});

test('what is offered for a headline draws there too: a line of words gives it no height of its own', async () => {
  const { libraryOf } = await import('../../scripts/lib/library.mjs'), { previewStory } = await import('../../scripts/studio/library-pick.js');
  const say = { id: 'room', kind: 'film', formats: ['16x9'], title: 'Room', language: 'en', facts: [], audio: { track: null, bpm: null, beats: null }, cta: { text: 'x', url: 'x' },
    scenes: [{ id: 'one', layout: 'layouts/statement', duration: 5, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 0.2, slot: 'headline', fx: 'entrances/rise', text: 'Spring sale' }] }] };
  const o = await openPiece(join(ROOT, 'tests/kit/media'), { server, browser, format: '16x9', query: { story: '../../../patterns/ui/unroll/demo/story', preset: 'calm-product' } });
  try {
    for (const e of libraryOf(join(ROOT, 'patterns')).entries.filter((x) => /^ui\/(badge-swing|deck-shuffle|foil-card|folder-pages|picture-ring|ticket-tear|unroll)$/.test(x.id))) {
      const { story } = previewStory(e, { story: say, scene: 'one', beat: 0, format: '16x9', settings: {} });
      const size = await o.page.evaluate(async (s) => {
        const { mount } = await import('/runtime/kit/kit.js');
        const mm = await mount({ story: s, style: window.mm.style ?? (await (await fetch('/styles/presets/calm-product.json')).json()), format: '16x9', patternsBase: '/patterns/' });
        const sc = mm.schedule.scenes.at(-1); mm.seek((sc.start + sc.end) / 2);
        const b = document.querySelector('[class*="statement__headline"]').getBoundingClientRect();
        return [b.width, b.height];
      }, story);
      assert.ok(size[0] > 400 && size[1] > 300, `${e.id}: ${size.map(Math.round).join(' by ')}`);
    }
  } finally { await o.close(); }
});

test('a small interface moment and a card drawing stay in the tile they are put in', async () => {
  const beat = (i, fx, params) => ({ at: 0.1 * i, slot: `tile-${i}`, fx, text: 'Two words', params });
  const s = { id: 'tile', kind: 'film', formats: ['16x9'], title: 'Tile', language: 'en', facts: [], audio: { track: null, bpm: null, beats: null }, cta: { text: 'x', url: 'x' },
    scenes: [{ id: 'one', layout: 'layouts/grid-break', duration: 5, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 0, slot: 'headline', fx: 'entrances/rise', text: 'Tiles' }, beat(1, 'ui/moment', { kind: 'buttons/press-down' }), beat(2, 'ui/unroll', {}), beat(3, 'ui/moment', { kind: 'icons/alert' })] }] };
  const o = await openPiece(join(ROOT, 'tests/kit/media'), { server, browser, format: '16x9', query: { story: '../../../patterns/ui/unroll/demo/story', preset: 'calm-product' } });
  try {
    const out = await o.page.evaluate(async (story) => {
      const { mount } = await import('/runtime/kit/kit.js');
      const mm = await mount({ story, style: await (await fetch('/styles/presets/calm-product.json')).json(), format: '16x9', patternsBase: '/patterns/' });
      mm.seek(4);
      return [1, 2, 3].map((i) => { const el = document.querySelector(`[data-slot="tile-${i}"]`), a = el.getBoundingClientRect(), b = el.firstElementChild.getBoundingClientRect(); return b.width > 20 && b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1; });
    }, s);
    assert.deepEqual(out, [true, true, true]);
  } finally { await o.close(); }
});
