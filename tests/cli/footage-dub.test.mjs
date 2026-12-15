// `mm footage dub` on a synthetic word file and line files made here (tones, so a length can be measured): the
// first step writes dub.json and keeps a person's translations unless --force; --apply refuses without a consent
// note or with a line file missing, fits each line into its slot, names the file "ai-dubbed" (or "dubbed"),
// carries the lines' words onto the dub's clock, keeps the original under the dub, and exits 1 for a trimmed line.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm, readJson } from './cli-helpers.mjs';
import { wav16 } from '../../scripts/lib/footage.mjs';

const TMP = join(ROOT, `.tmp-footage-dub-${process.pid}`);
const RATE = 48000;
const W = (...rows) => rows.map(([text, start, dur = 0.3]) => ({ text, start, end: Math.round((start + dur) * 1000) / 1000 }));
const WORDS = W(['so', 1], ['we', 1.4], ['start', 1.8], ['here.', 2.2], ['then', 4], ['the', 4.4], ['plan', 4.8], ['is', 5.2], ['simple.', 5.6]);

before(() => { rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true }); });
after(() => rmSync(TMP, { recursive: true, force: true }));

/** A tone of `seconds`, with `head` and `tail` seconds of silence round it. */
function tone(seconds, { head = 0, tail = 0, hz = 220, level = 0.3 } = {}) {
  const s = new Float32Array(Math.round((head + seconds + tail) * RATE));
  const a = Math.round(head * RATE), n = Math.round(seconds * RATE);
  for (let i = 0; i < n; i++) s[a + i] = level * Math.sin((2 * Math.PI * hz * i) / RATE);
  return wav16(s, RATE);
}
/** A folder with the first step run, and line files of the lengths given (null: no file). */
function started(name, lengths, { consent = true, to = 'en' } = {}) {
  const dir = join(TMP, name);
  mkdirSync(join(dir, 'lines'), { recursive: true });
  const words = join(dir, 'words.json');
  writeFileSync(words, JSON.stringify({ words: WORDS }));
  const r = mm(['footage', 'dub', words, '--out', dir, ...(to ? ['--to', to] : [])]);
  assert.equal(r.status, 0, r.out);
  lengths.forEach((l, i) => { if (l != null) writeFileSync(join(dir, 'lines', `0${i + 1}.wav`), tone(l, { head: 0.2, tail: 0.3 })); });
  if (consent) writeFileSync(join(dir, 'consent.md'), 'My own recording. I agree to it being dubbed.\n');
  return dir;
}
/** Where the sound of a wav starts and ends, in seconds (first and last sample over -50 dB). */
function soundOf(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const s = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
  const loud = (i) => Math.abs(s[i]) > 0.003;
  const runs = [];
  let a = -1, last = -1;
  for (let i = 0; i < s.length; i++) {
    if (!loud(i)) continue;
    if (a < 0) a = i;
    else if (i - last > RATE * 0.04) { runs.push([a / RATE, last / RATE]); a = i; }
    last = i;
  }
  if (a >= 0) runs.push([a / RATE, last / RATE]);
  return { seconds: s.length / RATE, runs };
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} is not within ${tol} of ${b}`);

test('first step: writes dub.json with the lines to translate, and keeps it unless --force', () => {
  const dir = started('first', []);
  const doc = readJson(join(dir, 'dub.json'));
  assert.equal(doc.kind, 'dub-lines');
  assert.equal(doc.language, 'en');
  assert.equal(doc.duration, 5.9);
  assert.deepEqual(doc.lines.map((l) => [l.id, l.start, l.end, l.text, l.say, l.file]), [[1, 1, 2.5, 'so we start here.', '', 'lines/01.wav'], [2, 4, 5.9, 'then the plan is simple.', '', 'lines/02.wav']]);
  assert.match(doc.note, /never from another translation/);
  assert.ok(doc.material.note);
  const again = mm(['footage', 'dub', join(dir, 'words.json'), '--out', dir]);
  assert.equal(again.status, 2);
  assert.match(again.out, /may hold your translations/);
  assert.equal(mm(['footage', 'dub', join(dir, 'words.json'), '--out', dir, '--force']).status, 0);
  assert.equal(mm(['footage', 'dub', join(dir, 'words.json'), '--out', dir, '--force', '--to', 'English!']).status, 2);
});

test('apply refuses, and writes nothing, without a consent note or with a line file missing', () => {
  const bare = started('no-consent', [1.5, 1.9], { consent: false });
  const a = mm(['footage', 'dub', '--apply', bare]);
  assert.equal(a.status, 2);
  assert.match(a.out, /no consent note/);
  const half = started('half', [1.5, null]);
  const b = mm(['footage', 'dub', '--apply', half]);
  assert.equal(b.status, 2);
  assert.match(b.out, /1 of 2 lines have no sound file yet: lines\/02\.wav/);
  for (const d of [bare, half]) assert.deepEqual(readdirSync(d).filter((f) => /^dub\..*(wav|report)/.test(f)), []);
});

test('apply: a longer line is played faster into its slot, a fitting one is left alone, and the file says ai-dubbed', () => {
  const dir = started('fit', [1.5, 2.85]);   // line 2: 2.85 s into 1.9 s is 1.5 times
  const r = mm(['footage', 'dub', '--apply', dir]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /fitted 2 lines into 5\.9 s: 1 played faster or slower, 0 borrowed the pause after, 0 trimmed/);
  assert.match(r.out, /may sound hurried/);
  assert.match(r.out, /label: Say "AI dubbed"/);
  const rep = readJson(join(dir, 'dub.report.json'));
  assert.equal(rep.file, 'dub.en.ai-dubbed.wav');
  assert.equal(rep.voice, 'synthetic');
  assert.equal(rep.consent, 'consent.md');
  assert.deepEqual(rep.lines.map((l) => [l.speed, l.borrowS, l.trimS]), [[1, 0, 0], [1.5, 0, 0]]);
  assert.equal(rep.lines[1].rushed, true);
  assert.equal(rep.words, null);
  const s = soundOf(join(dir, rep.file));
  near(s.seconds, 5.9, 0.001);
  assert.equal(s.runs.length, 2);
  near(s.runs[0][0], 1, 0.01, 'line 1 starts at its slot (the silent head of its file is not part of it)');
  near(s.runs[0][1], 2.5, 0.01);
  near(s.runs[1][0], 4, 0.02);
  near(s.runs[1][1], 5.9, 0.03, 'line 2 ends with its slot');
});

test('apply: a line too long for 1.6 times borrows the pause, is trimmed past it, and the command exits 1', () => {
  const dir = started('trim', [3.2, 1.9]);   // line 1: 3.2 s into 1.5 s; 2 s at 1.6; the pause to line 2 lends 1.45 s
  const far = started('far', [1.5, 4]);       // line 2: 4 s into 1.9 s; 2.5 s at 1.6; nothing after it to borrow
  const a = mm(['footage', 'dub', '--apply', dir]);
  assert.equal(a.status, 0, a.out);
  const ra = readJson(join(dir, 'dub.report.json'));
  assert.deepEqual([ra.lines[0].speed, ra.lines[0].borrowS, ra.lines[0].trimS], [1.6, 0.5, 0]);
  near(soundOf(join(dir, ra.file)).runs[0][1], 3, 0.03, 'line 1 runs half a second into the pause');
  const b = mm(['footage', 'dub', '--apply', far]);
  assert.equal(b.status, 1, b.out);
  assert.match(b.out, /line 2 \(lines\/02\.wav\) lost its last 0\.6 s/);
  const rb = readJson(join(far, 'dub.report.json'));
  assert.deepEqual([rb.lines[1].speed, rb.lines[1].borrowS, rb.lines[1].trimS], [1.6, 0, 0.6]);
  near(soundOf(join(far, rb.file)).seconds, 5.9, 0.001);
});

test('apply: with every line\'s words beside it, the dub has its words; --recorded and --original change the name and the mix', () => {
  const dir = started('words', [1.5, 2.85], { to: null });
  writeFileSync(join(dir, 'lines', '01.words.json'), JSON.stringify(W(['here', 0.2, 0.5], ['we', 0.9, 0.3], ['go.', 1.3, 0.4])));
  writeFileSync(join(dir, 'lines', '02.words.json'), JSON.stringify({ words: W(['the', 0.2, 0.3], ['plan.', 1.7, 1.2]) }));
  const original = join(dir, 'original.wav');
  writeFileSync(original, tone(6.5, { hz: 110 }));
  const r = mm(['footage', 'dub', '--apply', dir, '--recorded', '--original', original, '--out', join(dir, 'out')]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /the original voice stays under the dub, 18 dB lower/);
  const rep = readJson(join(dir, 'out', 'dub.report.json'));
  assert.equal(rep.file, 'dub.dubbed.wav');
  assert.equal(rep.label, 'Dubbed');
  assert.equal(rep.words, 'dub.dubbed.words.json');
  assert.equal(rep.bed.mixed, true);
  assert.equal(rep.duration, 6.5);
  const words = readJson(join(dir, 'out', rep.words)).words;
  assert.deepEqual(words.map((w) => w.text), ['here', 'we', 'go.', 'the', 'plan.']);
  near(words[0].start, 1, 0.001);
  near(words[3].start, 4, 0.001);
  near(words[4].start, 5, 0.001, 'a word 1.5 s into a line played 1.5 times as fast is 1 s into its slot');
  assert.ok(existsSync(join(dir, 'out', rep.file)));
  near(soundOf(join(dir, 'out', rep.file)).seconds, 6.5, 0.001);
});

test('usage: the two forms do not mix', () => {
  assert.equal(mm(['footage', 'dub']).status, 2);
  assert.equal(mm(['footage', 'dub', '--apply', TMP, '--to', 'en']).status, 2);
  assert.equal(mm(['footage', 'dub', join(TMP, 'x.json'), '--recorded']).status, 2);
  assert.match(mm(['footage', 'dub', '--apply', join(TMP, 'nowhere')]).out, /cannot read/);
});
