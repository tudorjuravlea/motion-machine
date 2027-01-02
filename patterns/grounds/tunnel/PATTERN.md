# grounds/tunnel

## Purpose
Surrounds the words with four gridded walls that recede into depth, while thin streaks of light run down them.

## Use when / Do not use when
**Use when**
- a scene that should pull the eye to one short statement
- a technical or digital brand on a dark style

**Do not use when**
- a scene with content near the edges of the frame: use `grounds/dots` or none
- a warm, hand-made or editorial style

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `muted` | the palette role of the walls' grid |
| `light` | string | `accent` | the palette role of the streaks of light |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `grid` | number | `8` | how many cells lie across the floor and the ceiling (4 to 16) |
| `streaks` | number | `22` | how many streaks of light run down the walls (0 to 30) |
| `cycle` | number | `12` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `6` | which lanes the streaks take, and when (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `light`

## Legibility and rest notes
The walls fade out before the middle, which stays open for the words. Grid and light are bold in the open and the kit softens them behind the words; and the kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: a gridded corridor with light running into it, where the square of wall a streak passes catches its light as our own touch; our own drawing.

## Known limits
- in a tall frame the side walls carry few cells
- a long headline reaches over the walls, where the grid stands behind its letters

## Library
- elements: background
- behaviour: camera-movement, trail, glow
- style: futuristic, digital, geometric, neon
- purpose: atmosphere, guide, introduce
- needs: none
- sound: none
- settings: look=role,light,strength,grid,streaks,seed; timing=cycle
