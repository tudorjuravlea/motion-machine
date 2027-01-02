# entrances/play-board

## Purpose
A plan shown the way a coach shows it: a field from above, our discs and theirs, and each move drawn as an arrow and then walked.

## Use when / Do not use when
**Use when**
- who goes where, and in what order, is the story
- a team plan reads better as a play than as a list

**Do not use when**
- more than eight moves
- a real match is analysed and the places are not known

## Params
| name | type | default | meaning |
|---|---|---|---|
| `field` | enum(football\|court\|plain) | `football` | the lines on the board: a football pitch, a basketball court, or only a middle line for any plan |
| `ours` | string | none | where our discs stand: `50,10 30,35 70,35` (across, then up the field, 0 to 100), up to eleven |
| `theirs` | string | none | where theirs stand, written the same way |
| `ball` | string | none | where the ball starts; empty has none |
| `moves` | string | none | what happens, in order: `1 > 40,70 \| ball > 50,95`, a disc of ours by its number or the ball, up to eight |

Brand knobs: field (under `style.patterns["entrances/play-board"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-device-shade`
- `--mm-font-display`
- `--mm-font-mono`
- `--mm-font-text`
- `--mm-radius-1`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-tracking-display`
- `--mm-tracking-mono`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-mono`
- `--mm-weight-text`

## Legibility and rest notes
- Our discs are the accent with a number, theirs are crosses, so the two are told apart without colour.
- At p = 1 everyone stands where the last move took them and the arrows stay.

## Provenance
original

## Known limits
- On a wide frame the field lies on its side and we play to the right.

## Library
- elements: illustration, line
- behaviour: stroke-drawing, slide, stagger
- style: geometric, minimal, corporate
- purpose: explain, guide
- needs: script
- sound: step, tick
- settings: content=ours,theirs,ball,moves; look=field
