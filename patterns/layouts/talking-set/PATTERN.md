# layouts/talking-set

## Purpose
The speaker cut out of their recording in a set drawn in the brand's colours, with one large word behind the head and the spoken words at the foot.

## Use when / Do not use when
**Use when**
- a person talks to camera and the style wants another place than their room
- every thought should get its own picture while the speaker stays the same size

**Do not use when**
- the recording has no matte (run `mm footage matte --name <n>`)
- the speaker's own room matters to the story (use `layouts/talking-depth`)
- the thought needs a diagram or a figure: cut to a full screen

## Params
| name | type | default | meaning |
|---|---|---|---|
| `set` | slot (`entrances/speaker-set`) | none | what stands behind the speaker; its beat also takes `room` (`keep`, `dim`, `fade`: how much of the speaker's own room stays; none when absent) and `speaker` (`mono`: black and white, `paper`: a cut paper edge) |
| `near` | slot (`entrances/speaker-set`) | none | the same set's front part (`place: front`) |
| `behind` | slot (text) | none | one word behind the head, as large as the width and the room over the head allow |
| `line` | slot (text) | none | a small line on a plate at the top |
| `front` | slot (text) | none | a word or three over the caption in an accent plate; carries `mm-fit` |
| `figure` | slot (text) | none | a short number or sign beside the caption, on the band of `kind: blocks` |
| `caption` | slot (text) | none | the spoken words at the foot |
| `data-format` | html attribute | set by the kit | in 16x9 the band is lower and stands in one row; square frames keep the foot tighter |

Brand knobs: frame, side, corner, sideSize, insetSize, bottomSize, drift, face (under `style.patterns["layouts/talking-set"]`, as on `layouts/talking-full`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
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
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- A close recording is stepped back until a quarter of the frame is free over the head, so the word is never hidden (`data-head-room`).
- Captions are plain type on the set's own ground: no plate is ever laid over a person.
- The word behind may be covered by the head: its ends must still say it.
- The room is only shown when the set's beat asks for it.

## Provenance
original

## Known limits
- A hand that leaves the body's outline is cut as well as the matte cut it.
- A recording that crops the shoulders shows that crop when it steps back: a set with something in front hides it.
