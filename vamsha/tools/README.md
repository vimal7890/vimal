# Tools

What made the site's own translations and its transcription, and what tests the
site. Nothing here is part of a page, and the build does not use it.

## translation/

The English made for the site by Claude (the Bhāgavata, and the six Gītā
commentaries) followed these guides:

- `STYLE-bhagavata.md`, `STYLE-sankara.md`, `STYLE-commentaries.md` (the other five
  commentators; its rule 12 says what was done with doubtful Sanskrit).
- `PROMPT-commentaries.txt`: what each translator was asked; `__KEY__` and the like
  stand for the commentary and the passages, `WORK` for a working folder.

- `STYLE-notes.md`: how the "Notes on the text" are written; `notes-check.mjs` checks a
  draft of them, and with `--show` prints any passage's Sanskrit beside its English.

- `STYLE-anvaya.md` and `PROMPT-anvaya.txt`: how the anvaya (word by word) is written;
  `anvaya.mjs` prints a part's verses (`show`), checks its file (`check`) and says what
  is made (`status`).

To translate or redo a part, from the repository root:

```bash
node vamsha/tools/translation/input.mjs ramanuja 3 > WORK/in.json     # or: bhagavata 7.1-7.5
node vamsha/tools/translation/check.mjs WORK/in.json WORK/out         # after writing WORK/out/<key>.json
node vamsha/scripts/merge-commentary-en.mjs ramanuja WORK/out         # or: merge-bhagavata-en.mjs WORK/out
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

## tests/

Browser tests, run against the working tree:

```bash
node vamsha/tools/tests/run.cjs              # all of them, about a minute
node vamsha/tools/tests/run.cjs gita search  # only these
```

They need Playwright and its Chromium (`npm install --no-save playwright`, then
`npx playwright install chromium`); the site needs neither. `VERBOSE=1` lists the
checks that passed; `BASE=https://vimal.my` tests the live site. The suites are
`bhagavata`, `gita`, `upanisad`, `rigveda`, `epics` (the Rāmāyaṇa and Harivaṃśa), `texts`, `people`, `trees` (and the directory), `search`, `timer` and
`chant` (the Kali Yuga Tracker). They block every other host, so nothing depends on
the font's CDN or the Internet Archive.
