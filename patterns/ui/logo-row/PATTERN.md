# ui/logo-row

## Purpose
Lets names or logos go by without end: who takes part, what connects, which areas are covered.

## Use when / Do not use when
Use when:
- a list of partners, tools, teams or topics should feel large and moving, with no order to it
- one idea sits in the middle and things circle it (`path: orbit`)

Do not use when:
- each one must be read and remembered (use a layout list)
- the logos are not yours to show

## Params
| name | type | default | meaning |
|---|---|---|---|
| names | string | (empty) | the names, separated by \|; empty uses the slot text |
| logos | string | (empty) | paths of your logos under assets/, separated by \|; they stand in the row before the names |
| path | enum(line\|arc\|orbit) | line | the way they travel |
| speed | number | 0.6 | places moved each second; below 0 goes the other way (-3 to 3) |
| rows | number | 1 | rows of a line or an arc; the second runs the other way (1 to 3) |
| title | string | (empty) | a few words in the middle of an orbit |
| plate | boolean | true | each on a plate of the surface role; off stands them bare |
| size | number | 1 | how large they are (0.5 to 1.6) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-muted`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`, `--mm-radius-2`

## Legibility and rest notes
A line or an arc runs the width of the frame and fades alike at both ends. A short list is repeated to fill the way. The back of an orbit is smaller and fainter than its front.

## Provenance
original: equal plates on a line, an arc or an ellipse measured for even spacing; our own drawing.

## Known limits
- A narrow room shows only two or three of a line at once.
- Every plate is as wide as the longest name; one long name spreads them all.
- Logos keep their own colours: check them against the surface, or set `plate` off.

## Library
- elements: logo, word, card
- behaviour: slide, parallax, scale
- style: minimal, corporate, digital
- purpose: introduce, atmosphere
- needs: series
- sound: none
- settings: content=names,logos,title; timing=speed; movement=path,rows; look=plate,size
