# Writing a reel plan (`mm reel --plan`)

Read when: a reel from a recording of a person talking should leave the speaker for a tile, a graphic or a rendered film, and you are about to write the plan file; or the recording's sound is thin or came from a separate recorder, before it is prepared and cut.

A reel is the speaker, cut tight, with the words lit as they are said. A plan is a short JSON file that
says where the reel leaves the speaker, for what, and for how long. The voice never stops: every insert
plays over it. Read the transcript with its times first (`out` of `mm gen transcribe`, or the cut's own
words in `assets/<n>/edit.json` after a first run), then write the plan.

## What goes where

- **Alternate, never shrink.** A reel is upright, so the speaker is never made smaller to make room: show the
  speaker, then a graphic that takes the whole screen while only the voice goes on, then the speaker again. A
  `panel` (the speaker steps aside for a tile) is for landscape films; the run notes each one in a reel.
- **A number or a name is said: a `full` insert with the figure on it.** Place it on the number's own words:
  `"at": "forty percent"`. It starts 0.3 s before the first word, so the figure is on screen as it is said.
- **Something is described that can be shown: a `full` or a `film` insert.** `full` is a graphic scene of
  your own (any layout that is not a talking layout, your own beats); `film` is a rendered film: a piece
  exported with `mm export` (give its folder) or any .mp4 (give its path). Say what the film shows in
  `say`.
- **The first 2 s are the speaker's.** Never an insert there: the viewer decides in that time, and the
  hook line (`hook`) is finished on frame 0 over the speaker. It leaves after 2.5 s or at the first insert.
- **Something changes at least every 4 s.** A speaker alone for longer than that wants a tile, a graphic
  or at least a punch-in (the reel punches in on every other clip on its own). Inserts shorter than 1.2 s
  are refused; a single insert over about 5 s starts to feel like a different film.
- **Return to the speaker for the last line.** End the last insert before the final sentence, so the close
  is said to the camera.

## The fields

| field | meaning |
|---|---|
| `at` | seconds on the reel's clock (after the cuts), or the words as spoken; add `nth` when the phrase is said more than once |
| `for` / `until` | how long it lasts in seconds, or the words it runs to (the end of their last word); give one |
| `show` | `panel`, `full` or `film` |
| `cut` | how the insert arrives: `transitions/hard-cut` (default), `crossfade`, `blur-crossfade`, `wipe`, `iris`, `color-dip` or `cover`; the speaker always returns on a hard cut |
| `say` | one sentence for the scene's `say` (the voice-over line the scene stands for) |
| panel: `frame`, `tile`, `headline` | where the speaker stands (`side`, `inset`, `bottom`), the tile (`fx`, `text`, `value`, `fact`, `asset`, `params`), a line in the top band |
| full: `layout`, `beats`, `move`, `moveParams` | the graphic: any layout that does not show the speaker, with story beats timed from the insert's start |
| film: `film`, `from`, `fit` | the file or piece folder (read from the plan's own folder), seconds into it, `cover` or `contain` (default `cover` for a 9x16 film, else `contain` on the brand's canvas) |

A film shorter than its insert shortens the insert, and a note says so. An insert that runs past the end
of the reel is trimmed to it. A phrase that is not in the words, or is said twice without `nth`, stops the
run and names the nearest matches. The run reports one line per insert after the cuts line.

## A complete plan

```json
{
  "hook": "Cuts you cannot see",
  "inserts": [
    {
      "show": "panel",
      "at": "pauses fall",
      "for": 1.8,
      "frame": "side",
      "headline": "Quiet goes first",
      "tile": { "text": "pauses removed", "value": 2, "params": { "label": "long pauses cut" } }
    },
    {
      "show": "full",
      "at": 4.4,
      "for": 1.5,
      "layout": "layouts/statement",
      "beats": [{ "at": 0.3, "slot": "headline", "fx": "entrances/fade", "text": "Every frame comes from time" }],
      "cut": "transitions/crossfade",
      "say": "A statement names the idea while the voice explains it."
    },
    {
      "show": "film",
      "at": "the voice",
      "for": 1.8,
      "film": "pieces/launch-teaser",
      "from": 4,
      "fit": "cover"
    }
  ]
}
```

Run it the same way as any reel, with the plan beside it:

`mm reel talk.mp4 --words talk.words.json --preset editorial --id my-reel --plan plan.json --check`

then without `--check`. A second run on the same piece needs `--force`; edit the plan and run it again.

## Before the cut: the recording's sound

Do these first, on the recording as it came, then `mm media prep` and the cut on the result.

- **A separate recorder's audio of the same take:** `mm footage sync cam.mp4 recorder.wav --out synced.mp4`. It says how far the recorder's sound must move (positive: later), how sure it is, and any drift. It writes only when sure; when it is not, it says why. A clap at the start of the take, a longer take, or a recorder nearer the voice makes it sure. A drift of a few milliseconds a minute is left; a recorder far off is stretched out unless `--no-stretch`.
- **A thin or noisy voice:** `mm footage clean talk.mp4 --plan` shows the steps; run it without `--plan` for the cleaned file (picture untouched). `--preset far` is for a phone across a desk or a laptop microphone. Denoise is off for `voice` unless you ask (`--denoise 6` to `12`; over 18 is refused, the voice turns watery). Listen to the result: the numbers say it is loud enough, not that it sounds right.
- **A warm or orange picture:** `mm footage clean talk.mp4 --cast` reads it (strong, mild or none) and writes nothing. The fix is a grade: `mm media grade` for a still, `mm media prep --cube` for footage.
