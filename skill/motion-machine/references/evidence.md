# Evidence

Read when: closing gates 4 to 7, answering a review, writing the handover, or any time you are about to write "checked", "looked at" or "heard" (AXIOMS.md AXIOM 8).

A claim names the command that produced it and what that returned. A step you did not run is "not run", never implied, and it goes into the handover's "Unverified".

| Claim | Counts as evidence | Does not count |
|---|---|---|
| The gate is green | `mm check <piece>` run after the last edit and after `mm sound`: its exit code, SKIPs named, and the `journal` in `out/check.json` equal to the last receipt in `out/studio/journal.jsonl` | a report older than the last edit or the last mix; "no warnings" without a run |
| The look is right | the image opened and looked at: `out/contact.png`, `out/phone.png`, a chosen rest | `out/check.json` passing, the file existing, a render finishing |
| What happens between rests (an overshoot past the margin, a mid-move overlap, a cut) | the frames looked at: `mm stills <piece> --at <t1,t2,…>` (or `--count <N>`) writes `out/at/`, the sheet `out/at.png` and `out/at.json` (per tile: `t`, `scene`, the scene `leaving` during a cut, `file`, and `bounds`, its place on the sheet) | the gate: G-EDGE, G-OVERLAP and legibility are read at rests |
| Timing, easing, flow, pacing | the director watching the exported MP4 at full speed (gate 5), quoted in `direction-log.md` | any still or strip: a strip (`out/stills/strip-*.png`) shows the path of a camera or emphasis move, not its timing |
| Loudness, peak and sync of the shipped file | the read-back of `mm export`, `mm sound` or `mm verify-export <mp4>`: QA-LEVEL and QA-SYNC in `out/export-qa.json` | a cue plan; a mix that was not read back |
| The sound is right | the director heard the exported file, quoted in `direction-log.md` | any number; you cannot listen, so the handover says the audio was not heard |
| The director approved | their words quoted in `direction-log.md` | your reading of a silence or of an earlier yes |
| The delivered file | `out/export.json` with `checked: true` for the gate and its `qa` read-back; pixel size, duration and frame rate from it, megabytes from `ffprobe` | an export made with `--force`; the story, the page in the studio, memory |
| An asset was made | the file in `assets/gen/` with its `.gen.json` and `.licence.json`, both from this run | a plan, a queued or failed run, a description in its place (`references/generate.md`) |

- If you cannot view images in this session, say the visual review was not done; do not report the look from the numbers.
- Say what you looked at: which formats, which instants or scenes, which files. A 16x9 review says nothing about 9x16.
- A step that timed out is retried once with one named change (nothing else rendering, fewer `--formats`, fewer `--workers`); a lower `--fps` is a preview, never the delivery (`references/pitfalls.md` §15).
