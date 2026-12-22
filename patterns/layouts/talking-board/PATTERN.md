# layouts/talking-board

## Purpose
What is said is written above the speaker's head: a headline, a figure, a picture or up to four short lines, and the caption. The picture fades into plain ground from behind the shoulders up, so the words float on it and the whole head stays in view.

## Use when / Do not use when
**Use when**
- a person explains one thing at a time and the film writes it down as they say it
- captions need a place of their own, higher than the head

**Do not use when**
- the speaker should fill the frame (use `layouts/talking-full`)
- a sales script with a price and an ask (use `layouts/talking-pitch`)
- in a deck: decks do not play footage

## Params
| name | type | default | meaning |
|---|---|---|---|
| `board` | slot (text) | none | the place for the words, so a beat can bring it in as one; with no beat it is simply there |
| `headline` | slot (text) | none | what it is about, at h1 times `--mm-headline-scale`; carries `mm-fit`; removed when it has no beat |
| `figure` | slot (text) | none | one large number or a few words; removed when it has no beat |
| `picture` | slot (asset) | none | a picture above the head; removed when it has no beat |
| `item-1` .. `item-4` | slot (text) | none | up to four short lines, each underlined in the accent; removed when they have no beat |
| `mark` | beat param on an item slot: enum(tick\|cross) | none | the kit's drawn glyph before the line |
| `caption` | slot (text) | none | the spoken words, the last line above the head; removed when it has no beat |
| `frame` | scene field | `bottom` | where the speaker stands, as in `layouts/talking-full`; the words take the region they leave |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- Nothing is over the head: the words end at `--mm-head-top`, the highest head of the shots the scene shows, so they do not move at a cut.
- With a matte (`mm footage matte`) the fade runs down to the shoulders behind the person; without one it ends where the head begins, so it never veils the face.
- The ground is the canvas role: light or dark follows the scene's `scheme`.
- The footage is an `<img data-media data-keep>` leaf whose frame is a function of the film's `t`.
- A new scene on the same layout is a wiped one: the ground stays, what was written goes.

## Provenance
- kurbaitaev/ghost-editor, MIT: ideas only, in our own words and code; nothing copied.

## Known limits
- Brand knobs are those of `layouts/talking-full`, under `style.patterns["layouts/talking-board"]`; this layout starts with `frame: bottom` and `bottomSize: 0.72`, the recording fitted from its top edge. A speaker filmed with much room over their head needs a larger `bottomSize`.
- A headline, a picture and four lines do not fit together: choose two of them.
- Made for a tall frame; a square or wide one has little room above a head: use `frame: side` there.
