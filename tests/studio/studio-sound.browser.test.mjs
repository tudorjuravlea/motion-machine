// The studio plays the film's sound: the button is off with no mix, the mix plays with the film and stops with it,
// a scrub is silent, M and the button mute, and a mix older than the story says so.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../scripts/lib/browser.mjs';
import { startStudio } from '../../scripts/studio/server.mjs';
import { follow } from '../../scripts/studio/ui/sound.js';
import { workCopy } from '../cli/cli-helpers.mjs';
import { openStudio, waitMs } from './studio-bench-lib.mjs';

let browser, w, s, page;
function wav(seconds, rate = 8000) {
  const n = seconds * rate, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(3000 * Math.sin(i / 3)), 44 + i * 2);
  return b;
}
const state = () => page.evaluate(() => ({ ...window.studio.state().sound, t: window.studio.state().t, playing: window.studio.state().playing }));
const until = (fn, what) => page.waitForFunction(fn, null, { timeout: waitMs(15_000) }).catch(() => assert.fail(`timed out: ${what}`));

before(async () => {
  browser = await launchBrowser();
  w = workCopy('studio-sound-page');
  s = await startStudio({ piece: w.film });
});
after(async () => { await browser?.close(); await s?.close(); w?.cleanup(); });

test('the sound sits still, starts with plain playback, is put right when it drifts and ends with the mix', () => {
  const base = { on: true, rate: 1, t: 2, at: 2.02, paused: false, length: 10 };
  assert.deepEqual(follow(base), { play: true, seek: null });
  assert.deepEqual(follow({ ...base, at: 2.5 }), { play: true, seek: 2 });
  assert.deepEqual(follow({ ...base, paused: true }), { play: true, seek: 2 });
  for (const off of [{ rate: 0 }, { rate: 2 }, { rate: -1 }, { on: false }, { t: 10 }]) assert.deepEqual(follow({ ...base, ...off }), { play: false, seek: null });
});

test('with no mix the button is off and says how to make one', async () => {
  page = await openStudio(browser, s);
  const b = page.locator('#sound-btn');
  assert.equal(await b.isDisabled(), true);
  assert.match(await b.getAttribute('title'), /No sound has been made/);
  await page.context().close();
});

test('the mix plays with the film, stops with it, stays silent on a scrub, and M mutes it', async () => {
  mkdirSync(join(w.film, 'out'), { recursive: true });
  writeFileSync(join(w.film, 'out', 'mix.wav'), wav(20));
  page = await openStudio(browser, s);
  assert.equal((await state()).stale, false);
  await page.locator('#play').click();
  await until(() => { const x = window.studio.state(); return x.playing && !x.sound.paused && x.sound.at > 0.4; }, 'the sound plays');
  const a = await state();
  assert.ok(Math.abs(a.at - a.t) < 0.3, `sound at ${a.at}, picture at ${a.t}`);
  await page.locator('#play').click();
  await until(() => window.studio.state().sound.paused, 'the sound stops');
  await page.evaluate(() => window.studio.seek(1));
  assert.equal((await state()).paused, true);
  await page.keyboard.press('m');
  assert.equal(await page.locator('#sound-btn').getAttribute('aria-pressed'), 'false');
  await page.locator('#play').click();
  await until(() => window.studio.state().t > 1.3, 'the film plays on');
  assert.equal((await state()).paused, true);
  await page.locator('#play').click();
  await page.keyboard.press('m');
});

test('a mix older than the story still plays and says it is old', async () => {
  utimesSync(join(w.film, 'out', 'mix.wav'), new Date(1e12), new Date(1e12));
  await page.reload();
  await until(() => window.studio?.ready, 'the page is back');
  assert.equal((await state()).stale, true);
  assert.match(await page.locator('#sound-btn').getAttribute('title'), /older than your last edit/);
});
