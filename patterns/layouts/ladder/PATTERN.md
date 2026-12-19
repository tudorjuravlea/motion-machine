# layouts/ladder

## Purpose
One question and up to seven answers that climb the frame, each with a longer and thicker bar than the last.

## Use when / Do not use when
**Use when**
- a thing that gets worse, larger or stranger by steps
- a film that must be followed with the sound off

**Do not use when**
- steps of equal weight (use `layouts/list-reveal`)
- measured values: the bars show order, not amounts (use a `data/` pattern)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | the question, at the top; carries `mm-fit`; removed when it has no beat |
| `rung-1` .. `rung-7` | slot (text) | none | the steps, the first at the foot of the frame; hidden when they have no beat |
| `caption` | slot (text) | none | one line of subtitles; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The rungs keep their places from the first frame, so nothing already read moves when the next one lands.
- The bars are drawn by the layout and arrive with their rung.

## Provenance
- A public page on short question-and-answer films, no licence stated: ideas only, in our own words and code; nothing copied.

## Known limits
- Seven rungs in a wide frame are one short line each.
- The bars step evenly whatever the words say: do not use them for numbers a viewer could compare.
