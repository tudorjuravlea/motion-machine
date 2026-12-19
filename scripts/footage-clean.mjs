#!/usr/bin/env node
// mm footage clean <file> [--preset voice|far] [--denoise <dB>] [--target <LUFS>] [--out <file>] [--plan] [--cast]
// The sound of a spoken recording cleaned (scripts/lib/footage-clean.mjs has the chain): rumble cut, denoise when asked, EQ,
// a soft de-esser, a gentle compressor, then ONE fixed gain to the target loudness and a limiter. The gain is found by running
// the steps before it to a float WAV, measuring that with the same ebur128 reading `mm sound` uses (measureLoudness), and
// applying the difference; a moving loudness filter (dynaudnorm, single-pass loudnorm) is never used. A video keeps its picture
// stream-copied; an audio file gives an audio file. --plan prints the chain and the ffmpeg filter and writes nothing.
// --cast alone reports a video's warm cast (mean red less mean blue over five frames) and writes nothing.
// Exit 0 done, 1 ffmpeg failed, 2 usage.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { TARGET_LUFS, TRUE_PEAK_MAX } from './check/_loudness.mjs';
import { bin, inputOf, runFfmpeg } from './lib/ffmpeg.mjs';
import { isArgsError, usageText } from './lib/cli.mjs';
import { PRESETS, castOf, cleanChain, denoiseOf } from './lib/footage-clean.mjs';
import { LOUDNORM_TP, measureLoudness } from './sound.mjs';

const fail = (message, exitCode) => Object.assign(new Error(message), { exitCode });
const r1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : x);

/** { video, seconds } of a file by ffprobe's stream list and container length. */
function look(file) {
  const r = spawnSync(bin('ffprobe'), ['-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', ...(/\.wav$/i.test(file) ? ['-f', 'wav'] : []), file], { encoding: 'utf8' });
  if (r.status !== 0) throw fail(`ffmpeg could not read ${basename(file)}: ${r.stderr.trim().split('\n').pop()}`, 2);
  const j = JSON.parse(r.stdout);
  return { video: j.streams.some((s) => s.codec_type === 'video'), audio: j.streams.some((s) => s.codec_type === 'audio'), seconds: Number(j.format.duration) };
}

/** Mean [r, g, b] (0 to 255) of five frames spread through the clip, each scaled to one pixel by averaging its area. */
function frameMeans(file, seconds) {
  return [0.1, 0.3, 0.5, 0.7, 0.9].map((q) => {
    const r = spawnSync(bin('ffmpeg'), ['-v', 'error', '-nostdin', '-ss', String(q * seconds), '-i', file, '-frames:v', '1', '-vf', 'scale=1:1:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { encoding: 'buffer' });
    if (r.status !== 0 || r.stdout.length < 3) throw fail(`ffmpeg could not read a frame of ${basename(file)} at ${(q * seconds).toFixed(1)} s`, 1);
    return [...r.stdout.subarray(0, 3)];
  });
}

export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { preset: { type: 'string' }, denoise: { type: 'string' }, target: { type: 'string' }, out: { type: 'string' }, plan: { type: 'boolean' }, cast: { type: 'boolean' } } });
    if (p.length !== 1) throw fail(usageText('footage clean'), 2);
    const file = p[0], preset = v.preset ?? 'voice';
    if (!PRESETS.includes(preset)) throw fail(`--preset is voice or far, not ${preset}`, 2);
    const target = v.target === undefined ? TARGET_LUFS : Number(v.target);
    if (!(target < 0) || target < -40) throw fail('--target takes a loudness in LUFS between -40 and 0, such as -14', 2);
    let denoise;
    try { denoise = denoiseOf(preset, v.denoise === undefined ? null : Number(v.denoise)); } catch (e) { throw fail(e.message, 2); }
    if (v.cast && (v.plan || v.out || v.preset || v.denoise || v.target)) throw fail('--cast only measures the picture: use it alone', 2);
    if (!v.plan && !existsSync(file)) throw fail(`no such file: ${file}`, 2);
    const chain = (gainDb) => cleanChain({ preset, denoise, targetLufs: target, gainDb, ceilingDb: LOUDNORM_TP });
    if (v.plan) {
      out(`footage clean: the ${preset} preset, ${chain(null).length} steps, in this order:`);
      chain(null).forEach((s, i) => out(`  ${i + 1}. ${s.what}\n     ${s.filter}`));
      out(`filter: ${chain(null).map((s) => s.filter).join(',')}`);
      return 0;
    }
    const info = look(file);
    if (v.cast) {
      if (!info.video) throw fail(`${basename(file)} has no picture to measure`, 2);
      const c = castOf(frameMeans(file, info.seconds));
      out(`footage clean: warm cast ${c.level}: red ${c.red} against blue ${c.blue} (0 to 255, five frames), a difference of ${c.diff}`);
      if (c.level !== 'none') out('footage clean: to correct it, grade the picture with a .cube in `mm media prep --cube` (footage) or `mm media grade` (a still); this command does not grade');
      return 0;
    }
    if (!info.audio) throw fail(`${basename(file)} has no sound to clean`, 2);
    const dest = resolve(v.out ?? join(dirname(file), `${basename(file, extname(file))}-clean${extname(file)}`));
    if (dest === resolve(file)) throw fail('--out is the recording itself: the clean one is a new file', 2);
    const before = await measureLoudness(file);
    if (!Number.isFinite(before.lufs)) throw fail(`${basename(file)} is silent: there is no loudness to set`, 2);
    const tmp = mkdtempSync(join(tmpdir(), 'mm-clean-'));
    try {
      // steps before the gain, to a float WAV; its loudness gives the one fixed gain
      const steps = chain(0), head = steps.slice(0, -2).map((s) => s.filter).join(',');
      const pre = join(tmp, 'pre.wav');
      await runFfmpeg(['-i', file, '-map', '0:a:0', '-vn', '-af', head, '-c:a', 'pcm_f32le', pre]).catch((e) => { throw fail(`ffmpeg could not clean ${basename(file)}: ${String(e.message).trim().split('\n').slice(-2).join(' ')}`, 1); });
      const gainDb = target - (await measureLoudness(pre)).lufs;
      const tail = chain(gainDb).slice(-2).map((s) => s.filter).join(',');
      const args = info.video
        ? ['-i', file, ...inputOf(pre), '-map', '0:v', '-c:v', 'copy', '-map', '1:a', '-af', tail, '-c:a', 'aac', '-b:a', '192k']
        : [...inputOf(pre), '-af', tail];
      await runFfmpeg([...args, dest]).catch((e) => { throw fail(`ffmpeg could not write ${basename(dest)}: ${String(e.message).trim().split('\n').slice(-2).join(' ')}`, 1); });
      const after = await measureLoudness(dest);
      out(`footage clean: the ${preset} preset${denoise ? `, ${denoise} dB of denoise` : ''}, one fixed gain of ${gainDb >= 0 ? '+' : ''}${r1(gainDb)} dB`);
      out(`  before: ${r1(before.lufs)} LUFS, true peak ${r1(before.truePeak)} dBTP`);
      out(`  after:  ${r1(after.lufs)} LUFS, true peak ${r1(after.truePeak)} dBTP (aim ${target} LUFS, under ${TRUE_PEAK_MAX} dBTP)`);
      if (Math.abs(after.lufs - target) > 1) out(`  note: the result is ${r1(after.lufs - target)} LU from the aim: the limiter held back loud peaks; a lower --target leaves it room`);
      if (after.truePeak > TRUE_PEAK_MAX) out(`  note: the true peak is over ${TRUE_PEAK_MAX} dBTP, the ceiling \`mm check\` allows`);
      out(`footage clean: wrote ${dest}${info.video ? ' (the picture copied untouched)' : ''}`);
    } finally { rmSync(tmp, { recursive: true, force: true }); }
    return 0;
  } catch (e) {
    err(isArgsError(e) ? `${e.message}\n${usageText('footage clean')}` : e.message);
    return isArgsError(e) ? 2 : e.exitCode ?? 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
