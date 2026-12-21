# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## What this is

Vimal Vivegananda's personal portfolio site, served by GitHub Pages at
https://vimal.my (CNAME). Plain HTML, CSS and JavaScript — no framework, no
bundler, no npm dependencies. Every page is a self-contained HTML file at the
repository root.

## Commands

```bash
node scripts/build.mjs           # stamp the shared menu + SEO head block into every page, regenerate sitemap.xml
node scripts/build.mjs --check   # exit 1 if any page or sitemap.xml is out of date (runs in CI)
node vamsha/scripts/build.mjs [--check]   # the same for Vaṃśa, which has a build of its own
python3 -m http.server 8123 --bind 127.0.0.1   # local preview (also .claude/launch.json "site")
```

Run the build after adding or renaming a page or editing anything between the
marker comments. New pages must be added to `PAGES` in `scripts/build.mjs`
(description, og:type, optional Article JSON-LD and `published` date, optional
`themeColor` for a page with a palette of its own, and `standalone: true` for a
project that is a site of its own and takes no shared header) or the build
fails.

## Publishing

Standing instruction from Vimal, 19 December 2026: when he asks for a change,
publish it as soon as it is finished and checked, without asking first, unless
his message says not to. His words were "just push it automatically upon
completion"; reading "push it" as "get it live on vimal.my" is the agent's,
from the session in which he said it.

Publishing means: commit, push the working branch, open a pull request into
`main`, merge it once the checks pass, and confirm the Pages deploy (GitHub
Pages serves `main` at vimal.my). A red check is fixed first, not merged past.
This covers what he asked for in that message; anything beyond it still waits
for him.

## Layout

- `index.html` — homepage; this *is* the About Me page (shared header + the bio)
- `work.html` — the My Work page, in two headed groups: Professional
  (journalism and the UCL reports), then Personal (own projects)
- `polio.html`, `mapping-the-papacy.html`, `song-archive.html` — project pages
  (song-archive also carries the current Song of the Month pick)
- `courant.html` — the Nieuw-Amsterdamsche Courant: an imagined daily bulletin
  from New Amsterdam in 1658, laid out as a broadsheet. A site of its own:
  `standalone` in `PAGES`, so it has no shared header, the whole page is the
  paper, and its My Work card opens it in a new tab; one credit line at the
  foot links back. Dutch by default with an English switch; its styles and its
  own paper-and-ink tokens are inline in the page
- `vamsha/` — Vaṃśa, the corpus and family trees of Hinduism, with the
  Bhāgavata Purāṇa reader (`vamsha/bhagavata/`, generated: GRETIL's Sanskrit,
  an English translation made for the site by Claude and labelled as such, and
  each chapter chanted), the
  Bhagavad Gītā reader (`vamsha/gita/`, generated: every verse with Besant's
  translation and six Sanskrit commentaries under CC BY-NC-SA 4.0, so the site
  stays non-commercial), the Harivaṃśa reader (`vamsha/harivamsha/`, generated:
  118 chapters and 6,072 numbered verses from GRETIL's Poona critical edition,
  with star passages, in Sanskrit in IAST and Devanagari), the Dhammapada reader
  (`vamsha/dhammapada/`, generated: all 423 Pāli verses in 26 vaggas, in IAST
  and Devanagari), the Pāli Canon (`vamsha/pali/`, generated: all 36 books of
  the Tipiṭaka from SuttaCentral, in English too for the discourses and the
  Vinaya, with the Pāli commentaries; what is missing is in
  `vamsha/pali-canon-plan.md`), the Rāmāyaṇa reader
  (`vamsha/ramayana/`, generated:
  all seven kāṇḍas, 606 sargas and 18,761 verses from GRETIL's critical
  edition, in Sanskrit and transliteration; the English translation is to
  follow), the Upaniṣads reader (`vamsha/upanisad/`, generated:
  nine Upaniṣads from GRETIL with Śaṅkara's commentary and an English
  translation made for the site by Claude), All Texts (`vamsha/texts/`,
  generated: 81 other works from GRETIL in one shared reader, among them
  sixteen Purāṇa texts, the law-books, the sūtras of the six schools, Tantras,
  hymns, the court poems, the Arthaśāstra and the Kāma Sūtra; Sanskrit and
  transliteration, four works in English so far, the rest planned in
  `vamsha/english-plan.md`), the Ṛgveda reader
  (`vamsha/rigveda/`, generated: all 10,552 verses in Sanskrit with Vedic
  accents and transliteration from GRETIL, and in Griffith's English), and the Kali Yuga Tracker (`vamsha/kali-yuga.html`,
  its verse chanted word by word). A site of its own, served at /vamsha/: it
  has its own build (`node vamsha/scripts/build.mjs`, which reads
  `vamsha/data/*.json`), styles, header and sitemap, and the root build does
  not touch it (it only stamps pages in the root). Its My Work card opens it in
  a new tab. See `vamsha/CLAUDE.md`, including the rights note on its audio
- `kali-yuga-timer.html` — only redirects old links to `vamsha/kali-yuga.html`
  (keeping `?lang=` and any fragment); `standalone` and `noindex` in `PAGES`
- `resume.html` — education, experience, selected projects, extra-curricular, and
  skills, languages and interests.
- `blog.html` — the Blog index: one `.post-list` row per post, newest first
  (title, summary, date, thumbnail); its styles are inline in the page
- `blog-*.html` — blog posts brought over from Substack (vimal0.substack.com),
  the author's wording untouched; wrapper is
  `<main class="container article post">`
- `report-*.html` — long-form reports; wrapper is `<div class="container article">`
- `404.html` — GitHub Pages not-found page (root-relative URLs only)
- `site.css` — the single shared stylesheet: Bagnard @font-face, design tokens
  (CSS custom properties with dark-mode values swapped once), reset, `.container`,
  the `.site-header` band (name + `.site-nav`, and `.social-links` on some pages),
  `.article` typography, the `.post` blog-post layout, `.data-table`, and the
  Song of the Month widget classes.
  Page-specific rules stay inline in each page.
- `scripts/build.mjs` — the only tooling. Stamps `<!-- header:start/end -->` —
  the name and the menu bar (in the style of aadi.net.in), first thing in `<body>`
  on every page that is not `standalone`, with the Substack / LinkedIn / Email /
  GitHub links on the homepage and the resume only (`WITH_SOCIALS`) — and
  `<!-- seo:start/end -->` (in `<head>`), and writes `sitemap.xml`. The name is
  the `<h1>` on the homepage and a plain `<p>` elsewhere (not a link); menu
  labels, hrefs and the social links all live in that script. A blog post lights up
  Blog in the menu, and a project or report My Work (`navParent`): that is the way
  back, so pages carry no back links.
- `world-map.svg` — minified world map fetched by `mapping-the-papacy.html`
- `report-images/*.webp`, `blog-images/*.webp` (each post photo at two widths
  for `srcset`, plus a 3:2 `-thumb` for the index), `courant-images/*.webp`
  (each engraving at two widths), `assets/og-card.png`, `favicon.svg`
- `assets/fonts/` — UnifrakturMaguntia (SIL OFL, licence alongside), self-hosted
  for the Courant masthead only

## Adding a text to Vaṃśa

When Vimal asks to add a text to the readers, he wants every layer of it (original script,
transliteration, anvaya, English, recording, following along, commentaries and those in
English) without having to list them. Follow `vamsha/ADDING-A-TEXT.md`; Vaṃśa's build
enforces it.

## Conventions

- Minimal, so the text is what people see (Vimal, 21 December 2026): one way to
  do each thing. Before adding a button or link, check that nothing on the page
  already goes there; a title that links needs no "View" link under it, and only
  links are underlined.
- Colours come from the tokens in `site.css` (`var(--ink)`, `var(--accent)`,
  `var(--card)`, …). Never duplicate a dark-mode rule that only re-colours;
  change the token instead.
- Keep pages dependency-free and fast: no new third-party scripts or fonts, images
  as `.webp` with explicit `width`/`height` and `loading="lazy"`.
- Canonical URLs are extensionless (`https://vimal.my/polio`); internal links use
  `page.html` (root-relative `/page.html` on 404.html).
- CI (`.github/workflows/site-quality.yml`): build freshness check (root and
  Vaṃśa), offline internal-link check (lychee; a link with no extension, like
  the menu's `/work`, is also tried with `.html`; Vaṃśa's `#fragment` links
  are checked too), non-blocking Lighthouse.

## Adding a blog post

Copy the newest `blog-*.html` and keep its order: `post-header` (title,
optional subtitle, date), `figure`, text, `post-footer`. The post title is the
`<h1>`, so headings in the text start at `<h2>`. Put the photo in
`blog-images/` at 728px and 1456px wide (or at its original width if that is
narrower than 1456px — never upscale) plus a 360×240 `-thumb`, add a row at
the top of the list in `blog.html` and an entry in `PAGES` (`article: true`,
`published`), then run the build.

## Adding a Courant story

`courant.html` shows one edition: a lead story, the price list, two council
cards, the Brief Tidings and an out-of-character reader's guide. For a new day:

1. In `.edition-line`, raise `No.` by one and set the date (same day and month
   as today, year 1658) in both languages.
2. Replace everything between `<!-- story:start -->` and `<!-- story:end -->`
   with the new lead. Move the old lead down into Brief Tidings as a `.card`
   (kicker, headline, first paragraph) and drop the oldest card there.
3. Every piece of text is in the page twice: once with `class="nl" lang="nl"`,
   once with `class="en" lang="en"`. The switch is two radio buttons and a
   `:has()` rule, so it needs no script; the small script only remembers the
   choice (`?lang=en` links straight to English). Keep the two in step.
4. In-character Dutch uses a light 17th-century spelling, kept consistent:
   `ae` for aa (straet, jaer), `uy` for ui (huys, uyt), `ey` for ei (zeyl),
   `ck` and `gh` at word ends (oock, dagh), `-dt` (stadt, landt), `-sch`
   (Amsterdamsche), `ende` for en. The reader's guide at the foot is in
   today's Dutch.
5. The news is invented, and the page says so under "About This Paper". Real
   people keep their real offices; anything presented as fact in the reader's
   guide must be true.

## Removed project

The Religious Leader Tracker (150+ denomination pages, `leaders.csv`, related
scripts and CI) was removed on 2026-09-02. Everything is archived in
`religious-tracker-archive-2026-09-02.zip` (outside the repo) and in git history
up to commit `9b54be0`.
