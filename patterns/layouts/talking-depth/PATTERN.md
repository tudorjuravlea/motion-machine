# layouts/talking-depth

## Purpose
The speaker in their own room with things between them and the wall: a huge word behind the head, a ring of up to eight cards that passes behind them and in front again, and one word on the chest.

## Use when / Do not use when
**Use when**
- the speaker's own room should stay, and the words should stand in it
- three to eight short things belong to what is said: tools, names, steps, pictures

**Do not use when**
- the recording has no matte (run `mm footage matte --name <n>`): nothing can then pass behind the speaker
- the brand's own ground should replace the room (use `layouts/talking-cutout`)
- the word behind carries a fact or the call to action: it is decoration

## Params
| name | type | default | meaning |
|---|---|---|---|
| `behind` | slot (text) | none | one or two words behind the speaker, as large as the width and the room over the head allow; beat params `lines` (1 or 2), `tone` (`accent`, `ink`; the canvas when absent) and `see: through` |
| `item-1 .. item-8` | slot (text, a picture or a tile) | none | the cards of the ring, the first one nearest; the scene's `moves/ring` carries them round; hidden when they have no beat |
| `line` | slot (text) | none | a small line on a plate at the top, or over the word on the chest when a word stands behind the head |
| `front` | slot (text) | none | a word or three in front of the speaker, on the chest, in an accent plate; carries `mm-fit` |
| `caption` | slot (text) | none | the spoken words on a plate at the foot |
| `data-format` | html attribute | set by the kit | the ring and its cards are narrower in 16x9 and smaller in 1x1 and 4x5 |

Brand knobs: frame, side, corner, sideSize, insetSize, bottomSize, drift, face (under `style.patterns["layouts/talking-depth"]`, as on `layouts/talking-full`).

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
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The ring is tilted round the head the matte found: the far half passes behind it at the height of the forehead, the near half in front of the neck, under the chin, never over the face.
- Cards are upright whatever their place. In the near half their words are over the body floor; at the back a card is smaller, darker and a little out of focus, and the gate does not read it there.
- The recording is fitted from its top edge, so a square frame keeps the head. A frame wider than the recording (4x5, 1x1, 16x9) shows it whole, with its own room out of focus on both sides, so the plates have the chest and never the face.
- The word behind may be covered by the head: its ends must still say it.

## Provenance
original

## Known limits
- A speaker who fills the frame leaves the ring little room: film them from the chest up with space at both sides.
- A hand that leaves the body's outline is cut as well as the matte cut it.
