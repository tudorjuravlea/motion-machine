# entrances/engrave

## Purpose
Draws one of our own subjects as an old-style line engraving, line by line, at a steady pace: outlines first, then rows of hatching that follow the form and thicken into the shadow.

## Use when / Do not use when
**Use when**
- a line that matters needs one drawn picture on a printed-looking page [H-INFO]
- the look is a line engraving: three tones by line weight, cross-hatching in the darkest part

**Do not use when**
- a photograph or a screen is the point: this draws only our own subjects
- the picture must be a brand's own asset: it does not turn an asset into engraved lines

## Params
| name | type | default | meaning |
|---|---|---|---|
| `subject` | enum(lamp\|key\|clock\|eye\|house\|tree\|ship\|hand) | `lamp` | which of our own drawings to engrave |
| `weight` | number | 1 | how heavy the lines are, 0.6 (fine) to 1.5 (bold) |
| `drawS` | number | 2.4 | seconds the burin takes from the first line to the last, 1 to 6 |

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object.

Brand knobs: weight, drawS (under `style.patterns["entrances/engrave"]`).

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-eng-paper` (set by `layouts/engraving`; defaults to the surface role)
- the `drawS` param sets the entrance's length (no duration role)

## Legibility and rest notes
At p = 1 every part is whole and nothing moves. The picture is drawn inside its slot and never beyond it. Line widths are in plate units (100 across), so the drawing scales with the plate in every shape.

## Provenance
original (our own design; no source)

## Known limits
- eight subjects only; another needs a function in `subjects.js` built from the same few primitives
- it does not turn a brand's image into engraved lines
- the light is fixed, from the upper left, so every plate in a film is lit the same way

## Library
- elements: illustration
- behaviour: stroke-drawing, reveal
- style: retro, editorial, paper, hand-drawn
- purpose: introduce, atmosphere
- needs: none
- sound: none
- settings: content=subject; look=weight; timing=drawS
