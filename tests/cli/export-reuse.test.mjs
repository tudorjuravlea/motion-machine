// Frame reuse is proved, not trusted (SPEC §8). The 3 s copy of fixtures/kit-smoke's film is exported as it is by
// default, where a frame the page says is unchanged is not photographed again, and with --redraw, where every frame
// is. The frames (SHA-256 of each PNG), the encoded streams and the MP4's bytes must be the same, and out/export.json
// says how many frames were drawn and how many reused.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, workCopy } from './cli-helpers.mjs';

const EXPORT = join(ROOT, 'scripts', 'export.mjs');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const live = new Set();
const streamHash = (file) => spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0', '-f', 'streamhash', '-hash', 'sha256', '-'], { encoding: 'utf8' }).stdout.trim();

let w;
before(() => {
  w = workCopy('export-reuse');
  const file = join(w.film, 'story.json');
  const story = JSON.parse(readFileSync(file, 'utf8'));
  for (const sc of story.scenes) sc.duration = 1.5;
  writeFileSync(file, JSON.stringify(story, null, 2));
});
after(() => {
  for (const c of live) { try { process.kill(c.pid, 'SIGKILL'); } catch { /* gone */ } }
  w?.cleanup();
});

async function exportWith(args) {
  const hashFile = join(w.dir, `hashes-${Math.random().toString(36).slice(2)}.json`);
  const child = spawn(process.execPath, [EXPORT, w.film, '--fps', '30', '--formats', '1x1', '--force', ...args], { env: { ...process.env, MM_EXPORT_HASHES: hashFile }, stdio: ['ignore', 'pipe', 'pipe'] });
  live.add(child);
  let out = '';
  child.stdout.on('data', (c) => { out += c; });
  child.stderr.on('data', (c) => { out += c; });
  const kill = setTimeout(() => child.kill('SIGKILL'), 170_000);
  const status = await new Promise((r) => child.on('close', r));
  clearTimeout(kill); live.delete(child);
  assert.equal(status, 0, out);
  const hashes = readJson(hashFile)['1x1'];
  rmSync(hashFile);
  const mp4 = join(w.film, 'out', 'kit-smoke-film-1x1.mp4');
  return { hashes, mp4: sha(readFileSync(mp4)), streams: streamHash(mp4), file: readJson(join(w.film, 'out', 'export.json')).files[0], out };
}

test('the default export and --redraw give the same frames, streams and MP4; the default photographs fewer', async () => {
  const kept = await exportWith(['--workers', '2']);
  const all = await exportWith(['--workers', '2', '--redraw']);
  assert.equal(kept.hashes.length, 90, '3 s at 30 fps');
  assert.deepEqual(kept.hashes, all.hashes);
  assert.equal(kept.streams, all.streams);
  assert.equal(kept.mp4, all.mp4);
  assert.equal(kept.file.drawn + kept.file.reused, 90);
  assert.ok(kept.file.reused >= 10, `some frames are holds: ${kept.file.reused} reused`);
  assert.deepEqual([all.file.drawn, all.file.reused], [90, 0]);
  assert.match(kept.out, new RegExp(`${kept.file.drawn} drawn, ${kept.file.reused} reused`));
});
