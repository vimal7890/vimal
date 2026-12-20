# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

Vaṃśa: the corpus and family trees of Hinduism, by Vimal Vivegananda. It is a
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
```

Run the build after any change to `data/` or to anything between marker
comments. A new page must be added to `PAGES` in `scripts/build.mjs`. The menu
reads Corpus, Bhagavad Gītā, Family Trees, Directory, Kali Yuga Tracker,
Attributions; the footer is one link, Attributions, and the Kali Yuga Tracker
has no footer at all.

The Gītā's data is made once, by hand, from downloaded sources:

```bash
node vamsha/scripts/import-gita.mjs SOURCE_DIR   # writes vamsha/data/gita/*.json; see the comment at its top
```

## Publishing

As for the rest of vimal.my: see Publishing in the repository's root
CLAUDE.md. CI runs this site's build check and its link check, fragments
included.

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
  `seo`, `header` and `footer` blocks on every page, and writes the Gītā reader.
- `gita/` (generated, do not edit): the Bhagavad Gītā reader, written by
  `scripts/gita.mjs` from `data/gita/*.json`: `gita/index.html`, a page per
  chapter (`gita/<c>/index.html`, with the LibriVox reading of Arnold's
  translation) and a page per verse (`gita/<c>/<v>.html`). Each verse page has
  "Choose what to show" (the verse, the transliteration, Besant's translation,
  six Sanskrit commentaries), remembered by `gita.js`; CSS hides what is
  unticked, and what is ticked follows one another down the page, full width.
  Verse numbers are Besant's (701 verses: he counts the extra verse at the
  start of chapter 13).
- `data/gita/`: made by `scripts/import-gita.mjs` from Besant's translation on
  Wikisource (public domain) and GRETIL's commentaries (CC BY-NC-SA 4.0), kept
  in IAST; `scripts/translit.mjs` turns them into Devanagari. The import matches
  each commentary passage to Besant's verse by its words, and stops on anything
  it cannot place. `audio.json` lists the LibriVox chapters and readers.
- `attributions.html`: where everything comes from and on what terms, and what
  was left out and why. Keep it up to date with any new source. Because the
  commentaries are CC BY-NC-SA, the site must stay non-commercial, and the
  pages that show them carry their licence line.
- `people.html`: the directory. Its search matches names with or without
  accents, in the usual English spelling (Krishna, Shiva) and, when nothing
  matches, one letter off. Each name links to the person's own page.
- `people/<id>.html` (generated, do not edit): a page for every person, from
  `data/people.json` and the trees: the note, an infobox (Sanskrit, other names,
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
  also shows results as you type. A number (2.47) finds its verse.
- `site.css`: tokens (the blue and gold of bhagavad-gita.org), the starfield,
  and every component. On screens up to 640px the trees become indented
  outlines instead of wide charts. Controls share one look: fields are an
  underline (`.field`, `.with-glass` for a search field), and buttons and
  button-like links (pagers, letters, contents, the trees' index) are plain
  gold words with no outline; boxes are kept for content only.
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
