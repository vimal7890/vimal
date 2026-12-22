/* The Harivaṃśa reader: an index and one page per chapter, generated from
 * data/harivamsha/text-N.json by scripts/import-harivamsha.mjs. Its IAST
 * Sanskrit is also shown in Devanagari; the source's star passages stay in
 * their textual positions. The English is M. N. Dutt's, data/harivamsha/en.json
 * ({"chapters": {"<n>": [{"v": [first, last], "en"}]}}): he wrote prose, so a
 * passage may cover several verses, which are then shown together. scripts/build.mjs writes or checks every page. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";
import { englishRuns, readerBar } from "./reader.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "harivamsha");
const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
const short = (s, n) => (s.length > n ? s.slice(0, n).replace(/[\s,;:.–-]*\s\S*$/, "") + "…" : s);
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_harivaMza.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

export const HARIVAMSHA_SHOW = [
    { key: "sa", label: "Sanskrit in Devanagari", on: true },
    { key: "iast", label: "IAST transliteration", on: true },
    { key: "en", label: "English translation", on: true },
];

export function loadHarivamsha() {
    const en = read("en.json").chapters;
    const extra = Object.keys(en).filter((n) => !(+n >= 1 && +n <= 118));
    if (extra.length) throw new Error(`harivamsha/en.json: there is no chapter ${extra.join(", ")}`);
    return Array.from({ length: 118 }, (_, i) => {
        const chapter = read(`text-${i + 1}.json`);
        const verses = chapter.items.filter((item) => item.type === "verse");
        return { ...chapter, runs: englishRuns(verses.map((v) => v.v), en[i + 1] || [], `Harivaṃśa ${i + 1}`) };
    });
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

const verseParts = (verse, esc) => verse.parts.map((part) => {
    if (part.type === "speaker") return speakerHTML(part.text, esc);
    if (part.type === "star") return starHTML(part, esc);
    return linesHTML([part.text], esc);
}).join("\n");

/* The verses one passage of English covers, with whatever stands between them. */
function runHTML(items, en, esc) {
    const verses = items.filter((item) => item.type === "verse");
    const a = verses[0], z = verses[verses.length - 1], one = verses.length === 1;
    const label = a.opening ? "Opening invocation · HV 0.0" : `HV ${a.ref}${one ? "" : `–${z.v}`}`;
    const parts = one ? verseParts(a, esc) : items.map((item) => {
        if (item.type === "verse") return `<div class="bv-part" id="${esc(item.id)}">\n${verseParts(item, esc)}\n</div>`;
        return item.type === "star" ? starHTML(item, esc) : speakerHTML(item.text, esc);
    }).join("\n");
    return `<div class="bv${a.opening ? " hv-opening" : ""}"${one ? ` id="${esc(a.id)}"` : ""}>
<p class="bv-n"><a href="#${esc(a.id)}">${esc(label)}</a></p>
<div class="bv-body"><div class="bv-sa">
${parts}
</div>${en ? `
<div class="bv-en" data-show="en">
<p>${esc(en)}</p>
</div>` : ""}</div>
</div>`;
}

function chapterHTML(chapter, esc) {
    const out = [], items = chapter.items;
    let run = 0, verse = 0;
    for (let i = 0; i < items.length; i++) {
        if (items[i].type !== "verse") { out.push(itemHTML(items[i], esc)); continue; }
        const { from, to, en } = chapter.runs[run++], start = i;
        verse = from;
        while (verse < to) if (items[++i].type === "verse") verse++;
        out.push(runHTML(items.slice(start, i + 1), en, esc));
    }
    return out.join("\n");
}

function itemHTML(item, esc) {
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
            `    <script src="${up}reader.js" defer></script>`,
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

    const enCredit = (up) => `English by Manmatha Nath Dutt (<i>A Prose English Translation of Harivamsha</i>, Calcutta, 1897), in the public domain, from <a href="https://archive.org/details/a-prose-english-translation-of-harivamsha">the Internet Archive</a>. He translates the longer vulgate text; what he has of this edition’s verses is set beside them here by a machine-assisted match. <a href="${up}attributions.html#harivamsha">About the translation</a>.`;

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
${readerBar({
            up: [["index.html", "Harivaṃśa"]],
            key: "vamsha-harivamsha-show",
            groups: [["Each passage", HARIVAMSHA_SHOW]],
            jump: `data-verses="${esc(verseRefs)}"`,
        })}
<article class="reader-main">
<h1>Harivaṃśa <span class="ref">${n}</span> <span class="ref-sa" lang="sa">${devNum(n)}</span></h1>
<p class="ch-sub">${num(chapterStats.verses)} numbered verses and ${num(chapterStats.stars)} star passages.</p>
${prelude}
<div class="bverses">
${chapterHTML(chapter, esc)}
</div>
<nav class="pager" aria-label="Before and after">${prevA}${nextA}</nav>
<footer class="bhp-credits">
<p class="lic">${sourceCredit("../")}</p>
<p class="lic">${enCredit("../")}</p>
</footer>
</article>
</main>`;
        pages[file] = page(file, {
            title: `Harivaṃśa ${n} · Hindu Library`,
            description: `Harivaṃśa chapter ${n}: ${num(chapterStats.verses)} numbered verses and ${num(chapterStats.stars)} star passages in Sanskrit, in Devanagari and IAST, with M. N. Dutt’s English.`,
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
<p class="lede">The supplement to the Mahābhārata: the lineage of Hari, Kṛṣṇa's family and his life. Read the constituted text of the Poona critical edition, with its star passages in place, in Sanskrit in Devanagari and IAST, with M. N. Dutt’s English.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text of the constituted text, based on Parashuram Lakshman Vaidya's 1969 Poona critical edition. It has 118 chapters, ${num(totalVerses)} numbered verses and ${num(totalStars)} star passages. GRETIL's chapter-and-verse numbering is kept.</p>
<p>The English is Manmatha Nath Dutt’s prose of 1897. He translated the longer vulgate, so a passage here and there follows other words than the Sanskrit beside it; where a sentence of his covers several verses they stand together, and the star passages, which this edition sets aside, are left in Sanskrit. See <a href="../attributions.html#harivamsha">Attributions</a>. The page shows the critical text and its star passages, not the editorial notes or apparatus.</p>
</section>
<footer class="bhp-credits">
<p class="lic">${sourceCredit("../")}</p>
<p class="lic">${enCredit("../")}</p>
</footer>
</main>`;
    pages["harivamsha/index.html"] = page("harivamsha/index.html", {
        title: "Harivaṃśa · Hindu Library",
        description: `The Harivaṃśa in Sanskrit, with its 118 chapters, ${num(totalVerses)} numbered verses and ${num(totalStars)} star passages in Devanagari and IAST, and M. N. Dutt’s English.`,
        body,
    });
    return pages;
}

/** Search rows, one per chapter ("h"); the search page resolves HV c.v refs. */
export function harivamshaSearchRows() {
    return loadHarivamsha().map((chapter) => {
        const stat = stats(chapter), opening = chapter.runs.find((run) => run.en)?.en;
        const first = chapter.items.find((item) => item.type === "verse" && !item.opening);
        const firstLine = first?.parts.find((part) => part.type === "line")?.text || "";
        return [
            "h",
            `Harivaṃśa ${chapter.chapter}`,
            toDevanagari(firstLine),
            "",
            opening ? short(opening, 100) : `Chapter ${chapter.chapter}: ${stat.verses} numbered verses and ${stat.stars} star passages.`,
            `harivamsha/${chapter.chapter}.html`,
            firstLine,
        ];
    });
}
