# layouts/talking-page

## Purpose
The recording as a photograph with round corners, laid a little crooked on a plain page beside a few lines in different voices.

## Use when / Do not use when
**Use when**
- a person talks and their words should be read like notes on a page
- the recording is not cut out, or not good enough to fill the frame

**Do not use when**
- the speaker's face must fill the frame
- more than five short lines, or full sentences as captions

## Params
| name | type | default | meaning |
|---|---|---|---|
| `line-1 .. line-5` | slot (text) | none | the lines in order; the beat param `voice` says how each one is set: `strong` (display face), `small` (text face, muted), `mark` (display face, slanted, in the accent) |
| `photo` | param of the first line's beat | `top` | where the photograph lies: `top`, `foot`, `left`, `right` or `none` |
| `data-format` | html attribute | set by the kit | square and wide frames lay the photograph beside the words |

Brand knobs: frame, side, corner, sideSize, insetSize, bottomSize, drift, face (under `style.patterns["layouts/talking-page"]`, as on `layouts/talking-full`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- Each line lands on its own word; the photograph stays while they come.
- The shadow of the photograph is whole and never cut by the frame.

## Provenance
original

## Known limits
- A line of the first voice wraps after about twelve letters beside an upright photograph.
