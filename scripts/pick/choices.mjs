// What the picker (`mm pick`) offers, beside the formats: each group of choices, in plain words, and what the agent uses for each one.
// `use` names patterns, so a choice is a real thing the engine does; the test reads every id here against patterns/.
// A group's first entry is "as the style does", which is also what it starts on.

const OWN = (line) => ({ id: 'own', title: 'As the style does it', line });

export const GROUPS = [
  {
    id: 'effects', title: 'Effects', ask: 'What should catch the eye?',
    options: [
      OWN('The style’s own way.'),
      { id: 'marks', title: 'Drawn marks', line: 'A pen underlines, circles and points on the spoken word.', use: ['entrances/pen', 'emphasis/marker-circle', 'emphasis/underline'] },
      { id: 'big-words', title: 'Huge words behind', line: 'One large word stands behind the person or the thing.', use: ['layouts/talking-depth', 'text/masked-fill'] },
      { id: 'ring', title: 'Cards round the head', line: 'Small cards circle the speaker, behind the head and in front again.', use: ['layouts/talking-depth', 'moves/ring'] },
      { id: 'beat', title: 'Things on the beat', line: 'Objects fall and bounce, or grow, with the music’s kick.', use: ['entrances/beat-fall', 'entrances/beat-pop'] },
      { id: 'parts', title: 'App parts in motion', line: 'A price, a button or a card does its one small thing, seen close.', use: ['ui/widget', 'ui/component'] },
      { id: 'device', title: 'A device in 3D', line: 'Your app on a phone or a laptop that turns to the camera.', use: ['3d/phone', '3d/laptop', 'moves/orbit'] },
      { id: 'object', title: 'Your product in 3D', line: 'A bottle, a shoe, a tool: the thing itself turns, from a 3D file.', use: ['3d/object'] },
      { id: 'figures', title: 'Numbers that grow', line: 'A figure counts up beside its bar or its line.', use: ['entrances/count', 'layouts/stat-hero'] },
      { id: 'paper', title: 'Cut paper', line: 'Pieces land on a table, with a hard shadow.', use: ['entrances/paper-land', 'emphasis/stamp'] },
      { id: 'light', title: 'Light and colour', line: 'A beam, then a flood of your colour.', use: ['transitions/beam', 'transitions/flood'] },
    ],
  },
  {
    id: 'words', title: 'How words arrive', ask: 'How do the words come in?',
    options: [
      OWN('The style’s own way.'),
      { id: 'rise', title: 'Rise', line: 'A line comes up into its place, quietly.', use: ['entrances/rise'] },
      { id: 'as-said', title: 'As they are said', line: 'Each word appears on the moment it is spoken.', use: ['text/spoken', 'entrances/words'] },
      { id: 'slam', title: 'Slam', line: 'A word lands hard and the frame feels it.', use: ['entrances/slam', 'moves/shake'] },
      { id: 'typed', title: 'Typed', line: 'Letter by letter, with a cursor.', use: ['entrances/typewriter'] },
      { id: 'drawn', title: 'Drawn by hand', line: 'A pen writes them.', use: ['text/handwrite'] },
    ],
  },
  {
    id: 'cuts', title: 'From scene to scene', ask: 'How does one scene become the next?',
    options: [
      OWN('The style’s own way.'),
      { id: 'hard', title: 'Straight cut', line: 'On the word or the beat.', use: ['transitions/hard-cut'] },
      { id: 'push', title: 'Push', line: 'The next scene pushes this one out.', use: ['transitions/push'] },
      { id: 'page', title: 'Page turn', line: 'The scene turns over like a page.', use: ['transitions/flip'] },
      { id: 'flood', title: 'Colour flood', line: 'Your colour grows from one spot and becomes the next scene.', use: ['transitions/flood'] },
      { id: 'tear', title: 'Torn paper', line: 'The scene tears open, each time another way.', use: ['transitions/tear', 'transitions/tear-sheets'] },
      { id: 'blur', title: 'Through blur', line: 'One melts into the other.', use: ['transitions/blur-crossfade'] },
    ],
  },
  {
    id: 'pace', title: 'Pace', ask: 'How fast do scenes change?',
    options: [
      OWN('The style’s own pace.'),
      { id: 'calm', title: 'Calm', line: 'A new scene every 4 to 6 seconds.' },
      { id: 'steady', title: 'Steady', line: 'A new scene every 2 to 4 seconds.' },
      { id: 'fast', title: 'Fast', line: 'A new scene every 1 to 2 seconds.' },
    ],
  },
  {
    id: 'captions', title: 'Captions', ask: 'Are the spoken words written on screen?',
    options: [
      OWN('The style’s own captions, or none.'),
      { id: 'none', title: 'None', line: 'The words are only heard.' },
      { id: 'word', title: 'Small, word by word', line: 'A quiet line with the spoken word in your colour.', use: ['text/caption-karaoke'] },
      { id: 'large', title: 'Large', line: 'One or two big words at a time.', use: ['text/caption-karaoke'] },
    ],
  },
  {
    id: 'sound', title: 'Sound', ask: 'What do we hear?',
    options: [
      OWN('What the style needs.'),
      { id: 'voice-music', title: 'Voice and music', line: 'The music steps back when someone speaks.' },
      { id: 'voice', title: 'Voice only', line: 'A voice and small sounds under the actions.' },
      { id: 'music', title: 'Music only', line: 'Moves land on the beat; no voice.' },
      { id: 'effects', title: 'Small sounds only', line: 'A click, a tick, a swoosh; no voice and no music.' },
    ],
  },
  {
    id: 'shape', title: 'Shape', ask: 'Where will it be seen?',
    options: [
      OWN('The style’s first shape.'),
      { id: '9x16', title: 'Vertical', line: 'Reels, Shorts, TikTok, stories.' },
      { id: '4x5', title: 'Tall', line: 'An Instagram or LinkedIn feed.' },
      { id: '1x1', title: 'Square', line: 'Any feed.' },
      { id: '16x9', title: 'Wide', line: 'A website, YouTube, a meeting.' },
    ],
  },
  {
    id: 'length', title: 'Length', ask: 'How long is it?',
    options: [
      { id: 'own', title: 'As long as it needs', line: 'Inside what the style can hold.' },
      { id: '15', title: 'About 15 seconds', line: 'One idea.', seconds: 15 },
      { id: '30', title: 'About 30 seconds', line: 'A problem and its answer.', seconds: 30 },
      { id: '60', title: 'About a minute', line: 'A small story.', seconds: 60 },
    ],
  },
  {
    id: 'language', title: 'Language', ask: 'Which language?',
    options: [
      { id: 'own', title: 'The language I write in', line: 'The same as the request.' },
      { id: 'en', title: 'English', line: '' },
      { id: 'ro', title: 'Romanian', line: '' },
      { id: 'fr', title: 'French', line: '' },
      { id: 'nl', title: 'Dutch', line: '' },
      { id: 'de', title: 'German', line: '' },
    ],
  },
];

const SHAPE_WORDS = { '9x16': 'vertical (9:16)', '4x5': 'tall (4:5)', '1x1': 'square (1:1)', '16x9': 'wide (16:9)' };
const NEEDS = { footage: 'a recording of a person talking', voice: 'a voice' };

/** What does not fit between a style and the other picks, in plain words: the page shows it, and the request carries it. */
export function clashes(format, picks) {
  if (!format) return [];
  const out = [], { fits } = format;
  if (picks.shape !== 'own' && !fits.formats.includes(picks.shape)) out.push(`${format.title} is made for ${fits.formats.map((f) => SHAPE_WORDS[f]).join(' or ')}`);
  const s = Number(picks.length);
  if (s && (s < fits.lengthS[0] || s > fits.lengthS[1])) out.push(`${format.title} runs ${fits.lengthS[0]} to ${fits.lengthS[1]} seconds`);
  if (fits.voice === 'required' && (picks.sound === 'music' || picks.sound === 'effects')) out.push(`${format.title} needs a voice`);
  if (fits.music === 'none' && (picks.sound === 'music' || picks.sound === 'voice-music')) out.push(`${format.title} has no music`);
  return out;
}

/**
 * The request in plain words, the same text the page shows: what it is about, the brand, the style and every choice that is not
 * "as the style does it", then what comes next. `formats` is [{ name, title, line, fits }].
 */
export function requestText({ brand, formats, groups }, picks) {
  const f = formats.find((x) => x.name === picks.style);
  const lines = [`Make a film with Motion Machine${brand ? ` in the ${brand} brand` : ''}.`, `About: ${picks.about?.trim() || '(write one sentence: what it is about and who it is for)'}`];
  if (picks.action?.trim()) lines.push(`At the end, people should: ${picks.action.trim()}`);
  lines.push(f ? `Style: ${f.title} (the ${f.name} format). ${f.line}` : 'Style: suggest one.');
  for (const g of groups) {
    const o = g.options.find((x) => x.id === picks[g.id]);
    if (!o || o.id === 'own') continue;
    lines.push(`${g.title}: ${o.title.toLowerCase()}.${o.line ? ` ${o.line}` : ''}`);
  }
  if (f && f.fits.footage === 'required') lines.push(`I will give you ${NEEDS.footage}.`);
  for (const c of clashes(f, picks)) lines.push(`Note: ${c}. Suggest how to solve it.`);
  lines.push('First show me the storyboard: one row for each scene, with three options to choose from.');
  return lines.join('\n');
}
