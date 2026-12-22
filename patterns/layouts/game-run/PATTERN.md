# layouts/game-run

## Purpose
A side-view video game with its overlay: a level label, hearts, a score and a progress bar on top, a pixel world behind, and the words large in the sky, on a block, on a crate or on a flag.

## Use when / Do not use when
**Use when**
- a story told as a run: steps to take, one thing in the way, a goal, a takeaway
- a film that must be followed with the sound off and should feel like play

**Do not use when**
- the subject is grave: the hearts and coins make light of it
- the words are long: a block, a crate and a flag hold one short line or two

## Params
| name | type | default | meaning |
|---|---|---|---|
| `world` | slot | none | the pixel world and the overlay; give it `entrances/pixel-run` with its `moment` |
| `kicker` | slot (text) | none | a short line in the accent above the headline, as "Level clear" |
| `headline` | slot (text) | none | the title or the takeaway, large in the sky; carries `mm-fit` |
| `start` | slot (text) | none | the line under a title, as a game's "press start" |
| `step` | slot (text) | none | the words on the block the hero lands on; two lines at most |
| `problem` | slot (text) | none | the words on the crate that drops in |
| `goal` | slot (text) | none | the words on the flag |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The words are the brand's own faces, never a pixel face.
- A carrier stands on the ground and grows upward with its words.
- In a vertical film that names its app the ground is deeper than the bottom band, the words start under the overlay, and the overlay sits under the top band and inside the sides.

## Provenance
original

## Known limits
- One carrier a scene.
- The layout has no captions: the words on screen are the story.
