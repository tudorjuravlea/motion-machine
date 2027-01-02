// A beat's own timing as drawn: a repeat rests still, leaving backwards mirrors arriving, and any seek order paints the same.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, serveRoot, openPiece, launchBrowser, framePng } from '../../scripts/lib/browser.mjs';

let server, browser, o, items, scenes;
const open = (story, format = '16x9') => openPiece(join(ROOT, 'tests/kit/media'), { server, browser, format, query: { story } });
before(async () => {
  server = await serveRoot(ROOT); browser = await launchBrowser(); o = await open('own-motion');
  ({ schedule: { items }, scenes } = await o.mm.meta());
});
after(async () => { await o?.close(); await browser?.close(); await server?.close(); });
const item = (scene) => items.find((i) => i.scene === scene && !i.parent), at = (t) => framePng(o.page, t);
const same = async (a, b, why) => assert.ok((await at(a)).equals(await at(b)), why);
const differ = async (a, b, why) => assert.ok(!(await at(a)).equals(await at(b)), why);

test('a repeat moves in each turn, is still in the rests between, and ends on the resting pose', async () => {
  const { start, d, cycle } = item('turns').emphasis, step = cycle.d + cycle.rest, rest = start + d + 0.1;
  for (const k of [0, 1, 2]) {
    await differ(start + k * step + cycle.d * 0.4, rest, `turn ${k} moves`);
    await same(start + k * step + cycle.d * 0.4, start + cycle.d * 0.4, `turn ${k} is the first again`);
    if (k < 2) await same(start + k * step + cycle.d + 0.1, rest, `the rest after turn ${k} is still`);
  }
});
test('leaving backwards starts on the resting picture, mirrors the entry, and ends empty', async () => {
  for (const id of ['back', 'kids']) {
    const it = item(id), sc = scenes.find((s) => s.id === id), x = it.exit;
    await same(x.start, x.start - 0.1, `${id}: nothing jumps as it starts`);
    await same(x.start + x.d * 0.5, it.start + it.d * 0.5, `${id}: half way out is half way in`);
    await same(x.start + x.d + 0.1, sc.start + 0.1, `${id}: gone`);
  }
});
test('speed 2 draws the same movement in half the time', async () => {
  const a = item('plain'), b = item('fast');
  for (const q of [0.25, 0.5, 0.75]) await same(a.start + a.d * q, b.start + b.d * q, `at ${q}`);
});
test('any seek order gives the same picture', async () => {
  const ts = items.flatMap((i) => [i.start + i.d * 0.3, ...(i.emphasis ? [i.emphasis.start + 1] : []), ...(i.exit ? [i.exit.start + i.exit.d * 0.6] : [])]), there = [];
  for (const t of ts) there.push(await at(t));
  for (const i of ts.keys().toArray().reverse()) assert.ok(there[i].equals(await at(ts[i])), `at ${ts[i]}`);
});
test('in a deck an element leaves backwards on its press', async () => {
  const k = await open('own-motion-deck');
  try {
    const { schedule: s } = await k.mm.meta(), it = s.items[0], L = s.pressLengths;
    const half = await framePng(k.page, 1 + (it.exit.d * 0.5) / L[2]), way = await framePng(k.page, (it.d * 0.5) / L[1]);
    assert.ok(half.equals(way), 'half way out is half way in');
    assert.ok((await framePng(k.page, 2)).equals(await framePng(k.page, 0)), 'gone at the rest');
  } finally { await k.close(); }
});
