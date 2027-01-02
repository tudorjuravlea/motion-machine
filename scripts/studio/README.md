# The studio

A lens and a pen on one story file. The studio shows a piece as a timeline, plays it,
and writes each gesture back into `story.json` as the smallest change; `mm timeline` does the same
for agents. Nothing lives here that the story does not hold: close the studio and the piece is the
story, as it always was.

```
gesture ─▶ edit ops ─▶ JSON patch ─▶ story.json (only the edited bytes)
   ▲          │ inverse                      │
   │          ▼                              ▼
 timeline ◀─ model ◀─ the kit's schedule ◀─ the piece, redrawn
   ▲                                         │
   └──────── live gate (timing rules) ◀──────┘
```

## Parts

| Module | What it is | Runs in |
|---|---|---|
| `json-splice.js` | JSON with byte ranges; an RFC 6902 patch (add, remove, replace, move) applied to the text so only the edited bytes change, inserts copying their siblings' style. `JSON.parse` of the result always equals the patch applied to the parsed value | Node, browser |
| `ops.js` | The typed edit ops (`contracts/edit-ops.schema.json`): `scene.duration`, `scene.order`, `scene.cut`, `scene.move`, `scene.say`, `beat.at`, `beat.out`, `beat.set`, `beat.param`, `beat.add`, `beat.remove`, `story.formats` (the formats the piece ships, canonical order; removing one keeps its variants), `audio.sample` (a cue mapped to a sound file in `audio.samples`; `mm sound fetch --cue` writes it). Each validates against the story and its pattern's params, then compiles to a patch and the inverse ops that undo it. Refusals carry a code and a hint | Node, browser |
| `history.js` | Undo and redo as ordinary edits; a drag's stream of edits to one target merges into one entry, and only when nothing would be lost | Node, browser |
| `model.js` | The timeline: a pure function of the kit's `schedule()` and the raw story. Scenes, one lane per slot name, cues, moves, the music grid; each beat clip knows its source path in the story and whether it can be edited, and why not | Node, browser |
| `geometry.js` | Time and pixels, zoom anchored under the pointer, snap targets in priority order (playhead, music beat, scene edge, clip edge, frame) within 8 px, never to the dragged thing's own edges | Node, browser |
| `../check/timing.mjs` | The live gate: the rules `mm check` runs whose verdict needs only the schedule (W-DEAD, W-LENGTH, W-QUIET, W-READ, W-PACE, W-HOLD, W-CUE, W-FADE-ONLY, W-ASK), from the same rule files, plus `floors()`: the shortest each scene may be, and the dead windows | Node, browser |
| `../lib/story-edit.mjs` | The one writer of `story.json` for the studio and `mm timeline`: version check, story-schema check, a cross-process lock, the receipt appended to `out/studio/journal.jsonl` before an atomic rename; undo by receipt while the file is still that receipt's result; every write refused while an export holds `out/export.lock` (`../lib/export-lock.mjs`: one export of a piece at a time, across processes) | Node |
| `server.mjs` | `mm studio`'s local server: the repo's files by GET and a small JSON API over one piece (`/api/piece`, `/api/edit`, `/api/undo`, `/api/events` SSE, `/api/selection`, `/api/check`, `/api/export`, `/api/export/cancel`, `/api/sound`, `/api/score`, `/api/versions` and its `restore`, `diff` and `film`, `/api/comments` and its `close`); files with Range support, so a `<video>` seeks. 127.0.0.1 only; foreign Host or Origin refused; writes only the story, `out/studio/`, the gate's `out/check.json`, and `.versions/` through the versions and comments routes; Export holds the piece's export lock and runs `mm check`, `mm export`, `mm sound` and, after the mix, `mm check` again, which write under `out/` | Node |
| `../lib/piece-versions.mjs`, `../lib/piece-comments.mjs` | A piece's versions and the comments on its film, kept in `<piece>/.versions/`: every file and exported film under its hash, a record per version with the request that made it, restore as a new version with every check before the first write; comments at an instant with a drawing in fractions of the frame, closed by the version that answers them (SPEC §16.8) | Node |
| `ui/review.js` | The Review panel: the score, six areas, the fixes in order (each seeks the film as a gate row does), what is already good, what no check can say; Run the gate and Refresh | browser |
| `ui/sound.js` | The preview's sound: the mix in `out/mix.wav`, following the transport while it plays forward at normal speed; silent on a pause, a step, a scrub and a shuttle; the button (M) says when no sound has been made yet and when the mix is older than the last edit | browser |
| `ui/versions.js`, `ui/comments.js` | The Versions panel (save, list, watch a kept film, restore), the compare view (two versions' films on one playhead), and comments typed in the side panel and drawn on the stage | browser |
| `../lib/library.mjs`, `fit.js`, `library-pick.js`, `compose.js` | The Library's brain, no page in it: every pattern that can be picked, with its plain labels and settings (read from each card's Library section); which suit an element; the edits that use one, a saved sequence or a new element; where an element fits, or which layouts have room | Node, browser |
| `../lib/library-saved.mjs`, `../lib/piece-pictures.mjs` | What a person saves for other films (data files in `~/.motion-machine/library`, or `MM_LIBRARY_DIR`), and pictures taken into the piece with their licence | Node |
| `ui/library.js` and the `ui/library-*.js` beside it | The Library panel: Animations, Add and Scenes, with previews drawn from the person's own film | browser |
| `ui/` | The studio page: stage, transport, timeline, inspector, a key legend under the timeline that shows only the keys that work now (`keybar.js`), the format switch with every film format side by side, named by platform (`formats.js`), and Export (`export.js`), which adds a format to the piece when it renders it. Plain ESM, no framework, no build | browser |
| `../timeline.mjs` | `mm timeline`: the model as a table or JSON, and `move`, `trim`, `out`, `set`, `apply`, `undo`, `check`, `selection`, with a time grammar (`4.5`, `+0.5`, `30f`, `beat:12`, `bar:3`, `end`), `--plan` diffs and receipts; a refusal exits 2 with its hint | Node |

## Two schedules

The timeline draws the **kit's** schedule (with the kit's `each` options, as the mounted piece
draws it). The live gate reads the **gate's** schedule (as `scripts/check.mjs` builds it). They
agree on every shipped piece; they are kept apart so the gate lane never disagrees with `mm check`.

## Export and formats

The format switch shows the formats the story ships; its **Formats** menu lists every film format
by platform, in the order a story writes them (9x16 vertical: Reels, Stories, TikTok, Shorts,
LinkedIn vertical; 1x1 square and 4x5 portrait: Instagram and LinkedIn post; 16x9 landscape:
YouTube, LinkedIn, presentations) and adds or removes one as a `story.formats` edit, undoable like
any other, whose label says when the first format (the poster, the opening view) changes; the last
format cannot be removed. Export (the accent button, ⌘E) opens a panel: every format the story
ships starts ticked, and the sound when `mm sound` has something to mix (`GET /api/piece`'s
`sound`). It runs the full gate on every format, renders an MP4 per ticked format, mixes the sound
and runs the gate again on the mix (G-PEAK and W-LOUDNESS measure the muxed files), and plays each MP4 inline
with its path. A failing gate lists its rules, each naming its format (a row switches to it and
seeks), and offers "Export anyway", stamped UNCHECKED.

The run holds the piece's export lock from the gate to the last check: the story the gate checked
is the story rendered. Edits pause meanwhile (a banner says so; the server refuses them with 409
`exporting`, `mm timeline` with `refused (exporting)`), and a second exporter, in the studio or a
shell, is refused. A story written outside the lock during the gate fails the run; during the render,
`mm export` keeps nothing. Cancel stops the step that is running and says what it left: nothing
during the gate (the gate writes no report when interrupted), no MP4 replaced during the render,
and after the render the MP4s it made. The page matches the server's last export on every
reconnect, so a restarted server's lost run is named, and a finished run is shown after a reload.
A read-only story exports too (export does not edit the story); its formats cannot change.
`mm studio --open` opens the page in the default browser. While it serves, it notes its page in
`out/studio/server.json` (`scripts/lib/studio-link.mjs`), so `mm export` ends with the live link; when no
studio is serving, the export starts one, which keeps running (not in CI, in a test run, or with
`MM_STUDIO=off`: there the line is the command that starts one).

## Library

**Library** (B) opens beside the film and follows what is selected. It has three views.

**Animations** shows how the selected element could move, playing on its own words in the film's own brand.
Choose a part first: Entry (how it comes in), Main (a movement while it is there), Exit (how it leaves), or for the
whole scene its Background, Camera, and the cut To next. Narrow the list by style, by what it does or what it is for, or
search in plain words ("letters that melt"). Press one: it plays in the film and nothing is written;
**Put back** (or Esc) shows the film as it was. **Use this** is one change, and one undo. Before using it, its settings (amount, speed, colour role, physics, sound) can be
changed, two to four can be compared side by side, and several elements can be ticked to get it at once: keeping their times, one
after another with a gap, or all together. Colours are always the brand's roles, so a change of brand changes them too.
Nothing fits? "None of these? Ask for a new one" leaves a comment on the film at that element; an agent reads it with the
other comments.

**Add** puts in words, a number, a picture, an icon, a button, a chart or a piece of interface. When the scene has no free
place, the cards show the same scene on layouts with room, with everything it holds already placed, or a new scene after it.
A number needs its source, or the tick that says it is only a sample: the film then shows a small "Illustrative". A picture
from the computer is copied into the piece with its licence written down.

**Scenes** adds, copies and removes scenes, and puts in the eight example sets (a title, a data story, a feature, an infographic,
a logo, an explainer, an announcement, an interface walk-through) or scenes saved from another film. Saving keeps the words,
the timing and the movement; the colours and fonts come from the film they go into, and pictures are asked for again.
Saved animations and scenes can be exported as one file and brought in on another computer; that file can only hold data.

On the timeline each bar is drawn in its parts (entry, main, exit); hover it to read which and how long.

## Review

**Review** (beside Versions) opens the scored review of the piece for the current format, read from
`out/check.json` and `out/export-qa.json` as they are when the panel opens (`GET /api/score`, the
same score `mm score` prints). It shows the score and the verdict, six areas with a bar and the worst
line of each (an area nothing was scored in says "not checked"), **Fix first** as a numbered list, what
is already good, and what no check can say. Pressing a fix closes the panel and goes to its instant and
element, as a row of the gate does. **Run the gate** runs the full gate for this format and reads the
score again; **Refresh** reads it again. Esc closes the panel and puts focus back on the button.

## Versions, compare and comments

**Versions** (beside Export) opens a panel. Its top says what no version holds yet. Saving needs two
things: what the version is, and what was asked for, word for word; with open comments, tick the ones
this version answers. Below, the versions newest first, each with its requests and its changed files.
**Watch** plays the film a version kept, as it was rendered. **Restore** asks once, then brings the
version back, film included, as a new version; it is refused while the piece has unsaved changes or
an export runs. Tick two versions and **Compare** opens both films side by side: Space plays and
pauses both, the arrows step a frame, the slider moves both, Esc closes; under the films, what was
asked between the two and which files differ.

**Comment** (C) pauses the piece and frames the stage. Type the comment in the side panel and draw
on the frame to point at something; Clear drawing starts the drawing over, ⌘Enter saves. A comment
follows the playhead while you look for the right frame; a drawing belongs to the frame it was made
on, so moving the playhead or switching format clears it, and says so. Its row in the side panel goes to that instant and shows the drawing there. **Done**
closes it by hand. An agent reads the open ones with `mm version comments <piece> --frames`.

## Rules the studio keeps

- The story is the only truth. The page's in-memory story previews an edit in flight
  and is replaced by the file after every save.
- A story with `generator` (written by a build script) and a deck are read-only, with the reason
  shown.
- Edits address the raw story: a beat in a scene whose current format has variant beats is edited
  in the variant.
- Undo applies a receipt's inverse with exact values; it is refused once the file has changed
  since.

