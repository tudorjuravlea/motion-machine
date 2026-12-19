// `mm footage sync` (scripts/footage-sync.mjs, scripts/lib/footage-sync.mjs) on synthetic sound made here, in a temp folder: bursts of noise at irregular
// times (speech-like). A copy with a known offset (+1.337 s and -0.42 s) with independent noise on it is found within 2 ms; a copy with a known clock
// drift (30 ms a minute) reports the drift within 20 %; two unrelated sounds are not trusted and nothing is written; an 8 s take still works. Through
// the command: the picture is copied, the audio is laid under it at the offset (and stretched in tempo for drift), and the written file lines up with
// the original sound of the video.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main as sync } from '../../scripts/footage-sync.mjs';
import { decodeAudio } from '../../scripts/lib/footage-audio.mjs';
import { layPlan, spansOf, syncSignals, whyNotTrusted } from '../../scripts/lib/footage-sync.mjs';

const R = 16000;
const TMP = mkdtempSync(join(tmpdir(), 'mm-footage-sync-'));
after(() => rmSync(TMP, { recursive: true, force: true }));

function rng(seed) {
  let a = seed;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Noise under an envelope of bursts: each 50 to 450 ms long, loud or (in almost half) silent. */
function master(seconds, seed = 1) {
  const r = rng(seed), x = new Float32Array(seconds * R), env = new Float32Array(seconds * 100 + 2);
  for (let i = 0; i < env.length;) { const len = 5 + Math.floor(r() * 40), a = r() < 0.45 ? 0 : 0.1 + r() * 0.9; for (let j = 0; j < len && i < env.length; j++, i++) env[i] = a; }
  for (let k = 0; k < x.length; k++) { const p = (k / R) * 100, i = Math.floor(p), f = p - i; x[k] = (r() * 2 - 1) * (env[i] * (1 - f) + env[i + 1] * f) * 0.5; }
  return x;
}
const M = master(100);
/** `seconds` of the master from `tau`, the clock running `scale` times as fast, plus independent noise of amplitude `noise`. */
function take(tau, seconds, { scale = 1, noise = 0, seed = 9 } = {}) {
  const r = rng(seed), x = new Float32Array(Math.round(seconds * R));
  for (let k = 0; k < x.length; k++) { const p = (tau + (k / R) * scale) * R, i = Math.floor(p), f = p - i; x[k] = M[i] * (1 - f) + M[i + 1] * f + (noise ? (r() * 2 - 1) * noise : 0); }
  return x;
}
function wav(file, x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  writeFileSync(file, b);
}
const ff = (args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
/** A video of `seconds` whose own sound is `x`. */
function video(file, x, seconds) {
  const w = `${file}.wav`; wav(w, x);
  ff(['-f', 'lavfi', '-i', `color=c=gray:s=160x90:r=10:d=${seconds}`, '-i', w, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', file]);
}
const md5 = (file) => spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-'], { encoding: 'utf8' }).stdout.trim();
async function run(args) {
  const out = [], err = [];
  const code = await sync(args, { out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

// SIGN: the audio is M from tau + d, the video from tau, so the audio must move d later to match.
test('an offset of +1.337 s and one of -0.42 s are found within 2 ms, through noise on the audio', () => {
  const v = take(5, 30);
  for (const d of [1.337, -0.42]) {
    const r = syncSignals(v, take(5 + d, 30, { noise: 0.05 }), R);
    assert.ok(Math.abs(r.offsetS - d) < 0.002, `offset ${r.offsetS} for ${d}`);
    assert.ok(r.trusted && r.agreement > 0.5 && r.spans.length === 4, JSON.stringify(r));
    assert.ok(Math.abs(r.driftMsPerMin) < 1, `drift ${r.driftMsPerMin}`);
  }
});

test('a clock that runs 30 ms a minute off reports that drift within 20 % and is still trusted', () => {
  const m = 30 / 60000, o = 0.5;
  // the audio's event at time u sits at video time (u + o) / (1 - m): the audio is read 1 / (1 - m) times as fast
  const r = syncSignals(take(5, 30), take(5 + o / (1 - m), 30, { scale: 1 / (1 - m) }), R);
  assert.ok(Math.abs(r.driftMsPerMin - 30) < 6, `drift ${r.driftMsPerMin}`);
  assert.ok(Math.abs(r.offsetS - o) < 0.003 && r.trusted, JSON.stringify(r));
});

test('two unrelated sounds are not trusted, and the reason says what to try', () => {
  const r = syncSignals(take(5, 30), take(60, 30, { noise: 0.02 }), R);
  assert.equal(r.trusted, false);
  assert.match(whyNotTrusted(r), /clap at the start/);
  assert.equal(whyNotTrusted(syncSignals(take(5, 30), take(5, 30), R)), null);
});

test('an 8 s take still works, with fewer and shorter spans', () => {
  const r = syncSignals(take(5, 8), take(5.7, 8, { noise: 0.05 }), R);
  assert.ok(Math.abs(r.offsetS - 0.7) < 0.002 && r.trusted, JSON.stringify(r));
  assert.ok(r.spans.length < 4 && r.spans.length >= 2, `${r.spans.length} spans`);
  assert.deepEqual(spansOf(0, 100).map((s) => s.lenS), [15, 15, 15, 15]);
  assert.deepEqual(spansOf(0, 7.76).map((s) => Math.round(s.lenS * 100) / 100), [3.88, 3.88]);
  assert.deepEqual(spansOf(0, 0.5), []);
});

test('the lay plan stretches only for drift that reaches 20 ms over the file, and never with --no-stretch', () => {
  const r = { offsetS: 0.5, driftMsPerMin: 30 };
  assert.equal(layPlan(r, 60).tempo, 1 - 30 / 60000);
  assert.equal(layPlan(r, 60).offsetS, 0.5 / (1 - 30 / 60000));
  assert.equal(layPlan(r, 30).tempo, 1);                 // 15 ms over the file
  assert.equal(layPlan(r, 60, { stretch: false }).tempo, 1);
});

test('the command lays the recorder under the picture at the offset, by tempo too, and the written file lines up', async () => {
  const v = take(5, 60), vf = join(TMP, 'cam.mp4');
  video(vf, v, 60);
  const picture = md5(vf);
  // a recorder that started 0.8 s early, then one that started 0.42 s late
  for (const [d, name] of [[-0.8, 'early'], [0.42, 'late']]) {
    const af = join(TMP, `${name}.wav`), of = join(TMP, `${name}.mp4`);
    wav(af, take(5 + d, 60, { noise: 0.03 }));
    const r = await run([vf, af, '--out', of]);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, d < 0 ? /must start 0\.800 s earlier/ : /must start 0\.420 s later/);
    assert.equal(md5(of), picture, 'the picture is copied');
    const back = syncSignals(await decodeAudio(vf, R), await decodeAudio(of, R), R);
    assert.ok(Math.abs(back.offsetS) < 0.01 && back.trusted, `written file is ${back.offsetS} s off`);
  }
  // 30 ms a minute of drift over 60 s: stretched out, the written sound then keeps time with the picture
  const m = 30 / 60000, df = join(TMP, 'drift.wav'), dout = join(TMP, 'drift.mp4');
  wav(df, take(5 + 0.5 / (1 - m), 60, { scale: 1 / (1 - m), noise: 0.03 }));
  const r = await run([vf, df, '--out', dout]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /stretched/);
  const back = syncSignals(await decodeAudio(vf, R), await decodeAudio(dout, R), R);
  assert.ok(Math.abs(back.driftMsPerMin) < 5 && Math.abs(back.offsetS) < 0.01, `after stretching: offset ${back.offsetS}, drift ${back.driftMsPerMin}`);
  const kept = await run([vf, df, '--out', join(TMP, 'kept.mp4'), '--no-stretch']);
  assert.equal(kept.code, 0, kept.err);
  assert.match(kept.out, /left as it is/);
  assert.equal(JSON.parse((await run([vf, df, '--json'])).out).trusted, true);
});

test('unrelated sound writes nothing and exits 1 with the reason, unless --force', async () => {
  const vf = join(TMP, 'cam8.mp4'), af = join(TMP, 'other.wav'), of = join(TMP, 'refused.mp4');
  video(vf, take(5, 20), 20);
  wav(af, take(60, 20, { noise: 0.02 }));
  const r = await run([vf, af, '--out', of]);
  assert.equal(r.code, 1);
  assert.match(r.err, /not trusted: .*clap at the start/);
  assert.equal(existsSync(of), false);
  assert.equal((await run([vf, af, '--out', of, '--force'])).code, 0);
  assert.equal(existsSync(of), true);
});

test('a missing file, a bad flag and a video with no sound exit 2 in plain words', async () => {
  assert.equal((await run([join(TMP, 'nope.mp4'), join(TMP, 'nope.wav')])).code, 2);
  assert.equal((await run(['--bogus'])).code, 2);
  const silent = join(TMP, 'silent.mp4');
  ff(['-f', 'lavfi', '-i', 'color=c=gray:s=160x90:r=10:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', silent]);
  const r = await run([silent, join(TMP, 'other.wav')]);
  assert.equal(r.code, 2);
  assert.match(r.err, /the video \(silent\.mp4\) has no sound/);
});
