#!/usr/bin/env node
// `mm beats fit <track> --to <seconds> [--grid <beats.json>] [--out <file.wav>] [--fade-only]` (SPEC §8, §9).
// Music made the length of a film on bar lines: a new audio file `--to` seconds long (default <track>-fit.wav beside the track) made of whole
// bars of the track, kept at the opening, with whole bars dropped or repeated in the middle, joined on downbeats with a 12 ms crossfade, ending
// on a downbeat with the track's own tail faded to the target (scripts/lib/beat-fit.mjs). The grid is the track's (`mm beats`; run here when
// no --grid is given). A grid that is not usable (`usable: false`, as `mm sound` reads it) or has no bars to cut by is refused, and
// --fade-only is the alternative: it cuts the track to the length and fades its last second, with no grid.
// Beside the output: <name>.fit.json (the source file and its sha256, the bars kept, the joins), <name>.beats.json (the fitted grid, for
// `audio.beats`) and <name>.licence.json (the source's licence record copied, so the asset audit still passes).
// Exit 0 done, 1 refused (unusable grid, a target that is too short or longer than a fade-only track), 2 setup or usage.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { decodeStereo } from './lib/audio-decode.mjs';
import { fadeOnly, fittedGrid, gridProblem, planFit, renderFit } from './lib/beat-fit.mjs';
import { writeLicence } from './lib/licence.mjs';
import { detectBeats } from './beats.mjs';

const SR = 48000;
const fail = (message, exitCode = 2) => Object.assign(new Error(message), { exitCode });

/** A float WAV (stereo 32-bit): no rounding of the fitted music. */
export function floatWav(chans, sr) {
  const n = chans[0].length, ch = chans.length, buf = Buffer.alloc(44 + n * ch * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * ch * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * ch * 4, 28); buf.writeUInt16LE(ch * 4, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * ch * 4, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) buf.writeFloatLE(chans[c][i], 44 + (i * ch + c) * 4);
  return buf;
}
export const atomic = (file, data) => { writeFileSync(`${file}.partial`, data); renameSync(`${file}.partial`, file); };
const json = (file, v) => atomic(file, `${JSON.stringify(v, null, 2)}\n`);

/** The source's licence record, wherever the asset audit or the sample reader would find it: `<stem>.licence.json`, else a sample record `<stem>.json`. */
function licenceOf(track) {
  const stem = join(dirname(track), basename(track, extname(track)));
  for (const f of [`${stem}.licence.json`, `${stem}.json`]) {
    if (!existsSync(f)) continue;
    try { const r = JSON.parse(readFileSync(f, 'utf8')); if (r && typeof r === 'object' && !Array.isArray(r) && r.licence) return r; } catch { /* not a record */ }
  }
  return null;
}

/** Fits a track; returns the exit code. `io` carries out and err for tests. */
export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { to: { type: 'string' }, grid: { type: 'string' }, out: { type: 'string' }, 'fade-only': { type: 'boolean' } } });
    if (p.length !== 1 || v.to === undefined) throw fail(`mm beats fit needs a track and --to <seconds>\n${usageText('beats fit')}`);
    const to = Number(v.to);
    if (!(to > 0) || !Number.isFinite(to)) throw fail(`--to takes a number of seconds above 0, not ${v.to}`);
    const track = resolve(p[0]);
    if (!existsSync(track)) throw fail(`no such file: ${p[0]}`);
    if (v.grid && !existsSync(v.grid)) throw fail(`--grid: no such file: ${v.grid}`);
    const dest = resolve(v.out ?? join(dirname(track), `${basename(track, extname(track))}-fit.wav`));
    if (extname(dest).toLowerCase() !== '.wav') throw fail('--out must be a .wav file');
    if (dest === track) throw fail('--out is the track itself: the fit is a new file');
    const stem = join(dirname(dest), basename(dest, '.wav'));
    const source = readFileSync(track);
    const sha256 = createHash('sha256').update(source).digest('hex');
    const src = await decodeStereo(track, SR);
    const lines = [];
    let audio, record, grid = null;

    if (v['fade-only']) {
      audio = fadeOnly(src, to, SR);
      if (!audio) throw fail(`${basename(track)} is ${(src[0].length / SR).toFixed(2)} s, shorter than ${to} s: a fade-only trim cannot make music longer; give a grid to fit by bars`, 1);
      record = { mode: 'fade-only', fadedS: Math.min(1, to / 2) };
      lines.push(`${basename(track)} cut to ${to} s with its last ${record.fadedS} s faded (no grid used)`);
      if (v.grid) {   // a grid given is cut to the length so `audio.beats` can still point at it
        const g = JSON.parse(readFileSync(v.grid, 'utf8'));
        grid = { ...g, beats: (g.beats ?? []).filter((b) => b < to), downbeats: (g.downbeats ?? []).filter((b) => b < to), durationS: to };
      }
    } else {
      let g;
      if (v.grid) { try { g = JSON.parse(readFileSync(v.grid, 'utf8')); } catch (e) { throw fail(`--grid: cannot read ${v.grid}: ${e.message}`); } } else {
        try { g = await detectBeats(track); } catch (e) { throw fail(`the beat grid of ${basename(track)} could not be found (${e.message.replace(/^beats: /, '')}): a fade-only trim is the alternative, --fade-only`, 1); }
      }
      const why = gridProblem(g);
      if (why) throw fail(`the grid of ${basename(track)} cannot be fitted by bars: ${why}. A fade-only trim is the alternative: run it again with --fade-only`, 1);
      let plan;
      try { plan = planFit({ grid: g, to, sr: SR }); } catch (e) { throw fail(`${e.message}${e.fit ? '; a fade-only trim is the alternative: --fade-only' : ''}`, e.fit ? 1 : 2); }
      audio = renderFit(src, plan, SR);
      grid = fittedGrid(g, plan);
      record = { mode: 'bars', bpm: g.bpm ?? null, bars: plan.bars, runs: plan.runs.map((r) => ({ fromBar: r.from, toBar: r.to - 1, srcFromS: r.srcFromS, srcToS: r.srcToS, outFromS: Math.round((r.outFromSample / SR) * 1000) / 1000 })), joins: plan.joins.map((j) => ({ ...j, atS: Math.round(j.atS * 1000) / 1000 })), endDownbeatS: Math.round(plan.endS * 1000) / 1000, crossfadeMs: 12 };
      lines.push(`${plan.bars.length} bars of ${g.downbeats.length - 1} kept (${plan.joins.length} join${plan.joins.length === 1 ? '' : 's'}), the last downbeat at ${record.endDownbeatS} s, faded to ${to} s`);
    }

    mkdirSync(dirname(dest), { recursive: true });
    atomic(dest, floatWav(audio, SR));
    const rec = { version: 1, kind: 'fit', ...record, to, source: { file: basename(track), sha256 }, output: basename(dest), grid: grid ? `${basename(stem)}.beats.json` : null };
    json(`${stem}.fit.json`, rec);
    if (grid) json(`${stem}.beats.json`, grid);
    const licence = licenceOf(track);
    if (licence) writeLicence(dirname(dest), `${basename(stem)}.licence.json`, licence);
    else lines.push('note: the source has no licence record, so the fitted file has none either (W-ASSET-LICENSE will say so)');
    out(`beats fit: ${lines[0]} -> ${dest}`);
    for (const l of lines.slice(1)) out(`beats fit: ${l}`);
    out(`beats fit: wrote ${basename(`${stem}.fit.json`)}${grid ? `, ${basename(stem)}.beats.json (audio.beats)` : ''}${licence ? `, ${basename(stem)}.licence.json` : ''}`);
    return 0;
  } catch (e) {
    err(isArgsError(e) ? `beats fit: ${e.message}\n${usageText('beats fit')}` : `beats fit: ${e.message}`);
    return isArgsError(e) ? 2 : e.exitCode ?? 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
