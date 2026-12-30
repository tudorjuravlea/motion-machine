// The information pictures beside a speaker, the explainer figures and the drawn cuts in a real page, on their own demo
// stories: every frame is the same drawn in any order, nothing warns, words stay inside their figure, and a cut leaves
// nothing behind it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { ROOT, serveRoot, openPiece, launchBrowser, framePng } from '../../scripts/lib/browser.mjs';
import { composeToFile } from '../../scripts/compose.mjs';
import { newPiece } from '../../scripts/new.mjs';

const OUT = join(ROOT, 'out', 'talk-info-test');
const FIGURES = ['layouts/talking-info', ...'story-rail stake-ring step-stack guess objection what-if drop-off vessel journey drop-bins outgrow'.split(' ').map((n) => `data/${n}`), 'text/shout', 'text/poster-lines', 'text/work-out', 'entrances/shape-morph', 'entrances/loupe', 'emphasis/select-box'];
const CUTS = 'dive page-curl fold-away strips liquid tiles panels blink'.split(' ').map((n) => `transitions/${n}`);
let server, browser, style;

before(async () => {
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
  style = join(OUT, 'paper.style.json'); composeToFile({ brand: 'paper', motion: 'calm', out: style });
  server = await serveRoot(ROOT); browser = await launchBrowser();
});
after(async () => { await browser?.close(); await server?.close(); rmSync(OUT, { recursive: true, force: true }); });

async function open(id, format) {
  const dir = join(OUT, `${id.replace('/', '-')}-${format}`), demo = join(ROOT, 'patterns', id, 'demo');
  newPiece({ kind: 'film', style, dir }); cpSync(join(demo, 'story.json'), join(dir, 'story.json'));
  if (existsSync(join(demo, 'assets'))) cpSync(join(demo, 'assets'), join(dir, 'assets'), { recursive: true });
  return openPiece(dir, { format, server, browser });
}
const same = async (o, times) => {
  const there = []; for (const t of times) there.push(await framePng(o.page, t));
  assert.ok(times.every(Number.isFinite) && new Set(there.map((b) => b.toString('base64'))).size > 1, 'the moments drawn are all the same picture');
  for (const i of [...times.keys()].reverse()) assert.ok((await framePng(o.page, times[i])).equals(there[i]), `the frame at ${times[i]} s depends on what was drawn before it`);
};

for (const [n, id] of FIGURES.entries()) test(`${id}: the same frames in any order, no warning, words inside`, async () => {
  const o = await open(id, n % 2 ? '16x9' : '9x16'), T = (await o.mm.meta()).schedule.duration;
  await same(o, [0.02, 0.23, 0.51, 0.77].map((k) => Math.round(k * T * 30) / 30));
  await o.mm.seek(T - 0.05);
  const out = await o.page.evaluate(() => [...document.querySelectorAll('.fig__text, .mm-workout__tail, .mm-poster')].filter((e) => e.getClientRects().length && getComputedStyle(e.closest('[data-scene]')).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).filter((r) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).length);
  assert.equal(out, 0, 'words run off the frame');
  assert.ok(await o.page.evaluate(() => document.querySelector('[data-scene]:last-of-type').textContent.trim().length > 0 || document.querySelector('.mm-loupe')), 'the last scene is empty');
  // the demo clip is shorter than the demo: that its last frame holds is said, and is no fault of the pattern
  assert.deepEqual((await o.page.evaluate(() => window.mm.warnings ?? [])).filter((w) => !/its last frame holds/.test(w)), []);
  await o.close();
});

for (const id of CUTS) test(`${id}: both scenes meet, any order, and nothing is left when it is over`, async () => {
  const o = await open(id, '9x16'), { schedule } = await o.mm.meta(), s = schedule.scenes[1], len = s.cut.d, at = [0.25, 0.5, 0.75].map((k) => s.start + k * len);
  await same(o, at);
  const mid = await o.page.evaluate(() => document.querySelectorAll('[data-mm-overlay]').length + [...document.querySelectorAll('[data-scene]')].filter((e) => e.style.clipPath || e.style.transform).length);
  assert.ok(mid > 0, 'the cut draws nothing');
  await o.mm.seek(s.start + 1.6);
  assert.deepEqual(await o.page.evaluate(() => [...document.querySelectorAll('.mm-cut')].length + [...document.querySelectorAll('[data-scene]')].filter((e) => e.style.clipPath).length), 0);
  await o.close();
});

test('words that fade in with their shape bring no coat of their own', async () => {
  const o = await open('data/step-stack', '9x16'); await o.mm.seek(0.35);
  const bg = await o.page.evaluate(() => [...document.querySelectorAll('.fig-t-accentInk')].filter((e) => e.style.opacity).map((e) => getComputedStyle(e).backgroundColor));
  assert.ok(bg.length && bg.every((c) => c === 'rgba(0, 0, 0, 0)'), bg.join());
  await o.close();
});
