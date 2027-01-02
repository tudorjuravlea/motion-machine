# emphasis/scribble-fill

## Purpose
A block behind the words is coloured in by hand with one long scribbled stroke, holds, then the ink is taken back.

## Use when / Do not use when
**Use when**
- the one phrase of a scene that has to be seen first
- a warm, made-by-hand moment: notes, teaching, a workshop

**Do not use when**
- a long paragraph: the colour would cover too much of the frame
- the mark should stay to the end of the scene: this one leaves before the beat ends

## Params
| name | type | default | meaning |
|---|---|---|---|
| `color` | enum(accent|glow|muted|ink) | `accent` | the colour of the pen |
| `strength` | number | 0.5 | how solid the ink is behind the words (0.15 to 1) |
| `shape` | enum(block\|oval) | `block` | a slab behind each line, or one oval round all of it |
| `nib` | number | 0.16 | the width of the pen in type sizes (0.06 to 0.4) |
| `gaps` | number | 0.25 | how much paper shows between the strokes (0 to 1) |
| `slant` | number | 62 | the angle the hand strokes at, in degrees (20 to 90) |

## Style variables consumed
- `--mm-color-accent`, or `--mm-color-glow`, `--mm-color-muted`, `--mm-color-ink` with `color`

## Legibility and rest notes
- At p = 0 and p = 1 nothing is written: the slot is the plain text.
- The stroke lies behind the words, never over them. With `color: ink` and a high `strength` the words lose contrast.
- The stroke is seeded from the words, so every seek draws the same one.

## Provenance
original: a hand colouring in behind a phrase with one line, then lifting it in the order it was laid; our own drawing.

## Known limits
- A `shape: oval` round three or more lines grows large.
- Words in the accent colour over an accent scribble need a low `strength` or another `color`.

## Library
- elements: word, heading, paragraph
- behaviour: stroke-drawing, reveal
- style: hand-drawn, playful, paper
- purpose: emphasise
- needs: text
- sound: slide
- settings: look=color,strength,shape,nib,gaps,slant
