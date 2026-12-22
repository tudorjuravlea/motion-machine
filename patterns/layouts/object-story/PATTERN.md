# layouts/object-story

## Purpose
One thing with a face, large, in a room that is only drawn, with one or two handwritten words over it and the spoken words under it.

## Use when / Do not use when
**Use when**
- `entrances/talking-object` tells its own story, scene by scene, in a few rooms
- the brand's mascot (`entrances/character`) should stand somewhere rather than on a plain ground

**Do not use when**
- a real person speaks: use `layouts/talking-drawn`
- the scene needs sentences on screen

## Params
| name | type | default | meaning |
|---|---|---|---|
| `room` | slot (no text) | none | an `entrances/drawn-room` beat with its `kind`; it is kept faint |
| `thing` | slot (no text) | none | the one who speaks: an `entrances/talking-object` beat |
| `word` | slot (text) | none | one or two words, best with `text/boil` |
| `caption` | slot (text) | none | the spoken words, on a plate at the foot |
| `data-format` | html attribute | set by the kit | in 16x9 the word stands on the left and the thing on the right |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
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
- The word stands on a halo of the ground, so no line of the room runs through it.

## Provenance
original

## Known limits
- One thing a scene. Two that talk to each other are two scenes, or `layouts/clay-set` with its second figure.
