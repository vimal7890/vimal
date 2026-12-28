/* Every page of every text is made here, so that a title, a verse, a list of contents or a
 * credit looks and works the same in all of them. A reader's script (rigveda.mjs, texts.mjs …)
 * only says what its text is, as one or more works:
 *
 *   { at, key, layers, division, chapter, unit, credit, source, note, divisions }
 *
 *   at         the folder of its pages: "rigveda", "texts/yoga-sutra". Its names and the one line
 *              about it are those of the bookcase (BOOKS in book.mjs)
 *   key        where the reader's choice of what to show is remembered
 *   layers     what there is to show, in order: the names of LAYERS below, or layers of its own
 *   division   what its largest parts are called, in English and by its own word: ["book", "Aṃśa"];
 *   chapter    its chapters likewise, ["chapter", "Adhyāya"], and
 *   unit       its verses, in English: "verse" when nothing is said
 *   credit     { sa, en }: whose each text is, in a few words
 *   source     the text's entry in attributions.html
 *   note       a sentence the title page needs, where the text is not whole
 *   divisions  [{ n, title, sa, about, dir, chapters }]: one, without a title, for a text that is not
 *              divided. With `dir` ("1") a division has a page of its own, which lists its chapters;
 *              without, its chapters are listed under its name in the book's contents
 *   chapters   [{ n, ref, file, over, title, sa, name, items, intro, doubts, credit, layers, extra }]:
 *              `ref` is how it is cited ("1.2"), `over` and `sa` the lines over its title, English and
 *              Sanskrit, where its number does not make them, `name` its Sanskrit name for the contents,
 *              and `extra` a chapter that is not part of the text and is not counted with it
 *   items      in the order they are read:
 *              { h, sa, id }                                 a heading within the chapter
 *              { id, n, l, sp, iast, words, en, own, gloss, prose }
 *                                                            a verse: its number, its lines in IAST (or
 *                                                            Devanagari), who speaks,
 *                                                            its anvaya ([[word, meaning], …]), its
 *                                                            English (HTML) and whether that is Claude's
 *                                                            where the rest is not, its commentary
 *                                                            (paragraphs), and whether it is prose
 *              { verses: [verse, …], en }                    verses that share one passage of English
 *
 * workPages() makes the pages, and workRow() its row for the site's search. */
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { BOOKS, LIBRARY } from "./book.mjs";
import { speaks } from "./divide.mjs";
import { toDevanagari, toIAST } from "./translit.mjs";

/* ---- words and numbers ------------------------------------------------------------------ */

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const num = (n) => n.toLocaleString("en-GB");
export const devNum = (n) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);
export const count = (n, one) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;
/** The first `n` letters or so, to the end of a word. */
export const short = (s, n) => (s.length <= n ? s : `${s.slice(0, n + 1).replace(/[\s,;:.–—-]*\s\S*$/, "")}…`);
/** One typography for every translation: straight quotation marks and apostrophes are made curly,
 *  two hyphens a dash, with no space about it (but where a line ends), and three stops an ellipsis. */
export const curly = (s) => s.replace(/\s*--+\s*/g, "—").replace(/(?<=\S)[^\S\n]*—[^\S\n]*(?=\S)/g, "—").replace(/(\S)[^\S\n]+—$/, "$1—").replace(/\.{3,}/g, "…")
    .replace(/(^|[\s([{—–‘-])"(?=\S)/g, "$1“").replace(/"/g, "”")
    .replace(/(^|[\s([{—–“-])'(?=(?:tis|twas|twere|twill|twixt|neath|gainst|tween|mid|mongst)\b)/gi, "$1’")
    .replace(/(^|[\s([{—–“-])'(?=\S)/g, "$1‘").replace(/'/g, "’");

/** The texts' own words for their parts. In English they are books, chapters and verses,
 *  whatever the text calls them; its own word stands on the Sanskrit side. */
const TERMS = {
    Aṃśa: "अंशः", Maṇḍala: "मण्डलम्", Rātra: "रात्रम्", Praśna: "प्रश्नः", Adhikaraṇa: "अधिकरणम्", Adhyāya: "अध्यायः",
    Pāda: "पादः", Āhnika: "आह्निकम्", Prakaraṇa: "प्रकरणम्", Upadeśa: "उपदेशः", Sarga: "सर्गः", Sūkta: "सूक्तम्",
};
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** ["book", "Aṃśa"], 2 → "book 2", "अंशः २". */
export const named = (what, n) => (what ? `${what[0]} ${n}` : "");
const namedSa = (what, n) => (what ? `${TERMS[what[1]] || fail(`no Sanskrit for ${what[1]}: see TERMS in reader.mjs`)} ${devNum(n)}` : "");

const TITLES = JSON.parse(readFileSync(new URL("../data/titles.json", import.meta.url), "utf8"));
/** The title of a chapter ("rigveda/1/1") or of a book of a text ("rigveda/1"), from data/titles.json. */
export const titleOf = (id) => TITLES[id] || fail(`data/titles.json has no title for ${id}`);
function fail(m) { throw new Error(m); }

/* ---- what can be shown -------------------------------------------------------------------- */

export const LAYERS = {
    sa: { key: "sa", label: "Sanskrit", on: true },
    iast: { key: "iast", label: "Transliteration", on: true },
    anvaya: { key: "anvaya", label: "Anvaya, word by word", on: true },
    en: { key: "en", label: "English", on: true },
    // set round its passage, for which it needs the page of a book. No text here has one now (the Gītā’s are on
    // pages of their own, made in gita.mjs); lib.cjs in tools/tests makes a page with one
    bh: { key: "bh", label: "Śaṅkara’s commentary", on: LIBRARY },
};

/** What a page of a text has in the bar at the top: the way back up; the verse menu and what to show.
 *  reader.js runs them. `up` is [[href, name], …], outermost first; `groups` [[legend, [{ key,
 *  label, on, na }]], …], `na` for a text this page has not got; `jump` the menu's data where every
 *  verse has a page of its own. */
export const readerBar = ({ up, key, groups, jump, unit = "Verse" }) => `${crumbs(up)}
<div class="reader-tools">
<label class="jump" hidden>${unit} <select${jump ? ` ${jump}` : ""}></select></label>
<details class="show">
<summary>Show</summary>
<div class="show-form" role="group" aria-label="What to show" data-key="${key}">
${groups.map(([legend, items]) => `<fieldset>
${legend ? `<legend>${legend}</legend>\n` : ""}${items.map((s) => `<label${s.na ? ` class="na"` : ""}><input type="checkbox" id="show-${s.key}"${s.na ? " disabled" : s.on ? " checked" : ""}> ${s.label}</label>`).join("\n")}
</fieldset>`).join("\n")}
</div>
</details>
</div>`;
export const crumbs = (up) => up.length ? `<nav class="crumbs" aria-label="The way back">${up.map(([href, name]) => `<a href="${href}">${name}</a>`).join(" ")}</nav>` : `<span class="crumbs"></span>`;

/** Prose English that does not divide verse by verse: `passages` ([{v: [first, last], en}],
 *  numbers as strings) laid over a chapter's verse numbers. Returns runs in order, each
 *  {from, to, en}, positions in `numbers`; a verse no passage covers is a run of its own
 *  with no `en`. Throws if a passage names a verse that is not there, or overlaps. */
export function englishRuns(numbers, passages, where) {
    const runs = [];
    let at = 0;
    for (const { v: [first, last], en, own } of passages) {
        const from = numbers.indexOf(first), to = numbers.indexOf(last);
        if (from < at || to < from || !en.trim()) throw new Error(`${where}: the English for ${first}-${last} does not fit its verses`);
        while (at < from) runs.push({ from: at, to: at++ });
        runs.push({ from, to, en, own });
        at = to + 1;
    }
    while (at < numbers.length) runs.push({ from: at, to: at++ });
    return runs;
}
/** A chapter's verses and its passages of English as items. */
export const inRuns = (verses, passages, where) => englishRuns(verses.map((v) => v.at ?? v.n), passages, where)
    .map(({ from, to, en, own }) => (from === to ? { ...verses[from], en: en && esc(curly(en)), own } : { verses: verses.slice(from, to + 1), en: esc(curly(en)) }));

/* ---- a verse ------------------------------------------------------------------------------ */

const END = /\s*(?:\|+|\/+|[।॥][।॥\s]*)\s*$/;
/** The quotation marks of a Sanskrit passage, made curly: its lines or paragraphs, in a list, since a
 *  quotation may end in another than it begins in. (A Sanskrit apostrophe is the avagraha.) The files
 *  often set a mark close to the words on both sides, or a space on the wrong one; whether a
 *  quotation is open then says which way the mark looks, and the space is put where it belongs. */
export function quoted(list) {
    const [first, ...rest] = list.join("\u2029").split("\"");
    const before = (t) => /(?:^|[\s([—-])$/.test(t), after = (t) => /^(?:$|[\s,.;:?!|/।॥)\]])/.test(t);
    const says = (t) => /^\s*(?:it[iy]|इत|\()/.test(t); // “…” iti, “…” (its source)
    let out = first, open = false;
    rest.forEach((next, i) => {
        const apart = before(out), ends = after(next), said = says(next);
        const shuts = i + 1 < rest.length && !before(next) && (after(rest[i + 1]) || says(rest[i + 1])); // the mark that comes next
        const closes = apart && !ends ? open && (said || (/[|/।॥]\s*$/.test(out) && !shuts)) : open || said || (!apart && ends);
        if (closes) {
            const gap = /\s*$/.exec(out)[0].replace(/ /g, "");
            out = `${out.trimEnd()}”${gap || (/^[\p{L}(]/u.test(next) ? " " : "")}${gap ? next.trimStart() : next}`;
        } else out += `${apart ? "" : " "}“${next.replace(/^ +/, "")}`;
        open = !closes;
    });
    return out.split("\u2029");
}
// the editors' brackets inside a word (labdh[v]ā) cannot be set in Devanagari
export const nagari = (l) => toDevanagari(l.replace(/\S*\[[^\]\s]*\]\S*/g, (t) => (/^\[[^\]]*\]$/.test(t) ? t : t.replace(/[[\]]/g, ""))));
const isNagari = (l) => /[\u0900-\u097f]/.test(l);

/** A verse's lines in both scripts. A daṇḍa ends each line and its number closes the last; where the
 *  source marks its own (a long metre printed in four lines has only two), they are kept. */
export function scripts({ l, n, iast }) {
    const marked = l.slice(0, -1).some((x) => END.test(x)), last = l.length - 1;
    const no = String(n).replace(/ \((\d+)\)$/, ".$1"), close = /^[1-9][\d.]*$/.test(no) ? `\u00a0॥\u2060\u00a0${devNum(no)}\u00a0॥` : "\u00a0॥";
    const put = (lines, to, one, end) => lines.map((x, i) => to(x.replace(END, "")) + (i === last ? end : !marked || END.test(l[i]) ? one : ""));
    return {
        sa: put(quoted(l), isNagari(l[0]) ? (x) => x : nagari, "\u00a0।", close),
        iast: put(quoted(iast || l), isNagari((iast || l)[0]) ? toIAST : (x) => x, "\u00a0|", "\u00a0||").map((x) => x.replace(/'/g, "’").replace(/ṁ/g, "ṃ")),
    };
}

const speaker = (sp) => `<p class="speaker" lang="sa" data-show="sa">${esc(isNagari(sp) ? sp : nagari(sp))}</p>
<p class="speaker" lang="sa-Latn" data-show="iast">${esc(speaks(isNagari(sp) ? toIAST(sp) : sp))}</p>\n`;

/** A verse's words in prose order, each with its meaning. */
export const anvaya = (words) => `<p class="anvaya" data-show="anvaya">${words.map(([w, m]) => `<i lang="sa-Latn">${esc(w.replace(/'/g, "’"))}</i> ${esc(curly(m))}`).join("; ")}.</p>`;

function sanskrit(v) {
    const t = scripts(v);
    return `${v.sp ? speaker(v.sp) : ""}<p class="sloka" lang="sa" data-show="sa">${t.sa.map(esc).join("<br>")}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${t.iast.map(esc).join("<br>")}</p>${v.words ? `\n${anvaya(v.words)}` : ""}`;
}

const gloss = (paras) => `<div class="bv-bh comm" data-show="bh">
${quoted(paras).map((p) => `<p lang="sa">${esc(nagari(p))}</p>`).join("\n")}
</div>`;

// the number of a passage: 5.16–17, or 6.31–7.1 where it runs on into the next section
const span = (a, z) => (a === z ? a : `${a}–${z.startsWith(a.replace(/[^.]+$/, "")) ? z.split(".").pop() : z}`);
// a number that has no room in the margin beside its verse ("40–41"), or a word, stands above it
const wide = (n) => !/^(\d\d?(\.\d\d?)?|\d{3}|\d\d?[a-z]{1,2}|\d–\d\d?|–)$/.test(n);

/** A verse, a passage of several, or a heading. A work may give a verse's number somewhere else to
 *  lead than to itself (`href`), and write its English its own way where it has more than one (`english`). */
function item(x, { prose, href, english }) {
    if (x.h) return `<h2 class="sec" id="${x.id}">${x.sa ? `<span class="sec-sa" lang="sa">${x.sa}</span> ` : ""}<span class="sec-en">${esc(x.h)}</span></h2>`;
    const verses = x.verses || [x], [a] = verses, z = verses[verses.length - 1], one = verses.length === 1;
    const n = span(a.n, z.n), to = href?.(a);
    return `<div class="bv${prose || a.prose ? " prose" : ""}"${one ? ` id="${a.id}"` : ""}>
<p class="bv-n${wide(n) ? " wide" : ""}"><a href="${to || `#${a.id}`}"${to ? ` aria-label="Verse ${a.n}, with its commentaries"` : ""}>${esc(n)}</a></p>
<div class="bv-sa">
${one ? sanskrit(a) : verses.map((v) => `<div class="bv-part" id="${v.id}" data-n="${esc(v.n)}">\n${sanskrit(v)}\n</div>`).join("\n")}
</div>${english ? `\n${english(x)}` : x.en ? `\n<div class="bv-en" data-show="en"><p>${x.en}</p></div>` : x.none ? `\n<div class="bv-en" data-show="en"><p class="range">Not translated here.</p></div>` : ""}${a.gloss ? `\n${gloss(a.gloss)}` : ""}
</div>`;
}

/* ---- pages -------------------------------------------------------------------------------- */

/** A whole page. `site` has what build.mjs stamps on every page: { seoLines, headerLines }; `bar` is
 *  what stands in the bar at the top beside the site's name. */
export function page(site, file, { title, description, bar = "", body, current = "texts/index.html", script = "reader.js" }) {
    const up = "../".repeat(file.split("/").length - 1), name = title === "Indic Library" ? title : `${title} · Indic Library`;
    return [
        `<!DOCTYPE html>`,
        `<html lang="en">`,
        `<head>`,
        `<meta charset="UTF-8">`,
        `<meta name="viewport" content="width=device-width, initial-scale=1.0">`,
        `<title>${esc(name)}</title>`,
        `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
        `<link rel="stylesheet" href="${up}site.css">`,
        ...site.seoLines(file, name, description),
        ...(script ? [`<script src="${up}${script}" defer></script>`] : []),
        `</head>`,
        `<body>`,
        ...site.headerLines(file, current, bar),
        body,
        `</body>`,
        `</html>`,
        ``,
    ].join("\n").replace(STROKE, "$1\u00a0").replace(CLOSE, "॥\u2060\u00a0$1\u00a0॥");
}
// the strokes that end a sentence or a verse stay on the line of its last word
const STROKE = /([\u0900-\u097f][)\]’”]*) (?=[।॥])/g, CLOSE = /॥[ \u00a0]([०-९][०-९.–-]*)[ \u00a0]॥/g;

export const relative = (from, to) => posix.relative(posix.dirname(from), to);
/** The pages before and after, by their names; the arrow keys go to them too (reader.js). */
export const pager = (from, prev, next) => (prev || next ? `<nav class="pager" aria-label="Before and after">
${[[prev, "prev", "Before"], [next, "next", "After"]].filter(([x]) => x).map(([x, rel, word]) => `<a rel="${rel}" href="${relative(from, x.file)}"><span>${word}</span> ${esc(x.name)}</a>`).join("\n")}
</nav>
` : "");

/** Whose the texts of a page are: a line for each side of the book. */
export const credits = (sa, en) => `<p class="by by-sa" data-show="sa">${sa}</p>
<p class="by by-en" data-show="en">${en}</p>`;

/** The head of a chapter: its Sanskrit side, then the English. */
export const chapterHead = ({ sa, over, title, by }) => `<header class="ch-head">
${sa ? `<p class="ch-sa" lang="sa">${sa}</p>\n` : ""}${over ? `<p class="over">${esc(over)}</p>\n` : ""}<h1>${esc(title)}</h1>
${by}
</header>`;

/** The title of a book, or of a part of one, for its first page. */
export const titlePage = ({ sa, over, en, about, facts, by }) => `<header class="title">
<p class="title-sa" lang="sa">${sa}</p>
${over ? `<p class="over">${esc(over)}</p>\n` : ""}<h1>${esc(en)}</h1>
${about ? `<p class="lede">${esc(about)}</p>\n` : ""}<p class="facts">${facts}</p>
${by ? `${by}\n` : ""}</header>`;

/** A list of contents: a row's number, its title, its own name in Sanskrit or a line about it. */
export const contents = (from, rows) => `<ol class="toc">
${rows.map(({ n, file, title, sa, about }) => `<li><a href="${relative(from, file)}">${n ? `<span class="n">${esc(n)}</span> ` : ""}<span class="t">${esc(title)}</span>${sa ? ` <span class="s" lang="sa">${sa}</span>` : ""}${about ? ` <span class="d">${esc(about)}</span>` : ""}</a></li>`).join("\n")}
</ol>`;

const bookOf = (w) => BOOKS.find((b) => b.at === w.at) || fail(`${w.at} is not on the bookcase: see GROUPS in book.mjs`);
const versesIn = (x) => (x.h ? 0 : x.verses ? x.verses.length : 1);
const versesOf = (c) => (c.extra ? 0 : sum(c.items, versesIn));
export const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
/** What part of a work's verses have English that no AI made: 0.996. The build asks for 95 in a hundred. An AI is
 *  known by its name, in the line of credit or as the translator (`by`) in Attributions. */
export function inEnglish(w) {
    const items = w.divisions.flatMap((d) => d.chapters).filter((c) => !c.extra).flatMap((c) => c.items);
    return /\bAI\b|Claude|Gemini|GPT|Google|DeepL/.test(`${w.credit.en} ${w.from.english?.by}`) ? 0 : sum(items.filter((x) => x.en && !x.own), versesIn) / sum(items, versesIn);
}
/** The words of a piece of HTML. */
const plain = (html) => html.replace(/<sup>[\s\S]*?<\/sup>/g, "").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** How a chapter begins, in English. */
const opening = (c, n) => { const x = c.items.find((i) => i.en); return x ? short(plain(x.en), n) : ""; };

/** Every page of a work: {file: html}. */
export function workPages(w, site) {
    const book = bookOf(w), pages = {}, index = `${w.at}/index.html`, unit = w.unit || "verse";
    const all = w.divisions.flatMap((d) => d.chapters.map((c) => ({ d, c, file: c.file, name: c.title })));
    const single = all.length === 1, divided = w.divisions.length > 1;
    const by = (file, c) => {
        const { sa, en } = { ...w.credit, ...(c?.credit || {}) }, to = `${relative(file, "attributions.html")}#${w.source}`;
        return credits(`Sanskrit: <a href="${to}">${esc(sa)}</a>`, `English: <a href="${to}">${esc(en)}</a>`);
    };
    const facts = `${[divided && w.division ? count(w.divisions.length, w.division[0]) : "", single ? "" : count(all.filter(({ c }) => !c.extra).length, w.chapter[0]), count(sum(all, ({ c }) => versesOf(c)), unit)].filter(Boolean).join(", ")}.${w.note ? ` ${esc(w.note)}` : ""}`;
    const front = (file, c) => titlePage({ sa: book.sa, en: book.en, about: book.about, facts, by: by(file, c) });
    const partFile = (d) => `${w.at}/${d.dir}/index.html`;

    /* ---- the chapters ---- */
    all.forEach(({ d, c, file }, i) => {
        const over = c.over ?? cap([named(w.division, d.n), named(w.chapter, c.n)].filter(Boolean).join(", "));
        const sa = c.sa ?? [d.sa || namedSa(w.division, d.n), namedSa(w.chapter, c.n)].filter(Boolean).join(", ");
        const words = c.items.some((x) => x.words || x.verses?.some((v) => v.words)), glossed = c.intro || c.items.some((x) => x.gloss);
        const layers = (c.layers || w.layers).filter((k) => (k !== "anvaya" || words) && (k !== "bh" || glossed)).map((k) => (typeof k === "string" ? LAYERS[k] : k));
        pages[file] = page(site, file, {
            title: single ? book.en : `${book.en}${c.extra ? "" : ` ${c.ref}`}: ${c.title}`,
            description: `${single ? `${book.en}. ${book.about}` : `${book.en}, ${over.charAt(0).toLowerCase() + over.slice(1)}: ${c.title}.`} ${c.extra ? "In" : `${count(versesOf(c), unit)} in`} Sanskrit and transliteration, with an English translation.${single ? "" : ` “${opening(c, 110)}”`}`,
            bar: readerBar({
                up: single ? [] : [[relative(file, index), esc(book.en)], ...(d.dir ? [[relative(file, partFile(d)), cap(named(w.division, d.n))]] : [])],
                key: w.key, groups: [["", layers]], unit: cap(unit),
            }),
            body: `<main class="page reader">
<article class="reader-main" data-book="${esc(book.en)}" data-sa="${book.sa}"${single ? "" : ` data-ref="${esc(c.ref)}"`}>
${single ? front(file, c) : chapterHead({ sa, over, title: c.title, by: by(file, c) })}
${c.intro?.length ? `<section class="intro comm" data-show="bh" aria-label="The commentator’s introduction">
${quoted(c.intro).map((p) => `<p lang="sa">${esc(nagari(p))}</p>`).join("\n")}
</section>
` : ""}<div class="bverses">
${c.items.map((x) => item(x, w)).join("\n")}
</div>
${c.doubts?.length ? `<section class="tnotes" id="notes" aria-labelledby="h-notes">
<h2 id="h-notes">Notes on the text</h2>
<ul>
${c.doubts.map((x) => (typeof x === "string" ? `<li>${esc(curly(x))}</li>` : `<li id="note-${x.id}"><a href="#${x.id}">${esc(x.n)}</a> ${x.html}</li>`)).join("\n")}
</ul>
</section>
` : ""}${pager(file, all[i - 1], all[i + 1])}</article>
</main>`,
        });
    });
    if (single) return pages;

    /* ---- the contents of the book, and of each part of it that has a page of its own ---- */
    const rows = (d) => d.chapters.map((c) => ({ n: c.extra ? "" : String(c.n), file: c.file, title: c.title, sa: c.name }));
    const dirs = w.divisions.filter((d) => d.dir);
    pages[index] = page(site, index, {
        title: book.en,
        description: `${book.en} (${book.sa}). ${book.about} ${facts} In Sanskrit and transliteration, with an English translation.`,
        body: `<main class="page front">
${front(index)}
<h2 class="toc-h" id="contents">Contents</h2>
${dirs.length ? contents(index, dirs.map((d) => ({ n: String(d.n), file: partFile(d), title: d.title, about: d.about })))
        : w.divisions.map((d) => `${divided ? `<h3 class="toc-part">${esc(d.over ?? cap(named(w.division, d.n)))}${d.title ? `<span>${esc(d.title)}</span>` : ""}</h3>\n` : ""}${contents(index, rows(d))}`).join("\n")}
</main>`,
    });
    dirs.forEach((d, i) => {
        const file = partFile(d), beside = (x) => x && { file: partFile(x), name: x.title };
        const facts = `${count(d.chapters.length, w.chapter[0])}, ${count(sum(d.chapters, versesOf), unit)}.`;
        pages[file] = page(site, file, {
            title: `${book.en}, ${named(w.division, d.n)}: ${d.title}`,
            description: `${cap(named(w.division, d.n))} of the ${book.en}: ${d.title}. ${d.about ? `${d.about} ` : ""}${facts} In Sanskrit and transliteration, with an English translation.`,
            bar: crumbs([["../index.html", esc(book.en)]]),
            body: `<main class="page part">
${titlePage({ sa: d.sa || namedSa(w.division, d.n), over: cap(named(w.division, d.n)), en: d.title, about: d.about, facts })}
${contents(file, rows(d))}
${pager(file, beside(dirs[i - 1]), beside(dirs[i + 1]))}</main>`,
        });
    });
    return pages;
}

/** What else a book is called by those who look for it; in brackets, what it is a part of. */
const ALSO = {
    rigveda: ["Rig Veda", "Rik Veda", "RV"], gita: ["Gītā", "Srimad Bhagavad Gita", "BG"], harivamsha: ["HV"],
    "texts/vishnu-purana": ["VP"], "texts/devi-gita": ["(Devibhagavata)"],
    "texts/manusmriti": ["Manu Smriti", "Laws of Manu", "Manava Dharmashastra"], "texts/yajnavalkya-smriti": ["Yagyavalkya Smriti"], "texts/brahma-sutra": ["Vedanta Sutra"],
    "texts/yoga-sutra": ["Yoga Sutras of Patanjali", "Patanjali", "YS"], "texts/gaudapada-karika": ["Mandukya Karika", "Agama Shastra"], "texts/vivekachudamani": ["Viveka Chudamani", "Crest Jewel of Discrimination"],
    "texts/meghaduta": ["Cloud Messenger", "Meghdoot"], "texts/raghuvamsha": ["Raghuvansh"], "texts/narada-pancharatra": ["Narada Pancharatra"], "texts/arthashastra": ["Kautilya", "Chanakya"],
    "texts/kama-sutra": ["Kamasutra"], "texts/ashtavakra-gita": ["Ashtavakra Samhita"],
};
/** How far a chapter's verses go: 47, or where they are numbered in sections, [13, 4, …]. */
function last(c) {
    const ids = c.items.filter((x) => !x.h).flatMap((x) => x.verses || [x]).map((v) => /^v(\d+)(?:-(\d+))?$/.exec(v.id)).filter(Boolean).map(([, a, b]) => [+a, +b]);
    if (ids.filter(([, b]) => b).length < ids.length / 2) return Math.max(0, ...ids.map(([a]) => a));
    const out = [];
    for (const [a, b] of ids) if (b) out[a - 1] = Math.max(out[a - 1] || 0, b);
    return Array.from(out, (x) => x || 0);
}
/** A work's row for the site's search (search.js): the book, by all its names; its chapters, each with its
 *  number, title, page, first line and last verse; and those of its parts which have a page of their own. */
export function workRow(w) {
    const book = bookOf(w), all = w.divisions.flatMap((d) => d.chapters), single = all.length === 1, at = (file) => relative(`${w.at}/index.html`, file);
    const line = (c) => { const x = c.items.find((i) => !i.h), v = x.verses ? x.verses[0] : x; return short(scripts({ l: [v.l[0].replace(END, "")], n: "" }).iast[0].replace(/\s*\|+$/, "").normalize("NFD").replace(/[\u030d\u0331]/g, "").normalize("NFC"), 60).replace("…", ""); };
    return [book.en, book.sa, ALSO[w.at] || [], book.about, w.at,
        all.map((c) => (single ? ["", "", "index.html", "", last(c)] : [c.extra ? "" : String(c.ref), c.title, at(c.file), line(c), c.extra ? 0 : last(c)])),
        w.divisions.filter((d) => d.dir).map((d) => [String(d.n), d.title, `${d.dir}/index.html`])];
}
