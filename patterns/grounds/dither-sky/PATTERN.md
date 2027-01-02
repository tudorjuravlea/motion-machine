# grounds/dither-sky

## Purpose
Puts a slow landscape sky behind the scene, drawn only in crisp ordered dots: a low sun, sliding dunes or a planet's lit limb.

## Use when / Do not use when
**Use when**
- an opening or a close about time, distance or ambition
- a style that likes pixels, print dots or early screens

**Do not use when**
- a dense chart or small print near the edges
- a soft, photographic style

## Params
| name | type | default | meaning |
|---|---|---|---|
| `scene` | string | `sun` | the sky shown: sun, dunes or planet |
| `role` | string | `muted` | the palette role of the shaded dots |
| `glow` | string | `accent` | the palette role of the lit dots |
| `strength` | number | `0.95` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `dot` | number | `0.01` | between two dots, share of the frame's short side (0.005 to 0.03) |
| `cycle` | number | `20` | seconds until the picture is the first one again (8 to 60) |
| `seed` | number | `3` | another arrangement of haze, ridges and stars (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `glow`

## Legibility and rest notes
Dots are capped at the share of each role that keeps the main text at 8:1 (less only where the palette gives less), and are about a third of their edge size in the middle. A deck shows one still instant.

## Provenance
`original: ordered-dot pictures of a sun, dunes and a planet, with dots that grow towards the edges so the middle stays quiet; our own drawing`

## Known limits
- dots shimmer in a small or heavily compressed video; raise `dot` for those
- in a tall frame the sun and planet sit below the words and are smaller

## Library
- elements: background
- behaviour: shimmer, parallax, glow
- style: retro, digital, geometric, experimental
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: content=scene; look=role,glow,strength,dot,seed; timing=cycle
