# entrances/echo

## Purpose
Brings a line in out of its own echoes: spread copies close in until they are one solid line.

## Use when / Do not use when
**Use when**
- a short headline that should arrive with weight and depth
- an opening or a chapter title with free room above and below

**Do not use when**
- other words sit close above and below: the copies cross them
- a long paragraph: the copies turn into a texture

## Params
| name | type | default | meaning |
|---|---|---|---|
| `copies` | number | 3 | copies on each side of the line (1 to 7) |
| `spread` | number | 0.85 | how far apart the copies start, in type sizes (0.1 to 1.5) |
| `angle` | number | 90 | the direction they are spread along, in degrees: 90 is up and down, 0 left and right (-180 to 180) |
| `look` | enum(outline\|faint) | outline | the copies as outlines, or as faint solid words |
| `tint` | enum(accent\|ink) | accent | the colour the outer copies turn toward |
| `zip` | number | 0.35 | how much later each next word closes, 0 all together (0 to 0.6) |

## Style variables consumed
- `--mm-color-accent` (the outer copies)
- `--mm-travel` scales the spread
- the module's `dur` (1.6 s; a beat's `params.dur` wins)

## Legibility and rest notes
At p = 1 nothing is written: the slot is the plain text. The copies are placed where the browser set each word, so the line does not shift when the effect ends. The spread is held inside the frame.

## Provenance
original: copies of a line closing in like an accordion, word after word; our own drawing

## Known limits
- The outline of a face with overlapping contours (some variable fonts) shows lines inside the letters.
- A line near an edge gets a tighter spread on that side.

## Library
- elements: heading, word
- behaviour: stagger, fade, slide
- style: editorial, experimental, geometric
- purpose: introduce, emphasise
- needs: text
- sound: whoosh
- settings: content=copies; timing=zip; movement=spread,angle; look=look,tint
