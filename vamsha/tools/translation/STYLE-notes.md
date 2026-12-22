# Notes on the text: style guide

Under its own English translations the site lists the places where the Sanskrit
e-text is doubtful and says what the English did about them. A reader sees, for each:
the words in Devanagari and IAST, what the English follows, and why. The format, and
what each `kind` means, is set out at the top of `vamsha/scripts/notes.mjs`.

1. **Only what can be checked.** A note is about words that are in the site's Sanskrit
   today, and about what the site's English does with them today. Read the passage
   (`notes-check.mjs --show …`) before writing the note. If the text has since been
   mended, or the English does not do what a translator's report says, go by the page,
   not the report; if nothing is left to say, there is no note.
2. **No invention.** Give no manuscript or printed reading as a fact unless it can be
   seen in the site's own texts (the Gītā verse itself, a parallel passage: name it).
   What is only likely is "probably" or "perhaps". Do not mention other translations
   or editions.
3. **Quote exactly.** `sa` is the word or few words in question, copied from the
   passage; the shortest quotation that finds the place. `en` is the English for just
   those words, copied from the translation; leave it out when it would not help.
   `read` is the reading in IAST, in the same style (hyphens, sandhi) as the Sanskrit.
4. **Kinds.** `slip`: a plain slip of typing with an evident correction; it seldom needs
   a `note`. `read`: the English departs from the letters and that is a judgement.
   `written`: translated as it stands although it looks wrong. `unclear`: nothing need
   be wrong, but the words can be taken two ways, or their sense is not certain.
   `gap`: text missing, repeated, or belonging somewhere else.
5. **`note`** is one or two short, plain sentences, starting with a capital and ending
   with a full stop, for a reader who may not know Sanskrit: what is odd, and what the
   other possibility would mean. It follows a sentence such as "X: translated as it is
   written ("…"), though doubtful.", so do not repeat that. No first person; Sanskrit
   words in IAST; no markdown.
6. **Leave out** missing or stray spaces, hyphens and doubled daṇḍas that change no
   word; stray markup that has been removed; wrong source references that are kept in
   square brackets, unless they mislead; and remarks about the site's own data files.
