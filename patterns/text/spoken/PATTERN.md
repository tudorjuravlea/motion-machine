# text/spoken

## Purpose
A line whose words each appear at the moment they are said: the line is written in the slot, the voice says it, and every word arrives on its own spoken word.

## Use when / Do not use when
**Use when**
- a headline or a key line over a talking-head recording or a voice-over, where the words of the line are the words being said [H-INFO]
- the line is the speaker's own sentence (or most of it), so a word and its sound arrive together

**Do not use when**
- the words on screen are not the words said: nothing then follows the voice; use `entrances/words` or `text/caption-karaoke`
- captions for everything said (use `text/caption-karaoke` with `mode: words`: it groups and swaps the words, this does not)
- a line longer than a short sentence: a word arriving at a time on a long line is slow to read

## Params
| name | type | default | meaning |
|---|---|---|---|
| `enter` | enum(pop\|rise\|fade) | `pop` | how a word arrives: `pop` (from a little large, settling to its size), `rise` (a short travel up) or `fade` |
| `leadMs` | number | 60 | milliseconds before its spoken moment that a word starts to arrive, 0 to 300 |
| `scale` | number | 1.15 | `enter: pop`: the scale a word starts at, 1 to 1.5 |

Brand knobs: enter, leadMs, scale

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object. A brand sets them for every use with `style.patterns["text/spoken"]`.

## Style variables consumed
- easing role `enter` (each word's arrival)
- duration role `hold` is the entrance; the words follow the film's clock after it

## Legibility and rest notes
- The line's words are matched as a phrase in the words said inside the scene: the footage's words (`story.footage`, edit.json `words`), else the voice's words (`<audio.track basename>.words.json` beside `audio.track`, a list of `{ text, start, end }` or `{ words }`, as `mm gen` and `mm footage cut` write). Case, accents and punctuation do not count.
- A word is never visible before its lead, and every word of the line has arrived by the end of the scene. A word that the voice does not say (or says out of order, further than a few words from the last one found) arrives with the word before it; the first one with the beat's own start.
- Words are inline-blocks that hold their place from the first frame, and only opacity and transform change: the line never reflows, so a word that pops does not push the next. Type does not overshoot: the pop settles on the size, no spring.
- A function of the film's clock: any seek order draws the same frame. At rest nothing is written, so the line is the plain text.
- With no words to follow (a hand-written story with no voice or footage) the words arrive evenly over the entrance.

## Provenance
original

## Known limits
- The voice's words are read from `<track>.words.json` in the bare shape (`[{ text, start, end }]` or `{ words }`); a WhisperX output must go through `mm footage cut --words` (or `mm gen transcribe`) first
- A line that repeats a word the voice says twice is matched as a whole phrase first, then word by word in order, so a repeated word may take the other's time when the line is not said as written
- A deck has no clock for a spoken word: the words arrive evenly over the entrance
- the kit does not load `pattern.html` for the text group; the fragment is the reference

## Library
- elements: heading, paragraph
- behaviour: stagger, scale, fade, text-splitting
- style: minimal, corporate, editorial
- purpose: rhythm, introduce
- needs: text
- sound: none
- settings: timing=leadMs; movement=enter,scale
