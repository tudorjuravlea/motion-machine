// The scored review of a piece (`mm score`, the studio's Review panel): the gate's report (out/check.json) and the
// finished file's report (out/export-qa.json), read as they are, become one score, a verdict, six areas, an ordered
// list of what to fix and what could not be checked. Pure: it takes the two parsed reports and touches no file.
//
//   scoreReview({ check, qa, format }) -> { format, percent, got, of, verdict, stops, areas, fixes, good, notChecked }
//
// A row scores PASS 2, WARN 1, FAIL 0, out of 2. A SKIP row is left out of the total and listed under notChecked
// with its reason. Rows of another format are ignored; rows with one id and format are merged (the worst status
// wins, the earliest instant is kept). The verdict is `not-checked` when nothing was scored, `not-ready` with any
// FAIL or under 70 %, `fix-first` from 70 to under 90 %, `ready` from 90 %.
// scoreText(result) is the same report as plain lines for a terminal.

/** The six areas in report order. `brand` takes every id the others do not list. */
export const AREAS = [
  { id: 'opening', title: 'The opening', ids: ['W-HOOK', 'W-ARC', 'W-OPEN-LINE', 'QA-OPEN', 'QA-LEAD', 'QA-FIRST-WORD'] },
  { id: 'pacing', title: 'Pacing', ids: ['W-DEAD', 'W-PACE', 'W-RHYTHM', 'W-HOLD', 'W-LENGTH', 'W-RATE', 'QA-STILL', 'QA-SLIDESHOW', 'QA-FROZEN', 'QA-SILENCE', 'QA-TAIL'] },
  { id: 'words', title: 'Words on screen', ids: ['G-EDGE', 'W-ZONE', 'G-LEGIBLE', 'G-OVERLAP', 'W-READ', 'W-READS', 'W-CAPTION', 'W-FACE', 'W-CONTRAST', 'W-CLAIM'] },
  { id: 'sync', title: 'Sync', ids: ['W-ANCHOR', 'W-CUE', 'W-BEAT', 'W-VOICE-END', 'W-SEAM', 'QA-SYNC', 'QA-SEAM'] },
  { id: 'sound', title: 'Sound and file', ids: ['W-LOUDNESS', 'G-PEAK', 'W-MIX', 'W-AUDIBLE', 'W-QUIET', 'QA-LEVEL', 'QA-MONO', 'QA-PHONE', 'QA-QUIET', 'QA-END', 'QA-AUDIO', 'QA-STREAM', 'QA-SIZE', 'QA-FPS', 'QA-COLOUR', 'QA-DURATION', 'QA-FRAMES', 'QA-BITRATE', 'QA-KEYFRAMES', 'QA-BLACK', 'QA-FLASH', 'QA-DECODE'] },
  { id: 'brand', title: 'Brand and craft', ids: ['W-FORMAT'] },
];

const POINTS = { PASS: 2, WARN: 1, FAIL: 0 };
const RANK = { FAIL: 3, WARN: 2, PASS: 1, SKIP: 0 };
const FIX_ORDER = ['opening', 'sound', 'words', 'sync', 'pacing', 'brand'];   // what a viewer meets first, then what is quickest to settle
const COMMAND_IDS = ['QA-LEVEL', 'QA-COLOUR', 'QA-KEYFRAMES', 'W-LOUDNESS', 'G-PEAK'];   // a re-run of `mm sound` or `mm export` fixes these

const areaOf = (id) => AREAS.find((a) => a.ids.includes(id))?.id ?? 'brand';
const effortOf = (id) => (COMMAND_IDS.some((p) => id.startsWith(p)) ? 'command' : 'edit');

/** The instant (seconds) a row points at, or null. */
function instantOf(ev = {}) {
  const t = [ev.instant, Array.isArray(ev.at) ? ev.at[0] : ev.at, ev.spans?.[0]?.start, ev.faults?.[0]?.start].find((x) => typeof x === 'number' && Number.isFinite(x));
  return t ?? null;
}

/** The rows of one format, merged by id: { id, status, evidence, at }. */
function merged(rows, format) {
  const byId = new Map();
  for (const r of rows) {
    const own = r.format ?? r.evidence?.format;
    if (own && own !== format) continue;
    const at = instantOf(r.evidence), cur = byId.get(r.id);
    if (!cur) { byId.set(r.id, { id: r.id, status: r.status, evidence: r.evidence ?? {}, at }); continue; }
    if (RANK[r.status] > RANK[cur.status]) { cur.status = r.status; cur.evidence = r.evidence ?? {}; }
    if (at != null && (cur.at == null || at < cur.at)) cur.at = at;
  }
  return [...byId.values()];
}

const reasonOf = (r) => r.evidence.reason ?? r.evidence.message ?? r.id;

const passes = (n) => (n === 1 ? 'the 1 check passes' : `all ${n} checks pass`);

export function scoreReview({ check = null, qa = null, format }) {
  const checkRows = check?.rules ?? [];
  const files = (qa?.files ?? []).filter((f) => f.format === format);
  const rows = merged([...checkRows, ...files.flatMap((f) => f.checks ?? [])], format);
  const scored = rows.filter((r) => r.status in POINTS);
  const got = scored.reduce((s, r) => s + POINTS[r.status], 0), of = scored.length * 2;
  const pct = (g, o) => (o ? Math.round((100 * g) / o) : null);
  const percent = pct(got, of);
  const stops = scored.filter((r) => r.status === 'FAIL').map((r) => r.id);
  const verdict = !of ? 'not-checked' : stops.length || percent < 70 ? 'not-ready' : percent < 90 ? 'fix-first' : 'ready';

  const areas = AREAS.map(({ id, title }) => {
    const mine = scored.filter((r) => areaOf(r.id) === id);
    const g = mine.reduce((s, r) => s + POINTS[r.status], 0), o = mine.length * 2;
    const worst = mine.filter((r) => r.status !== 'PASS').sort((a, b) => RANK[b.status] - RANK[a.status])[0];
    return { id, title, got: g, of: o, percent: pct(g, o), line: !o ? 'not checked' : worst ? reasonOf(worst) : passes(mine.length) };
  });

  const fixes = scored.filter((r) => r.status === 'FAIL' || r.status === 'WARN').map((r) => ({
    id: r.id, area: areaOf(r.id), status: r.status, ...(r.at != null ? { at: r.at } : {}), ...(r.evidence.selector ? { selector: r.evidence.selector } : {}),
    what: reasonOf(r), ...(r.evidence.fix ? { fix: r.evidence.fix } : {}), effort: effortOf(r.id),
  })).sort((a, b) => (RANK[b.status] - RANK[a.status]) || (FIX_ORDER.indexOf(a.area) - FIX_ORDER.indexOf(b.area)) || ((a.at ?? Infinity) - (b.at ?? Infinity)) || ((a.effort === 'command') - (b.effort === 'command')));

  const good = areas.filter((a) => a.of && a.percent === 100).slice(0, 3).map((a) => `${a.title}: ${passes(a.of / 2)}`);

  const notChecked = rows.filter((r) => r.status === 'SKIP').map((r) => ({ id: r.id, why: r.evidence.reason ?? 'no reason given', ...(r.evidence.how ? { how: r.evidence.how } : {}) }));
  if (!files.length) notChecked.push({ id: 'file', why: 'the finished file has not been checked', how: 'export the film' });
  if (!check) notChecked.push({ id: 'gate', why: 'the gate has not run', how: 'run the gate' });
  notChecked.push({ id: 'listening', why: 'nothing here can hear the film: the checks measure when sound starts and how loud it is, not how it sounds', how: 'play it once on a phone speaker' });

  return { format, percent, got, of, verdict, stops, areas, fixes, good, notChecked };
}

const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const HEAD = { ready: 'Ready to post', 'fix-first': 'Post after the fixes below', 'not-ready': 'Not ready' };

/** The review as plain lines for a terminal. */
export function scoreText(r) {
  const out = [r.verdict === 'not-checked' ? 'Not checked yet' : `${HEAD[r.verdict]}: ${r.percent}% (${r.got} of ${r.of} points, ${r.of / 2} checks)`];
  if (r.stops.length) out.push(`Stops: ${r.stops.join(', ')}`);
  out.push('');
  const w = Math.max(...r.areas.map((a) => a.title.length));
  for (const a of r.areas) out.push(a.of ? `${a.title.padEnd(w)}  ${`${a.percent}%`.padStart(4)}  ${`${a.got} of ${a.of}`.padEnd(7)}  ${a.line}` : `${a.title.padEnd(w)}  not checked`);
  if (r.fixes.length) {
    out.push('', 'Fix first');
    r.fixes.forEach((f, i) => {
      out.push(`  ${i + 1}. ${(f.at != null ? clock(f.at) : '').padEnd(7)} ${f.what}${f.effort === 'command' ? ' (one command)' : ''}`);
      if (f.fix) out.push(`       fix: ${f.fix}`);
    });
  }
  if (r.good.length) out.push('', 'Already good', ...r.good.map((g) => `  ${g}`));
  const open = r.notChecked.filter((n) => n.how), rest = r.notChecked.length - open.length;   // the ones a person can act on; the rest did not apply to this piece
  out.push('', 'Not checked', ...open.map((n) => `  ${n.id}: ${n.why} (${n.how})`));
  if (rest) out.push(`  ${rest} other check${rest > 1 ? 's' : ''} did not run on this piece (--json lists why)`);
  return out.join('\n');
}
