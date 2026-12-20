# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

Vaṃśa: the works and family trees of Hinduism, by Vimal Vivegananda. It is a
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
comments. A new page must be added to `PAGES` in `scripts/build.mjs`.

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
- `scripts/build.mjs`: the only tooling. Validates the data (unknown ids, two
  fathers or mothers for anyone, people in no tree, missing sources), works out
  everyone's parents, spouses and children from the trees, and writes the trees,
  the catalogue and the who's who into the pages between `<!-- trees -->`,
  `<!-- works -->` and `<!-- people -->` markers. It also stamps the
  `seo`, `header` and `footer` blocks on every page.
- `site.css`: tokens (the blue and gold of bhagavad-gita.org), the starfield,
  and every component. On screens up to 640px the trees become indented
  outlines instead of wide charts.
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
