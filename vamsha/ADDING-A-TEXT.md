# Adding a text

**Vimal's standing instruction (21 December 2026).** When he asks for a text to be added,
he is asking for all of it: every layer below, wherever it can be done, without his having
to name them. "Add the Yoga Sūtras" means the whole list. Do not stop after the text to ask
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

Settle the licence of each source before importing it, and record it in
`attributions.html`, with what was left out and why.

- **The text**: an e-text with an open licence (GRETIL's CC BY-NC-SA) or a
  public-domain edition. The age of the work does not free a modern e-text or edition.
- **English and commentaries in English**: a good public-domain or CC0 translation set
  against the same numbering if there is one (Besant, Griffith). Otherwise translate it for
  the site from the original, without consulting published translations, and label it as made by
  Claude and not checked by a scholar, as the other readers do.
- **Anvaya**: always written for the site. A published word-by-word translation is its
  author's work: do not copy one in copyright.

## What the word-by-word is called

Use the tradition's own name in the reader's heading and in "Choose what to show", with
"(word by word)" after it:

- Sanskrit: **Anvaya**.
- Prakrit: **Anvaya**, and give the Sanskrit **chāyā** (the same words in Sanskrit) with it
  where the text has one that may be used or one can be made.
- Tamil: **Patavurai** (பதவுரை).
- Another language: find what its commentators call it, and check that in a source. If it
  has no name of its own, "Word by word".

## The order of work

1. **Find the sources**: text, commentaries, translations. Look for all of them
   at the start, since the choice of edition fixes the numbering that everything else follows.
2. **Import the text.** From GRETIL: add the work to `data/texts/catalogue.json` and run
   `scripts/import-texts.mjs` for its key with `REPORT=file` (see `CLAUDE.md`). From
   elsewhere, or for a text the shared reader does not suit: a `scripts/import-<text>.mjs` of its own
   that stops on a gap, a repeat or an unexpected count, with the data in `data/<text>/`.
3. **The reader.** A work in the catalogue is shown by the shared reader,
   `scripts/texts.mjs`, which has the text, the transliteration, the anvaya and the English.
   The first work there with a commentary adds it, as `upanisad.mjs` does. A text with a reader of its own follows `upanisad.mjs` (a page per chapter) or
   `gita.mjs` (a page per verse), with `readerBar` and `reader.js`; wire it into
   `build.mjs`, the All Texts menu, the home page's cards, `OWN` in `scripts/texts.mjs`
   and the link check in `.github/workflows/site-quality.yml`. Either way: a box in "Choose
   what to show" for each layer, and search rows.
4. **English**: to `tools/translation/STYLE-bhagavata.md`, or a guide of its own; checked
   with `check.mjs` and added with a merge script that refuses verses that do not match. For
   a work in the catalogue it goes in `data/texts/en/<key>.json`.
5. **Anvaya**: written to `tools/translation/STYLE-anvaya.md`, a file per chapter:
   `data/texts/anvaya/<key>/<chapter id>.txt` for a work in the catalogue, otherwise
   `data/<text>/anvaya/<part>.txt`, with the text added to `scripts/anvaya-texts.mjs`.
   Check each part with `tools/translation/anvaya.mjs check`. The check by sound knows Sanskrit;
   for another language extend its sound classes first, and try them on verses with a
   word taken out.
6. **Commentaries**: in the original, then in English to `STYLE-commentaries.md`. Notes on
   doubtful places to `STYLE-notes.md`.
7. **Register, credit, test**: `data/layers.json`, `attributions.html`, `CLAUDE.md` and
   `AGENTS.md`, `README.md`, a suite in `tools/tests/`. Then the build, `--check`, the tests,
   and a look at the pages on a wide screen and a phone.
8. **Publish** as the root `CLAUDE.md` says, and tell Vimal what each layer has, and which
   is missing and why.

Steps 4 to 6 are independent of one another once the numbering is fixed, and their parts
independent of each other: give them to several agents at once, each with the style guide and
its own parts (`PROMPT-anvaya.txt` and `PROMPT-commentaries.txt` are the briefs). Read a
sample of what comes back yourself: the checks find what is missing, not what is wrong.

**A very large text** (the Mahābhārata, a whole Nikāya) will not be finished in one
session. Say so at the start with the size of it, then go book by book with every layer done
for each before the next. Publish finished books, mark the layer in `layers.json` with `part`
and how far it has got, and carry on from there next time without being asked again.
