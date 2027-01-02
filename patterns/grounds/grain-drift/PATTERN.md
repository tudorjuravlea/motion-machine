# grounds/grain-drift

## Purpose
Lets broad areas of the brand's colours drift and mix slowly behind the scene, under a fine film grain.

## Use when / Do not use when
**Use when**
- an opening, a chapter or a close that wants warmth without a shape to follow
- a brand with an editorial or printed feel

**Do not use when**
- a scene full of small text or a dense chart: use `grounds/dots` or none
- a flat style with no texture: set `grain` to 0 or use another ground

## Params
| name | type | default | meaning |
|---|---|---|---|
| `first` | string | `accent` | the palette role of the largest area of colour |
| `second` | string | `line` | the palette role of the area that answers it |
| `third` | string | `accent` | the palette role of the small third area |
| `strength` | number | `0.85` | how strong the colour is, as a share of the most that leaves the words readable (0 to 1) |
| `grain` | number | `0.6` | how much film grain lies over it (0 to 1) |
| `cycle` | number | `16` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `5` | another arrangement of the colours (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `first`, `second` and `third`
- `--mm-color-ink` and `--mm-color-canvas` for the grain

## Legibility and rest notes
A soft picture over the canvas, strongest at the edges. Each colour is held to `strength` times the most of it that keeps the main text at 8:1, and the kit draws the scene's small muted text nearer to ink. The grain is faint and steps at most eight times a second. A deck shows one still instant of it.

## Provenance
`original`: the idea of slowly mixing colour under film grain, with the grain slid as one sheet so it costs nothing per frame; our own drawing.

## Known limits
- with a brand whose colours are all close to its canvas the areas are very faint
- grain adds to the size of an exported video file
- a very small preview shrinks the grain away

## Library
- elements: background
- behaviour: floating, distortion
- style: organic, editorial, retro
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: look=first,second,third,strength,grain,seed; timing=cycle
