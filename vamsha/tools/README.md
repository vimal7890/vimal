# Tools

What made the site's own translations, its transcription, its pictures, its letters and its one
sound, and what tests it. Nothing here is part of a page, and the build does not use it.

## translation/

The English made for the site by Claude (the six commentaries on the Gītā) followed these guides:

- `STYLE-sankara.md`, `STYLE-commentaries.md` (the other five commentators; its rule 12 says what was
  done with doubtful Sanskrit).
- `PROMPT-commentaries.txt`: what each translator was asked; `__KEY__` and the like
  stand for the commentary and the passages, `WORK` for a working folder.

- `STYLE-notes.md`: how the "Notes on the text" are written; `notes-check.mjs` checks a
  draft of them, and with `--show` prints any passage's Sanskrit beside its English.

- `STYLE-anvaya.md` and `PROMPT-anvaya.txt`: how the anvaya (word by word) is written, and how the work is
  shared out; `anvaya.mjs` prints a part's verses (`show`), with their anvaya (`read`), checks its file (`check`),
  puts lines right (`mend`) and says what is made (`status`); with `pada.mjs` it holds the Ṛgveda's against
  the padapāṭha (`pada`).

- `not-direct.tsv`: the verses whose English was found not to be direct on 27 December 2026, in every book, with
  what is wrong in each (`english-plan.md` has the figures). `shifted` marks words that stand a verse early or late.

To translate or redo a part of a commentary, from the repository root:

```bash
node vamsha/tools/translation/input.mjs ramanuja 3 > WORK/in.json
node vamsha/tools/translation/check.mjs WORK/in.json WORK/out         # after writing WORK/out/<key>.json
node vamsha/scripts/merge-commentary-en.mjs ramanuja WORK/out
```

## sankara-18/

The evidence for Śaṅkara on Gītā chapter 18, which GRETIL lacks: `transcription/`
(the printed pages, character for character), `GUIDE.md` (how it was done and what
the marks mean), `corrections.json` (evident misprints), `assemble.mjs`, which
rebuilds the text and says whether `data/gita/sankara-18.json` still matches it
(`--write` updates it), `leaf.sh` (fetches a page image) and `omissions.py` (looks
for skipped lines, against the scan's own OCR). To mend a reading, look at the page
image first, change the transcription or `corrections.json`, then run
`assemble.mjs --write` and the build.

## lost-lines.py

Prints the lines of GRETIL's files that are nowhere in the data made from them. Run it after
an import; its first lines say how.

## library/

The bookcase on the home page, as a 3D scene, and what turns it into pictures. Its own
`README.md` says how, and how long it takes.

## fonts/

Makes the four font files of the site out of Tiro. See its `README.md`.

## sound/

`pages.py` makes `library/pages.mp3`, the sound of a leaf turning, out of six recordings of
real ones. Its first lines say how.

## tests/

Browser tests, run against the working tree:

```bash
node vamsha/tools/tests/run.cjs              # all of them, under two minutes
node vamsha/tools/tests/run.cjs gita search  # only these
```

They need Playwright and its Chromium (`npm install --no-save playwright`, then
`npx playwright install chromium`); the site needs neither. `VERBOSE=1` lists the
checks that passed; `BASE=https://vimal.my` tests the live site. The suites are
`shelf` (the bookcase), `book` (how a chapter is set and read, with and without scripts),
`leaf` (how a page turns), `pages` (every kind of page at every width), `readers` (all the
books, one by one), `gita`, `search`, `people`, `trees` and `timer` (that the Kali Yuga timer is gone). They block every other host.
