# transitions/fold-away

## Purpose
The outgoing scene is a sheet that is folded in half and taken away over the edge, uncovering the next scene.

## Use when / Do not use when
**Use when**
- a thought is finished and put aside
- paper and print looks

**Do not use when**
- the old scene is needed again

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | enum(right\|left\|bottom\|top) | `right` | the edge that is lifted and folded over; the folded sheet leaves by the opposite one |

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
- At p = 1 nothing is left of it, and any frame of it can be drawn alone.

## Provenance
original code; the idea follows office212/reely (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The two scenes are held still under it unless the piece lets scenes overlap.

## Library
- elements: background
- behaviour: reveal, slide, masking
- style: paper, skeuomorphic, editorial
- purpose: transition
- needs: none
- sound: slide, whoosh
- settings: movement=from
