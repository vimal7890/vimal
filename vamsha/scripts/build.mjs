#!/usr/bin/env node
/**
 * Site build. Everything but the pages in PAGES is generated:
 *
 *   the books        each work of the readers (rigveda.mjs, texts.mjs …), made into pages by
 *                    reader.mjs and into a book by book.mjs, and texts/index.html, the list of them
 *   the people       people/<id>.html and who.json, by people.mjs
 *   search.json and sitemap.xml
 *
 * and in the pages of PAGES what stands between marker comments:
 *
 *   <!-- seo:start/end -->      every page: description, canonical, Open Graph
 *   <!-- header:start/end -->   every page: the name, the menu and the search
 *   <!-- shelf, library -->     index.html: the bookcase
 *   <!-- trees:start/end -->    family-trees.html: every tree
 *   <!-- books, pictures -->    attributions.html
 *
 *   node scripts/build.mjs          # write the pages
 *   node scripts/build.mjs --check  # exit 1 if anything is out of date or the data is inconsistent (CI)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bhagavata } from "./bhagavata.mjs";
import { asBooks, BOOKS, LIBRARY, SHELF, shelves } from "./book.mjs";
import { booksCredits, picturesCredits } from "./credits.mjs";
import { gita, gitaRows, gitaVerses } from "./gita.mjs";
import { harivamsha } from "./harivamsha.mjs";
import { checkLayers } from "./layers.mjs";
import { bhagavataNotes, checkNotes, gitaNotes } from "./notes.mjs";
import { strange } from "./translit.mjs";
import { peopleCount, peopleErrors, peopleRows, treeRows, personPages, treesHTML, whoJSON } from "./people.mjs";
import { ramayana } from "./ramayana.mjs";
import { esc, inEnglish, num, workPages, workRow } from "./reader.mjs";
import { rigveda } from "./rigveda.mjs";
import { allTexts, booksList, texts } from "./texts.mjs";
import { upanisads } from "./upanisad.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkMode = process.argv.includes("--check");

/* ---- Site ------------------------------------------------------------------ */

const SITE_NAME = "Indic Library";
// Where the site is served. GitHub Pages serves page.html at /page as well.
const SITE_URL = "https://vimal.my/vamsha";
const THEME = "#2a170c"; // the wood of the bar at the top of every page (--wood in site.css)

/* The pages written by hand, and what a search engine is told of them (`noindex`: to leave it out). */
const PAGES = {
    "index.html": {
        title: SITE_NAME,
        description: `The scriptures and classics of Hinduism as ${BOOKS.length} books on one bookcase, each in Sanskrit with an English translation beside it.`,
    },
    "family-trees.html": {
        title: "Family Trees",
        description: "Family trees from the Mahābhārata and the Rāmāyaṇa: the Kurus and the Pāṇḍavas, Kṛṣṇa’s Yādavas, Rāma’s Ikṣvākus, Sītā’s kings of Videha, and Vyāsa’s line, each with its sources.",
    },
    "kali-yuga.html": {
        title: "Kali Yuga",
        description: "The time left in the Kali Yuga, the present age of the world, which by tradition began when Kṛṣṇa left the earth in 3102 BCE.",
    },
    "search.html": {
        title: "Search",
        description: "Search the Indic Library: every book and chapter, every verse of the Bhagavad Gītā, and the people of the family trees.",
    },
    "attributions.html": {
        title: "Attributions",
        description: "Where everything in the Indic Library comes from: the texts, the translations and who made them, and the pictures.",
    },
    // where the site's own 404.html sends whoever asks for something under /vamsha/ that is not here
    "404.html": {
        title: "Not in the Library",
        description: "This page is not in the Indic Library.",
        noindex: true,
    },
};
const NAV = [["texts/index.html", "All Texts"], ["family-trees.html", "Family Trees"], ["kali-yuga.html", "Kali Yuga"]];
/* A page that was, and where it went. */
const MOVED = { "upanisad/index.html": ["texts/index.html", "All Texts"] };

const errors = [];
const fail = (m) => errors.push(m);

/* ---- What every page has ----------------------------------------------------- */

/** Canonical URLs are extensionless; a folder's index.html is the folder. */
const canonicalFor = (file) => `${SITE_URL}/${file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "")}`;
/** "../" once for each folder a page is in, so links work from gita/<c>/<v>.html too. */
const upFrom = (file) => "../".repeat(file.split("/").length - 1);
const fullTitle = (title) => (title === SITE_NAME ? title : `${title} · ${SITE_NAME}`);

function seoLines(file, title, description, noindex) {
    const canonical = canonicalFor(file);
    return [
        `<link rel="preload" href="${upFrom(file)}fonts/tiro.woff2" as="font" type="font/woff2" crossorigin>`,
        `<meta name="description" content="${esc(description)}">`,
        `<link rel="canonical" href="${canonical}">`,
        `<meta property="og:site_name" content="${SITE_NAME}">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(description)}">`,
        `<meta property="og:url" content="${canonical}">`,
        `<meta name="twitter:card" content="summary">`,
        `<meta name="theme-color" content="${THEME}">`,
        ...(noindex ? [`<meta name="robots" content="noindex">`] : []),
    ];
}

/** The bar at the top: the name, the menu, on a page of a book the way up and its tools (`bar`),
 *  and the glass, from which search.js opens the search (without it, a link to the search page). */
function headerLines(file, current = file, bar = "") {
    const up = upFrom(file), link = (href, label) => `<li><a href="${up}${href}"${href === current ? ` aria-current="page"` : ""}>${label}</a></li>`;
    return [
        `<header class="top">`,
        `<a class="brand" href="${up}index.html"${file === "index.html" ? ` aria-current="page"` : ""}>${SITE_NAME}</a>`,
        `<nav class="menu" aria-label="Site"><ul>${NAV.map(([href, label]) => link(href, label)).join("")}</ul></nav>`,
        ...(bar ? bar.split("\n") : []),
        `<a class="glass" href="${up}search.html" aria-label="Search"${file === "search.html" ? ` aria-current="page"` : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></a>`,
        `</header>`,
        `<script src="${up}search.js" defer></script>`,
    ];
}
const site = { seoLines, headerLines };

/** Replace the lines between `<!-- marker:start -->` and `<!-- marker:end -->`, keeping their indentation. */
function stamp(html, marker, lines, file) {
    const m = new RegExp(`([ \\t]*)<!-- ${marker}:start -->[\\s\\S]*?<!-- ${marker}:end -->`).exec(html);
    if (!m) { fail(`${file}: missing <!-- ${marker}:start/end --> markers`); return html; }
    return html.replace(m[0], () => [`<!-- ${marker}:start -->`, ...lines, `<!-- ${marker}:end -->`].map((l) => m[1] + l).join("\n"));
}

/* ---- The books ----------------------------------------------------------------- */

const works = [rigveda(), ...upanisads(), ramayana(), gita(), harivamsha(), bhagavata(), ...texts()];
for (const b of BOOKS) if (!works.some((w) => w.at === b.at)) fail(`${b.en} is on the bookcase, but no reader makes ${b.at}/`);
// Vimal's rule (23 December 2026): a text is here only with English for at least 95 in a hundred of its verses
for (const w of works) if (inEnglish(w) < 0.95) fail(`${w.at}: only ${(100 * inEnglish(w)).toFixed(1)}% of its verses have English, and a text needs 95% to be in the library`);
checkNotes({ chapters: bhagavataNotes(), commentaries: gitaNotes() }).forEach((m) => fail(`notes on the text: ${m}`));
peopleErrors().forEach(fail);

const books = asBooks({ ...Object.assign({}, ...works.map((w) => workPages(w, site))), ...gitaVerses(site) });
const made = {
    ...books,
    ...allTexts(site),
    ...personPages(site),
    ...Object.fromEntries(Object.entries(MOVED).map(([file, [to, name]]) => [file, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${fullTitle(name)}</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${canonicalFor(to)}">
<meta http-equiv="refresh" content="0; url=${upFrom(file)}${to}">
</head>
<body><a href="${upFrom(file)}${to}">${name}</a></body>
</html>
`])),
    "who.json": whoJSON(),
};
// what cannot be set in Devanagari is debris of a file, to be mended where the text is imported
for (const [sign, where] of strange) fail(`the Sanskrit has the sign “${sign}”, which is no Devanagari, in ${where.length} place(s): ${where.slice(0, 2).join(" / ").slice(0, 200)}`);
// every text has every layer, or says why not (data/layers.json, ADDING-A-TEXT.md)
checkLayers(books).forEach(fail);

/* ---- The search's index: a row for everything that can be found ------------------- */

made["search.json"] = `${JSON.stringify({
    about: "The Indic Library's search index, written by scripts/build.mjs and read by search.js.",
    books: works.map(workRow),
    verses: gitaRows(),
    people: peopleRows(),
    trees: treeRows(),
    pages: [...NAV, ["attributions.html", "Attributions"]].map(([file, name]) => [name, (PAGES[file] || {}).description || "Every book in the library, in one list.", file]),
})}\n`;

const pagesFor = [...Object.keys(PAGES).filter((f) => f !== "search.html" && !PAGES[f].noindex), ...Object.keys(made).filter((f) => f.endsWith(".html") && !MOVED[f])];
made["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pagesFor.map((f) => `  <url><loc>${canonicalFor(f)}</loc></url>`).join("\n")}
</urlset>
`;

// these notes for other coding agents
made["AGENTS.md"] = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8").replace("# CLAUDE.md", "# AGENTS.md")
    .replace(/^Guidance for Claude Code.*$/m, "Guidance for Codex and other coding agents working in this repository. The build writes this\nfile from CLAUDE.md: change that one.");

/* ---- The pages written by hand ----------------------------------------------------- */

const generated = {
    "index.html": { shelf: LIBRARY ? SHELF : [], library: LIBRARY ? shelves(esc) : booksList("index.html").split("\n") },
    "family-trees.html": { trees: treesHTML() },
    "attributions.html": { books: booksCredits(works), pictures: picturesCredits() },
};
for (const [file, { title, description, noindex }] of Object.entries(PAGES)) {
    if (!fs.existsSync(path.join(root, file))) { fail(`${file} is listed in PAGES but missing`); continue; }
    let html = fs.readFileSync(path.join(root, file), "utf8");
    html = stamp(html, "seo", seoLines(file, fullTitle(title), description, noindex), file);
    html = stamp(html, "header", headerLines(file), file);
    for (const [marker, lines] of Object.entries(generated[file] || {})) html = stamp(html, marker, lines, file);
    made[file] = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(fullTitle(title))}</title>`);
}

/* ---- Write -------------------------------------------------------------------------- */

let changed = 0;
for (const [file, text] of Object.entries(made)) {
    const filePath = path.join(root, file);
    if (fs.existsSync(filePath) && fs.readFileSync(filePath, "utf8") === text) continue;
    changed++;
    if (!checkMode) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, text, "utf8"); }
}
// a page that the build does not make, and that is not written by hand, is stale
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((d) => { const f = path.posix.join(dir, d.name); return d.isDirectory() ? (["tools", "data", "node_modules"].includes(f) ? [] : walk(f)) : [f]; });
const stale = walk("").filter((f) => f.endsWith(".html") && !made[f]);
if (stale.length > 12) fail(`${stale.length} pages are not made by the build any more, ${stale[0]} and ${stale[1]} among them: delete them (node scripts/build.mjs --stale lists them)`);
else for (const f of stale) fail(`${f} is not made by the build any more: delete it`);
if (process.argv.includes("--stale")) console.log(stale.join("\n"));

if (errors.length) {
    console.error(`${errors.length} problem(s) in the data or pages:\n  ${errors.join("\n  ")}`);
    process.exit(1);
}
console.log(`${checkMode ? "Check complete" : "Built"}: ${works.length} books in ${num(Object.keys(books).length)} pages, ${peopleCount.people} people in ${peopleCount.trees} trees; ${changed} file(s) ${checkMode ? "out of date" : "updated"}.`);
if (checkMode && changed) process.exit(1);
