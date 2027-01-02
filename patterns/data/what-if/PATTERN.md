# data/what-if

## Purpose
One value drives everything: a knob slides along a track, and the point on the line, its guides and the figure follow it.

## Use when / Do not use when
**Use when**
- the viewer should feel how one thing changes another
- the line is known at a few points

**Do not use when**
- the line is a guess with no source
- only the result matters (use `data/drop-off`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `points` | string | none | the line: `0: 10, 5: 40, 10: 55`, the driving value first |
| `go` | string | none | where the knob goes: `2 > 8 > 5` |
| `x` | string | none | the name of the driving value, with its unit: `hours a week` |
| `y` | string | none | the name of what follows it |
| `unit` | string | none | written after the figure that follows |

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
- The line is straight between the points given and its scale starts at zero, so it never shows more than is known.
- The figure is read off the line at the knob, at every frame.

## Provenance
original code; the idea follows Manimater/manimater-components (MIT) and ifrit98/Explainer (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- One driving value and one result.

## Library
- elements: chart, line, number
- behaviour: slide, stroke-drawing, counting
- style: digital, geometric, corporate
- purpose: explain, guide
- needs: series
- sound: slide, tick
- settings: content=points,x,y,unit; movement=go
