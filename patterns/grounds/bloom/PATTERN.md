# grounds/bloom

## Purpose
Raises a soft light from the bottom edge of the scene, with a faint dot grid if asked.

## Use when / Do not use when
**Use when**
- a premium dark scene that needs depth under the words
- a scene that should feel like a beginning

**Do not use when**
- several scenes in a row, where the light would rise again each time

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `accent` | the palette role it is drawn in |
| `width` | number | `1.2` | how wide the light is, share of the frame width (0.2 to 3) |
| `height` | number | `0.75` | how high it reaches, share of the frame height (0.1 to 3) |
| `strength` | number | `0.8` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `dots` | boolean | `false` | a faint dot grid over it |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role`

## Legibility and rest notes
The light is brightest on the bottom edge, away from the words; at `strength` 1 the main text keeps 8:1 even there. It rises over the scene's first beat and then stands still; a deck shows it risen.

## Provenance
`original`: the kit draws it for a whole brand already; this lets one scene choose it.

## Known limits
- always from the bottom centre

## Library
- elements: background
- behaviour: glow, scale
- style: premium, minimal
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: look=role,width,height,strength,dots
