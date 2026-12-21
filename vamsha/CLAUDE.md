# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

Indology 101: the corpus and family trees of Hinduism, by Vimal Vivegananda. It is a
site of its own inside the vimal.my repository (vimal7890/vimal), in the
`vamsha/` folder, and GitHub Pages serves it at https://vimal.my/vamsha/ with
the rest of vimal.my. It has its own build, styles, header and sitemap;
vimal.my's root build does not touch it. Plain HTML, CSS and JavaScript, no
framework and no npm dependencies. It began as the Kali Yuga timer on vimal.my;
the timer now lives here as one part, and vimal.my/kali-yuga-timer redirects
here.

## Commands

Run from the repository root:

```bash
node vamsha/scripts/build.mjs           # check the data, regenerate the generated blocks and vamsha/sitemap.xml
node vamsha/scripts/build.mjs --check   # exit 1 if the data is inconsistent or any page is out of date (CI)
python3 -m http.server 8123 --bind 127.0.0.1   # preview at /vamsha/ (the trees' details panel needs http, not file://)
node vamsha/tools/tests/run.cjs         # browser tests, about a minute (needs Playwright); name suites to run only those
```

Run the build after any change to `data/` or to anything between marker
comments. A new page must be added to `PAGES` in `scripts/build.mjs`. The menu
reads Corpus, All Texts, Family Trees, Directory, Kali Yuga, then the search
glass. The texts with a reader of their own hang under All Texts for a pointer or
the keyboard, and are the home page's cards; a new one is added to both, and to
`OWN` in `scripts/texts.mjs`. Pages
have no footer: Attributions is linked from the home page and the texts' credits.

One way to do each thing, so the text is what people see (Vimal, 21 December
2026). A page of text has one line above it (`readerBar` in `scripts/reader.mjs`):
the way up on the left, ending at the page's parent; the verse menu and "Choose
what to show", closed until pressed, on the right. The pages before and after are
linked once, where the text ends (beside the title on the Gītā's short verse
pages), and the arrow keys step too. Recordings are folded into one "Listen" line.
`reader.js` runs every reader.

The readers' data is made by hand, from downloaded sources:

```bash
node vamsha/scripts/import-gita.mjs SOURCE_DIR        # writes vamsha/data/gita/*.json; see the comment at its top
node vamsha/scripts/import-bhagavata.mjs SOURCE_DIR   # writes vamsha/data/bhagavata/text-NN.json from GRETIL
node vamsha/scripts/merge-bhagavata-en.mjs DIR        # adds checked English chapters (DIR/B.C.json) to data/bhagavata/en-NN.json
node vamsha/scripts/merge-commentary-en.mjs KEY DIR   # adds a Gītā commentary's checked English passages (DIR/C.F-T.json) to data/gita/KEY-en.json
node vamsha/tools/translation/anvaya.mjs check TEXT PART   # checks an anvaya file against its verses (`show` prints them, `status` says what is made)
node vamsha/tools/translation/notes-check.mjs FILE    # checks a draft of "Notes on the text" before it goes into data/*/notes.json
node vamsha/scripts/import-upanisad.mjs SOURCE_DIR    # writes vamsha/data/upanisad/<key>.json from GRETIL's nine files
node vamsha/scripts/merge-upanisad-en.mjs DIR         # adds checked English parts (DIR/KEY.PART.json) to data/upanisad/<key>-en.json
node vamsha/scripts/import-ramayana.mjs SOURCE_DIR   # writes vamsha/data/ramayana/text-N.json from GRETIL's Rāmāyaṇa
node vamsha/scripts/import-rigveda.mjs SOURCE_DIR    # writes vamsha/data/rigveda/text-N.json from GRETIL's Ṛgveda
node vamsha/scripts/import-rigveda-en.mjs SOURCE_DIR # writes vamsha/data/rigveda/en.json from VedaWeb's Griffith and en-mends.json
node vamsha/scripts/import-harivamsha.mjs SOURCE_DIR # writes vamsha/data/harivamsha/text-N.json from GRETIL
node vamsha/scripts/import-dhammapada.mjs PALI_DIR EN_DIR # writes vamsha/data/dhammapada/{text,en}.json from SuttaCentral
node vamsha/scripts/import-pali.mjs BILARA_DIR VRI_DIR [KEY…]     # writes vamsha/data/pali/<book>.json.gz (the canon) and <book>-c.json.gz (its commentary)
node vamsha/scripts/import-texts.mjs SOURCE_DIR [KEY…]     # writes vamsha/data/texts/<key>.json, one per work in catalogue.json, from GRETIL
```

## Adding a text

Standing instruction from Vimal: a request to add a text, or more of one, is a request
for **all** of its layers, wherever they can be had, without his naming them: the original
script, the transliteration, the anvaya (under the name its language uses), the English
translation, a recording, the text lit in time with it, the commentaries, and the
commentaries in English. Read `ADDING-A-TEXT.md` and follow it. `data/layers.json` records
what each reader has; the build stops for a new text with a layer missing and no reason
given. `node vamsha/scripts/layers.mjs` prints what is there and what is still to do.

## Publishing

As for the rest of vimal.my: see Publishing in the repository's root
CLAUDE.md. CI runs this site's build check and its link check, fragments
included, and the browser tests (non-blocking for now, but read a red run).
Run the suites a change touches before publishing it, and when a change means
the site should behave differently, change the test in the same commit.

## Layout

- `data/people.json`: everyone in the trees or linked from the works. Each has
  `en` (IAST), `sa` (Devanagari), optional `aka`, `g` (`f` for women, `n` for a
  pair or group), `kind` (`god`, `group`), `note`, and `src` (citations).
- `data/trees.json`: the six trees. Each has a `root` person and may have a
  `line` (the ancestors above it, shown folded). People hang from their parent
  through a union (`w`: the spouse's id, `~text` when unnamed, `null` when no
  mother is given; `k`: `niyoga` or `found`). `by` names a father who is not the
  person the child is drawn under; `before` marks a child born before the
  mother's marriage; `go` points to the tree where someone's own family is drawn.
  The `_about` key in the file explains every field.
- `data/works.json`: the catalogue, in sections and groups. `people` links a
  work to people by role.
- `scripts/build.mjs`: the build. Validates the data (unknown ids, two
  fathers or mothers for anyone, people in no tree, missing sources), works out
  everyone's parents, spouses and children from the trees, and writes the trees,
  the catalogue and the directory into the pages between `<!-- trees -->`,
  `<!-- works -->` and `<!-- people -->` markers. It also stamps the
  `seo` and `header` blocks on every page, and writes the readers.
- `gita/` (generated, do not edit): the Bhagavad Gītā reader, written by
  `scripts/gita.mjs` from `data/gita/*.json`: `gita/index.html`, a page per
  chapter (`gita/<c>/index.html`, with P R Iyer's chanting of the chapter,
  `data/gita/chant.json`, CC BY-NC-ND 4.0 and so streamed whole from the
  Internet Archive, and the LibriVox reading of Arnold's translation) and a
  page per verse (`gita/<c>/<v>.html`). Each verse page has
  "Choose what to show" (the verse, the transliteration, the anvaya, Besant's translation,
  six Sanskrit commentaries), remembered by `reader.js`; CSS hides what is
  unticked, and what is ticked follows one another down the page, full width.
  If a commentator has no passage on a verse (or no English there), that
  checkbox is disabled and greyed out, with "Not available for this verse" on
  hover, and `reader.js` keeps it out of the remembered choice.
  The commentaries in English (headed "Śaṅkara, in English" and so on) are a
  translation made for the site by Claude (an AI model), one file per
  commentary, `data/gita/<key>-en.json`, keyed chapter.from-to like
  `<key>.json` plus `intro`, one string per Sanskrit paragraph; each is added
  by `scripts/merge-commentary-en.mjs KEY DIR`, which refuses a passage whose
  paragraphs do not match the Sanskrit. A commentary appears in "Choose what
  to show" in English once its file exists.
  Verse numbers are Besant's (701 verses: he counts the extra verse at the
  start of chapter 13).
- `data/gita/`: made by `scripts/import-gita.mjs` from Besant's translation on
  Wikisource (public domain) and GRETIL's commentaries (CC BY-NC-SA 4.0), kept
  in IAST; `scripts/translit.mjs` turns them into Devanagari. The import matches
  each commentary passage to Besant's verse by its words, and stops on anything
  it cannot place. `VERSE_FIXES` there mends thirteen misprints in the
  Wikisource verses; other differences from GRETIL are Besant's readings and
  stay. `clean` there mends two encoding faults in the commentaries (Q for ṝ,
  a garbled “[Gītā”). `audio.json` lists the LibriVox chapters and readers.
- `bhagavata/` (generated, do not edit): the Bhāgavata Purāṇa reader, written
  by `scripts/bhagavata.mjs`: `bhagavata/index.html`, a page per book
  (`bhagavata/<b>/index.html`) and a page per chapter (`bhagavata/<b>/<c>.html`,
  335 of them). A chapter page has every verse, anchored `#v<n>` (`#v<n>-2` for
  a second verse GRETIL gives the same number), with the Sanskrit and its
  transliteration beside the English where there is room; "Choose what to show"
  and the verse menu are handled by `reader.js`, which remembers the choice. Each chapter streams Manda Kulkarni's chanting of it
  from the Internet Archive (CC BY-NC-ND 3.0, so the file is played whole, as
  published). A citation `BhP b.c` or `BhP b.c.v` anywhere in the data links to
  the chapter (and verse); the Kali Yuga Tracker's verse links to 12.2.33.
- `data/bhagavata/`: `text-NN.json` per book, made by
  `scripts/import-bhagavata.mjs` from GRETIL's text (CC BY-NC-SA 4.0, under
  revision there: the import mends only verses tagged with the wrong chapter,
  split verses, half-lines typed twice and a lost ṝ (pit-n for pitṝn), and
  notes skipped or repeated numbers on the chapter); `en-NN.json`, the English, made for the site by
  Claude (an AI model) verse by verse from that Sanskrit and labelled as such on
  every page, added chapter by chapter with `scripts/merge-bhagavata-en.mjs`,
  which refuses a chapter whose verses do not match the Sanskrit; `audio.json`,
  the recording's file for each chapter.
- `data/bhagavata/notes.json`, `data/gita/notes.json`: the "Notes on the
  text" under the English, one entry per doubtful place: the Sanskrit words,
  the reading the English follows or that it keeps to the letter, and why.
  `scripts/notes.mjs` gives the format and shows them (at the foot of a
  Bhāgavata chapter, with a small "note" link at the verse; under a Gītā
  commentary's English), and `notesIndex` lists the pages in
  `attributions.html#notes`. The build stops if a note's `sa` is not in the
  Sanskrit or its `en` not in the English, so after changing a translation
  or mending a text, bring its notes into line. Write them to
  `tools/translation/STYLE-notes.md`: nothing that cannot be checked.
- `data/<text>/anvaya/<part>.txt`: the anvaya, a verse's words in prose order
  with the sandhi undone, each with its meaning, made for the site by Claude (an
  AI model) and labelled as such; a block per verse, a line per word. The Gītā
  (a file per chapter), the Dhammapada (per vagga) and the nine Upaniṣads
  (`<key>-<part>`) have it. The Bhāgavata (`<book>.<chapter>`) is getting it book
  by book, each published when it is whole: `data/layers.json` says how far it is, and
  the next book is made and added there, in Attributions and in the test. The other
  texts have none yet. `scripts/anvaya.mjs` reads, checks and shows it, and
  `scripts/anvaya-texts.mjs` lists the texts and their verses. The build stops
  if a word is not in its verse or part of a verse has no word, so after mending
  a text, bring its anvaya into line. Write it to
  `tools/translation/STYLE-anvaya.md`; to give it to another text, add the text
  to `anvaya-texts.mjs` and show it in its reader as `upanisad.mjs` does.
- `ramayana/` (generated, do not edit): the Rāmāyaṇa reader, written by
  `scripts/ramayana.mjs`: `ramayana/index.html`, a page per kāṇḍa
  (`ramayana/<k>/index.html`) and a page per sarga (`ramayana/<k>/<s>.html`,
  606 of them). A sarga page has every verse, anchored `#v<n>`, in Sanskrit
  and transliteration; "Choose what to show" and the verse menu
  are handled by `reader.js`, which remembers the choice under its own
  key. The numbering is the Baroda critical edition's, which differs in places
  from Griffith's (vulgate) numbering used by the family-tree citations. No
  English translation or recording yet.
- `data/ramayana/`: `text-N.json` per kāṇḍa, made by
  `scripts/import-ramayana.mjs` from GRETIL's text (CC BY-NC-SA 4.0). The file
  is clean (7 kāṇḍas, 606 sargas, 18,761 verses), so no mends are needed; the
  import stops on a gap, a repeat or a wrong count.
- `rigveda/` (generated, do not edit): the Ṛgveda-Saṃhitā, with an index,
  one page per maṇḍala and one per sūkta. Every verse is shown in Devanagari
  and transliteration with udātta and anudātta accents retained; the verse
  menu and arrow-key navigation are handled by `reader.js`,
  which remembers the display choice under its own key. The English is
  Griffith's (1896-97).
- `data/rigveda/`: `text-N.json` per maṇḍala, made by
  `scripts/import-rigveda.mjs` from GRETIL's Ṛgveda-Saṃhitā (CC BY-NC-SA 4.0).
  The import preserves the source's accent marks and stops on a gap, repeat,
  unexpected order or a changed maṇḍala, sūkta or verse count; no mends are
  needed. `en.json`, Griffith's English, is made by
  `scripts/import-rigveda-en.mjs` from VedaWeb's transcription (CC BY-NC-SA
  4.0) and never edited by hand: `en-mends.json` holds every correction of
  its slips and the eleven verses translated for the site.
- `harivamsha/` (generated, do not edit): the Harivaṃśa, with an index and
  one page per chapter, in Sanskrit in IAST and Devanagari. Its 118 chapters,
  6,072 numbered verses and star passages follow GRETIL's Poona critical
  edition numbering; chapter/verse references such as `HV 1.1` go straight
  to the verse from search. The English translation has not been made yet;
  M. N. Dutt's 1897 translation is linked, not reproduced, in Attributions.
- `data/harivamsha/`: chapter JSON made by `scripts/import-harivamsha.mjs`
  from GRETIL's `sa_harivaMza.xml` (CC BY-NC-SA 4.0). The importer validates
  order and counts and corrects seven reference slips only; it preserves the
  65.28 numbering gap, unusual source IDs and split star-passage order.
  GRETIL's unresolved copyright notice and the exact corrections are in
  `attributions.html`.
- `dhammapada/` (generated, do not edit): the Dhammapada, with an index and
  one page per vagga, all 423 Pāli verses in IAST and Devanagari. Its source
  numbering is retained; search references such as `Dhp 143` go straight to
  the verse. The English under each verse is Bhikkhu Sujato's (CC0). It has no
  recording.
- `data/dhammapada/text.json`: made by `scripts/import-dhammapada.mjs` from
  SuttaCentral's Pāli root text in the `ms` edition. The importer validates 26
  vagga headings and boundaries, contiguous source segments, and all 423 verse
  numbers; it omits story headings and the identical duplicate of verse 416,
  while retaining the colophons, source recitation marker and final unnumbered
  uddāna separately. SuttaCentral states that original Pāli texts are public
  domain; the pinned source and import decisions are in Attributions.
  `en.json`, from the same repository, is Sujato's translation, segment by
  segment on the Pāli.
- `pali/` (generated, do not edit): the Pāli Canon, all 36 books, written by
  `scripts/pali.mjs`: `pali/index.html` (the three baskets), and for each book
  `pali/<book>/index.html`, a page per discourse,
  rule, story or section (`mn/mn10.html`), its commentary (`mn/mn10-c.html`)
  and the commentator's preface (`intro.html`). The Dhammapada's text stays in
  `dhammapada/`; `pali/dhp/` holds only its commentary. Each passage has the
  Pāli beside the English where there is one; `reader.js` runs the page as
  elsewhere, and `pali.js` makes the Devanagari in the browser and opens a passage's commentary under it. The English is
  Bhikkhu Sujato's, Bhikkhu Brahmali's, John Kelly's and Kovilo Bhikkhu's
  (CC0); the commentaries are in Pāli only. Search takes `mn 10`, `sn 56.11`,
  `an 1.5` and `bu vb pj 1`.
- `data/pali/`: `catalogue.json` (the baskets and books, what the pages say
  about each, and how its commentary is found) is edited by hand;
  `<book>.json.gz` and `<book>-c.json.gz` are made by `scripts/import-pali.mjs`
  from SuttaCentral's bilara-data and the Vipassana Research Institute's files
  (non-commercial use, with credit), which gives their format and explains how
  a passage of commentary is matched to the text. `DEBUG=1` lists what was
  placed with a neighbour. `pali-canon-plan.md` says what is still missing.
- `upanisad/` (generated, do not edit): the Upaniṣads reader, written by
  `scripts/upanisad.mjs`: `upanisad/index.html` and, for each of the nine
  Upaniṣads, `upanisad/<key>/index.html`, which is the reading page for one in
  a single part (Īśa, Māṇḍūkya) and a contents page for the others, whose parts
  (vallī, praśna, adhyāya, prapāṭhaka) are `upanisad/<key>/<n>.html`. A part
  page is laid out like a Bhāgavata chapter, every passage anchored by its
  number within the part (`#v3`, or `#v8-7` for khaṇḍa 8, passage 7, with a
  heading where a khaṇḍa, brāhmaṇa or anuvāka begins), and refs written as the
  Upaniṣads are cited (Kaṭha 1.2.3, Chāndogya 6.8.7). "Choose what to show"
  adds Śaṅkara's Sanskrit commentary under each passage, off at first;
  `reader.js` remembers the choice and fills the passage menu. The Kena, Muṇḍaka,
  Kauṣītaki and Maitrī are not here: no text with a licence that allows it.
- `data/upanisad/`: `<key>.json` per Upaniṣad, made by
  `scripts/import-upanisad.mjs` from GRETIL (CC BY-NC-SA 4.0; the comment at
  its top lists what it mends), each part with its passages (`l`, lines in
  IAST; `bh`, Śaṅkara's commentary, one string per paragraph) and, where
  GRETIL has one, his introduction (`intro`); `<key>-en.json`, the English,
  made for the site by Claude (an AI model) passage by passage and labelled
  as such, added with `scripts/merge-upanisad-en.mjs`, which refuses a part
  whose passages do not match the Sanskrit.
- `texts/` (generated, do not edit): every other text, 81 works in one shared
  reader written by `scripts/texts.mjs`: `texts/index.html` is All Texts (it
  also lists the readers above, from `OWN` in that script);
  `texts/<key>/index.html` is a work's contents, or the work itself when it has
  one chapter; `texts/<key>/<id>.html` is a chapter (`12.html`, or `1-2.html`
  for book 1, chapter 2), every verse anchored `#v<n>` (`#v12-1` for 12.1,
  `#v12-2` too for a second verse 12, `#u1` for one without a number).
  `reader.js` fills the verse menu from the page itself. The contents page and All Texts say how much
  of a work is in English.
- `data/texts/`: `catalogue.json`, each work's names, shelf, source file, how
  its lines are marked and which clean-up it needs (`scripts/import-texts.mjs`
  explains the fields), and what the pages say about it (`about`, `edition`,
  `partial`, `terms`, `mends`); `<key>.json`, the Sanskrit in IAST, made by the
  import and never edited by hand: a slip in one file is mended by a `fix` pair
  in the catalogue, which the import insists on finding. To add a work, add it
  to the catalogue, run the import for its key with `REPORT=file` to see what
  was left out, and read some of it against the source. English goes in
  `en/<key>.json`, `{"chapters": {"<chapter id>": {"<verse id>": "text"}}}`,
  with `english` ({by, from, url, terms, notes}) in the catalogue if it is not the
  site's own translation; `english-plan.md` says which translations can be used for
  which works, and what must be made; the anvaya
  in `anvaya/<key>/<chapter id>.txt`. A work added to the catalogue also needs its entry
  in `data/layers.json`, with every layer (see "Adding a text"). Every work's
  file, typist and terms are listed in Attributions by the build.
- `attributions.html`: where everything comes from and on what terms, and what
  was left out and why. Keep it up to date with any new source. Because the
  commentaries are CC BY-NC-SA, the site must stay non-commercial, and the
  pages that show them carry their licence line.
- `people.html`: the directory. Its search matches names with or without
  accents, in the usual English spelling (Krishna, Shiva) and, when nothing
  matches, one letter off. It lists names and notes only: each name links to the
  person's own page, which has the family and sources. The entries carry those too,
  hidden, because the trees' panel borrows them.
- `people/<id>.html` (generated, do not edit): a page for every person, from
  `data/people.json` and the trees: the note, an infobox (picture,
  parents, marriages, children, brothers and sisters, teachers, pupils, abode,
  trees), works and sources, and A to Z paging. Every link to a person (trees,
  directory, works, search) goes there; in the trees a click still opens the
  panel, whose last link opens the page.
- `data/lives.json` (optional, keyed by person id): what a page adds beyond
  the directory. `image` {file, w, h, alt, title, artist, date, licence,
  source}: only a freely licensed picture, kept in `people-images/` as WebP,
  credited on the page and in attributions.html. `abode` [{place, src}] and
  `life` [{text, src}]: each claim cited like `src` in people.json, and only
  what the cited chapter says.
- `search.js`, `search.json` (generated) and `search.html`: search. The menu
  ends in a magnifying glass (top right on phones) that opens the search
  panel, a native `<dialog>` with results as you type; `/` and Ctrl+K open it
  too, and without the script the glass is a link to `search.html`, which
  also shows results as you type. A number (2.47) finds its verse,
  `ramayana 1.1.1` finds a verse of the Rāmāyaṇa, `HV 1.1` finds a verse
  of the Harivaṃśa, `Dhp 143` finds a verse of the Dhammapada, and any other
  text answers to its name (`manusmriti 8.20`, `yoga sutra 1.2`).
- `tools/`: not part of any page (`tools/README.md` explains each).
  `tools/translation/`: the style guides the English and the notes were made to, `input.mjs`
  (a translator's input from the site's Sanskrit) and `check.mjs` (checks the
  result before a merge script takes it). `tools/sankara-18/`: the
  transcription behind Śaṅkara's chapter 18; `assemble.mjs` rebuilds it and
  fails if `data/gita/sankara-18.json` differs, so mend a reading in the
  transcription or `corrections.json`, never in the data. `tools/tests/`: the
  browser tests, one `<name>.test.cjs` per part of the site, on `lib.cjs`.
- `site.css`: tokens (plain black on white, gold borders on the boxes),
  and every component. On screens up to 640px the trees become indented
  outlines instead of wide charts. Controls share one look: fields are an
  underline (`.field`, `.with-glass` for a search field), and buttons and
  button-like links (pagers, letters, contents, the trees' index) are plain
  words with no outline; boxes are kept for content only.
- `trees.js`: zoom, the details panel (it borrows entries from people.html),
  the name finder, and lighting up a person linked to by `#t-`, `#c-` or `#l-`.
- `kali-yuga.html`: the timer, with its own inline styles and script; see the
  comments in it. Its language switcher (English, Sanskrit, Tamil) uses each
  language's own numerals.
- `assets/audio/`: the timer page's verse (Bhāgavata Purāṇa 12.2.33), chanted
  by Jaya Ramamurthy and cut from a recording of the whole chapter, with
  `CREDITS.txt` (source, where it was cut, checksum). The uploader marked the
  recording public domain, which could not be confirmed: keep the credit line
  on the page, and if a rights holder objects, take the clip down
  (`CREDITS.txt` names the licensed fallbacks and their terms).

## Sources and accuracy

- Every person needs at least one source, written `MBh 1.95` (Mahābhārata,
  Ganguli's book and section), `VR 1.70` (Rāmāyaṇa, Griffith's book and canto)
  or `BhP 10.3` (Bhāgavata Purāṇa). `SOURCES` in the build explains each.
- Add a family line only from a text you have read, and cite the chapter. Where
  texts disagree, follow one, cite it, and say in the note what the other says
  (see Śrutakarman). Where the texts do not agree on a stretch of generations,
  use a `gap` entry rather than choosing.
- Notes are short and say only what the source says.
