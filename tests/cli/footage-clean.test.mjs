// `mm footage clean` (scripts/footage-clean.mjs, scripts/lib/footage-clean.mjs). The chain is checked without ffmpeg (order, values, presets, the
// denoise limit, --plan). With ffmpeg, on a quiet voice-like sound made here in a temp folder: the result is within 1 LU of the target, its true
// peak is under the ceiling, its length is unchanged, a video's picture is byte-identical (stream copy), and the warm cast is read from five frames.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TARGET_LUFS, TRUE_PEAK_MAX } from '../../scripts/check/_loudness.mjs';
import { main as clean } from '../../scripts/footage-clean.mjs';
import { CAST_MILD, CAST_STRONG, castOf, cleanChain, denoiseOf } from '../../scripts/lib/footage-clean.mjs';
import { measureLoudness } from '../../scripts/sound.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'mm-footage-clean-'));
after(() => rmSync(TMP, { recursive: true, force: true }));
const ff = (args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
const md5 = (file) => spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-'], { encoding: 'utf8' }).stdout.trim();
const seconds = (file) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout);
async function run(args) {
  const out = [], err = [];
  const code = await clean(args, { out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}
const CEIL = -1.5;
const steps = (o = {}) => cleanChain({ targetLufs: -14, ceilingDb: CEIL, gainDb: 6, ...o });

test('the voice chain is in order and carries the values asked for', () => {
  const c = steps();
  assert.deepEqual(c.map((s) => s.filter.split('=')[0]), ['highpass', 'equalizer', 'equalizer', 'deesser', 'acompressor', 'volume', 'aresample']);
  assert.equal(c[0].filter, 'highpass=f=80');
  assert.equal(c[1].filter, 'equalizer=f=300:t=q:w=1:g=-2');
  assert.equal(c[2].filter, 'equalizer=f=2500:t=q:w=1:g=2.5');
  assert.match(c[4].filter, /ratio=2\.5:attack=10:release=150/);
  assert.equal(c[5].filter, 'volume=6dB');
  assert.match(c[6].filter, new RegExp(`alimiter=limit=${(10 ** (CEIL / 20)).toFixed(5)}:`));
  assert.ok(!/dynaudnorm|loudnorm/.test(c.map((s) => s.filter).join(',')), 'no moving loudness filter');
});

test('denoise sits after the high-pass and only when asked; the far preset has its own values and 12 dB', () => {
  assert.equal(steps().some((s) => /afftdn/.test(s.filter)), false);
  const c = steps({ denoise: 9 });
  assert.match(c[1].filter, /^afftdn=nr=9:/);
  assert.equal(c[0].filter, 'highpass=f=80');
  const far = steps({ preset: 'far', denoise: denoiseOf('far', null) });
  assert.deepEqual(far.map((s) => s.filter.split('=')[0]), ['highpass', 'afftdn', 'equalizer', 'equalizer', 'highshelf', 'deesser', 'acompressor', 'volume', 'aresample']);
  assert.match(far[1].filter, /^afftdn=nr=12:/);
  assert.equal(far[2].filter, 'equalizer=f=320:t=q:w=1:g=-3');
  assert.equal(far[3].filter, 'equalizer=f=2600:t=q:w=1:g=4');
  assert.equal(far[4].filter, 'highshelf=f=6000:g=4');
  assert.equal(denoiseOf('voice', null), 0);
  assert.equal(denoiseOf('voice', 18), 18);
  assert.throws(() => denoiseOf('voice', 19), /watery/);
  assert.throws(() => denoiseOf('far', -1), /number of dB/);
});

test('the warm cast: over 35 strong, 20 to 35 mild, under 20 none', () => {
  assert.equal(CAST_MILD, 20); assert.equal(CAST_STRONG, 35);
  assert.equal(castOf([[200, 120, 100], [210, 130, 110]]).level, 'strong');
  assert.equal(castOf([[125, 120, 100]]).level, 'mild');
  assert.equal(castOf([[140, 120, 120]]).level, 'mild');            // exactly 20
  assert.equal(castOf([[119, 120, 100]]).level, 'none');
  assert.deepEqual(castOf([[100, 100, 100], [140, 100, 80]]), { red: 120, blue: 90, diff: 30, level: 'mild' });
});

test('--plan prints the steps and the filter and writes nothing; bad options exit 2 in plain words', async () => {
  const r = await run(['nope.mp4', '--plan', '--preset', 'far']);
  assert.equal(r.code, 0);
  assert.match(r.out, /far preset/);
  assert.match(r.out, /\nfilter: highpass=f=80,afftdn=nr=12:/);
  assert.match(r.out, new RegExp(`reach ${TARGET_LUFS} LUFS`));
  const bad = await run(['x.wav', '--denoise', '20']);
  assert.equal(bad.code, 2);
  assert.match(bad.err, /watery/);
  assert.equal((await run(['x.wav', '--preset', 'loud'])).code, 2);
  assert.equal((await run([join(TMP, 'missing.wav')])).code, 2);
  assert.equal((await run(['x.mp4', '--cast', '--plan'])).code, 2);
});

let wav, mp4, tint;
before(() => {
  // a quiet voice-like sound: pink noise under a slow, irregular swell, plus a low hum to take out
  wav = join(TMP, 'voice.wav'); mp4 = join(TMP, 'talk.mp4'); tint = join(TMP, 'warm.mp4');
  ff(['-f', 'lavfi', '-i', "anoisesrc=d=12:c=pink:r=48000:a=0.04:seed=3,volume='0.3+0.7*abs(sin(2*PI*1.3*t))*abs(sin(2*PI*0.37*t))':eval=frame", '-f', 'lavfi', '-i', 'sine=f=50:d=12:r=48000', '-filter_complex', '[1:a]volume=0.01[h];[0:a][h]amix=inputs=2:duration=first:normalize=0', '-c:a', 'pcm_s16le', wav]);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=160x90:r=10:d=12', '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', mp4]);
  ff(['-f', 'lavfi', '-i', 'color=c=0xd08040:s=160x90:r=10:d=12', '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', tint]);
});

test('an audio file comes out at the target, under the peak ceiling, the same length', async () => {
  const before = await measureLoudness(wav), dest = join(TMP, 'voice-clean.wav');
  assert.ok(before.lufs < TARGET_LUFS - 15, `the source is quiet: ${before.lufs}`);
  const r = await run([wav, '--out', dest]);
  assert.equal(r.code, 0, r.err);
  const after = await measureLoudness(dest);
  assert.ok(Math.abs(after.lufs - TARGET_LUFS) <= 1, `${after.lufs} LUFS`);
  assert.ok(after.truePeak <= TRUE_PEAK_MAX, `${after.truePeak} dBTP`);
  assert.ok(Math.abs(seconds(dest) - seconds(wav)) < 0.01, `${seconds(dest)} s against ${seconds(wav)} s`);
  assert.match(r.out, /before: -?\d+(\.\d)? LUFS, true peak/);
  assert.match(r.out, /after: +-?\d+(\.\d)? LUFS, true peak/);
});

test('a video keeps its picture byte for byte and gets the same sound treatment; the far preset runs too', async () => {
  for (const [preset, name] of [['voice', 'talk-clean.mp4'], ['far', 'talk-far.mp4']]) {
    const dest = join(TMP, name), r = await run([mp4, '--preset', preset, '--out', dest]);
    assert.equal(r.code, 0, r.err);
    assert.equal(md5(dest), md5(mp4), 'the picture stream is copied');
    const after = await measureLoudness(dest);
    assert.ok(Math.abs(after.lufs - TARGET_LUFS) <= 1 && after.truePeak <= TRUE_PEAK_MAX, `${preset}: ${after.lufs} LUFS, ${after.truePeak} dBTP`);
    assert.ok(Math.abs(seconds(dest) - seconds(mp4)) < 0.05);
  }
  assert.equal(existsSync(join(TMP, 'talk-clean.mp4')), true);
});

test('--cast reads the warm cast of a picture and writes nothing', async () => {
  const warm = await run([tint, '--cast']);
  assert.equal(warm.code, 0, warm.err);
  assert.match(warm.out, /warm cast strong/);
  assert.match(warm.out, /mm media grade/);
  const plain = await run([mp4, '--cast']);
  assert.match(plain.out, /warm cast none/);
  assert.equal(existsSync(join(TMP, 'warm-clean.mp4')), false);
});
