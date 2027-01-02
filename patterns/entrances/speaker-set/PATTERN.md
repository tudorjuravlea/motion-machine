# entrances/speaker-set

## Purpose
Draws the set a speaker cut out of their recording stands in, wholly in the brand's roles: flat blocks, paper hills, a torn sheet, a printed poster, a lit studio wall, a ribbon of light, a dial.

## Use when / Do not use when
**Use when**
- `layouts/talking-set` needs what stands behind the speaker, or in front of them
- each thought should look new while the speaker stays the same: four variants a kind

**Do not use when**
- the picture must mean something: a set is a place, not a diagram
- the recording has no matte: nothing can then stand behind the speaker

## Params
| name | type | default | meaning |
|---|---|---|---|
| `kind` | enum(blocks\|hills\|sheet\|print\|studio\|ribbon\|dial) | `blocks` | which set |
| `variant` | number | `1` | which of its four pictures, 1 to 4 |
| `place` | enum(back\|front) | `back` | behind the speaker, or in front of them (`hills`, `sheet` and `ribbon` have something in front) |

Brand knobs: kind, variant (under `style.patterns["entrances/speaker-set"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-space-1`
- `--mm-space-2`

## Legibility and rest notes
- Pieces come in one after the other, each from its own side, or are drawn along their line; at p = 1 every one is still.
- What belongs to the head (a disc, rings, a dial) follows the face the kit found.
- Every fill is a colour role or a mix of two. On halves of the accent, the dark or light half is the role furthest from the ink that goes on the accent, so one word reads on both.

## Provenance
original

## Known limits
- Seven kinds of four pictures. Another one is a list of shapes in `sets.js`.
- No words and no photographs in a set.

## Library
- elements: background, illustration
- behaviour: stagger, slide, stroke-drawing
- style: geometric, paper, editorial
- purpose: atmosphere, introduce
- needs: none
- sound: whoosh
- settings: content=kind,variant,place
