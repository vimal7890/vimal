/* The Dhammapada reader: an index and one page per vagga, generated from
 * data/dhammapada/text.json and en.json, made by scripts/import-dhammapada.mjs.
 * Pali is shown in IAST and mechanically converted to Devanagari, with Bhikkhu
 * Sujato's English translation (CC0) under it. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ANVAYA_CREDIT, ANVAYA_SHOW, anvayaHtml, loadAnvaya } from "./anvaya.mjs";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(root, "data", "dhammapada", "text.json");
const read = () => JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
const EN = JSON.parse(fs.readFileSync(path.join(root, "data", "dhammapada", "en.json"), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const SUTTACENTRAL = "https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/sc_bilara_data/root/pli/ms/sutta/kn/dhp";
const SUJATO = "https://suttacentral.net/dhp?lang=en";
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const SUTTACENTRAL_LICENCE = "https://suttacentral.net/licensing?lang=en";

export const DHAMMAPADA_SHOW = [
    { key: "sa", label: "Pāli in Devanagari", on: true },
    { key: "iast", label: "Pāli in IAST", on: true },
    ANVAYA_SHOW,
    { key: "en", label: "English translation", on: true },
];

export function loadDhammapada() {
    return read().vaggas;
}

// Pali ḷ is consonantal here; the converter's ḷ represents the vocalic liquid.
const paliDevanagari = (line) => toDevanagari(line.replace(/ḷ/g, "ḻ"));

const showPanel = (esc) => [
    `<details class="show">`,
    `    <summary>Choose what to show</summary>`,
    `    <div class="show-form" role="group" aria-label="What to show">`,
    `        <fieldset>`,
    `            <legend>Each verse</legend>`,
    ...DHAMMAPADA_SHOW.map((item) => `            <label><input type="checkbox" id="show-${item.key}"${item.on ? " checked" : ""}> ${esc(item.label)}</label>`),
    `        </fieldset>`,
    `    </div>`,
    `</details>`,
].join("\n");

export function dhammapadaPages({ esc, seoLines, headerLines }) {
    const vaggas = loadDhammapada();
    const pages = {};
    const total = vaggas.reduce((sum, vagga) => sum + vagga.verses.length, 0);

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
            `    <script src="${up}dhammapada.js" defer></script>`,
            `</head>`,
            `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ind(headerLines(file, "dhammapada/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const sourceCredit = (up) => `Pāli root text from <a href="${SUTTACENTRAL}">SuttaCentral's sc-data (ms edition)</a>; SuttaCentral states that original Pāli texts are public domain (<a href="${SUTTACENTRAL_LICENCE}">licensing</a>). English translation by <a href="${SUJATO}">Bhikkhu Sujato</a>, dedicated to the public domain (<a href="${CC0}">CC0</a>). <a href="${up}attributions.html#dhammapada">About this text</a>.`;

    for (let i = 0; i < vaggas.length; i++) {
        const vagga = vaggas[i];
        const n = vagga.n;
        const first = vagga.verses[0].v;
        const last = vagga.verses.at(-1).v;
        const file = `dhammapada/${n}.html`;
        const prev = vaggas[i - 1], next = vaggas[i + 1];
        const prevA = prev ? `<a class="prev" rel="prev" href="${prev.n}.html">← ${prev.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${next.n}.html">${next.n} →</a>` : `<span class="next"></span>`;
        const verseRefs = vagga.verses.map((verse) => `${verse.id}:${verse.v}`).join(" ");
        const anvaya = loadAnvaya("dhammapada", n, vagga.verses);
        const verses = vagga.verses.map((verse) => `<div class="bv" id="${verse.id}">
<p class="bv-n"><a href="#${verse.id}">Dhp ${verse.v}</a></p>
<div class="bv-body"><div class="bv-sa">
<p class="sloka" lang="pi" data-show="sa">${verse.l.map((line) => esc(paliDevanagari(line))).join("<br>")}</p>
<p class="iast" lang="pi-Latn" data-show="iast">${verse.l.map(esc).join("<br>")}</p>
</div>
<div class="bv-en" data-show="en">
<p>${EN.verses[verse.v].map(esc).join("<br>")}</p>
</div></div>${anvaya ? `
<div class="bv-anvaya" data-show="anvaya">
<p class="bh-h">Anvaya</p>
${anvayaHtml(anvaya[verse.id], esc, "pi-Latn")}
</div>` : ""}
</div>`).join("\n");
        const colophon = vagga.colophon
            ? `<div class="bv prose dhp-colophon"><p class="bv-n">Colophon</p><div class="bv-body"><div class="bv-sa"><p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(vagga.colophon.text))}</p><p class="iast" lang="pi-Latn" data-show="iast">${esc(vagga.colophon.text)}</p></div></div></div>`
            : "";
        const sourceNotes = (vagga.sourceNotes || []).map((note) =>
            `<div class="bv prose dhp-colophon"><p class="bv-n">Source note</p><div class="bv-body"><div class="bv-sa"><p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(note.text))}</p><p class="iast" lang="pi-Latn" data-show="iast">${esc(note.text)}</p></div></div></div>`
        ).join("\n");
        const endMatter = vagga.endMatter?.length
            ? `<section class="dhp-endmatter"><h2>Closing summary (uddāna)</h2><div class="bv-body"><div class="bv-sa">
${vagga.endMatter.map((item) => `<p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(item.text))}</p>\n<p class="iast" lang="pi-Latn" data-show="iast">${esc(item.text)}</p>`).join("\n")}
</div></div></section>`
            : "";
        const body = `<main class="page reader bhp-chapter dhammapada-vagga">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Dhammapada</a> › ${esc(EN.titles[n])}</nav>
<div class="reader-grid">
<aside class="reader-side" aria-label="Reading options">
${showPanel(esc)}
<div class="jump" role="group" data-vaggas="${vaggas.length}" data-vagga="${n}" data-verses="${esc(verseRefs)}" aria-label="Go to a vagga or verse" hidden>
    <label>Vagga <select name="vagga"></select></label>
    <label>Verse <select name="verse"></select></label>
</div>
</aside>
<article class="reader-main">
<header class="verse-head">
${prevA}
<h1>Dhammapada <span class="ref">${n}</span></h1>
${nextA}
</header>
<p class="ch-sub">${esc(vagga.name)}, ‘${esc(EN.titles[n])}’: verses ${first}–${last}.</p>
<div class="bverses">
${verses}
${colophon}
${sourceNotes}
</div>
${endMatter}
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p>${anvaya ? `
<p class="lic">${ANVAYA_CREDIT("../")}</p>` : ""}</footer>
</article>
</div>
</main>`;
        pages[file] = page(file, {
            title: `Dhammapada ${n}: ${EN.titles[n]} · Indology 101`,
            description: `Dhammapada, ${vagga.name} (‘${EN.titles[n]}’): verses ${first}–${last} in Pāli, in IAST and Devanagari, with Bhikkhu Sujato’s English translation.`,
            body,
            bodyClass: "reader-page",
        });
    }

    const cards = vaggas.map((vagga) => {
        const first = vagga.verses[0];
        return `<li><a href="${vagga.n}.html"><span class="n">${vagga.n}. ${esc(EN.titles[vagga.n])}</span> <span class="name-sa" lang="pi">${esc(paliDevanagari(vagga.name))}</span> <span class="count">${esc(vagga.name)} · verses ${vagga.verses[0].v}–${vagga.verses.at(-1).v} · ${vagga.verses.length} verses</span></a></li>`;
    }).join("\n");
    const body = `<main class="page gita-index bhp-index dhammapada-index">
<h1>Dhammapada <span class="name-sa" lang="pi">धम्मपद</span></h1>
<p class="lede">The Dhammapada, a collection of the Buddha's verses in the Khuddaka Nikāya of the Sutta Piṭaka. All ${num(total)} verses in 26 chapters (vaggas), in Pāli and in English.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Pāli is SuttaCentral's root text, with its verse numbers, in the usual Roman letters and set mechanically in Devanagari. The English is by Bhikkhu Sujato, a scholar and monk of the Theravāda, who gave his translation to the public domain; it follows the Pāli line by line. The anvaya under each verse sets its words in prose order, each with its meaning; it was made for this site by Claude, an AI model, and has not been checked by a scholar. The headings that tie each verse to a story in the commentary are left out. The Dhammapada is the first of the site's readers from the Pāli Canon. See <a href="../attributions.html#dhammapada">Attributions</a>.</p>
</section>
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p></footer>
</main>`;
    pages["dhammapada/index.html"] = page("dhammapada/index.html", {
        title: "Dhammapada · Indology 101",
        description: `The Dhammapada: all ${num(total)} verses in 26 chapters, in Pāli, in IAST and Devanagari, with Bhikkhu Sujato’s English translation.`,
        body,
    });
    return pages;
}

/** Search rows, one per vagga; aka stores its inclusive verse range for Dhp refs. */
export function dhammapadaSearchRows() {
    return loadDhammapada().map((vagga) => {
        const first = vagga.verses[0].v;
        const last = vagga.verses.at(-1).v;
        return [
            "d",
            `Dhammapada ${vagga.n}: ${EN.titles[vagga.n]}`,
            paliDevanagari(vagga.verses[0].l[0]),
            `Dhp ${first}-${last}`,
            `${vagga.name}: verses ${first}–${last}. ${EN.verses[first].join(" ")}`,
            `dhammapada/${vagga.n}.html`,
            vagga.verses.map((verse) => verse.l.join(" ")).join(" "),
        ];
    });
}
