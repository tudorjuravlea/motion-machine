# emphasis/pen-stroke

## Purpose
A broad-nibbed pen draws an underline, a swash, a loop or an arrow, thick and thin with its own speed, then takes it away.

## Use when / Do not use when
**Use when**
- a word or a short line that should feel signed or marked up by a person
- a film that wants more craft than an even marker line

**Do not use when**
- a long paragraph, or words that fill the frame's width: a loop or arrow has no room
- the mark should stay to the end of the scene: this one leaves before the beat ends

## Params
| name | type | default | meaning |
|---|---|---|---|
| `mark` | enum(underline|swash|loop|arrow) | `loop` | what the pen draws: a line under, a sweeping curve under, a loop round, or an arrow at the words |
| `color` | enum(accent|glow|ink|muted) | `accent` | the colour of the ink |
| `weight` | number | 0.13 | the widest the stroke gets, in type sizes (0.05 to 0.28) |
| `swell` | number | 0.75 | how far thick and thin differ, 0 is an even line (0 to 1) |
| `pace` | number | 0.34 | the share of the beat the pen writes for (0.15 to 0.7) |

## Style variables consumed
- `--mm-color-accent`, or `--mm-color-glow`, `--mm-color-ink`, `--mm-color-muted` with `color`

## Legibility and rest notes
- At p = 0 and p = 1 nothing is written: the slot is the plain text.
- The loop clears the corners of the words, the underline and swash lie under the last line, the arrow stops above the letters.
- The mark is seeded from the words, so every seek draws the same one.

## Provenance
original: a calligraphic pen whose width follows its nib angle and speed, drawing a mark; our own drawing.

## Known limits
- The underline and swash go under the last line only.
- The arrow needs about one type size of free room above the words; a line or a sub set close under a swash may meet it.

## Library
- elements: word, number, heading
- behaviour: stroke-drawing, trail
- style: hand-drawn, editorial, premium
- purpose: emphasise, guide
- needs: text
- sound: slide
- settings: content=mark; timing=pace; look=color,weight,swell
