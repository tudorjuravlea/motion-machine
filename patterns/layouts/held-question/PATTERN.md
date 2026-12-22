# layouts/held-question

## Purpose
One question held at the top for the whole film; under it a small pill names the step, a large drawing area shows it (a drawing from `data/step-drawing`, a picture or a figure) and one line says what it means.

## Use when / Do not use when
**Use when**
- a "why" or "how" film told in steps, each step a hard cut that changes only the pill, the drawing and the line
- an answer that the opening can be shown again for at the end, now that it makes sense

**Do not use when**
- a run of claims with their sources (use `layouts/evidence-card`: it has a card, no pill and no drawing)
- a film whose steps need a chart or a device in the area (use `layouts/stage`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | slot (text) | none | the question, at the top of every scene, set at one size so a shared question never changes size from scene to scene; removed when it has no beat |
| `tag` | slot (text) | none | the pill under the question: "Step 1", "Because"; `look: answer` makes it ink on canvas |
| `drawing` | slot (no text) | none | the large area under the pill, filled by an entrance of its own: `data/step-drawing` (loose molecules, molecules freezing, a balance tipping, ice floating) or any pattern that draws into its element; removed when it has no beat |
| `picture` | slot (asset) | none | a picture in the area; removed when it has no beat |
| `figure` | slot (text) | none | a large number in the area, in the accent |
| `headline` | slot (text) | none | one line under the area; carries `mm-fit`; `look: answer` sets it in the accent |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

Brand knobs: none

## Style variables consumed
- `--mm-align`
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-radius-2`
- `--mm-radius-4`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-6`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-side`
- `--mm-zone-top`

## Legibility and rest notes
- Every slot keeps its place in every scene, so the question is the same pixels from cut to cut; give it `instant: true` in every scene and a shared key with `transitions/shared-element` so it does not move at all while the pill and the drawing cross.
- The drawing area takes the whole height left between the pill and the line and keeps its picture whole inside it, so a drawing is as wide as the frame allows.
- Use one of drawing, picture or figure in a scene; they share the same area.

## Provenance
original: our own design, no source.

## Known limits
- The layout draws nothing itself: an empty `drawing` slot stays empty. Use `data/step-drawing` for the four built-in drawings, or a `picture`.
- In a wide frame the drawing area stands on the right, the question and the line on the left.
- The pill is one line and never wraps.
