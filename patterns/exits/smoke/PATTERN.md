# exits/smoke

## Purpose
Takes a headline away as smoke, each letter loosening from left to right into wisps that rise and thin out.

## Use when / Do not use when
**Use when**
- an old idea, a worry or a past state leaving before the next one
- a calm, cinematic handover between two lines

**Do not use when**
- with the brand's own short exit: the wisps flash by (set `exit.dur` to about 1.6)
- for long paragraphs

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rise` | number | 2.1 | how high the smoke climbs, in letter heights (0.5 to 3.5) |
| `curl` | number | 1 | how much the wisps curl, 0 (straight up) to 2 |
| `wisps` | number | 7 | wisps from each letter (3 to 16) |
| `thick` | number | 1 | how thick the smoke is (0.4 to 2) |
| `cool` | enum(muted\|accent\|ink) | `muted` | the colour role the smoke turns as it climbs |

## Style variables consumed
- `--mm-color-muted`, `--mm-color-accent` or `--mm-color-ink` for the cooled smoke
- the letters' own colour where the smoke starts

## Legibility and rest notes
The exit starts on the plain text and ends with the slot hidden. Give the beat `params.exit.dur` of about 1.6 seconds.

## Provenance
original: letters that give off smoke from their own ink; our own paths, puffs and drawing

## Known limits
- the smoke climbs over whatever stands above the line
- an emoji or other colour glyph smokes in the text colour
- long lines of small type cost more to draw

## Library
- elements: heading, word
- behaviour: blur, floating, distortion, fade
- style: organic, premium, experimental
- purpose: transition, atmosphere
- needs: text
- sound: whoosh
- settings: movement=rise,curl; look=wisps,thick,cool
