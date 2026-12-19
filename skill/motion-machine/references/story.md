# The story map: where each beat of a short film goes

Read when: you are planning or reviewing the shape of a short film (what comes first, where the surprise and the proof go, when the promise is kept), writing its opening, a scene should name its `beat`, or W-ARC, W-OPEN-LINE or W-RATE warns.

A short film tells one story in six beats, in this order. Not every film needs all six, and a beat may take more than one scene.

| Beat | What is on screen and said | The commonest mistake |
|---|---|---|
| hook | the claim, already moving, three to seven words on screen | a greeting or a warm-up |
| stake | why it matters, in the viewer's words | background nobody asked for |
| turn | the one surprising thing: the reversal | a list with no turn |
| proof | a real thing or a number, the picture changing every few seconds | claims with nothing shown |
| payoff | the promise from the opening, kept | it arrives after people have left |
| action | one thing to do | a second pitch |

## Where each beat sits

Seconds from the start, by the film's length. A length between two columns is read between them; under 15 s the 15 s map is scaled, over 90 s the 90 s map. A beat that would be under a second is left out, and the beat after it starts where it would have.

| Length | hook | stake | turn | proof | payoff | action |
|---|---|---|---|---|---|---|
| 15 s | 0-2.5 | none | 2.5-8 | none | 8-12.5 | 12.5-15 |
| 30 s | 0-3 | 3-8 | 8-14 | 14-22 | 22-27 | 27-30 |
| 60 s | 0-3 | 3-10 | 10-20 | 20-40 | 40-52 | 52-60 |
| 90 s | 0-4 | 4-14 | 14-28 | 28-62 | 62-80 | 80-90 |

These windows and every threshold below are a working model, not measured data. They say where a film usually puts its beats; a film that breaks them on purpose is allowed to, and the warnings only advise.

## Use it

```
mm story map --length 45          # the table for a 45 s film, with what goes there and the commonest mistake
mm story map --length 45 --json   # the same as data
mm story map my-film              # the film's own length, and the scenes that start in each window
```

Plan with it before the scenes exist: write one line for each beat, then give each scene a beat. A scene names its beat with the optional field `beat` (`hook`, `stake`, `turn`, `proof`, `payoff` or `action`). A format part may name one (`mm format show` prints it), and then every scene the format writes from that part has it; a content scene may name another.

## What the gate says

Only a film whose scenes name beats is read; with none named, W-ARC is SKIP and says why. A deck and a loop are SKIP.

- **W-ARC** reads the named beats against the map for the film's length. One finding for each kind, with the scene, the instant and what the map suggests: a beat that comes after a later one (a repeated beat, or a missing middle one, is fine); the first scene is not the hook when some scene is; the payoff starts after 85 % of the film; the hook runs past its window by more than half of it; the call to action is on screen (a scene's text carries `cta.text` or `cta.url`) and the last scene is not the action.
- **W-OPEN-LINE** reads the voice's first sentence, from its words: more than 10 words (a sentence ends at a word ending in `.`, `!` or `?`, or at a pause of 0.6 s or more), or a first word that starts after 1 s. Words with no punctuation and no pauses read as one long sentence: leave a breath between sentences.
- **W-RATE** reads the pace of the whole voice: words divided by the time from the first word's start to the last word's end. It warns outside 2.0 to 4.0 words a second and names the rate it measured.

Fix the film, not the number: reorder the scenes, say less in the first sentence, trim the script or the pauses. Both word checks are SKIP without words (a voice with its `.words.json`, or a recording's words).

## Nine ways to open

The hook is the first thing a viewer meets, so choose it first. Each opening below says when it fits, gives one neutral line, and says when it backfires.

1. **A claim against the common view.** Use it when you know something most people in the field have wrong. "Most reports are read for ten seconds." It backfires when you cannot show the proof in the film, because the viewer then waits for it and leaves.
2. **The result first.** Use it when the outcome is the best thing you have. "Setup took four minutes." It backfires when the result is small or needs a story to matter, since the number alone shrugs.
3. **The problem in the viewer's words.** Use it when the viewer already says the sentence out loud. "I never know which version is the last one." It backfires when the words are yours, not theirs: the viewer hears an advertisement.
4. **A scene already under way.** Use it for a story told through a moment: a person mid-task, a tap, a spill. "The file is open, and the cursor is blinking." It backfires when nothing in the scene says what the film is about, so the first seconds are only atmosphere.
5. **The thing working, with no setup.** Use it for a product or a result that shows well. The feature runs in the first frame, and the line names it. "This sorts itself." It backfires when it only works with context, and the viewer cannot tell what they saw.
6. **A gap the film promises to close.** Use it when there is a question with a real answer later. "One setting decides whether this works." It backfires when the film never closes the gap, or closes it late: the payoff then comes after people have left.
7. **An admission that cost something.** Use it when the maker lost time, money or face and learned from it. "We shipped it wrong for a year." It backfires when the cost is invented, or when the lesson is only a sales line.
8. **Naming who it is for.** Use it when the film is narrow and the right viewer should stop. "If you run a small shop, this is for you." It backfires when the group is too wide to feel addressed, or when it tells everyone else they can leave.
9. **Something odd to look at.** Use it when the picture is strange enough to hold a glance while the line arrives. A chair on a wall, a clock running backwards. It backfires when the oddity has nothing to do with the story, so the viewer feels tricked at the turn.

## The method

Write three openings for the piece, each as the first line only. Keep the one whose first line is the shortest and whose promise the film keeps in its payoff. If the shortest one promises something the film does not deliver, take the next shortest. Then say the line aloud once: if it needs a breath, it is too long for a hook.

Then place the other beats from the map for the film's length, name each scene's `beat`, and run `mm check`: W-ARC reads what you named.
