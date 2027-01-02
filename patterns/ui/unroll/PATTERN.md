# ui/unroll

## Purpose
Brings in a certificate or a poster by unrolling it from a cylinder, then presses its seal on.

## Use when / Do not use when
**Use when**
- something is awarded, announced or published
- one page with a few large words is the picture of the scene

**Do not use when**
- the page carries small print or much text
- it stands for a real document with legal weight

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | string | (empty) | the large words, a name or a poster's headline; empty uses the slot text |
| `kicker` | string | (empty) | a short line over them |
| `line` | string | (empty) | a line under them |
| `seal` | string | (empty) | a short word in the round seal pressed on at the end; empty has no seal |
| `wait` | number | 0.4 | seconds the roll waits before it is let go (0 to 2) |
| `time` | number | 1.9 | seconds the page takes to unroll (0.8 to 3) |
| `roll` | number | 1 | how thick the roll is at the start (0.5 to 1.5) |
| `size` | number | 1 | the page's share of the room it stands in (0.5 to 1) |

A beat's `asset` is printed as the poster's picture, over the words.

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-muted`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono`, their weights and tracking, `--mm-radius-1`, `--mm-radius-2`, `--mm-radius-4`, `--mm-space-1` to `--mm-space-4`
- the module's `dur` (4.5 s); a beat's `params.dur` sets another

## Legibility and rest notes
Words are uncovered whole lines at a time from under the roll and never move. At p = 1 the page is flat, the seal is on and only a small curl stays under the last edge.

## Provenance
original: a page paid out by a thinning roll, sealed at the end; our own drawing

## Known limits
- A portrait page only.
- The curl at the foot stays: this is a page that has just been unrolled, not a flat card.

## Library
- elements: card, heading, paragraph, image
- behaviour: reveal, transform, bounce
- style: paper, skeuomorphic, editorial
- purpose: introduce, celebrate
- needs: text
- sound: slide, tap
- settings: content=title,kicker,line,seal; timing=wait,time; look=roll,size
