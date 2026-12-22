# layouts/clay-set

## Purpose
A small set for clay figures: a wall, a round-edged table and one soft light, with a large figure, a smaller second one and modelled words on the wall.

## Use when / Do not use when
**Use when**
- `entrances/talking-object` with `made: clay` plays the scene and `text/clay` writes its words
- a story should feel made by hand, warm and slow

**Do not use when**
- exact product shots, data or interface are needed
- the figures are drawn: use `layouts/object-story`

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | one to four words on the wall, best with `text/clay` |
| `thing` | slot (no text) | none | the figure in front |
| `other` | slot (no text) | none | a second, smaller figure behind it on the right; give it `speaks: false` when it listens |
| `caption` | slot (text) | none | the spoken words, on a plate at the foot |
| `data-format` | html attribute | set by the kit | in 16x9 the words stand on the left and the figures on the right |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The light on the wall and the table is shares of ink over the canvas, so a dark brand gets a set at night.

## Provenance
original

## Known limits
- The camera stays still, as on a real set: do not add a move.
