// `mm footage format`: the format of a reference video, read as numbers, so a new film can be made in the same
// format with other content. Library only; Node, no ffmpeg here.
//
// What is kept is structure: how long the shots are, how fast it cuts, how the first seconds are built, how fast it
// speaks and how much of it is silence. What is never kept: a word of what is said, a colour, a frame, a name
// (H-REF: a reference gives its grammar, never its content). The opening is described by its kind (a question, a
// number, speaks to the viewer), read from the words and then dropped.
//
//   shotsOf(scenes, duration)                { count, medianS, shortestS, longestS, cutsPer10s, lengths }
//   speechOf(words, duration)                { words, wordsPerSecond, spokenShare, longestSilenceS, sentences, medianSentenceS } or null
//   hookOf(scenes, words, language)          the first HOOK_S seconds: { firstShotS, cuts, firstWordS, words, opening }
//   skeletonOf(scenes, words, duration, length)   one row a shot: { n, role, seconds, share, words }; `length` rescales.
//                                            hook: the first shot, and any whose middle falls in the first HOOK_S seconds; close: the last; else body
//   formatMd(doc)                            the page a person reads
import { listsFor, opening, sentencesOf } from './footage-clips.mjs';
import { normWord } from './footage-words.mjs';

/** The first seconds of a film, where a viewer decides to stay. */
export const HOOK_S = 3;
/** A gap between words longer than this is silence, not a breath. */
export const SILENCE_S = 0.7;
/** A shot shorter than this in a rescaled skeleton is warned about: too short to read. */
export const SHORT_SHOT_S = 0.5;
export const KEPT_NOTE = 'Only lengths, counts and kinds are kept here. No word, colour, picture or name of the reference is in this file, and none should reach the new film.';

const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

/** The shots (the scenes between cuts) as numbers. */
export function shotsOf(scenes, duration) {
  const lengths = scenes.map((s) => r2(s.end - s.start));
  return { count: scenes.length, medianS: r2(median(lengths)), shortestS: Math.min(...lengths), longestS: Math.max(...lengths), cutsPer10s: r2(((scenes.length - 1) / Math.max(duration, 1e-9)) * 10), lengths };
}

/** How the film speaks; null without words. */
export function speechOf(words, duration) {
  if (!words?.length) return null;
  let silence = 0, longest = Math.max(0, words[0].start);
  for (let i = 1; i < words.length; i++) { const g = words[i].start - words[i - 1].end; if (g > SILENCE_S) silence += g; longest = Math.max(longest, g); }
  longest = Math.max(longest, duration - words.at(-1).end);
  const span = words.at(-1).end - words[0].start;
  const sentences = sentencesOf(words);
  return {
    words: words.length, wordsPerSecond: r2(words.length / Math.max(span - silence, 1e-9)), spokenShare: r2(Math.max(0, span - silence) / Math.max(duration, 1e-9)),
    longestSilenceS: r2(longest), sentences: sentences.length, medianSentenceS: r2(median(sentences.map((s) => s.end - s.start))),
  };
}

/** The kinds of an opening sentence, with nothing of its text: any of question, number, address, leans-back. */
function openingKinds(first, language) {
  const lists = listsFor(language);
  const folded = first.map((w) => normWord(w.text));
  const kinds = [];
  if (/\?["'”’)\]»]*$/.test(String(first.at(-1)?.text ?? '').trim())) kinds.push('question');
  if (first.some((w) => /\d/.test(w.text)) || (lists && folded.some((t) => lists.numbers.has(t)))) kinds.push('number');
  if (lists && folded.some((t) => lists.address.has(t))) kinds.push('address');
  if (lists && opening(first, language).value === 0) kinds.push('leans-back');
  return { kinds, words: first.length, judged: lists ? 'by a word list' : 'by its shape only (no word list for this language)' };
}

/** The first HOOK_S seconds. */
export function hookOf(scenes, words = null, language = null) {
  const hook = { seconds: HOOK_S, firstShotS: r2(scenes[0].end - scenes[0].start), cuts: scenes.filter((s) => s.start > 0 && s.start < HOOK_S).length };
  if (!words?.length) return hook;
  return { ...hook, firstWordS: r2(words[0].start), words: words.filter((w) => w.start < HOOK_S).length, opening: openingKinds(sentencesOf(words)[0].words, language) };
}

/** One row a shot. `length` (seconds) rescales the shots to a new film's length; a row's words are a count, never text. */
export function skeletonOf(scenes, words = null, duration, length = null) {
  const k = length ? length / duration : 1;
  return scenes.map((s, i) => {
    const role = i === 0 || (s.start + s.end) / 2 < HOOK_S ? 'hook' : i === scenes.length - 1 ? 'close' : 'body';
    const seconds = r1((s.end - s.start) * k);
    return { n: i + 1, role, seconds, share: r2((s.end - s.start) / duration), ...(words ? { words: words.filter((w) => w.start >= s.start && w.start < s.end).length } : {}), ...(seconds < SHORT_SHOT_S ? { short: true } : {}) };
  });
}

const OPENING_SAYS = { question: 'asks a question', number: 'holds a number', address: 'speaks to the viewer', 'leans-back': 'leans on something said earlier (a weak start)' };

/** The page a person reads before writing the new film. */
export function formatMd(doc) {
  const { shots: s, hook: h, speech: p } = doc;
  const L = ['# The format of the reference', '', KEPT_NOTE, '', '## At a glance', '',
    `- Length and shape: ${doc.duration} s, ${doc.picture.width} x ${doc.picture.height}${doc.picture.format ? ` (${doc.picture.format})` : ''}`,
    `- Shots: ${s.count}, typically ${s.medianS} s (shortest ${s.shortestS} s, longest ${s.longestS} s), ${s.cutsPer10s} cuts every 10 s`,
    `- The first ${h.seconds} s: the first shot lasts ${h.firstShotS} s, with ${h.cuts} cut${h.cuts === 1 ? '' : 's'} inside those seconds`];
  if (h.opening) L.push(`- The first words come at ${h.firstWordS} s; ${h.words} words are spoken in the first ${h.seconds} s. The opening sentence (${h.opening.words} words) ${h.opening.kinds.length ? h.opening.kinds.map((k) => OPENING_SAYS[k]).join(', ') : 'is a plain statement'} (judged ${h.opening.judged})`);
  L.push(p ? `- Speech: ${p.wordsPerSecond} words a second while speaking, spoken for ${Math.round(p.spokenShare * 100)} % of the film, longest silence ${p.longestSilenceS} s; ${p.sentences} sentences, typically ${p.medianSentenceS} s each`
    : '- Speech: not read (give --words, a transcript with word times, to read the pace and the opening)');
  L.push('', `## Shot by shot${doc.length ? ` (rescaled to ${doc.length} s)` : ''}`, '', `| # | Role | Seconds | Share |${p ? ' Words |' : ''}`, `|---|---|---|---|${p ? '---|' : ''}`,
    ...doc.skeleton.map((r) => `| ${r.n} | ${r.role} | ${r.seconds}${r.short ? ' (too short to read)' : ''} | ${Math.round(r.share * 100)} % |${p ? ` ${r.words} |` : ''}`));
  L.push('', '## Making the new film from this', '',
    '- Keep each part\'s role and rhythm; write new words, new pictures and a new look for it.',
    '- Do not copy the times. Anchor every beat to a phrase of your own script, so a different delivery keeps the design.',
    '- An opening that works here (a question, a number, speaking to the viewer) is a kind of opening, not a sentence to reuse.',
    '- A person, a voice, a product, a joke or a brand in the reference does not transfer: replace it everywhere it appears.',
    '- Cuts are found from the picture: a slow dissolve is not seen, and a flash can read as a cut. Watch the reference once against the table.', '');
  return L.join('\n');
}
