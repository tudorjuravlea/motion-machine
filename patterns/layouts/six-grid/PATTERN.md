# layouts/six-grid

## Purpose
Six equal columns and six equal rows, drawn faintly from the first frame, with blocks that sit on whole cells and one large tilted disc or word that does not.

## Use when / Do not use when
**Use when**
- a film cut to music whose every length is a note value: blocks 2, 3, 4 or 6 columns wide arriving on the beat
- a layout that must read as a grid at once, with the sound off

**Do not use when**
- a list or a sequence read in order (use `layouts/list-reveal`)
- more than one thing breaking the grid: the rule only reads when it is broken once (`rebel`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | a line on the grid, by default across all six columns on the first row; carries `mm-fit`; removed when it has no beat |
| `block-1` .. `block-6` | slot (text or asset) | none | the blocks; a beat's `asset` fills a block with a picture; hidden when they have no beat |
| `col` | beat param | auto | the first column of a block or the headline, 1 to 6 |
| `span` | beat param | 3 | how many columns it spans, 1 to 6; the type grows with the span |
| `row` | beat param | auto | the first row, 1 to 6 |
| `rows` | beat param | 1 | how many rows it spans, 1 to 6 |
| `tone` | beat param | `ink` | a block's fill: `ink`, `accent`, `surface`, `line` (an outline) or `muted` |
| `rebel` | slot (text) | none | the one thing off the grid: a disc, tilted, laid over the blocks; removed when it has no beat |
| `shape` | beat param on `rebel` | `disc` | `disc`, or `word` (the text alone, large, in the accent) |
| `place` | beat param on `rebel` | centre | `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left` or `bottom-right` |
| `tilt` | beat param on `rebel` | `left` | `left` (14 degrees up) or `right` |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

Brand knobs: tone

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-radius-1`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-0`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-side`
- `--mm-zone-top`

## Legibility and rest notes
A word in a narrow tile is set no larger than about four and a half letter-widths of room across the tile (less its padding), so it has the same padding on both sides and is never cut.
- The grid is on screen from the first frame and nothing in it moves: a block lands in its own cells, so every edge of every block is a column or a row edge.
- The rebel is the only element whose edges are not on the grid; it is `data-over` and `data-bleed`, and covers blocks on purpose, so give it a word of one or two short words.
- Text in a block sits at its foot; give a block no more words than its span can hold (about two words in a two-column block on a tall frame).

## Provenance
original: our own design, no source.

## Known limits
- Rows are a sixth of the grid's height in every shape: a block of one row in a wide frame is wide and short.
- Two blocks given the same cells overlap; the layout does not move one away.
- The type of a block is set by its span alone; very long words in a narrow block are broken by the browser.
