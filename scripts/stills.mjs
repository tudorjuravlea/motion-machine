// mm stills [piece] [--format 16x9]: every rest, every mid-entrance, a 12-frame strip through each
// move, a contact sheet and a phone-width sheet (SPEC §8).
//   out/stills/*.png · out/stills/strip-*.png · out/stills/stills.json · out/contact.png · out/phone.png
// mm stills [piece] --at 0,2.5,9 | --count 6: the instants asked for and nothing else (SPEC §8).
//   out/at/NN-<t>.png · out/at.png · out/at.json (each tile's instant, scene and place in out/at.png)
// `photograph` is shared with pattern-stills.mjs.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { openPiece, framePng } from './lib/browser.mjs';
import { composeSheet } from './lib/sheet.mjs';
import { UsageError, resolvePiece, runMain, slug } from './lib/cli.mjs';

export const PHONE_TILE = 378;
export const STRIP_FRAMES = 12;
/** The most instants one `--at` or `--count` run photographs: one sheet a reader can still take in. */
export const AT_MAX = 24;

const r3 = (x) => Math.round(x * 1000) / 1000;
const pad = (n) => String(n).padStart(2, '0');
const nameOf = (selector = '') => {
  const m = /data-scene="([^"]+)"\](?: \[data-slot="([^"]+)"\])?/.exec(selector);
  return m ? [m[1], m[2]].filter(Boolean).join('/') : selector;
};

/**
 * The instants worth photographing, from a schedule (plain JSON: events, rests, kind).
 * Mid-entrances are the midpoints of every `arrive` event and of every transition that takes time,
 * one per distinct instant. Strips cover every `move` event (camera moves and emphasis).
 */
export function momentsOf(sched) {
  const deck = sched.kind === 'deck';
  const unit = deck ? 'press' : 's';
  const rests = sched.rests.map((t, i) => ({ kind: 'rest', t, label: `rest ${i} · ${deck ? 'press ' : ''}${r3(t)}${deck ? '' : 's'}` }));
  const mids = [], seen = new Set(), strips = [];
  for (const e of sched.events) {
    const from = deck ? e.from : e.t, to = deck ? e.to : e.t + (e.d ?? 0);
    if ((e.kind === 'arrive' || e.screen || (e.kind === 'cut' && e.d > 0)) && to > from) {   // a screen action gets a mid too
      const t = r3((from + to) / 2);
      if (seen.has(t)) continue;
      seen.add(t);
      mids.push({ kind: 'mid', t, label: `mid ${e.kind === 'cut' ? 'cut' : (e.fx ?? e.pattern ?? '').split('/').pop()} ${nameOf(e.selector)} · ${deck ? 'press ' : ''}${t}${deck ? '' : unit}` });
    } else if (e.kind === 'move' && to > from) {
      strips.push({ from, to, name: `${nameOf(e.selector)} ${e.pattern ?? ''}`.trim() });
    }
  }
  return { rests, mids, strips };
}

/** Photographs a piece opened by `openPiece`: returns tiles (rests then mid-entrances) and strips. */
export async function photograph(opened) {
  const sched = await opened.page.evaluate(() => {
    const s = window.mm.schedule;
    return { kind: s.kind, rests: s.rests, events: s.events, duration: s.duration ?? null, presses: s.presses ?? null };
  });
  const { rests, mids, strips } = momentsOf(sched);
  const tiles = [];
  for (const m of [...rests, ...mids]) tiles.push({ ...m, png: await framePng(opened.page, m.t) });
  const stripSheets = [];
  for (const [i, s] of strips.entries()) {
    const frames = [];
    for (let k = 0; k < STRIP_FRAMES; k++) {
      const t = s.from + ((s.to - s.from) * k) / (STRIP_FRAMES - 1);
      frames.push({ png: await framePng(opened.page, t), label: `${k + 1}/${STRIP_FRAMES} · ${r3(t)}` });
    }
    stripSheets.push({ name: s.name, index: i, frames, from: s.from, to: s.to });
  }
  return { tiles, rests: rests.length, midEntrances: mids.length, strips: stripSheets, kind: sched.kind };
}

export async function stills(dir, { format } = {}) {
  const opened = await openPiece(dir, { format });
  try {
    const shot = await photograph(opened);
    const outDir = join(dir, 'out'), frames = join(outDir, 'stills');
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
    shot.tiles.forEach((t, i) => writeFileSync(join(frames, `${pad(i + 1)}-${t.kind}-${slug(t.t)}.png`), t.png));
    const stripFiles = [];
    for (const s of shot.strips) {
      const sheet = await composeSheet(s.frames, { columns: 6, tileWidth: 320, browser: opened.browser });
      const file = join(frames, `strip-${pad(s.index + 1)}-${slug(s.name)}.png`);
      writeFileSync(file, sheet.png);
      stripFiles.push(file);
    }
    const contact = await composeSheet(shot.tiles, { columns: 4, tileWidth: 480, browser: opened.browser });
    const phone = await composeSheet(shot.tiles, { columns: 5, tileWidth: PHONE_TILE, gap: 8, margin: 8, browser: opened.browser });
    writeFileSync(join(outDir, 'contact.png'), contact.png);
    writeFileSync(join(outDir, 'phone.png'), phone.png);
    const summary = {
      format: opened.format, kind: shot.kind, rests: shot.rests, midEntrances: shot.midEntrances, strips: stripFiles.length,
      contact: { file: 'out/contact.png', width: contact.width, height: contact.height, tiles: contact.tiles },
      phone: { file: 'out/phone.png', width: phone.width, height: phone.height, tileWidth: PHONE_TILE, tiles: phone.tiles },
    };
    writeFileSync(join(frames, 'stills.json'), JSON.stringify(summary, null, 2) + '\n');
    return summary;
  } finally {
    await opened.close();
  }
}

/**
 * The instants `--at` (a comma-separated list) or `--count` (that many, evenly spread, both ends
 * included) asks for: seconds of a film or loop, presses of a deck. `--at` keeps the order typed and
 * may name a part-way press; `--count` on a deck lands on whole presses, each once, since a deck rests
 * only there (SPEC §10). A request that cannot be met throws a UsageError. Without `sched` (kind,
 * duration, presses) only the request itself is judged, which needs no piece.
 */
export function instantsOf({ at, count }, sched) {
  if (at !== undefined && count !== undefined) throw new UsageError('--at and --count are two ways to choose the instants: give one');
  const deck = sched?.kind === 'deck', end = sched ? (deck ? sched.presses : sched.duration) : Infinity;
  if (count !== undefined) {
    const n = /^\d+$/.test(count) ? Number(count) : NaN;
    if (!(n >= 2 && n <= AT_MAX)) throw new UsageError(`--count takes a whole number from 2 to ${AT_MAX}, not "${count}"`);
    return sched ? [...new Set(Array.from({ length: n }, (_, i) => (deck ? Math.round((i * end) / (n - 1)) : r3((i * end) / (n - 1)))))] : null;
  }
  const typed = String(at).split(',').map((s) => s.trim());
  const bad = typed.find((s) => !/^\d+(\.\d+)?$/.test(s));
  if (bad !== undefined) throw new UsageError(`--at takes numbers separated by commas (seconds, or presses for a deck), not "${bad}"`);
  if (typed.length > AT_MAX) throw new UsageError(`--at takes at most ${AT_MAX} instants, not ${typed.length}`);
  const ts = typed.map(Number), past = ts.find((t) => t > end);
  if (past !== undefined) throw new UsageError(`--at ${past} is past the end of the piece (${end} ${deck ? 'presses' : 's'})`);
  return ts;
}

/** The id of the scene `t` belongs to, or null: a film scene owns [start, end), a deck scene the presses (start, end], as the kit draws them. */
export function sceneAt(sched, t) {
  return (sched.scenes ?? [])[ownerAt(sched, t)]?.id ?? null;
}
const ownerAt = (sched, t) => {
  const sc = sched.scenes ?? [];
  if (sched.kind === 'deck') return t === 0 ? 0 : sc.findIndex((s) => Math.ceil(t) > s.start && Math.ceil(t) <= s.end);
  const i = sc.findIndex((s) => t >= s.start && t < s.end);
  return i < 0 ? sc.length - 1 : i;
};

/** The id of the scene still leaving at `t`, or null: while a timed cut plays the kit draws the scene before it too (SPEC §6). */
export function leavingAt(sched, t) {
  const sc = sched.scenes ?? [], i = ownerAt(sched, t), d = sc[i]?.cut?.d ?? 0;
  if (i < 1 || !(d > 0)) return null;
  const n = Math.ceil(t);
  const cutting = sched.kind === 'deck' ? n === sc[i].start + 1 && (t - (n - 1)) * sched.pressLengths[n] < d : t < sc[i].start + d;   // the kit's own comparisons
  return cutting ? sc[i - 1].id : null;
}

/**
 * `--at` / `--count`: photographs the instants asked for into out/at/, composes out/at.png and writes
 * out/at.json, whose `bounds` are the places the sheet's own layout gave its tiles. The regular stills are not touched.
 */
export async function stillsAt(dir, { format, at, count } = {}) {
  instantsOf({ at, count });   // a bad request is refused before a browser exists
  const opened = await openPiece(dir, { format });
  try {
    const sched = await opened.page.evaluate(() => {
      const s = window.mm.schedule;
      return { kind: s.kind, duration: s.duration ?? null, presses: s.presses ?? null, scenes: s.scenes.map(({ id, start, end, cut }) => ({ id, start, end, cut: { d: cut.d } })), pressLengths: s.pressLengths ?? null };
    });
    const deck = sched.kind === 'deck';
    const outDir = join(dir, 'out'), frames = join(outDir, 'at');
    const tiles = [];
    for (const [i, t] of instantsOf({ at, count }, sched).entries()) {
      const scene = sceneAt(sched, t), leaving = leavingAt(sched, t);
      tiles.push({ index: i + 1, t, scene, leaving, label: `${deck ? `press ${t}` : `${t}s`}${scene ? ` · ${leaving ? `${leaving} → ` : ''}${scene}` : ''}`, file: `out/at/${pad(i + 1)}-${slug(t)}.png`, png: await framePng(opened.page, t) });
    }
    const sheet = await composeSheet(tiles, { columns: 4, tileWidth: 480, browser: opened.browser });
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
    for (const t of tiles) writeFileSync(join(dir, t.file), t.png);
    writeFileSync(join(outDir, 'at.png'), sheet.png);
    const summary = {
      piece: opened.story.id, format: opened.format, kind: sched.kind,
      sheet: { file: 'out/at.png', width: sheet.width, height: sheet.height },
      tiles: tiles.map(({ png, ...t }, i) => (({ x, y, w, h }) => ({ ...t, bounds: { x, y, width: w, height: h } }))(sheet.tiles[i])),
    };
    writeFileSync(join(outDir, 'at.json'), JSON.stringify(summary, null, 2) + '\n');
    return summary;
  } finally {
    await opened.close();
  }
}

runMain(import.meta, async () => {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { format: { type: 'string' }, at: { type: 'string' }, count: { type: 'string' } } });
  const dir = resolvePiece(positionals[0]);
  if (values.at !== undefined || values.count !== undefined) {
    const a = await stillsAt(dir, values);
    console.log(`stills: ${a.tiles.length} ${a.tiles.length === 1 ? 'instant' : 'instants'} (${a.format})`);
    console.log(['out/at.png', 'out/at.json', ...a.tiles.map((t) => t.file)].map((f) => `  ${join(dir, f)}`).join('\n'));
    return 0;
  }
  const s = await stills(dir, { format: values.format });
  console.log(`stills: ${s.rests} rests, ${s.midEntrances} mid-entrances, ${s.strips} strips (${s.format})`);
  console.log(`  ${join(dir, 'out/contact.png')}\n  ${join(dir, 'out/phone.png')}`);
  return 0;
});
