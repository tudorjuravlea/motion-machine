# ui/widget

## Purpose
Shows one component carried through one action, seen close: the moment a price drops, a button answers, a card comes up. Nine kinds, each moving on springs chosen for the job, with one focal action a beat.

## Use when / Do not use when
Use when:
- a product film needs one small moment with weight: the plan switched, the order confirmed, the streak kept
- the words around it are few and the component carries the point

Do not use when:
- the real product can be recorded (use a device with `screen/` actions)
- the component has several states to walk through (`ui/component` plays a script)
- the state or the figure is not one the product really has

## Params

| name | type | default | meaning |
|---|---|---|---|
| kind | enum(plan\|confirm\|submit\|copy\|like\|code\|wallet\|streak\|tag) | plan | the component and its one action: plan, a two-way switch that changes a price; confirm, a button held until it is sure; submit, a button that works and then says so; copy, a line copied; like, a heart and its count; code, a one-time code accepted; wallet, cards fanned out of a pocket; streak, today filled in; tag, an old price cut from its thread |
| title | string | (empty) | a few words over the component (streak: beside the number; wallet: on the pocket; tag: on the tag) |
| label | string | (empty) | confirm and submit: the words on the button; copy: the line copied; code: the digits, eight at most; empty uses the slot text |
| done | string | (empty) | the words once it is done (confirm, submit, copy, code) |
| options | string | Monthly\|Yearly | plan: the two options, split on `\|` |
| from | string | (empty) | plan, like, streak and tag: the figure before |
| to | string | (empty) | plan, like, streak and tag: the figure after |
| prefix | string | (empty) | plan and tag: what stands before the figure, such as a currency sign |
| suffix | string | (empty) | plan and tag: what stands after the figure, small |
| badge | string | (empty) | plan and tag: a short claim that pops in once the figure has changed |
| rows | string | (empty) | wallet: the cards, `name: amount`, split on `\|`, four at most; streak: the days, split on `\|`, seven at most |
| pick | number | 1 | wallet: which card is taken; streak: which day is today (the ones before it are filled) |
| keyboard | enum(desktop\|phone) | desktop | whose keys are heard: a keyboard on a desk, or the one on a phone's screen |
| bounce | enum(lively\|calm) | lively | lively: a part that lands goes a little past its place and back; calm: the same timing, no part goes past |
| surface | enum(flat\|glass) | flat | flat: the surface role; glass: the brand's glass surface |

Brand knobs: bounce and surface (`style.patterns["ui/widget"] = { bounce: "calm", surface: "glass" }`).

## Style variables consumed
- `--mm-size-body`, `--mm-font-text`, `--mm-weight-text`, `--mm-weight-display`, `--mm-tracking-text`
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-surface-muted`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-ink`, `--mm-color-canvas`
- `--mm-safe`, and the brand's glass surface when asked for

## Legibility and rest notes
At p = 1 the action is over: the new figure, the done words, the tick. Nothing moves, so the rest works as the poster and under reduced motion. Figures roll in windows that keep their width, and a strip never passes its digit, so no false figure shows. Two states of one thing cross and are never swapped. The result is always in words or a figure, never in colour alone. Give the scene the pattern's length; add a second when a voice speaks over the rest.
- A `cue` on the beat sounds at each press, not when the component arrives. A checkmark drawn has its own `check`, a card, a thumb or a price tag that moves its own `slide`, and a one-time code its keys, on the `keyboard` named.

## Provenance
d3motion-pro, no licence stated: ideas only, in our own words, numbers and code: a spring for each job, two edges of a pill on two springs, states that cross, a price tag cut from its thread. No code or art taken.

## Known limits
- Each kind runs its own fixed length, 3 to 4 s, from one script; `ui/component` takes a script of steps.
- The words are short: about 16 characters on a button or in the copied line, 9 in a plan's option, 12 in a wallet's card.
- The tag hangs from above the frame, so it stands on the stage and not on a device's screen.
- The inner corners follow the control's own radius, the same in every brand.

## Library
- elements: interface, card, button, number
- behaviour: spring, transform, scale
- style: premium, playful, digital
- purpose: state, emphasise
- needs: text
- sound: press, check
- settings: content=kind,title,label,done,options,from,to,prefix,suffix,badge,rows,pick,keyboard; physics=bounce; look=surface
