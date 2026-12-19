# layouts/evidence-card

## Purpose
A question that stays at the top, and under it one card with the proof of what is being said: a picture, a figure, or a quoted line with its source; or one bare line with no card.

## Use when / Do not use when
**Use when**
- a claim is answered by showing where it comes from
- a run of short scenes under one unchanging question

**Do not use when**
- a quote with no source, or a number nobody can check: the card says it is proof
- a list (use `layouts/list-reveal`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | slot (text) | none | the question, small, at the top of every scene; removed when it has no beat |
| `card` | slot (text) | none | the card itself, so it enters as one object; a beat with no text |
| `picture` | slot (asset) | none | a picture in the card; removed when it has no beat |
| `figure` | slot (text) | none | a large number in the card; removed when it has no beat |
| `quote` | slot (text) | none | a line in the card; removed when it has no beat |
| `source` | slot (text) | none | where it comes from, under a hairline; removed when it has no beat |
| `headline` | slot (text) | none | one line with no card, for the turn and the limit; carries `mm-fit`; removed when it has no beat |
| `caption` | slot (text) | none | one line of subtitles; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-radius-1`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-0`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- Give what is in the card `instant: true` at the card's own time, so the card arrives as one thing with its content on it.
- The card is the surface role with its own ink, so it reads on a dark scheme and on a light one.

## Provenance
- A public page on short question-and-answer films, no licence stated: ideas only, in our own words and code; nothing copied.

## Known limits
- The card is as tall as its content: a quote of more than four lines leaves little room for a picture.
- A card and a `headline` share the middle of the frame: use one a scene.
