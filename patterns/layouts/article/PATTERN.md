# layouts/article

## Purpose
A printed article that fills the frame: a masthead over a double rule, a label, a headline in the display face, and columns of body text drawn as grey rules of uneven length with up to four real phrases set among them.

## Use when / Do not use when
**Use when**
- phrases that are read out and marked one after another, over a page that looks printed (`text/marker-sweep`, `moves/lean-in`)
- the user's own article, notes or write-up, shown as a page

**Do not use when**
- a real publication, its name or its words: the masthead is the user's own words and the label says it is their own article
- body text meant to be read in full: the grey rules carry no words, only the phrases do
- a headline and one figure (use `layouts/statement` or `layouts/stat-hero`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `masthead` | slot (text) | none | the top line over the double rule: the user's own name for their piece, never a real publication's; removed when it has no beat |
| `label` | slot (text) | none | the small line under the masthead; it must say that this is the user's own article (for example "An article of our own"); removed when it has no beat |
| `headline` | slot (text) | none | the headline in the display face; carries `mm-fit`; removed when it has no beat |
| `phrase-1` .. `phrase-4` | slot (text) | none | the phrases set among the rules, each a `data-focus` of the camera (`phrase-1` .. `phrase-4`); removed when they have no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9: two columns, three in a wide frame. |

## Style variables consumed
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-0`
- `--mm-space-1`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-top`

## Legibility and rest notes
- The sheet is the style's surface role over the whole frame, with no gutter, so a camera that leans in (`moves/lean-in`) never shows past it.
- The grey rules are the ink role at 17 % and have no words; they are decoration, so the gate reads only the masthead, label, headline and phrases.
- The columns space their blocks and phrases evenly down the body, so the phrases stand at the same places whatever the number of rules each format shows.
- With a platform named, the sheet starts below the app's top band and ends above its bottom band.

## Provenance
original (our own design; no source)

## Known limits
- the text slots are marked `data-bleed`: the camera of `moves/lean-in` carries the masthead and headline past the safe margin on purpose, so the edge check does not read them as a mistake
- Up to four phrases; the left column holds the first two, the middle the next two, and a wide frame adds a column of rules and a grey plate.
- A phrase longer than about eight words wraps to three lines in a narrow column and may crowd its neighbour rules.
- The grey plate in a wide frame is a plain block, never a picture.
