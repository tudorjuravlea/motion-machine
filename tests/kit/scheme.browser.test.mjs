// An inverse scene in the page: its element wears the palette the other way round, so its computed background and
// text are the swapped roles, the scene before it is untouched, and the gate (G-BRAND, G-LEGIBLE, W-CONTRAST) judges it
// against its own canvas. One light and one dark preset. The pure part is tests/kit/scheme.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, launchBrowser, openPiece, serveRoot } from '../../scripts/lib/browser.mjs';
import { runCheck } from '../../scripts/check.mjs';
import { newPiece } from '../../scripts/new.mjs';

const work = join(ROOT, `.tmp-scheme-${process.pid}`);
const PRESETS = [['editorial', 'light'], ['nocturne-kinetic', 'dark']];
let browser, server;
before(async () => { rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true }); browser = await launchBrowser(); server = await serveRoot(ROOT); });
after(async () => { await browser?.close(); await server?.close(); rmSync(work, { recursive: true, force: true }); });

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

/** A piece of two statements, the second written as `scheme`, in a preset. */
function piece(preset, scheme, lateAt = 0.1) {
  const dir = join(work, `${preset}-${scheme}-${lateAt}`);
  newPiece({ kind: 'film', style: preset, id: `scheme-${preset}-${scheme}-${String(lateAt).replace('.', '-')}`, dir });
  const story = JSON.parse(readFileSync(join(dir, 'story.json'), 'utf8'));
  const scene = (id, cut, text, extra = {}, at = 0.1) => ({ id, layout: 'layouts/statement', duration: 4, cut, move: null, ...extra, beats: [{ at, slot: 'headline', fx: 'entrances/rise', text }], say: 'One claim, said plainly.' });
  story.formats = ['16x9'];
  story.title = 'Two ways round';
  story.cta = { text: 'See both', url: 'example.org' };
  story.scenes = [scene('first', 'transitions/hard-cut', 'The palette as it stands'), scene('second', 'transitions/crossfade', 'The same palette turned round', { scheme }, lateAt)];
  writeFileSync(join(dir, 'story.json'), `${JSON.stringify(story, null, 2)}\n`);
  return dir;
}

for (const [preset, kind] of PRESETS) {
  test(`${preset}: an inverse scene is drawn with canvas and ink swapped, the one before it is not, and the gate passes`, async () => {
    const dir = piece(preset, 'inverse');
    const color = JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8')).color;
    const o = await openPiece(dir, { format: '16x9', browser, server });
    try {
      const { schedule } = await o.mm.meta();
      const rest = (id) => schedule.rests.find((r) => r >= schedule.scenes.find((s) => s.id === id).start + 1);
      const read = (id) => o.page.evaluate((id) => {
        const sec = document.querySelector(`[data-scene="${id}"]`), h = sec.querySelector('[data-slot="headline"]');
        return { bg: getComputedStyle(sec).backgroundColor, ink: getComputedStyle(h).color, scheme: sec.dataset.scheme ?? null };
      }, id);
      await o.mm.seek(rest('first'));
      assert.deepEqual(await read('first'), { bg: rgb(color.canvas), ink: rgb(color.ink), scheme: null });
      await o.mm.seek(rest('second'));
      assert.deepEqual(await read('second'), { bg: rgb(color.ink), ink: rgb(color.canvas), scheme: 'inverse' });
      await o.mm.seek(schedule.scenes[1].start + 0.1);   // mid-cut: the scene that is leaving keeps its own scheme
      assert.equal((await read('first')).bg, rgb(color.canvas));
    } finally { await o.close(); }
    const res = await runCheck(dir, { browser, server });
    const status = (id) => res.rules.find((r) => r.id === id)?.status;
    for (const id of ['G-BRAND', 'G-LEGIBLE', 'W-CONTRAST', 'W-EMPTY']) assert.equal(status(id), 'PASS', `${id}: ${JSON.stringify(res.rules.find((r) => r.id === id)?.evidence?.reason)}`);
    assert.equal(res.code, 0);
  });

  test(`${preset}: W-EMPTY reads an inverse scene against its own canvas, so an empty one is found`, async () => {
    const dir = piece(preset, 'inverse', 3.6);
    const res = await runCheck(dir, { browser, server, only: ['W-EMPTY'] });
    const r = res.rules.find((x) => x.id === 'W-EMPTY');
    assert.equal(r.status, 'WARN', JSON.stringify(r.evidence));
    assert.ok(r.evidence.instant >= 3.9 && r.evidence.until >= 7, `the empty run is inside the inverse scene, from ${r.evidence.instant} to ${r.evidence.until} s`);
  });

  test(`${preset}: "${kind}" and "${kind === 'light' ? 'dark' : 'light'}" resolve to the brand's own way round or the other`, async () => {
    const dir = piece(preset, kind);
    const o = await openPiece(dir, { format: '16x9', browser, server });
    try {
      const { schedule } = await o.mm.meta();
      await o.mm.seek(schedule.rests.find((r) => r >= schedule.scenes[1].start + 1));
      const lighter = await o.page.evaluate(() => {
        const bg = getComputedStyle(document.querySelector('[data-scene="second"]')).backgroundColor.match(/\d+/g).map(Number);
        return bg[0] + bg[1] + bg[2] > 382;
      });
      assert.equal(lighter, kind === 'light', `a ${kind} scene has the ${kind} canvas`);
    } finally { await o.close(); }
  });
}
