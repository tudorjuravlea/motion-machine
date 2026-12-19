# layouts/talking-pitch

## Purpose
The speaker with a column of sales content: a headline, a sub line, up to four items that may wear a tick or a cross, a large figure, a body line and a call, laid out in the region the speaker leaves, with the caption on a plate along the foot of the frame.

## Use when / Do not use when
**Use when**
- a person delivers a sales script to camera and the film shows what they say beside them: a claim, a short list, a price, an ask
- one story is drawn wide and tall: the speaker is a column beside the content in a wide film and a strip below it in a tall one (a part's `frame` may name one per shape)

**Do not use when**
- the speaker needs a headline of their own over the picture (use `layouts/talking-full`: its headline stands on a plate in the top band)
- the recording is a screen recording to show on a device (use `devices/phone`, `laptop` or `browser`)
- more than four items: list them on a `layouts/list-reveal` scene without the speaker
- in a deck: decks do not play footage

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | the claim: at h1 times `--mm-headline-scale` beside a column, h2 times it above a lower strip, 1.2 times h2 times it when the speaker is not beside it; carries `mm-fit`; removed when it has no beat |
| `sub` | slot (text) | none | one line under the headline, at body size in the muted role; removed when it has no beat |
| `item-1` .. `item-4` | slot (text) | none | up to four lines that arrive in turn; removed from the flow when they have no beat; four is the cap, and a tall film shows three comfortably |
| `mark` | beat param on an item slot: enum(tick\|cross) | none | the kit's drawn glyph before the item, as in `layouts/list-reveal`: `tick` in the accent role, `cross` in the muted role; an item with no `mark` keeps its accent square |
| `figure` | slot (text or a value) | none | one large number in the accent text role, tabular (for `entrances/count`), drawn first in the block; removed when it has no beat |
| `body` | slot (text) | none | a line at body size in the muted role; removed when it has no beat |
| `call` | slot (text) | none | a short call to act on, in a filled band (the accent role, its own ink on it) at the end of the block; removed when it has no beat |
| `caption` | slot (text) | none | a plate (canvas ground) at the foot: centred over the speaker in `bottom`, under the speaker inside the column beside a `side` column; `text/caption-karaoke` puts the spoken words here, at body or subhead size; in a vertical film that names its app it ends above that app's bottom band and between its side bands; removed when it has no beat |
| `frame` | scene field | the brand's `frame`, else `hero` | where the speaker stands, as in `layouts/talking-full`: `side` (a column), `bottom` (a strip along the foot), `hidden` (the speaker leaves). In `side` the block is left-aligned in the rest of the frame; in `bottom` it is centred above the strip; with `hidden`, or with no frame named, it is centred in the safe area with a larger headline. A story names the frame per shape with `variants` on the scene, and a format's part may key its `frame` by shape |
| `footage` | markup | the story's `footage` | not a slot: an `<img data-footage data-media data-keep>` the kit places and points at the frame of `story.footage` that the edit maps `t` to |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

Brand knobs: those of `layouts/talking-full` (frame, panelFrame, side, corner, sideSize, insetSize, bottomSize, bandSize, drift, face), set under `style.patterns["layouts/talking-pitch"]`. This layout starts with `side: right`, `sideSize: 0.4` and `bottomSize: 0.62` (a lower strip tall enough that the caption at its foot stands below the head); a brand's own values win.

## Style variables consumed
- `--mm-accent-text`
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h1`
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
- The content block stands on the scene's ground in the region the speaker leaves (`--mm-panel-*`, written by the kit from the scene's frame), never over the picture; the caption is the only text over the speaker and sits on a canvas plate, so every text is the brand's ink on canvas whatever the footage shows.
- The footage is an `<img data-media>` leaf, so the gate's pixel rules mask its content box; it carries `data-keep` because it is present from the scene's first frame. The frame shown is a function of the film's `t` alone (the kit decodes it before pixels are read), so any seek order gives the same picture.
- A vertical film that names its app (`story.platform`): the kit writes `data-platform`, `--mm-zone-top`, `--mm-zone-bottom` and `--mm-zone-side`. In `bottom` the speaker's strip runs to the foot of the frame, under the app's bottom band, and the caption's plate ends above that band (a strip is a picture, not text; the caption is the one text that must stay clear); the block starts below the app's top band. The strip is tall enough that the caption stands below the head.
- Empty slots take no room, so a block with a headline and two items is centred as one.
- Beside a column the caption is as wide as the column at most: a long caption group wraps to a second line over the speaker.
- The caption is marked `data-face-safe`: where it would cover the face (the matte's head, else a default box) the kit moves it clear. W-FACE warns where it cannot.

## Provenance
original

## Known limits
- The footage covers its box (`object-fit: cover`): a recording that is wide is cropped to a column or a strip; a wide recording in a tall film is reframed by `mm reel` / `mm format build` first.
- With no frame named (and none set by the brand) the speaker fills the frame under the block, and the block's text is bare on the picture: name a frame. A `hero` or `inset` scene has the same fault; use `layouts/talking-full` for a headline over the speaker.
- The headline is fitted by `mm-fit` to the room the block leaves, never under 0.6 of its size; keep it to two or three lines.
- Four items in a tall film with a headline, a sub line and a call do not fit the strip above the speaker: keep three, or drop the sub line.
- The caption's room beside a column is one line at the subhead size.
- The glyph's stroke rules are repeated from `layouts/list-reveal` (a pattern's CSS is its own); the glyphs, the drawing and the marked slots are the kit's.
