# emphasis/fireworks

## Purpose
Celebrates a line: rockets rise and open in round, ring and willow bursts all round the words, never over them.

## Use when / Do not use when
Use when:
- a real milestone, a launch or a thank-you deserves a show
- the scene has free room round a short line

Do not use when:
- the news is serious, or only ordinary
- the frame is already full

## Params
| name | type | default | meaning |
|---|---|---|---|
| kind | enum(mix\|round\|ring\|willow) | mix | one kind of burst, or the three in turn |
| count | number | 5 | how many rockets (1 to 9) |
| size | number | 1 | how wide the bursts open (0.5 to 1.8) |
| stars | number | 1 | how many sparks in each burst (0.4 to 1.8) |
| roles | string | accent\|ink | palette roles the bursts take in turn, separated by \| |
| seed | number | 2 | another show of the same kind (1 to 99) |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`, or the roles named in `roles`

## Legibility and rest notes
Drawn behind the scene's content, and every spark fades out before it comes near a line of words. At p = 0 and p = 1 it writes nothing: the words are left as laid out.

## Provenance
original: three kinds of burst placed in the clearest room round the words; our own drawing.

## Known limits
- A frame full of words leaves fewer or smaller bursts.
- Under 3 s the rockets go up almost together.
- On a light brand the sparks are dark ink and accent: a daytime show, not a night sky.

## Library
- elements: heading, number, word, paragraph
- behaviour: particle-explosion, trail, glow
- style: playful, neon, premium
- purpose: celebrate, emphasise
- needs: text
- sound: sub-drop, success
- settings: content=kind; timing=count; look=size,stars,roles,seed
