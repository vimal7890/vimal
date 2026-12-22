/* The Bhāgavata Purāṇa reader: bhagavata/index.html, a page per book
 * (bhagavata/<b>/index.html) and a page per chapter (bhagavata/<b>/<c>.html), all
 * generated from data/bhagavata/: text-NN.json (GRETIL's Sanskrit, made by
 * scripts/import-bhagavata.mjs), en-NN.json (the English translation, where it has
 * been made; see attributions.html) and audio.json (the chanted recording).
 * scripts/build.mjs calls bhagavataPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "bhagavata");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
const pad = (n) => String(n).padStart(2, "0");
const num = (n) => n.toLocaleString("en-GB");
const words = (s) => s.trim().split(/\s+/).filter(Boolean);

const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const BOOK_SA = ["प्रथमः", "द्वितीयः", "तृतीयः", "चतुर्थः", "पञ्चमः", "षष्ठः", "सप्तमः", "अष्टमः", "नवमः", "दशमः", "एकादशः", "द्वादशः"].map((o) => `${o} स्कन्धः`);
const BOOK_EN = ["Creation", "The Cosmic Manifestation", "The Status Quo", "The Creation of the Fourth Order", "The Creative Impetus", "The Prescribed Duties for Mankind", "The Science of God", "The Withdrawal of the Cosmic Manifestation", "The Liberation", "The Summum Bonum", "The General History of the Lord", "The Age of Deterioration"];
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bhAgavatapurANa.xml";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const PDM = "https://creativecommons.org/publicdomain/mark/1.0/";

export const BHP_SHOW = [
    { key: "sa", label: "Sanskrit verse", on: true },
    { key: "iast", label: "Transliteration", on: true },
    { key: "en", label: "English translation", on: true },
];

/** The books, each with its chapters and, where made, the English. */
export function loadBhagavata() {
    const books = [];
    for (let b = 1; b <= 12; b++) {
        const t = read(`text-${pad(b)}.json`);
        const enFile = path.join(dataDir, `en-${pad(b)}.json`);
        const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).chapters : {};
        books.push({ n: b, chapters: t.chapters.map((ch) => ({ ...ch, en: en[String(ch.n)] || null })) });
    }
    return books;
}

/* A verse's half-lines with their daṇḍas, in Devanagari or in IAST. */
const sanskrit = (vs) => vs.l.map((l, i) => toDevanagari(l) + (i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`));
const roman = (vs) => vs.l.map((l, i) => l + (i < vs.l.length - 1 ? " |" : " ||"));

export function bhagavataPages({ esc, seoLines, headerLines }) {
    const books = loadBhagavata();
    const audio = read("audio.json");
    const verseAudio = read("verse-audio.json");
    const pages = {};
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
            `    <script src="${up}bhagavata.js" defer></script>`,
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
        const key = `${b}.${c}`;
        const a = audio.chapters[key];
        if (!a) return "";
        return `<section class="listen" aria-labelledby="h-listen">
<h2 id="h-listen">Listen</h2>
<p>The chapter chanted in Sanskrit by ${esc(audio.reader)} (${esc(a.length)}).</p>
<audio controls preload="none" src="https://archive.org/download/${audio.item}/${a.file}"></audio>
<p class="lic">Recording from the <a href="https://archive.org/details/${audio.item}">Internet Archive</a>, <a href="${audio.licenseurl}">${esc(audio.licence)}</a>, played as published. <a href="${up}attributions.html#bhagavata">Attributions</a>.</p>
</section>`;
    };
    // A recording cut into several files has `parts`, each beginning at a verse.
    const partsOf = (timed) => timed.parts || [{ file: timed.file, duration: timed.duration }];
    const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
    const listenByVerse = (ch, b, c, up) => {
        const timed = verseAudio.chapters[`${b}.${c}`];
        if (!timed) return "";
        const source = verseAudio.sources[timed.item];
        if (!source) throw new Error(`Missing verse-audio source ${timed.item}`);
        const parts = partsOf(timed);
        const length = clock(parts.reduce((sum, part) => sum + part.duration, 0));
        // Verses the reader leaves out have no timings; the page says which.
        const left = ch.verses.filter((vs) => (timed.missing || []).includes(vs.id)).map((vs) => esc(vs.v));
        const gap = !left.length ? "" : ` ${left.length > 1 ? `Verses ${left.slice(0, -1).join(", ")} and ${left[left.length - 1]} are` : `Verse ${left[0]} is`} not chanted, or not in full, in this recording.`;
        const players = parts.map((part, i) => {
            const src = `https://archive.org/download/${encodeURIComponent(timed.item)}/${part.file.split("/").map(encodeURIComponent).join("/")}`;
            if (parts.length === 1) return `<audio controls preload="none" data-verse-audio src="${src}"></audio>`;
            const inPart = ch.verses.filter((vs) => timed.verses[vs.id] && (timed.verses[vs.id].part || 0) === i);
            const label = `Part ${i + 1}, verses ${esc(inPart[0].v)}–${esc(inPart[inPart.length - 1].v)}`;
            return `<p class="audio-part">${label} (${clock(part.duration)})</p>
<audio controls preload="none" data-verse-audio aria-label="${label}" src="${src}"></audio>`;
        }).join("\n");
        return `<section class="listen verse-listen" aria-labelledby="h-listen-verses">
<h2 id="h-listen-verses">Listen by verse</h2>
<p>The chapter chanted in Sanskrit by ${esc(source.reader)} (${length}).</p>
${players}
<p class="verse-audio-hint">Word timings are approximate. Click any Sanskrit or transliteration word to play from there to the end of its verse.${gap}</p>
<p class="audio-status" aria-live="polite"></p>
<p class="lic">Recording from the <a href="${esc(source.url)}">Internet Archive</a>. Its uploader marks it <a href="${esc(source.licenseurl)}">${esc(source.licence)}</a>; that rights claim has not been independently verified. The recording is streamed as published. <a href="${up}attributions.html#bhagavata">Attributions</a>.</p>
</section>`;
    };

    const timedWords = (text, devanagari, nextIndex, esc) => {
        const groups = [];
        for (const word of words(text)) {
            const converted = devanagari ? toDevanagari(word) : word;
            const last = groups[groups.length - 1];
            if (devanagari && last && (last.joinsNext || /^[’‘']/.test(word))) {
                last.words.push(word);
                last.to = nextIndex.value;
                last.joinsNext = converted.endsWith("्");
            } else {
                groups.push({
                    words: [word],
                    from: nextIndex.value,
                    to: nextIndex.value,
                    joinsNext: devanagari && converted.endsWith("्"),
                });
            }
            nextIndex.value++;
        }
        const rendered = groups.map((group) => devanagari
            ? toDevanagari(group.words.join(" "))
            : group.words.join(" ")).join(" ");
        if (devanagari && rendered !== toDevanagari(text)) {
            throw new Error("Word highlighting changed the Sanskrit rendering");
        }
        return groups.map((group) => {
            const text = devanagari ? toDevanagari(group.words.join(" ")) : group.words.join(" ");
            return `<span class="chant-word" data-from="${group.from}" data-to="${group.to}">${esc(text)}</span>`;
        }).join(" ");
    };
    const showPanel = () => [
        `<details class="show">`,
        `    <summary>Choose what to show</summary>`,
        `    <div class="show-form" role="group" aria-label="What to show">`,
        `        <fieldset>`,
        `            <legend>Each verse</legend>`,
        ...BHP_SHOW.map((s) => `            <label><input type="checkbox" id="show-${s.key}"${s.on ? " checked" : ""}> ${esc(s.label)}</label>`),
        `        </fieldset>`,
        `    </div>`,
        `</details>`,
    ].join("\n");
    const counts = books.map((bk) => bk.chapters.map((ch) => ch.verses.map((v) => `${v.id}:${v.v}`).join(" ")));

    /* ---- chapter pages ---- */
    allChapters.forEach(({ b, ch }, i) => {
        const c = ch.n, file = `bhagavata/${b}/${c}.html`, up = "../../";
        const timedChapter = verseAudio.chapters[`${b}.${c}`];
        const prev = allChapters[i - 1], next = allChapters[i + 1];
        const href = (x) => (x.b === b ? `${x.ch.n}.html` : `../${x.b}/${x.ch.n}.html`);
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.b}.${prev.ch.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.b}.${next.ch.n} →</a>` : `<span class="next"></span>`;
        const en = ch.en;
        if (timedChapter) {
            const source = verseAudio.sources[timedChapter.item];
            if (!source || source.licenseurl !== PDM || !source.reader || !source.url
                || partsOf(timedChapter).some((part) => !part.file || !Number.isFinite(part.duration))
                || !Number.isFinite(timedChapter.transcriptError) || timedChapter.transcriptError > 0.22) {
                throw new Error(`Bhāgavata ${b}.${c}: invalid verse-audio source`);
            }
            let part = 0;
            const left = timedChapter.missing || [];
            if (left.some((id) => timedChapter.verses[id] || !ch.verses.some((vs) => vs.id === id))) {
                throw new Error(`Bhāgavata ${b}.${c}: a verse marked missing has timings or does not exist`);
            }
            for (const vs of ch.verses) {
                if (left.includes(vs.id)) continue;
                const timing = timedChapter.verses[vs.id];
                // Verses run through the parts in order.
                if (timing && (timing.part || 0) !== part && (timing.part || 0) !== ++part) {
                    throw new Error(`Bhāgavata ${b}.${c}: ${vs.id} is in the wrong part of the recording`);
                }
                const duration = partsOf(timedChapter)[part]?.duration;
                const count = (vs.sp ? words(vs.sp).length : 0) + vs.l.reduce((n, line) => n + words(line).length, 0);
                if (!timing || !Array.isArray(timing.starts) || timing.starts.length !== count) {
                    throw new Error(`Bhāgavata ${b}.${c}: missing or mismatched timing for ${vs.id}`);
                }
                if (timing.starts.some((time, index) => !Number.isFinite(time) || time < 0 || !(time < duration) || (index > 0 && time < timing.starts[index - 1]))
                    || !Number.isFinite(timing.end) || timing.end <= timing.starts[0] || !(timing.end <= duration)) {
                    throw new Error(`Bhāgavata ${b}.${c}: invalid timing bounds for ${vs.id}`);
                }
            }
        }
        const verses = ch.verses.map((vs) => {
            const t = en && en[vs.id];
            const timing = timedChapter?.verses[vs.id];
            const saIndex = { value: 0 }, iaIndex = { value: 0 };
            const saSpeaker = vs.sp && timing ? timedWords(vs.sp, true, saIndex, esc)
                : vs.sp ? esc(toDevanagari(vs.sp)) : "";
            const iaSpeaker = vs.sp && timing ? timedWords(vs.sp, false, iaIndex, esc)
                : vs.sp ? esc(vs.sp) : "";
            const sp = vs.sp ? `<p class="speaker" lang="sa" data-show="sa">${saSpeaker}</p>\n<p class="speaker" lang="sa-Latn" data-show="iast">${iaSpeaker}</p>\n` : "";
            const saLines = timing
                ? vs.l.map((line, i) => `${timedWords(line, true, saIndex, esc)}${i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`}`).join("<br>")
                : sanskrit(vs).map(esc).join("<br>");
            const iaLines = timing
                ? vs.l.map((line, i) => `${timedWords(line, false, iaIndex, esc)}${i < vs.l.length - 1 ? " |" : " ||"}`).join("<br>")
                : roman(vs).map(esc).join("<br>");
            const expectedWords = (vs.sp ? words(vs.sp).length : 0) + vs.l.reduce((n, line) => n + words(line).length, 0);
            if (timing && (timing.starts.length !== expectedWords || saIndex.value !== expectedWords || iaIndex.value !== expectedWords)) {
                throw new Error(`Bhāgavata ${b}.${c}.${vs.v}: timing word count does not match the verse`);
            }
            const timeAttrs = timing
                ? ` data-times="${esc(JSON.stringify(timing.starts))}" data-end="${esc(String(timing.end))}"${timing.part ? ` data-part="${timing.part}"` : ""}`
                : "";
            return `<div class="bv${vs.prose ? " prose" : ""}" id="${vs.id}"${timeAttrs}>
<p class="bv-n"><a href="#${vs.id}">${b}.${c}.${esc(vs.v)}</a></p>
<div class="bv-body">
<div class="bv-sa">
${sp}<p class="sloka" lang="sa" data-show="sa">${saLines}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${iaLines}</p>
</div>${t ? `
<div class="bv-en" data-show="en">
<p>${t.sp ? `<span class="sp">${esc(t.sp)}</span> ` : ""}${esc(t.en)}</p>
</div>` : ""}
</div>
</div>`;
        }).join("\n");
        const notes = (ch.notes || []).length
            ? `<div class="ch-notes"><p>${ch.notes.map(esc).join(" ")}</p></div>`
            : "";
        const audioSections = [listen(b, c, up), listenByVerse(ch, b, c, up)]
            .filter(Boolean).join("\n");
        const first = ch.verses[0];
        const firstEn = en && en[first.id] && en[first.id].en;
        const body = `<main class="page reader bhp-chapter">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Bhāgavata Purāṇa</a> › <a href="index.html">Book ${b}</a> › Chapter ${c}</nav>
<div class="reader-grid">
<aside class="reader-side" aria-label="Reading options">
${showPanel()}
<div class="jump" role="group" data-books="${books.map((bk) => bk.chapters.length).join(",")}" data-book="${b}" data-chapter="${c}" data-verses="${esc(counts[b - 1][c - 1])}" aria-label="Go to a book, chapter or verse" hidden>
    <label>Book <select name="b"></select></label>
    <label>Chapter <select name="c"></select></label>
    <label>Verse <select name="v"></select></label>
</div>
</aside>
<article class="reader-main">
<header class="verse-head">
${prevA}
<h1>Bhāgavata Purāṇa <span class="ref">${b}.${c}</span> <span class="ref-sa" lang="sa">${devNum(b)}.${devNum(c)}</span></h1>
${nextA}
</header>
<p class="ch-sub">Book ${b}, chapter ${c}: ${ch.verses.length} verses.${en ? "" : " The English translation of this chapter has not been made yet."}</p>
${audioSections}
${notes}
<div class="bverses${en ? "" : " no-en"}">
${verses}
</div>
<footer class="bhp-credits">
<p class="lic">${saCredit}</p>
${en ? `<p class="lic">${enCredit(up)}</p>` : ""}
</footer>
</article>
</div>
</main>`;
        pages[file] = page(file, {
            title: `Bhāgavata Purāṇa ${b}.${c} · Indology 101`,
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
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Bhāgavata Purāṇa</a> › Book ${b}</nav>
<h1>Book ${b}: ${esc(BOOK_EN[b - 1])} <span class="name-sa" lang="sa">${BOOK_SA[b - 1]}</span></h1>
<p class="lede">${bk.chapters.length} chapters, ${num(verses)} verses. ${done === bk.chapters.length ? "Every chapter has an English translation." : done ? `${done} of its chapters have an English translation so far.` : "In Sanskrit and transliteration; the English translation of this book has not been made yet."}</p>
<nav class="pager" aria-label="Books">${prevB}${nextB}</nav>
<ol class="verse-list">
${items}
</ol>
</main>`;
        pages[file] = page(file, {
            title: `Bhāgavata Purāṇa, book ${b} · Indology 101`,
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
        const body = `<main class="page gita-index bhp-index">
<h1>Bhāgavata Purāṇa <span class="name-sa" lang="sa">श्रीमद्भागवतपुराणम्</span></h1>
<p class="lede">The Purāṇa of the Lord's devotees, told by Śuka to King Parīkṣit on the banks of the Gaṅgā: the creation, the avatāras, the lines of kings, the life of Kṛṣṇa in its tenth book, and, in its twelfth, the coming of the Kali Yuga.</p>
<ol class="chapter-list bhp-books">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL's e-text, which its editors mark as under revision: where it skips or repeats a verse number, the chapter says so. The English is a new translation made for this site by Claude, an AI model, verse by verse from that Sanskrit; it has not been checked by a scholar. Manda Kulkarni's chapter recording is available for every chapter. Selected chapters also have word-synchronized playback from Dr. M. V. R. Sharma's PDM-marked recordings. The one public-domain English translation, Manmatha Nath Dutt's prose version of 1895–96, survives in scans of <a href="https://archive.org/details/in.ernet.dli.2015.272582">books 1 to 6</a> and of <a href="https://archive.org/details/india.history.resource.40625">books 7 to 9 and part of 10</a>. A Sanskrit commentary with a licence that allows it here has not been found yet. See <a href="../attributions.html#bhagavata">Attributions</a> for all of it.</p>
</section>
</main>`;
        pages["bhagavata/index.html"] = page("bhagavata/index.html", {
            title: "Bhāgavata Purāṇa · Indology 101",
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
