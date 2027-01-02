# grounds/silk

## Purpose
Lays a large sheet of silk in the brand's colour behind the scene, its folds sliding slowly through each other.

## Use when / Do not use when
**Use when**
- an opening, a quiet statement or a close that should feel rich and unhurried
- a brand whose look is soft or premium

**Do not use when**
- a scene full of small text or a dense chart: use `grounds/dots` or none
- a style that is flat on purpose

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `accent` | the palette role the silk catches the light in |
| `strength` | number | `0.85` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `folds` | number | `3` | how many long folds cross the frame (1.5 to 7) |
| `angle` | number | `-32` | the direction the folds run, in degrees from level (-90 to 90) |
| `sheen` | number | `0.8` | how bright the sheen that runs along the ridges is (0 to 1) |
| `cycle` | number | `14` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `7` | another way of lying (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role`
- `--mm-color-canvas`, to tell a light canvas from a dark one

## Legibility and rest notes
A soft picture over the canvas, calmer in the middle. Its strongest point is `strength` times the most that keeps the main text at 8:1, and the kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: the idea of folded cloth catching a slow light, with a sheen of our own along the ridges; our own drawing.

## Known limits
- drawn small and stretched: no weave or thread detail
- on a light canvas the colour lies in the valleys, so the picture reads as shadow more than as shine

## Library
- elements: background
- behaviour: wave, shimmer, floating
- style: organic, premium
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: look=role,strength,folds,angle,sheen,seed; timing=cycle
