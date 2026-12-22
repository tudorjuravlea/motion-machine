# layouts/page

## Purpose
One leaf of a book: a sheet of paper with text set at its left edge, filling it like a book spread, and a running line at the foot.

## Use when / Do not use when
**Use when**
- a film that is read as pages: one leaf for each thought, the words set in black on paper
- a story that turns once, on a leaf of another tone (a grey page)

**Do not use when**
- a short claim to be set large and centred (use `layouts/statement`)
- a list or a figure (use `layouts/list-reveal` or `layouts/stat-hero`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | the text of the leaf, in the display face, left-aligned and ragged on the right; carries `mm-fit`; a slot whose beat sets `tone: grey` makes the whole leaf grey |
| `folio` | slot (text) | none | the running line at the foot, over a hairline: a title, a page number; removed when it has no beat |
| `tone` | param on the `headline` beat (enum(paper\|grey)) | `paper` | `grey` lays the muted role over the paper, so the leaf is a duller page of the same book |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

Brand knobs: none; the paper is the style's surface role and the type its display and text faces.

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-space-0`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-top`

## Legibility and rest notes
- The text keeps its place from the first frame: a slot whose words arrive later (`text/typeset`) is laid out whole, so nothing moves as a word stands.
- Text is the paper's ink role on the paper, and on the grey leaf the muted role laid over the paper at 38 %, which keeps the ink above the gate's contrast floor in the shipped palettes.
- With a platform named, the text starts below the app's top band and the folio stands above its bottom band.

## Provenance
original (our own design; no source)

## Known limits
- The grey leaf is the muted role over the paper: a palette whose muted is close to its ink gives a dark leaf, and the text would then need its own contrast check.
- A long text shrinks to the room (`mm-fit`, to 60 % of its size), then the gate's overflow rule judges it: keep a leaf to about thirty words.
