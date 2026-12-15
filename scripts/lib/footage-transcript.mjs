// `mm footage transcript`: a recording is cut by editing its words as plain text. The first step writes the words
// as paragraphs (one per segment of `segmentsOf`, each on a line led by its source time [m:ss]) under a short header
// of # lines; a person deletes words, sentences or whole lines in any editor. The second step compares the edited
// text with the words it was made from, word by word (a longest common subsequence on folded words, so case,
// punctuation and diacritics changes are not deletions), and turns each run of deleted words into one cut.
//
//   a word in the edited text that matches no source word in order (typed new, retyped, moved) is an error
//   naming the word and its line: words can only be deleted, and nothing is written
//   a run of deleted words starts KEPT_BREATH_S (breathAfter) after the last kept word before it and ends DEFAULTS.lead
//   before the first kept word after it; a run at the start begins at 0, a run at the end ends at the last word's end
//   when the breath and the lead leave less than MIN_CUT_S, the cut takes the whole stretch between the kept words
//
// Pure: words in, text and cuts out. Cuts are in the shape `approvedCuts` reads, already approved (the person's deletion is the approval).
import { DEFAULTS } from './footage.mjs';
import { MIN_CUT_S, breathAfter, clock, normWord, segmentsOf } from './footage-review.mjs';

const r3 = (x) => Math.round(x * 1000) / 1000;
export const TRANSCRIPT_KIND = 'transcript-edit';
export const TRANSCRIPT_REASON = 'deleted in the transcript';
export const TRANSCRIPT_HEADER = Object.freeze([
  '# Edit this text to cut the recording by its words.',
  '# Delete words, sentences or whole lines to cut them from the video.',
  '# Do not retype, add or reorder words: only deletions are read, and any other change stops the apply step.',
  '# Lines starting with # and the [m:ss] times at the start of a line are ignored.',
  '# When you are done, run: mm footage transcript --apply <this folder>',
]);

/** A deleted-run error with an added, retyped or moved word: `word` and `line` say where; exit code 2. */
export class TranscriptEditError extends Error {
  constructor(word, line) {
    super(`line ${line}: "${word}" is not in the recording at that place; words can only be deleted, not added, retyped or moved`);
    Object.assign(this, { name: 'TranscriptEditError', exitCode: 2, word, line });
  }
}

/** The words as the apply step keeps them: { text, start, end, paragraph } with the paragraph (segment) each belongs to. */
export function sourceWords(words) {
  const out = words.map((w) => ({ text: w.text, start: w.start, end: w.end }));
  segmentsOf(words).forEach((s, p) => { for (let i = s.first; i <= s.last; i++) out[i].paragraph = p; });
  return out;
}

/** The text a person edits: the header, then one paragraph per segment, each led by its [m:ss], a blank line between. */
export function transcriptText(words) {
  const paras = [];
  for (const w of sourceWords(words)) {
    if (!paras[w.paragraph]) paras[w.paragraph] = { at: w.start, text: [] };
    paras[w.paragraph].text.push(w.text);
  }
  return `${TRANSCRIPT_HEADER.join('\n')}\n\n${paras.map((p) => `[${clock(p.at)}] ${p.text.join(' ')}`).join('\n\n')}\n`;
}

/** The words of an edited text with their line numbers (1-based): # lines and a leading [m:ss] are not words. */
export function parseTranscript(text) {
  const out = [];
  String(text).split(/\r?\n/).forEach((line, i) => {
    if (/^\s*#/.test(line)) return;
    for (const w of line.replace(/^\s*\[\d+:\d{2}\]/, '').split(/\s+/)) if (w) out.push({ text: w, line: i + 1 });
  });
  return out;
}

/** The pairs (source position, edited position) of a longest common subsequence of two lists of folded words. */
function lcs(a, b) {
  let lo = 0;
  while (lo < a.length && lo < b.length && a[lo] === b[lo]) lo++;
  let ha = a.length, hb = b.length;
  while (ha > lo && hb > lo && a[ha - 1] === b[hb - 1]) { ha--; hb--; }
  const pairs = [];
  for (let k = 0; k < lo; k++) pairs.push([k, k]);
  const n = ha - lo, m = hb - lo, w = m + 1;
  const dp = new Uint32Array((n + 1) * w);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i * w + j] = a[lo + i - 1] === b[lo + j - 1] ? dp[(i - 1) * w + j - 1] + 1 : Math.max(dp[(i - 1) * w + j], dp[i * w + j - 1]);
  const mid = [];
  for (let i = n, j = m; i > 0 && j > 0;) {
    if (a[lo + i - 1] === b[lo + j - 1]) { mid.push([lo + i - 1, lo + j - 1]); i--; j--; } else if (dp[(i - 1) * w + j] >= dp[i * w + j - 1]) i--; else j--;
  }
  pairs.push(...mid.reverse());
  for (let k = 0; k < a.length - ha; k++) pairs.push([ha + k, hb + k]);
  return pairs;
}

/**
 * The runs of source words missing from the edited ones: [{ first, last }] (indices into `sourceWords`, in order).
 * `editedWords` are { text, line } as `parseTranscript` returns. A word with nothing left after folding (a dash alone)
 * is not compared: in the source it goes with the word before it, else the one after. Throws TranscriptEditError for
 * the first edited word that no source word matches in order.
 */
export function deletedRuns(sourceWords, editedWords) {
  const src = sourceWords.map((w, i) => ({ i, t: normWord(w.text) })).filter((x) => x.t);
  const ed = editedWords.map((w) => ({ w, t: normWord(w.text) })).filter((x) => x.t);
  const pairs = lcs(src.map((x) => x.t), ed.map((x) => x.t));
  const matchedEd = new Set(pairs.map((p) => p[1])), kept = new Set(pairs.map((p) => p[0]));
  const added = ed.findIndex((_, j) => !matchedEd.has(j));
  if (added >= 0) throw new TranscriptEditError(ed[added].w.text, ed[added].w.line);
  const gone = new Array(sourceWords.length).fill(false);
  src.forEach((x, k) => { gone[x.i] = !kept.has(k); });
  const comparable = new Set(src.map((x) => x.i));
  sourceWords.forEach((_, i) => {
    if (comparable.has(i)) return;
    let p = i - 1; while (p >= 0 && !comparable.has(p)) p--;
    let n = i + 1; while (n < sourceWords.length && !comparable.has(n)) n++;
    gone[i] = p >= 0 ? gone[p] : n < sourceWords.length ? gone[n] : false;
  });
  const runs = [];
  gone.forEach((g, i) => { if (!g) return; if (runs.length && runs.at(-1).last === i - 1) runs.at(-1).last = i; else runs.push({ first: i, last: i }); });
  return runs;
}

/** The approved cuts for the runs, in source seconds, in the shape `approvedCuts` reads. A run whose stretch has no length is left out. */
export function cutsFromRuns(sourceWords, runs) {
  const out = [];
  for (const run of runs) {
    const prev = sourceWords[run.first - 1], next = sourceWords[run.last + 1], last = sourceWords[run.last];
    const stretch = { s: prev ? prev.end : 0, e: next ? next.start : last.end };
    let start = prev ? prev.end + breathAfter(prev, stretch.e - stretch.s) : 0;
    let end = next ? next.start - DEFAULTS.lead : last.end;
    // the room kept beside a neighbour never reaches into a deleted word: none of its sound may stay
    start = Math.max(stretch.s, Math.min(start, sourceWords[run.first].start)); end = Math.min(stretch.e, Math.max(end, last.end));
    if (end - start < MIN_CUT_S) { start = stretch.s; end = stretch.e; }
    if (!(end > start)) continue;
    out.push({
      id: `c${String(out.length + 1).padStart(3, '0')}`, kind: TRANSCRIPT_KIND, start: r3(start), end: r3(end),
      words: sourceWords.slice(run.first, run.last + 1).map((w) => w.text), reason: TRANSCRIPT_REASON, confidence: 1, approved: true,
    });
  }
  return out;
}
