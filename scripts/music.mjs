#!/usr/bin/env node
// `mm music --to <seconds> --out <file.wav> [--seed N]` (SPEC §8, §9): gentle music without a beat, as long as the film: a soft
// felt piano, warm chords that end at home (scripts/lib/gentle-music.mjs). Beside it goes its licence record (`own`), so the asset
// audit passes. Point `audio.track` (or `audio.music.track` under a voice) at it, with no bpm and no beats.
// Exit 0 done, 2 usage.
import { mkdirSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { usageText } from './lib/cli.mjs';
import { atomic, floatWav } from './beats-fit.mjs';
import { renderGentle } from './lib/gentle-music.mjs';
import { writeLicence } from './lib/licence.mjs';

const SR = 48000;

/** Writes the music; returns the exit code. `io` carries out and err for tests. */
export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  try {
    const { values: v } = parseArgs({ args: argv, strict: true, options: { to: { type: 'string' }, out: { type: 'string' }, seed: { type: 'string', default: '1' } } });
    const to = Number(v.to), seed = Number(v.seed);
    if (!v.to || !v.out) throw new Error('it needs --to <seconds> and --out <file.wav>');
    if (!(to >= 6 && to <= 600)) throw new Error(`--to takes 6 to 600 seconds, not ${v.to}`);
    if (!Number.isInteger(seed) || seed < 0) throw new Error(`--seed takes a whole number, not ${v.seed}`);
    const dest = resolve(v.out);
    if (extname(dest).toLowerCase() !== '.wav') throw new Error('--out must be a .wav file');
    mkdirSync(dirname(dest), { recursive: true });
    atomic(dest, floatWav(renderGentle(to, { seed, sr: SR }), SR));
    writeLicence(dirname(dest), `${basename(dest, extname(dest))}.licence.json`, { source: 'own', licence: 'own', author: 'motion-machine' });
    out(`music: ${to} s of gentle piano without a beat (seed ${seed}; another seed is another piece) -> ${dest}`);
    return 0;
  } catch (e) {
    err(`music: ${e.message}\n${usageText('music')}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
