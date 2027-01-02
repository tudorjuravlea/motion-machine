# entrances/beat-pop

## Purpose
An object arrives on a spring and then moves with the music for as long as its scene lasts: it grows with each kick and may tip left and right, a beat at a time.

## Use when / Do not use when
**Use when**
- a picture, a product, a sticker or a shape is on screen while music plays and should feel part of it
- two or three objects that follow different parts of the music: one the kick, one the hats (`band`)

**Do not use when**
- the beat sets type: words arrive and stand still (nothing that is read ever pulses)
- the film has no music: the object then only arrives
- every object in the frame at once: give the music one or two

## Params
| name | type | default | meaning |
|---|---|---|---|
| `amount` | number | 0.08 | how much it grows on the loudest kick, as a share of its size (0.02 to 0.2) |
| `tip` | number | 0 | degrees it tips on each beat, left then right (0 to 12) |
| `band` | enum(bass|mid|high) | `bass` | the part of the music it follows: the kick, the voices and chords, or the hats |

Brand knobs: amount, tip, band (under `style.patterns["entrances/beat-pop"]`).

## Style variables consumed
- no colour, type or space: the pattern moves the element and never paints it

## Legibility and rest notes
- Reads the piece's beats file (`mm beats <track>`, `audio.beats`) through `ctx.music`: the beat grid and the level of the bass, the middle and the top, 30 values a second. With only a tempo (`audio.bpm`) it follows the beat.
- Two parts in three of the movement come from the band and one from the beat itself, and all of it is smaller in a quiet part of the track, so a chorus looks louder than a verse.
- Pure in the film's time: any seek order draws the same frame. Between hits, in a deck and under reduced motion the object is at its own size.

## Provenance
original

## Known limits
- It scales about the element's own centre: leave a tenth of its size free around it.
- A track whose grid is marked unusable still gives its measured bass, but the tips may not sit on the beat.

## Library
- elements: image, shape, icon, illustration, logo
- behaviour: scale, spring, pulse, rotate
- style: playful, digital
- purpose: rhythm, introduce
- needs: none
- sound: pop-in
- settings: movement=amount,tip; content=band
