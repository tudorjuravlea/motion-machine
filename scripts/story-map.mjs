#!/usr/bin/env node
// mm story map (--length <seconds> | <piece>) [--json]   (SPEC §3b, §8)
// Prints the timed story map (scripts/lib/story-map.mjs) for a film length, or for a piece's own length (its schedule's duration).
// With a piece whose scenes name beats (`beat`), each window also lists the scenes that start in it. A working model, not measured data.
// Exit 0 printed, 2 usage.
import { parseArgs } from 'node:util';
import { UsageError, resolvePiece, runMain } from './lib/cli.mjs';
import { pieceSchedule } from './lib/piece-schedule.mjs';
import { storyMap, storyMapText } from './lib/story-map.mjs';

runMain(import.meta, async () => {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { length: { type: 'string' }, json: { type: 'boolean', default: false } } });
  if (positionals.length > 1) throw new UsageError(`unexpected argument ${positionals[1]}`);
  if ((values.length === undefined) === (positionals.length === 0)) throw new UsageError('story map takes --length <seconds> or a piece, not both and not neither');
  let length, scenes = null;
  if (values.length !== undefined) {
    length = /^\d+(\.\d+)?$/.test(values.length) ? Number(values.length) : NaN;
    if (!(length > 0)) throw new UsageError(`--length takes a number of seconds above 0, not "${values.length}"`);
  } else {
    const { story, schedule } = await pieceSchedule(resolvePiece(positionals[0]));
    if (schedule.kind === 'deck') throw new UsageError('a deck has presses, not seconds: the story map is for a film');
    length = schedule.duration;
    if (story.scenes.some((s) => s.beat)) scenes = story.scenes.map((s, i) => ({ id: s.id, start: schedule.scenes[i].start, ...(s.beat ? { beat: s.beat } : {}) }));
  }
  const map = storyMap(length);
  console.log(values.json ? JSON.stringify({ ...map, ...(scenes ? { scenes } : {}) }, null, 2) : storyMapText(map, scenes));
  return 0;
});
