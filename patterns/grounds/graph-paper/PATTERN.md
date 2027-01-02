# grounds/graph-paper

## Purpose
Lays drafting paper behind the scene: a fine and a heavy grid that drift slowly out and back.

## Use when / Do not use when
**Use when**
- plans, measurements, how a thing is built
- drawn and technical styles

**Do not use when**
- a scene with a chart that has its own grid

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `line` | the palette role it is drawn in |
| `spacing` | number | `0.02` | between two fine lines, share of the frame width (0.005 to 0.1) |
| `strength` | number | `0.8` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `drift` | number | `0.012` | how far it wanders, share of the frame width (0 to 0.1) |
| `cycle` | number | `8` | seconds out and back (1 to 60) |
| `scan` | boolean | `false` | a soft band sweeps down it once a cycle |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role`

## Legibility and rest notes
At `strength` 1 the main text keeps 8:1, and the kit draws small muted text nearer to ink. The drift closes every `cycle` seconds; a deck shows it still.

## Provenance
`original`: the kit draws it for a whole brand already; this lets one scene choose it.

## Known limits
- straight and upright only

## Library
- elements: background
- behaviour: still, parallax
- style: geometric, paper, corporate
- purpose: atmosphere, explain
- needs: none
- sound: none
- settings: look=role,spacing,strength,scan; movement=drift; timing=cycle
