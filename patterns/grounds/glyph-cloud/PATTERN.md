# grounds/glyph-cloud

## Purpose
Drifts soft clouds made of small characters behind the scene, with an optional ring that runs out and lights them.

## Use when / Do not use when
**Use when**
- a scene about data, code, language or a signal found
- a technology style with a mono face

**Do not use when**
- a scene full of small text, which would mix with the characters
- a brand that avoids a technical look

## Params
| name | type | default | meaning |
|---|---|---|---|
| `chars` | string | `.:-=+*01#` | the characters the clouds are made of, written light to heavy |
| `role` | string | `muted` | the palette role of the characters |
| `glow` | string | `accent` | the palette role of the dense cores and of the ring |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `size` | number | `0.022` | a character's height, share of the frame's short side (0.012 to 0.06) |
| `shock` | number | `-1` | seconds into the scene when a ring runs out from the centre, -1 for none (-1 to 60) |
| `cycle` | number | `18` | seconds until the picture is the first one again (8 to 60) |
| `seed` | number | `12` | another sky of clouds (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `glow`
- `--mm-font-mono`, or `--mm-font-text` where the style has no mono face

## Legibility and rest notes
Characters are capped at the share of each role that keeps the main text at 8:1 (less only where the palette gives less), and the middle of the frame is drawn at about 40 % of the edges, except where a ring is passing. The characters are decoration, not words to read. A deck shows one still instant, without a ring.

## Provenance
`original: clouds whose density is written in characters from light to heavy, and a double ring that lights what it passes; our own drawing`

## Known limits
- very small characters are lost in a compressed video

## Library
- elements: background
- behaviour: floating, ripple, shimmer, glow
- style: digital, retro, futuristic, experimental
- purpose: atmosphere, emphasise
- needs: none
- sound: none
- settings: content=chars; look=role,glow,strength,size,seed; timing=shock,cycle
