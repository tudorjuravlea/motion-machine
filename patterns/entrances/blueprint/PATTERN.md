# entrances/blueprint

## Purpose
A thing drawn the way an engineer explains it: a fine grid, the outline in one stroke, its sizes on dimension lines, then the forces on it as named arrows.

## Use when / Do not use when
**Use when**
- how something stands, holds or moves is the story
- one or two sizes matter

**Do not use when**
- the sizes are not known: never write one that was not given
- more than five arrows

## Params
| name | type | default | meaning |
|---|---|---|---|
| `shape` | enum(beam\|arch\|wheel\|house\|bottle\|own) | `beam` | what is drawn: a beam on two feet, an arched bridge, a wheel, a house, a bottle, or `own`, the outline in `path` |
| `path` | string | none | with `own`: SVG path data in a square of 100 by 100 |
| `across` | string | none | the width written on a dimension line under it (`12 m`); empty draws none |
| `up` | string | none | the height written on a dimension line beside it; empty draws none |
| `forces` | string | none | arrows and their names in the same square, y going down: `Load: 50,14 > 50,38 \| Push: …`, up to five |
| `grid` | boolean | `true` | the fine grid behind the drawing |
| `word` | string | none | a word drawn large in place of the outline (its sizes and forces are not drawn): a soft round window travels along it once, showing construction lines where it is and the solid word everywhere else |

Brand knobs: grid (under `style.patterns["entrances/blueprint"]`).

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
- The order is always outline, sizes, forces, so each arrives on something already there.
- At p = 1 every line is whole and still.

## Provenance
original

## Known limits
- A drawing that explains, not one to build from: lengths are not to scale with the figures written.

## Library
- elements: illustration, line
- behaviour: stroke-drawing, reveal, stagger
- style: geometric, minimal, corporate
- purpose: explain
- needs: none
- sound: step, tick
- settings: content=shape,path,across,up,forces,word; look=grid
