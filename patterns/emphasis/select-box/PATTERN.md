# emphasis/select-box

## Purpose
The words are selected the way a designer selects a thing on a canvas: a thin frame with two round handles snaps round them and lets go.

## Use when / Do not use when
**Use when**
- the one phrase that matters as it is said
- a design, software or product brand

**Do not use when**
- two phrases at once
- words already ringed or underlined

## Params
| name | type | default | meaning |
|---|---|---|---|
| `phrase` | string | none | the words to frame, as they stand in the line; empty frames the whole line |
| `color` | enum(accent\|ink) | `accent` | the colour of the frame |
| `pad` | number | `0.12` | how far the frame clears the words, in their height, 0 to 0.4 |

Brand knobs: color, pad (under `style.patterns["emphasis/select-box"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`

## Legibility and rest notes
- Give the phrase under the beat's `params.emphasis`: `{ "phrase": "one thing" }`. A phrase that breaks over two lines gets a frame on each.

## Provenance
original code; the idea follows shyan-shah/engineering-shorts (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- A phrase that is not in the line is reported as a warning and draws nothing.

## Library
- elements: word, heading, paragraph
- behaviour: scale, reveal
- style: digital, geometric, minimal
- purpose: emphasise
- needs: text
- sound: tap
- settings: content=phrase; look=color,pad
