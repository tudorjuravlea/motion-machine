# text/boil

## Purpose
Words written by hand in the brand's own face: uncovered from left to right, with edges that wander and shiver as in a cartoon drawn on paper.

## Use when / Do not use when
**Use when**
- one to three large words stand in a drawn scene (`layouts/talking-drawn`)
- a film made of drawings needs its type to belong to them

**Do not use when**
- the text is small or long: the edges wander by a share of the letter's size and cost reading
- the brand's type must be seen exactly as it is drawn

## Params
| name | type | default | meaning |
|---|---|---|---|
| `wander` | number | `1` | how far the edges wander, 0 (the plain face) to 2 (a shaky hand) |
| `tilt` | number | `-3` | the line's slant in degrees, -8 to 8 |

Brand knobs: wander, tilt (under `style.patterns["text/boil"]`). The shiver is the style's `motion.boil`.

## Style variables consumed
- none (the slot's own face and colour)

## Legibility and rest notes
- The letters stay text: they are read, searched and translated as any other.
- The wander is a tenth of the letter's size, so a large word is as shaky as a small one.
- In a deck the drawing is still.

## Provenance
original

## Known limits
- The noise bends the letters, it does not redraw them: a very thin face breaks up above `wander: 1.5`.

## Library
- elements: heading, word
- behaviour: reveal, distortion, masking
- style: hand-drawn, organic, playful, paper
- purpose: introduce, atmosphere
- needs: text
- sound: none
- settings: movement=tilt; look=wander
