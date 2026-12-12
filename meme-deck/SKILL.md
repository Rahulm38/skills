---
name: meme-deck
description: Build or revise a meme-led talk as an editable tldraw Desktop deck. Turn a thesis, source material, and approved images into slides, then check the canvas and export slide images and a contact sheet.
---

# Meme Deck

Build a talk on a tldraw Desktop canvas with one 1920 × 1080 frame per slide, one claim, and one visual that carries the joke or shows the evidence. The bundled scripts require Node.js 18 or newer and a saved local document open in a tldraw Desktop version with the local API.

Read [Deck style](references/style.md) for story and layout and [Canvas workflow](references/canvas.md) for the deck manifest, slide helpers, and commands.

1. **Frame the talk.** Capture the audience, length, one-sentence thesis, speaker's role, and any restrictions on what can be shown or named. Write a short `BRIEF.md` in the deck folder with the sources and privacy decisions.
2. **Verify the material.** Read the sources the user supplied or authorized. Attach a source to every factual claim in the outline and distinguish the speaker's opinions from documented facts. Use the wording the speaker would actually say.
3. **Outline the slides.** Start with the thesis, show the evidence, explain what changed, and finish with the takeaway. Assign one distinct meme, original illustration, or approved screenshot to each slide. Put PNG or JPEG files in the deck's `assets/` folder. Use [the optional template search](references/canvas.md#finding-images) when you need ideas and use images you have permission to include.
4. **Build the canvas.** Initialize `deck.json`, write one `slides/<key>.js` per slide, and build each slide with `scripts/run.mjs`. Review a screenshot of each built slide at its intended presentation size. Redact sensitive details in a flattened copy of any source image before importing it.
5. **Edit for delivery.** Use [the editing pass](references/slop-killer.md) to cut filler, repeated claims, and labels that explain the joke. Rebuild changed slides and run `check` until it reports `clean` or every remaining finding has been reviewed and confirmed intentional.
6. **Export.** Export each slide and review the contact sheet for pacing, readability, and repetition. Hand over the saved `.tldraw` file and the export folder. Include the deck sources when the user needs to rebuild it.

For revisions, update `order` and `parked` in `deck.json` and run `layout`. Rebuild only the slides whose content changes. A rebuild replaces the generated frame for that slide, so preserve any manual work the user wants to keep.
