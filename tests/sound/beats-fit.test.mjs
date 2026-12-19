// `mm beats fit` (SPEC §8, §9): music fitted to a length on bar lines. A synthetic click track of known tempo (120 BPM, first click at 0.25 s,
// the downbeat of every bar accented) is fitted to several lengths; the output is the target long (within a frame at 30 fps), every join lands
// on a downbeat (a loud click) within 5 ms, the fitted grid's downbeats are the clicks found in the output, and the record beside it names the
// source, its sha256 and the bars kept and carries the source's licence record. An unusable grid is refused with the fade-only alternative.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeStereo } from '../../scripts/lib/audio-decode.mjs';
import { main as fit } from '../../scripts/beats-fit.mjs';
import { plan } from '../../scripts/mm.mjs';

const SR = 48000, BAR = 2, FIRST = 0.25, SECONDS = 24;
const TMP = mkdtempSync(join(tmpdir(), 'mm-beats-fit-'));
const TRACK = join(TMP, 'music.wav');
const grid = (n = SECONDS) => {
  const beats = []; for (let t = FIRST; t < n; t += 0.5) beats.push(Math.round(t * 1000) / 1000);
  return { bpm: 120, usable: true, beats, downbeats: beats.filter((_, i) => i % 4 === 0), offsetS: FIRST, durationS: n };
};
const GRID = join(TMP, 'music.beats.json');

before(() => {
  // a click every half second, a loud one on the first of four, over a soft pad
  const k = `floor((t-${FIRST})/0.5)`, gain = `if(eq(mod(${k},4),0),0.9,0.5)`;
  const expr = `if(gte(t,${FIRST}),exp(-mod(t-${FIRST},0.5)*60)*sin(2*PI*1000*t)*${gain},0)+0.03*sin(2*PI*110*t)`;
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${SECONDS}`, '-c:a', 'pcm_s16le', TRACK]).status, 0);
  writeFileSync(GRID, JSON.stringify(grid()));
  writeFileSync(join(TMP, 'music.licence.json'), JSON.stringify({ source: 'made for the tests', licence: 'own', licenceUrl: null, author: null, credit: null, providerPage: null, retrieved: new Date().toISOString().slice(0, 10) }));
});
after(() => rmSync(TMP, { recursive: true, force: true }));

async function run(args) {
  const out = [], err = [];
  const code = await fit(args, { out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}
/** The onsets of the loud clicks (downbeats) and of every click, found in a decoded file: first sample over the level, one per click. */
function clicks([l], loud) {
  const found = [];
  for (let i = 1; i < l.length; i++) if (Math.abs(l[i]) > loud && (!found.length || i / SR - found.at(-1) > 0.25)) found.push(i / SR);
  return found;
}
const seconds = (file) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout);

for (const [name, to] of [['shorter than the track, not a whole number of bars', 13.2], ['a whole number of bars', 12.25], ['longer than the track: bars repeat', 41.7]]) {
  test(`fitted to ${to} s (${name}): the length is the target, every join is on a downbeat, the grid is the clicks`, async () => {
    const out = join(TMP, `fit-${to}.wav`);
    const r = await run([TRACK, '--to', String(to), '--grid', GRID, '--out', out]);
    assert.equal(r.code, 0, r.err);
    assert.ok(Math.abs(seconds(out) - to) <= 1 / 30, `${seconds(out)} s for ${to} s`);
    const rec = JSON.parse(readFileSync(join(TMP, `fit-${to}.fit.json`), 'utf8'));
    const [l, rr] = await decodeStereo(out, SR);
    const loud = clicks([l], 0.5);
    assert.ok(rec.joins.length >= 1 || to < 13, 'a fit that drops or repeats a bar joins');
    for (const j of rec.joins) assert.ok(loud.some((t) => Math.abs(t - j.atS) <= 0.005), `join at ${j.atS} s has no downbeat within 5 ms (clicks ${loud.slice(0, 8).join(', ')})`);
    const fitted = JSON.parse(readFileSync(join(TMP, `fit-${to}.beats.json`), 'utf8'));
    assert.equal(fitted.usable, true);
    assert.equal(fitted.bpm, 120);
    for (const d of fitted.downbeats) assert.ok(loud.some((t) => Math.abs(t - d) <= 0.005), `fitted downbeat ${d} s is no click`);
    assert.equal(fitted.downbeats.length, loud.length, 'every loud click is a downbeat of the grid, and the grid has no other');
    for (const b of fitted.beats.filter((x) => x < to - 1.1)) assert.ok(clicks([l], 0.25).some((t) => Math.abs(t - b) <= 0.005), `fitted beat ${b} s is no click`);
    // the last downbeat is the last one before the target, and the end fades to silence
    assert.ok(fitted.downbeats.at(-1) <= to - 0.5 + 1e-6 && fitted.downbeats.at(-1) > to - 0.5 - BAR - 0.1);
    assert.ok(Math.abs(l.at(-1)) < 1e-3 && Math.abs(rr.at(-1)) < 1e-3, 'it ends faded');
    assert.equal(rec.bars.length, rec.bars.filter((b) => Number.isInteger(b)).length);
    assert.equal(fitted.downbeats.length, rec.bars.length + 1, 'the bars kept, and the downbeat the last one ends on');
  });
}

test('the record names the source and its sha256, the bars kept and the joins; the source\'s licence record is copied so the asset audit still passes', async () => {
  const out = join(TMP, 'rec.wav');
  assert.equal((await run([TRACK, '--to', '9', '--grid', GRID, '--out', out])).code, 0);
  const rec = JSON.parse(readFileSync(join(TMP, 'rec.fit.json'), 'utf8'));
  assert.equal(rec.source.file, 'music.wav');
  assert.equal(rec.source.sha256, createHash('sha256').update(readFileSync(TRACK)).digest('hex'));
  assert.equal(rec.mode, 'bars');
  assert.equal(rec.to, 9);
  assert.equal(rec.grid, 'rec.beats.json');
  assert.deepEqual(rec.bars.slice(0, 2), [0, 1], 'the opening bars are kept');
  assert.deepEqual(JSON.parse(readFileSync(join(TMP, 'rec.licence.json'), 'utf8')), JSON.parse(readFileSync(join(TMP, 'music.licence.json'), 'utf8')));
  const { auditAssets } = await import('../../scripts/lib/licence.mjs');
  mkdirSync(join(TMP, 'assets'), { recursive: true });
  assert.deepEqual(auditAssets({ dir: TMP, story: { audio: { music: { track: 'rec.wav' } } } }), [], 'the fitted file has no problem the source had not');
  void existsSync;
});

test('an unusable grid is refused with the fade-only alternative; --fade-only trims and fades without one', async () => {
  const bad = join(TMP, 'bad.beats.json');
  writeFileSync(bad, JSON.stringify({ ...grid(), usable: false }));
  const out = join(TMP, 'bad.wav');
  const r = await run([TRACK, '--to', '10', '--grid', bad, '--out', out]);
  assert.equal(r.code, 1);
  assert.match(r.err, /not usable/);
  assert.match(r.err, /--fade-only/);
  assert.equal(existsSync(out), false, 'nothing is written');
  const noBars = join(TMP, 'nobars.beats.json');
  writeFileSync(noBars, JSON.stringify({ beats: [0.25, 0.75, 1.25] }));
  assert.match((await run([TRACK, '--to', '10', '--grid', noBars, '--out', out])).err, /downbeats/);

  const f = join(TMP, 'fade.wav');
  const ok = await run([TRACK, '--to', '10', '--fade-only', '--out', f]);
  assert.equal(ok.code, 0, ok.err);
  assert.ok(Math.abs(seconds(f) - 10) <= 1 / 30);
  const [l] = await decodeStereo(f, SR);
  const rms = (a, b) => Math.sqrt(l.slice(Math.round(a * SR), Math.round(b * SR)).reduce((s, x) => s + x * x, 0) / ((b - a) * SR));
  assert.ok(rms(9.8, 10) < rms(5, 5.2) / 10, 'the last second fades');
  const rec = JSON.parse(readFileSync(join(TMP, 'fade.fit.json'), 'utf8'));
  assert.equal(rec.mode, 'fade-only');
  assert.equal(rec.source.sha256, createHash('sha256').update(readFileSync(TRACK)).digest('hex'));
  assert.equal(existsSync(join(TMP, 'fade.licence.json')), true);
  const longer = await run([TRACK, '--to', '40', '--fade-only', '--out', join(TMP, 'x.wav')]);
  assert.equal(longer.code, 1);
  assert.match(longer.err, /shorter than/);
});

test('with no grid file the grid is detected (mm beats); usage mistakes exit 2; the verb is routed as `mm beats fit`', async () => {
  const kick = join(fileURLToPath(new URL('../../fixtures/sound/out/music-120-kick.wav', import.meta.url)));
  const { ensureMusic } = await import('../../fixtures/sound/setup.mjs');
  ensureMusic();
  const out = join(TMP, 'detected.wav');
  const r = await run([kick, '--to', '6', '--out', out]);
  assert.equal(r.code, 0, r.err);
  assert.ok(Math.abs(seconds(out) - 6) <= 1 / 30);
  assert.ok(existsSync(join(TMP, 'detected.beats.json')));
  for (const args of [[], [TRACK], [TRACK, '--to', '0'], [TRACK, '--to', 'x'], [TRACK, '--to', '5', '--nope'], [join(TMP, 'none.wav'), '--to', '5']]) assert.equal((await run(args)).code, 2, args.join(' '));
  assert.deepEqual(plan(['beats', 'fit', 'a.wav', '--to', '5']), { script: 'beats-fit.mjs', args: ['a.wav', '--to', '5'], label: 'beats fit' });
  assert.deepEqual(plan(['beats', 'a.wav']), { script: 'beats.mjs', args: ['a.wav'], label: 'beats' });
});
