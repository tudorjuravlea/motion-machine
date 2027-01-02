# text/typeset

## Purpose
A line whose words each stand on the page from the one frame in which they are said: no fade, no rise, no pop; a word is not there, then it is.

## Use when / Do not use when
**Use when**
- a film that reads as printed type, where the voice sets the page a word at a time (`layouts/page`)
- one word of the line should be heavier or in the accent, as the story's stress

**Do not use when**
- the words should arrive with a motion (use `text/spoken`: pop, rise or fade)
- captions for everything said (use `text/caption-karaoke`)
- a line longer than a short paragraph: a word at a time on a long line is slow to read

## Params
| name | type | default | meaning |
|---|---|---|---|
| `strong` | enum(heavy\|accent\|both) | `heavy` | how a word written between asterisks (`*never*`) is set: much heavier, in the accent, or both |
| `leadMs` | number | 0 | milliseconds before its spoken moment that a word stands, 0 to 300; 0 is the frame it is said in |
| `opening` | number | 0 | how many of the first words stand from the first frame of the scene, before they are said: for the opening line of a film |

Brand knobs: strong, leadMs

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object. A brand sets them for every use with `style.patterns["text/typeset"]`.

## Style variables consumed
- `--mm-accent-text`
- `--mm-weight-display`
- `--mm-weight-text`
- duration role `hold`; the words follow the film's clock after it

## Legibility and rest notes
- The line's words are matched as a phrase in the words said inside the scene, as `text/spoken` does (the footage's words, else the voice's). A word the voice does not say stands with the word before it; the first one with the beat's own start; the scene's end finds the line whole.
- A word is hidden by its opacity alone and holds its place in the flow from the first frame, so the line never reflows. At rest the plain text is written, with the marked word set heavier or in the accent.
- A function of the film's clock: any seek order draws the same frame.
- With no words to follow (a story with no voice) the words stand one after another, evenly over the entrance, each in a single frame.

## Provenance
original (our own design; no source)

## Known limits
- Only one kind of mark: asterisks around a word. Punctuation outside the asterisks stays plain, so `*never*,` sets `never` and the comma together.
- A deck has no clock for a spoken word: the words stand evenly over the entrance.
- The heavy weight is the larger of the display weight and the text weight plus 300: a face with no heavier cut shows the nearest one it has.
- the kit does not load `pattern.html` for the text group; the fragment is the reference

## Library
- elements: paragraph, heading
- behaviour: reveal, stagger, text-splitting
- style: editorial, minimal, paper
- purpose: rhythm, emphasise
- needs: text
- sound: none
- settings: timing=leadMs,opening; look=strong
