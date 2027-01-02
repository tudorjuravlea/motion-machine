# ui/icon-slash

## Purpose
Crosses an icon off: a slash cuts through it, leaving a clean gap, to say that something is off, muted or gone.

## Use when / Do not use when
Use when:
- the story turns something off: alerts, a microphone, a camera, a connection, sound, being seen
- your own icon or logo (the beat's asset) should be shown as switched off

Do not use when:
- a wrong word or line is to be struck out (use text/cross-out)
- the crossed thing is a competitor's or a person's mark

## Params
| name | type | default | meaning |
|---|---|---|---|
| icon | enum(bell\|mic\|camera\|wifi\|speaker\|eye) | bell | the drawn icon; the beat's asset, your own icon or logo, takes its place |
| words | string | (empty) | the word before and after, separated by \|; empty uses the icon's own pair |
| at | number | 1 | seconds before the slash strikes (0.2 to 8) |
| gap | number | 1 | how wide the clean cut is (0.4 to 2.2) |
| slash | enum(accent\|ink) | accent | the palette role of the slash and its chips |
| weight | number | 1 | how thick the lines are (0.5 to 1.6) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-muted`, `--mm-color-accent`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat ends crossed off: the icon greyed to the muted role, the two halves a little apart, the slash in the gap and the second word. The strike comes no later than 60 % of the beat.

## Provenance
original: a slash that cuts the icon in two and knocks the halves apart; our own drawing.

## Known limits
- An asset keeps its own colours and only fades; it gets no words unless the story gives them. `weight` thickens the slash but not the asset.

## Library
- elements: icon, logo, word
- behaviour: stroke-drawing, masking, spring
- style: minimal, digital
- purpose: state, emphasise
- needs: none
- sound: toggle-off, slide
- settings: content=icon,words; timing=at; look=gap,slash,weight,size
