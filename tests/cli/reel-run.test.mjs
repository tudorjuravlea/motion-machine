// mm reel end to end on the synthetic talking recording (fixtures/footage/make.sh, built here, never committed):
// the words are reviewed against the sound, the safe cuts approved, the recording prepared and cut, the story
// written and the gate run (--check stops before the export). A second run with --cuts uses the given file.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { toolVersion } from '../../scripts/lib/ffmpeg.mjs';

const work = join(ROOT, `.tmp-cli-reel-run-${process.pid}`);
const clip = join(work, 'talk.mp4'), words = join(ROOT, 'fixtures/footage/words.json');
const TIMEOUT = 1_800_000;
const ready = toolVersion('ffmpeg').ok;

before(() => {
  rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
  if (ready) assert.equal(spawnSync('sh', [join(ROOT, 'fixtures/footage/make.sh'), work]).status, 0);
});
after(() => rmSync(work, { recursive: true, force: true }));

test('a talking recording and its words become a cut, captioned piece that validates and meets the gate (--check)', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const dir = join(work, 'film');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);   // 1 is the gate's own WARN or FAIL, named in its output
  if (r.status === 1) assert.match(r.out, /the gate stopped/);
  const approved = readJson(join(dir, 'cuts.approved.json'));
  assert.ok(approved.cuts.length && approved.cuts.every((c) => typeof c.approved === 'boolean'));
  assert.ok(existsSync(join(dir, 'cuts.proposed.json')));
  const edit = readJson(join(dir, 'assets/talk/edit.json'));
  assert.ok(edit.words?.length, 'the words are re-timed onto the edit');
  assert.ok(existsSync(join(dir, 'assets/talk/voice.wav')));
  const story = readJson(join(dir, 'story.json'));
  const v = validators().story;
  assert.ok(v(story), JSON.stringify(v.errors));
  assert.equal(story.generator, 'scripts/reel.mjs');
  assert.equal(story.scenes[0].duration, edit.duration);
  assert.match(r.stdout, /recording: [\d.]+ s, reel: [\d.]+ s/);
  assert.match(r.stdout, /cuts made:/);
  assert.ok(!existsSync(join(dir, 'out', `${story.id}-9x16.mp4`)), '--check stops before the export');
});

test('--cuts uses the given file and skips the review', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const first = join(work, 'film');
  const dir = join(work, 'film2');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--cuts', join(first, 'cuts.approved.json'), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  assert.ok(!existsSync(join(dir, 'cuts.proposed.json')), 'no review');
  assert.deepEqual(readJson(join(dir, 'cuts.approved.json')).cuts, readJson(join(first, 'cuts.approved.json')).cuts);
  assert.equal(readJson(join(dir, 'assets/talk/edit.json')).duration, readJson(join(first, 'assets/talk/edit.json')).duration);
});

test('a piece it wrote needs --force to be written again, and one it did not write is never replaced', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const dir = join(work, 'film');
  assert.equal(readJson(join(dir, 'story.json')).generator, 'scripts/reel.mjs');
  const again = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--check'], { timeout: TIMEOUT });
  assert.equal(again.status, 2, again.out);
  assert.match(again.stderr, /already exists \(written by mm reel\); --force writes it again/);
  const other = join(work, 'mine');
  mkdirSync(other, { recursive: true });
  writeFileSync(join(other, 'story.json'), '{"id":"mine"}');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', other, '--force', '--check']);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /was not written by mm reel/);
  assert.ok(existsSync(join(other, 'story.json')));
});

/** A synthetic music file: a pad, a click on every beat at 120 BPM (the first of four loud), and, with `kick`, a kick on every beat so its grid is usable. */
function music(name, seconds, kick) {
  const file = join(work, name);
  const k = 'floor((t-0.25)/0.5)', gain = `if(eq(mod(${k},4),0),0.9,0.5)`;
  const expr = `0.2*(sin(2*PI*440*t)+0.7*sin(2*PI*660*t))+if(gte(t,0.25),exp(-mod(t-0.25,0.5)*60)*sin(2*PI*1000*t)*${gain}${kick ? `+exp(-mod(t-0.25,0.5)*14)*sin(2*PI*60*t)*${gain}*0.8` : ''},0)`;
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${seconds}`, '-c:a', 'pcm_s16le', file]).status, 0);
  return file;
}

test('--music is copied into the piece with its record, fitted to the reel on bar lines when its grid is usable, and written as audio.music', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const dir = join(work, 'film-music');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--music', music('kick.wav', 20, true), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const story = readJson(join(dir, 'story.json')), edit = readJson(join(dir, 'assets/talk/edit.json'));
  assert.ok(validators().story(story), JSON.stringify(validators().story.errors));
  assert.equal(story.audio.music.track, 'assets/gen/music-fit.wav');
  assert.equal(story.audio.beats, 'assets/gen/music-fit.beats.json');
  assert.equal(story.audio.bpm, 120);
  assert.equal(readJson(join(dir, 'assets/gen/music.gen.json')).role, 'music', 'imported through mm gen import, so it has its record');
  assert.ok(existsSync(join(dir, 'assets/gen/music.licence.json')));
  assert.ok(existsSync(join(dir, 'assets/gen/music-fit.licence.json')), 'the licence record is copied to the fitted file');
  const fit = readJson(join(dir, 'assets/gen/music-fit.fit.json'));
  assert.equal(fit.mode, 'bars');
  assert.ok(Math.abs(fit.to - edit.duration) < 0.002, `fitted to ${fit.to} s, the reel is ${edit.duration} s`);
  assert.match(r.stdout, /music: .*bars/);
});

test('--music with no usable grid is cut to the reel and faded; without --music the story has no audio.music', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const dir = join(work, 'film-music-fade');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--music', music('plain.wav', 12, false), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const story = readJson(join(dir, 'story.json'));
  assert.equal(story.audio.music.track, 'assets/gen/music-fit.wav');
  assert.equal(story.audio.beats, null);
  assert.equal(readJson(join(dir, 'assets/gen/music-fit.fit.json')).mode, 'fade-only');
  assert.match(r.stdout, /music: .*faded/);
  assert.equal('music' in readJson(join(work, 'film', 'story.json')).audio, false);
});

/** A 3 s 9x16 test film (a pattern with a running clock), and a piece folder that "exported" it. */
function film(name, extra = []) {
  const file = join(work, name);
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=360x640:rate=30:duration=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', ...extra, file]).status, 0);
  return file;
}

test('--plan: a panel by words, a full graphic by seconds and a film become scenes, the film is prepared, recorded and drawn by the gate', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  film('cut.mp4');
  const mini = join(work, 'mini');
  mkdirSync(join(mini, 'out'), { recursive: true });
  writeFileSync(join(mini, 'story.json'), JSON.stringify({ id: 'mini', formats: ['9x16'] }));
  writeFileSync(join(mini, 'out/mini-9x16.mp4'), readFileSync(join(work, 'cut.mp4')));
  const plan = {
    hook: 'Cuts you cannot see',
    inserts: [
      { show: 'panel', at: 'pauses fall', for: 1.8, tile: { text: 'pauses removed', value: 2, params: { label: 'long pauses cut' } } },
      { show: 'full', at: 4.4, for: 1.5, layout: 'layouts/statement', beats: [{ at: 0, slot: 'headline', fx: 'entrances/fade', text: 'Every frame comes from time' }] },
      { show: 'film', at: 'the voice', for: 5, film: 'cut.mp4' },
    ],
  };
  writeFileSync(join(work, 'plan.json'), JSON.stringify(plan));
  const dir = join(work, 'film-plan');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--plan', join(work, 'plan.json'), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const story = readJson(join(dir, 'story.json')), edit = readJson(join(dir, 'assets/talk/edit.json'));
  const v = validators().story;
  assert.ok(v(story), JSON.stringify(v.errors));
  assert.deepEqual(story.scenes.map((s) => s.id), ['talk-1', 'panel-1', 'talk-2', 'full-1', 'talk-3', 'film-1', 'talk-4'].filter((id) => story.scenes.some((s) => s.id === id)));
  assert.equal(story.scenes.reduce((n, s) => n + Math.round(s.duration * 1000), 0), Math.round(edit.duration * 1000), 'the scenes add up to the cut exactly');
  assert.equal(story.scenes[0].beats.find((b) => b.slot === 'headline').text, 'Cuts you cannot see');
  // the film: a sequence as long as the insert, trimmed to what the film has (3 s), recorded
  const filmScene = story.scenes.find((s) => s.id === 'film-1'), meta = readJson(join(dir, 'assets/film-1/media.json'));
  assert.ok(filmScene.duration < 3.01 && Math.abs(meta.duration - filmScene.duration) < 0.1, `${meta.duration} s of frames for a ${filmScene.duration} s scene`);
  assert.deepEqual(readJson(join(dir, 'assets/film-1.licence.json')).licence, 'unknown', 'a file that is not a piece of this repo is unknown');
  // the report: a line per insert, after the cuts line, and the film was shorter than the insert
  const lines = r.stdout.split('\n');
  assert.ok(lines.findIndex((l) => /insert panel-1:/.test(l)) > lines.findIndex((l) => /cuts made:/.test(l)));
  assert.match(r.stdout, /insert full-1: 4\.4 s for 1\.5 s: layouts\/statement "Every frame comes from time"/);
  assert.match(r.stdout, /insert film-1: .* cut\.mp4 from 0 s, cover/);
  assert.match(r.stdout, /note: insert 3 \(film, "the voice"\): the film has 3 s after its start, so the insert is shortened from 5 s to 3 s/);
  // the gate drew the film's frames from t alone and read nothing from outside the piece
  const rules = Object.fromEntries(readJson(join(dir, 'out/check.json')).rules.map((x) => [x.id, x.status]));
  assert.equal(rules['G-DETERMINISM'], 'PASS');
  assert.equal(rules['G-LOCAL'], 'PASS');
  assert.ok(![...Object.values(rules)].includes('FAIL'), JSON.stringify(rules));
});

test('--format plain-talk: the same plan gives the same scenes, each with its part, and the piece carries the format', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const first = join(work, 'film-plan'), dir = join(work, 'film-format');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--plan', join(work, 'plan.json'), '--cuts', join(first, 'cuts.approved.json'), '--format', 'plain-talk', '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const a = readJson(join(first, 'story.json')), b = readJson(join(dir, 'story.json'));
  const bare = ({ id, generator, scenes, ...rest }) => ({ ...rest, scenes: scenes.map(({ part, ...sc }) => sc) });
  assert.deepEqual(bare(b), bare(a));
  assert.deepEqual(b.scenes.map((sc) => sc.part), a.scenes.map((sc) => sc.id.replace(/-\d+$/, '')));
  assert.deepEqual(readJson(join(dir, 'format.json')), readJson(join(ROOT, 'styles/formats/plain-talk.json')));
  const rule = readJson(join(dir, 'out/check.json')).rules.find((x) => x.id === 'W-FORMAT');
  assert.ok(['PASS', 'WARN'].includes(rule.status), JSON.stringify(rule));
  assert.equal(rule.status, 'PASS', JSON.stringify(rule.evidence));
});

test('--plan: a film made from a piece folder of this repo is recorded as own work, with the piece as its source', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  const dir = join(work, 'film-piece');
  writeFileSync(join(work, 'plan-piece.json'), JSON.stringify({ inserts: [{ show: 'film', at: 3, for: 2, film: 'mini', from: 0.5 }] }));
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--plan', join(work, 'plan-piece.json'), '--check'], { timeout: TIMEOUT });
  assert.ok([0, 1].includes(r.status), r.out);
  const rec = readJson(join(dir, 'assets/film-1.licence.json'));
  assert.equal(rec.licence, 'own');
  assert.match(rec.source, /^\.tmp-cli-reel-run-\d+\/mini$/);
  assert.match(readJson(join(dir, 'assets/film-1/media.json')).source.file, /mini-9x16\.mp4/);
  assert.match(r.stdout, /insert film-1: .* mini from 0\.5 s/);
});

test('--plan: a phrase that is not in the words stops the run with the nearest matches, after the cut and before anything is written to the story', { skip: !ready && 'ffmpeg not installed', timeout: TIMEOUT }, () => {
  writeFileSync(join(work, 'plan-bad.json'), JSON.stringify({ inserts: [{ show: 'panel', at: 'frame come', for: 2, tile: { text: 'x' } }] }));
  const dir = join(work, 'film-bad');
  const r = mm(['reel', clip, '--words', words, '--preset', 'editorial', '--dir', dir, '--plan', join(work, 'plan-bad.json'), '--check'], { timeout: TIMEOUT });
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /--plan: insert 1 \(panel, "frame come"\): "frame come" is not in the words; nearest: "frame comes" at/);
});
