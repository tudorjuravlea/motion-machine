// mm format build end to end (needs the browser for the gate, ffmpeg for the voice): the fixture format and content become a piece on a light and on
// a dark preset that validates, carries its format.json and meets the gate with W-FORMAT passing; a voice with its words times the scenes and lands words on
// the page; a piece it did not write is never overwritten, one it wrote needs --force; --check stops before the export.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { toolVersion } from '../../scripts/lib/ffmpeg.mjs';
import { buildPiece } from '../../scripts/format-build.mjs';

const work = join(ROOT, `.tmp-cli-format-run-${process.pid}`);
const TIMEOUT = 600_000;
const ready = toolVersion('ffmpeg').ok;
const rel = (p) => p.slice(ROOT.length + 1);
const build = (extra, opts = {}) => mm(['format', 'build', '--format', 'fixtures/format/format.json', '--content', join(ROOT, 'fixtures/format/content.json'), ...extra, '--check'], { timeout: TIMEOUT, ...opts });
const ruleOf = (dir, id) => readJson(join(dir, 'out/check.json')).rules.find((x) => x.id === id);

before(() => { rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true }); });
after(() => rmSync(work, { recursive: true, force: true }));

for (const preset of ['editorial', 'nocturne-kinetic']) {
  test(`the fixture format and content build a piece on ${preset} that validates, carries its format and meets the gate`, { timeout: TIMEOUT }, () => {
    const dir = join(work, preset);
    const r = build(['--preset', preset, '--dir', rel(dir)]);
    assert.equal(r.status, 0, r.out);
    const story = readJson(join(dir, 'story.json')), v = validators().story;
    assert.ok(v(story), JSON.stringify(v.errors));
    assert.equal(story.generator, 'scripts/format-build.mjs');
    assert.deepEqual(story.scenes.map((s) => s.part), ['claim', 'list', 'list']);
    assert.equal(story.scenes[2].scheme, 'inverse');
    assert.deepEqual(readJson(join(dir, 'format.json')), readJson(join(ROOT, 'fixtures/format/format.json')));
    const check = readJson(join(dir, 'out/check.json'));
    assert.ok(!check.rules.some((x) => x.status === 'FAIL'), JSON.stringify(check.rules.filter((x) => x.status === 'FAIL')));
    for (const id of ['W-FORMAT', 'G-BRAND', 'W-CONTRAST', 'G-LEGIBLE']) assert.equal(ruleOf(dir, id).status, 'PASS', `${id}: ${JSON.stringify(ruleOf(dir, id).evidence)}`);
    assert.ok(!existsSync(join(dir, 'out', `${story.id}-16x9.mp4`)), '--check stops before the export');
    assert.match(r.stdout, /3 scenes, 12 s, claim list list/);
  });
}

test('a piece it wrote needs --force to be written again, and one it did not write is never replaced', { timeout: TIMEOUT }, () => {
  const dir = join(work, 'editorial');
  const again = build(['--preset', 'editorial', '--dir', rel(dir)]);
  assert.equal(again.status, 2, again.out);
  assert.match(again.stderr, /already exists \(written by mm format build\); --force writes it again/);
  const other = join(work, 'mine');
  mkdirSync(other, { recursive: true });
  writeFileSync(join(other, 'story.json'), '{"id":"mine"}');
  const r = build(['--preset', 'editorial', '--dir', rel(other), '--force']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /was not written by mm format build/);
  assert.ok(existsSync(join(other, 'story.json')));
  assert.equal(build(['--preset', 'editorial', '--dir', rel(dir), '--force']).status, 0);
});

test('a picture a slot names is copied from beside the content file, with its licence; one that is not there is left to the gate, and nothing is read from outside assets/', async () => {
  const src = join(work, 'with-pictures');
  mkdirSync(join(src, 'assets'), { recursive: true });
  writeFileSync(join(src, 'assets/mug.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(src, 'assets/mug.licence.json'), '{"licence":"own"}');
  writeFileSync(join(src, 'outside.svg'), 'no');
  const content = readJson(join(ROOT, 'fixtures/format/content.json')), slots = content.scenes[0].slots, key = Object.keys(slots)[0];
  const name = (asset) => { slots[key] = { ...(typeof slots[key] === 'string' ? { text: slots[key] } : slots[key]), asset }; writeFileSync(join(src, 'content.json'), JSON.stringify(content)); };
  const go = (dir) => buildPiece({ format: 'fixtures/format/format.json', content: join(src, 'content.json'), style: 'editorial', dir: join(work, dir) });
  name('assets/mug.svg');
  await go('pic-1');
  assert.ok(existsSync(join(work, 'pic-1/assets/mug.svg')) && existsSync(join(work, 'pic-1/assets/mug.licence.json')));
  name('assets/gone.svg');
  await go('pic-2');
  assert.ok(!existsSync(join(work, 'pic-2/assets/gone.svg')));
  name('assets/../outside.svg');
  await go('pic-3');
  assert.ok(!existsSync(join(work, 'pic-3/outside.svg')));
});

test('content the format cannot take stops before anything is written, naming the scene', { timeout: TIMEOUT }, () => {
  const bad = join(work, 'bad.json');
  const c = readJson(join(ROOT, 'fixtures/format/content.json'));
  c.scenes[0].slots.headline = 'x'.repeat(50);
  writeFileSync(bad, JSON.stringify(c));
  const dir = join(work, 'never');
  const r = mm(['format', 'build', '--format', 'fixtures/format/format.json', '--content', bad, '--preset', 'editorial', '--dir', rel(dir), '--check']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /scene 1 \(claim\), slot headline: 50 characters, the format allows 40/);
  assert.ok(!existsSync(dir));
});

test('a voice and its words time the scenes: a scene starts where the words said begin, and a slot lands on its word', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const wav = join(work, 'voice.wav');
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=12', '-ar', '24000', wav]).status, 0);
  const text = 'say less show more here are three things that stay fewer words more room one idea a scene';
  const ws = text.split(' ').map((t, i) => ({ text: t, start: Math.round((0.2 + i * 0.6) * 1000) / 1000, end: Math.round((0.2 + i * 0.6 + 0.4) * 1000) / 1000 }));
  writeFileSync(join(work, 'voice.words.json'), JSON.stringify(ws));
  const format = readJson(join(ROOT, 'fixtures/format/format.json'));
  format.name = 'fixture-voiced'; format.fits.voice = 'required'; format.fits.lengthS = [8, 30]; format.parts.claim.lengthS = [1, 8]; format.parts.list.lengthS = [1, 8]; delete format.parts.list.pace;
  format.parts.claim.slots.sub.at = 'word';
  writeFileSync(join(work, 'format.json'), JSON.stringify(format));
  const content = readJson(join(ROOT, 'fixtures/format/content.json'));
  content.voice = { track: 'voice.wav', words: 'voice.words.json' };
  for (const s of content.scenes) delete s.lengthS;
  content.scenes[0].slots.sub = 'show more';
  content.scenes[1].at = 'here are three';
  content.scenes[2].at = 'fewer words';
  writeFileSync(join(work, 'content.json'), JSON.stringify(content));
  const dir = join(work, 'voiced');
  const r = mm(['format', 'build', '--format', join(work, 'format.json'), '--content', join(work, 'content.json'), '--preset', 'editorial', '--dir', rel(dir), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const story = readJson(join(dir, 'story.json'));
  assert.ok(validators().story(story));
  assert.equal(story.audio.track, 'assets/gen/voice.wav');
  assert.ok(existsSync(join(dir, 'assets/gen/voice.words.json')));
  const starts = story.scenes.reduce((a, s) => [...a, Math.round((a.at(-1) + s.duration) * 1000) / 1000], [0]);
  assert.equal(starts[1], 2.3, '"here" is said at 2.6 s, 0.3 s earlier');
  assert.equal(starts[2], 5.9, '"fewer" is said at 6.2 s');
  assert.equal(starts[3], 12);
  assert.equal(story.scenes[0].beats.find((b) => b.slot === 'sub').at, 1.3, '"show" is said at 1.4 s, 0.1 s earlier');
});
