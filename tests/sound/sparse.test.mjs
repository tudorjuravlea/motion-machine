// A film whose only sounds are its cues (no track, no bed) is not driven up to the style's loudness: a few short sounds
// over silence cannot reach -14 LUFS without a limiter flattening them, and a soft thump would come out as loud as a hit.
// The mix is raised until its loudest peak would pass the ceiling by CUES_LIMIT_DB, no further; out/cues.json says where it
// landed (loudness.aim), and W-LOUDNESS and QA-LEVEL take that as the floor. A film with a bed still goes to the target.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, ctxFor, ensureSilentMp4, variant } from '../../fixtures/sound/setup.mjs';
import { CUES_LIMIT_DB, buildSound, measureLoudness } from '../../scripts/sound.mjs';
import { decodePcm } from '../../scripts/beats.mjs';
import { verifyFile } from '../../scripts/lib/export-qa.mjs';
import gPeak from '../../scripts/check/G-PEAK.mjs';
import wLoudness from '../../scripts/check/W-LOUDNESS.mjs';

let dir, mp4, r, file;
const SR = 48000, PATTERNS = join(ROOT, 'patterns');   // the library's own cues: a thump is far softer than a hit
const build = async (name, cues) => {
  const d = await variant(name, { track: null, beats: null, cues, edit: (s) => { s.scenes[0].duration = 10; s.scenes[1].duration = 10; } });
  const picture = await ensureSilentMp4(d, 'picture-sparse-20s', { seconds: 20 });
  mkdirSync(join(d, 'out'), { recursive: true });
  const f = join(d, 'out', 'kit-smoke-cues-16x9.mp4');
  copyFileSync(picture, f);
  return { d, f, r: await buildSound(d, { patterns: PATTERNS }) };
};
before(async () => {
  ({ d: dir, f: mp4, r } = await build('sparse', ['hit', 'pop-in', null, 'tick']));
  file = JSON.parse(readFileSync(join(dir, 'out', 'cues.json'), 'utf8'));
});

test('three short cues over 20 s of silence: a soft one stays as far under a loud one as its recipe says, give or take the limit', async () => {
  const pcm = await decodePcm(join(dir, 'out', 'mix.wav'), { sampleRate: SR });
  const peakAt = (c) => { let p = 0; for (let i = Math.round(c.startS * SR); i < Math.round((c.startS + 0.5) * SR); i++) p = Math.max(p, Math.abs(pcm[i])); return 20 * Math.log10(p); };
  const [hit, pop] = ['hit', 'pop-in'].map((n) => file.cues.find((c) => c.name === n));
  const wanted = hit.peakDb - pop.peakDb, got = peakAt(hit) - peakAt(pop);
  assert.ok(wanted > CUES_LIMIT_DB + 2, `the fixture's cues are ${wanted} dB apart`);
  assert.ok(got >= wanted - CUES_LIMIT_DB - 1, `${got.toFixed(1)} dB apart in the mix, ${wanted.toFixed(1)} in the recipes`);
});

test('the mix is raised only until its loudest peak is CUES_LIMIT_DB over the ceiling, and cues.json says where it landed', async () => {
  const { loudness } = file, last = loudness.attempts.at(-1), first = loudness.attempts[0];
  assert.equal(loudness.stage, 'limiter', JSON.stringify(loudness));
  assert.ok(first.inputTruePeak + last.preGainDb <= last.ceiling + CUES_LIMIT_DB + 0.05, JSON.stringify(last));
  assert.equal(loudness.target, -14);
  assert.ok(loudness.aim < -15, `aim ${loudness.aim}`);
  const shipped = await measureLoudness(mp4);
  assert.ok(Math.abs(shipped.lufs - loudness.aim) <= 1, `MP4 ${shipped.lufs} LUFS`);
  assert.ok(shipped.truePeak <= -1, `MP4 ${shipped.truePeak} dBTP`);
  assert.ok(!r.notes.some((n) => /W-LOUDNESS/.test(n)), r.notes.join('; '));
});

test('G-PEAK, W-LOUDNESS and QA-LEVEL take the quieter film as right; with a track in the story the same file is too quiet', async () => {
  for (const rule of [gPeak, wLoudness]) {
    const g = await rule(await ctxFor(dir));
    assert.equal(g.status, 'PASS', JSON.stringify(g.evidence));
  }
  const level = async () => (await verifyFile(mp4, { dir, phase: 'final', fps: 10 })).checks.find((c) => c.id === 'QA-LEVEL');
  assert.equal((await level()).status, 'PASS', JSON.stringify((await level()).evidence));
  const ctx = await ctxFor(dir);
  const w = await wLoudness({ ...ctx, cache: {}, story: { ...ctx.story, audio: { ...ctx.story.audio, track: 'assets/song.wav' } } });
  assert.equal(w.status, 'WARN', 'the floor is for a film of cues alone');
});

test('a film of cues alone that came out far under where the mix landed still warns', async () => {
  const path = join(dir, 'out', 'cues.json'), kept = readFileSync(path, 'utf8');
  writeFileSync(path, JSON.stringify({ ...file, loudness: { ...file.loudness, aim: file.loudness.aim + 5 } }));
  try { assert.equal((await wLoudness({ ...(await ctxFor(dir)), cache: {} })).status, 'WARN'); } finally { writeFileSync(path, kept); }
});

test('with a bed the mix goes to the target as before', async () => {
  const b = await build('sparse-bed', ['bed', 'hit', 'tick', 'tick']);
  const l = JSON.parse(readFileSync(join(b.d, 'out', 'cues.json'), 'utf8')).loudness;
  assert.equal(l.aim, undefined);
  assert.ok(Math.abs((await measureLoudness(b.f)).lufs + 14) <= 1);
});
