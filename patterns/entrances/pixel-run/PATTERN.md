# entrances/pixel-run

## Purpose
A side-view pixel world and a small hero who runs through it: a title, a level with a block and a coin, a crate that drops and costs a heart, a flag reached, a level clear, under an overlay that counts the film's real scenes.

## Use when / Do not use when
**Use when**
- the slots of `layouts/game-run`, one moment each
- a story that reads as a run toward a goal

**Do not use when**
- any other layout: the world reads that layout's slots and variables
- a chart or a measured value: the score counts blocks landed and hearts kept, nothing about the subject

## Params
| name | type | default | meaning |
|---|---|---|---|
| `moment` | enum(title\|level\|trouble\|goal\|clear\|crate\|flag) | `level` | which moment: the world of a title, level, trouble, goal or clear scene (on the `world` slot), a `crate` dropping with its words, or a `flag` hoisted with them |
| `word` | string | `LEVEL` | the word before the level number |
| `body` | enum(accent\|ink\|muted\|surface) | `accent` | the palette role the hero is made of |
| `ground` | enum(muted\|ink\|accent\|line) | `muted` | the palette role the ground is made of |
| `backdrop` | enum(hills\|skyline) | `hills` | what stands behind the ground |
| `fall` | number | 0.5 | seconds the crate takes to fall to its first contact, 0.3 to 1 |

**Brand knobs:** `word`, `body`, `ground`, `backdrop` (`style.patterns["entrances/pixel-run"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-safe`

## Legibility and rest notes
- The world is a pure function of the scene's seconds and of the instants its words arrive: the hero lands as a step's words arrive, the crate's first contact is the hit, the flag is touched as the goal's words arrive.
- The hero moves on a stepped clock of 12 frames a second; the scroll, the crate and the flag move smoothly.
- At rest the world is still, but for a blink of the hero's eyes.
- A beat `cue` on a crate sounds on every contact; on the clear scene's `world` it sounds at both landings.
- The overlay's bar fills to n of N scenes; the level number counts the scenes with a block, a crate or a flag.

## Provenance
original

## Known limits
- A step's words should be said at least 0.7 s into their scene, or the hero is already in the air when it starts.
- The pictures are on canvases declared media: the palette gate does not read them; they use roles and mixes of two roles only.
- The drawing is made for 9x16, 1x1 and 16x9; 4x5 is not tuned.

## Library
- elements: illustration, background, figure
- behaviour: slide, bounce, stagger
- style: retro, playful, digital
- purpose: explain, celebrate, guide
- needs: none
- sound: tap, step
- settings: content=moment,word; look=body,ground,backdrop; timing=fall
