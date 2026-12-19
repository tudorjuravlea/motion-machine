// The studio's Review panel, in a real browser on a temp copy of a piece with hand-written out/check.json and
// out/export-qa.json: the score, the six areas (one not checked, muted), the fix list in its order, a fix that seeks the
// film to its instant and closes the panel, Escape closing it with focus back on the button, Refresh reading the files
// again, Run the gate asking the server for a gate run and then for the score.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../scripts/lib/browser.mjs';
import { startStudio } from '../../scripts/studio/server.mjs';
import { workCopy } from '../cli/cli-helpers.mjs';
import { openStudio, waitMs } from './studio-bench-lib.mjs';

let browser, w, s, page;
const row = (id, status, evidence = {}) => ({ id, status, evidence });
const writeReports = (rules, files = []) => {
  mkdirSync(join(w.film, 'out'), { recursive: true });
  writeFileSync(join(w.film, 'out', 'check.json'), JSON.stringify({ formats: ['16x9'], complete: true, rules }));
  writeFileSync(join(w.film, 'out', 'export-qa.json'), JSON.stringify({ version: 1, ok: true, files }));
};
const RULES = [
  row('W-HOOK', 'PASS'),
  row('W-DEAD', 'WARN', { reason: 'nothing happens from 4 s', instant: 4 }), row('W-PACE', 'WARN', { reason: 'too few arrivals' }), row('W-RHYTHM', 'PASS'), row('W-HOLD', 'PASS'),
  row('G-EDGE', 'FAIL', { reason: 'text leaves the margin', instant: 2.5, selector: '.mm-headline', fix: 'move it in' }), row('G-LEGIBLE', 'FAIL', { reason: 'text too small', instant: 1 }),
  row('W-LOUDNESS', 'WARN', { reason: 'too quiet' }),
];

before(async () => {
  browser = await launchBrowser();
  w = workCopy('studio-review-page');
  writeReports(RULES);
  s = await startStudio({ piece: w.film });
  page = await openStudio(browser, s);
});
after(async () => { await browser?.close(); await s?.close(); w?.cleanup(); });

const until = (fn, what, arg) => page.waitForFunction(fn, arg ?? null, { timeout: waitMs(15_000) }).catch(() => assert.fail(`timed out: ${what}`));
const open = async () => { await page.locator('#review-btn').click(); await page.locator('#review .rv-score').waitFor(); };

test('the Review button opens a dialog with the score, the verdict and six areas, the one with nothing scored muted', async () => {
  assert.equal(await page.locator('#review').isHidden(), true);
  await open();
  assert.equal(await page.locator('#review-btn').getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('#review').getAttribute('role'), 'dialog');
  assert.match(await page.locator('#review .rv-score').innerText(), /^56\s*%?$/);
  assert.match(await page.locator('#review .rv-verdict').innerText(), /Not ready/);
  const areas = page.locator('#review .rv-area');
  assert.equal(await areas.count(), 6);
  assert.deepEqual(await areas.locator('.rv-title').allInnerTexts(), ['The opening', 'Pacing', 'Words on screen', 'Sync', 'Sound and file', 'Brand and craft']);
  const pacing = areas.nth(1);
  assert.equal(await pacing.locator('.rv-bar').getAttribute('aria-label'), 'Pacing: 6 of 8 points');
  assert.match(await pacing.innerText(), /6 of 8/);
  assert.match(await pacing.locator('.rv-line').innerText(), /nothing happens from 4 s|too few arrivals/);
  const sync = areas.nth(3);
  assert.match(await sync.getAttribute('class'), /is-muted/);
  assert.match(await sync.innerText(), /not checked/);
  assert.equal(await sync.locator('.rv-bar').getAttribute('aria-label'), 'Sync: not checked');
});

test('Fix first lists the failures before the warnings, by area, then by time; a command fix says so', async () => {
  const fixes = page.locator('#review .rv-fix');
  assert.deepEqual(await fixes.evaluateAll((els) => els.map((e) => e.dataset.rule)), ['G-LEGIBLE', 'G-EDGE', 'W-LOUDNESS', 'W-DEAD', 'W-PACE']);
  assert.match(await fixes.nth(0).innerText(), /00:01\.00.*text too small/s);
  assert.match(await fixes.nth(1).innerText(), /move it in/);
  assert.match(await fixes.nth(2).innerText(), /one command/);
  assert.doesNotMatch(await fixes.nth(0).innerText(), /one command/);
  assert.match(await page.locator('#review').innerText(), /Not checked[\s\S]*listening/);
  assert.match(await page.locator('#review').innerText(), /Already good[\s\S]*The opening: the 1 check passes/);
});

test('pressing a fix closes the panel and moves the playhead to its instant', async () => {
  await page.locator('#review .rv-fix[data-rule="G-EDGE"]').click();
  assert.equal(await page.locator('#review').isHidden(), true);
  await until(() => window.studio.state().t === 2.5, 'the playhead goes to 2.5 s');
});

test('Escape closes the panel and focus goes back to the Review button; every control is a button the keyboard reaches', async () => {
  await open();
  assert.equal(await page.evaluate(() => document.activeElement?.closest('#review') !== null), true, 'focus moves into the dialog');
  const focusable = await page.locator('#review button').evaluateAll((els) => els.map((e) => e.tabIndex));
  assert.ok(focusable.length === 8 && focusable.every((t) => t >= 0), `${focusable.length} buttons, none out of the tab order`);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#review').isHidden(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'review-btn');
});

test('Refresh reads the two files again; the panel also reads them each time it opens', async () => {
  await open();
  writeReports([row('W-HOOK', 'PASS'), row('W-DEAD', 'PASS')]);
  await page.locator('#review [data-review-refresh]').click();
  await until(() => document.querySelector('#review .rv-score')?.textContent.trim().startsWith('100'), 'the score follows the files');
  assert.equal(await page.locator('#review .rv-fix').count(), 0);
  assert.match(await page.locator('#review').innerText(), /Nothing to fix/);
  await page.keyboard.press('Escape');
  writeReports(RULES);
  await open();
  await until(() => document.querySelector('#review .rv-score')?.textContent.trim().startsWith('56'), 'closing and opening reads them again');
});

test('Run the gate asks the server for a gate run for this format, then reads the score again', async () => {
  const seen = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/check' || u.pathname === '/api/score') seen.push(`${r.method()} ${u.pathname}`); });
  await page.locator('#review [data-review-gate]').click();
  await until(() => !document.querySelector('[data-review-gate]').disabled, 'the gate run ends', null);
  const at = seen.indexOf('POST /api/check');
  assert.ok(at >= 0, `the gate was asked for: ${seen}`);
  assert.ok(seen.indexOf('GET /api/score', at) > at, `the score was read after the gate: ${seen}`);
  assert.equal(await page.locator('#review').isVisible(), true, 'the panel stays open while it runs');
});
