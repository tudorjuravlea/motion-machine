// Gentle music without a beat: as long as asked, the same for the same seed, no beat in it, soft, and it ends at home.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { composeGentle, renderGentle } from '../../scripts/lib/gentle-music.mjs';
import { kicksOf, pulseOf } from '../../scripts/lib/beat-kick.mjs';
import { SAMPLE_RATE, decodePcm } from '../../scripts/beats.mjs';
import { main } from '../../scripts/music.mjs';

test('the notes: one major key, never a long wait, and home at the end', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const notes = composeGentle(40, seed), home = notes.filter((n) => n.t >= 35 - 1e-9), root = Math.min(...home.map((n) => n.midi)) % 12;
    for (const n of notes) assert.ok([0, 2, 4, 5, 7, 9, 11].includes((n.midi - root + 120) % 12), `seed ${seed}: ${n.midi} is outside the key`);
    const waits = notes.slice(1).map((n, i) => n.t - notes[i].t);
    assert.ok(Math.max(...waits) < 4, `seed ${seed}: a wait of ${Math.max(...waits)} s`);
    assert.ok(notes.every((n) => n.t >= 0 && n.holdS > 0));
  }
  assert.notDeepEqual(composeGentle(40, 1), composeGentle(40, 2));
});

test('the file: its length, no beat, no clipping, silent at the end, and its licence beside it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-music-'));
  try {
    const file = join(dir, 'gentle.wav'), said = [];
    assert.equal(await main(['--to', '30', '--out', file], { out: (l) => said.push(l) }), 0);
    assert.ok(existsSync(join(dir, 'gentle.licence.json')));
    const pcm = await decodePcm(file);
    assert.ok(Math.abs(pcm.length / SAMPLE_RATE - 30) < 0.01);
    assert.equal(pulseOf(kicksOf(pcm, SAMPLE_RATE), 30).has, false);
    const [l] = renderGentle(12, { seed: 3, sr: 24000 }), [again] = renderGentle(12, { seed: 3, sr: 24000 });
    assert.deepEqual(l, again);
    assert.ok(l.every((v) => Math.abs(v) <= 0.33) && Math.abs(l.at(-1)) < 1e-3);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('it says what is wrong with its flags', async () => {
  for (const args of [[], ['--to', '30'], ['--to', '2', '--out', 'a.wav'], ['--to', '30', '--out', 'a.mp3'], ['--to', '30', '--out', 'a.wav', '--seed', 'x']]) assert.equal(await main(args, { err() {} }), 2);
});
