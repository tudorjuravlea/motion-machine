# entrances/logo-splash

## Purpose
Brings in a logo or a name out of a splash: a drop falls, splashes, and the logo is pushed up out of the water.

## Use when / Do not use when
Use when:
- a film opens or closes on a logo or a name and the moment should feel alive
- the brand is fluid, playful or about something poured, grown or launched

Do not use when:
- the logo must appear without any play (use entrances/fade)
- a long sentence should be read as it arrives

## Params
| name | type | default | meaning |
|---|---|---|---|
| color | enum(accent\|ink) | accent | the palette role of the liquid |
| drops | number | 14 | loose droplets thrown out by the splash (0 to 30) |
| size | number | 1 | how big the falling drop is (0.5 to 2) |
| crown | number | 1 | how high the splash leaps (0.4 to 2) |
| wobble | number | 1 | how much it wobbles as it settles (0 to 2) |
| seed | number | 3 | another splash of the same kind (1 to 99) |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`

## Legibility and rest notes
The logo is hidden only below the water line, so nothing is ever cut at its sides. At p = 1 the element has no clip, no shift, its own colour and no water round it. Words arrive in the liquid's colour and dry into their own. The water is drawn behind the scene's content.

## Provenance
original: a drop that lands on a water line and pushes the logo up out of it; our own drawing.

## Known limits
- For a logo, a wordmark, a square picture or a few words; a paragraph is too tall to pop up.
- The splash is behind the content: a picture that fills the foot of the frame hides most of the crown.
- A picture keeps its own colours; only words arrive in the liquid's colour.

## Library
- elements: logo, word, heading, image
- behaviour: liquid, masking, reveal, bounce
- style: liquid, playful, organic
- purpose: introduce, celebrate
- needs: none
- sound: pop-in, whoosh
- settings: look=color,drops,size,seed; physics=crown,wobble
