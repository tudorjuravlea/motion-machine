// The example scenes of examples/library/ pass the gate: all of them in one film per brand, each brand in other formats, so the three together cover the four.
// (Every brand in every format takes three times as long: do that by hand when an example changes.)
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runCheck } from '../../scripts/check.mjs';
import { ROOT, launchBrowser, serveRoot } from '../../scripts/lib/browser.mjs';
import { installStyle, planStyle } from '../../scripts/new.mjs';
import { sequenceEdits } from '../../scripts/studio/library-pick.js';
import { applyEdits } from '../../scripts/studio/ops.js';
import { ctx, entries, film, picturesOf } from '../contracts/lib/examples-film.mjs';

const PRESETS = { 'calm-product': ['16x9'], kinetic: ['9x16'], 'obsidian-premium': ['1x1', '4x5'] };
let browser, server;
const dir = join(ROOT, `.tmp-examples-${process.pid}`);
before(async () => { browser = await launchBrowser(); server = await serveRoot(ROOT); });
after(async () => { await browser?.close(); await server?.close(); rmSync(dir, { recursive: true, force: true }); });

describe('the gate', { concurrency: 3 }, () => { for (const [preset, formats] of Object.entries(PRESETS)) test(`${preset} in ${formats.join(' and ')}`, async () => {
  const piece = join(dir, preset);
  mkdirSync(join(piece, 'assets'), { recursive: true });
  for (const f of ['index.html', 'piece.js', 'piece.css']) cpSync(join(ROOT, 'pieces/demo-film', f), join(piece, f));
  installStyle(piece, planStyle(join(ROOT, 'styles', 'presets', `${preset}.json`)));
  cpSync(join(ROOT, 'patterns/entrances/halftone-cut/demo/assets/bulb.svg'), join(piece, 'assets/mark.svg'));
  let text = film();
  for (const e of entries) text = applyEdits(text, sequenceEdits(e, { story: JSON.parse(text), index: JSON.parse(text).scenes.length - 1, pictures: picturesOf(e) }), ctx).text;
  writeFileSync(join(piece, 'story.json'), text);
  const res = await runCheck(piece, { browser, server, formats });
  assert.deepEqual(res.rules.filter((r) => r.status === 'FAIL').map((r) => `${r.id}: ${r.evidence?.reason}`), []);
}); });
