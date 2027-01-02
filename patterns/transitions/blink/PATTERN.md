# transitions/blink

## Purpose
The frame closes and opens like an eye on the next scene.

## Use when / Do not use when
**Use when**
- later that day, or look again
- waking up to a new view

**Do not use when**
- more than once or twice in a film

## Params
| name | type | default | meaning |
|---|---|---|---|
| `lid` | enum(ink\|accent\|canvas\|surface) | `ink` | the palette role of the lids |

Brand knobs: lid (under `style.patterns["transitions/blink"]`).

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
original code; the idea follows Safiullah-Rahu/claude-video-skills (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The two scenes are held still under it unless the piece lets scenes overlap.

## Library
- elements: background
- behaviour: masking, reveal
- style: playful, organic, editorial
- purpose: transition
- needs: none
- sound: close, open
- settings: look=lid
