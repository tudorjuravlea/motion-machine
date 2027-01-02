# ui/foil-card

## Purpose
Shows a pass, a membership or a prize as a card that tips gently while a band of textured light crosses it.

## Use when / Do not use when
**Use when**
- something is being offered or awarded and should feel worth keeping
- one card is the whole picture of the scene

**Do not use when**
- several cards are compared
- the card must read like a real bank or identity card

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | string | (empty) | the card's main words; empty uses the slot text |
| `line` | string | (empty) | a smaller line under the title |
| `mark` | string | (empty) | a short word in the card's top corner |
| `tilt` | number | 11 | how far the card tips, in degrees (0 to 18) |
| `sweeps` | number | 2 | how many times the light crosses the card (1 to 4) |
| `shine` | number | 1 | how strong the light is (0.3 to 1.5) |
| `texture` | enum(lines\|dots\|weave) | `lines` | the fine grain seen in the light |
| `size` | number | 1 | the card's share of the room it stands in (0.5 to 1) |

A beat's `asset` is drawn as the card's picture; without one the card carries a rosette.

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-ink`, `--mm-color-muted`, `--mm-color-line`, `--mm-color-canvas`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono`, their weights and tracking, `--mm-radius-1` to `--mm-radius-3`
- the module's `dur` (6 s); a beat's `params.dur` sets another

## Legibility and rest notes
The light passes under the words, never over them. At p = 1 the card stands level and square with the band resting to its left of centre.

## Provenance
original: a tipping card with a textured band of light mixed from the brand's roles; our own drawing

## Known limits
- The light is a mix of the brand's roles, so a brand with a grey accent gets a grey shine, not a rainbow.
- On a pale canvas the light reads as a tint more than a gleam.

## Library
- elements: card, heading, image
- behaviour: 3d-rotation, shimmer, glow
- style: premium, digital, skeuomorphic
- purpose: celebrate, emphasise, introduce
- needs: none
- sound: slide
- settings: content=title,line,mark; timing=sweeps; movement=tilt; look=shine,texture,size
