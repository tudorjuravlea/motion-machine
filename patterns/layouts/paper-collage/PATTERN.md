# layouts/paper-collage

## Purpose
Sheets of torn paper on a paper table: a headline sheet, up to three cards, a picture and one round sticker, with a paper band along the top for the spoken words.

## Use when / Do not use when
**Use when**
- an explainer that should look cut and laid by hand
- with `entrances/paper-land` for the sheets and `transitions/tear-sheets` between scenes: the sheets are ripped, the table is not

**Do not use when**
- dense text: a sheet holds a few words
- a brand whose rules forbid texture or torn edges: the paper is what this layout is

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | the headline sheet; carries `mm-fit`; removed when it has no beat |
| `card-1` .. `card-3` | slot (text) | none | up to three smaller sheets; removed when they have no beat |
| `picture` | slot (asset) | none | a picture on a sheet; removed when it has no beat |
| `sticker` | slot (text) | none | a round scalloped sticker in the accent, one to three words; removed when it has no beat |
| `band` | slot (text) | none | the paper band itself, so a beat can bring it in |
| `caption` | slot (text) | none | one line on the band; the band goes when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The paper lies a degree or two off level; the text on it is level.
- Every sheet is an ink outline round the surface role, cut by one irregular polygon, so the edge reads on any palette.

## Provenance
- audrey-560/hyperframes-tactile-collage, MIT: ideas only, in our own words and code; nothing copied.
- A public page on torn-paper explainers, no licence stated: ideas only, in our own words and code; nothing copied.

## Known limits
- The torn edges are three drawn shapes used in turn, stretched to the sheet: a very long sheet shows long tears.
- The sticker stands in the lower right corner over whatever is there: with three cards in a tall film, check it does not cover the third.
