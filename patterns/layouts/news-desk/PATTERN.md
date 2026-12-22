# layouts/news-desk

## Purpose
A television news package in one layout: a picture, a drawn page or one large figure fills the frame, a small programme mark stays in the top corner, a lower third (tag, headline bar, second bar) stands low in the frame and a thin ticker strip runs along the foot.

## Use when / Do not use when
**Use when**
- a short film built like a news package: a report with a picture, a document with its source, a figure with its source, and a mark that stays from the first scene to the last (`news-desk`)
- a scene that should be read with the sound off: the lower third and the ticker carry the words

**Do not use when**
- a printed article whose phrases are marked in turn (use `layouts/article`)
- one figure and nothing else (use `layouts/stat-hero`)
- a real channel's look: the mark is the user's own programme name, never a real broadcaster's

## Params
Every slot with no beat is hidden, so a scene shows only the parts it fills.

| name | type | default | meaning |
|---|---|---|---|
| `mark` | slot (text) | none | the programme's mark: a small accent plate in the top corner, the same in every scene; `entrances/desk-sting` plays the sting and the close on it (and, as `dir: bar`, wipes in the plates of the lower third) |
| `photo` | slot (asset) | none | a full-frame picture, cover-fitted, behind everything (`data-focus="photo"`); with `moves/push-in` and `moveParams.target = media` it pushes slowly while the type stays |
| `topic` | slot (text) | none | the small accent tag over the headline bar, one or two words |
| `headline` | slot (text) | none | the headline bar of the lower third; carries `mm-fit` |
| `deck` | slot (text) | none | the thinner second bar under the headline bar, one short line |
| `ticker-tag` | slot (text) | none | the short label at the left of the ticker strip |
| `ticker` | slot (text) | none | the ticker's items written `one|two|three`; give it `text/ticker-roll` |
| `page` | slot (no text) | none | a sheet of paper drawn as grey rules, filling the frame; the container of `page-title` and `phrase` |
| `page-title` | slot (text) | none | the page's heading |
| `phrase` | slot (text) | none | the line that matters, set among the rules; give it `text/marker-sweep` |
| `figure` | slot (number) | none | one large figure in the accent; give it `entrances/count` |
| `figure-label` | slot (text) | none | what the figure counts; carries `mm-fit` |
| `source` | slot (text) | none | a source tag in a thin outline, at the left above the ticker |
| `caption` | slot (text) | none | the words said, a few at a time, above the lower third; shown only in a scene with a headline bar |
| `closer` | slot (text) | none | the film's one sentence, under the mark when it has grown to the middle; carries `mm-fit` |
| `bar` | enum(surface\|ink\|accent) | `surface` | root `data-p-bar`: the plate of the headline bar |
| `deck-bar` | enum(ink\|surface) | `ink` | root `data-p-deck`: the plate of the second bar |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9; in a vertical film that names its app (`[data-platform]`) the lower third and the strip keep above the app's bottom band |

Brand knobs: bar, deck-bar (`style.patterns["layouts/news-desk"]`).

## Style variables consumed
- `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-surface`, `--mm-color-surfaceInk`
- `--mm-accent-text`
- `--mm-font-display`, `--mm-font-text`, `--mm-weight-display`, `--mm-weight-text`, `--mm-tracking-display`, `--mm-tracking-text`
- `--mm-headline-scale`
- `--mm-safe`, `--mm-size-body`, `--mm-size-display`, `--mm-size-h1`, `--mm-size-h2`
- `--mm-space-0`, `--mm-space-1`, `--mm-space-2`, `--mm-space-3`, `--mm-space-4`, `--mm-space-5`, `--mm-space-6`
- `--mm-zone-bottom`, `--mm-zone-side`, `--mm-zone-top`

## Legibility and rest notes
- The mark, the lower third, the source tag and the ticker stand on plates of palette roles, so none of their text lies on the picture; the pictures are masked by the gate.
- Everything stays inside the safe margin except the picture and the ticker strip, which run to the frame's edges.
- The two bars of the lower third arrive on their own beats (`entrances/mask-reveal`), so a moment passes between them; at rest nothing moves.
- Every slot with no beat takes no room: the lower third, the ticker and the figure hide their wrappers when all their slots are empty.

## Provenance
original

## Known limits
- One headline line wraps to at most three lines in a vertical frame; longer headlines shrink under `mm-fit`.
- The picture is cover-fitted: keep what matters in the middle, since a wide frame crops the top and the bottom and a tall frame the sides.
- The caption stacks on the lower third: a long headline plus a caption plate leaves a small picture band in a wide or square frame.
- A scene with no headline (the page, the figure, the sting, the close) shows no caption.
- The page is drawn as rules and carries no readable text but its title and the one phrase.
