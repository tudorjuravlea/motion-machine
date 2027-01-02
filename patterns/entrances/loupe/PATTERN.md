# entrances/loupe

## Purpose
Look closer: a ring marks one spot of a picture and a round glass grows out of it, showing that spot large while the whole stays in view.

## Use when / Do not use when
**Use when**
- one detail of a photograph, a map or a screen matters

**Do not use when**
- the detail is not in the picture: a small picture enlarged shows only blur
- two spots at once

## Params
| name | type | default | meaning |
|---|---|---|---|
| `spot` | string | `50, 50` | the spot to look at, in per cent of the picture from its left and top: `62, 30` |
| `zoom` | number | `3` | how much larger it is in the glass, 1.5 to 8 |
| `size` | number | `0.42` | the glass across, as a share of the slot's short side, 0.2 to 0.7 |

Brand knobs: size (under `style.patterns["entrances/loupe"]`).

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
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-mono`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-mono`
- `--mm-weight-text`

## Legibility and rest notes
- The glass goes to the corner farthest from the spot, whole inside the slot.

## Provenance
original code; the idea follows office212/reely (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Use a picture at least `zoom` times larger than it is shown, or a vector drawing.

## Library
- elements: image, interface
- behaviour: scale, reveal, stroke-drawing
- style: editorial, skeuomorphic, corporate
- purpose: explain, guide, emphasise
- needs: picture
- sound: open, pop-in
- settings: content=spot; movement=zoom; look=size
