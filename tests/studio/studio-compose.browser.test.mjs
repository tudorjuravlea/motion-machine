// The library's Add and Scenes views in a real browser, on a copy of the demo film: each addition is one receipt and
// one undo, a full scene offers layouts with room, and what is saved comes back in the same and in another film.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launchBrowser } from '../../scripts/lib/browser.mjs';
import { startStudio } from '../../scripts/studio/server.mjs';
import { exampleCopy, openStudio, settledOf, stateOf, undoKey, versionOf, waitMs } from './studio-bench-lib.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const saves = mkdtempSync(join(tmpdir(), 'mm-saves-')), errors = [];
process.env.MM_LIBRARY_DIR = saves;
let browser, c, s, p, file, original;
before(async () => {
  browser = await launchBrowser();
  c = exampleCopy('pieces/demo-film', 'studio-compose');
  file = join(c.piece, 'story.json');
  const { generator, ...story } = JSON.parse(readFileSync(file, 'utf8'));
  original = JSON.stringify(story, null, 2) + '\n';
  writeFileSync(file, original);
  s = await startStudio({ piece: c.piece });
  p = await openStudio(browser, s, { watch: [], errors });
  p.setDefaultTimeout(waitMs(4000));
});
after(async () => { await browser?.close(); await s?.close(); c?.cleanup(); rmSync(saves, { recursive: true, force: true }); });

const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: waitMs(15_000) });
const disk = () => readFileSync(file, 'utf8'), story = () => JSON.parse(disk());
async function open(view, path = '/scenes/0') {
  if ((await stateOf(p)).library.open) await p.click('.lib-title .icon-btn');
  if (disk() !== original) writeFileSync(file, original);
  await settledOf(p, { version: versionOf(original) });
  await p.evaluate((x) => { window.studio.select(null); window.studio.select(x); }, path);
  await p.click('#library-btn');
  await p.click(`[data-view="${view}"]`);
  await wait((v) => window.studio.state().library.view === v, view);
}
const changed = async (from) => { const until = Date.now() + waitMs(10_000); while (disk() === from) { if (Date.now() > until) throw new Error('the film was not written'); await p.waitForTimeout(40); } await settledOf(p, { version: versionOf(disk()) }); };
const undone = async () => { await p.evaluate(() => document.activeElement?.blur()); const was = disk(); await p.keyboard.press(undoKey); await changed(was); assert.equal(disk(), original); };
const offered = () => wait(() => window.studio.state().library.adding.offers.length > 0);

test('words are added where the card says, selected, and one undo takes them out', async () => {
  await open('add');
  await p.fill('[data-field="text"]', 'A line of <b>mine</b>');
  await offered();
  await wait(() => document.querySelector('.lib-card .lib-frame.is-up'));
  await p.waitForTimeout(350);
  assert.ok((await p.evaluate(() => document.querySelector('.lib-frame').contentDocument.body.textContent)).includes('<b>mine</b>'));
  await p.click('.lib-card[data-offer="new"] .lib-pick');
  await p.click('[data-add]');
  await changed(original);
  assert.equal(story().scenes.length, JSON.parse(original).scenes.length + 1);
  assert.equal(story().scenes[1].beats[1].text, 'A line of <b>mine</b>');
  assert.equal((await stateOf(p)).selection?.path ?? (await stateOf(p)).selection, '/scenes/1/beats/1');
  await undone();
});
test('nothing is added while its words are missing, and once added it is in sight', async () => {
  await open('add');
  await p.fill('[data-field="text"]', '  ');
  await p.waitForTimeout(350);
  assert.ok(await p.locator('[data-add]').isDisabled());
  await p.fill('[data-field="text"]', 'In sight');
  await offered();
  await p.click('.lib-card[data-offer="new"] .lib-pick');
  await p.click('[data-add]');
  await changed(original);
  await wait(() => { const d = document.querySelector('#stage iframe')?.contentDocument, e = [...d?.querySelectorAll('[data-fx], [class*="headline"]') ?? []].find((x) => x.textContent.includes('In sight')); return e && Number(d.defaultView.getComputedStyle(e).opacity) > 0.9 && e.getBoundingClientRect().height > 0 && window.studio.state().t > 0; });
  await undone();
});
test('a number waits for its source, and a sample says so', async () => {
  await open('add');
  await p.click('[data-kind="number"]');
  await p.fill('[data-field="value"]', '42');
  await p.waitForTimeout(350);
  assert.ok(await p.locator('[data-add]').isDisabled());
  await p.check('[data-field="sample"]');
  await offered();
  await p.click('[data-add]');
  await changed(original);
  assert.deepEqual([story().facts.at(-1).sample, story().facts.at(-1).label], [true, 'Illustrative']);
  await wait(() => { const s = window.studio.state(); return !s.busy && s.stageVersion === s.version; });
  assert.equal((await stateOf(p)).schedMatch, true, 'the timeline draws it as long as the film plays it');
  await undone();
});
test('a picture from the computer comes in with whose it is', async () => {
  await open('add');
  await p.click('[data-kind="picture"]');
  await p.selectOption('[data-picture]', '+');
  await p.setInputFiles('.lib-licence input[type="file"]', { name: 'My cat.png', mimeType: 'image/png', buffer: PNG });
  assert.ok(await p.locator('[data-bring]').isDisabled());
  await p.selectOption('[data-licence]', 'own');
  await p.click('[data-bring]');
  await offered();
  await p.click('[data-add]');
  await changed(original);
  assert.ok(existsSync(join(c.piece, 'assets/my-cat.png')) && existsSync(join(c.piece, 'assets/my-cat.licence.json')));
  assert.ok(disk().includes('assets/my-cat.png'));
  await undone();
});
test('a scene is copied, removed and made, each with one undo', async () => {
  const n = JSON.parse(original).scenes.length;
  for (const [b, to] of [['copy', n + 1], ['remove', n - 1], ['new', n + 1]]) {
    await open('scenes');
    await p.click(`.lib-section [data-${b}]`);
    await changed(original);
    assert.equal(story().scenes.length, to, b);
    await undone();
  }
});
test('scenes saved under a name go back in, asking for their pictures, in one undo; removing keeps them in the trash', async () => {
  await open('scenes');
  await p.click('.lib-wish summary');
  await p.check(`[data-scene-tick="${JSON.parse(original).scenes[1].id}"]`);
  await p.fill('[data-field="name"]', 'My opening');
  await p.click('[data-save]');
  await wait(() => document.querySelector('[data-saved^="my-opening"]'));
  assert.equal(disk(), original, 'saving does not touch the film');
  await p.click('[data-saved^="my-opening"] .lib-pick');
  await p.click('[data-insert]');
  await changed(original);
  assert.equal(story().scenes.length, JSON.parse(original).scenes.length + 2);
  await wait(() => { const s = window.studio.state(), c = s.model.scenes[1]; return s.t > c.start && s.t < c.end; });   // the film shows what came in
  await undone();
  await open('scenes');
  await p.click('[data-saved^="my-opening"] .lib-pick');
  await p.click('[data-forget]');
  await wait(() => !document.querySelector('[data-saved^="my-opening"]'));
  assert.equal(readdirSync(saves).filter((f) => f.endsWith('.json')).length, 0);
});
test('an animation saved with its settings leads the list, is used like any other, and can be removed', async () => {
  await open('move', '/scenes/0/beats/0');
  await p.click('[data-part="entry"]');
  await p.click('.lib-card[data-entry="entrances/rise"] .lib-pick');
  await p.fill('[data-save-name]', 'My rise');
  await p.click('[data-save]');
  await wait(() => document.querySelector('.lib-card')?.dataset.entry.startsWith('saved:my-rise'));
  await p.click('.lib-card[data-entry^="saved:"] .lib-pick');
  await p.click('[data-use]');
  await changed(original);
  assert.equal(story().scenes[0].beats[0].fx, 'entrances/rise');
  await undone();
  if (!await p.locator('[data-forget]').isVisible()) await p.click('.lib-card[data-entry^="saved:"] .lib-pick');
  await p.click('[data-forget]');
  await wait(() => !document.querySelector('.lib-card[data-entry^="saved:"]'));
});
test('asking for a new animation leaves a comment that names the element, and nothing threw', async () => {
  await open('move', '/scenes/0/beats/0');
  await p.click('.lib-wish summary');
  await p.fill('.lib-wish textarea', 'grow like a balloon');
  await p.click('[data-wish]');
  await p.waitForFunction(() => !document.querySelector('.lib-wish').open);
  assert.match(JSON.parse(readFileSync(join(c.piece, '.versions/comments.json'), 'utf8')).comments[0].text, /New animation wanted \(entry\) for ".+" in scene .+: grow like a balloon/);
  assert.equal(disk(), original);
  assert.deepEqual(errors, []);
});

test('a timeline bar draws its entry, main and exit, and names them with their lengths', async () => {
  const st = JSON.parse(original), text = JSON.stringify((Object.assign(st.scenes[0].beats[0], { params: {}, emphasis: 'emphasis/cradle', exit: 'exits/smoke', out: 3 }), st), null, 2) + '\n';
  writeFileSync(file, text);
  await settledOf(p, { version: versionOf(text) });
  const bar = p.locator('[data-clip]').first();
  for (const part of ['enter', 'emphasis', 'exit']) assert.ok((await bar.locator(`.cseg-${part}`).count()) > 0, part);
  assert.match(await bar.getAttribute('title'), /entry .*main cradle \d\.\d\d s.*exit smoke \d\.\d\d s/);
});
test('in a low window the open animation keeps its name in sight, and a row of cards above it', async () => {
  const was = p.viewportSize();
  await p.setViewportSize({ width: 1100, height: 760 });
  await open('move', '/scenes/0/beats/0');
  await p.click('[data-part="entry"]');
  await p.click('.lib-card[data-entry="entrances/rise"] .lib-pick');
  const at = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), d = r('.lib-dhead h3'); return { cards: r('.lib-list').height, over: document.elementFromPoint(d.left + 4, d.top + d.height / 2)?.closest('.lib-dhead') != null, foot: r('.lib-acts').bottom - r('#library').bottom }; });
  await p.setViewportSize(was);
  assert.ok(at.over, 'the name is covered'); assert.ok(at.cards >= 90, `cards ${at.cards}px`); assert.ok(at.foot <= 1, `buttons ${at.foot}px below the panel`);
});
