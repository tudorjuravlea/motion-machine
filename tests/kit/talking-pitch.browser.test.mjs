// layouts/talking-pitch in Chromium, on the synthetic recording cut with its word list: one scene drawn twice by its
// `variants` (the speaker a column on the right in 16x9, a strip along the foot in 9x16), the content block in the region
// the speaker leaves, items with a tick and a cross, the caption on a plate that ends above the app's bottom band, and a
// seek back that draws the same frame.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openPiece, serveRoot, framePng } from '../../scripts/lib/browser.mjs';
import { footagePiece } from '../../fixtures/footage/piece.mjs';

let piece, server, browser, wide, tall;
const story = (edit) => {
  const half = Math.floor((edit.duration / 2) * 30) / 30;
  const beats = [
    { at: 0, slot: 'headline', fx: 'entrances/fade', text: 'One claim in the column', params: { instant: true } },
    { at: 0, slot: 'item-1', fx: 'entrances/fade', text: 'First point', params: { mark: 'tick', instant: true } },
    { at: 0, slot: 'item-2', fx: 'entrances/fade', text: 'Second point', params: { mark: 'tick', instant: true } },
    { at: 0, slot: 'item-3', fx: 'entrances/fade', text: 'Not this one', params: { mark: 'cross', instant: true } },
    { at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } },
  ];
  return {
    id: 'talking-pitch', kind: 'film', formats: ['16x9', '9x16'], platform: 'reels', title: 'talking pitch', language: 'en', facts: [],
    audio: { track: null, bpm: null, beats: null }, footage: { asset: 'assets/talk/' },
    scenes: [
      { id: 'claim', layout: 'layouts/talking-pitch', duration: half, cut: 'transitions/hard-cut', move: null, say: '', frame: 'side', variants: { '9x16': { frame: 'bottom' } }, beats },
      { id: 'price', layout: 'layouts/talking-pitch', duration: edit.duration - half, cut: 'transitions/hard-cut', move: null, say: '', frame: 'side', variants: { '9x16': { frame: 'bottom' } },
        beats: [{ at: 0, slot: 'figure', fx: 'entrances/fade', text: '49', params: { instant: true } }, { at: 0, slot: 'headline', fx: 'entrances/fade', text: 'a month', params: { instant: true } },
          { at: 0, slot: 'call', fx: 'entrances/fade', text: 'Start today', params: { instant: true } }, { at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } }] },
    ],
    cta: { text: 'test', url: 'example.org' },
  };
};
before(async () => {
  piece = footagePiece('pitch', story);
  server = await serveRoot(); browser = await launchBrowser();
  wide = await openPiece(piece.dir, { server, browser, format: '16x9' });
  tall = await openPiece(piece.dir, { server, browser, format: '9x16' });
});
after(async () => { await wide?.close(); await tall?.close(); await browser?.close(); await server?.close(); piece?.cleanup(); });

const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= e, `${msg}: ${a} vs ${b}`);
/** Boxes in frame px of the speaker, the content block's parts and the caption's plate at t, in the scene on screen. */
async function boxes(o, t, scene = 'claim') {
  await o.mm.seek(t);
  return o.page.evaluate((id) => {
    const sec = document.querySelector(`[data-scene="${id}"]`), st = sec.closest('.mm-stage').getBoundingClientRect();
    const k = st.width / sec.closest('.mm-stage').offsetWidth;
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: (r.left - st.left) / k, y: (r.top - st.top) / k, w: r.width / k, h: r.height / k, r: (r.right - st.left) / k, b: (r.bottom - st.top) / k }; };
    return {
      mode: sec.dataset.frame, speaker: box(sec.querySelector('img[data-footage]')), headline: box(sec.querySelector('[data-slot="headline"]')), block: box(sec.querySelector('.talking-pitch__block')),
      items: [...sec.querySelectorAll('.talking-pitch__item:not([data-empty])')].map((li) => ({ ...box(li), mark: li.querySelector('.mm-mark')?.getAttribute('class') ?? null })),
      caption: box(sec.querySelector('[data-slot="caption"]')), call: box(sec.querySelector('[data-slot="call"]')), figure: box(sec.querySelector('[data-slot="figure"]')),
    };
  }, scene);
}

test('16x9: the speaker is a column on the right and the content is left-aligned in the rest of the frame', async () => {
  const b = await boxes(wide, 0.8);
  assert.equal(b.mode, 'side');
  near(b.speaker.w, 1920 * 0.4, 70, 'the column is the layout\'s 0.4 of the width (a held box breathes a little)');
  near(b.speaker.r, 1920, 4, 'on the right edge');
  assert.ok(b.headline.x >= 63 && b.headline.r <= b.speaker.x + 1, 'the headline is in the panel, clear of the speaker');
  near(b.headline.x, 64, 4, 'left-aligned at the safe margin');
  for (const i of b.items) assert.ok(i.r <= b.speaker.x + 1 && i.x >= 63, 'items stay in the panel');
});

test('9x16: the speaker is a strip along the foot and the content is centred above it', async () => {
  const b = await boxes(tall, 0.8);
  assert.equal(b.mode, 'bottom');
  near(b.speaker.y, 1920 * 0.38, 40, 'the strip is the layout\'s lower 0.62');
  assert.ok(b.speaker.b >= 1920 - 2, 'and runs to the foot');
  assert.ok(b.headline.b <= b.speaker.y + 1 && b.headline.y >= 269 - 1, 'the headline stands above the strip and below the app\'s top band');
  near((b.headline.x + b.headline.r) / 2, 540, 6, 'centred');
  for (const i of b.items) assert.ok(i.b <= b.speaker.y + 1, 'items stay above the strip');
});

test('items wear the kit\'s drawn marks: a tick on the first two, a cross on the third', async () => {
  for (const o of [wide, tall]) {
    const b = await boxes(o, 0.8);
    assert.deepEqual(b.items.map((i) => i.mark), ['mm-mark mm-mark--tick', 'mm-mark mm-mark--tick', 'mm-mark mm-mark--cross']);
  }
});

test('the caption stands on a plate along the foot: under the speaker inside the column in 16x9; in 9x16 above the app\'s bottom band and between its side bands', async () => {
  const w = await boxes(wide, 0.8);
  near((w.caption.x + w.caption.r) / 2, w.speaker.x + (w.speaker.r - w.speaker.x) / 2, 6, 'centred under the speaker');
  assert.ok(w.caption.x >= w.speaker.x && w.caption.r <= w.speaker.r, 'inside the column, never across its edge');
  assert.ok(w.caption.b <= 1080 - 64, 'inside the safe foot');
  const t = await boxes(tall, 0.8);
  assert.ok(t.caption.b <= 1920 - 672 + 1, `ends above the reels bottom band: ${t.caption.b}`);
  assert.ok(t.caption.x >= 65 - 1 && t.caption.r <= 1080 - 65 + 1, 'between the side bands');
  assert.ok(t.caption.y >= t.speaker.y, 'over the speaker\'s strip, on its own plate');
  const plate = await tall.page.evaluate(() => { const c = document.querySelector('[data-scene="claim"] [data-slot="caption"]'); return getComputedStyle(c).backgroundColor; });
  assert.notEqual(plate, 'rgba(0, 0, 0, 0)', 'the plate is a ground, not the bare picture');
});

test('the figure, the headline and the call of a price scene are in the panel, the figure first', async () => {
  const w = await boxes(wide, tallStart(), 'price');
  assert.ok(w.figure.y < w.headline.y, 'the figure leads');
  assert.ok(w.call.r <= w.speaker.x + 1, 'the call is in the panel');
  const t = await boxes(tall, tallStart(), 'price');
  assert.ok(t.call.b <= t.speaker.y + 1, 'the call stands above the strip in 9x16');
});
function tallStart() { return piece.edit.duration - 0.6; }

test('a seek back draws the same frame: scene one at the same t is the same pixels after a visit to scene two', async () => {
  for (const o of [wide, tall]) {
    const first = await framePng(o.page, 0.8);
    await framePng(o.page, tallStart());
    assert.ok((await framePng(o.page, 0.8)).equals(first));
  }
});
