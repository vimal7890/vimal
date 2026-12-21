/* The Harivaṃśa reader: an index and one page per chapter, generated from
 * data/harivamsha/text-N.json by scripts/import-harivamsha.mjs. Its IAST
 * Sanskrit is also shown in Devanagari; the source's star passages stay in
 * their textual positions. scripts/build.mjs writes or checks every page. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "harivamsha");
const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_harivaMza.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

export const HARIVAMSHA_SHOW = [
    { key: "sa", label: "Sanskrit in Devanagari", on: true },
    { key: "iast", label: "IAST transliteration", on: true },
];

export function loadHarivamsha() {
    return Array.from({ length: 118 }, (_, i) => read(`text-${i + 1}.json`));
}

function stats(chapter) {
    let verses = 0, stars = 0, starLines = 0;
    const seenStars = new Set();
    const visit = (item) => {
        if (item.type === "verse") {
            if (!item.opening) verses++;
            for (const part of item.parts) if (part.type === "star") visit(part);
        } else if (item.type === "star") {
            if (!seenStars.has(item.ref)) {
                stars++;
                seenStars.add(item.ref);
            }
            starLines += item.lines.length;
        }
    };
    for (const item of chapter.items) visit(item);
    return { verses, stars, starLines };
}

const showPanel = (esc) => [
    `<details class="show">`,
    `    <summary>Choose what to show</summary>`,
    `    <div class="show-form" role="group" aria-label="What to show">`,
    `        <fieldset>`,
    `            <legend>Each passage</legend>`,
    ...HARIVAMSHA_SHOW.map((item) => `            <label><input type="checkbox" id="show-${item.key}"${item.on ? " checked" : ""}> ${esc(item.label)}</label>`),
    `        </fieldset>`,
    `    </div>`,
    `</details>`,
].join("\n");

const speakerHTML = (speaker, esc) => `<p class="speaker" lang="sa" data-show="sa">${esc(toDevanagari(speaker))}</p>
<p class="speaker" lang="sa-Latn" data-show="iast">${esc(speaker)}</p>`;

const linesHTML = (lines, esc) => lines.map((line) => `<p class="sloka" lang="sa" data-show="sa">${esc(toDevanagari(line))}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${esc(line)}</p>`).join("\n");

const starPartsHTML = (star, esc) => star.parts.map((part) =>
    part.type === "speaker" ? speakerHTML(part.text, esc) : linesHTML([part.text], esc),
).join("\n");

function starHTML(star, esc) {
    return `<div class="hv-star" id="${esc(star.id)}">
<p class="bv-n"><a href="#${esc(star.id)}">${esc(star.ref)}</a></p>
${starPartsHTML(star, esc)}
</div>`;
}

function verseHTML(verse, esc) {
    const parts = verse.parts.map((part) => {
        if (part.type === "speaker") return speakerHTML(part.text, esc);
        if (part.type === "star") return starHTML(part, esc);
        return linesHTML([part.text], esc);
    }).join("\n");
    const label = verse.opening ? "Opening invocation · HV 0.0" : `HV ${verse.ref}`;
    return `<div class="bv${verse.opening ? " hv-opening" : ""}" id="${esc(verse.id)}">
<p class="bv-n"><a href="#${esc(verse.id)}">${esc(label)}</a></p>
<div class="bv-body"><div class="bv-sa">
${parts}
</div></div>
</div>`;
}

function itemHTML(item, esc) {
    if (item.type === "verse") return verseHTML(item, esc);
    if (item.type === "star") return `<div class="bv hv-star" id="${esc(item.id)}">
<p class="bv-n"><a href="#${esc(item.id)}">${esc(item.ref)}</a></p>
<div class="bv-body"><div class="bv-sa">${starPartsHTML(item, esc)}</div></div>
</div>`;
    return speakerHTML(item.text, esc);
}

export function harivamshaPages({ esc, seoLines, headerLines }) {
    const chapters = loadHarivamsha();
    const pages = {};
    const counts = chapters.map(stats);
    const totalVerses = counts.reduce((sum, item) => sum + item.verses, 0);
    const totalStars = counts.reduce((sum, item) => sum + item.stars, 0);

    const page = (file, { title, description, body, bodyClass = "" }) => {
        const up = "../".repeat(file.split("/").length - 1);
        const ind = (lines, n) => lines.map((line) => " ".repeat(n) + line).join("\n");
        return [
            `<!DOCTYPE html>`,
            `<html lang="en">`,
            `<head>`,
            `    <meta charset="UTF-8">`,
            `    <meta name="viewport" content="width=device-width, initial-scale=1.0">`,
            `    <title>${esc(title)}</title>`,
            `    <link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
            `    <link rel="stylesheet" href="${up}site.css">`,
            ind(seoLines(file, title, description), 4),
            `    <script src="${up}harivamsha.js" defer></script>`,
            `</head>`,
            `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ind(headerLines(file, "harivamsha/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const sourceCredit = (up) => `Sanskrit e-text from <a href="${GRETIL}">GRETIL</a>, based on Parashuram Lakshman Vaidya's Poona critical edition (1969); data entry by the contributors named in its legacy header, with corrections by Peter Scharf. <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>. <a href="${up}attributions.html#harivamsha">About this text</a>.`;

    for (let i = 0; i < chapters.length; i++) {
        const chapter = chapters[i];
        const n = chapter.chapter;
        const file = `harivamsha/${n}.html`;
        const prev = chapters[i - 1], next = chapters[i + 1];
        const prevA = prev ? `<a class="prev" rel="prev" href="${prev.chapter}.html">← ${prev.chapter}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${next.chapter}.html">${next.chapter} →</a>` : `<span class="next"></span>`;
        const chapterStats = counts[i];
        const firstVerse = chapter.items.find((item) => item.type === "verse");
        const verseRefs = chapter.items
            .filter((item) => item.type === "verse")
            .map((item) => `${item.id}:${item.opening ? "0.0" : item.ref}`)
            .join(" ");
        const prelude = chapter.prelude.length
            ? `<div class="hv-prelude">${linesHTML(chapter.prelude, esc)}</div>`
            : "";
        const body = `<main class="page reader bhp-chapter hv-chapter">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Harivaṃśa</a> › Chapter ${n}</nav>
<div class="reader-grid">
<aside class="reader-side" aria-label="Reading options">
${showPanel(esc)}
<div class="jump" role="group" data-chapters="118" data-chapter="${n}" data-verses="${esc(verseRefs)}" aria-label="Go to a chapter or verse" hidden>
    <label>Chapter <select name="chapter"></select></label>
    <label>Verse <select name="verse"></select></label>
</div>
</aside>
<article class="reader-main">
<header class="verse-head">
${prevA}
<h1>Harivaṃśa <span class="ref">${n}</span> <span class="ref-sa" lang="sa">${devNum(n)}</span></h1>
${nextA}
</header>
<p class="ch-sub">Chapter ${n}: ${num(chapterStats.verses)} numbered verses and ${num(chapterStats.stars)} star passages. The English translation has not been made yet.</p>
${prelude}
<div class="bverses no-en">
${chapter.items.map((item) => itemHTML(item, esc)).join("\n")}
</div>
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p></footer>
</article>
</div>
</main>`;
        pages[file] = page(file, {
            title: `Harivaṃśa ${n} · Indology 101`,
            description: `Harivaṃśa chapter ${n}: ${num(chapterStats.verses)} numbered verses and ${num(chapterStats.stars)} star passages in Sanskrit, with IAST and Devanagari.`,
            body,
            bodyClass: "reader-page",
        });
    }

    const cards = chapters.map((chapter, i) => {
        const stat = counts[i];
        const verse = chapter.items.find((item) => item.type === "verse" && !item.opening);
        const firstLine = verse?.parts.find((part) => part.type === "line")?.text || "";
        return `<li><a href="${chapter.chapter}.html"><span class="n">Chapter ${chapter.chapter}</span> <span class="first" lang="sa">${esc(toDevanagari(firstLine))}</span> <span class="count">${num(stat.verses)} verses, ${num(stat.stars)} star passages</span></a></li>`;
    }).join("\n");
    const body = `<main class="page gita-index bhp-index hv-index">
<h1>Harivaṃśa <span class="name-sa" lang="sa">हरिवंशः</span></h1>
<p class="lede">The supplement to the Mahābhārata: the lineage of Hari, Kṛṣṇa's family and his life. Read the constituted text of the Poona critical edition, with its star passages in place, in Sanskrit in Devanagari and IAST.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text of the constituted text, based on Parashuram Lakshman Vaidya's 1969 Poona critical edition. It has 118 chapters, ${num(totalVerses)} numbered verses and ${num(totalStars)} star passages. GRETIL's chapter-and-verse numbering is kept; it differs from M. N. Dutt's 1897 translation, which is linked, not reproduced, in <a href="../attributions.html#harivamsha">Attributions</a>.</p>
<p>The English translation has not been made yet. The page shows the critical text and its star passages, not the editorial notes or apparatus.</p>
</section>
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p></footer>
</main>`;
    pages["harivamsha/index.html"] = page("harivamsha/index.html", {
        title: "Harivaṃśa · Indology 101",
        description: `The Harivaṃśa in Sanskrit, with its 118 chapters, ${num(totalVerses)} numbered verses and ${num(totalStars)} star passages in Devanagari and IAST.`,
        body,
    });
    return pages;
}

/** Search rows, one per chapter ("h"); the search page resolves HV c.v refs. */
export function harivamshaSearchRows() {
    return loadHarivamsha().map((chapter) => {
        const stat = stats(chapter);
        const first = chapter.items.find((item) => item.type === "verse" && !item.opening);
        const firstLine = first?.parts.find((part) => part.type === "line")?.text || "";
        return [
            "h",
            `Harivaṃśa ${chapter.chapter}`,
            toDevanagari(firstLine),
            "",
            `Chapter ${chapter.chapter}: ${stat.verses} numbered verses and ${stat.stars} star passages.`,
            `harivamsha/${chapter.chapter}.html`,
            firstLine,
        ];
    });
}
