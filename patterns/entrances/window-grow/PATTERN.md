# entrances/window-grow

## Purpose
A small rounded window onto a picture grows until it fills the picture's frame, the picture inside moving more slowly than the window.

## Use when / Do not use when
**Use when**
- a picture is a place, a product or a screen the viewer is taken into
- a full-frame picture (`layouts/media` with `frame: bleed`) opens a part of the piece

**Do not use when**
- the picture must be read from its first frame
- words would lie under the window before it is full

## Params
| name | type | default | meaning |
|---|---|---|---|
| `size` | number | 0.45 | how wide the window is before it grows, as a share of the picture's width (0.2 to 0.7) |
| `from` | enum(center\|left\|right\|top-left\|top-right\|bottom-left\|bottom-right) | `center` | where in the frame the window opens |
| `lag` | number | 0.65 | how much slower the picture moves than its window, 0 (they move together) to 1 (the picture stays put) |
| `zoom` | number | 0.12 | how much closer the picture is seen through the small window (0 to 0.8) |
| `round` | number | 0.6 | how round the window is, 0 (square corners) to 1 (a pill) |
| `rim` | enum(accent\|ink\|surface\|none) | `accent` | the palette role of the window's rim, or none |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`, `--mm-color-surface` (the rim)
- `--mm-device-shade`
- `--mm-frame-h`

## Legibility and rest notes
- At p = 1 the window is gone and the slot is the plain picture in its frame.
- The window stays inside the picture's frame, so it crosses no words.

## Provenance
original: a window that grows over a picture that moves more slowly; our own drawing.

## Known limits
- The slot must hold a picture.
- The picture is seen at up to `zoom` closer than at rest, so a small file looks soft while the window is small.

## Library
- elements: image
- behaviour: masking, reveal, scale, parallax
- style: premium, minimal, editorial
- purpose: introduce, guide
- needs: picture
- sound: whoosh, open
- settings: movement=from,lag; look=size,zoom,round,rim
