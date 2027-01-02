// What suits an element: its kind, whether an animation fits it in this brand, and the library's
// list in the order a person should meet it. Pure: runs in Node and the browser.
const IMAGE = /\.(png|jpe?g|webp|avif|gif)$/i;
const NUMBER = /^[^\p{L}\d]{0,3}\d[\d.,\s]*([%‰€$£+]|\p{L}{1,3})?$/u;
const SAYS = { text: 'words', number: 'a number', picture: 'a picture', video: 'a video', series: 'a list of values', script: 'its steps written out' };

/** The kind of element a beat is, from what it holds (an entry of contracts/library-labels.json `elements`). */
export function kindOf(beat) {
  const { slot = '', fx = '', text = '', asset = '' } = beat, group = fx.split('/')[0];
  if (fx === 'devices/cursor') return 'cursor';
  if (group === 'ui' || group === 'devices' || /^3d\/(phone|tablet|laptop)$/.test(fx)) return 'interface';
  if (/\b(logo|wordmark|mark)\b/i.test(`${slot} ${asset}`)) return 'logo';
  if (asset) return /\.svg$/i.test(asset) ? 'illustration' : 'image';
  if (beat.value != null || NUMBER.test(text.trim())) return 'number';
  if (group === 'data') return 'chart';
  if (/^(cta|button)/.test(slot)) return 'button';
  if (/^icon/.test(slot)) return 'icon';
  if (!text) return 'shape';
  return /^(body|sub|caption|text|note|quote|paragraph)/.test(slot) || text.length > 80 ? 'paragraph' : 'heading';
}

const has = (beat, entry) => ({
  text: !!beat.text, number: beat.value != null || /\d/.test(beat.text ?? ''), picture: IMAGE.test(beat.asset ?? '') || /\.svg$/i.test(beat.asset ?? ''), video: /\/$/.test(beat.asset ?? ''),
  // a list or a script is written in params only the same pattern reads
  series: beat.fx === entry.ref, script: beat.fx === entry.ref,
});

/** Whether `entry` can play on `beat` in this style: { state: 'ok'|'needs'|'hidden', reason?, missing?, note? }. */
export function fit(entry, { beat, style = {}, kind = kindOf(beat) }) {
  const banned = (b) => (style.bans ?? []).includes(b) && !(style.allow ?? []).includes(b);
  if (entry.needs.includes('particles') && !style.particles) return { state: 'hidden', reason: 'the brand does not allow particles' };
  if (banned('glow-on-ui') && entry.behaviour.includes('glow') && ['button', 'card', 'interface', 'icon'].includes(kind)) return { state: 'hidden', reason: 'the brand bans a glow on interface parts' };
  const got = has(beat, entry), missing = entry.needs.filter((n) => SAYS[n] && !got[n]);
  if (entry.ref === 'reverse' && beat.params?.instant) return { state: 'needs', missing: ['entry'], reason: 'needs an entry that moves' };
  if (missing.length) return { state: 'needs', missing, reason: `needs ${missing.map((m) => SAYS[m]).join(' and ')}` };
  return { state: 'ok', ...(entry.kind === 'moment' && beat.text && !entry.needs.includes('text') ? { note: 'replaces the words with its own drawing' } : {}) };
}

/** Every pattern a style names as its own. */
const named = (style) => new Set([...Object.values(style.entrances ?? {}), ...Object.values(style.transitions ?? {})].filter((v) => typeof v === 'string'));

const SMALL = new Set('a an and as at by for from in into is it its like me my of on one or out round some something that the their them then these this to up what which with word words'.split(' '));
const plain = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
const stem = (w) => { const s = w.replace(/(ing|ed|es|s|ly)$/, ''); return s.length > 2 ? s : w; };

/**
 * The entries that answer `query` ({ part, kind, style, behaviour, purpose, text }; a list means any of its
 * words) for this beat and brand, first the saved, then the brand's own, then those closest to its look;
 * what needs something comes after what can play. { shown: [{ entry, state, … }], hidden: [{ reason, count }] }.
 */
export function search(entries, { query = {}, beat, style = {} }) {
  const own = named(style), look = new Map();
  for (const e of entries) if (own.has(e.ref)) for (const s of e.style) look.set(s, (look.get(s) ?? 0) + 1);
  const q = [...new Set((query.text ?? '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !SMALL.has(w)).map(stem))], found = new Map();
  if (q.length) {   // half the words or more, in any ending; the most of them lead, a name before a description
    for (const e of entries) {
      const name = plain(e.name), all = plain([e.line, e.id, ...e.behaviour, ...e.style, ...e.purpose].join(' ')), hits = q.filter((w) => `${name}${all}`.includes(` ${w}`)).length;
      if (hits && hits >= q.length / 2) found.set(e, hits * 1000 + q.filter((w) => name.includes(` ${w}`)).length * 400);
    }
  }
  const any = (k, e) => !query[k]?.length || query[k].some((w) => e[k].includes(w));
  const shown = [], hidden = new Map();
  for (const entry of entries) {
    if (query.part && entry.part !== query.part) continue;
    if (query.kind && !entry.elements.includes(query.kind)) continue;
    if (!any('style', entry) || !any('behaviour', entry) || !any('purpose', entry)) continue;
    if (query.text?.trim() && !found.has(entry)) continue;
    const f = fit(entry, { beat, style, kind: query.kind });
    if (f.state === 'hidden') { hidden.set(f.reason, (hidden.get(f.reason) ?? 0) + 1); continue; }
    const near = entry.style.reduce((n, s) => n + (look.get(s) ?? 0), 0) / entry.style.length;
    // the headline's own animation leads for a heading, the body's for a paragraph
    const role = { heading: 'headline', word: 'headline', paragraph: 'body', number: 'figure', image: 'plate' }[query.kind];
    const rank = (found.get(entry) ?? 0) + (entry.saved ? 1000 : 0) + (style.entrances?.[role] === entry.ref ? 200 : 0) + (own.has(entry.ref) ? 100 : 0) + (f.state === 'needs' ? -500 : 0) + (entry.kind === 'moment' ? -50 : 0) + near;
    shown.push({ entry, ...f, rank });
  }
  shown.sort((a, b) => b.rank - a.rank || a.entry.name.localeCompare(b.entry.name));
  return { shown, hidden: [...hidden].map(([reason, count]) => ({ reason, count })) };
}
