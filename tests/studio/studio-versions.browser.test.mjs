// The studio's Versions panel, compare view and comments, in a real browser on a temp copy of a piece:
// a version is saved from the panel only with a title and the request; a comment is typed and drawn on
// the frame and comes back at its instant; the version that answers it closes it; two versions open
// side by side; a restore brings the old story back on disk and on the stage, as a new version.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../scripts/lib/browser.mjs';
import { listComments } from '../../scripts/lib/piece-comments.mjs';
import { listVersions } from '../../scripts/lib/piece-versions.mjs';
import { startStudio } from '../../scripts/studio/server.mjs';
import { workCopy } from '../cli/cli-helpers.mjs';
import { openStudio, stateOf, waitMs } from './studio-bench-lib.mjs';

let browser, w, s, page, storyFile, first;

before(async () => {
  browser = await launchBrowser();
  w = workCopy('studio-versions-page');
  storyFile = join(w.film, 'story.json');
  first = readFileSync(storyFile, 'utf8');
  mkdirSync(join(w.film, 'out'), { recursive: true });
  writeFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'FILM-ONE');
  s = await startStudio({ piece: w.film });
  page = await openStudio(browser, s);
});
after(async () => { await browser?.close(); await s?.close(); w?.cleanup(); });

const toast = () => page.locator('#toast').innerText();
const until = (fn, what) => page.waitForFunction(fn, null, { timeout: waitMs(15_000) }).catch(() => assert.fail(`timed out: ${what}`));

test('a version is saved from the panel, only with a title and the request', async () => {
  await page.locator('#versions-btn').click();
  await page.locator('.vs-status').filter({ hasText: 'No versions yet' }).waitFor();
  const save = page.locator('[data-version-save]');
  assert.ok(await save.isDisabled(), 'nothing typed: Save is off');
  await page.locator('#vs-title').fill('First cut');
  assert.ok(await save.isDisabled(), 'a title alone is not enough');
  await page.locator('#vs-note').fill('make it punchier');
  await save.click();
  await page.locator('.vs-row[data-version="1"]').waitFor();
  assert.match(await toast(), /Saved v1/);
  const [v1] = listVersions(w.film);
  assert.deepEqual([v1.title, v1.notes], ['First cut', ['make it punchier']]);
  assert.match(await page.locator('.vs-status').innerText(), /Everything is saved as v1/);
  assert.ok(await page.locator('.vs-form').isHidden(), 'with nothing to save, the form is put away');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#versions').isHidden());
});

test('a comment is typed and drawn on the frame, and comes back at its instant', async () => {
  await page.evaluate(() => window.studio.seek(1));
  await page.keyboard.press('c');
  await page.locator('.cm-box').waitFor();
  assert.match(await page.locator('.cm-box .ex-label').innerText(), /Comment at 00:01\.00/);
  const box = await page.locator('.cm-layer').boundingBox();
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.25);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.25, { steps: 6 });
  await page.mouse.up();
  assert.ok(await page.locator('[data-comment-save]').isDisabled(), 'a drawing without words is not a comment');
  await page.locator('#cm-text').fill('the logo is too small');
  await page.locator('[data-comment-save]').click();
  await page.locator('.cm-row[data-comment="c1"]').waitFor();
  const [c] = listComments(w.film);
  assert.deepEqual([c.t, c.text, c.on, c.strokes.length], [1, 'the logo is too small', 1, 1]);
  const [x0, y0] = c.strokes[0][0];
  assert.ok(Math.abs(x0 - 0.25) < 0.02 && Math.abs(y0 - 0.25) < 0.02, `the stroke starts where the pointer went down: ${x0}, ${y0}`);
  assert.ok(await page.locator('.cm-layer').isHidden(), 'the drawing leaves with the composer');

  await page.evaluate(() => window.studio.seek(3));
  await page.locator('.cm-row[data-comment="c1"] .cm-at').click();
  await until(() => window.studio.state().t === 1 && !document.querySelector('.cm-layer').hidden, 'the row goes to its instant and shows the drawing');
  assert.equal(await page.locator('.cm-layer polyline.cm-mark').count(), 1);
  await page.evaluate(() => window.studio.seek(2));
  await until(() => document.querySelector('.cm-layer').hidden, 'the drawing belongs to its instant only');
});

test('the version that answers a comment closes it', async () => {
  writeFileSync(storyFile, first.replace('{', '{ '));
  writeFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'FILM-TWO');
  await page.locator('#versions-btn').click();
  await page.locator('.vs-status strong').filter({ hasText: 'not saved yet' }).waitFor();
  await page.locator('#vs-title').fill('Bigger logo');
  await page.locator('#vs-note').fill('the logo is too small');
  await page.locator('.vs-answer input').check();
  await page.locator('[data-version-save]').click();
  await page.locator('.vs-row[data-version="2"]').waitFor();
  assert.match(await toast(), /Saved v2, which closes 1 comment/);
  assert.equal(listComments(w.film)[0].closed_by, 2);
  await page.locator('.cm-closed').waitFor();
  assert.equal(await page.locator('.cm-wrap > .cm-list .cm-row').count(), 0, 'no open comment is left in the list');
});

test('two ticked versions open side by side, each with the film it kept', async () => {
  await page.locator('.vs-row[data-version="2"] .vs-top input').check();
  await page.locator('.vs-row[data-version="1"] .vs-top input').check();
  await page.locator('[data-compare-open]').click();
  await page.locator('.cmp-dialog').waitFor();
  assert.ok(await page.locator('#versions').isHidden(), 'the panel steps aside');
  assert.deepEqual(await page.locator('[data-compare-video]').evaluateAll((vs) => vs.map((v) => [v.dataset.compareVideo, new URL(v.src).search, v.muted])),
    [['1', '?v=1&file=out%2Fkit-smoke-16x9.mp4', true], ['2', '?v=2&file=out%2Fkit-smoke-16x9.mp4', false]]);
  const notes = await page.locator('.cmp-notes').innerText();
  assert.match(notes, /the logo is too small/);
  assert.match(notes, /story\.json/);
  const before = (await stateOf(page)).t;
  await page.keyboard.press('ArrowRight');
  assert.equal((await stateOf(page)).t, before, 'the studio\'s own keys wait while the compare view is open');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#compare').isHidden());
});

test('restore asks once, then brings the old story back as a new version', async () => {
  await page.locator('#versions-btn').click();
  await page.locator('[data-version-restore="1"]').click();
  assert.match(await page.locator('.vs-confirm').innerText(), /saved as v3/);
  await page.locator('[data-version-confirm="1"]').click();
  await page.locator('.vs-row[data-version="3"]').waitFor();
  assert.match(await toast(), /Restored v1 as v3/);
  assert.equal(readFileSync(storyFile, 'utf8'), first);
  assert.equal(readFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'utf8'), 'FILM-ONE');
  assert.equal(await page.locator('[data-version-restore="3"]').count(), 0, 'the piece is v3: nothing to restore there');

  writeFileSync(storyFile, first.replace('{', '{  '));
  await page.locator('.vs-status strong').filter({ hasText: 'not saved yet' }).waitFor();
  await page.locator('[data-version-restore="2"]').click();
  await page.locator('[data-version-confirm="2"]').click();
  await until(() => /Not restored/.test(document.querySelector('#toast').textContent), 'a restore over unsaved changes is refused');
  assert.match(await toast(), /1 unsaved change would be lost/);
  assert.equal(listVersions(w.film).length, 3);
});
