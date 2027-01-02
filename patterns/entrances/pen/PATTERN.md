# entrances/pen

## Purpose
A drawing is drawn by a pen, stroke by stroke, and its label arrives as the pen lifts; plain words are uncovered from left to right, as if written.

## Use when / Do not use when
**Use when**
- a ring, a pointer or a note over a frozen picture (`layouts/talking-freeze`)
- a line written on a board on the word that names it (`layouts/talking-board`)

**Do not use when**
- a long paragraph: one uncovering for many lines reads as a wipe
- a drawing whose paths are relative, or use arcs, H or V: it draws absolute M, L, C, Q, S, T and Z

## Params
| name | type | default | meaning |
|---|---|---|---|
| `share` | number | 0.65 | the share of the entrance the pen draws for, 0.3 to 1; the words arrive over the rest |

## Style variables consumed
- duration role `slow`; a beat's `params.dur` sets another

## Legibility and rest notes
- A path that carries `data-stroke` and `pathLength="1"` is drawn in document order; at p = 1 the dashes are removed.
- A drawing is authored in its own viewBox and redrawn in the pixels of its box, so a stretched drawing keeps an even line.
- Words with no drawing are clipped, never moved: they stand where they will rest.

## Provenance
- kurbaitaev/ghost-editor, MIT: ideas only, in our own words and code; nothing copied.

## Known limits
- Words over two lines are uncovered together, not one line after the other.
- No pen is drawn; only its line is.

## Library
- elements: line, illustration, heading, word
- behaviour: stroke-drawing, reveal, masking
- style: hand-drawn, organic, editorial
- purpose: guide, emphasise, explain
- needs: none
- sound: none
- settings: timing=share
