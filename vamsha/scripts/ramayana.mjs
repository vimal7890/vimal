/* The Rāmāyaṇa reader: ramayana/index.html, a page per kāṇḍa
 * (ramayana/<k>/index.html) and a page per sarga (ramayana/<k>/<s>.html), all
 * generated from data/ramayana/text-N.json (GRETIL's Sanskrit of the Baroda
 * critical edition, made by scripts/import-ramayana.mjs). The reader is
 * Sanskrit-only for now; the English translation will follow kāṇḍa by kāṇḍa.
 * scripts/build.mjs calls ramayanaPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "ramayana");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_rAmAyaNa.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

const KANDAS = [
    { n: 1, en: "Bāla", sa: "बालकाण्डम्",
      about: "Rāma's birth and boyhood in Ayodhyā, the sage Viśvāmitra, the bow of Śiva at Mithilā, and the wedding of Rāma and Sītā." },
    { n: 2, en: "Ayodhyā", sa: "अयोध्याकाण्डम्",
      about: "Daśaratha's vow to Kaikeyī, Rāma's exile with Sītā and Lakṣmaṇa, and Bharata's refusal of the throne." },
    { n: 3, en: "Araṇya", sa: "अरण्यकाण्डम्",
      about: "The forest years: the rākṣasas of Daṇḍaka, the abduction of Sītā by Rāvaṇa, and Rāma's search for her." },
    { n: 4, en: "Kiṣkindhā", sa: "किष्किन्धाकाण्डम्",
      about: "Rāma's alliance with Sugrīva, the death of Vālin, and the search parties sent out for Sītā." },
    { n: 5, en: "Sundara", sa: "सुन्दरकाण्डम्",
      about: "Hanumān's leap to Laṅkā, his finding of Sītā in the aśoka grove, and his report to Rāma." },
    { n: 6, en: "Yuddha", sa: "युद्धकाण्डम्",
      about: "The bridge across the sea, the war for Laṅkā, the death of Rāvaṇa, and the return to Ayodhyā." },
    { n: 7, en: "Uttara", sa: "उत्तरकाण्डम्",
      about: "Rāma's reign, the birth of Kuśa and Lava, and the close of Vālmīki's poem." },
];

export const RAMAYANA_SHOW = [
    { key: "sa", label: "Sanskrit verse", on: true },
    { key: "iast", label: "Transliteration", on: true },
];

/** The kāṇḍas, each with its sargas and verses. */
export function loadRamayana() {
    return KANDAS.map((kd) => ({ ...kd, sargas: read(`text-${kd.n}.json`).sargas }));
}

/* A verse's lines with their daṇḍas, in Devanagari or in IAST. */
const sanskrit = (vs) => vs.l.map((l, i) => toDevanagari(l) + (i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`));
const roman = (vs) => vs.l.map((l, i) => l + (i < vs.l.length - 1 ? " |" : " ||"));
const verseCount = (n) => `${n} ${n === 1 ? "verse" : "verses"}`;

export function ramayanaPages({ esc, seoLines, headerLines }) {
    const kandas = loadRamayana();
    const pages = {};
    const allSargas = kandas.flatMap((kd) => kd.sargas.map((s) => ({ k: kd.n, kd, s })));
    const total = allSargas.reduce((a, { s }) => a + s.verses.length, 0);

    const page = (file, { title, description, body, bodyClass = "" }) => {
        const up = "../".repeat(file.split("/").length - 1);
        const ind = (lines, n) => lines.map((l) => " ".repeat(n) + l).join("\n");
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
            `    <script src="${up}ramayana.js" defer></script>`,
            `</head>`,
            `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ind(headerLines(file, "ramayana/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const saCredit = (up) => `Sanskrit e-text from <a href="${GRETIL}">GRETIL</a>, data entry by Muneo Tokunaga, revised by John Smith; <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>. Shown in Devanagari and transliterated. <a href="${up}attributions.html#ramayana">About this text</a>.`;
    const showPanel = () => [
        `<details class="show">`,
        `    <summary>Choose what to show</summary>`,
        `    <div class="show-form" role="group" aria-label="What to show">`,
        `        <fieldset>`,
        `            <legend>Each verse</legend>`,
        ...RAMAYANA_SHOW.map((s) => `            <label><input type="checkbox" id="show-${s.key}"${s.on ? " checked" : ""}> ${esc(s.label)}</label>`),
        `        </fieldset>`,
        `    </div>`,
        `</details>`,
    ].join("\n");
    const counts = kandas.map((kd) => kd.sargas.map((s) => s.verses.map((v) => `${v.id}:${v.v}`).join(" ")));

    /* ---- sarga pages ---- */
    allSargas.forEach(({ k, kd, s }, i) => {
        const file = `ramayana/${k}/${s.n}.html`, up = "../../";
        const prev = allSargas[i - 1], next = allSargas[i + 1];
        const href = (x) => (x.k === k ? `${x.s.n}.html` : `../${x.k}/${x.s.n}.html`);
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.k}.${prev.s.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.k}.${next.s.n} →</a>` : `<span class="next"></span>`;
        const verses = s.verses.map((vs) => {
            const saLines = sanskrit(vs).map(esc).join("<br>");
            const iaLines = roman(vs).map(esc).join("<br>");
            return `<div class="bv" id="${vs.id}">
<p class="bv-n"><a href="#${vs.id}">${k}.${s.n}.${esc(vs.v)}</a></p>
<div class="bv-body">
<div class="bv-sa">
<p class="sloka" lang="sa" data-show="sa">${saLines}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${iaLines}</p>
</div>
</div>
</div>`;
        }).join("\n");
        const body = `<main class="page reader bhp-chapter rm-sarga">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Rāmāyaṇa</a> › <a href="index.html">${esc(kd.en)}</a> › Sarga ${s.n}</nav>
<div class="reader-grid">
<aside class="reader-side" aria-label="Reading options">
${showPanel()}
<div class="jump" role="group" data-kandas="${kandas.map((x) => x.sargas.length).join(",")}" data-kanda="${k}" data-sarga="${s.n}" data-verses="${esc(counts[k - 1][s.n - 1])}" aria-label="Go to a kāṇḍa, sarga or verse" hidden>
    <label>Kāṇḍa <select name="k"></select></label>
    <label>Sarga <select name="s"></select></label>
    <label>Verse <select name="v"></select></label>
</div>
</aside>
<article class="reader-main">
<header class="verse-head">
${prevA}
<h1>Rāmāyaṇa <span class="ref">${k}.${s.n}</span> <span class="ref-sa" lang="sa">${devNum(k)}.${devNum(s.n)}</span></h1>
${nextA}
</header>
<p class="ch-sub">Kāṇḍa ${k} (${esc(kd.en)}), sarga ${s.n}: ${verseCount(s.verses.length)}. The English translation of this sarga has not been made yet.</p>
<div class="bverses no-en">
${verses}
</div>
<footer class="bhp-credits">
<p class="lic">${saCredit(up)}</p>
</footer>
</article>
</div>
</main>`;
        pages[file] = page(file, {
            title: `Rāmāyaṇa ${k}.${s.n} · Indology 101`,
            description: `Rāmāyaṇa ${k}.${s.n}: kāṇḍa ${k} (${kd.en}), sarga ${s.n}, all ${verseCount(s.verses.length)} in Sanskrit and transliteration.`,
            body,
            bodyClass: "reader-page",
        });
    });

    /* ---- kāṇḍa pages ---- */
    for (const kd of kandas) {
        const k = kd.n, file = `ramayana/${k}/index.html`;
        const items = kd.sargas.map((s) => {
            const first = s.verses[0];
            return `<li><a href="${s.n}.html"><span class="n">${k}.${s.n}</span> <span class="first" lang="sa">${esc(toDevanagari(first.l[0]))}</span> <span class="count">${verseCount(s.verses.length)}</span></a></li>`;
        }).join("\n");
        const count = kd.sargas.reduce((a, s) => a + s.verses.length, 0);
        const prevK = k > 1 ? `<a class="prev" rel="prev" href="../${k - 1}/index.html">← Kāṇḍa ${k - 1}</a>` : `<span class="prev"></span>`;
        const nextK = k < 7 ? `<a class="next" rel="next" href="../${k + 1}/index.html">Kāṇḍa ${k + 1} →</a>` : `<span class="next"></span>`;
        const body = `<main class="page chapter-page bhp-book rm-book">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Rāmāyaṇa</a> › Kāṇḍa ${k}: ${esc(kd.en)}</nav>
<h1>Kāṇḍa ${k}: ${esc(kd.en)} <span class="name-sa" lang="sa">${kd.sa}</span></h1>
<p class="lede">${esc(kd.about)}</p>
<p class="rm-facts">${kd.sargas.length} sargas, ${num(count)} verses. In Sanskrit and transliteration; the English translation of this kāṇḍa has not been made yet.</p>
<nav class="pager" aria-label="Kāṇḍas">${prevK}${nextK}</nav>
<ol class="verse-list">
${items}
</ol>
</main>`;
        pages[file] = page(file, {
            title: `Rāmāyaṇa, kāṇḍa ${k}: ${kd.en} · Indology 101`,
            description: `Kāṇḍa ${k} of the Rāmāyaṇa, ${kd.en}: its ${kd.sargas.length} sargas and ${num(count)} verses in Sanskrit and transliteration.`,
            body,
        });
    }

    /* ---- the index ---- */
    {
        const cards = kandas.map((kd) => {
            const count = kd.sargas.reduce((a, s) => a + s.verses.length, 0);
            return `<li><a href="${kd.n}/index.html"><span class="n">Kāṇḍa ${kd.n}: ${esc(kd.en)}</span> <span class="name-sa" lang="sa">${kd.sa}</span> <span class="count">${kd.sargas.length} sargas, ${num(count)} verses</span></a></li>`;
        }).join("\n");
        const body = `<main class="page gita-index rm-index">
<h1>Rāmāyaṇa <span class="name-sa" lang="sa">रामायणम्</span></h1>
<p class="lede">Vālmīki's Rāmāyaṇa, the first poem (ādikāvya): the story of Rāma in seven kāṇḍas, from his boyhood in Ayodhyā through exile, the abduction of Sītā and the war in Laṅkā to his reign and the close of the poem. Every sarga in the Sanskrit of the Baroda critical edition, with a transliteration.</p>
<ol class="chapter-list rm-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text of the critical edition (data entry by Muneo Tokunaga, revised by John Smith), distributed under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>; the reader's pages are shared under the same licence. The sarga and verse numbers are the critical edition's, which is shorter than the vulgate. The family trees cite the Rāmāyaṇa by Ralph T. H. Griffith's book and canto, which follow the vulgate, and those citations are left as they are; the numbers differ in places. The English translation has not been made yet; the public-domain translations of Manmatha Nath Dutt and Griffith are linked in <a href="../attributions.html#ramayana">Attributions</a>.</p>
</section>
</main>`;
        pages["ramayana/index.html"] = page("ramayana/index.html", {
            title: "Rāmāyaṇa · Indology 101",
            description: `The Rāmāyaṇa of Vālmīki, sarga by sarga: all ${num(total)} verses in ${allSargas.length} sargas across seven kāṇḍas, in Sanskrit and transliteration from the critical edition.`,
            body,
        });
    }
    return pages;
}

/** Rows for the site search: one per sarga ("r"). */
export function ramayanaSearchRows() {
    const rows = [];
    for (const kd of loadRamayana()) {
        for (const s of kd.sargas) {
            const first = s.verses[0];
            rows.push(["r", `Rāmāyaṇa ${kd.n}.${s.n}`, toDevanagari(first.l[0]), "", `Kāṇḍa ${kd.n} (${kd.en}), sarga ${s.n}: ${verseCount(s.verses.length)}.`, `ramayana/${kd.n}/${s.n}.html`, first.l.join(" ")]);
        }
    }
    return rows;
}
