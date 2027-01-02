# entrances/string-link

## Purpose
Many fine strings are stretched between two outlines, sway and settle, showing that two things are connected.

## Use when / Do not use when
**Use when**
- two ideas, products or people that belong together
- a word and what it stands for

**Do not use when**
- more than two things are linked: use a diagram
- the slot also holds other words: the link takes the whole slot

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | string | circle | the first thing: circle, square, triangle, picture, or your own word |
| `to` | string | square | the second thing: circle, square, triangle, picture, or your own word |
| `strings` | number | 52 | how many strings (12 to 100) |
| `sway` | number | 1 | how far the strings swing before they settle (0 to 2) |
| `twist` | number | 0.22 | how far round the far end is turned, which pinches a waist (0 to 0.45) |
| `color` | enum(accent|glow|ink) | `accent` | the colour of the strings at the first end; they turn to ink at the second |

## Style variables consumed
- `--mm-color-accent` (or `--mm-color-glow`), `--mm-color-ink`, `--mm-color-canvas`
- `--mm-font-display`, `--mm-weight-display`

## Legibility and rest notes
- At p = 1 the strings are still and whole and no glint is left.
- A word stands on a filled capsule over the strings, so none crosses it; a long word is set smaller.

## Provenance
original: string art stretched between two outlines and plucked; our own drawing.

## Known limits
- The picture is a plain drawn plate, not a picture of your own.
- A very long word gets small, most of all in a wide slot.

## Library
- elements: shape, word, line, illustration
- behaviour: stroke-drawing, wave, elastic
- style: geometric, minimal, experimental
- purpose: explain, guide
- needs: none
- sound: slide
- settings: content=from,to; movement=sway,twist; look=strings,color
