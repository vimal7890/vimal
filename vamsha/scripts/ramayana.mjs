/* The Rāmāyaṇa reader: ramayana/index.html, a page per kāṇḍa
 * (ramayana/<k>/index.html) and a page per sarga (ramayana/<k>/<s>.html), all
 * generated from data/ramayana/text-N.json (GRETIL's Sanskrit of the Baroda
 * critical edition, made by scripts/import-ramayana.mjs) and en-N.json (M. N.
 * Dutt's English, {"sargas": {"<sarga>": [{"v": [first, last], "en"}]}}: he wrote
 * prose, so a passage may cover several verses, which are then shown together).
 * scripts/build.mjs calls ramayanaPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";
import { crumbs, englishRuns, readerBar } from "./reader.mjs";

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
    { key: "en", label: "English translation", on: true },
];

/** The kāṇḍas, each with its sargas and verses. */
export function loadRamayana() {
    return KANDAS.map((kd) => {
        const en = read(`en-${kd.n}.json`).sargas;
        const sargas = read(`text-${kd.n}.json`).sargas;
        const extra = Object.keys(en).filter((n) => !sargas.some((s) => String(s.n) === n));
        if (extra.length) throw new Error(`ramayana/en-${kd.n}.json: there is no sarga ${extra.join(", ")}`);
        return { ...kd, sargas: sargas.map((s) => ({ ...s, runs: englishRuns(s.verses.map((v) => String(v.v)), en[s.n] || [], `Rāmāyaṇa ${kd.n}.${s.n}`) })) };
    });
}

/* A verse's lines with their daṇḍas, in Devanagari or in IAST. */
const sanskrit = (vs) => vs.l.map((l, i) => toDevanagari(l) + (i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`));
const roman = (vs) => vs.l.map((l, i) => l + (i < vs.l.length - 1 ? " |" : " ||"));
const short = (s, n) => (s.length > n ? s.slice(0, n).replace(/[\s,;:.–-]*\s\S*$/, "") + "…" : s);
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
            `    <script src="${up}reader.js" defer></script>`,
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
    const enCredit = (up) => `English by Manmatha Nath Dutt (<i>The Ramayana</i>, Calcutta, 1891–94), in the public domain, from <a href="https://www.gutenberg.org/ebooks/57265">Project Gutenberg</a>. He translates the longer vulgate text; what he has of this edition’s verses is set beside them here by a machine-assisted match. <a href="${up}attributions.html#ramayana">About the translation</a>.`;
    const counts = kandas.map((kd) => kd.sargas.map((s) => s.verses.map((v) => `${v.id}:${v.v}`).join(" ")));

    /* ---- sarga pages ---- */
    allSargas.forEach(({ k, kd, s }, i) => {
        const file = `ramayana/${k}/${s.n}.html`, up = "../../";
        const prev = allSargas[i - 1], next = allSargas[i + 1];
        const href = (x) => (x.k === k ? `${x.s.n}.html` : `../${x.k}/${x.s.n}.html`);
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.k}.${prev.s.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.k}.${next.s.n} →</a>` : `<span class="next"></span>`;
        const both = (vs) => `<p class="sloka" lang="sa" data-show="sa">${sanskrit(vs).map(esc).join("<br>")}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${roman(vs).map(esc).join("<br>")}</p>`;
        const verses = s.runs.map(({ from, to, en }) => {
            const run = s.verses.slice(from, to + 1), a = run[0], z = run[run.length - 1];
            const one = run.length === 1;
            return `<div class="bv"${one ? ` id="${a.id}"` : ""}>
<p class="bv-n"><a href="#${a.id}">${k}.${s.n}.${esc(a.v)}${one ? "" : `–${esc(z.v)}`}</a></p>
<div class="bv-body">
<div class="bv-sa">
${one ? both(a) : run.map((vs) => `<div class="bv-part" id="${vs.id}">
${both(vs)}
</div>`).join("\n")}
</div>${en ? `
<div class="bv-en" data-show="en">
<p>${esc(en)}</p>
</div>` : ""}
</div>
</div>`;
        }).join("\n");
        const body = `<main class="page reader bhp-chapter rm-sarga">
${readerBar({
            up: [["../index.html", "Rāmāyaṇa"], ["index.html", esc(kd.en)]],
            key: "vamsha-ramayana-show",
            groups: [["Each verse", RAMAYANA_SHOW]],
            jump: `data-verses="${esc(counts[k - 1][s.n - 1])}"`,
        })}
<article class="reader-main">
<h1>Rāmāyaṇa <span class="ref">${k}.${s.n}</span> <span class="ref-sa" lang="sa">${devNum(k)}.${devNum(s.n)}</span></h1>
<p class="ch-sub">${verseCount(s.verses.length)}.</p>
<div class="bverses">
${verses}
</div>
<nav class="pager" aria-label="Before and after">${prevA}${nextA}</nav>
<footer class="bhp-credits">
<p class="lic">${saCredit(up)}</p>
<p class="lic">${enCredit(up)}</p>
</footer>
</article>
</main>`;
        pages[file] = page(file, {
            title: `Rāmāyaṇa ${k}.${s.n} · Indic Library`,
            description: `Rāmāyaṇa ${k}.${s.n}: kāṇḍa ${k} (${kd.en}), sarga ${s.n}, all ${verseCount(s.verses.length)} in Sanskrit, transliteration and English.${s.runs[0].en ? ` ${short(s.runs[0].en, 80)}` : ""}`,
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
${crumbs([["../index.html", "Rāmāyaṇa"]])}
<h1>Kāṇḍa ${k}: ${esc(kd.en)} <span class="name-sa" lang="sa">${kd.sa}</span></h1>
<p class="lede">${esc(kd.about)}</p>
<p class="rm-facts">${kd.sargas.length} sargas, ${num(count)} verses. In Sanskrit, transliteration and English.</p>
<ol class="verse-list">
${items}
</ol>
<nav class="pager" aria-label="Kāṇḍas">${prevK}${nextK}</nav>
</main>`;
        pages[file] = page(file, {
            title: `Rāmāyaṇa, kāṇḍa ${k}: ${kd.en} · Indic Library`,
            description: `Kāṇḍa ${k} of the Rāmāyaṇa, ${kd.en}: its ${kd.sargas.length} sargas and ${num(count)} verses in Sanskrit, transliteration and English.`,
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
<p class="lede">Vālmīki's Rāmāyaṇa, the first poem (ādikāvya): the story of Rāma in seven kāṇḍas, from his boyhood in Ayodhyā through exile, the abduction of Sītā and the war in Laṅkā to his reign and the close of the poem. Every sarga in the Sanskrit of the Baroda critical edition, with a transliteration and Manmatha Nath Dutt’s English.</p>
<ol class="chapter-list rm-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text of the critical edition (data entry by Muneo Tokunaga, revised by John Smith), distributed under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>; the reader's pages are shared under the same licence. The sarga and verse numbers are the critical edition's, which is shorter than the vulgate. The family trees cite the Rāmāyaṇa by Ralph T. H. Griffith's book and canto, which follow the vulgate, and those citations are left as they are; the numbers differ in places. The English is Manmatha Nath Dutt’s prose of 1891–94. He translated the vulgate, so a passage here and there follows other words than the Sanskrit beside it, and where a sentence of his covers several verses they stand together. See <a href="../attributions.html#ramayana">Attributions</a>.</p>
</section>
</main>`;
        pages["ramayana/index.html"] = page("ramayana/index.html", {
            title: "Rāmāyaṇa · Indic Library",
            description: `The Rāmāyaṇa of Vālmīki, sarga by sarga: all ${num(total)} verses in ${allSargas.length} sargas across seven kāṇḍas, in Sanskrit from the critical edition, transliteration and M. N. Dutt’s English.`,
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
            rows.push(["r", `Rāmāyaṇa ${kd.n}.${s.n}`, toDevanagari(first.l[0]), "", s.runs[0].en ? short(s.runs[0].en, 100) : `Kāṇḍa ${kd.n} (${kd.en}), sarga ${s.n}: ${verseCount(s.verses.length)}.`, `ramayana/${kd.n}/${s.n}.html`, first.l.join(" ")]);
        }
    }
    return rows;
}
