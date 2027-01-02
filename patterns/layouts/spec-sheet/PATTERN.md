# layouts/spec-sheet

## Purpose
A sheet from a drawing board: graph paper ruled fine and coarse, a double frame, a name over one large board and the spoken words under it.

## Use when / Do not use when
**Use when**
- a thing is explained by taking it apart: `ui/spec-sheet`, `ui/moment-wall` with `board`, or a figure such as `entrances/blueprint`
- a run of sheets goes through the same kind of thing one by one

**Do not use when**
- the picture is a photograph or a device (use `layouts/picture` or `layouts/stage`)
- the words carry the scene (use `layouts/statement`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `sheet` | slot (drawing) | none | the board: any pattern that fills its slot |
| `headline` | slot (text) | none | the name over the board, on an opening or a closing sheet |
| `line` | slot (text) | none | a few words under the name |
| `caption` | slot (text) | none | the spoken words, large, under the board |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1, 4x5 and 16x9. |

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-line`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-weight-display`
- `--mm-tracking-display`
- `--mm-safe`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-size-body`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`

## Legibility and rest notes
- The ruling is a thin coat of ink, 15 % on the coarse lines and 6 % on the fine ones, so words on it keep their contrast in any brand.
- The caption keeps the room of two lines from the first frame, so the board does not move when words come.

## Provenance
Public UI motion collections, films watched frame by frame in January 2027: the ruled sheet is a form seen there. Drawn here; no code, art or footage taken.

## Known limits
- One board a scene.
- The frame stands outside the safe margin on purpose: it is paper, not content.
