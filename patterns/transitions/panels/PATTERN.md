# transitions/panels

## Purpose
The next scene lands in five slanted comic panels, one after another, and the gutters between them close.

## Use when / Do not use when
**Use when**
- an energetic new part
- comic and pop looks

**Do not use when**
- a calm film
- a face that must not be cut up

## Params
| name | type | default | meaning |
|---|---|---|---|
| `line` | enum(ink\|accent\|canvas\|none) | `ink` | the palette role of the panels' outlines |
| `gutter` | enum(canvas\|surface\|accent\|ink) | `canvas` | the palette role between the panels |

Brand knobs: line, gutter (under `style.patterns["transitions/panels"]`).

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
original code; the idea follows Hostlife22/art-motion (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The two scenes are held still under it unless the piece lets scenes overlap.

## Library
- elements: background
- behaviour: reveal, stagger, scale, masking
- style: playful, retro, geometric
- purpose: transition, rhythm, introduce
- needs: none
- sound: swipe, cut-hit
- settings: look=line,gutter
