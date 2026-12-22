# layouts/cutout-board

## Purpose
Cut-outs printed in dots on one flat colour: a large hero, a second lying partly under it, one object that comes back in the same corner every scene, and hand-drawn marker strokes (a ring, an arrow, an underline) round them.

## Use when / Do not use when
**Use when**
- an explainer in the look of a printed collage: objects cut out and stuck on a flat colour, one colour a scene
- with `entrances/halftone-cut` on the cut-outs and `entrances/pen` on the marker strokes
- an object that should recur scene after scene and change a little each time (give each scene its own picture of it)

**Do not use when**
- a photograph that must stay whole and in colour: every cut-out is printed in dots
- a scene with a lot of text: the headline is a few words

## Params
| name | type | default | meaning |
|---|---|---|---|
| `ground` | slot (none) | none | the flat colour of the scene, filled by a beat that is instant at the start; its param `tone` is accent, canvas, ink or muted (accent when it is not given) |
| `headline` | slot (text) | none | a few words, large, in the display type; carries `mm-fit`; removed when it has no beat |
| `cutout-1` | slot (asset) | none | the hero cut-out, large; a beat's `asset` is the picture, its `text` is not shown |
| `cutout-2` | slot (asset) | none | a second cut-out, lower left, lying partly under the hero |
| `returning` | slot (asset) | none | the object that comes back every scene, lower right |
| `ring` | slot (strokes) | none | a hand-drawn ring round the hero, drawn by `entrances/pen` |
| `arrow` | slot (strokes) | none | a hand-drawn arrow from the second cut-out to the hero |
| `underline` | slot (strokes) | none | a hand-drawn underline under the headline |
| `caption` | slot (text) | none | one line of subtitles; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The ground is one flat palette role, no gradient and no texture; the headline and the strokes take the colour that reads on it (on accent: accent ink and ink; on canvas: ink and accent; on ink: canvas and accent; on muted: canvas and ink).
- The marker strokes are paths only: they carry no letters, and the pen leaves them whole at rest.
- The cut-outs lie a few degrees off level; the headline is level.
- Keep clear of an app's bands with `[data-platform]`.

## Provenance
original

## Known limits
- The marker slots are placed for a hero of the shape given here (a square box): a very wide or very tall picture is contained in its box and the ring round the box may stand clear of it.
- The ring, the arrow and the underline have one drawn shape each; a second ring is a second scene.
- The cut-outs overlap on purpose; a long headline reaches the hero's top edge.
