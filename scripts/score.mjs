#!/usr/bin/env node
// mm score [piece] [--format F] [--json]
// The scored review of a piece (scripts/lib/score.mjs): out/check.json (the gate) and out/export-qa.json (the finished
// file) are read as they are and nothing is run. The format defaults to the story's first. The review is written to
// out/score.json and printed as plain lines (--json: the same JSON). A report that is not there is not an error: it is
// listed as not checked, with the command that makes it. Exit 0 a score was printed, 2 usage (no piece, an unknown format).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { UsageError, resolvePiece, runMain } from './lib/cli.mjs';
import { scoreReview, scoreText } from './lib/score.mjs';
import { mixable } from './sound.mjs';

const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };

/** The score of the piece in `dir` for `format` (the story's first by default), from the two reports on disk; `how` names the command that makes a missing one. */
export function scorePiece(dir, format = null, name = relative(process.cwd(), dir) || '.') {
  const story = readJson(join(dir, 'story.json'));
  if (!story) throw new UsageError(`${name}: story.json cannot be read`);
  const formats = story.formats ?? [];
  const chosen = format ?? formats[0];
  if (!formats.includes(chosen)) throw new UsageError(`${format} is not a format of this story (${formats.join(', ')})`);
  const result = scoreReview({ check: readJson(join(dir, 'out', 'check.json')), qa: readJson(join(dir, 'out', 'export-qa.json')), format: chosen });
  let sound = false;
  try { sound = story.kind !== 'deck' && mixable(story, readJson(join(dir, 'style.json'))); } catch { sound = false; }
  const how = { gate: `run the gate: mm check ${name}`, file: `export the film: mm export ${name}${sound ? ` then mm sound ${name}` : ''}` };
  for (const n of result.notChecked) if (how[n.id]) n.how = how[n.id];
  return result;
}

runMain(import.meta, async () => {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { format: { type: 'string' }, json: { type: 'boolean', default: false } } });
  if (positionals.length > 1) throw new UsageError(`unexpected argument ${positionals[1]}`);
  const dir = resolvePiece(positionals[0]);
  const result = scorePiece(dir, values.format ?? null, positionals[0] ?? undefined);
  mkdirSync(join(dir, 'out'), { recursive: true });
  writeFileSync(join(dir, 'out', 'score.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(values.json ? JSON.stringify(result, null, 2) : scoreText(result));
  return 0;
});
