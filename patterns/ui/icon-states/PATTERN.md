# ui/icon-states

## Purpose
Shows one piece of work changing state: an icon that waits, works, and ends done or failed, with its word.

## Use when / Do not use when
Use when:
- the story is about a wait, a job that runs, and how it ends
- a state should be understood without a screen to record

Do not use when:
- the state sits inside a product list or card (use ui/status)
- several jobs are compared at once

## Params
| name | type | default | meaning |
|---|---|---|---|
| words | string | (empty) | the three words, separated by \|: waiting, working, the end; empty uses Waiting, Working, Done or Failed |
| outcome | enum(done\|failed) | done | how the work ends |
| waiting | number | 1.2 | seconds it waits before the work starts (0.3 to 6) |
| working | number | 1.8 | seconds the work takes (0.5 to 8) |
| weight | number | 1 | how thick the lines are (0.5 to 1.8) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-color-muted`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat ends on the outcome: the tick on a soft accent disc, or the cross on a grey one, with its word. A beat shorter than the two times plus 2.2 s plays everything faster.

## Provenance
original: one set of three lines reshaped through four states; our own drawing.

## Known limits
- One job only; it does not loop back to waiting.
- Done and failed differ in shape, disc and motion, not by a red or green: the brand's roles have neither.
- Long words make the word wider than the icon; keep them to one short word.

## Library
- elements: icon, word
- behaviour: morph, rotate, spring
- style: minimal, digital
- purpose: state, explain
- needs: none
- sound: check, error
- settings: content=words,outcome; timing=waiting,working; look=weight,size
