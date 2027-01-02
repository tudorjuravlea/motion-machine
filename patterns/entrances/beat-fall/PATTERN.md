# entrances/beat-fall

## Purpose
Objects fall into the element, each landing on a beat with a hop or two that also come down on the beat, until they lie in a heap that jumps a little with the kick.

## Use when / Do not use when
**Use when**
- music leads and something should pile up: coins, orders, messages, problems
- a scene that needs energy without words: put it on `layouts/stage`, or under a headline

**Do not use when**
- the number of objects is a fact: the heap is as large as its box (use `data/unit-stack`)
- a quiet or voice-led film

## Params
| name | type | default | meaning |
|---|---|---|---|
| `shape` | enum(disc|tile) | `disc` | what falls: discs that settle in each other's gaps, or square tiles that stack |
| `across` | number | 5 | how many lie side by side in the bottom row (3 to 12): fewer is larger |
| `fill` | number | 0.45 | how high the heap may grow, as a share of the element's height (0.15 to 0.9) |
| `every` | enum(beat|half) | `beat` | one object a beat, or one every half beat |
| `bounce` | enum(low|high) | `high` | high: the first hop lasts a whole beat and its landing is on the next; low: half a beat |
| `react` | number | 0.1 | how far the lying heap jumps on a loud kick, as a share of an object's size (0 to 0.4) |

Brand knobs: shape, across, fill, every, bounce, react (under `style.patterns["entrances/beat-fall"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-muted`

## Legibility and rest notes
- Every place in the heap is worked out beforehand and filled from the bottom up, so nothing is simulated, nothing overlaps at rest and any instant is the same in any seek order.
- The first object lands on the first beat that leaves room for a whole fall after the scene starts; how many land is how many beats the scene has.
- The heap carries no words and no fact.
- In a deck, or with no music, the whole heap is simply there.

## Provenance
original

## Known limits
- Objects pass in front of each other while they fall; they do not knock each other aside.
- Only the two drawn shapes: not the user's own pictures.

## Library
- elements: shape, illustration, background
- behaviour: bounce, stagger
- style: playful, geometric
- purpose: rhythm, atmosphere
- needs: none
- sound: tick, tap
- settings: content=shape; timing=every; look=across; movement=fill; physics=bounce,react
