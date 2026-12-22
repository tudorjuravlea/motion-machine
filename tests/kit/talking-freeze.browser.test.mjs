// A picture that stops (layouts/talking-freeze) and words over the speaker's head (layouts/talking-board), in Chromium, on the
// synthetic recording whose frames carry their number: the freeze holds its scene's first source frame while the recording
// beside it runs on, and a seek back draws the same; the ring stands round the face box; what is written ends above the head.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openPiece, serveRoot } from '../../scripts/lib/browser.mjs';
import { footagePiece, readBarcode } from '../../fixtures/footage/piece.mjs';

let piece, server, browser, o, half;
const now = { instant: true };
const story = (edit) => {
  half = Math.floor((edit.duration / 2) * 30) / 30;
  return {
    id: 'talking-freeze', kind: 'film', formats: ['9x16'], title: 'talking freeze', language: 'en', facts: [],
    audio: { track: null, bpm: null, beats: null }, footage: { asset: 'assets/talk/' },
    scenes: [
      { id: 'board', layout: 'layouts/talking-board', duration: half, cut: 'transitions/hard-cut', move: null, say: '', frame: 'bottom',
        beats: [{ at: 0, slot: 'board', fx: 'entrances/fade', params: now }, { at: 0, slot: 'item-1', fx: 'entrances/fade', text: 'One line', params: now }] },
      { id: 'stop', layout: 'layouts/talking-freeze', duration: edit.duration - half, cut: 'transitions/hard-cut', move: null, say: '', frame: 'hero',
        beats: [{ at: 0, slot: 'ring', fx: 'entrances/pen', params: now }, { at: 0, slot: 'note-1', fx: 'entrances/pen', text: 'Here', params: now }] },
    ],
    cta: { text: 'test', url: 'example.org' },
  };
};
before(async () => { server = await serveRoot(); browser = await launchBrowser(); piece = footagePiece('freeze', story); o = await openPiece(piece.dir, { server, browser, format: '9x16' }); });
after(async () => { await o?.close(); piece?.cleanup(); await browser?.close(); await server?.close(); });

const frameAt = async (t, id) => {
  await o.page.evaluate(async (x) => { window.mm.seek(x); await window.mm.settle?.(); }, t);
  return o.page.evaluate(readBarcode, `[data-scene="${id}"] img[data-footage]`);
};

test('the freeze holds one source frame for its whole scene, in any seek order; the board scene runs', async () => {
  const end = piece.edit.duration;
  const a = await frameAt(half + 0.05, 'stop'), late = await frameAt(end - 0.1, 'stop'), back = await frameAt(half + 0.5, 'stop');
  assert.equal(late, a);
  assert.equal(back, a);
  const b1 = await frameAt(0.2, 'board'), b2 = await frameAt(half - 0.1, 'board');
  assert.ok(b2 > b1, `the recording runs under the board: ${b1} then ${b2}`);
  assert.ok(a >= b2, 'the freeze stops where the recording had come to');
});

test('the ring stands round the face box', async () => {
  const r = await o.page.evaluate((t) => {
    window.mm.seek(t);
    const sec = document.querySelector('[data-scene="stop"]'), st = document.querySelector('.mm-stage').getBoundingClientRect(), k = document.querySelector('.mm-stage').offsetWidth / st.width;
    const b = sec.querySelector('[data-slot="ring"]').getBoundingClientRect(), v = (n) => parseFloat(sec.style.getPropertyValue(`--mm-face-${n}`));
    return { x: (b.left - st.left) * k, y: (b.top - st.top) * k, w: b.width * k, h: b.height * k, cx: v('cx'), cy: v('cy') };
  }, half + 0.5);
  assert.ok(Math.abs(r.x + r.w / 2 - r.cx) < r.w * 0.15, JSON.stringify(r));
  assert.ok(Math.abs(r.y + r.h / 2 - r.cy) < r.h * 0.2, JSON.stringify(r));
});

test('what is written ends above the head, and no layer covers the face', async () => {
  const r = await o.page.evaluate(() => {
    window.mm.seek(0.5);
    const sec = document.querySelector('[data-scene="board"]'), st = document.querySelector('.mm-stage').getBoundingClientRect(), k = document.querySelector('.mm-stage').offsetHeight / st.height;
    const at = (el) => (el.getBoundingClientRect().bottom - st.top) * k;
    return { words: at(sec.querySelector('[data-slot="item-1"]')), board: at(sec.querySelector('[data-slot="board"]')), head: parseFloat(sec.style.getPropertyValue('--mm-head-top')), face: parseFloat(sec.style.getPropertyValue('--mm-face-y')), warnings: window.mm.warnings };
  });
  assert.ok(r.head > 0, JSON.stringify(r));
  assert.ok(r.words <= r.board + 1 && r.board < r.head && r.head <= r.face + 1, JSON.stringify(r));
  assert.deepEqual(r.warnings, []);
});
