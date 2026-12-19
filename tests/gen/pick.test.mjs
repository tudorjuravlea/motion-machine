// `mm gen pick --script <text|file> <take>…` (SPEC §8): several takes of one voice-over, each with the words heard in it beside it
// (<take>.words.json, from a transcript: nothing is transcribed here), ranked by word error rate against the script. A tie is
// broken by a changed figure (worse), then by the shorter take. A take with no words is "not heard" and cannot win. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runGen } from './_harness.mjs';

const SCRIPT = 'Open the app and press the big button. We shipped 3 builds.';
const said = (text) => text.split(' ').map((t, i) => ({ text: t, start: i * 0.3, end: i * 0.3 + 0.25 }));
const dir = mkdtempSync(join(tmpdir(), 'mm-gen-pick-'));
function take(name, text, seconds = 5) {
  const file = join(dir, `${name}.wav`);
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=300:duration=${seconds}`, file]).status, 0);
  if (text != null) writeFileSync(join(dir, `${name}.words.json`), JSON.stringify(said(text)));
  return file;
}
const pick = (args) => runGen(['pick', '--script', SCRIPT, ...args, '--json']);

test('the take that reads the script best wins; the table lists every take with its rate', async () => {
  const a = take('a', 'Open the app and push the big button We shipped three builds'), b = take('b', 'Open the app and press the big button We shipped three builds'), c = take('c', 'Open app and press big button We shipped three builds');
  const r = await pick([a, b, c]);
  assert.equal(r.code, 0, r.err);
  assert.equal(r.calls.length, 0, 'no network');
  const j = JSON.parse(r.out);
  assert.equal(j.winner, b);
  assert.deepEqual(j.takes.map((t) => [t.file, t.rank]), [[b, 1], [a, 2], [c, 3]]);
  assert.equal(j.takes[0].wer, 0);
  assert.deepEqual(j.takes[1].changed, [{ meant: 'press', said: 'push' }]);
  const text = await runGen(['pick', '--script', SCRIPT, a, b, c]);
  assert.equal(text.code, 0);
  assert.match(text.out, /winner: .*b\.wav/);
  assert.match(text.out, /a\.wav/); assert.match(text.out, /c\.wav/);
});

test('a tie on the rate goes to the take with no changed figure, then to the shorter one', async () => {
  const fig = take('fig', 'Open the app and press the big button We shipped five builds', 3);   // one changed word, and it is a figure
  const word = take('word', 'Open the app and push the big button We shipped three builds', 6); // one changed word, not a figure
  const short = take('short', 'Open the app and push the big button We shipped three builds', 4);
  let j = JSON.parse((await pick([fig, word])).out);
  assert.equal(j.winner, word, 'the changed figure is worse, though that take is shorter');
  j = JSON.parse((await pick([word, short])).out);
  assert.equal(j.winner, short, 'equal in every error: the shorter wins');
  assert.equal(j.takes[0].durationS, 4);
});

test('a take with no words file is "not heard": it is listed, ranked last and cannot win, even alone', async () => {
  const heard = take('heard', 'Open the app and push the big button We shipped three builds'), mute = take('mute', null);
  const r = await pick([mute, heard]);
  const j = JSON.parse(r.out);
  assert.equal(j.winner, heard);
  assert.deepEqual(j.takes.map((t) => [t.file === mute, t.heard]), [[false, true], [true, false]]);
  const text = await runGen(['pick', '--script', SCRIPT, mute, heard]);
  assert.match(text.out, /not heard/);
  const alone = await pick([mute]);
  assert.equal(alone.code, 1);
  assert.equal(JSON.parse(alone.out).winner, null);
});

test('--script is a file when it names one, text otherwise; usage mistakes exit 2', async () => {
  const a = take('s1', 'Open the app and press the big button We shipped three builds');
  writeFileSync(join(dir, 'script.txt'), `${SCRIPT}\n`);
  const r = await runGen(['pick', '--script', join(dir, 'script.txt'), a, '--json']);
  assert.equal(JSON.parse(r.out).takes[0].wer, 0);
  assert.equal((await runGen(['pick', a])).code, 2, 'no script');
  assert.equal((await runGen(['pick', '--script', SCRIPT])).code, 2, 'no takes');
  const gone = await runGen(['pick', '--script', SCRIPT, join(dir, 'nope.wav')]);
  assert.equal(gone.code, 2); assert.match(gone.err, /no such file/);
});
