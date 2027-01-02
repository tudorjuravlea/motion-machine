# entrances/desk-sting

## Purpose
A programme's title stands big in the middle of the frame between two bars that sweep in and lock, then shrinks to the corner mark its layout gave it; or, played the other way, the mark grows from its corner to stand between the bars. Played as `bar`, it is the lower third's move: a plate grows to its full width and only then do its words come up, so no word is cut.

## Use when / Do not use when
**Use when**
- the first scene of a film that opens on a title and then keeps its mark in a corner (`dir: open`, under 1.6 s)
- the last scene, where that mark grows back and a sentence stands by it (`dir: close`)
- a headline bar, a tag or a source plate that must wipe in with its words whole (`dir: bar`, 0.45 s)

**Do not use when**
- a number that is data (use `entrances/count`) or a numbered step (use `entrances/number-dock`)
- a slot that is not in a corner: the title shrinks toward whatever place its layout gave it
- a film with no mark of its own: the title is the plate the layout draws on the slot

## Params
| name | type | default | meaning |
|---|---|---|---|
| `dir` | enum(open\|close\|bar) | `open` | open: the title stands big, then shrinks to the corner and stays there; close: the mark grows from the corner and stays big |
| `hold` | number | 0.25 | open only: seconds the title stands locked between the bars before it shrinks, 0 to 1 |
| `fill` | number | 0.8 | how much of the frame's width the big title covers, 0.4 to 0.95 |
| `bars` | enum(on\|off) | `on` | the two bars that sweep in and lock beside the big title |

Brand knobs: hold, fill, bars (`style.patterns["entrances/desk-sting"]`).

## Style variables consumed
- spring role `ui` carries the shrink and the growth; easing role `enter` carries the bars
- `--mm-color-accent` (the upper bar) and `--mm-color-ink` (the lower bar)
- the entrance lasts 0.3 s of sweep, `hold`, then 0.7 s of move (open), or 0.9 s (close); `params.dur` is not read

## Legibility and rest notes
- The title is the slot's own box scaled about its centre, so it is as crisp and as legible as the mark; at `fill` 0.8 it is never wider than the frame, and its plate takes at most 22 % of the frame's height, so a wide frame keeps room for a line under it.
- The first frame already shows the title (it lands from 8 % larger over 0.3 s) and the bars are part-drawn, so the opening has words at once.
- Open leaves nothing written at p = 1 and no bar on the stage; close leaves the big pose written, with both bars whole, which is where it rests.
- The bars are two overlay rules (`data-mm-overlay`) drawn fresh on every seek from the time since the entrance began, so a jump back in time gives the same picture.
- Type never overshoots: the spring carries the title to its place and stops.

## Provenance
original

## Known limits
- The big title is sized from its own ink, so a long mark is scaled less than a short one.
- Under a camera move the big title and the bars move with the frame, not with the camera.
- The bars stand at the middle of the frame: give the scene nothing else there until the title has docked (`open`), and put the sentence of a close below the middle (`layouts/news-desk` does).

## Library
- elements: heading, word, logo
- behaviour: scale, reveal, spring, slide
- style: editorial, corporate, geometric
- purpose: introduce, transition
- needs: text
- sound: whoosh, sting
- settings: content=dir; timing=hold; movement=fill; look=bars
