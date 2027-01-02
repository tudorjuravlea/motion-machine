# text/word-band

## Purpose
One word repeated along a band that runs across the whole frame, lit like a sign round a building.

## Use when / Do not use when
**Use when**
- one short word should be the place the speaker stands in front of
- a quiet shot needs something that keeps moving

**Do not use when**
- the word must be read in a second and only once
- two bands would run in one frame

## Params
| name | type | default | meaning |
|---|---|---|---|
| `speed` | number | `0.12` | how fast it runs, in frame widths a second, 0 (still) to 0.5 |
| `glow` | number | `1` | how much the letters glow, 0 to 2 |

Brand knobs: speed, glow (under `style.patterns["text/word-band"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-space-3`

## Legibility and rest notes
- It arrives by lighting up, and runs at one even pace while its scene lasts: a slow drift, not an entrance that never ends. In a deck it stands still.
- Only the first copy is read out; the others are hidden from readers.

## Provenance
original

## Known limits
- A band cuts words at both edges: the word must be short enough for one whole copy to be in the frame.

## Library
- elements: word
- behaviour: slide, glow
- style: neon, retro, experimental
- purpose: atmosphere, rhythm
- needs: text
- sound: none
- settings: movement=speed; look=glow
