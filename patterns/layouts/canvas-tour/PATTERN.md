# layouts/canvas-tour

## Purpose
One large board that holds up to eight cards drawn as small product screens (a title bar, rows, a chart, a form, a figure or a picture), laid on a loose grid so that a single camera can go from one to the next and out to the whole.

## Use when / Do not use when
**Use when**
- a story is a path across one surface: "here, then here, then here, and all of it is one thing"
- each stop is a screen or a note that can be shown with a short title
- paired with `moves/tour`, which is the camera that travels the board

**Do not use when**
- there are more than eight stops or a stop needs more than a title and a picture (use a scene for each)
- the cards have no order (use `layouts/bento`)
- the film must cut between stops (use `layouts/stage`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `card-1` .. `card-8` | slot (text, asset or figure) | none | a card; its text is the title; hidden when it has no beat |
| `kind` | beat param, enum(rows\|chart\|form\|figure) | rows, chart, form in turn | what the card is drawn as under its title; a card with an asset shows the picture instead |
| `value` | beat param, text | none | for `kind: figure`, the large figure (a plain example number) |
| `x` | beat param, number | the layout's own place | the card's left edge, in percent of the frame's width, 0 to 100 |
| `y` | beat param, number | the layout's own place | the card's top edge, in percent of the frame's height |
| `w` | beat param, number | the layout's own width | the card's width, in percent of the frame's width |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>`: 16x9 lays the cards on two rows, 1x1 on three, 9x16 on two columns. |

## Style variables consumed
- `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-accentInk`
- `--mm-font-display`, `--mm-font-text`, `--mm-weight-display`, `--mm-weight-text`, `--mm-tracking-display`, `--mm-tracking-text`
- `--mm-radius-1`, `--mm-radius-2`, `--mm-space-1`, `--mm-space-3`, `--mm-space-5`

## Legibility and rest notes
- The board is three frames wide and three tall; the field in its middle is the frame, and the cards stand inside it, so with no camera (reduced motion) every card is on screen as a small whole.
- A card's title is sized from the card's own width, so it stays the same share of the card at every stop; with `moves/tour` the camera comes close enough that the title is large on the frame.
- The rows, bars and fields are shapes, with no text; nothing small is meant to be read.
- At rest the camera has drawn back to the whole board and every line between cards is drawn. Make the last card arrive with `stop: none` (a param read by `moves/tour`) so the last arrival is seen with the whole board in frame.
- No card carries the accent; only the lines do, so the eye follows the line.

## Provenance
original: our own design, no source.

## Known limits
- The default places are for six or eight cards; with three or four the cards sit in the first places and leave the rest of the grid empty (give `x`, `y` and `w` to place them).
- The title is up to about four words; a longer title wraps to four lines and fills the card.
- A card with a picture does not draw rows, a chart or a form.
