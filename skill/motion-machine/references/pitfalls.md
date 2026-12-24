# Pitfalls

Read when: before gate 2, and whenever `mm check` fails or warns. Each pitfall names the rule that
catches it, what the gate's evidence looks like, and the fix that worked when the four golden
pieces were built by following this skill (`pieces/golden-*`: their direction logs and defects ledgers).
Never fix a pitfall by loosening a threshold (AXIOMS.md AXIOM 8); a cause inside a pattern or the kit is
logged in `defects.md` and the piece folder's `gaps.md`, then worked around in the story if an honest
story change exists.

## 1. Cues off the grid, or a declared BPM with no grid (W-CUE)

`audio.bpm` alone builds no grid; W-CUE then reports SKIP, and the mixer has nothing to snap to.
With a track: `mm beats <track> --bpm N --out pieces/<id>/assets/beats.json`. With no track, write
the grid by arithmetic (beats at `k × 60/bpm` s for the whole length) into `assets/beats.json`,
`{ "bpm": 120, "beats": [0, 0.5, 1, 1.5, …] }` (format and a generating one-liner in
`beat-sheet.md`), and set `audio.beats` (a known build gap). Then put every cued beat *on* a beat: `scene start + at` within
40 ms of a grid beat. Scenes need not start on the grid; choose `at` so the sum lands on it. The
golden films moved `hit` from 0.2 s to 0.5 s and the riser to 20.0 s. A grid `mm beats` writes with
`usable: false` (under half its beats land on a kick, so it is probably half a beat off or the track has no kick)
is not snapped to and W-CUE skips the drift check: read `kickCheck` in the file, move the grid, or set `usable`
to `true` by hand if the track is right without kicks.

## 2. The first arrival inside the cut (W-STAGGER)

A transition plays inside the incoming scene's first `d` seconds, so an
arrival at `at: 0.2` after a 0.52 s crossfade lands while the cut is still moving. Put the first
arrival at `d + 0.1` or later for the *slowest* style the story will wear (calm's standard cut is
0.52 s, kinetic's 0.28 s). The evidence names every scene and the measured gap. A hard cut has
`d = 0` and is exempt, as is frame 0: `at: 0` is allowed there. The opposite fault is
W-EMPTY: more than 6 frames with under 0.5 % ink, which a late first arrival into a
scene that a dip or a whip-pan cut shows empty produces. Pull the arrival to `d + 0.1`, or
choose a cut that carries the outgoing scene (crossfade, push).

## 3. Too many words for the seconds (W-READ, W-HOLD, W-QUIET)

W-READ: words × 0.3 s + the last beat's `at` must fit in the scene, and each line must hold settled
(from the end of its entrance to its `out` or its scene's end) 0.8 s for 1 to 3 words, else 0.3 s per
word and at least 1.2 s. On a fast grid (beats under 0.6 s apart) give text lines every other beat,
or bring them in fast and hold the set; only accents may take every beat. W-HOLD: after the last
arrival *settles* (its `at` plus its duration: `hold`-role text patterns such as
`text/kinetic-words` and `text/caption-karaoke` take 1.8 s in calm), the rest must reach
`pacing.holdMinS`. W-QUIET: 2 s after the film's last arrival. The arithmetic at gate 2 is cheaper
than a re-cut: cut words first (a headline repeated by its plates, a list line under a figure),
then move seconds between scenes, keeping the total. The golden film cut four lines and
rebalanced durations at a fixed 30.0 s.

## 4. One story in two motion styles (W-PACE, W-MIX)

Motion styles carry bands: arrivals per 10 s (calm 2–5, kinetic 5–10) and cues per 10 s (calm
1–4, kinetic 3–8). A story worn by both passes W-PACE only at exactly 5 arrivals in every 10 s
window, and W-MIX only with at least 3 cues per 10 s overall and no more than 4 in any 10 s
stretch. Count windows from 0 s; a beat moved by 0.5 s across a window edge changes the count.
Decide per brief: trim to the shared count, or accept the warning in one style with a reason. The
golden films spread nine cues (never more than four in ten seconds) and accepted W-PACE in
editorial.

## 5. Cues bunched (W-MIX)

Three plates popping 0.2 s apart each with a `tick` put five cues in five seconds. Give a cascade
one cue (on its first item), and put cues on the moments that matter: the hook, the figure, the
end card. Every cue needs a visible event within its window (arrive, cut, move).

## 6. A camera move over the rest (W-AMBIENT)

Moves (`moves/push-in`, `moves/hero-drift`, …) run for the scene's full length, so they are
still moving during the rest, and W-AMBIENT caps that at 20 % of the scene's largest entrance travel;
in calm that is a few pixels. Softening with `moveParams` rarely gets under the cap while staying
visible (a known build gap). Choose stillness (H-STILL) or accept with a reason; the golden films removed
both moves.

## 7. A figure too wide for portrait (G-EDGE)

`layouts/stat-hero` never wraps its figure; its card says about five characters fit in 9x16. A
suffix (`" rules"`) pushes it past the margin. Move the unit into the headline ("32" over "rules,
measured, not felt.") or use a smaller figure size.

A bleed on purpose (a headline cropped by the frame edge) is declared with `data-bleed` on that text
or an ancestor; G-EDGE then leaves it alone.

## 8. Text boxes touching at a rest (G-OVERLAP)

G-OVERLAP measures each text node's box (the line's text box, taller than the glyphs for some
faces), not the ink. A tight `line-height` on a display figure lets that box cross a fixed gap
(stat-hero's figure sits against its headline with `line-height: normal`, at least 26 px
apart in the bundled faces). If it still fires, the evidence names the two
slots; choose a pattern or size role that keeps the boxes apart (`data/counter` takes `size:
display|h1|h2|body|caption`) and render the options before choosing.

Text laid over text on purpose (a ghosted word behind a headline) is declared with `data-over` on one
of the two; G-OVERLAP then skips the pair. Use it for an intended overlap, never to hide a collision.

## 9. A deck's last press bringing two things (W-QUIET)

The final press may introduce at most one element. An end card with a name and an address on one
press warns. Split the end card over two presses (name, then address), or drop one line.

## 10. Literals and clocks in piece code (G-BRAND, W-LITERAL, G-TIME)

A colour or a `font-family` the brand does not own fails G-BRAND, however it is set (it reads the
computed style and samples the rendered pixels); a literal hex, size, space, radius, millisecond or
`cubic-bezier` in `piece.css` warns W-LITERAL; `setTimeout`, `Date`, `Math.random` or a CSS animation in the piece fails G-TIME. The style file
is the only look and `t` is the only clock; glows, gradients of roles and `multiply` or `screen` blends of roles pass, while a black vignette or
a global `contrast()` or `saturate()` grade fails (they move the brand's own colours): the style's `finish` holds the brand-safe finishes; the golden pieces ship the skeleton's empty
`piece.css` and a `piece.js` that differs from the skeleton only in the kit import `mm new` wrote.
Do not move a piece afterwards: that import is relative, and `mm check` stops with the missing
import's name (scaffold in place with `mm new --dir`).

## 11. Slots and ids that do not exist (G-PATTERN-REF, kit warning)

A beat naming a slot the layout lacks gets a slot appended and a kit warning; a `fx` that does not
resolve fails G-PATTERN-REF. Check slots and ids in `patterns-cheatsheet.md` before writing beats.

## 12. Exporting moves and soft cuts at `--sub 1` (W-SUB)

`mm export` defaults to `--sub 1`. Sub-frame blending (`--sub 4`) turns fast text into
multi-exposure ghosts, so W-SUB warns when `--sub` is above 1 while any text element travels
more than 4 px per frame; `mm check <piece> --sub 4` reports it without
exporting, and without `--sub` the check reports SKIP. Leave `--sub` at 1 for kinetic styles.

## 13. The review page shows images only for the newest round

`mm review` photographs the newest `## ` round when it runs. Run it at the end of every round, or
earlier rounds keep "No images were archived for this round".

## 14. `--prove` fails by a pixel after an entrance (export, not the gate)

`mm export --prove` re-renders every frame in reverse in a fresh page. On the golden films the
`layouts/bento-3` tiles at 16x9 differed by one pixel (7/255) after `entrances/pop` (scale) or
`entrances/rise` (translate) because the browser keeps raster state across seeks.
G-DETERMINISM cannot see this; only `--prove` can. Before a 25-minute export, probe the scene: a
forward render with subframes in one page against a reverse render in another, over the scene's
seconds. The fix that held: an opacity-only entrance (`entrances/fade`) on the tiles.

## 15. Long exports and timeouts

A 30 s film at `--sub 4` in three formats is about 10,800 screenshots; with `--prove`, 2,700 more.
Run one export at a time with nothing else rendering: a screenshot that waits more than 30 s
aborts the export and leaves a truncated MP4 that `mm sound` will still mux. Re-export before the
final check.

## 16. A line that asserts what the project never said (W-CLAIM reads only a word list)

W-CLAIM warns on a superlative, "free" and a figure that promises, with no fact; the rest of the copy the gate measures but does not read. Keep apart what a line *claims* and the way it is
*worded*. Names, numbers, capabilities, quotes and anything shown as the product's own words must
be in the brief's facts or the product's own copy (re-cased, trimmed or split is fine; invented is
not). Hooks, jokes, framing and connecting lines are free. When a wanted line is not grounded,
quote what the product does say: it is usually stranger and better. The same holds for the share
caption (`story.share`; `mm export` warns on launch clichés such as "excited to share").

## 17. The climax on the beat only by luck

`mm beats` writes `strong[]`, the beats and onsets that land hardest. Put the film's one to three
biggest arrivals within 0.15 s of a strong cue and small entrances within 0.10 s of a beat, and
let reading time win when the two disagree. Nothing checks this yet; do it at the animatic.

## 18. Too long, so the motion was sped up

To fit a length, cut a beat, a click or a whole scene. Shortening every move instead keeps the
count and loses the piece: moves stop reading, and W-READ and W-HOLD start failing one by one. The
same holds inside a scene: a list that cannot finish building in its seconds stops early, it does
not build faster. Nothing checks this; decide it at the beat sheet, where a cut costs nothing.

## 19. The wrong stretch of the track

A film sits on a stretch of a song, and "the last N seconds" is often the wrong one: many files end
in a second or more of silence, which lands under the end card. Choose the stretch before
`mm beats`: a quiet start while the hook settles, a hard hit two to three seconds in for the
first big arrival, a hit every 1.5 to 2.5 s for the cuts, the hardest one a second or two before
the end for the logo, and sound still ringing in the last second. Trim the file to that stretch,
then measure the grid on the trimmed file, so every time in `beats.json` is the film's own time.

## 20. A real product's screen with something on it that should not ship (no rule reads a capture)

Open every capture and judge it as a frame before a beat uses it: does the one number that
carries the point read at a glance, is anything half-loaded, is a hover style or a tooltip left
on. Then a privacy pass: keys, tokens, emails, customer names, internal addresses, notification
counts. Fix it in the page (hide the banner, use a demo account, capture again), never in the
pixels, and never by drawing the interface. If a key was ever on screen in a recording, tell its
owner to revoke it. Choose the example data for how it reads: a value that shows in one number
beats a full table.

## 21. A speaker who stays in view, cut as tightly as a reel

Every cut in the voice is a jump in the face. When the speaker is on screen through the piece (a
corner bubble, a talking head under graphics), cut restarts and dead air only and leave the
fillers that sit inside flowing speech: `mm footage cut <video> --name <n> --max-pause 1.1`, without
`--fillers`. Put a restart's cut on a scene change, where the picture cuts too and hides the
jump. Ask the speaker for three things before recording: one take straight through, a flubbed
sentence said again from its start, and a pause between scenes. Removing fillers is a request,
not a default, and never all of them: one glued to the next word takes part of that word with it.

## 22. A collision that lasts two frames, between stills picked by eye

Rest stills and mid-entrance stills miss an overlap that lives only while one scene leaves and
the next arrives. Take the instants from the story, not from a guess: the end of each exit and
the start of the next entrance, then `mm stills <piece> --at 3.9,4.1`. Read `out/at.json` for the
scene each tile shows, and the one leaving. After the export, check the file as well as the
frames: its frame count is duration times frame rate, and a frame pulled at a known instant
shows what the story puts there.

## 23. A vertical film's words under the platform's own buttons

Reels, TikTok and Shorts draw a name, a caption, an audio line and a column of buttons over a
9x16 film, and the engine's safe margin does not know about them. Published guides disagree and
change with app releases. Take the stricter edge of each: on 1080 by 1920, keep anything that
must be read below y 288 and above y 1248, 180 in from each side, and out of the right 300 below
y 840. Background and picture may run to the edge. Look at one still with those bands drawn
over it before the full export, and at a real upload before a campaign. Setting `story.platform` (reels, tiktok, shorts, stories, linkedin or all)
switches on W-ZONE, which warns when a text enters that app's bands.

## 24. A voice line timed by its last word

A generated voice file runs on after its last word: close to a second of tail in one measured
voice, the same for a short line as for a long one, so a short line suffers most. A scene
timed to the last word's end cuts the tail off or lets the next line start over it. Take a
scene's length from the audio file's own duration, rounded up to a whole frame, and use the
word times only for what happens inside the scene. When lines are joined into one track, join
them decoded and encode once: each encoded file carries its own padding, and joined as files
the words drift late against the picture. W-VOICE-END warns when the film ends before the voice file does.

## 25. A film "like the reference" that nobody measured against the reference

"Make ours move like this one" means the reference's motion under the brand's look (H-REF). What is
kept: the order, the stagger, when each step starts and how long it takes, the kind of ease, and how
far things travel in proportion to their size. Every word, colour, face, picture and sound is the
brand's. Judged by eye, such a remake looks right on a still and feels off in motion: an ease is
sharper, something starts a beat late. Three steps make it checkable.

Before the beat sheet, write the reference's motion as rows from its capture
(`mm motion capture --from <file> --out pieces/<id>/capture/<name>.json`): one row a move, with its
start, its length, its kind of ease and the gap to the next. A row with a question mark has not been
read yet.

Then mark every timing that comes from the reference's content and not from its design. A reveal
that steps once a word or once an item gets longer or shorter with the new script. A move that
travels a multiple of an item's size changes with the new items. Work those out again from the
brand's content and keep the rest.

After the export, `mm motion compare --ref <video> --film <video> --out <dir>` reads the exported
film the same way as the reference and pairs the two: every cut and arrival with its start, its
length and its kind, the same or different, and anything that moves in one film where the other is
still. A row is different when a start or a length is more than 0.08 s off (never finer than two
frames), or a cut is of another kind. Fix one cause a round. What still differs after a few rounds
goes in the handover with its numbers, never under a looser `--tolerance`. Times are counted from
each film's first frame and nothing is slid or rescaled, so a film of another length, or one with
an added opening, differs on every row after it: compare the part that was remade, cut to the same
start. A stagger finer than 0.15 s, how far things travel and the kind of ease are not compared.

W-FORMAT warns that a piece has drifted from its `format.json` (a scene whose part, layout, cut, length, entrances or captions differ from what the format asks, cuts off the beat, too many cues). It names the scene and what the format asks: bring the scene back, or edit or remove `format.json` when the piece leaves the format on purpose (`references/formats.md`).

W-ARC reads a film whose scenes name their `beat` against the story map for its length: beats out of order, the first scene not the hook, the payoff after 85 % of the film, a hook that runs on, a call to action on screen with the last scene not the action. W-OPEN-LINE warns when the voice's first sentence has more than 10 words or its first word starts after 1 s, and W-RATE when the voice speaks outside 2 to 4 words a second. All three only advise, and the windows are a working model, not measured data: reorder the scenes or cut the first line, or keep the film as it is on purpose (`references/story.md`, `mm story map`).
