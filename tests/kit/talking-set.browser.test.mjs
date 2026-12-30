// layouts/talking-set in Chromium, on the matte fixture (a red disc travelling over grey, with supplied masks): the speaker is
// shown in the set, their own room only when the set's beat asks for it, and never from a scene that is not on screen; a close
// speaker is stepped back so the word over the head has room; the same t gives the same pixels in any seek order.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openPiece, serveRoot, framePng } from '../../scripts/lib/browser.mjs';
import { cutoutPiece } from '../../fixtures/footage/piece.mjs';

const SPLIT = 1.8;
const story = (edit) => ({
  id: 'talking-set', kind: 'film', formats: ['9x16', '1x1', '16x9'], title: 'talking set', language: 'en', facts: [],
  audio: { track: null, bpm: null, beats: null }, footage: { asset: 'assets/shape/' },
  scenes: [
    { id: 'plain', layout: 'layouts/talking-set', duration: SPLIT, cut: 'transitions/hard-cut', move: null, say: '',
      beats: [{ at: 0, slot: 'set', fx: 'entrances/speaker-set', params: { kind: 'blocks', variant: 2 } }, { at: 0, slot: 'behind', fx: 'entrances/fade', text: 'SHAPE', params: { instant: true } },
        { at: 0.2, slot: 'caption', fx: 'entrances/fade', text: 'A test caption' }] },
    { id: 'room', layout: 'layouts/talking-set', duration: Math.round((edit.duration - SPLIT) * 1000) / 1000, cut: 'transitions/hard-cut', move: null, say: '',
      beats: [{ at: 0, slot: 'set', fx: 'entrances/speaker-set', params: { kind: 'dial', variant: 1, room: 'keep' } }, { at: 0, slot: 'behind', fx: 'entrances/rise', text: 'ROOM' }] },
  ],
  cta: { text: 'test', url: 'example.org' },
});

let piece, server, browser, o;
before(async () => {
  piece = cutoutPiece('talking-set', story);
  server = await serveRoot(); browser = await launchBrowser();
  o = await openPiece(piece.dir, { server, browser, format: '9x16' });
});
after(async () => { await o?.close(); await browser?.close(); await server?.close(); piece?.cleanup(); });

const seen = () => [...document.querySelectorAll('.talking-set')].map((s) => {
  const shown = (e) => getComputedStyle(e).visibility === 'visible' && e.getBoundingClientRect().height > 0;
  const word = s.querySelector('[data-slot="behind"]').getBoundingClientRect(), cut = s.querySelector('.talking-set__cut img');
  return { room: shown(s.querySelector('.talking-set__room')), speaker: shown(cut), word: word.height, sets: s.querySelectorAll('.speaker-set').length };
});

test('the speaker stands in the set, and their room shows only where the beat asks for it, never from a scene off screen', async () => {
  await framePng(o.page, 1.2);
  const [plain, off] = await o.page.evaluate(seen);
  assert.deepEqual([plain.speaker, plain.room, plain.sets], [true, false, 1]);
  assert.deepEqual([off.speaker, off.room], [false, false], 'the next scene is not on screen yet');
  await framePng(o.page, 2.8);
  const [gone, room] = await o.page.evaluate(seen);
  assert.deepEqual([room.speaker, room.room], [true, true]);
  assert.equal(gone.speaker, false);
});

test('the word over the head has room', async () => {
  await framePng(o.page, 1.2);
  const [plain] = await o.page.evaluate(seen);
  assert.ok(plain.word > 100, `the word is ${plain.word} px high`);
});

test('any seek order draws the same frame', async () => {
  const a = await framePng(o.page, 2.6); await framePng(o.page, 0.4); await framePng(o.page, 1.4);
  assert.ok(a.equals(await framePng(o.page, 2.6)));
});
