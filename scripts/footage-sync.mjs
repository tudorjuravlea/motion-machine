#!/usr/bin/env node
// mm footage sync <video> <audio> [--out <file>] [--json] [--no-stretch] [--force]
// A camera recording and a separate recorder's audio of the same take, lined up by sound (scripts/lib/footage-sync.mjs:
// a coarse pass on the loudness-rise curves, then four spans compared sample by sample). Prints how far the audio must
// move to match the video (positive: later, with silence in front; negative: its start is cut), how sure that is, and the
// drift. With --out the video is written with the recorder's audio laid under it: the picture is copied, the audio moved,
// trimmed or padded with silence to the video's length. When the drift would reach 20 ms over the file the audio is first
// stretched by the ratio by resampling (asetrate at the ratio, then back to 48 kHz, through 96 kHz so the ratio is exact to
// 5 ppm), unless --no-stretch. Resampling, not atempo: atempo moves in whole fragments and, measured here, realised under half of
// a 0.05 % stretch. The pitch moves by the same 0.05 % (under a cent), which is the right correction: a recorder whose clock runs
// that far off recorded that far off pitch.
// A result that is not trusted writes nothing and exits 1 saying why, unless --force. Exit 0 done, 1 not trusted or
// ffmpeg failed, 2 usage.
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { runFfmpeg } from './lib/ffmpeg.mjs';
import { decodeAudio } from './lib/footage-audio.mjs';
import { SYNC_RATE, layPlan, syncSignals, whyNotTrusted } from './lib/footage-sync.mjs';

const fail = (message, exitCode) => Object.assign(new Error(message), { exitCode });

const sound = (file, what) => decodeAudio(file, SYNC_RATE).then((s) => {
  if (!s.length) throw fail(`${what} (${basename(file)}) has no sound to compare`, 2);
  return s;
}, (e) => { throw fail(`${what} (${basename(file)}) has no sound I can read: ${e.message}`, 2); });

/** The result in plain words. */
export function describe(r, { video, audio, lay }) {
  const o = Math.abs(r.offsetS).toFixed(3), kept = r.spans.filter((s) => s.agreement >= 0.12).length;
  const lines = [!kept ? `no place where ${basename(audio)} fits ${basename(video)} was found`
    : r.offsetS >= 0
    ? `${basename(audio)} must start ${o} s later to match ${basename(video)} (offset +${o} s: ${o} s of silence in front)`
    : `${basename(audio)} must start ${o} s earlier to match ${basename(video)} (offset -${o} s: its first ${o} s are cut)`];
  lines.push(`how sure: ${r.trusted ? 'sure' : 'not sure'}; agreement ${r.agreement.toFixed(2)} of 1 over ${kept} of ${r.spans.length} stretches, which differ by ${r.spreadMs.toFixed(1)} ms`);
  const d = r.driftMsPerMin;
  lines.push(Math.abs(d) < 0.05 ? 'drift: none measured' : `drift: ${Math.abs(d).toFixed(1)} ms every minute, the audio ${d > 0 ? 'shorter' : 'longer'} than the picture${lay.tempo === 1 ? ' (left as it is)' : ' (stretched to fit)'}`);
  return lines;
}

export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { out: { type: 'string' }, json: { type: 'boolean' }, 'no-stretch': { type: 'boolean' }, force: { type: 'boolean' } } });
    if (p.length !== 2) throw fail(usageText('footage sync'), 2);
    const [video, audio] = p;
    for (const f of [video, audio]) if (!existsSync(f)) throw fail(`no such file: ${f}`, 2);
    const dest = v.out ? resolve(v.out) : null;
    if (dest && [resolve(video), resolve(audio)].includes(dest)) throw fail('--out is one of the inputs: the result is a new file', 2);
    const [sv, sa] = [await sound(video, 'the video'), await sound(audio, 'the audio')];
    const r = syncSignals(sv, sa, SYNC_RATE);
    const lay = layPlan(r, sv.length / SYNC_RATE, { stretch: !v['no-stretch'] });
    const why = whyNotTrusted(r);
    if (v.json) out(JSON.stringify(r, null, 2));
    else for (const l of describe(r, { video, audio, lay })) out(`footage sync: ${l}`);
    if (why && !v.force) {
      err(`footage sync: not trusted: ${why}${dest ? ' Nothing was written (--force writes it anyway).' : ' (--force accepts it anyway.)'}`);
      return 1;
    }
    if (why) err(`footage sync: not trusted (${why.split('. ')[0]}), written anyway because of --force`);
    if (!dest) return 0;
    // the audio: stretched in tempo only, then moved (silence in front, or its start cut), then padded; -shortest ends it with the picture
    const ms = (lay.offsetS * 1000).toFixed(3);
    const chain = [...(lay.tempo === 1 ? [] : ['aresample=96000', `asetrate=${Math.round(96000 * lay.tempo)}`, 'aresample=48000']), ...(lay.offsetS >= 0 ? [`adelay=${ms}:all=1`] : [`atrim=start=${(-lay.offsetS).toFixed(6)}`, 'asetpts=PTS-STARTPTS']), 'apad'].join(',');
    try {
      await runFfmpeg(['-i', video, '-i', audio, '-map', '0:v', '-map', '1:a:0', '-c:v', 'copy', '-af', chain, '-c:a', 'aac', '-b:a', '192k', '-shortest', dest]);
    } catch (e) { throw fail(`ffmpeg could not write ${basename(dest)}: ${String(e.message).trim().split('\n').slice(-2).join(' ')}`, 1); }
    out(`footage sync: wrote ${dest} (the picture copied, the sound of ${basename(audio)} under it${lay.tempo === 1 ? '' : `, stretched by ${((1 / lay.tempo - 1) * 100).toFixed(4)} %`})`);
    return 0;
  } catch (e) {
    err(isArgsError(e) ? `${e.message}\n${usageText('footage sync')}` : e.message);
    return isArgsError(e) ? 2 : e.exitCode ?? 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
