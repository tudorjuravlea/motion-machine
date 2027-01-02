# grounds/aurora

## Purpose
Hangs slow curtains of light, like northern lights, behind the whole scene, folding and wandering in the brand's colour.

## Use when / Do not use when
**Use when**
- an opening, a quiet statement or a close that should feel alive while the words stand still
- a dark style, where light reads as light

**Do not use when**
- a scene full of small text or a dense chart: use `grounds/dots` or none
- a style that is flat on purpose

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `accent` | the palette role of the light at its lower edge |
| `tip` | string | `accent` | the palette role it turns into as it rises |
| `strength` | number | `0.8` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `curtains` | number | `3` | how many curtains hang (1 to 5) |
| `height` | number | `0.55` | how far the light reaches up, share of the frame height (0.1 to 1) |
| `cycle` | number | `16` | seconds until the picture is the first one again (4 to 60) |
| `seed` | number | `4` | another arrangement of the same sky (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role` and `tip`

## Legibility and rest notes
A soft picture over the canvas. At `strength` 1 the main text still keeps 8:1 on any palette (less only where the palette itself gives less), and the kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: the idea of a slow sky of light; our own drawing.

## Known limits
- drawn small and stretched: it has no sharp detail at any size

## Library
- elements: background
- behaviour: wave, glow, floating
- style: organic, premium
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: look=role,tip,strength,curtains,height,seed; timing=cycle
