# transitions/strips

## Purpose
The next scene is drawn over the old one in a few broad strips from opposite edges, each with a lit leading edge.

## Use when / Do not use when
**Use when**
- a bold turn between two parts
- a brand with strong flat colours

**Do not use when**
- a calm film
- over a sentence that is still being said

## Params
| name | type | default | meaning |
|---|---|---|---|
| `count` | number | `3` | how many strips, 2 to 7 |
| `along` | enum(auto\|across\|down) | `auto` | across: they come from the left and the right; down: from the top and the foot; auto takes the frame's long side |
| `edge` | enum(accent\|ink\|surface\|none) | `accent` | the palette role of the leading edges |

Brand knobs: count, edge (under `style.patterns["transitions/strips"]`).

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
- behaviour: slide, reveal, stagger
- style: geometric, playful, editorial
- purpose: transition, rhythm
- needs: none
- sound: swipe, whoosh
- settings: movement=along; look=count,edge
