// W-FORMAT (SPEC §3a, §7): a piece with a format.json still follows it. The fixture format and content (fixtures/format/) are built once into a piece
// (no gate, no browser: scripts/format-build.mjs `buildPiece`), the rule must pass on it, and then each kind of drift is made by editing the built
// story (or, for the rules of the film, the format.json beside it) and must warn once, naming the scene and what the format asks. A piece with no format.json is SKIP.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { buildPiece } from '../../scripts/format-build.mjs';
import W from '../../scripts/check/W-FORMAT.mjs';
import { prepare } from './_timing-snapshot.mjs';

const REL = `.tmp-format-check-${process.pid}`;
const DIR = join(ROOT, REL);
let built, story, formatFile, format;
const clone = (x) => structuredClone(x);

before(async () => {
  built = await buildPiece({ format: 'fixtures/format/format.json', content: 'fixtures/format/content.json', style: 'editorial', id: `format-check-${process.pid}`, dir: REL, fps: 30 });
  story = JSON.parse(readFileSync(join(DIR, 'story.json'), 'utf8'));
  formatFile = join(DIR, 'format.json');
  format = JSON.parse(readFileSync(formatFile, 'utf8'));
});
after(() => rmSync(DIR, { recursive: true, force: true }));

/** The verdict on the piece with its story edited by `edit` and its format.json edited by `fmt`; the format.json is put back after. */
async function verdict(edit = () => {}, fmt = () => {}) {
  const s = clone(story), f = clone(format);
  edit(s); fmt(f);
  writeFileSync(formatFile, JSON.stringify(f));
  try {
    const ctx = (await prepare(REL, { story: s }))[s.formats[0]];
    return await W(ctx);
  } finally { writeFileSync(formatFile, JSON.stringify(format)); }
}
const reasons = (v) => (v.evidence.all ?? []).map((x) => x.reason);
const only = async (kind, edit, fmt, re) => {
  const v = await verdict(edit, fmt);
  assert.equal(v.status, 'WARN', JSON.stringify(v.evidence));
  const mine = (v.evidence.all ?? []).filter((x) => x.kind === kind);
  assert.equal(mine.length, 1, `one finding of kind ${kind}: ${reasons(v).join(' | ')}`);
  assert.match(mine[0].reason, re);
  assert.equal(v.evidence.all.length, 1, `nothing else drifted: ${reasons(v).join(' | ')}`);
  return mine[0];
};

test('a piece built from its format passes', async () => {
  assert.equal(built.notes.length, 0, built.notes.join('; '));
  const v = await verdict();
  assert.equal(v.status, 'PASS', JSON.stringify(v.evidence));
  assert.equal(v.evidence.format, 'fixture-two-parts');
});

test('a piece with no format.json is skipped, with the reason', async () => {
  const v = await W({ dir: join(ROOT, 'fixtures/kit-smoke') });
  assert.equal(v.status, 'SKIP');
  assert.match(v.evidence.reason, /no format\.json/);
});

test('a scene with no part, and a scene with a part the format does not have', async () => {
  await only('part', (s) => { delete s.scenes[2].part; }, undefined, /scene list-2 has no part; the format fixture-two-parts has claim, list/);
  await only('part', (s) => { s.scenes[2].part = 'outro'; }, undefined, /scene list-2 names the part "outro", which the format fixture-two-parts does not have \(claim, list\)/);
});

test('the order of the parts broken names the scene and what the format expects', async () => {
  const v = await verdict((s) => { s.scenes[1].part = 'claim'; });   // the scene's own layout, cut and length then differ from its new part's too
  const order = v.evidence.all.filter((x) => x.kind === 'order');
  assert.equal(order.length, 1);
  assert.match(order[0].reason, /scene list-1 \(claim\) breaks the order: the format expects list/);
  assert.equal(order[0].scene, 'list-1');
  assert.equal(order[0].instant, 3);
});

test('a scene whose layout, frame, scheme, move or cut differs from its part', async () => {
  const f = await only('layout', (s) => { s.scenes[0].layout = 'layouts/title-stack'; }, undefined, /scene claim-1 \(claim\) uses layouts\/title-stack; the format asks layouts\/statement/);
  assert.equal(f.scene, 'claim-1');
  assert.equal(f.instant, 0);
  assert.equal(f.selector, '[data-scene="claim-1"]');
  await only('frame', (s) => { s.scenes[0].frame = 'side'; }, undefined, /scene claim-1 \(claim\) has frame "side"; the format asks null/);
  await only('scheme', (s) => { s.scenes[2].scheme = undefined; }, undefined, /scene list-2 \(list\) has scheme base; the format asks inverse/);
  await only('scheme', (s) => { s.scenes[1].scheme = 'inverse'; }, undefined, /scene list-1 \(list\) has scheme inverse; the format asks base/);
  await only('move', (s) => { s.scenes[0].move = 'moves/pull-back'; }, undefined, /scene claim-1 \(claim\) moves with moves\/pull-back; the format asks moves\/push-in/);
  await only('move', (s) => { s.scenes[1].move = 'moves/push-in'; }, undefined, /scene list-1 \(list\) moves with moves\/push-in; the format asks no move/);
  await only('cut', (s) => { s.scenes[1].cut = 'transitions/hard-cut'; }, undefined, /scene list-1 \(list\) is cut in with transitions\/hard-cut; the format asks transitions\/crossfade/);
});

test('a cut outside cuts.allow is named as that', async () => {
  const v = await verdict((s) => { s.scenes[1].cut = 'transitions/wipe'; });
  assert.ok(reasons(v).some((r) => /scene list-1 \(list\) is cut in with transitions\/wipe, which is not one of the cuts the format allows \(transitions\/hard-cut, transitions\/crossfade\)/.test(r)), reasons(v).join(' | '));
});

test('a slot that enters, leaves or is emphasised another way, with its instant and selector', async () => {
  const f = await only('enter', (s) => { s.scenes[1].beats[0].fx = 'entrances/pop'; }, undefined, /scene list-1, slot headline: enters with entrances\/pop; the format asks entrances\/rise/);
  assert.equal(f.selector, '[data-scene="list-1"] [data-slot="headline"]');
  assert.equal(f.instant, 3);
  await only('exit', (s) => { s.scenes[0].beats[1].exit = 'exits/fade-out'; }, undefined, /scene claim-1, slot sub: leaves with exits\/fade-out; the format asks no exit/);
  await only('emphasis', (s) => { s.scenes[1].beats[1].emphasis = 'emphasis/shine'; }, undefined, /scene list-1, slot item-1: emphasis emphasis\/shine; the format asks none/);
  await only('enter', (s) => { s.scenes[1].beats[2].fx = 'entrances/fade'; }, undefined, /scene list-1, slot item-2: enters with entrances\/fade; the format asks entrances\/rise/);
});

test('a slot that holds for holdS and then leaves is not missing its exit in a scene too short for the hold', async () => {
  const hold = (f) => { f.parts.claim.slots.headline.exit = 'exits/fade-out'; f.parts.claim.slots.headline.holdS = 5; };
  assert.equal((await verdict(undefined, hold)).status, 'PASS');
  await only('exit', undefined, (f) => { hold(f); f.parts.claim.slots.headline.holdS = 1; }, /scene claim-1, slot headline: leaves with nothing; the format asks exits\/fade-out/);
});

test('a style or a scene that changes what the format keeps is named, with what stays', async () => {
  const styleFile = join(DIR, 'style.json'), style = JSON.parse(readFileSync(styleFile, 'utf8'));
  const worn = async (fn, re) => {
    const s = clone(style); fn(s);
    writeFileSync(styleFile, JSON.stringify(s));
    try { await only('fixed', undefined, undefined, re); } finally { writeFileSync(styleFile, JSON.stringify(style)); }
  };
  await worn((s) => { s.patterns = { 'moves/push-in': { to: 1.4 } }; }, /the style sets to of moves\/push-in to 1\.4, not 1\.06; the format keeps it: the camera pushes in on the claim/);
  await worn((s) => { s.motion.frameHold = 3; }, /the style sets motion\.frameHold to 3, not 1; the format keeps it: drawn on every frame/);
  const f = await only('fixed', (s) => { s.scenes[0].moveParams = { to: 1.2 }; }, undefined, /scene claim-1 sets to of moves\/push-in to 1\.2, not 1\.06/);
  assert.equal(f.scene, 'claim-1');
});

test('a scene outside its part\'s length', async () => {
  await only('length', (s) => { s.scenes[0].duration = 4.5; s.scenes[2].duration = 3.5; }, undefined, /scene claim-1 \(claim\) lasts 4\.5 s; the format asks 2 to 4 s/);
});

test('a film, a kind or a shape outside what the format fits', async () => {
  await only('fits', (s) => { s.scenes[0].duration = 4; s.scenes[1].duration = 6; s.scenes[2].duration = 6; s.scenes[1].beats = s.scenes[1].beats.slice(0, 2); }, (f) => { f.fits.lengthS = [8, 15]; f.parts.list.lengthS = [3, 6]; }, /the film lasts 16 s; the format fits 8 to 15 s/);
  await only('fits', () => {}, (f) => { f.fits.formats = ['9x16']; }, /the piece is made for 16x9; the format fits 9x16/);
});

test('captions shown where the format hides them, and missing where it shows them', async () => {
  await only('captions', (s) => { s.scenes[0].beats.push({ at: 0, slot: 'caption', fx: 'text/caption-karaoke' }); }, undefined, /scene claim-1 \(claim\) shows captions; the format shows none/);
  const v = await verdict(undefined, (f) => { f.captions = { show: 'always', fx: 'text/caption-karaoke' }; f.fits.voice = 'optional'; });
  assert.equal(v.status, 'WARN');
  assert.equal(v.evidence.all.length, 3);
  assert.match(v.evidence.all[0].reason, /scene claim-1 \(claim\) has no captions; the format shows them/);
});

test('the opening: words not on the first frame, and nothing changing in the first seconds', async () => {
  await only('opening', (s) => { s.scenes[0].beats[0].at = 0.3; delete s.scenes[0].beats[0].params; }, undefined, /the first words \(slot headline of scene claim-1\) are not on the first frame \(at 0\.3 s, not instant\); the format asks for words from the first frame/);
  await only('opening', undefined, (f) => { f.opening.changeByS = 0.4; }, /nothing changes in the first 0\.4 s/);   // the second words arrive at 0.5 s
});

// a beat grid, as `mm beats` writes it: a beat every half second, the first at 0.2 s, so the cuts at 3 s and 8 s are 200 ms and 300 ms off the grid
const withGrid = (s) => { s.audio = { ...(s.audio ?? {}), beats: 'grid.json' }; };
const grid = () => writeFileSync(join(DIR, 'grid.json'), JSON.stringify({ bpm: 120, usable: true, beats: Array.from({ length: 30 }, (_, i) => 0.2 + i * 0.5), downbeats: Array.from({ length: 8 }, (_, i) => 0.2 + i * 2) }));

test('with a usable beat grid, cuts or arrivals off it name the worst three with their distance', async () => {
  grid();
  const f = await only('beat', (s) => { withGrid(s); s.scenes[1].duration = 5.3; }, (x) => { x.beat = { cuts: 'beat', arrivals: 'free', toleranceMs: 80, share: 0.5 }; }, /0 of 2 cuts are within 80 ms of the beats; the format asks 50 %; furthest: the cut at 3 s 200 ms, the cut at 8\.3 s 100 ms/);
  assert.deepEqual(f.worst.map((w) => w.ms), [200, 100]);
  assert.equal(f.instant, 3);
  const ok = await verdict((s) => { withGrid(s); s.scenes[1].duration = 5; }, (x) => { x.beat = { cuts: 'beat', arrivals: 'free', toleranceMs: 400, share: 0.5 }; });
  assert.equal(ok.status, 'PASS', JSON.stringify(ok.evidence));
  const arrivals = await verdict(withGrid, (x) => { x.beat = { cuts: 'free', arrivals: 'beat', toleranceMs: 20, share: 0.9 }; });
  assert.equal(arrivals.status, 'WARN');
  assert.match(arrivals.evidence.all[0].reason, /arrivals are within 20 ms of the beats; the format asks 90 %; furthest: /);
  const bar = await verdict(withGrid, (x) => { x.beat = { cuts: 'bar', arrivals: 'free', toleranceMs: 80, share: 1 }; });
  assert.match(bar.evidence.all[0].reason, /of the bar lines/);
});

test('with no beat grid the beat rule has nothing to judge', async () => {
  const v = await verdict(undefined, (x) => { x.beat = { cuts: 'bar', arrivals: 'beat', toleranceMs: 80, share: 1 }; });
  assert.equal(v.status, 'PASS');
});

test('more sound cues in a scene than the format allows, and any cue when it has none', async () => {
  await only('sound', undefined, (f) => { f.sound.cues = { perSceneMax: 2 }; }, /scene list-1 has 3 sound cues; the format allows 2 in a scene/);
  const v = await verdict(undefined, (f) => { f.sound.cues = 'none'; });
  assert.equal(v.status, 'WARN');
  assert.ok(reasons(v).some((r) => /scene list-1 has 3 sound cues; the format has none/.test(r)));
});

test('music missing when the format requires it', async () => {
  await only('music', undefined, (f) => { f.fits.music = 'required'; }, /the format requires music, and the piece has none/);
});

test('several drifts are listed, the first as the reason with a count of the rest', async () => {
  const v = await verdict((s) => { s.scenes[0].layout = 'layouts/title-stack'; s.scenes[1].cut = 'transitions/hard-cut'; });
  assert.equal(v.status, 'WARN');
  assert.match(v.evidence.reason, /\(\+1 more\)$/);
  assert.equal(v.evidence.all.length, 2);
});

test('a part whose frame is keyed by shape: each shape of the story is judged on the frame it draws, the variant\'s or the scene\'s', async () => {
  const file = join(DIR, 'story.json');
  const asked = { '16x9': 'side', '9x16': { mode: 'bottom', size: 0.6 } };
  const run = async (tall) => {
    const s = clone(story);
    s.scenes[0].frame = 'side';
    s.scenes[0].variants = { '9x16': { frame: tall } };
    writeFileSync(file, JSON.stringify(s));   // the rule reads the story as written: the checked one has its variants resolved
    return verdict((x) => { x.scenes[0] = s.scenes[0]; }, (f) => { f.parts.claim.frame = asked; });
  };
  try {
    const ok = await run(asked['9x16']);
    assert.equal(ok.status, 'PASS', JSON.stringify(ok.evidence));
    const drift = await run('hero');
    assert.equal(drift.status, 'WARN');
    assert.deepEqual(reasons(drift).filter((r) => /frame/.test(r)), ['scene claim-1 (claim) has frame "hero" in 9x16; the format asks {"mode":"bottom","size":0.6}']);
  } finally { writeFileSync(file, JSON.stringify(story)); }
});
