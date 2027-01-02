# emphasis/border-light

## Purpose
A small light with a soft tail runs round the border of a card or button, turning each corner, and leaves.

## Use when / Do not use when
**Use when**
- the button, card or call to action the viewer should go to
- a quiet way to keep a finished card alive for a moment

**Do not use when**
- a long paragraph: the card round it fills the frame
- two things in one scene: one light, one place to look

## Params
| name | type | default | meaning |
|---|---|---|---|
| `laps` | number | 1.5 | how many times the light goes round (1 to 4) |
| `tail` | number | 0.32 | the length of the tail, as a share of the way round (0.1 to 0.6) |
| `weight` | number | 0.085 | the thickness of the light, in type sizes (0.02 to 0.16) |
| `corner` | number | 0.6 | how round the drawn card is, 0 square to 1 a pill (a slot with its own edge keeps its radius) |
| `color` | enum(accent|glow|ink) | `accent` | the colour of the light |
| `twin` | boolean | false | a second light runs opposite the first |

## Style variables consumed
- `--mm-color-accent`, or `--mm-color-glow`, `--mm-color-ink` with `color`

## Legibility and rest notes
- At p = 0 and p = 1 nothing is written: the slot is the plain element.
- The light stays on the border; only a faint glow falls inside it, behind nothing that would be hidden.
- A card drawn round bare words stops short of the frame and of the scene's other words.

## Provenance
original: one lamp circling a card's edge and lighting what it passes; our own drawing.

## Known limits
- The corners follow the top left radius; a box with four different radii is rounded the same at each.
- On a pale background the glow is soft; raise `weight` if it must carry far.

## Library
- elements: button, card, word, heading
- behaviour: trail, glow, stroke-drawing
- style: premium, futuristic, neon, corporate
- purpose: emphasise, guide
- needs: none
- sound: none
- settings: timing=laps; movement=tail; look=weight,corner,color,twin
