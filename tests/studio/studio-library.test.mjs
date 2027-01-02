// The library panel in a real browser, on a copy of the demo film: try writes nothing, use is one receipt and one undo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../scripts/lib/browser.mjs';
import { startStudio } from '../../scripts/studio/server.mjs';
import { exampleCopy, openStudio, settledOf, stateOf, undoKey, versionOf, waitMs } from './studio-bench-lib.mjs';

process.env.MM_LIBRARY_DIR = '/nonexistent/mm-library';   // never the person's own
let browser, c, s, p, file, original;
const writes = [], errors = [];
before(async () => {
  browser = await launchBrowser();
  c = exampleCopy('pieces/demo-film', 'studio-library');
  file = join(c.piece, 'story.json');
  const { generator, ...story } = JSON.parse(readFileSync(file, 'utf8'));
  story.scenes[0].beats[1].text = 'Say "hi" <b>now</b> 🎈';
  original = JSON.stringify(story, null, 2) + '\n';
  writeFileSync(file, original);
  s = await startStudio({ piece: c.piece });
  p = await openStudio(browser, s, { watch: writes, errors });
  p.setDefaultTimeout(waitMs(4000));   // a click that cannot land says so soon
});
after(async () => { await browser?.close(); await s?.close(); c?.cleanup(); });

const lib = async (q = p) => (await stateOf(q)).library;
const wait = (fn, arg, q = p) => q.waitForFunction(fn, arg, { timeout: waitMs(15_000) });
const disk = () => readFileSync(file, 'utf8');
const up = (n = 3) => wait((k) => window.studio.state().library.up >= k, n);
/** The film as it was, `path` selected and the library open on it. */
async function at(path) {
  if (await p.locator('#compare').isVisible()) await p.keyboard.press('Escape');
  if ((await lib()).open) await p.click('.lib-title .icon-btn');
  if (disk() !== original) writeFileSync(file, original);
  await settledOf(p, { version: versionOf(original) });
  await p.evaluate((x) => { window.studio.select(null); window.studio.select(x); }, path);
  await p.click('#library-btn');
  await wait(() => document.querySelectorAll('.lib-card').length > 0);
  await p.click('[data-part="entry"]');
  writes.length = 0;
}
const tryIt = async (id) => { await p.click(`.lib-card[data-entry="${id}"] .lib-pick`); await wait((x) => { const st = window.studio.state(); return st.tried && !st.busy && st.library.chosen === x; }, id); };
const shownFx = () => p.evaluate(() => { const w = document.querySelector('#stage iframe').contentWindow; return w.mm.schedule.items.map((i) => i.fx); });
const beats = () => JSON.parse(disk()).scenes[0].beats;

test('the library opens on the element\'s kind, and follows the selection', async () => {
  await at('/scenes/0/beats/0');
  assert.deepEqual([(await lib()).kind, (await lib()).tab], ['heading', 'entry']);
  await p.evaluate(() => window.studio.select('/scenes/0/beats/1'));
  await wait(() => window.studio.state().library.beats[0] === 1);
  await p.evaluate(() => window.studio.select('/scenes/1'));
  await wait(() => window.studio.state().library.tab === 'camera');
});
test('a card plays the person\'s own words, as written, and at most twelve are live after scrolling the whole list', async () => {
  await at('/scenes/0/beats/1');
  await up();
  const words = await p.evaluate(() => [...document.querySelectorAll('.lib-frame.is-up')].slice(0, 3).map((f) => f.contentDocument.body.textContent.replace(/\s+/g, '')));
  for (const w of words) assert.ok(w.includes('<b>now</b>🎈'), w);
  for (let i = 0; i < 12; i++) { await p.evaluate(() => { const l = document.querySelector('.lib-list'); l.scrollTop += 500; }); await p.waitForTimeout(90); }
  await up(1);
  assert.ok((await lib()).frames <= 12);
  assert.equal(disk(), original);
  assert.deepEqual(writes, []);
});
test('Entry, Main and Exit list their own animations', async () => {
  await at('/scenes/0/beats/0');
  const has = (id) => p.locator(`.lib-card[data-entry="${id}"]`).count();
  assert.deepEqual([await has('entrances/rise'), await has('exits/fade-out')], [1, 0]);
  await p.click('[data-part="exit"]');
  assert.deepEqual([await has('entrances/rise'), await has('exits/fade-out')], [0, 1]);
  await p.click('[data-part="main"]');
  assert.equal(await has('emphasis/circumscribe'), 1);
});
test('trying plays in the film and writes nothing; quick tries then Escape bring the film back', async () => {
  await at('/scenes/0/beats/0');
  const was = await shownFx();
  await tryIt('entrances/rise');
  assert.equal((await shownFx())[0], 'entrances/rise');
  assert.ok(await p.locator('.stage-trying').isVisible());
  for (const id of ['entrances/punch', 'entrances/drop', 'entrances/rise', 'entrances/punch', 'entrances/drop']) await p.evaluate((x) => document.querySelector(`.lib-card[data-entry="${x}"] .lib-pick`).click(), id);
  await p.waitForTimeout(150);
  await p.keyboard.press('Escape');
  await settledOf(p, { version: versionOf(original) });
  await wait(() => !window.studio.state().tried && window.studio.state().stageVersion === window.studio.state().version && !window.studio.state().busy);
  assert.deepEqual(await shownFx(), was);
  assert.ok(!(await p.locator('.stage-trying').isVisible()));
  assert.equal(disk(), original);
  assert.deepEqual(writes, []);
  assert.ok((await lib()).open, 'the first Escape keeps the library open');
});
test('Use writes one receipt, in every format, and one undo restores the same bytes', async () => {
  await at('/scenes/0/beats/0');
  await tryIt('entrances/rise');
  await p.click('.lib-set[data-setting="side"] [data-value="left"]');
  await p.click('[data-use]');
  const st = await settledOf(p, { not: versionOf(original) });
  assert.deepEqual([beats()[0].fx, beats()[0].params?.side], ['entrances/rise', 'left']);
  assert.equal(writes.length, 1);
  await wait(() => document.querySelector('.lib-card[data-entry="entrances/rise"] .lib-badge'));
  await p.evaluate(() => document.activeElement?.blur?.());
  await p.keyboard.press(undoKey);
  await settledOf(p, { not: st.version });
  assert.equal(disk(), original);
});
test('a setting shows only where the animation has it; a range is a slider, a short choice is buttons, and reset removes it', async () => {
  await at('/scenes/0/beats/0');
  await tryIt('entrances/rise');
  assert.deepEqual(await p.$$eval('.lib-group', (g) => g.map((x) => x.dataset.group)), ['timing', 'movement', 'physics']);
  assert.equal(await p.locator('[data-setting="d"] input[type=range]').count(), 1);
  assert.equal(await p.locator('[data-setting="side"] .seg-btn').count(), 4);
  await p.fill('#lib-set-d', '70'); await p.press('#lib-set-d', 'Tab');
  await p.click('[data-setting="d"] .reset');
  assert.equal(await p.inputValue('#lib-set-d'), '40');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  assert.equal(beats()[0].params?.d, undefined);
});
test('speed and physics are set on the element, leaving the brand is marked, and one click goes back', async () => {
  await at('/scenes/0/beats/0');
  await tryIt('entrances/rise');
  const mark = p.locator('.lib-offbrand'), stiff = p.locator('[data-setting="own.stiffness"]');
  assert.deepEqual([await mark.isVisible(), await stiff.isVisible()], [false, false]);
  await p.click('[data-setting="own.motion"] [data-value="spring"]');
  assert.deepEqual([await mark.isVisible(), await stiff.isVisible()], [true, true]);
  await p.click('[data-setting="own.motion"] .reset');
  assert.deepEqual([await mark.isVisible(), await stiff.isVisible()], [false, false]);
  await p.click('[data-setting="own.motion"] [data-value="bounce"]');
  await p.fill('[data-setting="own.speed"] .num', '2'); await p.press('[data-setting="own.speed"] .num', 'Tab');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  assert.deepEqual([beats()[0].speed, beats()[0].motion], [2, { bounce: 0.3 }]);
  assert.equal(writes.length, 1);
});
test('an accent can repeat until the element leaves, and an element can leave the way it came', async () => {
  await at('/scenes/0/beats/1');
  await p.click('[data-part="main"]');
  const id = await p.locator('.lib-card[data-state="ok"]').first().getAttribute('data-entry');
  await tryIt(id);
  await p.check('[data-setting="own.until"] input');
  assert.equal(await p.locator('[data-setting="own.repeat"]').isVisible(), false);
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  assert.deepEqual(beats()[1].main, { repeat: 'until-exit' });
  await p.click('[data-part="exit"]');
  await tryIt('reverse');
  const was = versionOf(disk());
  await p.click('[data-use]');
  await settledOf(p, { not: was });
  assert.equal(beats()[1].exit, 'reverse');
});
test('the recommended sound comes with an element that has none, and the tick leaves it out', async () => {
  await at('/scenes/0/beats/0');
  const st = JSON.parse(original); delete st.scenes[0].beats[0].cue;
  const quiet = JSON.stringify(st, null, 2) + '\n';
  for (const on of [true, false]) {
    writeFileSync(file, quiet);
    await settledOf(p, { version: versionOf(quiet) });
    await tryIt('entrances/rise');
    if (!on) await p.uncheck('#lib-sound');
    await p.click('[data-use]');
    await settledOf(p, { not: versionOf(quiet) });
    assert.equal(beats()[0].cue, on ? 'slide' : undefined);
  }
  await p.evaluate(() => 0);
});
test('a pick on several elements is one write, spaced as chosen', async () => {
  await at('/scenes/0/beats/0');
  await p.check('#lib-el-1');
  await tryIt('entrances/rise');
  await p.selectOption('#lib-order', 'forward');
  await p.fill('.lib-order .num', '0.25'); await p.press('.lib-order .num', 'Tab');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  const [a, b] = beats();
  assert.deepEqual([a.fx, b.fx, Math.round((b.at - a.at) * 100) / 100], ['entrances/rise', 'entrances/rise', 0.25]);
  assert.equal(writes.length, 1);
});
test('filters and search narrow the list together, and what the brand does not allow is counted with its reason', async () => {
  await at('/scenes/0/beats/0');
  const n = () => p.locator('.lib-card').count(), all = await n();
  await p.click('[data-keep="f-behaviour"]'); await p.click('[data-word="bounce"]');
  const some = await n();
  assert.ok(some > 0 && some < all);
  await p.click('[data-word="bounce"]');
  await p.fill('.lib-search', 'zzzz');
  assert.equal(await n(), 0);
  await p.fill('.lib-search', '');
  await p.click('[data-part="main"]');
  assert.match(await p.locator('.lib-list').innerText(), /\d+ hidden: the brand does not allow particles/);
});
test('compare plays two to four at the same instant', async () => {
  await at('/scenes/0/beats/0');
  for (const id of ['entrances/rise', 'entrances/punch', 'entrances/drop']) await p.check(`.lib-card[data-entry="${id}"] .lib-cmp`);
  await p.click('[data-compare]');
  await wait(() => Number(document.querySelector('.lib-cmp-stage')?.dataset.at) > 0.2);
  assert.equal(await p.locator('.lib-cmp-stage iframe').count(), 3);
  await p.keyboard.press('Escape');
  assert.ok(!(await p.locator('#compare').isVisible()));
});
test('an open filter closes with Escape or a click elsewhere, before anything else does', async () => {
  await at('/scenes/0/beats/0');
  const open = () => p.locator('.lib-filter[open]').count();
  await p.click('.lib-filter summary');
  assert.equal(await open(), 1);
  await p.keyboard.press('Escape');
  assert.deepEqual([await open(), (await lib()).open], [0, true]);
  await p.click('.lib-filter summary');
  await p.click('.lib-title h2');
  assert.equal(await open(), 0);
});
test('a search with nothing here says where the library has it, and goes there', async () => {
  await at('/scenes/0/beats/0');
  await p.click('[data-part="exit"]');
  await p.fill('.lib-search', 'circumscribe');
  await p.click('.lib-elsewhere [data-go="emphasis/circumscribe"]');
  assert.equal((await lib()).tab, 'main');
  assert.equal(await p.locator('.lib-card[data-entry="emphasis/circumscribe"]').count(), 1);
  await p.fill('.lib-search', '');
});
test('the comparison takes the keys while it is open', async () => {
  await at('/scenes/0/beats/0');
  for (const id of ['entrances/rise', 'entrances/punch']) await p.check(`.lib-card[data-entry="${id}"] .lib-cmp`);
  await p.click('[data-compare]');
  await p.keyboard.press('b');
  assert.ok(await p.locator('#compare').isVisible() && (await lib()).open);
  await p.keyboard.press('Escape');
  assert.ok(!await p.locator('#compare').isVisible() && (await lib()).open);
});
test('a length outside what an animation takes says the range it was held to', async () => {
  await at('/scenes/0/beats/0');
  await tryIt('entrances/rise');
  await p.fill('[data-setting="d"] .num', '99999');
  await p.keyboard.press('Tab');
  assert.match(await p.locator('[data-setting="d"] .lib-held').innerText(), /to \d/);
});
test('once used it says it is in the film; a write that fails puts the film back', async () => {
  await at('/scenes/0/beats/0');
  const was = await shownFx();
  await tryIt('entrances/punch');
  assert.equal(await p.locator('.lib-said').innerText(), 'Not saved yet');
  await p.route(/\/edit\b/, (r) => r.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ code: 'bad-value', reason: 'not today' }) }));
  await p.click('[data-use]');
  await wait(() => !window.studio.state().tried && !window.studio.state().busy);
  await wait((fx) => document.querySelector('#stage iframe').contentWindow.mm?.schedule.items[0].fx === fx, was[0]);
  await p.unroute(/\/edit\b/);
  await tryIt('entrances/punch');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  await wait(() => document.querySelector('.lib-said')?.textContent === 'In the film');
});
test('a film changed on disk while trying: the film on disk shows, the library reads it, nothing is lost', async () => {
  await at('/scenes/0/beats/0');
  await tryIt('entrances/rise');
  const other = original.replace('Written', 'Typed');
  assert.notEqual(other, original);
  writeFileSync(file, other);
  await settledOf(p, { version: versionOf(other) });
  await wait(() => !window.studio.state().tried && document.querySelector('.lib-who').textContent.includes('Typed'));
  assert.equal(disk(), other);
});
test('"To next" writes the cut on the scene that arrives, and the last scene has none', async () => {
  await at('/scenes/0/beats/0');
  await p.click('[data-part="cut"]');
  await tryIt('transitions/iris');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  const { scenes } = JSON.parse(disk());
  assert.deepEqual([scenes[0].cut, scenes[1].cut], [JSON.parse(original).scenes[0].cut, 'transitions/iris']);
  await p.evaluate((n) => window.studio.select(`/scenes/${n}`), scenes.length - 1);
  await wait(() => document.querySelector('[data-part="cut"]').disabled);
});
test('a scene gets its own background, and the brand\'s comes back', async () => {
  await at('/scenes/1');
  await p.click('[data-part="background"]');
  await tryIt('grounds/aurora');
  await p.click('[data-use]');
  await settledOf(p, { not: versionOf(original) });
  assert.equal(JSON.parse(disk()).scenes[1].ground, 'grounds/aurora');
  const was = versionOf(disk());
  await tryIt('ground:brand');
  await p.click('[data-use]');
  await settledOf(p, { not: was });
  assert.equal(JSON.parse(disk()).scenes[1].ground, undefined);
});
test('everything works from the keyboard', async () => {
  await at('/scenes/0/beats/0');
  await p.keyboard.press('Escape');
  assert.equal((await lib()).open, false);
  await p.evaluate(() => document.activeElement?.blur?.());
  await p.keyboard.press('b');
  await wait(() => document.activeElement?.classList.contains('lib-pick'));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
  await wait(() => window.studio.state().tried && !window.studio.state().busy);
  await p.focus('[data-use]'); await p.keyboard.press('Enter');
  await settledOf(p, { not: versionOf(original) });
});
test('with reduced motion a card stands still until it is pointed at; a script-made film can be browsed, not written', async () => {
  const d = exampleCopy('pieces/demo-film', 'studio-library-ro'), t = await startStudio({ piece: d.piece });
  try {
    const q = await openStudio(browser, t, { setup: (x) => x.emulateMedia({ reducedMotion: 'reduce' }) });
    await q.evaluate(() => window.studio.select('/scenes/0/beats/0'));
    await q.click('#library-btn');
    await wait(() => window.studio.state().library.up >= 3, null, q);
    await q.mouse.move(5, 5); await q.evaluate(() => document.activeElement.blur()); await q.waitForTimeout(100);
    const look = () => q.evaluate(() => [...document.querySelectorAll('.lib-frame.is-up')].slice(0, 3).map((f) => f.contentWindow.mm.report().t));
    const a = await look(); await q.waitForTimeout(400);
    assert.deepEqual(await look(), a);
    await q.hover('.lib-card:nth-child(1) .lib-pic'); await q.waitForTimeout(300);
    assert.notDeepEqual(await look(), a);
    await q.click('.lib-card:nth-child(2) .lib-pick');
    await wait(() => window.studio.state().tried, null, q);
    assert.ok(await q.locator('[data-use]').isDisabled());
  } finally { await t.close(); d.cleanup(); }
});
test('nothing failed in the page', () => assert.deepEqual(errors.map(String), []));
