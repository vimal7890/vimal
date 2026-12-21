# Adding a text

**Vimal's standing instruction (21 December 2026).** When he asks for a text to be added,
he is asking for all of it: every layer below, wherever it can be done, without his having
to name them. "Add the Yoga Sūtras" means the whole list. Do not stop after the text to ask
whether he also wants the rest, and do not offer layers one by one. This holds for a new
work, for more of a work that is here in part, and for a text in any language.

## The layers

| Layer | In `data/texts.json` | What it is |
| --- | --- | --- |
| The text | `original` | in its own script (Devanagari for Sanskrit, Prakrit and Pāli; Tamil script for Tamil) |
| Transliteration | `translit` | IAST, or the usual scheme for the language (ISO 15919 for Tamil) |
| Anvaya | `anvaya` | every word in prose order, sandhi undone, with its meaning |
| English | `english` | a translation of every verse |
| Recording | `audio` | the text recited or chanted in its own language |
| Following along | `sync` | the verse, or better the word, lit as the recording reaches it |
| Commentary | `commentary` | the traditional commentaries, in the original |
| Commentary in English | `commentaryEn` | each of them translated |

A layer may be missing for one reason only: it cannot be had. No recording under a licence
that allows it, or no commentary that survives, is a reason. That it is long, or was not
mentioned, is not. Search properly first, then write in `texts.json` what is missing, why,
and where it was looked for.

`node vamsha/scripts/texts.mjs` prints what every reader has and lacks. The build reads the
same register, checks it against the pages, and **fails** for a new text with a layer
unaccounted for. Never mark a new text `older` or weaken the check to get past it.

## Rights

Settle the licence of each source before importing it, and record it in
`attributions.html`, with what was left out and why.

- **The text**: an e-text with an open licence (GRETIL's CC BY-NC-SA, SuttaCentral) or a
  public-domain edition. The age of the work does not free a modern e-text or edition.
- **English and commentaries in English**: a good public-domain or CC0 translation set
  against the same numbering if there is one (Besant, Sujato). Otherwise translate it for
  the site from the original, without consulting published translations, and label it as made by
  Claude and not checked by a scholar, as the other readers do.
- **Anvaya**: always written for the site. A published word-by-word translation is its
  author's work: do not copy one in copyright.
- **Recordings**: prefer the public domain, CC0, CC BY, CC BY-SA or CC BY-NC. One with "ND" (no
  derivatives) may only be streamed whole and unaltered: never cut or re-encoded.
  Do not host a recording whose licence is unknown, and never use one marked for permission only.

## What the word-by-word is called

Use the tradition's own name in the reader's heading and in "Choose what to show", with
"(word by word)" after it:

- Sanskrit, Pāli: **Anvaya**.
- Prakrit: **Anvaya**, and give the Sanskrit **chāyā** (the same words in Sanskrit) with it
  where the text has one that may be used or one can be made.
- Tamil: **Patavurai** (பதவுரை).
- Another language: find what its commentators call it, and check that in a source. If it
  has no name of its own, "Word by word".

## The order of work

1. **Find the sources**: text, recordings, commentaries, translations. Look for all of them
   at the start, since the choice of edition fixes the numbering that everything else follows.
2. **Import the text** with a `scripts/import-<text>.mjs` that stops on a gap, a repeat or an
   unexpected count. Put the data in `data/<text>/`.
3. **Make the reader** `scripts/<text>.mjs` and its small script on the pattern of
   `upanisad.mjs` and `upanisad.js`, the most complete of those that show a whole chapter
   (`gita.mjs` for a page per verse): "Choose what to show" with a box for each layer, menus,
   arrow keys, search rows. Wire it into `build.mjs`, the menu, `works.json` and the link
   check in `.github/workflows/site-quality.yml`.
4. **English**: to `tools/translation/STYLE-bhagavata.md`, or a guide of its own; checked
   with `check.mjs` and added with a merge script that refuses verses that do not match.
5. **Anvaya**: add the text to `scripts/anvaya-texts.mjs`, write
   `data/<text>/anvaya/<part>.txt` to `tools/translation/STYLE-anvaya.md`, and check each
   part with `tools/translation/anvaya.mjs check`. The check by sound knows Sanskrit and
   Pāli; for another language extend its sound classes first, and try them on verses with a
   word taken out.
6. **Commentaries**: in the original, then in English to `STYLE-commentaries.md`. Notes on
   doubtful places to `STYLE-notes.md`.
7. **Recording and following along**: see below.
8. **Register, credit, test**: `data/texts.json`, `attributions.html`, `CLAUDE.md` and
   `AGENTS.md`, `README.md`, a suite in `tools/tests/`. Then the build, `--check`, the tests,
   and a look at the pages on a wide screen and a phone.
9. **Publish** as the root `CLAUDE.md` says, and tell Vimal what each layer has, and which
   is missing and why.

Steps 4 to 6 are independent of one another once the numbering is fixed, and their parts
independent of each other: give them to several agents at once, each with the style guide and
its own parts (`PROMPT-anvaya.txt` and `PROMPT-commentaries.txt` are the briefs). Read a
sample of what comes back yourself: the checks find what is missing, not what is wrong.

**A very large text** (the Mahābhārata, a whole Nikāya) will not be finished in one
session. Say so at the start with the size of it, then go book by book with every layer done
for each before the next. Publish finished books, mark the layer in `texts.json` with `part`
and how far it has got, and carry on from there next time without being asked again.

## Following along with the recording

The Kali Yuga Tracker does this for one verse, word by word (`STARTS` in `kali-yuga.html`):
its word lights as it is sung, and a press on a word plays from there. No reader does it
yet, so the first text to have it also makes the shared part, for all the readers to use:

- `data/<text>/sync/<part>.json`: `{"src": the recording, "bytes": its size, "verses":
  {"v1": [start, end], …}}`, in seconds from the start of the file, with
  `"words": {"v1": [start of each word, …]}` where the words are timed too, in the order the
  verse is recited (not the anvaya's order).
- One script for all readers, `follow.js`: lights the verse, and the word where it is timed,
  brings it into view only while the reader has not scrolled away, plays from a verse
  when its number is pressed, and does nothing without the script. A page that has it
  carries `data-sync="<part>"` on its player; the register looks for that.
- Timings: from forced alignment of the text with the sound where a tool for it can be run,
  otherwise from the pauses in the waveform. Then check them by ear or against the waveform
  at the start, middle and end of each part, and at every place where the reciter repeats,
  skips or adds something. Verse by verse is enough to publish; wrong timings are not.
- Record the file's size, so that a recording replaced at its source is noticed.
- With an "ND" recording the file still plays whole and unaltered from its source, with the
  timings kept apart from it. Whether lighting text in time with it is an adaptation is not
  settled, so prefer a recording without ND, and where there is only an ND one, tell Vimal
  that when publishing.
