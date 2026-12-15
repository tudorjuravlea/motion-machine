// `mm post`: a finished film made ready to post by hand. Library only; Node, no files, no network.
// Nothing here posts, signs in or holds an account: the command writes a folder per platform (the file, the
// caption with its hashtags, a short page of what goes where) and can open the platform's own upload page.
// The person presses the button.
//
// The numbers below are published platform guidance, provisional: each app changes its limits and the names
// of its switches with its releases, so a package is a checked draft, and the upload page has the last word.
//
//   PLATFORMS                    per platform: its name, the shapes it takes (best first), the caption and
//                                title limits, the most hashtags, the longest film, its upload page, and how
//                                it wants generated or altered media labelled
//   tagsOf(list)                 hashtags cleaned: no '#', no spaces, letters, digits and _ only, once each
//   syntheticOf({ generated, track })   what in the piece is generated or dubbed: [] for nothing
//   captionFor(platform, parts)  the caption as pasted, and what is wrong with it: { text, title?, problems }
//   pickFormat(platform, formats)  the shape to post from the story's exported ones, or null
//   postMd(plan)                 the page a person reads before posting
import { basename } from 'node:path';

export const PLATFORMS = Object.freeze({
  reels: { name: 'Instagram Reels', formats: ['9x16'], caption: 2200, tags: 30, maxS: 180, page: 'https://www.instagram.com/', label: 'switch on the AI label in the reel\'s advanced settings' },
  tiktok: { name: 'TikTok', formats: ['9x16'], caption: 4000, tags: null, maxS: 600, page: 'https://www.tiktok.com/tiktokstudio/upload', label: 'switch on "AI-generated content" under More options' },
  shorts: { name: 'YouTube Shorts', formats: ['9x16', '1x1'], caption: 5000, title: 100, tags: 15, maxS: 180, page: 'https://studio.youtube.com/', label: 'answer Yes to "Altered content" in the video\'s details' },
  stories: { name: 'Instagram Stories', formats: ['9x16'], caption: 0, tags: 0, maxS: 60, page: null, label: 'add the AI label from the story\'s menu before sharing' },
  linkedin: { name: 'LinkedIn', formats: ['4x5', '1x1', '9x16', '16x9'], caption: 3000, tags: null, maxS: 600, page: 'https://www.linkedin.com/feed/?shareActive=true', label: null },
});
/** More hashtags than this on one post is warned about, whatever the platform allows. */
export const TAGS_ADVISED = 5;

const flat = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim();

/** Hashtags from a list or a comma or space separated string: bare words, once each (case kept, compared without it). */
export function tagsOf(list) {
  const raw = Array.isArray(list) ? list : String(list ?? '').split(/[\s,]+/);
  const out = [];
  for (const t of raw) {
    const tag = String(t).normalize('NFC').replace(/^#+/, '').replace(/[^\p{L}\p{N}_]+/gu, '');
    if (tag && !out.some((o) => o.toLowerCase() === tag.toLowerCase())) out.push(tag);
  }
  return out;
}

/** What a viewer should be told: generated media (the piece's own records) and a dubbed voice (the track's name). */
export function syntheticOf({ generated = '', track = null } = {}) {
  const out = [];
  if (generated) out.push({ kind: 'generated', say: 'Made with AI-generated media', detail: generated });
  const name = track ? basename(track) : '';
  if (/\.ai-dubbed\./.test(name)) out.push({ kind: 'ai-dubbed', say: 'AI dubbed', detail: name });
  else if (/\.dubbed\./.test(name)) out.push({ kind: 'dubbed', say: 'Dubbed', detail: name });
  return out;
}

/** The first of the platform's shapes the story has exported. */
export const pickFormat = (platform, formats) => PLATFORMS[platform].formats.find((f) => formats.includes(f)) ?? null;

/**
 * The caption for one platform: the words, the brand's footer, the credits owed, a line saying what is generated
 * (always, so the words travel with the post whatever the switch is called this month), then the hashtags.
 * `problems` are reasons not to write the package; `notes` are things to look at.
 */
export function captionFor(platform, { caption = '', title = '', footer = '', credits = [], tags = [], synthetic = [] } = {}) {
  const p = PLATFORMS[platform];
  const problems = [], notes = [];
  if (p.caption === 0) return { text: '', title: null, problems, notes: ['a story has no caption: its words go on the picture, in the app'] };
  const hash = p.tags === 0 ? [] : tags;
  const lines = [flat(caption), flat(footer), credits.length ? `Credits: ${credits.map(flat).join('; ')}` : '', synthetic.length ? `${synthetic.map((s) => s.say).join('. ')}.` : '', hash.map((t) => `#${t}`).join(' ')].filter(Boolean);
  const text = lines.join('\n\n');
  const chars = [...text].length;
  if (chars > p.caption) problems.push(`the ${p.name} caption is ${chars} characters and the limit is ${p.caption}: shorten it by ${chars - p.caption}`);
  if (p.tags != null && hash.length > p.tags) problems.push(`${hash.length} hashtags and ${p.name} takes ${p.tags}`);
  else if (hash.length > TAGS_ADVISED) notes.push(`${hash.length} hashtags: more than ${TAGS_ADVISED} reads as spam on most apps`);
  let head = null;
  if (p.title) {
    head = flat(title);
    if (!head) problems.push(`${p.name} needs a title`);
    else if ([...head].length > p.title) problems.push(`the ${p.name} title is ${[...head].length} characters and the limit is ${p.title}`);
  }
  return { text, title: head, problems, notes };
}

/** The page a person reads before posting: what goes where, what to switch on, what was not checked. */
export function postMd({ platform, file, format, seconds, caption, title, synthetic = [], notes = [] }) {
  const p = PLATFORMS[platform];
  const L = [`# ${p.name}: ready to post`, '', 'Nothing has been posted. This folder is a draft for you to check and upload yourself.', '', '## What goes where', '',
    `- The film: \`${file}\` (${format}, ${seconds} s)`];
  if (title) L.push(`- The title: \`title.txt\` (${[...title].length} of ${p.title} characters)`);
  L.push(caption ? `- The caption and hashtags: \`caption.txt\` (${[...caption].length} of ${p.caption} characters), pasted as it is` : '- No caption: a story\'s words go on the picture, in the app');
  L.push(`- Where: ${p.page ? p.page : 'the phone app (stories cannot be posted from a computer); send the film to the phone first'}`);
  L.push('', '## Say what is generated', '');
  if (!synthetic.length) L.push('The piece\'s records show no generated picture, clip or voice and no dubbed voice. If that is wrong, label the post.');
  else {
    for (const s of synthetic) L.push(`- ${s.say} (${s.detail})`);
    L.push('', p.label ? `On ${p.name}: ${p.label}. The caption says it too.` : `${p.name} gives a creator no switch for this: the caption says it, keep that line.`);
  }
  if (notes.length) L.push('', '## Look at these first', '', ...notes.map((n) => `- ${n}`));
  L.push('', '## Before you press post', '', '- Watch the file once in the upload preview: the app\'s own buttons must not cover words.', '- Read the caption aloud once.',
    '- The limits used here are published platform guidance and change with app releases: the upload page has the last word.', '');
  return L.join('\n');
}
