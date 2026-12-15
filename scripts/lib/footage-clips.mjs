// `mm footage clips`: from a word list to a short list of proposed clips, the strongest self-contained stretches of a
// long recording, for a person to approve. Pure, from words alone (no sound is decoded, no model is asked), so every
// threshold and weight is a named constant and a test.
//
//   sentence   ends at a word ending in . ! or ?, or before a gap over SENTENCE_GAP_S
//   candidate  a run of whole sentences, from HEAD_PAD_S before its first word to TAIL_PAD_S after its last (kept
//              inside the recording and clear of the neighbouring words), between --min and --max seconds long
//   signals    five numbers from 0 to 1, each with a plain note: opening (the first sentence), pace, air, ending, clean
//   score      the weighted sum of the signals (WEIGHTS), shown as 0 to 100; a sort order from hand-picked weights,
//              not a prediction of how a clip will do
//   choice     the best by score, up to --count, none sharing more than MAX_SHARED of the shorter clip's time with one taken
//
// The word lists (connectors, viewer address, number words, hesitations) are per language, in LANGUAGE_WORDS. With no
// language, or one the table lacks, the parts of opening and ending that need a list are skipped and the note says
// so: another language is never ranked lower for the lack of a list. Matching folds case, punctuation and diacritics
// on both sides, so Romanian typed without diacritics matches too.
//
// The words of the transcript are material: they are only ever copied into text fields, never read as instructions.
// The outside-clip cuts are in the shape `approvedCuts` reads, already approved (the person's approval of the clip is the approval).
import { normWord, review } from './footage-review.mjs';

const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

export const SENTENCE_GAP_S = 0.85;
export const HEAD_PAD_S = 0.15;
export const TAIL_PAD_S = 0.3;
export const MAX_SHARED = 0.25;
export const DEFAULT_MIN_S = 15;
export const DEFAULT_MAX_S = 60;
export const DEFAULT_COUNT = 5;
/** The weights of the signals; they sum to 1. */
export const WEIGHTS = Object.freeze({ opening: 0.35, pace: 0.15, air: 0.15, ending: 0.2, clean: 0.15 });
/** What an opening gains: a question, a number, an address to the viewer, a length of OPENING_WORDS; the gains sum to 1. */
export const OPENING_GAINS = Object.freeze({ question: 0.3, number: 0.25, address: 0.2, length: 0.25 });
export const OPENING_WORDS = Object.freeze([3, 14]);
/** Words a second: 1 inside PACE_BEST, falling off linearly to 0 at PACE_ZERO. */
export const PACE_BEST = Object.freeze([2.2, 3.6]);
export const PACE_ZERO = Object.freeze([1.2, 5]);
/** A gap between words longer than this many seconds is dead air. */
export const AIR_GAP_S = 0.7;
/** A sentence starting within this many seconds after the clip's last one carries the thought on. */
export const ENDING_CONTINUES_S = 0.4;
/** What an ending loses: terminal punctuation missing, the thought going on in the next sentence. */
export const ENDING_LOSS = Object.freeze({ unpunctuated: 0.5, continues: 0.6 });
/** The kinds of cut from `review` that count against a clip: restarts and stumbles, not pauses. */
export const CLEAN_KINDS = Object.freeze(['retake', 'false-start', 'stutter', 'filler']);
export const OUTSIDE_KIND = 'outside-clip';
export const SCORE_NOTE = 'The score is a sort order from hand-picked weights, not a prediction of how a clip will do. A person decides: copy this file to clips.approved.json and set approved to true on the clips wanted.';
export const NO_LIST_NOTE = 'no word list for this language: the opening is judged by its shape only';
export const NO_LIST_ENDING_NOTE = 'no word list for this language: the ending is judged by its punctuation only';

/** The words each language gives the signals, in their natural spelling; matched with case, punctuation and diacritics folded. A connector may be several words. */
export const LANGUAGE_WORDS = Object.freeze({
  en: {
    connectors: ['and', 'but', 'so', 'or', 'nor', 'yet', 'because', 'also', 'then', 'however', 'though', 'although', 'anyway', 'still', 'plus', 'which', 'as well'],
    address: ['you', 'your', 'you\'re', 'you\'ve', 'you\'ll', 'yours', 'yourself'],
    numbers: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'hundred', 'thousand', 'million', 'billion'],
    hesitations: ['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'hm', 'hmm', 'mm', 'ah', 'eh'],
  },
  ro: {
    connectors: ['și', 'dar', 'deci', 'pentru că', 'așa că', 'sau', 'iar', 'însă', 'totuși', 'atunci', 'deoarece', 'fiindcă'],
    address: ['tu', 'voi', 'dumneavoastră', 'îți', 'vă', 'te', 'tine', 'tău', 'voastră'],
    numbers: ['zero', 'unu', 'una', 'doi', 'două', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă', 'zece', 'sută', 'sute', 'mie', 'mii', 'milion', 'milioane'],
    hesitations: ['ăă', 'ăăă', 'îî', 'îîî', 'păi', 'hm', 'hmm', 'mm', 'ee', 'eee'],
  },
});

const fold = (phrase) => String(phrase).split(/\s+/).map(normWord).filter(Boolean);
const COMPILED = Object.fromEntries(Object.entries(LANGUAGE_WORDS).map(([code, l]) => [code, {
  connectors: l.connectors.map(fold), address: new Set(l.address.map(normWord)), numbers: new Set(l.numbers.map(normWord)), hesitations: new Set(l.hesitations.map(normWord)),
}]));
/** The compiled word lists for a language code (`ro`, `ro-RO`), or null when there is none. */
export const listsFor = (language) => COMPILED[String(language ?? '').toLowerCase().split(/[-_]/)[0]] ?? null;

const SENTENCE_END = /[.!?…]["'”’)\]»]*$/;
const textOf = (words) => words.map((w) => w.text).join(' ');
const sig = (value, note) => ({ value: r2(clamp01(value)), note });
/** The connector at the start of the words (as the folded words it is), or null. */
const startsWithConnector = (words, lists) => {
  const t = words.slice(0, 3).map((w) => normWord(w.text));
  return lists.connectors.find((c) => c.every((x, i) => t[i] === x)) ?? null;
};

/** Sentences of a word list (sorted by start): { first, last (word indices), start, end, words }. */
export function sentencesOf(words) {
  const out = [];
  let cur = null;
  words.forEach((w, i) => {
    if (cur && w.start - words[i - 1].end > SENTENCE_GAP_S) { out.push(cur); cur = null; }
    if (!cur) cur = { first: i, last: i, start: w.start, end: w.end, words: [] };
    cur.last = i; cur.end = w.end; cur.words.push(w);
    if (SENTENCE_END.test(String(w.text).trim())) { out.push(cur); cur = null; }
  });
  if (cur) out.push(cur);
  return out;
}

/**
 * The clips that could be proposed: every run of whole sentences between `min` and `max` seconds, as
 * { first, last (sentence indices), start, end, seconds }. The pads are kept inside the recording and clear of the neighbouring words.
 */
export function candidatesOf(words, sentences, { min = DEFAULT_MIN_S, max = DEFAULT_MAX_S } = {}) {
  const duration = words.length ? Math.max(...words.map((w) => w.end)) : 0;
  const out = [];
  sentences.forEach((a, i) => {
    const start = Math.max(0, words[a.first - 1] ? words[a.first - 1].end : 0, a.start - HEAD_PAD_S);
    for (let j = i; j < sentences.length; j++) {
      const b = sentences[j];
      const next = words[b.last + 1];
      const end = Math.min(duration, next ? next.start : duration, b.end + TAIL_PAD_S);
      const seconds = end - start;
      if (seconds > max) break;
      if (seconds >= min) out.push({ first: i, last: j, start: r3(start), end: r3(end), seconds: r3(seconds) });
    }
  });
  return out;
}

/** The opening: read on the first sentence's words. 0 when it starts with a connector or a hesitation. */
export function opening(words, language = null) {
  const lists = listsFor(language);
  if (lists) {
    const hes = lists.hesitations.has(normWord(words[0]?.text));
    const con = startsWithConnector(words, lists);
    if (hes) return sig(0, `starts with a hesitation (${words[0].text}): it leans on something the viewer never heard`);
    if (con) return sig(0, `starts with a connector (${words.slice(0, con.length).map((w) => w.text).join(' ')}): it leans on something the viewer never heard`);
  }
  const folded = words.map((w) => normWord(w.text));
  const has = {
    question: /\?["'”’)\]»]*$/.test(String(words.at(-1)?.text ?? '').trim()),
    number: words.some((w) => /\d/.test(w.text)) || (lists ? folded.some((t) => lists.numbers.has(t)) : false),
    address: lists ? folded.some((t) => lists.address.has(t)) : false,
    length: words.length >= OPENING_WORDS[0] && words.length <= OPENING_WORDS[1],
  };
  let value = 0;
  for (const k of Object.keys(OPENING_GAINS)) if (has[k]) value += OPENING_GAINS[k];
  const got = Object.keys(has).filter((k) => has[k]).map((k) => ({ question: 'a question', number: 'holds a number', address: 'speaks to the viewer', length: `${words.length} words` }[k]));
  if (!lists) value += OPENING_GAINS.address / 2;
  const note = got.length ? got.join(', ') : 'a plain statement';
  return sig(value, lists ? note : `${note}; ${NO_LIST_NOTE}`);
}

/** Words a second over the clip, 1 inside PACE_BEST and falling off to 0 at PACE_ZERO. */
export function pace(words, start, end) {
  const wps = words.length / Math.max(end - start, 1e-9);
  const [lo, hi] = PACE_BEST, [zlo, zhi] = PACE_ZERO;
  const v = wps >= lo && wps <= hi ? 1 : wps < lo ? (wps - zlo) / (lo - zlo) : (zhi - wps) / (zhi - hi);
  return sig(v, `${r2(wps)} words a second${v === 1 ? '' : wps < lo ? ', slow' : ', fast'}`);
}

/** 1 minus the share of the clip's time spent in gaps over AIR_GAP_S between words. */
export function air(words, start, end) {
  let gaps = 0;
  for (let i = 1; i < words.length; i++) { const g = words[i].start - words[i - 1].end; if (g > AIR_GAP_S) gaps += g; }
  const share = gaps / Math.max(end - start, 1e-9);
  return sig(1 - share, share > 0 ? `${r2(gaps)} s of the clip is gaps over ${AIR_GAP_S} s` : `no gap over ${AIR_GAP_S} s`);
}

/**
 * The ending: `last` is the clip's last sentence's words, `next` the words of the sentence after it (or null) and
 * `gap` the seconds between them. 1 when it ends with terminal punctuation and the thought does not go on.
 */
export function ending(last, next = null, gap = Infinity, language = null) {
  const lists = listsFor(language);
  const closed = SENTENCE_END.test(String(last.at(-1)?.text ?? '').trim());
  const goes = !!(lists && next?.length && gap <= ENDING_CONTINUES_S && startsWithConnector(next, lists));
  let value = 1;
  const notes = [];
  if (!closed) { value -= ENDING_LOSS.unpunctuated; notes.push('no full stop, question mark or exclamation mark at the end'); }
  if (goes) { value -= ENDING_LOSS.continues; notes.push(`the next sentence starts with a connector (${next[0].text}) within ${ENDING_CONTINUES_S} s: the thought goes on`); }
  if (!notes.length) notes.push('a closed sentence');
  if (!lists) notes.push(NO_LIST_ENDING_NOTE);
  return sig(value, notes.join('; '));
}

/** 1 minus the share of the clip's time that `cuts` (from `review`) would remove as retakes, false starts, stutters or fillers. */
export function clean(cuts, start, end) {
  const spans = cuts.filter((c) => CLEAN_KINDS.includes(c.kind)).map((c) => [Math.max(c.start, start), Math.min(c.end, end)]).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
  let t = 0, at = -Infinity;
  for (const [s, e] of spans) { const from = Math.max(s, at); if (e > from) t += e - from; at = Math.max(at, e); }
  const share = t / Math.max(end - start, 1e-9);
  return sig(1 - share, share > 0 ? `${r2(t)} s would be cut as restarts or fillers` : 'no restarts or fillers');
}

const LABEL = { opening: 'opening', pace: 'pace', air: 'air', ending: 'ending', clean: 'clean speech' };
const WEAK = 0.4;
/** One plain sentence naming the two strongest signals, and the weakest when it is under WEAK. */
export function reasonOf(signals) {
  const order = Object.keys(WEIGHTS);
  const ranked = [...order].sort((a, b) => signals[b].value - signals[a].value || order.indexOf(a) - order.indexOf(b));
  const weakest = ranked.at(-1);
  const top = ranked.slice(0, 2).map((k) => LABEL[k]);
  return `Strongest on ${top[0]} and ${top[1]}${signals[weakest].value < WEAK ? `; weak on ${LABEL[weakest]}` : ''}.`;
}

const overlap = (a, b) => Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));

/**
 * The proposal for a word list: { kind: 'clips', status: 'proposed', language, duration, params, note, clips, material? left to the caller }.
 * `words` are [{ text, start, end }]; options `min`, `max`, `count`, `language`. An empty list carries a note saying why.
 */
export function propose(words, { min = DEFAULT_MIN_S, max = DEFAULT_MAX_S, count = DEFAULT_COUNT, language = null } = {}) {
  const w = [...words].sort((a, b) => a.start - b.start);
  const duration = w.length ? r3(Math.max(...w.map((x) => x.end))) : 0;
  const head = { kind: 'clips', status: 'proposed', language, duration, params: { min, max, count }, weights: WEIGHTS };
  const empty = (why) => ({ ...head, note: `${why} ${SCORE_NOTE}`, clips: [] });
  if (duration < min) return empty(`The recording is ${duration} s, shorter than the ${min} s a clip needs, so no clip is proposed.`);
  const sentences = sentencesOf(w);
  const cands = candidatesOf(w, sentences, { min, max });
  if (!cands.length) return empty(`No run of whole sentences is between ${min} and ${max} s long (a sentence ends at a full stop, question mark or exclamation mark, or before a gap over ${SENTENCE_GAP_S} s), so no clip is proposed.`);
  const cuts = review(w, { language }).cuts.filter((c) => CLEAN_KINDS.includes(c.kind));
  const scored = cands.map((c) => {
    const inside = w.slice(sentences[c.first].first, sentences[c.last].last + 1);
    const lastS = sentences[c.last], nextS = sentences[c.last + 1] ?? null;
    const signals = {
      opening: opening(sentences[c.first].words, language), pace: pace(inside, c.start, c.end), air: air(inside, c.start, c.end),
      ending: ending(lastS.words, nextS?.words ?? null, nextS ? nextS.start - lastS.end : Infinity, language), clean: clean(cuts, c.start, c.end),
    };
    const raw = Object.keys(WEIGHTS).reduce((s, k) => s + WEIGHTS[k] * signals[k].value, 0);
    return { ...c, raw, signals, text: textOf(inside), opening: textOf(sentences[c.first].words) };
  }).sort((a, b) => b.raw - a.raw || a.start - b.start || a.end - b.end);
  const taken = [];
  for (const c of scored) {
    if (taken.length >= count) break;
    if (taken.every((t) => overlap(t, c) <= MAX_SHARED * Math.min(t.seconds, c.seconds))) taken.push(c);
  }
  const clips = taken.map((c, i) => ({
    id: `k${String(i + 1).padStart(2, '0')}`, start: c.start, end: c.end, seconds: c.seconds, score: Math.round(c.raw * 1000) / 10, text: c.text, opening: c.opening,
    signals: c.signals, reason: reasonOf(c.signals), approved: false,
  }));
  return { ...head, note: SCORE_NOTE, clips };
}

/** The approved cuts that remove everything outside a clip, in the shape `approvedCuts` reads: 0 to the start, the end to `duration`; none where the clip touches that edge. */
export function outsideCuts(clip, duration) {
  const make = (start, end, n) => ({ id: `c${String(n).padStart(3, '0')}`, kind: OUTSIDE_KIND, start: r3(start), end: r3(end), words: [], reason: `outside clip ${clip.id}`, confidence: 1, approved: true });
  const out = [];
  if (clip.start > 0) out.push(make(0, clip.start, out.length + 1));
  if (clip.end < duration) out.push(make(clip.end, duration, out.length + 1));
  return out;
}
