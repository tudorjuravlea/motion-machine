# text/edit-line

## Purpose
A spoken line shown as an edit: each word appears large as it is said with sound bars under it, a filler word is struck through in the accent as the sound is cut, and the line closes up into the clean sentence.

## Use when / Do not use when
**Use when**
- a voice-over or a talking recording whose small slips (an "um", a repeated phrase) are the point: the cleaning is what the viewer should see
- one short sentence at a time, large, on a plain ground

**Do not use when**
- a line that is not said aloud: nothing then follows a voice (use `entrances/words`)
- captions for everything said (use `text/caption-karaoke`)
- a line longer than about twelve words: the bars and the rows then take the frame

## Params
| name | type | default | meaning |
|---|---|---|---|
| `line` | string | empty | the line, with the words to cut in braces: `So {um} we start {we start} now`; empty uses the slot's text |
| `enter` | enum(pop\|rise\|fade) | `rise` | how a word arrives: `pop` (from a little large), `rise` (a short travel up) or `fade` |
| `close` | number | 0.55 | seconds the line takes to close up over a cut word, a spring that does not overshoot, 0.2 to 1.2 |
| `bars` | enum(wave\|none) | `wave` | `wave`: sound bars under every word; `none`: only the words and the strike |
| `pace` | number | 0.32 | with no voice: seconds between the words, 0.15 to 0.8 |

Brand knobs: enter, close, bars (`style.patterns["text/edit-line"] = { enter: "fade", close: 0.8 }`)

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-accent-text`
- the slot's own font size and alignment (`text-align`); the words, bars and rows are in `em` of it, so a room-fitted headline scales the whole line
- the spring role is not read: the closing up is its own critically damped spring (`close`)

## Legibility and rest notes
- The words are the voice's: each arrives 60 ms before its spoken moment, matched as the words said inside the scene (the footage's words, else the voice's words file); a word the voice does not say arrives with the word before it. With no voice the words arrive `pace` apart.
- The bars are seeded from the word and its place in the line and are as wide as the word: the engine gives a pattern the words and their times, not the level of the voice, so the bars show that a sound was there, not how loud it was. The bars under a word grow as it is said.
- A cut starts as its last word ends: the strike draws over 0.18 s and the bars fall to nothing in 0.3 s; the rest of the line then closes up on a spring, each word moving by the steps the cuts have taken (a word never jumps, and a word may pass to another row). The cut words fade out where they stood.
- At the end of the scene, and at p = 1, the line is the clean sentence: no cut word, no strike, every bar at its height and in full ink. Nothing moves.
- The line's height follows the number of rows it has, in between too, so the block under it moves with the closing up, never in a jump.

## Provenance
original: our own design, no source.

## Known limits
- The bars are seeded, not the voice's level.
- A cut is marked in the text, not found in the voice: say which words go.
- A word that closes up onto another row crosses the line on the way.
- A deck has no clock: the words arrive evenly over the entrance and the cuts follow.

## Library
- elements: paragraph, heading, word
- behaviour: slide, stroke-drawing, stagger, transform
- style: digital, editorial, minimal
- purpose: transform, explain, rhythm
- needs: text
- sound: none
- settings: content=line; timing=close,pace; movement=enter; look=bars
