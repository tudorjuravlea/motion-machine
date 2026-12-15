#!/usr/bin/env node
// `mm motion compare` (SPEC §13): a finished film read the same way as its reference
// (scripts/capture-motion.mjs: cuts, cut kinds, shot lengths, arrivals) and the two readings paired
// event by event, so "it moves like the reference" is a table and not an impression. Grammar only,
// never content (H-REF): only times, lengths and kinds are printed or written.
//
//   node scripts/compare-motion.mjs --ref <video> --film <video> [--tolerance 0.08] [--out <dir>] [--json]
//
// Both films go through the same decode and analysis, so a film compared with itself differs
// nowhere: every difference in the table belongs to the films, not to the reading.
//   1. Events are paired nearest first: a cut with a cut, an arrival with an arrival, starts at most
//      PAIR_WINDOW_S apart. An event with no partner is a row of its own ("only in the reference",
//      "only in the film"): something moves in one film where the other is still.
//   2. A pair is the same when its start and its length each differ by the bar or less, and for a
//      cut when the kind (and direction) is the same. The bar is --tolerance, and never finer than
//      two frames of the slower film: a reading cannot place an event closer than that.
//   3. Times are absolute, from each film's first frame. A film of another length, or one with an
//      added opening, differs on every row after it: that is the finding, it is not corrected.
// Exit 0 when every row is the same, 1 when any differs, 2 on a setup error.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyse, deriveMotion, extractFrames } from './capture-motion.mjs';

export const TOLERANCE_S = 0.08;     // two frames at 25 fps; provisional (SPEC §12), not a measure of what a viewer notices
export const PAIR_WINDOW_S = 0.5;    // events further apart than this are not the same event

const round = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n;
const kindLabel = (c) => (c.direction ? `${c.kind} (${c.direction})` : c.kind);

const cutsOf = (r) => r.analysis.cuts.map((c) => ({ t: round(c.t), length: round(c.end - c.t), kind: kindLabel(c) }));
// An arrival's length is its fitted duration; a staggered group has no single one, so it is timed
// as a whole by its visible burst and says so.
const arrivalsOf = (r) => r.facts.arrivals.map((a) => (a.staggered
  ? { t: round(a.t), length: round(a.burst), kind: 'staggered group' }
  : { t: round(a.t0), length: round(a.d), kind: 'arrival' }));

/** Pairs two time-sorted event lists nearest first; each event is used once. */
function pair(ref, film) {
  const cand = [];
  ref.forEach((a, i) => film.forEach((b, j) => { const d = Math.abs(a.t - b.t); if (d <= PAIR_WINDOW_S) cand.push([d, i, j]); }));
  cand.sort((x, y) => x[0] - y[0]);
  const ofRef = new Map(), ofFilm = new Set();
  for (const [, i, j] of cand) if (!ofRef.has(i) && !ofFilm.has(j)) { ofRef.set(i, j); ofFilm.add(j); }
  return { ofRef, loneFilm: film.map((_, j) => j).filter((j) => !ofFilm.has(j)) };
}

function rowsOf(what, ref, film, tol) {
  const { ofRef, loneFilm } = pair(ref, film);
  const rows = ref.map((a, i) => {
    if (!ofRef.has(i)) return { what, t: a.t, ref: a, film: null, verdict: 'only in the reference' };
    const b = film[ofRef.get(i)];
    const startDiff = round(b.t - a.t), lengthDiff = round(b.length - a.length);
    const why = [];
    if (Math.abs(startDiff) > tol + 1e-9) why.push(`starts ${Math.abs(startDiff)} s ${startDiff > 0 ? 'late' : 'early'}`);
    if (Math.abs(lengthDiff) > tol + 1e-9) why.push(`${Math.abs(lengthDiff)} s ${lengthDiff > 0 ? 'longer' : 'shorter'}`);
    if (a.kind !== b.kind) why.push(`${b.kind}, not ${a.kind}`);
    return { what, t: a.t, ref: a, film: b, startDiff, lengthDiff, verdict: why.length ? 'different' : 'same', why: why.join('; ') };
  });
  for (const j of loneFilm) rows.push({ what, t: film[j].t, ref: null, film: film[j], verdict: 'only in the film' });
  return rows.sort((x, y) => x.t - y.t);
}

/** Compares two readings (`{ analysis, facts }` each, from analyse and deriveMotion). */
export function compareMotion(ref, film, { tolerance = TOLERANCE_S } = {}) {
  const tol = round(Math.max(tolerance, 2 / Math.min(ref.analysis.fps, film.analysis.fps)));
  const lengthDiff = round(film.analysis.duration - ref.analysis.duration);
  const length = { what: 'length', ref: round(ref.analysis.duration), film: round(film.analysis.duration), lengthDiff,
    verdict: Math.abs(lengthDiff) > tol + 1e-9 ? 'different' : 'same' };
  const rows = [...rowsOf('cut', cutsOf(ref), cutsOf(film), tol), ...rowsOf('arrival', arrivalsOf(ref), arrivalsOf(film), tol)];
  const count = (v) => rows.filter((r) => r.verdict === v).length;
  return {
    tolerance: tol, length, rows,
    counts: { same: count('same'), different: count('different'), onlyRef: count('only in the reference'), onlyFilm: count('only in the film') },
    same: length.verdict === 'same' && rows.every((r) => r.verdict === 'same'),
  };
}

const s = (x) => (x == null ? '-' : x.toFixed(2));
const signed = (x) => (x == null ? '-' : `${x > 0 ? '+' : ''}${x.toFixed(2)}`);

export function renderCompare(r, { ref = 'the reference', film = 'the film' } = {}) {
  const L = [];
  L.push('# Motion compare', '');
  L.push(`\`${basename(film)}\` read the same way as \`${basename(ref)}\`. Times in seconds from each film's first frame; a difference is the film minus the reference. A row is the same when its start and its length are each within ${r.tolerance} s, and a cut is of the same kind.`, '');
  L.push(`**${r.same ? 'Moves the same.' : 'Differs.'}** ${r.counts.same} rows the same, ${r.counts.different} different, ${r.counts.onlyRef} only in the reference, ${r.counts.onlyFilm} only in the film; length ${s(r.length.ref)} against ${s(r.length.film)} (${signed(r.length.lengthDiff)}, ${r.length.verdict}).`, '');
  L.push('| event | reference start | film start | start diff | reference length | film length | length diff | kind (reference → film) | verdict |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  const n = { cut: 0, arrival: 0 };
  for (const x of r.rows) {
    const kind = x.ref && x.film ? (x.ref.kind === x.film.kind ? x.ref.kind : `${x.ref.kind} → ${x.film.kind}`) : (x.ref ?? x.film).kind;
    L.push(`| ${x.what} ${++n[x.what]} | ${s(x.ref?.t)} | ${s(x.film?.t)} | ${signed(x.startDiff)} | ${s(x.ref?.length)} | ${s(x.film?.length)} | ${signed(x.lengthDiff)} | ${kind} | ${x.verdict}${x.why ? `: ${x.why}` : ''} |`);
  }
  if (!r.rows.length) L.push('| - | - | - | - | - | - | - | no cut and no arrival in either film | - |');
  L.push('', '## Limits', '');
  L.push('- Both films are read by `mm motion capture`\'s analysis, with its limits: arrivals that start within 0.15 s of each other count as one, so a stagger finer than that is not compared; a staggered group is timed as a whole.');
  L.push('- How far things travel, and the kind of ease, are not compared: the reading does not measure them.');
  L.push('- Times are absolute. A film of another length or with an added opening differs on every row after it; nothing is slid or rescaled to hide that.');
  L.push(`- Events more than ${PAIR_WINDOW_S} s apart are not paired: each is a row of its own.`);
  L.push(`- The bar (${TOLERANCE_S} s by default, never finer than two frames of the slower film) is provisional (SPEC §12): a place to start, not a measure of what a viewer notices.`);
  return L.join('\n') + '\n';
}

async function readFilm(file, flag) {
  if (!file || !existsSync(file)) throw Object.assign(new Error(`${flag}: film not found: ${file}`), { setup: true });
  const film = await extractFrames(file);
  if (film.frames.length < 3) throw Object.assign(new Error(`${file}: fewer than three frames decoded`), { setup: true });
  const analysis = analyse(film);
  return { analysis, facts: deriveMotion(analysis, { name: 'film', source: basename(file) }).facts };
}

const USAGE = 'usage: compare-motion --ref <video> --film <video> [--tolerance 0.08] [--out <dir>] [--json]';

function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') { o.json = true; continue; }
    if (!['--ref', '--film', '--tolerance', '--out'].includes(a)) throw Object.assign(new Error(`unexpected argument ${a}\n${USAGE}`), { setup: true });
    const v = argv[i + 1];
    if (v == null || v.startsWith('--')) throw Object.assign(new Error(`${a} needs a value`), { setup: true });
    o[a.slice(2)] = v; i++;
  }
  return o;
}

async function main(argv) {
  try {
    const o = parseArgs(argv);
    if (!o.ref || !o.film) throw Object.assign(new Error(USAGE), { setup: true });
    const tolerance = o.tolerance == null ? TOLERANCE_S : Number(o.tolerance);
    if (!(tolerance > 0 && tolerance <= 1)) throw Object.assign(new Error('--tolerance must be a number of seconds in (0, 1]'), { setup: true });
    const r = compareMotion(await readFilm(o.ref, '--ref'), await readFilm(o.film, '--film'), { tolerance });
    const md = renderCompare(r, { ref: o.ref, film: o.film });
    console.log(o.json ? JSON.stringify(r, null, 2) : md.trimEnd());
    if (o.out) {
      mkdirSync(resolve(o.out), { recursive: true });
      writeFileSync(join(o.out, 'motion-compare.md'), md);
      writeFileSync(join(o.out, 'motion-compare.json'), JSON.stringify(r, null, 2) + '\n');
      if (!o.json) console.log(`\nwrote ${join(o.out, 'motion-compare.md')}\nwrote ${join(o.out, 'motion-compare.json')}`);
    }
    return r.same ? 0 : 1;
  } catch (e) {
    console.error(`compare-motion: ${e.message}`);
    return e.setup ? 2 : 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
