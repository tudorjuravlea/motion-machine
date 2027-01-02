# data/drop-off

## Purpose
A loss you feel: one bar falls from what was to what is left, and the dashed outline of its old height stays with the size of the fall.

## Use when / Do not use when
**Use when**
- one before and after, with a large difference

**Do not use when**
- more than two moments (use `data/outgrow` or `data/race`)
- the change is under a tenth: it would not be seen

## Params
| name | type | default | meaning |
|---|---|---|---|
| `before` | number | `0` | what it was |
| `after` | number | `0` | what it is |
| `unit` | string | none | written after both figures |
| `names` | string | `Before | Now` | the names of the two moments |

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
- The bar starts at zero and the percentage is worked out from the two figures, never typed.

## Provenance
original code; the idea follows agr-sameer/OpenExplainer (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Figures below zero are drawn as zero.

## Library
- elements: chart
- behaviour: scale, counting, fade
- style: minimal, editorial, corporate
- purpose: emphasise, highlight-number, explain
- needs: number
- sound: downlifter, hit
- settings: content=before,after,unit,names
