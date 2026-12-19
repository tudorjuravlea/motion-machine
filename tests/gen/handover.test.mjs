// `mm gen import --kind voice|sfx|music` (SPEC §8): a voice, effect or music file fetched outside this tool (through a connector, so mm never
// holds a key) is handed over with its script, its words and the route it came by. Nothing is sent: with --file the network is never touched.
// The imported voice is read by W-VOICE-SCRIPT as a generated one is, W-GEN-BRAND leaves it alone, and the words land beside it in the bare shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MP3, makePiece, readJson, runGen } from './_harness.mjs';
import wVoiceScript from '../../scripts/check/W-VOICE-SCRIPT.mjs';
import { offBrand } from '../../scripts/check/W-GEN-BRAND.mjs';

const SCRIPT = 'We shipped 3 builds in two days.';
const HEARD = [{ text: 'We', start: 0.1, end: 0.3 }, { text: 'shipped', start: 0.3, end: 0.8 }, { text: 'three', start: 0.8, end: 1.1 }, { text: 'builds', start: 1.1, end: 1.5 }, { text: 'in', start: 1.5, end: 1.6 }, { text: 'two', start: 1.6, end: 1.8 }, { text: 'days', start: 1.8, end: 2.3 }];
const WHISPERX = { language: 'en', word_segments: HEARD.map((w) => ({ word: w.text, start: w.start, end: w.end, score: 0.9 })) };

function withFiles(words = WHISPERX) {
  const piece = makePiece();
  writeFileSync(join(piece, 'vo.mp3'), MP3);
  writeFileSync(join(piece, 'heard.json'), JSON.stringify(words));
  writeFileSync(join(piece, 'script.txt'), `${SCRIPT}\n`);
  return piece;
}
const gen = (piece, extra, o) => runGen(['import', '--piece', piece, '--name', 'vo', '--file', join(piece, 'vo.mp3'), ...extra], o);

test('--kind voice with the script and its words: the record carries request.text, the words land beside it bare, and nothing leaves the machine', async () => {
  const piece = withFiles();
  const r = await gen(piece, ['--kind', 'voice', '--text', SCRIPT, '--words', join(piece, 'heard.json'), '--via', 'a speech connector']);
  assert.equal(r.code, 0, r.err);
  assert.equal(r.calls.length, 0, 'no network');
  const sc = readJson(join(piece, 'assets/gen/vo.gen.json'));
  assert.equal(sc.kind, 'import');
  assert.equal(sc.role, 'voice');
  assert.equal(sc.request.text, SCRIPT);
  assert.equal(sc.via, 'a speech connector');
  assert.equal(sc.words, 'assets/gen/vo.words.json');
  assert.deepEqual(readJson(join(piece, 'assets/gen/vo.words.json')), HEARD, 'the bare [{ text, start, end }] shape, whatever came in');
  assert.deepEqual(readFileSync(join(piece, 'assets/gen/vo.mp3')), MP3);
  assert.match(r.out, /vo\.words\.json/);
});

test('the route never changes the licence: with no provider it stays unknown, with one it is generated, via or not', async () => {
  const piece = withFiles();
  assert.equal((await gen(piece, ['--kind', 'voice', '--via', 'a speech connector'])).code, 0);
  assert.equal(readJson(join(piece, 'assets/gen/vo.licence.json')).licence, 'unknown');
  assert.equal(readJson(join(piece, 'assets/gen/vo.licence.json')).via, undefined);
  assert.equal((await runGen(['import', '--piece', piece, '--name', 'vo2', '--file', join(piece, 'vo.mp3'), '--kind', 'sfx', '--provider', 'elevenlabs', '--via', 'x'])).code, 0);
  assert.equal(readJson(join(piece, 'assets/gen/vo2.licence.json')).licence, 'generated');
});

test('--text-file reads the script from a file', async () => {
  const piece = withFiles();
  assert.equal((await gen(piece, ['--kind', 'voice', '--text-file', join(piece, 'script.txt')])).code, 0);
  assert.equal(readJson(join(piece, 'assets/gen/vo.gen.json')).request.text, SCRIPT);
});

test('--words and --text are for a voice: with no --kind voice, or another kind, they are refused and nothing is written', async () => {
  const piece = withFiles();
  for (const extra of [['--words', join(piece, 'heard.json')], ['--text', 'hello'], ['--text-file', join(piece, 'script.txt')], ['--kind', 'sfx', '--words', join(piece, 'heard.json')], ['--kind', 'music', '--text', 'hi']]) {
    const r = await gen(piece, extra);
    assert.equal(r.code, 2, extra.join(' '));
    assert.match(r.err, /--kind voice/);
  }
  assert.equal(existsSync(join(piece, 'assets/gen/vo.mp3')), false);
  const both = await gen(piece, ['--kind', 'voice', '--text', 'a', '--text-file', join(piece, 'script.txt')]);
  assert.equal(both.code, 2);
  assert.match(both.err, /--text or --text-file/);
});

test('--kind takes voice, sfx or music, an audio file, and a words file that holds words', async () => {
  const piece = withFiles();
  let r = await gen(piece, ['--kind', 'image']);
  assert.equal(r.code, 2); assert.match(r.err, /--kind takes voice, sfx or music/);
  writeFileSync(join(piece, 'pic.png'), Buffer.from('x'));
  r = await runGen(['import', '--piece', piece, '--name', 'pic', '--file', join(piece, 'pic.png'), '--kind', 'sfx']);
  assert.equal(r.code, 2); assert.match(r.err, /audio/);
  writeFileSync(join(piece, 'bad.json'), JSON.stringify({ nope: 1 }));
  r = await gen(piece, ['--kind', 'voice', '--words', join(piece, 'bad.json')]);
  assert.equal(r.code, 2); assert.match(r.err, /--words/);
  r = await gen(piece, ['--kind', 'voice', '--words', join(piece, 'missing.json')]);
  assert.equal(r.code, 2); assert.match(r.err, /--words/);
});

test('--kind sfx and music record the role and the route, and a plan names what would be written', async () => {
  const piece = withFiles();
  const plan = await gen(piece, ['--kind', 'music', '--plan', '--json']);
  assert.equal(plan.code, 0);
  assert.equal(JSON.parse(plan.out).plan.role, 'music');
  assert.equal(existsSync(join(piece, 'assets/gen/vo.mp3')), false);
  assert.equal((await gen(piece, ['--kind', 'music', '--via', 'a music connector'])).code, 0);
  const sc = readJson(join(piece, 'assets/gen/vo.gen.json'));
  assert.deepEqual([sc.role, sc.via, sc.request], ['music', 'a music connector', undefined]);
});

test('W-VOICE-SCRIPT reads an imported voice as a generated one: against its words, a changed figure or a wrong word warns; W-GEN-BRAND leaves it alone', async () => {
  const good = withFiles();
  assert.equal((await gen(good, ['--kind', 'voice', '--text', SCRIPT, '--words', join(good, 'heard.json')])).code, 0);
  const ok = await wVoiceScript({ dir: good, style: {} });
  assert.equal(ok.status, 'PASS', JSON.stringify(ok));
  assert.deepEqual(ok.evidence.voices.map((v) => [v.file, v.wer]), [['assets/gen/vo.mp3', 0]]);

  const bad = withFiles({ words: HEARD.map((w) => (w.text === 'three' ? { ...w, text: 'five' } : w)) });
  assert.equal((await gen(bad, ['--kind', 'voice', '--text', SCRIPT, '--words', join(bad, 'heard.json')])).code, 0);
  const warned = await wVoiceScript({ dir: bad, style: {} });
  assert.equal(warned.status, 'WARN');
  assert.match(warned.evidence.reason, /figure changed.*three.*five/);

  const none = withFiles();
  assert.equal((await gen(none, ['--kind', 'voice', '--text', SCRIPT])).code, 0);
  assert.equal((await wVoiceScript({ dir: none, style: {} })).status, 'SKIP', 'a voice handed over with no words is not heard back');

  assert.deepEqual(offBrand({ dir: good, story: { audio: { track: 'assets/gen/vo.mp3' } }, style: {} }), []);
});
