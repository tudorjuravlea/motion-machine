# transitions/tiles

## Purpose
The frame is a wall of tiles that turn over one after another, spreading from one point: a thing in the old scene, the speaker's head or the middle.

## Use when / Do not use when
**Use when**
- something on screen sets off the change
- a playful or a data film

**Do not use when**
- fine text that is still being read

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | string | none | where it starts: a slot of the outgoing scene, or `head` for the speaker's head; empty is the middle |
| `count` | number | `6` | tiles along the frame's short side, 3 to 24 |
| `back` | enum(accent\|ink\|surface\|muted) | `accent` | the palette role of the tiles' backs |

Brand knobs: count, back (under `style.patterns["transitions/tiles"]`).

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
- behaviour: 3d-rotation, stagger, reveal
- style: playful, digital, geometric
- purpose: transition, rhythm
- needs: none
- sound: swipe, whoosh
- settings: movement=from; look=count,back
