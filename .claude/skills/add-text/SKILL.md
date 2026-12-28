---
name: add-text
description: Add a text to the Indic Library (vamsha/), or more of one, with every layer. Use whenever Vimal asks to add, import, include or finish any scripture, work, chapter or book (Sanskrit, Prakrit, Tamil or other) in the readers, even if he names only the text or only one layer of it.
---

Read `vamsha/ADDING-A-TEXT.md` in full and follow it. In short:

- **First see whether it may come in.** It needs an English translation that already exists, may be
  used here, was not made by an AI, and translates at least 95 in a hundred of its verses directly. If
  there is none, say so and stop; `vamsha/english-plan.md` says which translations may be used. Do not
  translate a text to get it in unless he asks for that.
- **Then all of its layers**: original script, transliteration, anvaya, English translation,
  commentaries, and the commentaries in English; no recordings. Do them all without asking about each;
  leave one out only when it cannot be had, and record why in `vamsha/data/layers.json`, which the build
  enforces.
- **It becomes a book**: a place on the bookcase, a picture to open on, a title for every chapter.

Start with `node vamsha/scripts/layers.mjs` (what every reader has and lacks), and when the
work is done, publish it as the root `CLAUDE.md` says.

If he asks only to mend or change one thing in a text that is already here, do only that.
