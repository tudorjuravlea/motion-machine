# text/work-out

## Purpose
A sum done in front of the viewer: an empty box stands where the answer will be, the answer lands in it, then flies into its place in the next step.

## Use when / Do not use when
**Use when**
- a figure needs to be believed: show where it comes from
- two to five short steps

**Do not use when**
- algebra
- the sum has more than three terms a line

## Params
| name | type | default | meaning |
|---|---|---|---|
| `steps` | string | none | the sum, step by step: `24 clients × 3 hours = 72 hours \| 72 hours × 40 € = 2 880 €`; a space on both sides of every sign, up to five steps |

Every colour is a palette role; there is no other brand knob.

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-radius-1`
- `--mm-size-h2`
- `--mm-tracking-display`
- `--mm-weight-display`

## Legibility and rest notes
- An answer flies on only when the next step uses it word for word.
- The pattern shows the sum as written and does not check it; the arithmetic is yours to get right.

## Provenance
original code; the idea follows mahdi13830510/intuition-engine (MIT) and Manimater/manimater-components (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Put a space on both sides of every sign.

## Library
- elements: number, paragraph
- behaviour: transform, scale, stagger
- style: playful, minimal, corporate
- purpose: explain, highlight-number
- needs: script
- sound: tick, slide
- settings: content=steps
