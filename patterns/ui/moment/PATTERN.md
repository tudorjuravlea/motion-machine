# ui/moment

## Purpose
Shows one small interface moment large enough to be looked at: a button being pressed, an icon turning into another, a loader, a rolling number, a tab bar whose light moves. Hundreds of them stand ready by name; each is drawn in the brand's colours and faces, with the words the story gives it.

## Use when / Do not use when
Use when:
- the story is about one detail of a product: a press, a state, a wait, a confirmation
- a screen recording would show the detail too small, or there is no product yet

Do not use when:
- the real product can be recorded and the detail is large enough there
- several are compared (use ui/moment-wall) or one is taken apart (use ui/spec-sheet)

## Params
`mm pattern list` names the pattern; the sets and their moments are the files of `runtime/kit/moments/`.

| name | type | default | meaning |
|---|---|---|---|
| kind | string | tab-bars/sliding-pill | which moment, as set/name |
| words | string | (empty) | the words in it, separated by \|; an empty one keeps its own |
| pace | number | 1 | how fast it plays: 2 is twice as fast |
| size | number | 1 | its share of the room it stands in, 0.2 to 1 |

Brand knob: `pace` and `size` (`style.patterns["ui/moment"] = { pace: 0.8 }`); colours and faces are always the style's.

A beat's `asset` (a logo or a picture) takes the place of the sample words in `buttons/peel` (it becomes a sticker whose corner lifts), `year-change/peel` (the sticker peels off and a fresh one is pressed on) and `word-styles/chrome` (its own shape turns to metal). Other kinds ignore it. Length, rest and sounds stay the sample's. Best with a logo on a transparent ground for chrome.

## Style variables consumed
- `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-muted`, `--mm-color-line`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono` and their weights

## Legibility and rest notes
Every frame is a function of the place in the loop alone. A beat plays whole turns and ends on the moment's own rest, its finished and readable state, so a still, a poster and reduced motion show the result and not the middle of a move. Words are measured in the brand's face and the shape is made to fit them. The words are marked small (`data-micro`), so they may not carry a fact or the call to action: say those in the headline.

## Provenance
Public UI motion collections, films watched frame by frame in January 2027: the ideas and the order of events only. No code, art or footage taken; every moment is drawn and timed here.

## Known limits
- A beat shorter than one loop plays it faster; give a moment at least its own length (2 to 6 s).
- Its sounds play only when the beat names a `cue`; each has its own (a click, a slide, a tick, keys), whatever the cue's name.
- Words much longer than the built-in ones are set smaller.

## Library
- elements: interface, button, icon
- behaviour: transform, spring
- style: digital, minimal
- purpose: explain, state
- needs: none
- sound: click, tick
- settings: content=kind,words; timing=pace; look=size
