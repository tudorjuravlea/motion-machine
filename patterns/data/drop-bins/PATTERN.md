# data/drop-bins

## Purpose
Every answer is one dot: the first ones fall slowly so the rule is learned, then faster and faster, and the piles are the result.

## Use when / Do not use when
**Use when**
- a survey, a vote or a test with up to 240 answers
- the viewer should feel that each dot is a person

**Do not use when**
- percentages without the count behind them
- more than six answers

## Params
| name | type | default | meaning |
|---|---|---|---|
| `bins` | string | none | the answers and how many gave each: `Yes: 41 \| No: 12 \| Not sure: 7`, up to six, 240 dots in all |
| `pick` | number | `0` | the pile in the accent, counted from 1; 0 takes the largest |

Every colour is a palette role; there is no other brand knob.

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-device-shade`
- `--mm-font-display`
- `--mm-font-mono`
- `--mm-font-text`
- `--mm-radius-1`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-tracking-display`
- `--mm-tracking-mono`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-mono`
- `--mm-weight-text`

## Legibility and rest notes
- As many dots fall as there are answers. The figure over a pile is the number of dots that have landed.

## Provenance
original code; the idea follows mahdi13830510/intuition-engine (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The order in which the dots fall is evenly mixed, not the order in which people answered.

## Library
- elements: chart, number
- behaviour: bounce, stagger, counting
- style: playful, geometric, experimental
- purpose: explain, highlight-number
- needs: series
- sound: tick, tap
- settings: content=bins,pick
