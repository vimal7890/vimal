/* The Dhammapada reader: an index and one page per vagga, generated from
 * data/dhammapada/text.json by scripts/import-dhammapada.mjs. Pali is shown in
 * IAST and mechanically converted to Devanagari. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(root, "data", "dhammapada", "text.json");
const read = () => JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const SUTTACENTRAL = "https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/sc_bilara_data/root/pli/ms/sutta/kn/dhp";
const SUTTACENTRAL_LICENCE = "https://suttacentral.net/licensing?lang=en";

export const DHAMMAPADA_SHOW = [
    { key: "sa", label: "Pāli in Devanagari", on: true },
    { key: "iast", label: "Pāli in IAST", on: true },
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

    const sourceCredit = (up) => `Pāli root text from <a href="${SUTTACENTRAL}">SuttaCentral's sc-data (ms edition)</a>; SuttaCentral states that original Pāli texts are public domain (<a href="${SUTTACENTRAL_LICENCE}">licensing</a>). <a href="${up}attributions.html#dhammapada">About this text</a>.`;

    for (let i = 0; i < vaggas.length; i++) {
        const vagga = vaggas[i];
        const n = vagga.n;
        const first = vagga.verses[0].v;
        const last = vagga.verses.at(-1).v;
        const file = `dhammapada/${n}.html`;
        const prev = vaggas[i - 1], next = vaggas[i + 1];
        const prevA = prev ? `<a class="prev" rel="prev" href="${prev.n}.html">← ${esc(prev.name)}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${next.n}.html">${esc(next.name)} →</a>` : `<span class="next"></span>`;
        const verseRefs = vagga.verses.map((verse) => `${verse.id}:${verse.v}`).join(" ");
        const verses = vagga.verses.map((verse) => `<div class="bv" id="${verse.id}">
<p class="bv-n"><a href="#${verse.id}">Dhp ${verse.v}</a></p>
<div class="bv-body"><div class="bv-sa">
${verse.l.map((line) => `<p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(line))}</p>
<p class="iast" lang="pi-Latn" data-show="iast">${esc(line)}</p>`).join("\n")}
</div></div>
</div>`).join("\n");
        const colophon = vagga.colophon
            ? `<div class="bv prose dhp-colophon"><p class="bv-n">Vagga colophon</p><div class="bv-body"><div class="bv-sa"><p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(vagga.colophon.text))}</p><p class="iast" lang="pi-Latn" data-show="iast">${esc(vagga.colophon.text)}</p></div></div></div>`
            : "";
        const sourceNotes = (vagga.sourceNotes || []).map((note) =>
            `<div class="bv prose dhp-colophon"><p class="bv-n">Source note</p><div class="bv-body"><div class="bv-sa"><p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(note.text))}</p><p class="iast" lang="pi-Latn" data-show="iast">${esc(note.text)}</p></div></div></div>`
        ).join("\n");
        const endMatter = vagga.endMatter?.length
            ? `<section class="dhp-endmatter"><h2>Unnumbered uddāna in the source</h2><div class="bv-body"><div class="bv-sa">
${vagga.endMatter.map((item) => `<p class="sloka" lang="pi" data-show="sa">${esc(paliDevanagari(item.text))}</p>\n<p class="iast" lang="pi-Latn" data-show="iast">${esc(item.text)}</p>`).join("\n")}
</div></div></section>`
            : "";
        const body = `<main class="page reader bhp-chapter dhammapada-vagga">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Dhammapada</a> › ${esc(vagga.name)}</nav>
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
<h1>Dhammapada <span class="ref">${n}</span> <span class="name-sa" lang="pi">${esc(paliDevanagari(vagga.name))}</span></h1>
${nextA}
</header>
<p class="ch-sub">${esc(vagga.name)}: verses ${first}–${last}. Pāli in IAST and Devanagari.</p>
<div class="bverses no-en">
${verses}
${colophon}
${sourceNotes}
</div>
${endMatter}
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p></footer>
</article>
</div>
</main>`;
        pages[file] = page(file, {
            title: `Dhammapada ${n}: ${vagga.name} · Indology 101`,
            description: `Dhammapada, ${vagga.name}: verses ${first}–${last} in Pāli, with IAST and Devanagari.`,
            body,
            bodyClass: "reader-page",
        });
    }

    const cards = vaggas.map((vagga) => {
        const first = vagga.verses[0];
        return `<li><a href="${vagga.n}.html"><span class="n">${vagga.n}. ${esc(vagga.name)}</span> <span class="first" lang="pi">${esc(paliDevanagari(first.l[0]))}</span> <span class="count">Verses ${vagga.verses[0].v}–${vagga.verses.at(-1).v} · ${vagga.verses.length} verses</span></a></li>`;
    }).join("\n");
    const body = `<main class="page gita-index bhp-index dhammapada-index">
<h1>Dhammapada <span class="name-sa" lang="pi">धम्मपद</span></h1>
<p class="lede">The Dhammapada, a collection of the Buddha's verses in the Khuddaka Nikāya of the Sutta Piṭaka. Read all ${num(total)} verses across 26 vaggas in Pāli, in IAST and Devanagari.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>This is the Pāli text only; no translation or recording is included. It follows SuttaCentral's Pāli root text, retaining all 423 verse numbers. Source story headings are omitted; the identical second copy of verse 416 is omitted; all vagga colophons, the source's recitation marker, and its final unnumbered uddāna are retained separately. The source and its public-domain statement are documented in <a href="../attributions.html#dhammapada">Attributions</a>.</p>
<p>The Dhammapada is the first pilot for the site's planned Pāli Canon readers. See the <a href="../pali-canon-plan.md">Pāli Canon reader plan</a>.</p>
</section>
<footer class="bhp-credits"><p class="lic">${sourceCredit("../")}</p></footer>
</main>`;
    pages["dhammapada/index.html"] = page("dhammapada/index.html", {
        title: "Dhammapada · Indology 101",
        description: `The Dhammapada: all ${num(total)} Pāli verses in 26 vaggas, in IAST and Devanagari.`,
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
            `Dhammapada ${vagga.n}`,
            paliDevanagari(vagga.verses[0].l[0]),
            `Dhp ${first}-${last}`,
            `${vagga.name}: verses ${first}–${last}.`,
            `dhammapada/${vagga.n}.html`,
            vagga.verses.map((verse) => verse.l.join(" ")).join(" "),
        ];
    });
}
