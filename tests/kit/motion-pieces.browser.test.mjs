// Small motion pieces in Chromium, on one story (tests/kit/media/motion-pieces.json): entrances/punch with a
// larger start scale and a blur that clears, emphasis/underline (a stroke under the text, deterministic, nothing
// at rest) and the marks of layouts/list-reveal (drawn as the item arrives, whole at rest).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, serveRoot, openPiece, launchBrowser } from '../../scripts/lib/browser.mjs';

const PAGE = join(ROOT, 'tests/kit/media');
let server, browser, o, scenes;
before(async () => {
  server = await serveRoot(ROOT); browser = await launchBrowser();
  o = await openPiece(PAGE, { server, browser, format: '9x16', query: { story: 'motion-pieces', preset: 'editorial' } });
  scenes = Object.fromEntries((await o.mm.meta()).scenes.map((s) => [s.id, s]));
});
after(async () => { await o?.close(); await browser?.close(); await server?.close(); });

const slot = (id, name) => `[data-scene="${id}"] [data-slot="${name}"]`;
const read = (sel, fn) => o.page.evaluate(([s, f]) => { const el = document.querySelector(s); return new Function('el', `return (${f})(el)`)(el); }, [sel, fn.toString()]);
const at = async (id, dt) => { await o.mm.seek(scenes[id].start + dt); };

test('entrances/punch: from 1.5 starts large and blurred, the blur clears with the scale, and at rest neither is written; blur 0 never writes a filter', async () => {
  await at('punch', 0.3);
  const first = await read(slot('punch', 'headline'), (el) => ({ f: el.style.filter, s: el.style.scale }));
  assert.match(first.f, /blur\(/, 'blurred at the start');
  assert.ok(Number(first.s) > 1.2 && Number(first.s) <= 1.5, `starts large (${first.s})`);
  const blurAt = async (dt) => { await at('punch', dt); return Number(/blur\(([\d.]+)px/.exec(await read(slot('punch', 'headline'), (el) => el.style.filter))?.[1] ?? 0); };
  const early = await blurAt(0.32), later = await blurAt(0.4);
  assert.ok(early > later, `it clears (${early} then ${later})`);
  await at('punch', 2.5);
  assert.deepEqual(await read(slot('punch', 'headline'), (el) => ({ f: el.style.filter, s: el.style.scale })), { f: '', s: 'none' }, 'no filter and no scale at rest');
  await at('plain-punch', 0.32);
  assert.equal(await read(slot('plain-punch', 'headline'), (el) => el.style.filter), '', 'no blur param, no filter');
});

const strokes = () => o.page.evaluate(() => [...document.querySelectorAll('.mm-underline path')].map((p) => p.getAttribute('d')));
const box = (sel) => o.page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { b: r.bottom, l: r.left, r: r.right }; }, sel);

test('emphasis/underline: a stroke under each line of the text, drawing itself, the same in any seek order, gone at rest', async () => {
  const items = (await o.mm.meta()).schedule.items;
  const it = items.find((x) => !x.parent && x.scene === 'straight' && x.emphasis).emphasis;
  await o.mm.seek(it.start + it.d * 0.05);
  assert.equal((await strokes()).length >= 1, true, 'a stroke exists while it is written');
  const dashAt = (q) => o.mm.seek(it.start + it.d * q).then(() => o.page.evaluate(() => [...document.querySelectorAll('.mm-underline path')].map((p) => Number(p.style.strokeDashoffset))));
  const a = await dashAt(0.03), b = await dashAt(0.5), a2 = await dashAt(0.03);
  assert.deepEqual(a, a2, 'seeking back draws the same frame');
  assert.ok(a.every((v, i) => v > b[i]) && b.every((v) => v === 0), `it draws itself (${a} then ${b})`);
  await o.mm.seek(it.start + it.d * 0.5);
  const text = await box(slot('straight', 'headline')), svgBox = await o.page.evaluate(() => { const r = document.querySelector('.mm-underline').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; });
  assert.ok(svgBox.l <= text.l + 2 && svgBox.r >= text.r - 2, 'the stroke spans the text');
  const colour = await o.page.evaluate(() => [getComputedStyle(document.querySelector('.mm-underline path')).stroke, getComputedStyle(document.documentElement).getPropertyValue('--mm-color-accent').trim()]);
  assert.ok(colour[0].startsWith('rgb'), 'a stroke colour is set (the accent role through a variable)');
  await o.mm.seek(scenes.straight.end - 0.05);
  assert.equal((await strokes()).length, 0, 'at rest the slot holds no stroke');
});

test('emphasis/underline: wobble 0 is straight, a wobbly one strays, and the wobble is seeded from the text (the same twice)', async () => {
  const sy = (d) => [...d.matchAll(/L ([\d.]+) ([\d.]+)/g)].map((m) => Number(m[2]));
  const pathAt = async (id) => {
    const it = (await o.mm.meta()).schedule.items.find((x) => !x.parent && x.scene === id && x.emphasis).emphasis;
    await o.mm.seek(it.start + it.d * 0.5);
    return (await strokes())[0];
  };
  const straight = sy(await pathAt('straight')), wob = sy(await pathAt('wobbly')), wob2 = sy(await pathAt('wobbly'));
  assert.equal(new Set(straight).size, 1, `wobble 0: every point at one height (${straight})`);
  assert.ok(Math.max(...wob) - Math.min(...wob) > 1, 'wobble 1 strays');
  assert.deepEqual(wob, wob2);
});

const marks = () => o.page.evaluate(() => [...document.querySelectorAll('[data-scene="marks"] [data-slot^="item-"]')].map((el) => {
  const m = el.querySelector(':scope > .mm-mark');
  return { kind: m ? [...m.classList].find((c) => c.startsWith('mm-mark--')) : null, dash: m ? Number(m.querySelector('path').style.strokeDashoffset || 0) : null, stroke: m ? getComputedStyle(m.querySelector('path')).stroke : null,
    square: getComputedStyle(el, '::before').display, text: el.textContent };
}));

test('list-reveal marks: a tick and a cross are drawn as the item arrives and whole at rest; an item with no mark keeps its square', async () => {
  await at('marks', 0.62);
  const mid = (await marks())[0];
  assert.equal(mid.kind, 'mm-mark--tick'); assert.ok(mid.dash > 0 && mid.dash < 1, `mid-draw (${mid.dash})`);
  await at('marks', 3.5);
  const rest = await marks();
  assert.deepEqual(rest.slice(0, 3).map((m) => m.kind), ['mm-mark--tick', 'mm-mark--cross', null]);
  assert.ok(rest.slice(0, 2).every((m) => m.dash === 0 && m.square === 'none'), 'whole, and no square beside them');
  assert.notEqual(rest[2].square, 'none', 'the plain item keeps its square');
  assert.notEqual(rest[0].stroke, rest[1].stroke, 'a tick and a cross are in different roles');
  assert.equal(rest[0].text, 'A story', 'the mark adds no text');
  await at('marks', 0.62);
  assert.equal((await marks())[0].dash, mid.dash, 'a seek back draws the same frame');
});
