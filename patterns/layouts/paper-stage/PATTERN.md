# layouts/paper-stage

## Purpose
A scene built from cut paper, back to front: a backdrop piece, a far ground, up to four set pieces, a near ground and a hero, with a headline on a torn label.

## Use when / Do not use when
**Use when**
- a place or a situation should put itself together while a voice describes it
- your own cut-out pictures stand in the scene (a beat's `asset` on a set piece or the hero)

**Do not use when**
- the subject must be shown exactly: the drawn shapes are signs, not pictures
- more than one hero: the eye needs one last piece

## Params
| name | type | default | meaning |
|---|---|---|---|
| `back` | slot (text) | none | the backdrop piece: a sun by default; hidden when it has no beat |
| `ground-1` and `ground-2` | slot (text) | none | the far and the near ground; hidden when they have no beat |
| `piece-1` .. `piece-4` | slot (text) | none | the set pieces (a house, a tower, two trees by default), or a cut-out picture; hidden when they have no beat |
| `hero` | slot (text) | none | the piece that lands last, or a cut-out picture; hidden when it has no beat |
| `shape` | beat param on a piece: enum(hill\|house\|tower\|tree\|cloud\|sun\|box\|person\|chair) | the slot's own | which shape is cut |
| `tone` | beat param on a piece: enum(paper\|ground\|accent\|muted\|ink) | the slot's own | which palette role fills it |
| `headline` | slot (text) | none | a short line on a torn label; carries `mm-fit`; removed when it has no beat |
| `caption` | slot (text) | none | one line of subtitles; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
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
- A piece is an ink outline round a palette role, cut by one polygon, so it belongs to any brand.
- Land the pieces back to front, with `entrances/paper-land`, and the hero last.

## Provenance
- audrey-560/hyperframes-tactile-collage, MIT: ideas only, in our own words and code; nothing copied.

## Known limits
- Nine shapes are drawn; for anything else give the beat a cut-out picture.
- The places are fixed: a piece is moved by taking another slot.
