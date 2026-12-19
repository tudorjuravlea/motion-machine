# emphasis/underline

## Purpose
A stroke is drawn by hand under the text in the accent role, writes itself from left to right, holds while the eye lands, then lifts away.

## Use when / Do not use when
**Use when**
- a word or a short phrase the voice stresses, where a ring would crowd the line
- a line that wraps: one stroke is drawn under each line of the text

**Do not use when**
- more than one underline in a scene: the eye has one place to go
- a long line that fills the frame width: the stroke would reach the safe margin

## Params
| name | type | default | meaning |
|---|---|---|---|
| `weight` | number | 0.08 | the stroke's width in em of the text, 0.02 to 0.3 |
| `wobble` | number | 0.5 | how far the stroke strays from a straight line, 0 to 1; 0 is straight |
| `drawMs` | number | 360 | milliseconds the stroke takes to write itself, 80 to 3000, and never longer than the held part of the beat |

Brand knobs: weight, wobble, drawMs

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object. A brand sets them for every use with `style.patterns["emphasis/underline"]`.

## Style variables consumed
- `--mm-color-accent`
- easing role `move` (the writing stroke)
- duration role `slow`

## Legibility and rest notes
- At p = 0 and p = 1 the pattern writes nothing: the stroke is gone and the slot is plain.
- The stroke is drawn under the text, never over it; it holds from the end of `drawMs` to 85 % of the beat, then fades.
- The stroke follows the laid-out text (the line boxes of its content), not the slot's column. Its wobble is seeded from the text, so every seek draws the same stroke; with `wobble: 0` it is a straight line.

## Provenance
original

## Known limits
- No label: the stroke marks only. Put a label in the next beat.
- The stroke marks the slot's whole text; to underline one word of a line, give that word its own slot.
- A stroke under the last line is drawn a little below the slot's box, so keep room under it.
