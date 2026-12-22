# layouts/talking-drawn

## Purpose
The real speaker, cut out with a pale edge like a sticker, in a room that is only drawn: a wobbling line drawing behind them, a drawn table or fence in front of them, and one large handwritten word over the head.

## Use when / Do not use when
**Use when**
- a talking film should look made, not filmed, and the speaker's own room is plain or untidy
- each thought can be one or two words

**Do not use when**
- the recording has no matte (run `mm footage matte --name <n>`): the speaker cannot leave their room
- the place matters and must be believed: show the real one (`layouts/talking-full`, `layouts/talking-depth`)
- the words are sentences: use `layouts/talking-board`

## Params
| name | type | default | meaning |
|---|---|---|---|
| `room` | slot (no text) | none | what is drawn behind the speaker: an `entrances/drawn-room` beat with its `kind`; the beat param `ground` (`accent`, `ink`; the canvas when absent) colours the whole scene |
| `table` | slot (no text) | none | what is drawn in front of them: the same pattern with `place: front` |
| `word` | slot (text) | none | one or two words over the head, beside it in 16x9, on a halo of the ground so no line runs through them; carries `mm-fit`; `tone: accent` |
| `caption` | slot (text) | none | the spoken words on a plate at the foot, on the drawn table |
| `data-format` | html attribute | set by the kit | in 16x9 the word stands beside the head; a frame wider than the recording (4x5, 1x1, 16x9) shows the speaker whole |

Brand knobs: frame, side, corner, sideSize, insetSize, bottomSize, drift, face (under `style.patterns["layouts/talking-drawn"]`, as on `layouts/talking-full`).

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
- `--mm-space-2`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- On an accent or ink ground the lines, the word and the coloured things change role together, so the drawing is never ink on ink.
- A head filmed high in the frame is let down until a quarter of the frame is free over it for the word (not in 16x9, where the word stands beside it); the table hides the edge that leaves.
- The pale edge is drawn from the matte, so it follows the speaker in every frame.

## Provenance
original

## Known limits
- A matte with a ragged edge gives a ragged sticker.
- The room does not follow a moving camera: film on a stand.
