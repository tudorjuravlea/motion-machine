// Pieces that read a recording's words, in Chromium, on the synthetic recording cut with its word list:
// text/spoken (each word arrives at its spoken moment, whole at the scene's end), text/caption-karaoke's lift, grow and
// size (transform only, so no neighbour moves; the defaults write nothing new) and layouts/talking-full's band frame
// (the recording whole across the middle, headline above, caption below, a call line at the foot).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openPiece, serveRoot } from '../../scripts/lib/browser.mjs';
import { footagePiece } from '../../fixtures/footage/piece.mjs';

const SCENES = [['spoken', 0], ['lift', 1], ['plain', 2], ['band', 3]];
let piece, server, browser, o, scene, words, line;
const story = (edit) => {
  words = edit.words; line = words.slice(0, 5).map((w) => w.text).join(' ');
  const third = Math.floor((edit.duration / 4) * 30) / 30;
  const rows = SCENES.map(([id, i]) => ({ id, start: i * third, duration: i === 3 ? edit.duration - 3 * third : third }));
  const cap = (extra = {}) => ({ at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3, ...extra } });
  const head = { at: 0, slot: 'headline', fx: 'entrances/fade', text: 'A test line', params: { instant: true } };
  return {
    id: 'footage-pieces', kind: 'film', formats: ['9x16'], title: 'footage pieces', language: 'en', facts: [],
    audio: { track: null, bpm: null, beats: null }, footage: { asset: 'assets/talk/' },
    scenes: [
      { id: 'spoken', layout: 'layouts/talking-full', duration: rows[0].duration, cut: 'transitions/hard-cut', move: null, say: '', beats: [{ at: 0, slot: 'headline', fx: 'text/spoken', text: line }] },
      { id: 'lift', layout: 'layouts/talking-full', duration: rows[1].duration, cut: 'transitions/hard-cut', move: null, say: '', beats: [head, cap({ lift: 0.2, grow: 1.2, size: 'headline' })] },
      { id: 'plain', layout: 'layouts/talking-full', duration: rows[2].duration, cut: 'transitions/hard-cut', move: null, say: '', beats: [head, cap()] },
      { id: 'band', layout: 'layouts/talking-full', frame: 'band', duration: rows[3].duration, cut: 'transitions/hard-cut', move: null, say: '',
        beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'The whole recording', params: { instant: true } }, cap(), { at: 0, slot: 'call', fx: 'entrances/fade', text: 'Follow for more', params: { instant: true } }] },
    ],
    cta: { text: 'test', url: 'example.org' },
  };
};
before(async () => {
  piece = footagePiece('pieces', story);
  server = await serveRoot(); browser = await launchBrowser();
  o = await openPiece(piece.dir, { server, browser, format: '9x16' });
  scene = Object.fromEntries((await o.mm.meta()).scenes.map((s) => [s.id, s]));
});
after(async () => { await o?.close(); await browser?.close(); await server?.close(); piece?.cleanup(); });

const spans = () => o.page.evaluate(() => [...document.querySelectorAll('[data-scene="spoken"] [data-slot="headline"] .mm-spoken__w')].map((s) => ({ w: s.textContent, o: Number(s.style.opacity || 1), t: s.style.transform })));

test('text/spoken: a word is invisible until just before it is said, and the line is whole at the scene\'s end', async () => {
  const first = words.slice(0, 5), n = first.length;
  for (const k of [0, 2, 4]) {
    await o.mm.seek(first[k].at - 0.2);
    const s = await spans();
    assert.equal(s.length, n);
    assert.equal(s[k].o, 0, `"${first[k].text}" is not there 0.2 s before it is said (${s.map((x) => x.o)})`);
    await o.mm.seek(first[k].at + 0.3);
    assert.equal((await spans())[k].o, 1, `"${first[k].text}" is whole 0.3 s after`);
  }
  await o.mm.seek(first[2].at - 0.2);
  const before = await spans();
  assert.ok(before.slice(0, 2).every((x) => x.o === 1) && before.slice(3).every((x) => x.o === 0), 'the earlier words are there, the later ones not');
  await o.mm.seek(scene.spoken.end - 0.02);
  assert.ok((await spans()).every((x) => x.o === 1 && x.t === ''), 'every word whole and unmoved at the end of the scene');
});

test('text/spoken: a seek back draws the same frame; the line never reflows (the words keep their place)', async () => {
  const frame = async (t) => { await o.mm.seek(t); return o.page.evaluate(() => [...document.querySelectorAll('[data-scene="spoken"] .mm-spoken__w')].map((s) => [s.style.opacity, s.style.transform, s.offsetLeft, s.offsetTop])); };
  const mid = words[2].at + 0.05, a = await frame(mid);
  await frame(scene.spoken.end - 0.02);
  assert.deepEqual(await frame(mid), a);
  const rest = await frame(scene.spoken.end - 0.02), early = await frame(0.05);
  assert.deepEqual(early.map((x) => [x[2], x[3]]), rest.map((x) => [x[2], x[3]]), 'each word stands where it will rest from the first frame');
});

const inScene = (id) => words.filter((w) => w.at >= scene[id].start && w.at < scene[id].end);
const group = (id) => o.page.evaluate((s) => [...document.querySelectorAll(`[data-scene="${s}"] [data-slot="caption"] span`)].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, tr: e.style.transform, d: e.style.display, x: Math.round(r.left * 10) / 10, w: Math.round(r.width * 10) / 10 }; }), id);

test('caption-karaoke lift and grow: the word being said rises and grows by transform; the words beside it stay where they are', async () => {
  const w = inScene('lift')[1];   // the second word of the first group
  await o.mm.seek(scene.lift.start + 0.01);
  const quiet = await group('lift');
  await o.mm.seek(w.at + 0.3);
  const lit = await group('lift');
  const litIdx = lit.findIndex((x) => x.tr && /scale\(1\.[1-9]/.test(x.tr));
  assert.ok(litIdx >= 0, `a word is raised and grown (${lit.map((x) => x.tr)})`);
  assert.match(lit[litIdx].tr, /translateY\(-/);
  assert.ok(lit.every((x, i) => i === litIdx || !/scale\(1\.0*[1-9]/.test(x.tr)), 'only that word');
  // a line break sits where it always did: the unlit words did not move when the lit one grew
  const again = lit.map((x) => x.x);
  await o.mm.seek(w.at + 0.001);
  const early = (await group('lift')).map((x) => x.x);
  assert.deepEqual(early.filter((_, i) => i !== litIdx), again.filter((_, i) => i !== litIdx), 'the neighbours do not move as it grows');
  assert.equal(quiet.length > 0, true);
});

test('caption-karaoke with lift 0 and grow 1 (the defaults) writes no transform and no inline display on its words, and size body writes no font size', async () => {
  await o.mm.seek(inScene('plain')[1].at + 0.3);
  const s = await o.page.evaluate(() => { const cap = document.querySelector('[data-scene="plain"] [data-slot="caption"]'); return { spans: [...cap.querySelectorAll('span')].map((e) => e.getAttribute('style') || ''), size: cap.style.fontSize }; });
  assert.equal(s.size, '', 'size body writes no font size');
  assert.ok(s.spans.every((x) => !/transform|display|margin/.test(x)), `no lift or grow writes (${s.spans})`);
});

test('caption-karaoke size: headline sets the caption to the headline role, larger than the body caption', async () => {
  const px = (id) => o.mm.seek(scene[id].start + 0.5).then(() => o.page.evaluate((s) => parseFloat(getComputedStyle(document.querySelector(`[data-scene="${s}"] [data-slot="caption"]`)).fontSize), id));
  assert.ok((await px('lift')) > (await px('plain')) * 1.2);
});

const geo = () => o.page.evaluate(() => {
  const sc = document.querySelector('[data-scene="band"]'), r = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  return { picture: r([...sc.querySelectorAll('img[data-footage]')].at(-1)), head: r(sc.querySelector('[data-slot="headline"]')), cap: r(sc.querySelector('[data-slot="caption"]')), call: r(sc.querySelector('[data-slot="call"]')), frame: sc.dataset.frame, fit: getComputedStyle(sc.querySelector('img[data-footage]')).objectFit };
});

test('band: the recording stands across the middle at its own shape, the headline above it, the caption below it and the call line lowest', async () => {
  await o.mm.seek(scene.band.start + 0.9);
  const g = await geo();
  assert.equal(g.frame, 'band');
  assert.ok(Math.abs(g.picture.y + g.picture.h / 2 - 960) < 3, 'centred on the frame');
  assert.ok(g.picture.h < 1920 * 0.62 && g.picture.h > 1920 * 0.5, `a band, not the frame (${g.picture.h})`);
  assert.ok(Math.abs(g.picture.w / g.picture.h - 360 / 640) < 0.01, 'the recording\'s own shape (this one is taller than wide, so its band is narrower than the frame)');
  assert.ok(Math.abs(g.picture.x + g.picture.w / 2 - 540) < 3, 'centred across');
  assert.ok(g.head.y + g.head.h <= g.picture.y + 2, 'the headline is above the picture');
  assert.ok(g.cap.y >= g.picture.y + g.picture.h - 2, 'the caption is below it');
  assert.ok(g.call.y >= g.cap.y + g.cap.h - 2, 'the call line is lowest');
  assert.ok(g.call.y + g.call.h <= 1920 - 60, 'and inside the frame');
});

test('band: the same frame whichever way it is reached, and a hero scene before it is not a band', async () => {
  const t = scene.band.start + 0.9;
  await o.mm.seek(t); const a = await geo();
  await o.mm.seek(scene.plain.start + 0.4);
  const hero = await o.page.evaluate(() => { const r = [...document.querySelectorAll('img[data-footage]')].filter((i) => i.closest('[data-scene]').style.visibility !== 'hidden').at(-1).getBoundingClientRect(); return r.height; });
  assert.ok(hero > 1700, `a scene with no frame is the full frame (${hero})`);
  await o.mm.seek(t); assert.deepEqual(await geo(), a);
});
