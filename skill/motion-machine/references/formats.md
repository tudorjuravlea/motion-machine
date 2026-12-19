# Formats: how a kind of film is built

Read when: a film should be built the way a known kind of film is built (a talking reel, a claim then a list), a piece has a `format.json`, W-FORMAT warns, or you are about to write a format or its content file.

A piece has three layers of "how it looks and moves". The **brand** is colour, type and marks. The **motion feel** is how things move. The **format** is how this *kind* of film is built: which parts it has and in what order, what each part looks like, how long it lasts, how its words arrive and leave, whether captions show, where the cuts sit on the beat, how many sounds, how it opens and ends. Any brand and motion feel wear any format: a format names patterns and palette roles, never a colour or a font.

## Use one that exists

```
mm format list                      # name, what it is, what it fits
mm format show plain-talk           # its parts in order, captions, beat rule, sound
mm format lint <name|path>          # a format file: one plain sentence per problem
mm new --kind film --preset editorial --id my-film --format <name>      # copies it in as format.json; the story is yours
mm format build --format <name> --content content.json --preset editorial --id my-film   # the story is written from the content
mm reel talk.mp4 --words words.json --preset editorial --id my-reel --format plain-talk   # same scenes as without; the part is on each scene
```

`mm format build` is for a film whose parts you can fill with text: you write a **content file** and the format does the rest (layout, entrances, exits, cut, length, captions, the opening). Read `contracts/format-content.schema.json`; the short form is `{ "title", "language", "scenes": [ { "part": "claim", "slots": { "headline": "Say less" } } ] }`. A slot takes a string, or `{ text, value, fact, asset, params }`; a family such as `item` takes `{ "items": [ "one", "two" ] }` and fills `item-1`, `item-2`; an item is a string or `{ "text", "mark": "tick" | "cross" }` (`layouts/list-reveal` draws the mark before the item as it arrives). A scene may give `lengthS` (no voice), `at` (with a voice: seconds, or the words as spoken, with `nth` when they are said more than once) and its own `say`. A voice, music or a recording goes in `voice`, `music`, `footage` when the format's `fits` asks for it.

What `build` tells you: the first scene that breaks the order, with what the format expected there; a required slot that is empty; text over its character or line limit (the scene and the count); words it could not find in the voice (that slot then arrives after the one before it, and it says so); cuts that could not land on a bar line. A scene that lasts longer or shorter than its part allows is built anyway and named in a note. The piece it writes is stamped `generator: scripts/format-build.mjs`: the studio shows it read-only, and the way to change it is to change the content and run again with `--force`.

## The formats that ship

| Format | What it is | It needs | Built with |
|---|---|---|---|
| `plain-talk` | a person talking to camera, cut and captioned, with a tile, a graphic or a film cut in | an upright or wide recording and its words | `mm reel` |
| `page-turn` | an explainer in short lines: each word arrives as it is said under a slow push, and once or twice the page turns over into the brand's colours the other way round (`turn`), then back (`back`). Parts: open, line, list, cards, number, picture, turn, back, close | text; a voice with its words makes the lines land on speech (without one they arrive evenly) | `mm format build` |
| `night-pitch` | a sales film in dark scenes whatever the brand's ground: the problem, why it lasts, what changes, what you get, the price, one action. Headlines land on the voice from large and blurred; scenes dissolve through blur. Parts: open, headline, cards, chips (items take `{ "text", "mark": "tick" or "cross" }`), steps, price, quote, picture, ask | a voice with its words | `mm format build` |
| `word-cut` | one or two words a cut, centred, light and dark swapping on every cut, the cuts getting quicker, the last word spelling out. Parts: open, word, last | text only; with music its cuts go to the beat | `mm format build` |
| `talk-pitch` | a sales script said to camera, laid out wide and tall from one content file: in a wide film the content (headline, sub, items with ticks or crosses, a price figure, a call) stands on the left and the presenter in a column on the right, in a tall film the content above and the presenter in a strip along the foot, captions on the spoken words in both; the hook is the presenter alone with a headline on its plate. Parts: open, point, chips (items take `{ "text", "mark": "tick" or "cross" }`; four is the cap, three comfortable in a tall film), steps, price, ask | a recording and its words, as `footage` in the content file; place each scene with `at` (the words said at its start) | `mm format build` |
| `call-clip` | a clip from a long call or talk: the wide picture whole as a band, one headline held throughout with a hand-drawn underline, captions under the picture three words at a time with the spoken word lifting, an optional call line. Part: talk (slots headline, call) | a wide recording and its words, as `footage` in the content file | `mm format build` |

A part's `frame` may be one speaker frame for every shape, or an object keyed by shape (`{ "16x9": "side", "9x16": "bottom" }`, each value a speaker frame): `mm format build` writes the story's first format into the scene's `frame` and the others into `variants[<shape>].frame`, and W-FORMAT judges each shape on its own. `talk-pitch` is built with `mm format build`; it reframes a wide recording to 9x16 as `mm reel` does, so film the speaker upright and centred. On a vertical film that names its app the caption ends above the app's bottom band, so the speaker's strip runs under the band.

Three things to know. `night-pitch` reads best on a ground that moves: a brand with a `blobs` ground sets `drift` on it (the format cannot, a ground is the brand's). `call-clip` is built with `mm format build`, which keeps a wide recording whole; `mm reel --format` writes the reel's own scenes and only names their parts, so it suits `plain-talk`. On a vertical film that names its app, three cards (`cards`) reach under the app's buttons and the gate stops the film: use `chips` or `steps` there, or build without `--platform`.

## What W-FORMAT checks

A piece with a `format.json` is compared with it (it warns, it never fails; a piece may leave its format on purpose, and then you edit or remove `format.json`). One finding for each kind of drift: a scene with no or an unknown `part`; the order broken; a scene's layout, frame (in each shape, when the part's frame is keyed by shape), scheme, move or cut differs from its part's, or its cut is not in `cuts.allow`; a slot's entrance, exit or emphasis differs; a scene outside its part's length; the film outside `fits`; captions where the format hides them or missing where it shows them; the first words not on the first frame; nothing changing in the first seconds; too few cuts or arrivals on the beat grid (the worst three, with their distance in ms); too many sound cues; music missing. Each finding names the scene and what the format asks, and has the instant and selector where there is one. Fix the scene, or the format file.

## A scene's ground

A part may say `scheme`: `base` (the style's canvas), `inverse` (canvas and ink swapped for this scene, so a light film has a dark scene and the reverse), `light` or `dark` (whichever of base and inverse gives that), or `alternate` (base, inverse, base ... on successive scenes of the part). The story's scene carries the same `scheme` (not `alternate`). Colours stay palette roles, so the gate judges each scene against its own ground. A canvas or 3D pattern draws once from the style's palette and keeps the style's ground: keep it off an inverse scene.

## Write a format

Copy `styles/formats/plain-talk.json` (a talking reel) or `fixtures/format/format.json` (text only: a claim, then a list) and change it; `mm format lint` says what is wrong. The fields: `fits` (kind film or loop, shapes, length, and whether a recording, a voice and music are required, optional or none), `order` (parts, with counts; a group `any` is any mix), `parts` (layout, frame (`hero`, `side`, `inset`, `bottom`, `band`, `hidden`; `band` shows the recording whole across the middle, with `headline` above, `caption` below and an optional `call` line at the foot), scheme, `beat` (the story beat each scene of the part plays, written onto the scene; a content scene may name another, and W-FORMAT does not read it; `references/story.md`), length, `pace` for films with no voice, move, cut, and `slots`: `enter`, `exit`, `holdS`, `emphasis`, `at` start, after, stagger or word, `cue`, `maxChars`, `maxLines`, `required`), `captions`, `cuts.allow`, `beat`, `sound`, `opening`, `ending`. Say what it is and is not in `essence`, in a line each: the point of a format is that someone else can tell whether their film is one. Write another when a kind of film comes round twice. SPEC §3a has the whole contract.
