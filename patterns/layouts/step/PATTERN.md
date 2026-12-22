# layouts/step

## Purpose
One numbered step: its number has a corner of its own, and the step is shown in the rest of the frame as words, a picture, or words in a card; the number and the content swap sides from scene to scene and every third scene stands on the accent colour.

## Use when / Do not use when
**Use when**
- a how-to or a method told one numbered step a scene, each scene lasting one to two seconds
- a film where the setting must change at every step (side, ground) while the number stays the hero

**Do not use when**
- a list that is read as a whole (use `layouts/list-reveal`)
- steps with a long paragraph each: the words are one short line and a note

## Params
| name | type | default | meaning |
|---|---|---|---|
| `number` | slot (text) | none | the step's number, in the corner; give it `entrances/number-dock` to open on it filling the frame |
| `headline` | slot (text) | none | the step in a few words; carries `mm-fit`; removed when it has no beat |
| `picture` | slot (asset) | none | a picture that shows the step; removed when it has no beat |
| `note` | slot (text) | none | one smaller line under the step; removed when it has no beat |
| `look` | beat param on `headline` | none | `card`: the headline and the note stand together on a card in the surface role |
| `size` | beat param on `headline` | none | `display`: the headline at the display role, for a closing scene that has no number (it is then centred) |
| `ground` | layout param | `cycle` | `cycle`: every third scene is the accent colour; `plain`: never |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

Brand knobs: ground

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-headline-scale`
- `--mm-radius-2`
- `--mm-radius-3`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-space-6`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The places of the slots are kept from the first frame, so nothing already read moves when the next slot arrives; only the number moves, from the middle of the frame to its corner.
- Sides swap by the scene's place in the film (every second scene), and the accent ground by every third; each scene is judged on its own ground, so text on the accent ground wears the accent ink.
- A card is the surface role with its own ink, so it reads on the accent ground and on the dark one.

## Provenance
original: our own design, no source.

## Known limits
- The side and the ground follow the scene's place among the film's scenes: a film that mixes this layout with others swaps sides by the count of all of them.
- A picture is shown whole inside half the frame's height; a very tall picture is small.
- Three-digit numbers dock smaller than one digit would, since they are sized from their own ink.
