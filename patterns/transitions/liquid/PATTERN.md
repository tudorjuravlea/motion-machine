# transitions/liquid

## Purpose
The next scene is poured in: two coats of the brand's colour go ahead of it with a rolling surface that calms as it arrives.

## Use when / Do not use when
**Use when**
- a playful brand, food, drink, care
- a change of mood

**Do not use when**
- serious news

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | enum(bottom\|top\|left\|right) | `bottom` | the edge it pours in from |
| `first` | enum(accent\|ink\|muted\|surface) | `accent` | the palette role of the first coat |
| `second` | enum(surface\|soft\|ink\|accent\|canvas) | `surface` | the role of the second coat, between the first and the scene |

Brand knobs: first, second (under `style.patterns["transitions/liquid"]`).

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
- behaviour: liquid, wave, reveal
- style: liquid, playful, organic
- purpose: transition, atmosphere
- needs: none
- sound: whoosh, swipe
- settings: movement=from; look=first,second
