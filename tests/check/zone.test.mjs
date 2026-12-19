// W-ZONE (SPEC §7): words under a platform's own interface on a vertical film. Advice only: the bands are published
// platform guidance, provisional. The geometry is a pure function and runs here without a browser; one negative
// (fixtures/negatives/W-ZONE/caption) runs the gate, and a piece with no platform is a SKIP that says what to add.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { gate, warnsOnly, row } from './_harness.mjs';
import { variant, cleanup } from './_variant.mjs';
import { BANDS, zoneHit } from '../../scripts/check/W-ZONE.mjs';

const run = gate();
after(cleanup);

const FULL = { w: 1080, h: 1920 }, HALF = { w: 540, h: 960 };
const box = (x, y, w, h) => ({ x, y, w, h });

test('the six band sets are the published ones', () => {
  assert.deepEqual(Object.keys(BANDS), ['reels', 'tiktok', 'shorts', 'stories', 'linkedin', 'all']);
  assert.deepEqual(BANDS.tiktok, { top: 240, bottom: 660, left: 120, right: 120, column: { w: 300, fromY: 840 } });
  assert.deepEqual(BANDS.stories, { top: 269, bottom: 384, left: 65, right: 65 });
  assert.deepEqual(BANDS.all, { top: 288, bottom: 672, left: 120, right: 192, column: { w: 300, fromY: 840 } });
});

test('a box in the clear is not a hit', () => {
  assert.equal(zoneHit(box(300, 700, 400, 200), FULL, BANDS.all), null);
});

test('a box in each band names the band and how far it goes in', () => {
  assert.deepEqual(zoneHit(box(300, 200, 400, 100), FULL, BANDS.tiktok), { band: 'top', into: 40 });
  assert.deepEqual(zoneHit(box(300, 1300, 400, 300), FULL, BANDS.reels), { band: 'bottom', into: 352 });
  assert.deepEqual(zoneHit(box(80, 700, 400, 100), FULL, BANDS.tiktok), { band: 'left', into: 40 });
  assert.deepEqual(zoneHit(box(500, 700, 510, 100), FULL, BANDS.shorts), { band: 'right', into: 122 });
});

test('the column is a box: the right edge only below its top', () => {
  const inColumn = zoneHit(box(700, 900, 200, 100), FULL, { top: 0, bottom: 0, left: 0, right: 0, column: BANDS.all.column });
  assert.deepEqual(inColumn, { band: 'column', into: 120 }, 'the box ends 120 px into the column sideways and 160 px below its top: the smaller');
  assert.equal(zoneHit(box(700, 400, 200, 100), FULL, { top: 0, bottom: 0, left: 0, right: 0, column: BANDS.all.column }), null, 'above y 840 the same x is clear');
  assert.equal(zoneHit(box(300, 900, 200, 100), FULL, { top: 0, bottom: 0, left: 0, right: 0, column: BANDS.all.column }), null, 'left of the column is clear');
});

test('the worst band wins, and half a pixel or less is not a hit', () => {
  const hit = zoneHit(box(100, 250, 300, 1500), FULL, BANDS.all);
  assert.equal(hit.band, 'bottom');
  assert.equal(zoneHit(box(300, 288.5, 400, 100), FULL, { top: 288, bottom: 0, left: 0, right: 0 }), null);
  assert.equal(zoneHit(box(300, 287.5, 400, 100), FULL, { top: 288, bottom: 0, left: 0, right: 0 }), null, 'exactly half a pixel in');
  assert.equal(zoneHit(box(300, 287, 400, 100), FULL, { top: 288, bottom: 0, left: 0, right: 0 }).band, 'top');
});

test('the bands scale with the frame: the same text on 540 by 960 is judged by half the pixels', () => {
  assert.equal(zoneHit(box(150, 480, 200, 100), HALF, BANDS.reels), null, 'its bottom edge is at 580, above the band that starts at 624');
  assert.deepEqual(zoneHit(box(150, 600, 200, 100), HALF, BANDS.reels), { band: 'bottom', into: 76 });
  assert.deepEqual(zoneHit(box(150, 100, 200, 100), HALF, BANDS.tiktok), { band: 'top', into: 20 });
});

test('W-ZONE/caption: with platform "stories" a caption in the bottom band warns, and G-EDGE has no hard zone to fail', async () => {
  const r = warnsOnly(await run('W-ZONE/caption'), 'W-ZONE');
  assert.equal(r.evidence.platform, 'stories');
  assert.equal(r.evidence.band, 'bottom');
  assert.equal(r.evidence.findings, 1);
  assert.match(r.evidence.selector, /headline/);
  assert.match(r.evidence.reason, /^text sits \d+px inside the stories bottom band \(the app draws over the bottom 384px\)$/);
});

test('a 9x16 film with no platform is a SKIP that says what to add', async () => {
  const d = variant('W-ZONE/caption', ({ story }) => { delete story.platform; });
  const r = row(await run(d, { only: ['W-ZONE'] }), 'W-ZONE');
  assert.equal(r.status, 'SKIP');
  assert.equal(r.evidence.reason, 'no story.platform: name the app (reels, tiktok, shorts, stories, linkedin or all) to check its interface bands');
});

test('a piece whose words are clear of the bands passes with what it read', async () => {
  const clear = variant('W-ZONE/caption', (v) => { v.story.platform = 'reels'; }, { css: '' });
  const r = row(await run(clear, { only: ['W-ZONE'] }), 'W-ZONE');
  assert.equal(r.status, 'PASS', JSON.stringify(r.evidence));
  assert.equal(r.evidence.platform, 'reels');
  assert.ok(r.evidence.instants > 0 && r.evidence.texts > 0);
});

test('a deck and a film that is not 9x16 are a SKIP', async () => {
  assert.match(row(await run('_base/deck', { only: ['W-ZONE'] }), 'W-ZONE').evidence.reason, /deck/);
  const wide = row(await run('_base/film', { only: ['W-ZONE'], format: '16x9' }), 'W-ZONE');
  assert.equal(wide.status, 'SKIP');
  assert.match(wide.evidence.reason, /16x9 is not a vertical film/);
});

test('a caption clears the bottom band and the widest side band of its platform, scaled to the frame', async () => {
  const { captionClear } = await import('../../runtime/kit/zones.js');
  assert.deepEqual(captionClear('reels', { w: 1080, h: 1920 }), { bottom: 672, side: 65 });
  assert.deepEqual(captionClear('tiktok', { w: 540, h: 960 }), { bottom: 330, side: 150 });   // the button column is the widest
  assert.equal(captionClear(undefined, { w: 1080, h: 1920 }), null);
});
