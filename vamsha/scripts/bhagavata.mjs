/* The Bhāgavata Purāṇa reader: bhagavata/index.html, a page per book
 * (bhagavata/<b>/index.html) and a page per chapter (bhagavata/<b>/<c>.html), all
 * generated from data/bhagavata/: text-NN.json (GRETIL's Sanskrit, made by
 * scripts/import-bhagavata.mjs), en-NN.json (the English translation, where it has
 * been made; see attributions.html), audio.json (the chanted recordings) and
 * sync/<b>.<c>.json (when each verse and word is chanted; scripts/align-bhagavata-audio.py).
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

const PDM = "https://creativecommons.org/publicdomain/mark/1.0/";
const words = (text) => text.split(/\s+/).filter(Boolean);
/* The words of a verse in the order they are chanted, its speaker line first. */
const chanted = (vs) => [vs.sp || "", ...vs.l].flatMap(words);
const clock = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

/* A chapter's timings, or null where no recording could be timed; stops on any that do not fit the text. */
function loadSync(b, ch) {
    const part = `${b}.${ch.n}`, file = path.join(dataDir, "sync", `${part}.json`);
    if (!fs.existsSync(file)) return null;
    const t = JSON.parse(fs.readFileSync(file, "utf8"));
    const wrong = (what) => { throw new Error(`data/bhagavata/sync/${part}.json: ${what}`); };
    const parts = t.parts || [{ src: t.src, bytes: t.bytes, duration: t.duration }];
    const known = JSON.parse(fs.readFileSync(path.join(dataDir, "audio.json"), "utf8"));
    if (t.item === known.item && t.src !== `https://archive.org/download/${known.item}/${known.chapters[part].file}`) wrong("it is not the chapter's own file");
    if (parts.some((p) => !p.src?.startsWith(`https://archive.org/download/${t.item}/`) || !(p.bytes > 0) || !(p.duration > 0))) wrong("the recording's address, size or length is missing");
    if (!(t.error <= 0.22)) wrong("the transcript is too far from the text");
    const missing = t.missing || [];
    const ids = ch.verses.map((vs) => vs.id);
    for (const id of [...missing, ...Object.keys(t.verses), ...Object.keys(t.words)]) if (!ids.includes(id)) wrong(`there is no verse ${id}`);
    let at = 0, last = 0;
    for (const vs of ch.verses) {
        const bounds = t.verses[vs.id], starts = t.words[vs.id];
        if (missing.includes(vs.id)) { if (bounds || starts) wrong(`${vs.id} is both missing and timed`); continue; }
        if (!bounds || !starts || starts.length !== chanted(vs).length) wrong(`${vs.id} does not have a time for every word`);
        const p = t.part?.[vs.id] || 0;
        if (p !== at) { if (p !== at + 1 || !parts[p]) wrong(`${vs.id} is in the wrong part`); at = p; last = 0; }
        const times = [last, ...starts, bounds[1], parts[p].duration];
        if (bounds[0] !== starts[0] || times.some((time, i) => !Number.isFinite(time) || (i && time < times[i - 1]))) wrong(`the times of ${vs.id} are out of order`);
        last = bounds[1];
    }
    return { ...t, parts, missing };
}

/* A line with each of its words marked, for follow.js. Devanagari writes some words as one. */
function timedWords(text, deva, next, esc) {
    const groups = [];
    for (const word of words(text)) {
        const last = groups[groups.length - 1];
        const open = deva && toDevanagari(word).endsWith("्");
        if (deva && last && (last.open || /^[’‘']/.test(word))) Object.assign(last, { text: `${last.text} ${word}`, to: next.i, open });
        else groups.push({ text: word, from: next.i, to: next.i, open });
        next.i++;
    }
    const show = (g) => (deva ? toDevanagari(g.text) : g.text);
    if (groups.map(show).join(" ") !== (deva ? toDevanagari(text) : words(text).join(" "))) throw new Error(`marking the words changed the Sanskrit: ${text}`);
    return groups.map((g) => `<span class="chant-word" data-from="${g.from}" data-to="${g.to}">${esc(show(g))}</span>`).join(" ");
}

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
/* The same, with the words marked. */
const sanskritTimed = (vs, next, esc) => vs.l.map((l, i) => timedWords(l, true, next, esc) + (i < vs.l.length - 1 ? " ।" : ` ॥ ${devNum(vs.v)} ॥`));
const romanTimed = (vs, next, esc) => vs.l.map((l, i) => timedWords(l, false, next, esc) + (i < vs.l.length - 1 ? " |" : " ||"));

export function bhagavataPages({ esc, seoLines, headerLines }) {
    const books = loadBhagavata();
    const audio = read("audio.json");
    const pages = {};
    if (audio.byVerse.licenseurl !== PDM) throw new Error("data/bhagavata/audio.json: the recording that is timed must be marked public domain");
    const allNotes = bhagavataNotes();
    const allChapters = books.flatMap((bk) => bk.chapters.map((ch) => ({ b: bk.n, ch })));
    const total = allChapters.reduce((a, { ch }) => a + ch.verses.length, 0);

    const page = (file, { title, description, body, bodyClass = "", follow = false }) => {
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
            ...(follow ? [`    <script src="${up}follow.js" defer></script>`] : []),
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
    const listen = (b, ch, sync, up) => {
        const c = ch.n, a = audio.chapters[`${b}.${c}`], by = audio.byVerse;
        if (!a) return "";
        // some of her files are cut short; "ends" in audio.json is the last verse in full
        const last = a.ends ? ch.verses.findIndex((vs) => vs.id === a.ends) : ch.verses.length - 1;
        if (last < 0) throw new Error(`data/bhagavata/audio.json: ${b}.${c} has no verse ${a.ends}`);
        const stops = a.ends ? ` The recording stops after verse ${esc(ch.verses[last].v)}.` : "";
        const whole = `<audio controls preload="none" src="https://archive.org/download/${audio.item}/${a.file}"></audio>
<p class="lic">Recording from the <a href="https://archive.org/details/${audio.item}">Internet Archive</a>, <a href="${audio.licenseurl}">${esc(audio.licence)}</a>, played as published. <a href="${up}attributions.html#bhagavata">Attributions</a>.</p>`;
        if (!sync) return `<details class="listen">
<summary>Listen <span class="by">chanted in Sanskrit by ${esc(audio.reader)} (${esc(a.length)})</span></summary>
${whole}
</details>`;
        // the verses the reader leaves out have no times; the page says which
        const left = ch.verses.filter((vs, i) => sync.missing.includes(vs.id) && (sync.item !== audio.item || i <= last)).map((vs) => esc(vs.v));
        const gap = !left.length ? "" : ` ${left.length > 1 ? `Verses ${left.slice(0, -1).join(", ")} and ${left[left.length - 1]} are` : `Verse ${left[0]} is`} not chanted, or not in full, in this recording.`;
        const hint = `<p class="audio-hint">The timings were made by a computer and are approximate.${gap}</p>
<p class="audio-hint audio-status" aria-live="polite"></p>`;
        const press = "with each word lit as it is chanted. Press a Sanskrit or transliterated word to hear from there to the end of its verse, or a verse's number to play on from it.";
        // where only the one recording can be used, it is the one that is timed
        if (sync.item === audio.item) return `<details class="listen">
<summary>Listen <span class="by">to the whole chapter, or verse by verse</span></summary>
<p>The chapter chanted in Sanskrit by ${esc(audio.reader)} (${esc(a.length)}), ${press}${stops}</p>
${whole.replace('preload="none"', `preload="none" data-sync="${b}.${c}"`).replace("\n", `\n${hint}\n`)}
</details>`;
        const length = clock(sync.parts.reduce((sum, p) => sum + p.duration, 0));
        const players = sync.parts.map((p, i) => {
            const player = (label) => `<audio controls preload="none" data-sync="${b}.${c}" aria-label="${label}" src="${esc(p.src)}"></audio>`;
            if (sync.parts.length === 1) return player(`Chanted by ${esc(by.reader)}`);
            const own = ch.verses.filter((vs) => sync.verses[vs.id] && (sync.part?.[vs.id] || 0) === i);
            const label = `Part ${i + 1}, verses ${esc(own[0].v)}–${esc(own[own.length - 1].v)}`;
            return `<p class="audio-hint">${label} (${clock(p.duration)})</p>\n${player(label)}`;
        }).join("\n");
        return `<details class="listen">
<summary>Listen <span class="by">to the whole chapter, or verse by verse</span></summary>
<p>The chapter chanted in Sanskrit by ${esc(audio.reader)} (${esc(a.length)}).${stops}</p>
${whole}
<p class="audio-next">The chapter chanted in Sanskrit by ${esc(by.reader)} (${length}), ${press}</p>
${players}
${hint}
<p class="lic">Recording from the <a href="https://archive.org/details/${sync.item}">Internet Archive</a>. Its uploader marks it <a href="${by.licenseurl}">${esc(by.licence)}</a>, a claim that has not been independently verified. Played as published. <a href="${up}attributions.html#bhagavata">Attributions</a>.</p>
</details>`;
    };
    const counts = books.map((bk) => bk.chapters.map((ch) => ch.verses.map((v) => `${v.id}:${v.v}`).join(" ")));

    for (const f of fs.readdirSync(path.join(dataDir, "sync"))) if (!allChapters.some(({ b, ch }) => f === `${b}.${ch.n}.json`)) throw new Error(`data/bhagavata/sync/${f}: there is no such chapter`);

    /* ---- chapter pages ---- */
    allChapters.forEach(({ b, ch }, i) => {
        const c = ch.n, file = `bhagavata/${b}/${c}.html`, up = "../../";
        const prev = allChapters[i - 1], next = allChapters[i + 1];
        const href = (x) => (x.b === b ? `${x.ch.n}.html` : `../${x.b}/${x.ch.n}.html`);
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${prev.b}.${prev.ch.n}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${next.b}.${next.ch.n} →</a>` : `<span class="next"></span>`;
        const en = ch.en;
        const doubts = allNotes[`${b}.${c}`] || {};
        const sync = loadSync(b, ch);
        const verses = ch.verses.map((vs) => {
            const t = en && en[vs.id];
            const starts = sync?.words[vs.id], sa = { i: 0 }, ia = { i: 0 };
            const saSpeaker = vs.sp && (starts ? timedWords(vs.sp, true, sa, esc) : esc(toDevanagari(vs.sp)));
            const iaSpeaker = vs.sp && (starts ? timedWords(vs.sp, false, ia, esc) : esc(vs.sp));
            const sp = vs.sp ? `<p class="speaker" lang="sa" data-show="sa">${saSpeaker}</p>\n<p class="speaker" lang="sa-Latn" data-show="iast">${iaSpeaker}</p>\n` : "";
            const saLines = (starts ? sanskritTimed(vs, sa, esc) : sanskrit(vs).map(esc)).join("<br>");
            const iaLines = (starts ? romanTimed(vs, ia, esc) : roman(vs).map(esc)).join("<br>");
            const times = !starts ? "" : ` data-times="${JSON.stringify(starts)}" data-end="${sync.verses[vs.id][1]}"${sync.part?.[vs.id] ? ` data-part="${sync.part[vs.id]}"` : ""}`;
            return `<div class="bv${vs.prose ? " prose" : ""}" id="${vs.id}"${times}>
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
${listen(b, ch, sync, up)}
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
            follow: !!sync,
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
        const timings = fs.readdirSync(path.join(dataDir, "sync")).map((f) => JSON.parse(fs.readFileSync(path.join(dataDir, "sync", f), "utf8")).item);
        const byOne = timings.filter((item) => item === audio.item).length;
        const total = Object.keys(audio.chapters).length;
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
<p>The Sanskrit is GRETIL's e-text, which its editors mark as under revision: where it skips or repeats a verse number, the chapter says so. The English is a new translation made for this site by Claude, an AI model, verse by verse from that Sanskrit; it has not been checked by a scholar. The anvaya, a verse's words in prose order, each with its meaning, was made in the same way. The recording is Manda Kulkarni's chanting of every chapter. ${timings.length === total ? "Every chapter" : `${timings.length} of the ${total} chapters`} can be followed word by word: ${timings.length - byOne} as Dr. M. V. R. Sharma chants them, and ${byOne} in Manda Kulkarni's own recording. The one public-domain English translation, Manmatha Nath Dutt's prose version of 1895–96, survives in scans of <a href="https://archive.org/details/in.ernet.dli.2015.272582">books 1 to 6</a> and of <a href="https://archive.org/details/india.history.resource.40625">books 7 to 9 and part of 10</a>. A Sanskrit commentary with a licence that allows it here has not been found yet. See <a href="../attributions.html#bhagavata">Attributions</a> for all of it.</p>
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
