# ui/icon-strike

## Purpose
Lands a point with a blow: a tool winds up, strikes and settles, and what stands around it jumps.

## Use when / Do not use when
Use when:
- something is decided, approved, shipped or switched on: a hammer, a stamp
- a sudden power or a press that sets things off: a bolt, a click
- your own icon or logo (the beat's asset) should land with weight

Do not use when:
- the words themselves should be stamped (use emphasis/stamp) or slammed in (use entrances/slam)
- the moment is quiet

## Params
| name | type | default | meaning |
|---|---|---|---|
| tool | enum(hammer\|stamp\|bolt\|click) | hammer | what strikes; the beat's asset, your own icon or logo, takes its place and strikes as the stamp does |
| word | string | (empty) | a word that the first blow knocks into view under the floor |
| hits | number | 2 | how many times it strikes (1 to 5) |
| every | number | 1.6 | seconds from one blow to the next (1.1 to 4) |
| force | number | 1 | how hard: how far things fly and the floor bends (0.3 to 1.6) |
| weight | number | 1 | how thick the lines are (0.5 to 1.6) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-color-muted`, `--mm-color-canvas`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat ends with the tool down, the floor flat and every thing back in its place. The first blow falls about 1 s in. A beat too short for all the blows plays them faster.

## Provenance
original: a blow with a wind-up, felt by the floor and six small things; our own drawing.

## Known limits
- The floor and the neighbours are part of the picture; other elements of the scene do not move.
- An asset keeps its own colours and has no pose of its own: it is lifted and dropped.

## Library
- elements: icon, logo, word
- behaviour: bounce, spring, distortion
- style: playful, minimal
- purpose: emphasise, celebrate
- needs: none
- sound: hit, click
- settings: content=tool,word; timing=hits,every; physics=force; look=weight,size
