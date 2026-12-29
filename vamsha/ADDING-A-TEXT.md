# Adding a text

**First, is it readable in English?** (Vimal, 23 December 2026.) A text comes in only if there is an
English translation of it that may be used here and that gives a direct translation of at least
95 in a hundred of its verses: one that can be set against that verse, or against the two or
three it is run together with. A summary, a selection, a free retelling or a translation of another
recension will not do. If there is none, say so and stop: "fewer is better".

**And no AI may have made it.** (28 December 2026: "Get rid of all texts that are majority claude".) Do not
translate a text to get it in, or take one in with an AI's English, unless he asks for just that. What is
Claude's work is the rest of what a text comes with: the anvaya, the commentaries in English, and the few
verses that a translation lacks. The build stops for a text that has English for less than 95% of its
verses, an AI's not counted: it knows an AI by its name, so say truly whose the English is. It cannot tell
how direct the English is: read some of it against the Sanskrit.

**Do not suggest a text that he has taken off** (the same day: "do not bring them up again"). If he asks
for one himself, look in git first (`5e5795eb1`, `10c3dcd18`): its Sanskrit and more are there.

**Then, all of it.** (Vimal's standing instruction, 21 December 2026.) When he asks for a text to be
added, he is asking for every layer below, wherever it can be done, without his having to name
them. "Add the Yoga Sūtras" means the whole list. Do not stop after the text to ask
whether he also wants the rest, and do not offer layers one by one. This holds for a new
work, for more of a work that is here in part, and for a text in any language.

**Hindu texts and secular classics only.** On the same day he asked for every Buddhist, Jain
and Sikh text to be taken off the site, "even the ones already done". Do not add one, or bring
back those that were here, unless he asks for it.

**No recordings.** On 22 December 2026 he had all audio taken off the site. A text is added
without any, and none is looked for, unless he asks for it.

## The layers

| Layer | In `data/layers.json` | What it is |
| --- | --- | --- |
| The text | `original` | in its own script (Devanagari for Sanskrit and Prakrit; Tamil script for Tamil) |
| Transliteration | `translit` | IAST, or the usual scheme for the language (ISO 15919 for Tamil) |
| Anvaya | `anvaya` | every word in prose order, sandhi undone, with its meaning |
| English | `english` | a translation of every verse |
| Commentary | `commentary` | the traditional commentaries, in the original |
| Commentary in English | `commentaryEn` | each of them translated |

A layer may be missing for one reason only: it cannot be had. No commentary that
survives, or none under a licence that allows it, is a reason. That it is long, or was not
mentioned, is not. Search properly first, then write in `layers.json` what is missing, why,
and where it was looked for.

`node vamsha/scripts/layers.mjs` prints what every reader has and lacks. The build reads the
same register, checks it against the pages, and **fails** for a new text with a layer
unaccounted for, a new work in `data/texts/catalogue.json` included. Never mark a new text
`older`, put one in `older_works`, or weaken the check to get past it. A work that is in
`older_works` gets an entry of its own once its missing layers are made.

## Rights

Settle the licence of each source before importing it, and record it: in the catalogue or the
reader's script, from which the build writes the entry in `attributions.html`, and at more length in
`SOURCES.md`, with what was left out and why.

- **The text**: an e-text with an open licence (GRETIL's CC BY-NC-SA) or a
  public-domain edition. The age of the work does not free a modern e-text or edition.
- **English**: a translation in the public domain in the United States and the United Kingdom
  (`english-plan.md` says how that is counted), or under a licence that allows it here. The few verses
  that it leaves out are translated for the site from the original, without consulting other
  published translations, in `data/ours.json`, which has them labelled as Claude's.
- **Commentaries in English**: the same, or else translated for the site from the original, and
  labelled as made by Claude and not checked by a scholar.
- **Anvaya**: always written for the site. A published word-by-word translation is its
  author's work: do not copy one in copyright.

## What the word-by-word is called

Use the tradition's own name under "Show", with "word by word" after it:

- Sanskrit: **Anvaya**.
- Prakrit: **Anvaya**, and give the Sanskrit **chāyā** (the same words in Sanskrit) with it
  where the text has one that may be used or one can be made.
- Tamil: **Patavurai** (பதவுரை).
- Another language: find what its commentators call it, and check that in a source. If it
  has no name of its own, "Word by word".

## The order of work

1. **Find the sources**: text, commentaries, translations. Look for all of them
   at the start, since the choice of edition fixes the numbering that everything else follows, and
   count how many verses the translation really covers before importing anything.
2. **Import the text.** From GRETIL: add the work to `data/texts/catalogue.json` (its `_about` and the
   comment at the top of `scripts/import-texts.mjs` explain the fields) and run that script for its
   key with `REPORT=file` to see what was left out; then read some of it against the source.
   `python3 -I vamsha/tools/lost-lines.py SOURCE_DIR <key>` prints every line of the file that is
   nowhere in the data: only headings, colophons and what the edition sets outside its text may be
   among them. Whether the file marks who speaks is worth a look too.
   From elsewhere, or for a text that does not fit there: a `scripts/import-<text>.mjs` of its own that
   stops on a gap, a repeat or an unexpected count, with the data in `data/<text>/`. Slips of typing
   go in `data/slips.json` (those of a commentary in a list like `data/slips-gita.json`, which
   `scripts/mend.mjs` puts in).
3. **The English** in `data/texts/en/<key>.json`, by verse,
   `{"chapters": {"<chapter id>": {"<verse id>": "text"}}}`, or, where the translator runs verses
   together, a chapter as `[{"v": ["<first id>", "<last id>"], "en": "text"}]`. Check it against the
   Sanskrit verse by verse, not only by count: the numbering of old translations often differs.
4. **Make it a book.** A line in `BOOKS` in `scripts/book.mjs`, a title for every chapter in
   `data/titles.json`, a picture for it to open on in `data/frontispieces.json`, and a place on the
   bookcase (`tools/library/README.md`; the pictures are rendered again, which takes a while).
   A work in the catalogue needs nothing more: `texts.mjs` and `reader.mjs` make its pages. A text
   with a script of its own hands `reader.mjs` the same kind of description, as `harivamsha.mjs` does,
   and is added to `works` in `build.mjs` and to the link check in
   `.github/workflows/site-quality.yml`.
5. **Anvaya**: written to `tools/translation/STYLE-anvaya.md`, a file per chapter:
   `data/texts/anvaya/<key>/<chapter id>.txt` for a work in the catalogue, otherwise
   `data/<text>/anvaya/<part>.txt`, with the text added to `scripts/anvaya-texts.mjs`.
   Check each part with `tools/translation/anvaya.mjs check`. The check by sound knows Sanskrit;
   for another language extend its sound classes first, and try them on verses with a
   word taken out.
6. **Commentaries**: in the original (a verse's `gloss`, for `reader.mjs`; no text has one there now,
   and `scripts/upanisad.mjs` in git at `5e5795eb1` shows how), then in English to
   `STYLE-commentaries.md`. On an Upaniṣad he wants Śaṅkara's shown from the start. Notes on doubtful places to `STYLE-notes.md`.
7. **Register, credit, test**: `data/layers.json`, `SOURCES.md`, `CLAUDE.md` and `README.md` (which say
   how many books there are), and a check in `tools/tests/` for anything the book has that others have
   not. Then the build, `--check`, the tests, and a look at its pages on a wide screen and a phone.
   Make the fonts again if it brings new letters (`tools/fonts/README.md`).
8. **Publish** as the root `CLAUDE.md` says, and tell Vimal what each layer has, and which
   is missing and why.

Steps 3, 5 and 6 are independent of one another once the numbering is fixed, and their parts
independent of each other: give them to several agents at once, each with the style guide and
its own parts (`PROMPT-anvaya.txt` and `PROMPT-commentaries.txt` are the briefs). Have all of
it read over by others, new to the work, and read a sample yourself: the checks find what is
missing, not what is wrong.

**A very large text** (the Mahābhārata) will not be finished in one session. Say so at the start with
the size of it, then go book by book with every layer done for each before the next. Publish
finished books, mark the layer in `layers.json` with `part` and how far it has got, and carry on from
there next time without being asked again.
