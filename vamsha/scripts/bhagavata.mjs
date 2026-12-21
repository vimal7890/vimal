/* The Bhāgavata Purāṇa reader: bhagavata/index.html, a page per book
 * (bhagavata/<b>/index.html) and a page per chapter (bhagavata/<b>/<c>.html), all
 * generated from data/bhagavata/: text-NN.json (GRETIL's Sanskrit, made by
 * scripts/import-bhagavata.mjs), en-NN.json (the English translation, where it has
 * been made; see attributions.html) and audio.json (the chanted recording).
 * scripts/build.mjs calls bhagavataPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ANVAYA_CREDIT, ANVAYA_SHOW, anvayaHtml, loadAnvaya } from "./anvaya.mjs";
import { bhagavataVerses } from "./anvaya-texts.mjs";
import { bhagavataNotes, noteHtml } from "./notes.mjs";
import { toDevanagari } from "./translit.mjs";
import { crumbs, readerBar } from "./reader.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "bhagavata");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
const pad = (n) => String(n).padStart(2, "0");
const num = (n) => n.toLocaleString("en-GB");

const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const BOOK_SA = ["प्रथमः", "द्वितीयः", "तृतीयः", "चतुर्थः", "पञ्चमः", "षष्ठः", "सप्तमः", "अष्टमः", "नवमः", "दशमः", "एकादशः", "द्वादशः"].map((o) => `${o} स्कन्धः`);
const BOOK_EN = ["Creation", "The Cosmic Manifestation", "The Status Quo", "The Creation of the Fourth Order", "The Creative Impetus", "The Prescribed Duties for Mankind", "The Science of God", "The Withdrawal of the Cosmic Manifestation", "The Liberation", "The Summum Bonum", "The General History of the Lord", "The Age of Deterioration"];
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bhAgavatapurANa.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

export const BHP_SHOW = [
    { key: "sa", label: "Sanskrit verse", on: true },
    { key: "iast", label: "Transliteration", on: true },
    ANVAYA_SHOW,
    { key: "en", label: "English translation", on: true },
];

let books = null;
/** The books, each with its chapters and, where made, the English and the anvaya. */
export function loadBhagavata() {
    if (books) return books;
    books = [];
    const noted = bhagavataNotes();
    for (let b = 1; b <= 12; b++) {
        const t = read(`text-${pad(b)}.json`);
        const enFile = path.join(dataDir, `en-${pad(b)}.json`);
        const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).chapters : {};
        books.push({ n: b, chapters: t.chapters.map((ch) => ({ ...ch, en: en[String(ch.n)] || null, anvaya: loadAnvaya("bhagavata", `${b}.${ch.n}`, bhagavataVerses(ch, noted[`${b}.${ch.n}`])) })) });
    }
    return books;
}

/* A verse's half-lines with their daṇḍas, in Devanagari or in IAST. */
const sanskrit = (vs) => vs.l.map((l, i) => toDevanagari(l) + (i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`));
const roman = (vs) => vs.l.map((l, i) => l + (i < vs.l.length - 1 ? " |" : " ||"));

export function bhagavataPages({ esc, seoLines, headerLines }) {
    const books = loadBhagavata();
    const audio = read("audio.json");
    const pages = {};
    const allNotes = bhagavataNotes();
    const allChapters = books.flatMap((bk) => bk.chapters.map((ch) => ({ b: bk.n, ch })));
    const total = allChapters.reduce((a, { ch }) => a + ch.verses.length, 0);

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
            ind(headerLines(file, "bhagavata/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const enCredit = (up) => `English translated from GRETIL's Sanskrit by Claude, an AI model made by Anthropic, for this site; not checked by a scholar, and to be read with the Sanskrit. <a href="${up}attributions.html#bhagavata">About the translation</a>.`;
    const saCredit = `Sanskrit e-text from <a href="${GRETIL}">GRETIL</a>, data entry by Ulrich Stiehl; <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>. Shown in Devanagari and transliterated.`;
    const listen = (b, c, up) => {
        const a = audio.chapters[`${b}.${c}`];
        if (!a) return "";
        return `<details class="listen">
<summary>Listen <span class="by">chanted in Sanskrit by ${esc(audio.reader)} (${esc(a.length)})</span></summary>
<audio controls preload="none" src="https://archive.org/download/${audio.item}/${a.file}"></audio>
<p class="lic">Recording from the <a href="https://archive.org/details/${audio.item}">Internet Archive</a>, <a href="${audio.licenseurl}">${esc(audio.licence)}</a>, played as published. <a href="${up}attributions.html#bhagavata">Attributions</a>.</p>
</details>`;
    };
    const counts = books.map((bk) => bk.chapters.map((ch) => ch.verses.map((v) => `${v.id}:${v.v}`).join(" ")));

    /* ---- chapter pages ---- */
    allChapters.forEach(({ b, ch }, i) => {
        const c = ch.n, file = `bhagavata/${b}/${c}.html`, up = "../../";
        const prev = allChapters[i - 1], next = allChapters[i + 1];
        const href = (x) => (x.b === b ? `${x.ch.n}.html` : `../${x.b}/${x.ch.n}.html`);
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.b}.${prev.ch.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.b}.${next.ch.n} →</a>` : `<span class="next"></span>`;
        const en = ch.en;
        const doubts = allNotes[`${b}.${c}`] || {};
        const verses = ch.verses.map((vs) => {
            const t = en && en[vs.id];
            const sp = vs.sp ? `<p class="speaker" lang="sa" data-show="sa">${esc(toDevanagari(vs.sp))}</p>\n<p class="speaker" lang="sa-Latn" data-show="iast">${esc(vs.sp)}</p>\n` : "";
            const saLines = sanskrit(vs).map(esc).join("<br>");
            const iaLines = roman(vs).map(esc).join("<br>");
            return `<div class="bv${vs.prose ? " prose" : ""}" id="${vs.id}">
<p class="bv-n"><a href="#${vs.id}">${b}.${c}.${esc(vs.v)}</a></p>
<div class="bv-body">
<div class="bv-sa">
${sp}<p class="sloka" lang="sa" data-show="sa">${saLines}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${iaLines}</p>
</div>${t ? `
<div class="bv-en" data-show="en">
<p>${t.sp ? `<span class="sp">${esc(t.sp)}</span> ` : ""}${esc(t.en)}${doubts[vs.id] ? ` <a class="nref" href="#note-${vs.id}" aria-label="Note on the text of ${b}.${c}.${esc(vs.v)}">note</a>` : ""}</p>
</div>` : ""}
</div>${ch.anvaya ? `
<div class="bv-anvaya" data-show="anvaya">
<p class="bh-h">Anvaya</p>
${anvayaHtml(ch.anvaya[vs.id], esc)}
</div>` : ""}
</div>`;
        }).join("\n");
        const notes = (ch.notes || []).length
            ? `<div class="ch-notes"><p>${ch.notes.map(esc).join(" ")}</p></div>`
            : "";
        // where the Sanskrit is doubtful, and what the English did about it (data/bhagavata/notes.json)
        const noted = ch.verses.filter((vs) => doubts[vs.id]);
        const textNotes = noted.length ? `<section class="tnotes" id="notes" aria-labelledby="h-notes">
<h2 id="h-notes">Notes on the text</h2>
<ul>
${noted.map((vs) => `<li id="note-${vs.id}"><a href="#${vs.id}">${b}.${c}.${esc(vs.v)}</a> ${doubts[vs.id].map((n) => noteHtml(n, esc)).join(" ")}</li>`).join("\n")}
</ul>
<p class="tnotes-about"><a href="${up}attributions.html#notes">About these notes</a></p>
</section>
` : "";
        const first = ch.verses[0];
        const firstEn = en && en[first.id] && en[first.id].en;
        const body = `<main class="page reader bhp-chapter">
${readerBar({
            up: [["../index.html", "Bhāgavata Purāṇa"], ["index.html", `Book ${b}`]],
            key: "vamsha-bhagavata-show",
            groups: [["Each verse", BHP_SHOW.filter((s) => s !== ANVAYA_SHOW || ch.anvaya)]],
            jump: `data-verses="${esc(counts[b - 1][c - 1])}"`,
        })}
<article class="reader-main">
<h1>Bhāgavata Purāṇa <span class="ref">${b}.${c}</span> <span class="ref-sa" lang="sa">${devNum(b)}.${devNum(c)}</span></h1>
<p class="ch-sub">${ch.verses.length} verses.${en ? "" : " The English translation of this chapter has not been made yet."}</p>
${listen(b, c, up)}
${notes}
<div class="bverses${en ? "" : " no-en"}">
${verses}
</div>
${textNotes}<nav class="pager" aria-label="Before and after">${prevA}${nextA}</nav>
<footer class="bhp-credits">
<p class="lic">${saCredit}</p>
${en ? `<p class="lic">${enCredit(up)}</p>` : ""}${ch.anvaya ? `
<p class="lic">${ANVAYA_CREDIT(up)}</p>` : ""}
</footer>
</article>
</main>`;
        pages[file] = page(file, {
            title: `Bhāgavata Purāṇa ${b}.${c} · Hindu Library`,
            description: `Bhāgavata Purāṇa, book ${b}, chapter ${c}: all ${ch.verses.length} verses in Sanskrit and transliteration${en ? ", with an English translation" : ""}, and the chapter chanted aloud.${firstEn ? ` “${firstEn.length > 120 ? firstEn.slice(0, 120).replace(/\s\S*$/, "") + "…" : firstEn}”` : ""}`,
            body,
            bodyClass: "reader-page",
        });
    });

    /* ---- book pages ---- */
    for (const bk of books) {
        const b = bk.n, file = `bhagavata/${b}/index.html`;
        const items = bk.chapters.map((ch) => {
            const first = ch.verses[0];
            const t = ch.en && ch.en[first.id];
            const en = t ? t.en : "";
            return `<li><a href="${ch.n}.html"><span class="n">${b}.${ch.n}</span> <span class="first" lang="sa">${esc(toDevanagari(first.l[0]))}</span>${en ? ` <span class="en">${esc(en.length > 110 ? en.slice(0, 110).replace(/\s\S*$/, "") + "…" : en)}</span>` : ""} <span class="count">${ch.verses.length} verses</span></a></li>`;
        }).join("\n");
        const verses = bk.chapters.reduce((a, ch) => a + ch.verses.length, 0);
        const done = bk.chapters.filter((ch) => ch.en).length;
        const prevB = b > 1 ? `<a class="prev" rel="prev" href="../${b - 1}/index.html">← Book ${b - 1}</a>` : `<span class="prev"></span>`;
        const nextB = b < 12 ? `<a class="next" rel="next" href="../${b + 1}/index.html">Book ${b + 1} →</a>` : `<span class="next"></span>`;
        const body = `<main class="page chapter-page bhp-book">
${crumbs([["../index.html", "Bhāgavata Purāṇa"]])}
<h1>Book ${b}: ${esc(BOOK_EN[b - 1])} <span class="name-sa" lang="sa">${BOOK_SA[b - 1]}</span></h1>
<p class="lede">${bk.chapters.length} chapters, ${num(verses)} verses. ${done === bk.chapters.length ? "Every chapter has an English translation." : done ? `${done} of its chapters have an English translation so far.` : "In Sanskrit and transliteration; the English translation of this book has not been made yet."}${bk.chapters.every((ch) => ch.anvaya) ? " Every verse has its anvaya, word by word." : ""}</p>
<ol class="verse-list">
${items}
</ol>
<nav class="pager" aria-label="Books">${prevB}${nextB}</nav>
</main>`;
        pages[file] = page(file, {
            title: `Bhāgavata Purāṇa, book ${b} · Hindu Library`,
            description: `Book ${b} of the Bhāgavata Purāṇa: its ${bk.chapters.length} chapters in Sanskrit and transliteration${done ? ", with an English translation" : ""}, each chanted aloud.`,
            body,
        });
    }

    /* ---- the index ---- */
    {
        const cards = books.map((bk) => {
            const verses = bk.chapters.reduce((a, ch) => a + ch.verses.length, 0);
            const done = bk.chapters.filter((ch) => ch.en).length;
            return `<li><a href="${bk.n}/index.html"><span class="n">Book ${bk.n}: ${esc(BOOK_EN[bk.n - 1])}</span> <span class="name-sa" lang="sa">${BOOK_SA[bk.n - 1]}</span> <span class="count">${bk.chapters.length} chapters, ${num(verses)} verses${done ? (done === bk.chapters.length ? ", in English" : `, ${done} in English`) : ""}</span></a></li>`;
        }).join("\n");
        const withAnvaya = books.filter((bk) => bk.chapters.every((ch) => ch.anvaya)).map((bk) => bk.n);
        const [first, last] = [withAnvaya[0], withAnvaya.at(-1)];
        const reached = first === last ? `book ${first}`
            : last - first === withAnvaya.length - 1 ? `books ${first} to ${last}` // no gap between them
                : `books ${withAnvaya.slice(0, -1).join(", ")} and ${last}`;
        const body = `<main class="page gita-index bhp-index">
<h1>Bhāgavata Purāṇa <span class="name-sa" lang="sa">श्रीमद्भागवतपुराणम्</span></h1>
<p class="lede">The Purāṇa of the Lord's devotees, told by Śuka to King Parīkṣit on the banks of the Gaṅgā: the creation, the avatāras, the lines of kings, the life of Kṛṣṇa in its tenth book, and, in its twelfth, the coming of the Kali Yuga.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text, which its editors mark as under revision: where it skips or repeats a verse number, the chapter says so. The English is a new translation made for this site by Claude, an AI model, verse by verse from that Sanskrit; it has not been checked by a scholar.${withAnvaya.length ? ` The anvaya, a verse's words in prose order, each with its meaning, was made in the same way, and ${withAnvaya.length === books.length ? "covers all twelve books" : `so far has reached ${reached}`}.` : ""} The recording is Manda Kulkarni's chanting of every chapter. The one public-domain English translation, Manmatha Nath Dutt's prose version of 1895–96, survives in scans of <a href="https://archive.org/details/in.ernet.dli.2015.272582">books 1 to 6</a> and of <a href="https://archive.org/details/india.history.resource.40625">books 7 to 9 and part of 10</a>. A Sanskrit commentary with a licence that allows it here has not been found yet. See <a href="../attributions.html#bhagavata">Attributions</a> for all of it.</p>
</section>
</main>`;
        pages["bhagavata/index.html"] = page("bhagavata/index.html", {
            title: "Bhāgavata Purāṇa · Hindu Library",
            description: `The Bhāgavata Purāṇa chapter by chapter: all ${num(total)} verses in Sanskrit and transliteration, an English translation, and every chapter chanted aloud.`,
            body,
        });
    }
    return pages;
}

/** Rows for the site search: one per chapter ("b"). */
export function bhagavataSearchRows() {
    const rows = [];
    for (const bk of loadBhagavata()) {
        for (const ch of bk.chapters) {
            const first = ch.verses[0];
            const t = ch.en && ch.en[first.id];
            const en = t ? t.en : "";
            rows.push(["b", `Bhāgavata Purāṇa ${bk.n}.${ch.n}`, toDevanagari(first.l[0]), "", `${en ? (en.length > 200 ? en.slice(0, 200).replace(/\s\S*$/, "") + "…" : en) + " " : ""}Book ${bk.n}, chapter ${ch.n}: ${ch.verses.length} verses.`, `bhagavata/${bk.n}/${ch.n}.html`, first.l.join(" ")]);
        }
    }
    return rows;
}
