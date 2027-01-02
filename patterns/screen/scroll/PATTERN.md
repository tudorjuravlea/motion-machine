# screen/scroll

## Purpose
Glides a captured web page on a device screen to a named mark or an offset.

## Use when / Do not use when
**Use when**
- walking a viewer down a site captured with mm capture site
- landing on a section before a tap or a callout

**Do not use when**
- the content is a recording or a still (nothing to scroll)
- the jump is a navigation to another page: use screen/swap

## Params
| name | type | default | meaning |
|---|---|---|---|
| `to` | string | 0 | a mark label from media.json, or a page offset in css px; with `axis: x`, the screen to stop on, counted from 1 |
| `align` | enum(top|center) | top | where the mark lands on the screen |
| `settle` | number | 0.4 | momentum overshoot near the end, 0 to 1, times motion.overshootMax (`hand: none`) |
| `hand` | enum(none\|finger\|wheel) | none | what moves the page: none glides; finger drags, lets go and it coasts to a stop; wheel steps add up into one glide |
| `notches` | number | 4 | hand wheel: how many steps of the wheel (2 to 8) |
| `axis` | enum(y\|x) | y | x turns sideways through a still picture several screens wide, one screen per flick |
| `screens` | number | 3 | axis x: how many screens wide the picture is (2 to 8) |
| `bounce` | number | 0 | at the first or last place, runs past and springs back (0 to 1) |

Given in the beat's `screen` list: `{ "do": "screen/scroll", "at": <s>, "d"?: <s>, "params": { … } }`.

## Style variables consumed
- `motion.easings.move`
- `motion.overshootMax`
- `motion.durations.slow` (the default length)

## Legibility and rest notes
- `hand: finger` draws the touch in the accent role, only while the finger is down and just after.
- Each scroll starts from wherever the screen is, so scrolls compose in any seek order.
- At p = 1 the page sits exactly at the target; the overshoot is back to 0.
- The target is clamped to the page: a page shorter than the screen never moves.

## Provenance
original

## Known limits
- A header that stays pinned needs no param: `mm capture site` saves each fixed or sticky element as its own overlay and the screen keeps it in place while the page scrolls. A page picture made another way scrolls its header away.
- A list that scrolls inside the page before the page moves is not possible: a capture holds only the part of an inner list that was showing.
- With `axis: x` the asset is one still picture, `screens` times as wide as the screen; a captured page does not go sideways.
- A scroll with `bounce` or `axis: x` shows on the flat devices and on the 3D ones; the edge left bare past an end is the screen's surface colour.
- Pages taller than 16,000 device px are tiles; the kit joins them on whole pixels.
