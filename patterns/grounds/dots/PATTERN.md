# grounds/dots

## Purpose
Lays a faint, still grid of dots behind the scene.

## Use when / Do not use when
**Use when**
- a technical or product scene that needs a surface without movement
- words that must be read: it is the quietest background

**Do not use when**
- a style with a grid of its own

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `line` | the palette role it is drawn in |
| `spacing` | number | `0.025` | between two dots, share of the frame width (0.005 to 0.1) |
| `size` | number | `0.12` | a dot's width, share of the spacing (0.02 to 0.5) |
| `strength` | number | `0.8` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role`

## Legibility and rest notes
Still; at `strength` 1 the main text keeps 8:1, and the kit draws small muted text nearer to ink.

## Provenance
`original`: the kit draws it for a whole brand already; this lets one scene choose it.

## Known limits
- one size of dot, evenly spaced

## Library
- elements: background
- behaviour: still
- style: geometric, minimal, digital
- purpose: atmosphere
- needs: none
- sound: none
- settings: look=role,spacing,size,strength
