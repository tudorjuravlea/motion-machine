# text/letter-tiles

## Purpose
A word set in letters cut out of paper: one square a letter, each in another role of the brand and a little crooked, dropping onto the scene one after the other.

## Use when / Do not use when
**Use when**
- one short word names the thought in a paper scene
- a title should look made by hand and still be read at once

**Do not use when**
- more than one or two words, or a sentence
- a quiet, precise tone

## Params
| name | type | default | meaning |
|---|---|---|---|
| `crooked` | number | `1` | how crooked the letters lie, 0 (straight) to 1 |

Brand knobs: crooked (under `style.patterns["text/letter-tiles"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-surfaceInk`

## Legibility and rest notes
- The tiles take the accent, the ink and the surface in turn, and each letter the ink that belongs on it.
- The row never grows wider than its slot. At p = 1 every tile lies where it landed.

## Provenance
original

## Known limits
- One line: a long word makes small tiles.

## Library
- elements: word
- behaviour: stagger, slide, rotate, text-splitting
- style: paper, playful, hand-drawn
- purpose: introduce, celebrate
- needs: text
- sound: tap, pop-in
- settings: look=crooked
