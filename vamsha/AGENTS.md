# AGENTS.md

Guidance for Codex and other coding agents working in this repository. The build writes this
file from CLAUDE.md: change that one.

## What this is

Indic Library: the scriptures and classics of Hinduism as 35 books on one bookcase, each in
Sanskrit with an English translation beside it, with the family trees of the two epics and a
Kali Yuga clock. By Vimal Vivegananda. It is a site of its own inside the vimal.my repository
(vimal7890/vimal), in the `vamsha/` folder, and GitHub Pages serves it at
https://vimal.my/vamsha/ with the rest of vimal.my. It has its own build, styles, header and
sitemap; vimal.my's root build does not touch it. Plain HTML, CSS and JavaScript, no framework
and no npm dependencies. (It has been called Vaṃśa, Indology 101 and Hindu Library; the
folder keeps the first name.)

## Commands

Run from the repository root:

```bash
node vamsha/scripts/build.mjs           # check the data and write every page (about 15 seconds)
node vamsha/scripts/build.mjs --check   # exit 1 if the data is inconsistent or any page is out of date (CI)
node vamsha/scripts/build.mjs --stale   # list pages that the build no longer makes, to be deleted
node vamsha/scripts/layers.mjs          # what each text has of the full set of layers
node vamsha/tools/tests/run.cjs         # browser tests, about a minute and a half (needs Playwright); name suites to run only those
python3 -m http.server 8123 --bind 127.0.0.1   # preview at /vamsha/ (addresses need their .html there)
```

Run the build after any change to `data/`, to a script, or to a page between its marker
comments. The styles and the page scripts are linked, so changing those needs no build.

## What Vimal has asked for

These stand until he says otherwise. The site is judged by them.

- **Only what can be read in English** (23 December 2026). A text is here only if at least 95
  in a hundred of its verses have a direct English translation, set against that verse or the few
  it translates with, that may be used here. One without is taken off, not translated to
  save it, and "fewer is better". The build stops below 95%. Fifty texts went that day: they are in
  git at `10c3dcd18`.
- **No text whose English is mostly Claude's** (28 December: "Get rid of all texts that are majority
  claude"). The Bhāgavata and nine Upaniṣads went that day: they are in git at `5e5795eb1`, and
  `english-plan.md` says what would bring them back. The build does not count Claude's English towards
  the 95%. The Rāmāyaṇa stayed: its English is Google's Gemini's, and Claude corrected a seventh of it.
  (Should the Upaniṣads come back: he wanted Śaṅkara's commentary on them shown at first.)
- **All layers** (21 December): when he asks for a text to be added he means all of it,
  the original script, transliteration, anvaya, English and the commentaries, without naming
  them. Follow `ADDING-A-TEXT.md`; `data/layers.json` records what each text has, and the
  build checks it.
- **Hindu texts and secular classics only** (21 December). No Buddhist, Jain or Sikh text.
- **No recitations** (22 December). Do not add a recording of a text, or look for one. The site with
  them is commit `bdcd694b5`. The one sound is that of a page turning, which he asked for on
  25 December; it is soft, and can be turned off in the "Show" panel of any chapter.
- **Minimal, so that the text is what people see** (21 December). One way to do each thing;
  only links are underlined; pages have no footer. Before adding a button or a link, check that
  nothing on the page goes there already.
- **The visual library** (22 December): a realistic, rustic bookcase that is the whole home page
  with as little else as can be; books that open on a picture and are turned like real paper; some of
  the books lying in piles, and a book put back on its shelf before your eyes when you leave it (25 December);
  the Sanskrit on one page and the English on the other; the anvaya with the Sanskrit, on the
  left; a commentary set round its verse as in the Talmud or a glossed Bible. A book reads
  from its picture to its last page by the right arrow alone. Quick on a phone and a computer
  alike, and legible on both: a page should be readable about a second after it is asked for.
- **He may change his mind about it.** `LIBRARY` in `scripts/book.mjs` turns the whole visual
  library off: set it to `false`, run the build, and the same pages are plain ones with a list
  of the books for a home page. Keep both ways working, and look at both after a change to
  `site.css` or `reader.mjs`.
- **Ask before translating** anything that `english-plan.md` lists as without a usable English.
- **The site stays non-commercial**: the commentaries, A. K. Aruna's Gītā and GRETIL's texts are
  CC BY-NC-SA.

He had the Corpus page (a catalogue of the scriptures) and the Directory (an A to Z of the
people) removed on 21 December 2026. Do not bring them back.

## How the pages are made

`scripts/build.mjs` makes everything; its header lists what. Each script says at its top
what it does and what its data looks like, so what follows is only where to look.

| Script | What it makes |
| --- | --- |
| `reader.mjs` | every page of every text: title pages, contents, chapters, the bar, the credits. **A change to how texts look or read goes here, once** |
| `rigveda.mjs`, `ramayana.mjs`, `harivamsha.mjs`, `gita.mjs`, `texts.mjs` | say what a text is and hand it to `reader.mjs`. `texts.mjs` does it for the 31 works in `data/texts/catalogue.json`; `gita.mjs` also writes a page for each verse with its six commentaries |
| `book.mjs` | the books (`BOOKS`: name, group, colour, size, one line about each), the bookcase, and what turns a page into a page of a book |
| `people.mjs` | the family trees, the people's pages and `who.json` |
| `credits.mjs` | the entries of `attributions.html`, from what each text says of its sources |
| `ours.mjs` | the verses Claude translated because the translation a book is read in has none |
| `notes.mjs` | "Notes on the text": doubtful places in the commentaries on the Gītā, and what the English does about them |
| `anvaya.mjs`, `anvaya-texts.mjs` | read, check and show the anvaya |
| `translit.mjs` | IAST to Devanagari and back; the build stops at any sign it cannot set |
| `layers.mjs` | checks `data/layers.json` against the pages |

Pages written by hand are in `PAGES` in `build.mjs`: the home page, `family-trees.html`,
`kali-yuga.html` (its own styles and script inline; each of its three languages uses its own
numerals), `search.html`, `attributions.html` and `404.html`, where vimal.my's own 404 page sends
whoever asks for something under /vamsha/ that is not here. The build writes between their marker
comments only. A page that has moved gets a line in `MOVED`.

In the browser:

- `reader.js` runs on every page of a text: it remembers what is shown, fills the verse menu, and
  turns with the arrow keys. What is not shown is marked on the page by a class (`no-iast`).
- `book.js` sets the page as a book, in CSS columns the size of a page. A long chapter is set a
  little at a time, starting from the place that is asked for, so nothing may count on
  all of it being there (`window.book.through()` sets it all, for the tests). A new kind of
  block in `reader.mjs` must be given a place in its `read()`, or it is not in the book.
  Where one side of a long passage ends before the other, the rest runs over both pages (`spill`).
- `leaf.js` turns the leaf. What is on a page and is neither text, a ground, a border nor an
  `<img>` must be added to its `picture`, or it is missing from the leaf while it turns. It also has the
  sound of it (`rustle`), from `library/pages.mp3`, which `tools/sound/pages.py` makes.
- `shelf.js` the bookcase, and the one movement (`between`) by which a book is taken from its place and,
  the other way round, put back. `book.js` leaves a note of the book you come from, and the home page
  begins with that book lying open on the table (`lying` in `scripts/book.mjs`).
- `search.js` the search, `trees.js` the trees and their panel.
- Without scripts, or if one of them cannot be had, the plain page is there, whole. Keep that.

`site.css` has the tokens and everything that every page has; `book.css` is the bookcase and
the open book, laid over it. Avoid `:has(…:not(…))` for what changes while a book is set: it makes
the browser style everything anew at each step.

## The data

Nothing in `data/` that comes from a source is edited by hand: it is imported, and what must be
mended is written down where the import finds it.

- **Sanskrit** comes from GRETIL (the Gītā's verses from Besant's book) by `scripts/import-*.mjs
  SOURCE_DIR`, run by hand; the comment at the top of each says which files it wants and what it
  mends. The mends are in `data/slips.json` (slips of typing in the verses, a word at a time:
  `slips.mjs`, which also spells a final m one way), `data/slips-gita.json` (the same for the
  commentaries on the Gītā, which `mend.mjs` puts in with its own rules), `data/texts/fixes/<key>.json`
  (lines put right from a printed edition, and `apart`, pairs of words that the file runs together),
  `data/texts/divided/<key>.json` (whole works that it runs together, with their words set apart), and
  `fix` in the catalogue (what must be mended before the verses can be told apart). An import stops if
  a mend no longer fits. Mend only what is plainly a slip; a reading that may be the edition's own
  stays.
- **English** is one file per text: `data/texts/en/<key>.json`, `data/harivamsha/en.json`,
  `data/gita/besant.json`, `aruna.json` and `<commentary>-en.json`. Where a translator runs verses
  together, a chapter is a list of passages, `[{"v": ["<first id>", "<last id>"], "en": "text"}]`, and
  the verses share it.
  - The **Rāmāyaṇa**'s is SanskritSahitya.org's, a line for every verse, made by
    Google's Gemini and read against the Sanskrit by Claude: `import-ramayana-en.mjs` writes
    `en-N.json`, and a correction goes in `data/ramayana/ours.json`.
  - The **Ṛgveda**'s is Griffith's, proofread against scans of his book: corrections go in
    `data/rigveda/en-mends.json`, and where his lines begin in `en-lines.json`; `import-rigveda-en.mjs`
    writes `en.json`.
  - `data/ours.json` has Claude's lines for verses that a translation lacks. The pages and
    Attributions say which they are.
- **Anvaya**: `data/<text>/anvaya/<part>.txt`, for the Gītā and the Kāma Sūtra. The build stops if a
  word is not in its verse or part of a verse has no word, so after mending a text bring its anvaya into
  line. `divide()` in `divide.mjs` sets the words of a transliteration apart by it, for a text whose
  source runs them together.
- **Notes**: `data/gita/notes.json`. The build stops if the words a note is about are no longer in the
  Sanskrit or the English: change the note with the text.
- `data/titles.json`: a title for every chapter. `data/frontispieces.json`: the picture each
  book opens on, CC0 from museums. `data/library.json`: where each book stands or lies in the pictures
  of the bookcase, and its empty place when it is out, written by `tools/library/`.
- `data/people.json`, `trees.json`, `works.json`, `lives.json`: the people. `_about` in each file
  explains its fields.
- The **Kāma Sūtra** leaves some verses without an anvaya (`noAnvaya` in the catalogue), and fifteen
  without English, by choice: `noAnvayaWhy` says why, and so do its pages. Keep it so.

## The English

Translations by others are shown as they were printed, but for misprints and the names: one form
for each name throughout the library, with its accents (Himālaya, Hanumān, Durvāsas, Savitṛ).
In what is made for the site, and in the Rāmāyaṇa's English:

- British spelling. Speech in “double” marks, what is quoted within it in ‘single’ ones; a speech is
  brought in by “Śuka said:” on a line of its own where the Sanskrit does so.
- Small letters for the kinds of beings (rākṣasa, gandharva, brahmin); Brāhmaṇa only for the texts.
- A text's parts are books, chapters and verses in English, whatever its own words for them, which
  stand on the Sanskrit side.
- The build makes quotation marks curly, dashes close (—) and three stops an ellipsis (`curly` in
  `reader.mjs`), so the data need not.
- What Claude made is labelled as Claude's, an AI model's, and as not checked by a scholar, wherever
  it is shown. Style guides for the English, the anvaya and the notes are in `tools/translation/`.

## Sources and accuracy

- `attributions.html` says where everything comes from and on what terms, and `SOURCES.md` what
  was done to each source, what was looked for and not used, and why. Keep both up to date.
- Every person in the trees needs a source, written `MBh 1.95` (Mahābhārata, Ganguli's book and
  section), `VR 1.70` (Rāmāyaṇa, book and chapter as they are here, and linked) or `BhP 10.3`
  (Bhāgavata, book and chapter). Add a family line only from a text you have read. Where texts
  disagree, follow one, cite it, and say in the note what the other says; where they do not agree on a
  stretch of generations, use a `gap`.
- Notes are short and say only what the source says.
- A picture must be freely licensed. It is kept as WebP with its size given, credited where it is
  shown or in Attributions.

## Pictures and letters

- **A new book needs a place in the bookcase**, which is a 3D scene rendered to pictures:
  `tools/library/README.md` says how, and the build stops while the book is not in them. It needs a
  picture to open on too, in `data/frontispieces.json`.
- `fonts/` is Tiro, cut down to the letters that the pages use: make it again
  (`tools/fonts/README.md`) when a text brings new ones.

## Tests

`tools/tests/<name>.test.cjs`, one suite for each part of the site, run three at a time by
`run.cjs`: `shelf`, `book`, `leaf`, `pages` (every kind of page at every width), `readers` (all the
books), `gita`, `search`, `people`, `trees`, `timer`. They run against the working tree, or against
the live site with `BASE=https://vimal.my`. Run the suites a change touches before publishing it, and
when the site should behave differently, change the test in the same commit.

## Publishing

As for the rest of vimal.my: see Publishing in the repository's root CLAUDE.md. CI runs this
site's build check, its link check, fragments included, and the browser tests (non-blocking for
now, but read a red run).

`AGENTS.md` is this file for other coding agents. The build writes it from this one.
