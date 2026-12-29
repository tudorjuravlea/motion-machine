---
name: {{name}}
description: "{{description}}"
compatibility: "{{compatibility}}"
license: {{license}}
metadata:
  version: "{{version}}"
---

# {{title}}

A thin brand skill. It adds one brand's look, its motion style and its facts on top of the Motion
Machine engine; it does not repeat the engine's rules.

## Load the engine first

Read the engine's skill before doing anything else, and follow its workflow (seven rounds, each closed by the director's answer:
brief, treatment, style, style frames, animatic, cut, deliver):

- inside a Motion Machine checkout: `{{engine_skill}}` (relative to the repo root);
- anywhere else: the installed skill named `motion-machine`.

If neither is available, stop and say so. Do not improvise the workflow from this file.

{{engine_made_with}}

## Start by choosing, not by typing

For every new film, unless the request already says all of it, open the two pages before any work, from the engine's checkout:

1. `mm pick --brand <this skill folder>/{{brand_path}} --open`: styles, effects, pace, sound and shape as radio buttons, drawn in this
   brand's colours. It waits, then prints the person's request.
2. `mm storyboard <piece> --open`: one row a scene with three finished pictures to choose between, after you have written the
   piece's `board.json`. Their picks become the story.

The person never needs to know a command or a pattern's name. If they are on another machine, add `--page` and send them the file.

## The style is pinned

Every piece made with this skill uses the composed style at `{{style_path}}` (relative to this
skill folder). It is the `{{brand}}` brand half wearing the `{{motion}}` motion half, copied here
as `{{brand_path}}` and `{{motion_path}}`. Pass it to the engine's `mm new` as the piece's style;
do not edit the composed file by hand. To change the look or the tempo, edit the half and compose
again with the engine's `mm style compose`, then show the director the swatch and tempo sheet
(gate 3) before using it.

Fonts are in `fonts/`, with their licence files beside them. The style's font paths point there, so
the piece carries its own faces. The licence of each family, read from its licence file:

{{fonts_licences}}

## Logo

{{logo_section}}

## Facts

`facts.md` is the only source of numbers, names, dates and claims for this brand. Copy rows into the
story's `facts` with their source; a figure that is not in the table gets asked for, not invented
(the engine's H-FACTS rule). The table starts empty.

## Bans

{{bans_section}}

## The gate

{{gate_section}}

## Posting (off until the brand switches it on)

`post.json` holds this brand's posting defaults: `enabled` (false as shipped), `tags` (the hashtags every
post carries) and `footer` (a closing line for every caption). While `enabled` is false, do not offer to
prepare posts and do not run the engine's `mm post` for this brand.

When someone sets `enabled` to true, a finished and exported film can be made ready to post:
`mm post <piece> --to reels,tiktok,shorts,stories,linkedin --defaults post.json` (this skill's file). It
writes one folder per platform with the film, the caption and a page of what goes where. Then:

- Show the person each `post.md` and caption, and wait for a yes before anything else.
- Only after that yes, `--open` may open the folders and each platform's own upload page. The person
  uploads the file, pastes the caption and presses the button.
- Never sign in, never type a password, never press post or publish, and never connect an account.
- A generated picture, clip or voice, or a dubbed voice, is said in the caption and labelled with the
  platform's own switch; `post.md` names it. Do not remove that line.

## Stock footage and photos (off until the brand switches it on)

`stock.json` holds this brand's stock defaults: `enabled` (false as shipped), `sources` (pexels, pixabay),
`mood` (words added to every search, so results lean the brand's way: "calm natural light"), `avoid`
(words that drop a result: "protest, hospital") and `libraries` (folders of footage the brand already
owns, each `{ "dir": "…", "licence": "what the purchase allows" }`). While `enabled` is false, do not
search for stock for this brand; use the brand's own material or plain type.

When someone sets `enabled` to true, stock is an option, never a default:

- `mm stock find <words> --piece <piece> --defaults stock.json` lists clips (or `--kind photo`), best
  first: nearest the piece's shape, then nearest this brand's palette where the service gives a colour.
  It writes nothing. Each service needs the person's own free key (`PEXELS_API_KEY`, `PIXABAY_API_KEY`);
  creating one is the person's step, never yours.
- Show the person the pages of the two or three best, and let them choose. The table cannot show the picture.
- `mm stock fetch <reference> --piece <piece> --name <name> --defaults stock.json` shows a plan; only
  after the person's yes, run it again with `--yes`. The file lands in `assets/stock/` with a record of
  where it came from, its licence and its author.
- The Pexels and Pixabay licences ask no payment or credit but carry conditions, so the check warns
  until the person has read the terms and the story names the licence in `licences.accepted`. A person
  shown in stock must never seem to endorse the brand or be put in a bad light.
- Stock goes behind the brand, not in place of it: a tint, a crop or type from the composed style on
  top. A clip that fights the palette is the wrong clip.

## Not in this skill

The engine's gates, patterns, thresholds and render commands. Colours, fonts and motion numbers
reach CSS only through the composed style's `--mm-*` variables; never write them into a piece by hand.
