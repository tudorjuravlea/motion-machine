#!/usr/bin/env node
// mm format lint <name|path>   mm format list   mm format show <name|path>     (SPEC §3a, §8)
// A format is the third style layer: how a kind of film is built (its parts and their order, layouts, entrances, exits, cuts, captions,
// beat rule, sound, opening and ending), apart from the brand and the motion feel. `lint` judges a file against contracts/format.schema.json
// and the rules a schema cannot hold (scripts/lib/format.mjs); `list` names the shipped ones; `show` prints one in plain text.
// Exit 0 done, 1 `lint` found problems, 2 usage or no such format.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './lib/browser.mjs';
import { UsageError, runMain } from './lib/cli.mjs';
import { formatLine, formatText, loadFormat, readFormat } from './lib/format.mjs';

const SUBS = ['lint', 'list', 'show'];

/** The shipped formats, by name. */
export const shipped = () => readdirSync(join(ROOT, 'styles/formats')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();

export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  const [sub, ...rest] = argv;
  if (!SUBS.includes(sub)) throw new UsageError(`expected ${SUBS.join(' | ')}`);
  const { positionals: p } = parseArgs({ args: rest, allowPositionals: true, strict: true, options: {} });
  if (sub === 'list') {
    if (p.length) throw new UsageError('takes no arguments');
    for (const name of shipped()) out(formatLine(loadFormat(name).format));
    return 0;
  }
  if (p.length !== 1) throw new UsageError(`takes one format: a name from styles/formats/ or a path`);
  if (sub === 'show') { out(formatText(loadFormat(p[0]).format)); return 0; }
  const { problems } = readFormat(p[0]);
  if (!problems.length) { out(`${p[0]}: clean`); return 0; }
  err(`${p[0]}: ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
  for (const m of problems) err(`  ${m}`);
  return 1;
}

runMain(import.meta, () => main(process.argv.slice(2)));
