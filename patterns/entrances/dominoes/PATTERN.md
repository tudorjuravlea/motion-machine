# entrances/dominoes

## Purpose
One thing causes the next: a row of named tiles falls from a small first cause to a large last effect, or stops where one was taken out.

## Use when / Do not use when
**Use when**
- a chain of causes is the story
- one step taken out would have stopped it (`out`)

**Do not use when**
- the steps do not cause each other (use `data/timeline`)
- more than seven steps

## Params
| name | type | default | meaning |
|---|---|---|---|
| `names` | string | none | what each tile stands for, from the first cause to the last effect: `Rain \| Flood \| Road shut`, up to seven |
| `out` | number | `0` | the tile taken out, counted from 1, so the row stops before it; 0 lets every one fall |
| `grow` | boolean | `true` | each tile larger than the one before |

Brand knobs: grow (under `style.patterns["entrances/dominoes"]`).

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
- A tile starts to fall when the one before touches it, speeds up, and rests leaning on the next.
- Names stand on the ground, never on a falling tile.

## Provenance
original

## Known limits
- One row, one direction. Names longer than two words make their column wide.

## Library
- elements: shape, illustration, chart
- behaviour: rotate, stagger
- style: geometric, playful, minimal
- purpose: explain
- needs: script
- sound: tap, step
- settings: content=names,out; look=grow
