// A brand folder, and a skill made from it, moved elsewhere with the original gone: a film made with either still
// composes, passes `mm check` and is mixed to the same sound, byte for byte, in an engine whose own copy of that sound
// style was changed and renamed. `mm check` alone would not notice a lost style, so the sound is rendered too.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readJson } from './cli-helpers.mjs';
import { engineCopy, shippedStyles } from './engine-copy.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-moved-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const ok = (r) => { assert.equal(r.status, 0, r.out.slice(-1500)); return r; };
const wavs = (piece) => Object.fromEntries(readdirSync(join(piece, 'out'), { recursive: true }).filter((f) => /\.wav$/.test(f)).sort().map((f) => [f, createHash('sha256').update(readFileSync(join(piece, 'out', f))).digest('hex')]));
let engine, first, skill;

/** Gives the first beat of a story a cue. */
function withCue(file, cue) {
  const s = readJson(file);
  s.scenes[0].beats[0].cue = cue;
  writeFileSync(file, JSON.stringify(s, null, 2));
}
/** A project of the brand, checked and mixed: the work piece. */
function film(brand, cue) {
  const project = join(brand, 'projects', 'clip');
  ok(engine.mm(['project', 'new', 'clip', '--brand', brand, '--kind', 'film', '--formats', '16x9']));
  withCue(join(project, 'story.json'), cue);
  ok(engine.mm(['project', 'make', project, '--check-only']));
  const piece = engine.mm(['project', 'path', project]).stdout.trim();
  ok(engine.mm(['sound', piece]));
  return piece;
}

before(() => {
  engine = engineCopy(join(tmp, 'engine'));
  const name = shippedStyles()[0];
  const brand = join(tmp, 'acme');
  ok(engine.mm(['brand', 'init', brand]));
  ok(engine.mm(['brand', 'sound-style', brand, name]));
  skill = join(tmp, 'skill');
  ok(engine.mm(['skill', 'new', '--brand', join(brand, 'brand.json'), '--out', join(tmp, 'skill-made')]));
  first = wavs(film(brand, 'pop-in'));
  assert.ok(Object.keys(first).length > 0, 'a sound was written');

  // the brand and the skill move, the originals are gone; the engine renames the style, changes it, and gains a cue
  cpSync(brand, join(tmp, 'elsewhere', 'acme'), { recursive: true, filter: (src) => !src.includes('/projects/') });
  rmSync(brand, { recursive: true });
  renameSync(join(tmp, 'skill-made'), skill);
  const dir = join(engine.dir, 'styles', 'sound');
  const style = readJson(join(dir, `${name}.json`));
  rmSync(join(dir, `${name}.json`));
  writeFileSync(join(dir, 'another.json'), JSON.stringify({ ...style, name: 'another', loudness: { ...style.loudness, cueLufs100ms: style.loudness.cueLufs100ms - 6 } }));
  cpSync(join(engine.dir, 'patterns', 'sound', 'pop-in'), join(engine.dir, 'patterns', 'sound', 'pop-new'), { recursive: true });
});

test('the moved brand makes the same film sound, byte for byte, and passes the check', () => {
  const piece = film(join(tmp, 'elsewhere', 'acme'), 'pop-in');
  assert.ok(existsSync(join(piece, readJson(join(piece, 'style.json')).sound.profile)), 'the piece carries the style');
  assert.deepEqual(wavs(piece), first);
});

test('the moved skill makes a film that passes the check and sounds the same', () => {
  const piece = join(engine.dir, 'pieces', 'clip');
  ok(engine.mm(['new', '--kind', 'film', '--style', join(skill, 'style', 'style.json'), '--id', 'clip']));
  withCue(join(piece, 'story.json'), 'pop-in');
  const story = readJson(join(piece, 'story.json'));
  writeFileSync(join(piece, 'story.json'), JSON.stringify({ ...story, formats: ['16x9'] }, null, 2));
  ok(engine.mm(['check', piece]));
  ok(engine.mm(['sound', piece]));
  assert.deepEqual(wavs(piece), first);
});

test('a cue the engine gained later plays in the old brand, in the brand\'s own style', () => {
  const brand = join(tmp, 'elsewhere', 'acme');
  rmSync(join(brand, 'projects', 'clip'), { recursive: true, force: true });
  assert.ok(Object.keys(wavs(film(brand, 'pop-new'))).length > 0);
});
