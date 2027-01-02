# exits/heap

## Purpose
Takes a line down for good: its letters let go one after another and lie in a heap at the foot of the frame.

## Use when / Do not use when
**Use when**
- a line is being thrown out to make way for a better one
- with `back`: it all falls apart and comes back together, ending on the scene's last frame

**Do not use when**
- the words must stay readable while they leave
- something sits in the foot of the frame: the heap lands on it

## Params
| name | type | default | meaning |
|---|---|---|---|
| `unit` | enum(letter\|word) | letter | what lets go: letters or whole words |
| `back` | boolean | false | they fly up into their line again at the end, so it can be a main act |
| `order` | enum(mixed\|first\|last) | mixed | who lets go first: any, the start of the line, or its end |
| `pile` | number | 0.42 | how wide the heap is, as a share of the frame width, more in a tall frame (0.15 to 0.9) |
| `tumble` | number | 70 | the most a piece comes to rest turned, in degrees (0 to 180) |
| `seed` | number | 1 | which fall it is (0 to 99) |

## Style variables consumed
- easing role `exit` (turned back, so the fall runs on real time)
- the module's `dur` (3.2 s when it is drawn as a main act); as an exit its length is `params.exit.dur`

## Legibility and rest notes
At the start nothing is written: the line is the plain text. With `back` it ends on the plain text again; without, the heap lies still and fades. As an exit the kit then hides the slot.

## Provenance
original: letters letting go and lying in a heap, then flying home; our own drawing

## Known limits
- An exit is short unless the beat says `params.exit.dur`; give it 2.5 to 4 seconds or the fall is a blink.
- The heap packs each letter's turned box, not its shape, so there are small gaps.
- The bottom line of the text lets go first; `order` works within a line.
- A story may name an exits/ pattern only as an exit, so with `back` the line is hidden once the exit ends: end the exit with the scene.
- Pieces pass through whatever lies between the line and the floor.

## Library
- elements: heading, paragraph, word
- behaviour: bounce, rotate, text-splitting, stagger
- style: playful, experimental, organic
- purpose: transition, emphasise
- needs: text
- sound: tap
- settings: content=unit; timing=back,order; movement=pile,tumble; look=seed
