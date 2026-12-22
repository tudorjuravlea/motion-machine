# layouts/newsprint

## Purpose
A page of grey newsprint with one large picture printed on it in black dots, one object in the accent, a small typewritten label and a bottom caption.

## Use when / Do not use when
**Use when**
- a documentary told over long, slow pictures: the page is grey, the picture is dots, and exactly one thing in the scene has colour
- with `entrances/halftone-cut` (`paper: none`) on the picture and (`ink: accent`) on the one coloured object, and `entrances/typewriter` on the label
- a long narration carried by a caption at the foot

**Do not use when**
- a scene that needs more than one coloured thing: the accent marks the one thing to look at
- a picture that must keep its own colours

## Params
| name | type | default | meaning |
|---|---|---|---|
| `label` | slot (text) | none | a small typewritten place or date, a few words, set in capitals with wide spacing; removed when it has no beat |
| `backdrop` | slot (asset) | none | the large picture, printed in black dots straight on the page; a beat's `asset` is the picture and its `text` is not shown |
| `spot` | slot (asset) | none | the one object in the accent, smaller, overlapping the picture's lower edge; a beat's `asset` is the picture and its `text` is not shown |
| `caption` | slot (text) | none | the narration at the foot of the page; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-font-text`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-caption`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-5`
- `--mm-tracking-text`
- `--mm-weight-text`

## Legibility and rest notes
- The page is the canvas role with the ink laid over it as shades (a grey), so it follows the brand's palette: a pale canvas gives light grey newsprint, a dark canvas gives a dark grey page.
- The label and the caption are the ink role on that grey, large and level; the picture stands clear of them.
- Grain, dot field, crease and worn edges are drawn once from the palette and never move.
- Keep clear of an app's bands with `[data-platform]`.

## Provenance
original

## Known limits
- The one-coloured-thing rule is the format's and the piece's to keep: the layout holds two picture slots and cannot stop a second coloured picture being put in.
- The picture slot crops its picture to the box (it covers it); a picture with its subject at the edge loses some of it.
- The grey is made from the ink laid over the canvas: a brand whose canvas and ink are close in tone gets a page with little grain.
