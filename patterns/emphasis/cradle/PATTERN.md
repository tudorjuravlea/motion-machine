# emphasis/cradle

## Purpose
Makes one word swing like a cradle of balls, then hang still, so the eye stays on it.

## Use when / Do not use when
**Use when**
- one short word of a line carries the point
- a finished line needs a moment of play without changing

**Do not use when**
- the word is long (over ten letters): the swing gets lost in the row
- another element sits close beside the line

## Params
| name | type | default | meaning |
|---|---|---|---|
| `word` | number | 0 | which word swings, counted from 1; 0 is the last word (0 to 20) |
| `angle` | number | 28 | how far the first letter is drawn out, in degrees (10 to 28) |
| `swings` | number | 6 | how many times an end letter flies out before all hang still (2 to 9) |
| `length` | number | 1.2 | how long the threads are, in type sizes (0.6 to 2.5) |
| `threads` | boolean | true | show the threads and the rail while it swings |

## Style variables consumed
- `--mm-color-accent` (the rail) and `--mm-color-muted` (the threads)
- `--mm-travel` scales the angle
- the module's `dur` (3 s; a beat's `params.emphasis.dur` wins)

## Legibility and rest notes
At p = 0 and p = 1 nothing is written: the line is the plain text, kerned as the face sets it. While it swings the letters are copies placed where the browser set them, over the unpainted original. Under a line of text the threads stop short of it and the rail is not drawn; with too little room left for them they are not drawn at all. Only the two end letters move, and they come back to exactly their own places. Beside another word or the frame's edge an end letter swings less far.

## Provenance
original: a word's letters as a cradle of swinging balls; our own drawing

## Known limits
- A ligature is drawn as its separate letters while it moves.
- Beside another word the swing on that side is small (never under a third of the angle) and may still touch it.
- On the second line of a headline there are no threads: only the letters swing.

## Library
- elements: heading, word
- behaviour: rotate, bounce, text-splitting
- style: playful, skeuomorphic, editorial
- purpose: emphasise, rhythm
- needs: text
- sound: tap
- settings: content=word; timing=swings; movement=angle; physics=length; look=threads
