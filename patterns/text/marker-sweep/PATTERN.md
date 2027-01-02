# text/marker-sweep

## Purpose
A phrase that is already on the page, and a marker stroke drawn behind it from left to right as it is said: its head follows the voice, word by word along each line, and the stroke stays once drawn.

## Use when / Do not use when
**Use when**
- a phrase among printed text (`layouts/article`) that the voice is reading out: the marker is as far as the speaker is
- a muted, hand-made stress on a few phrases of a film, one after another

**Do not use when**
- the words should arrive with the marker (use `text/highlight`: the words fade in as it sweeps)
- a ring or an underline (use `emphasis/marker-circle` or `emphasis/underline`)
- a strong, bright colour: the stroke is the accent role mixed pale, never above half strength

## Params
| name | type | default | meaning |
|---|---|---|---|
| `strength` | number | 0.34 | the accent mixed into the stroke, 0.15 to 0.5: always a pale tint, never a strong colour |
| `roughness` | number | 1 | how uneven the stroke's edges are, 0 (a clean band) to 2 |
| `leadMs` | number | 80 | milliseconds before its word that the stroke reaches it, 0 to 300 |
| `done` | boolean | false | the stroke is whole from the first frame: a phrase marked earlier in the film |
| `pending` | boolean | false | no stroke at all: a phrase that is marked later in the film |

Brand knobs: strength, roughness, leadMs

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object. A brand sets them for every use with `style.patterns["text/marker-sweep"]`.

## Style variables consumed
- `--mm-color-accent` (mixed into the stroke at `strength`)
- duration role `slow` is the entrance when no voice is said; with a voice the stroke follows the clock

## Legibility and rest notes
- The phrase is the slot's text and is on the page from the first frame (give the beat `at: 0` and `instant: true`); only the stroke is drawn over time. The words keep their places, so nothing reflows.
- The phrase is matched as a phrase in the words said inside the scene, as `text/spoken` does; a word the voice does not say is reached with the word before it, and the scene's end finds the stroke whole. With no words to follow the stroke is drawn evenly over the entrance.
- The stroke is a band behind the body of each line: uneven top and bottom edges, slanted ends, a little past the text at both ends. The unevenness is seeded from the slot and does not depend on how far the stroke has got, so the edge does not shimmer as it grows.
- The type stays above the stroke (the slot isolates its stacking). W-CONTRAST samples the plain background, so judge the ink on the pale stroke by eye; at 0.5 and below the ink keeps its contrast.
- A function of the film's clock: any seek order draws the same frame.

## Provenance
original (our own design; no source)

## Known limits
- A deck has no clock for a spoken word: the stroke is drawn evenly over the entrance.
- On a wrapped phrase the stroke goes line by line, not all lines at once.
- The stroke is a solid tint, not a textured marker: the mark is judged at a distance, in the frame.
- the kit does not load `pattern.html` for the text group; the fragment is the reference

## Library
- elements: paragraph, word, heading
- behaviour: reveal, masking
- style: hand-drawn, editorial, paper
- purpose: emphasise, guide
- needs: text
- sound: swipe
- settings: timing=leadMs,done,pending; look=strength,roughness
