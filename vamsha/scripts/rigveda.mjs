/* The Ṛgveda reader: rigveda/index.html, one page per maṇḍala and one per
 * sūkta. It is generated from data/rigveda/text-N.json by
 * scripts/import-rigveda.mjs; the English is Griffith's, data/rigveda/en.json,
 * made by scripts/import-rigveda-en.mjs.
 * scripts/build.mjs calls rigvedaPages() and writes or checks every page. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";
import { crumbs, readerBar } from "./reader.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "rigveda");
const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_Rgveda-edAufrecht.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const short = (s, n) => (s.length > n ? s.slice(0, n).replace(/[\s,;:–-]*\s\S*$/, "") + "…" : s);
const HYMNS = [191, 43, 62, 58, 87, 75, 104, 103, 114, 191];

export const RIGVEDA_SHOW = [
    { key: "sa", label: "Sanskrit verse", on: true },
    { key: "iast", label: "Transliteration", on: true },
    { key: "en", label: "English translation", on: true },
];

/** The maṇḍalas, each with its sūktas and verses. */
export function loadRigveda() {
    return HYMNS.map((_, i) => read(`text-${i + 1}.json`));
}

export function rigvedaPages({ esc, seoLines, headerLines }) {
    const mandalas = loadRigveda();
    const { mandalas: EN, own } = read("en.json");
    const pages = {};
    const allSuktas = mandalas.flatMap((book) => book.suktas.map((sukta) => ({ m: book.mandala, sukta })));
    const total = allSuktas.reduce((sum, { sukta }) => sum + sukta.verses.length, 0);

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
            ind(headerLines(file, "rigveda/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const sourceCredit = (up) => `Sanskrit e-text from <a href="${GRETIL}">GRETIL</a>, data entry by Barend A. Van Nooten and Gary B. Holland, revised by Detlef Eichler; <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>. Vedic accents retained. <a href="${up}attributions.html#rigveda">About this text</a>.`;
    const enCredit = (up, ours = [], riddle = false) => `English by Ralph T. H. Griffith (<i>The Hymns of the Rigveda</i>, second edition, 1896–97), in the public domain, after the transcription by <a href="https://vedaweb.uni-koeln.de/">VedaWeb</a>, University of Cologne, <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>, corrected against the printed book${ours.length ? `; ${ours.length === 1 ? "verse" : "verses"} ${ours.join(", ")}, which he gives in Latin or leaves out, translated for this site by Claude, an AI model, and not checked by a scholar` : ""}${riddle ? "; verses 5 to 8, which he would not attempt, are in another translator’s words, probably H. H. Wilson’s" : ""}. <a href="${up}attributions.html#rigveda">About the translation</a>.`;
    const verseCounts = mandalas.map((book) =>
        book.suktas.map((sukta) => sukta.verses.map((verse) => `${verse.id}:${verse.v}`).join(" ")));
    const mandalaCounts = mandalas.map((book) => book.suktas.length);

    /* ---- sūkta pages ---- */
    allSuktas.forEach(({ m, sukta }, i) => {
        const n = sukta.n;
        const file = `rigveda/${m}/${n}.html`, up = "../../";
        const prev = allSuktas[i - 1], next = allSuktas[i + 1];
        const href = (item) => item.m === m ? `${item.sukta.n}.html` : `../${item.m}/${item.sukta.n}.html`;
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.m}.${prev.sukta.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.m}.${next.sukta.n} →</a>` : `<span class="next"></span>`;
        const ours = own.filter((id) => id.startsWith(`${m}.${n}.`)).map((id) => id.split(".")[2]);
        const verses = sukta.verses.map((verse, j) => {
            const devanagari = verse.l.map((line) => esc(toDevanagari(line))).join("<br>");
            const roman = verse.l.map(esc).join("<br>");
            return `<div class="bv" id="${verse.id}">
<p class="bv-n"><a href="#${verse.id}">${m}.${n}.${esc(verse.v)}</a></p>
<div class="bv-body">
<div class="bv-sa">
<p class="sloka" lang="sa" data-show="sa">${devanagari}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${roman}</p>
</div>
<div class="bv-en" data-show="en">
<p>${esc(EN[m][n][j])}</p>
</div>
</div>
</div>`;
        }).join("\n");
        const body = `<main class="page reader bhp-chapter rv-sukta">
${readerBar({
            up: [["../index.html", "Ṛgveda"], ["index.html", `Maṇḍala ${m}`]],
            key: "vamsha-rigveda-show",
            groups: [["Each verse", RIGVEDA_SHOW]],
            jump: `data-verses="${esc(verseCounts[m - 1][n - 1])}"`,
        })}
<article class="reader-main">
<h1>Ṛgveda <span class="ref">${m}.${n}</span> <span class="ref-sa" lang="sa">${devNum(m)}.${devNum(n)}</span></h1>
<p class="ch-sub">${sukta.verses.length} verses.</p>
<div class="bverses">
${verses}
</div>
<nav class="pager" aria-label="Before and after">${prevA}${nextA}</nav>
<footer class="bhp-credits">
<p class="lic">${sourceCredit(up)}</p>
<p class="lic">${enCredit(up, ours, m === 10 && n === 106)}</p>
</footer>
</article>
</main>`;
        pages[file] = page(file, {
            title: `Ṛgveda ${m}.${n} · Hindu Library`,
            description: `Ṛgveda ${m}.${n}: maṇḍala ${m}, sūkta ${n}, all ${sukta.verses.length} verses in Sanskrit with Vedic accents, transliteration and Griffith’s English. ${short(EN[m][n][0], 80)}`,
            body,
            bodyClass: "reader-page",
        });
    });

    /* ---- maṇḍala pages ---- */
    for (const book of mandalas) {
        const m = book.mandala, file = `rigveda/${m}/index.html`;
        const items = book.suktas.map((sukta) => {
            const first = sukta.verses[0];
            return `<li><a href="${sukta.n}.html"><span class="n">${m}.${sukta.n}</span> <span class="first" lang="sa">${esc(toDevanagari(first.l[0]))}</span> <span class="count">${sukta.verses.length} verses</span></a></li>`;
        }).join("\n");
        const verseCount = book.suktas.reduce((sum, sukta) => sum + sukta.verses.length, 0);
        const prev = m > 1 ? `<a class="prev" rel="prev" href="../${m - 1}/index.html">← Maṇḍala ${m - 1}</a>` : `<span class="prev"></span>`;
        const next = m < 10 ? `<a class="next" rel="next" href="../${m + 1}/index.html">Maṇḍala ${m + 1} →</a>` : `<span class="next"></span>`;
        const body = `<main class="page chapter-page bhp-book rv-mandala">
${crumbs([["../index.html", "Ṛgveda"]])}
<h1>Maṇḍala ${m} <span class="name-sa" lang="sa">मण्डल ${devNum(m)}</span></h1>
<p class="lede">${book.suktas.length} sūktas, ${num(verseCount)} verses. In Sanskrit with Vedic accents, transliteration and English.</p>
<ol class="verse-list">
${items}
</ol>
<nav class="pager" aria-label="Maṇḍalas">${prev}${next}</nav>
<footer class="bhp-credits">
<p class="lic">${sourceCredit("../../")}</p>
<p class="lic">${enCredit("../../")}</p>
</footer>
</main>`;
        pages[file] = page(file, {
            title: `Ṛgveda, maṇḍala ${m} · Hindu Library`,
            description: `Maṇḍala ${m} of the Ṛgveda: ${book.suktas.length} sūktas and ${num(verseCount)} verses in Sanskrit with Vedic accents, transliteration and Griffith’s English.`,
            body,
        });
    }

    /* ---- index ---- */
    const cards = mandalas.map((book) => {
        const verses = book.suktas.reduce((sum, sukta) => sum + sukta.verses.length, 0);
        return `<li><a href="${book.mandala}/index.html"><span class="n">Maṇḍala ${book.mandala}</span> <span class="name-sa" lang="sa">मण्डल ${devNum(book.mandala)}</span> <span class="count">${book.suktas.length} sūktas, ${num(verses)} verses</span></a></li>`;
    }).join("\n");
    const body = `<main class="page gita-index bhp-index rv-index">
<h1>Ṛgveda-Saṃhitā <span class="name-sa" lang="sa">ऋग्वेदसंहिता</span></h1>
<p class="lede">The hymns of the Ṛgveda, the oldest of the four Vedas: praise of Agni, Indra, Soma and the other gods, the Puruṣa Sūkta, and the hymn that wonders how creation began. Read all 10,552 verses with their Vedic accents, in Devanagari and transliteration, with Ralph Griffith’s English.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text, with Vedic accents retained in both scripts. It has 1,028 sūktas and 10,552 verses. The English is Ralph T. H. Griffith’s, of 1896–97, a Victorian translation in verse: readable and complete, though scholars have understood many hymns better since. He left a few verses in Latin or out altogether; those are translated here by Claude, an AI model, and marked. The padapāṭha and Sāyaṇa’s commentary are not included yet. See <a href="../attributions.html#rigveda">Attributions</a>.</p>
</section>
<footer class="bhp-credits">
<p class="lic">${sourceCredit("../")}</p>
<p class="lic">${enCredit("../")}</p>
</footer>
</main>`;
    pages["rigveda/index.html"] = page("rigveda/index.html", {
        title: "Ṛgveda · Hindu Library",
        description: `The Ṛgveda-Saṃhitā, all ${num(total)} verses in ${allSuktas.length} sūktas across ten maṇḍalas, in Sanskrit with Vedic accents, transliteration and Griffith’s English.`,
        body,
    });
    return pages;
}

/** Search rows, one per sūkta ("q"). */
export function rigvedaSearchRows() {
    const rows = [];
    const EN = read("en.json").mandalas;
    for (const book of loadRigveda()) {
        for (const sukta of book.suktas) {
            const first = sukta.verses[0];
            rows.push([
                "q",
                `Ṛgveda ${book.mandala}.${sukta.n}`,
                toDevanagari(first.l[0]),
                "",
                short(EN[book.mandala][sukta.n][0], 100),
                `rigveda/${book.mandala}/${sukta.n}.html`,
                first.l.join(" "),
            ]);
        }
    }
    return rows;
}
