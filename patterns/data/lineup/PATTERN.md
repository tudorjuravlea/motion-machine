# data/lineup

## Purpose
Things stood side by side at their true relative size: it starts close on the smallest and pulls back until the largest is in.

## Use when / Do not use when
**Use when**
- the point is how much larger one thing is than another
- two to seven things share one measure

**Do not use when**
- the sizes are close to each other: nothing would be felt
- the largest is more than about a thousand times the smallest: it vanishes

## Params
| name | type | default | meaning |
|---|---|---|---|
| `things` | string | none | what is compared: `Name: 12 tower \| Name: 30`, a size over zero and a form (block, tower, peak, person, ball, tree, house), up to seven; they are put in order |
| `unit` | string | none | what the sizes are in, written after each figure |
| `pick` | string | none | the thing in the accent; empty is the largest |

Brand knobs: unit (under `style.patterns["data/lineup"]`).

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
- One scale at every moment: a thing twice as high is drawn twice as high. Only the scale moves.
- At p = 1 all of them stand still.

## Provenance
original

## Known limits
- Silhouettes, not portraits: seven simple forms.
- Long names under neighbours of very different size may need to be shortened.

## Library
- elements: illustration, chart, shape
- behaviour: camera-movement, scale, stagger
- style: geometric, minimal, editorial
- purpose: explain, emphasise
- needs: series
- sound: whoosh, tick
- settings: content=things,unit,pick
