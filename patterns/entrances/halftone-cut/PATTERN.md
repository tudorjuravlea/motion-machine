# entrances/halftone-cut

## Purpose
A picture becomes a cut-out printed in coarse black dots on white paper, with a rough white border and a hard shadow, and snaps onto the scene in a few whole steps.

## Use when / Do not use when
**Use when**
- a collage of cut-outs on one flat colour (`layouts/cutout-board`): objects, people or places as if cut from a printed page
- the person's own picture should take the printed look: any `asset` picture works, a photograph or a drawing
- a film that holds frames (`motion.frameHold`), so the snap reads as stuck down by hand

**Do not use when**
- a picture that carries text or a face the viewer must read: the dots are coarse, so letters and fine detail are lost
- a picture with no transparent surround and no wish for a border: the border follows the picture's own cut shape, so a full rectangle gets a rectangle border

## Params
| name | type | default | meaning |
|---|---|---|---|
| `dot` | number | 16 | the size of the printed dot grid, px of the page (1080 on its short side): 6 fine to 30 coarse |
| `border` | number | 16 | the width of the white border round the cut shape, px of the page, 0 to 40 |
| `rough` | number | 1 | how ragged the border is, 0 (clean) to 2 |
| `contrast` | number | 1.25 | how hard the tones are pushed before they are printed, 0.6 to 2 |
| `steps` | number | 4 | how many whole steps the cut-out takes to snap in, 2 to 6 |
| `ink` | enum(ink\|accent) | ink | the colour of the printed dots: the ink role, or the accent for one spot-colour object |
| `paper` | enum(surface\|none) | surface | what the dots are printed on: pale paper with its white border, or nothing (the dots stand straight on the scene, with no border) |
| `develop` | boolean | false | half a second after it lands, the dots swell and merge over 1.6 s until they are the picture itself; the white border and the shadow stay |

Brand knobs: dot, border, rough, contrast (under `style.patterns["entrances/halftone-cut"]`). The dots, the white border and the snap are not knobs; `ink` and `paper` are chosen by the format that uses the pattern.

## Style variables consumed
- `--mm-color-accent` (with `ink: accent`)
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-space-2`
- duration role `standard`; a beat's `params.dur` sets another

## Legibility and rest notes
- The picture is the `img` of the slot, kept inside its box; the cut shape is the picture's own transparency, so give it a picture with an alpha surround.
- Black is the ink role and white is the surface role, so the cut-out belongs to any palette; the dot is darker where the picture is darker, and a light tone leaves paper.
- At rest the dots, the border and the hard shadow (down and to the right, the one light of the film) stay; nothing moves. The border's edge comes from a seeded noise, so every seek draws the same one.
- It never fades: the cut-out is absent, then in place after a few whole steps of scale and a small turn.
- The dots are made by an SVG filter from the picture's tones, a pure function of the picture and the params.

## Provenance
original

## Known limits
- The filter costs time on a very large picture; keep a cut-out under about 1200 px on a side.
- The dot grid is a 45 degree grid of round dots; it is not a print-accurate halftone screen.
- Fine detail smaller than about two dots disappears: draw the subject with big, plain tones.
- A picture with no alpha is printed as a filled rectangle with a rough border.

## Library
- elements: image
- behaviour: reveal, scale, rotate
- style: paper, retro, editorial
- purpose: introduce
- needs: picture
- sound: slide, tap
- settings: look=dot,border,rough,contrast,ink,paper; timing=steps,develop
