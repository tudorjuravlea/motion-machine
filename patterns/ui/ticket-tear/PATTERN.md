# ui/ticket-tear

## Purpose
Shows an invitation or a pass being used: a ticket is torn along its perforation and the stub falls away.

## Use when / Do not use when
**Use when**
- an event, a booking, an entry or a voucher is the subject
- the moment of "it is used now" or "you are in" should be felt

**Do not use when**
- the words on the stub must stay on screen
- the slot is very narrow

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | string | (empty) | the ticket's main words; empty uses the slot text |
| `line` | string | (empty) | a smaller line under the title |
| `mark` | string | (empty) | a short word over the title |
| `stub` | string | (empty) | the words on the stub that is torn off |
| `holes` | number | 9 | holes along the perforation, each a snap (5 to 14) |
| `wait` | number | 1 | seconds the whole ticket is read before it is torn (0 to 3) |
| `tear` | number | 1.9 | seconds the tear takes (0.6 to 3) |
| `size` | number | 1 | the ticket's share of the room it stands in (0.5 to 1) |

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-muted`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono`, their weights and tracking, `--mm-radius-2`, `--mm-space-2`, `--mm-space-3`
- the module's `dur` (5 s); a beat's `params.dur` sets another

## Legibility and rest notes
The whole ticket is read first. The stub falls clear of the ticket's words and fades. At p = 1 only the torn ticket is left, in the middle of the slot.

## Provenance
original: a ticket that gives way one perforation at a time and drops its stub; our own drawing

## Known limits
- The stub and its words leave for good.
- It falls downward past the slot's lower part: keep that free of words.
- `wait` plus `tear` should leave a second and a half of the beat for the fall and the settle.

## Library
- elements: card, heading, word
- behaviour: transform, rotate, trail
- style: paper, skeuomorphic, playful
- purpose: state, transition, celebrate
- needs: text
- sound: tap, slide
- settings: content=title,line,mark,stub; timing=wait,tear,holes; look=size
