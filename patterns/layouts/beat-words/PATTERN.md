# layouts/beat-words

## Purpose
One line of large centred words that fills most of the width, with an optional row of beat-following bars under it as wide as the words.

## Use when / Do not use when
**Use when**
- a lyric or a slogan set as type only, one line to a scene, cut on the bars of a song
- the line should stay on screen while a row of level bars moves under it

**Do not use when**
- more than about eight words (the size is large and the line wraps to many lines)
- the words need a sub line, a picture or a rule: use `layouts/statement` or `layouts/title-stack`

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | the words, centred, at about 80 to 90 % of the safe width, broken over two or three lines where the frame is tall; carries `mm-fit`, so a long line shrinks to the room |
| `figure` | slot (data) | none | an optional figure under the words as wide as the words' box; meant for `data/level-bars`; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9: the words are a step smaller in the square and the bars are taller in the wide frame |

## Style variables consumed
- `--mm-color-ink`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The words and the bars are one centred group inside `--mm-safe`; both are as wide as the box, so the bars are never narrower than the line above them.
- The headline is the display role times `--mm-headline-scale` times a share that is larger than a statement's; the kit shrinks it by at most 40 % if it does not fit, so no text crosses the safe margin.
- Text is always centred, whatever the brand's composition says, so every line of a song sits on one axis.
- Empty slots are removed from the flow with `[data-empty]`.

## Provenance
original: our own design, no source.

## Known limits
- Very long lines shrink to 60 % of their size and then overflow; keep a line to about eight words.
