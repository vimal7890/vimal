---
name: add-text
description: Add a text to Indology 101 (vamsha/), or more of one, with every layer. Use whenever Vimal asks to add, import, include or finish any scripture, work, chapter or book (Sanskrit, Pāli, Prakrit, Tamil or other) in the readers or the Corpus, even if he names only the text or only one layer of it.
---

Read `vamsha/ADDING-A-TEXT.md` in full and follow it. In short: a request for a text is a
request for all of its layers (original script, transliteration, anvaya, English
translation, recording, following along with the recording, commentaries, and the
commentaries in English). Do them all without asking about each; leave one out only when
it cannot be had, and record why in `vamsha/data/layers.json`, which the build enforces.

Start with `node vamsha/scripts/layers.mjs` (what every reader has and lacks), and when the
work is done, publish it as the root `CLAUDE.md` says.

If he asks only to mend or change one thing in a text that is already here, do only that.
