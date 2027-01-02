# transitions/page-curl

## Purpose
The outgoing scene is a leaf of paper that is turned: a roll of its blank back travels across the frame and lays the next scene open.

## Use when / Do not use when
**Use when**
- a new chapter in a paper, book or notebook look
- going back, with `from` left

**Do not use when**
- an interface or a product look
- quick successions

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | enum(right\|left) | `right` | the edge the leaf is lifted from: right turns forward, left turns back |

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
original code; the idea follows 0xS4N4TG/papercut-explainer (MIT) and Hostlife22/art-motion (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The two scenes are held still under it unless the piece lets scenes overlap.

## Library
- elements: background
- behaviour: reveal, 3d-rotation, slide
- style: paper, skeuomorphic, retro
- purpose: transition
- needs: none
- sound: slide, whoosh
- settings: movement=from
