# entrances/developing

## Purpose
A picture is made in front of the viewer: coloured grain, then a soft rough draft, then the finished picture, with a line of progress.

## Use when / Do not use when
**Use when**
- a scene about making, generating or processing something into a result
- a picture deserves a short wait before it appears

**Do not use when**
- the picture must be read at once
- the viewer could take the line for a real progress of a real task

## Params
| name | type | default | meaning |
|---|---|---|---|
| `grain` | number | 3 | the size of a grain of noise, as a share of the picture's width in thousandths (2 to 10) |
| `noise` | enum(accent\|ink\|muted) | `accent` | the palette role the noise leans on |
| `wobble` | number | 1 | how loose the rough draft is, 0 (only soft) to 2 |
| `patches` | number | 1 | how unevenly the picture comes up, 0 (all at once) to 2 |
| `line` | enum(accent\|ink\|surface\|none) | `accent` | the palette role of the progress line, or none |

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-canvas`
- `--mm-color-accent`
- `--mm-color-muted`
- `--mm-color-surface`

## Legibility and rest notes
- At p = 1 the canvas and the line are gone and the slot is the plain picture.
- The line shows how far the entrance has run, not any real task.

## Provenance
original: grain, draft and finished picture with a progress line; our own drawing.

## Known limits
- The slot must hold a picture; it is framed as `object-fit: cover`.
- Drawn per grain on the CPU: very fine grain on a full-frame picture costs more per frame.

## Library
- elements: image
- behaviour: reveal, blur, transform
- style: digital, futuristic, experimental
- purpose: introduce, transform, state
- needs: picture
- sound: loading, ready
- settings: movement=wobble,patches; look=grain,noise,line
