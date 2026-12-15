// mm export --draft is a quick look and never the file to ship. A draft of the 3 s copy of fixtures/kit-smoke's film
// needs no gate report, writes only out/draft/ (the MP4 stamped DRAFT, and draft.json), and leaves a finished export
// in out/ byte for byte as it was. It refuses the options that are about the final file, and decks. On a machine with
// no graphics card it draws in software and says so, and every check here still holds.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mm, probeVideo, readJson, workCopy } from './cli-helpers.mjs';
import { frameReuse, softwareDrawn } from '../../scripts/lib/browser.mjs';

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

let w;
before(() => {
  w = workCopy('export-draft');
  const file = join(w.film, 'story.json');
  const story = JSON.parse(readFileSync(file, 'utf8'));
  for (const sc of story.scenes) sc.duration = 1.5;
  writeFileSync(file, JSON.stringify(story, null, 2));
});
after(() => w?.cleanup());

test('a draft needs no gate report and writes only out/draft/', () => {
  const r = mm(['export', w.film, '--draft', '--formats', '1x1']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /draft: drawn (on the graphics card|in software)/);
  assert.match(r.stdout, /run mm export without --draft/);
  assert.deepEqual(readdirSync(join(w.film, 'out')).filter((f) => f !== 'studio'), ['draft'], 'no exported file, manifest or read-back beside the draft folder (out/studio is the export lock\'s journal)');
  assert.deepEqual(readdirSync(join(w.film, 'out', 'draft')).sort(), ['draft.json', 'kit-smoke-film-1x1.mp4']);
  const m = readJson(join(w.film, 'out', 'draft', 'draft.json'));
  assert.equal(m.draft, true);
  assert.equal(typeof m.graphicsCard, 'boolean');
  assert.equal(m.graphicsCard, !softwareDrawn(m.drawnBy));
  assert.equal(m.files.length, 1);
  assert.equal(m.files[0].frames, 90);
  assert.equal(m.files[0].drawn + m.files[0].reused, 90);
  const v = probeVideo(m.files[0].file);
  assert.equal(v.comment, 'DRAFT');
  assert.equal(Number(v.nb_read_frames), 90);
});

test('a draft leaves a finished export as it was', () => {
  const full = mm(['export', w.film, '--formats', '1x1', '--force']);
  assert.equal(full.status, 0, full.stderr);
  const kept = ['kit-smoke-film-1x1.mp4', 'export.json', 'export-frames.json'].map((f) => join(w.film, 'out', f));
  const beforeDraft = kept.map(sha);
  const r = mm(['export', w.film, '--draft', '--formats', '1x1']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(kept.map(sha), beforeDraft);
  assert.ok(!readdirSync(join(w.film, 'out', 'draft')).some((f) => f.includes('.partial')), 'no staged file is left');
});

test('a draft refuses what is about the final file, and decks', () => {
  for (const flag of ['--prove', '--alpha', '--gif']) {
    const r = mm(['export', w.film, '--draft', flag]);
    assert.equal(r.status, 2, flag);
    assert.match(r.stderr, new RegExp(`--draft .* cannot be combined with ${flag}`));
  }
  const deck = mm(['export', w.deck, '--draft']);
  assert.equal(deck.status, 2);
  assert.match(deck.stderr, /--draft is for films/);
  assert.ok(!existsSync(join(w.deck, 'out', 'draft')));
});

test('a trusted reuse is never compared; software renderers are told from a card', () => {
  assert.equal(frameReuse().trust, false);
  assert.equal(frameReuse({ trust: true }).trust, true);
  for (const name of ['none', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)']) assert.equal(softwareDrawn(name), true, name);
  for (const name of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro, Unspecified Version)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)']) assert.equal(softwareDrawn(name), false, name);
});
