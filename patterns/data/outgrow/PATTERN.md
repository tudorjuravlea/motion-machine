# data/outgrow

## Purpose
How much bigger it got: a line is drawn from the left while the scale keeps up with it, so what looked large at the start shrinks to nothing.

## Use when / Do not use when
**Use when**
- growth of ten times or more
- the size of the change is the story

**Do not use when**
- small changes: the scale would not move
- a race between names (use `data/race`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rows` | string | none | the figures in order: `2019: 12 \| 2020: 30 \| 2021: 410`, two to twenty-four |
| `unit` | string | none | what is counted, written once under the last figure |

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
- The scale starts at zero at every moment and its marks slide as it grows, so the picture never exaggerates.

## Provenance
original code; the idea follows Safiullah-Rahu/claude-video-skills (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Two to twenty-four figures, evenly spaced in time.

## Library
- elements: chart, line, number
- behaviour: stroke-drawing, scale, counting, camera-movement
- style: editorial, minimal, digital
- purpose: emphasise, highlight-number, explain
- needs: series
- sound: riser, pop-in
- settings: content=rows,unit
