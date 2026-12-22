/* The other texts: one reader for the 81 works that have no reader of their own,
 * from the Purāṇas to the Arthaśāstra. data/texts/catalogue.json names them and
 * data/texts/<key>.json holds each one's Sanskrit (GRETIL's, made by
 * scripts/import-texts.mjs); data/texts/en/<key>.json, where it exists, its
 * English: {chapters: {chapterId: {verseId: text}}}, and
 * data/texts/anvaya/<key>/<chapterId>.txt its anvaya. The pages are
 *
 *   texts/index.html          All Texts: every text on the site that can be read
 *   texts/<key>/index.html    a work's contents, or the work itself when it has one chapter
 *   texts/<key>/<id>.html     a chapter (12.html, or 1-2.html for book 1, chapter 2)
 *   texts/<key>/corrections.html  what was put right in a file from a printed edition,
 *                             where data/texts/fixes/<key>.json has any
 *
 * scripts/build.mjs calls textsPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ANVAYA_CREDIT, ANVAYA_SHOW, anvayaHtml, loadAnvaya } from "./anvaya.mjs";
import { workVerses } from "./anvaya-texts.mjs";
import { crumbs, englishRuns, readerBar } from "./reader.mjs";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "texts");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const devNum = (n) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const short = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s);

/* The texts with a reader of their own, for the All Texts page. */
const OWN = [
    { href: "rigveda/index.html", en: "Ṛgveda", sa: "ऋग्वेदः", shelf: "shruti", about: "The hymns to the gods, in ten books, with their Vedic accents.", count: "1,028 hymns, 10,552 verses", eng: true },
    { href: "upanisad/index.html", en: "Upaniṣads", sa: "उपनिषदः", shelf: "shruti", about: "Nine of the principal Upaniṣads, seven of them with Śaṅkara’s commentary.", count: "9 Upaniṣads", eng: true },
    { href: "gita/index.html", en: "Bhagavad Gītā", sa: "भगवद्गीता", shelf: "itihasa", about: "Kṛṣṇa’s teaching to Arjuna before the battle, with six commentaries.", count: "18 chapters, 701 verses", eng: true },
    { href: "ramayana/index.html", en: "Rāmāyaṇa", sa: "रामायणम्", shelf: "itihasa", about: "Vālmīki’s poem of Rāma, in seven books.", count: "606 sargas, 18,761 verses", eng: true },
    { href: "harivamsha/index.html", en: "Harivaṃśa", sa: "हरिवंशः", shelf: "itihasa", about: "The supplement to the Mahābhārata, on Kṛṣṇa’s line and life.", count: "118 chapters, 6,072 verses", eng: true },
    { href: "bhagavata/index.html", en: "Bhāgavata Purāṇa", sa: "भागवतपुराणम्", shelf: "purana", about: "The avatars of Viṣṇu and the life of Kṛṣṇa, chanted and in English.", count: "335 chapters, 14,096 verses", eng: true },
];
const SHELVES = (own) => [own[0], { id: "itihasa", en: "Itihāsa" }, ...own.slice(1)];

let loaded = null;
/** The catalogue's works, each with its chapters and, where made, the English. */
export function loadTexts() {
    if (loaded) return loaded;
    const { shelves, works } = read("catalogue.json");
    loaded = {
        shelves: SHELVES(shelves),
        works: works.map((w) => {
            const enFile = path.join(dataDir, "en", `${w.key}.json`);
            const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).chapters : {};
            // {verse id: text}, or passages [{v: [first id, last id], en}] where the translator runs verses together
            const chapters = read(`${w.key}.json`).chapters.map((c) => ({ ...c, en: en[c.id] || null }));
            for (const [id, verses] of Object.entries(en)) {
                const c = chapters.find((x) => x.id === id);
                if (c && Array.isArray(verses)) continue; // englishRuns() checks these
                const stray = c ? Object.keys(verses).filter((v) => !c.verses.some((x) => x.id === v)) : [id];
                if (stray.length) throw new Error(`data/texts/en/${w.key}.json: not in the Sanskrit: ${c ? `${id} ` : ""}${stray.join(", ")}`);
            }
            const fixFile = path.join(dataDir, "fixes", `${w.key}.json`);
            const fixes = fs.existsSync(fixFile) ? JSON.parse(fs.readFileSync(fixFile, "utf8")) : null;
            return { ...w, fixes, chapters, single: chapters.length === 1, count: chapters.reduce((a, c) => a + c.verses.length, 0), done: chapters.filter((c) => c.en).length };
        }),
    };
    return loaded;
}

/** Whose the English is, where it is not the site's own: `english` in the catalogue
 *  {by, from, url, terms, notes}. */
const englishCredit = (w, esc) => `English by ${esc(w.english.by)}, from <a href="${esc(w.english.url)}">${esc(w.english.from)}</a>; ${esc(w.english.terms)}.`;

/* ---- names and numbers ---- */
const unit = (w, n) => `${num(n)} ${w.unit || "verse"}${n === 1 ? "" : "s"}`;
const lower = (s) => s.toLocaleLowerCase("en");
const plural = (s, n) => `${num(n)} ${lower(s)}${n === 1 ? "" : "s"}`;
const partOf = (c) => c.ref.split(".").slice(0, -1).join(".");
const partName = (w, p) => { const own = w.parts?.[p]; return own || `${w.part} ${p}`; };
const letter = (w, ref) => (w.chs ? /^([a-z]+)(.+)$/.exec(ref) : null);
/** 12 → "Adhyāya 12"; 1.2 → "Khaṇḍa 1, adhyāya 2". */
const chLabel = (w, c) => {
    const l = letter(w, c.ref);
    if (l) return `${w.chs[l[1]]} ${l[2]}`;
    const p = partOf(c);
    return p ? `${partName(w, p)}, ${lower(w.ch)} ${c.ref.split(".").pop()}` : `${w.ch} ${c.ref}`;
};
const chRef = (w, c) => { const l = letter(w, c.ref); return l ? chLabel(w, c) : c.ref; };
const vRef = (w, c, v) => (!v.v ? "no number" : /^0(\.|$)/.test(v.v) ? "opening" : w.single && !w.depth ? v.v : `${(letter(w, c.ref) || [, , c.ref])[2]}.${v.v}`);
const fileOf = (w, c) => `texts/${w.key}/${w.single ? "index" : c.id}.html`;

/** How a work's Sanskrit differs from its file (`up`: from the page to texts/). */
const fixedCredit = (w, up, esc) => (w.fixes ? ` Mistakes of typing in ${num(Object.keys(w.fixes.lines).length)} verses were <a href="${up}${w.key}/corrections.html">corrected for this site</a> from ${esc(w.fixes.from)}.` : "");
/** The words in which two lines differ: [as it was, as it is]. */
const changed = (a, b) => {
    const x = a.split(" "), y = b.split(" ");
    while (x.length > 1 && y.length > 1 && x[0] === y[0]) { x.shift(); y.shift(); }
    while (x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1]) { x.pop(); y.pop(); }
    return [x.join(" "), y.join(" ")];
};

/* ---- the Sanskrit ---- */
// the editors' brackets inside a word (labdh[v]ā) cannot be set in Devanagari
const deva = (l) => toDevanagari(l.replace(/\S*\[[^\]\s]*\]\S*/g, (t) => (/^\[[^\]]*\]$/.test(t) ? t : t.replace(/[[\]]/g, ""))));
const numbered = (v) => (/^[1-9][\d.]*$/.test(v.v) ? ` ॥ ${devNum(v.v)} ॥` : " ॥");
const sanskrit = (v) => v.l.map((l, i) => deva(l) + (i < v.l.length - 1 ? " ।" : numbered(v)));
const roman = (v) => v.l.map((l, i) => l + (i < v.l.length - 1 ? " |" : " ||"));

export function textsPages({ esc, seoLines, headerLines }) {
    const { shelves, works } = loadTexts();
    const pages = {};

    const page = (file, { title, description, body, bodyClass = "" }) => {
        const up = "../".repeat(file.split("/").length - 1);
        return [
            `<!DOCTYPE html>`,
            `<html lang="en">`,
            `<head>`,
            `<meta charset="UTF-8">`,
            `<meta name="viewport" content="width=device-width, initial-scale=1.0">`,
            `<title>${esc(title)}</title>`,
            `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
            `<link rel="stylesheet" href="${up}site.css">`,
            ...seoLines(file, title, description),
            `<script src="${up}reader.js" defer></script>`,
            `</head>`,
            `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ...headerLines(file, "texts/index.html").map((l) => l.trim()),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const saCredit = (w) => `Sanskrit e-text from <a href="${GRETIL}${w.file}.xml">GRETIL</a>${w.input ? `, data entry by ${esc(w.input)}` : ""}${w.edition ? `, from ${esc(w.edition)}` : ""}; <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>.${fixedCredit(w, "../", esc)} Shown in Devanagari and transliterated.${w.terms ? ` ${esc(w.terms)}` : ""} <a href="../../attributions.html#text-${w.key}">About this text</a>.`;
    const enCredit = (w) => w.english ? `${englishCredit(w, esc)} <a href="../../attributions.html#text-${w.key}">About the translation</a>.` : `English translated from GRETIL’s Sanskrit by Claude, an AI model made by Anthropic, for this site; not checked by a scholar, and to be read with the Sanskrit.`;
    const show = (w, en, anvaya) => [[`Each ${esc(w.unit || "verse")}`, [
        { key: "sa", label: "Sanskrit", on: true },
        { key: "iast", label: "Transliteration", on: true },
        ...(anvaya ? [ANVAYA_SHOW] : []),
        ...(en ? [{ key: "en", label: "English translation", on: true }] : []),
    ]]];
    // the verses that by choice have no anvaya, said where the anvaya is credited
    const without = (w, c, anvaya) => {
        const out = w.noAnvaya?.[c.id];
        if (!out) return "";
        if (!anvaya) return `This chapter is left without an anvaya by choice. Its ${w.unit || "verse"}s are left out because ${w.noAnvayaWhy}.`;
        const ref = (id) => `${/-2$/.test(id) ? "the second " : ""}${c.ref}.${c.verses.find((v) => v.id === id).v}`;
        return `By choice, ${out.map(([a, b]) => (a === b ? ref(a) : `${ref(a)} to ${ref(b)}`)).join(", ").replace(/, ([^,]*)$/, " and $1")} ${out.length > 1 || out[0][0] !== out[0][1] ? "have" : "has"} none: ${w.noAnvayaWhy}.`;
    };
    const withs = (anvaya, en) => (anvaya && en ? ", with an anvaya and an English translation" : anvaya ? ", with an anvaya" : en ? ", with an English translation" : "");
    const about = (w) => `${esc(w.about)}${w.partial ? ` ${esc(w.partial)}` : ""}`;

    for (const w of works) {
        const anvayaOf = new Map(w.chapters.map((c) => [c, loadAnvaya("texts", `${w.key}/${c.id}`, workVerses(w, c))]));
        const made = [...anvayaOf.values()].reduce((n, a) => n + (a ? Object.keys(a).length : 0), 0), some = made > 0;
        /* ---- the reading pages ---- */
        w.chapters.forEach((c, i) => {
            const file = fileOf(w, c);
            const prev = w.chapters[i - 1], next = w.chapters[i + 1];
            const anvaya = anvayaOf.get(c);
            const english = Array.isArray(c.en) ? c.en : c.verses.filter((v) => c.en?.[v.id]).map((v) => ({ v: [v.id, v.id], en: c.en[v.id] }));
            const both = (v) => {
                const sp = v.sp ? `<p class="speaker" lang="sa" data-show="sa">${esc(deva(v.sp))}</p><p class="speaker" lang="sa-Latn" data-show="iast">${esc(v.sp)}</p>` : "";
                return `${sp}<p class="sloka" lang="sa" data-show="sa">${sanskrit(v).map(esc).join("<br>")}</p><p class="iast" lang="sa-Latn" data-show="iast">${roman(v).map(esc).join("<br>")}</p>`;
            };
            const verses = englishRuns(c.verses.map((v) => v.id), english, `${w.en} ${c.ref}`).map(({ from, to, en }) => {
                const run = c.verses.slice(from, to + 1), [v] = run, one = run.length === 1;
                const n = one ? vRef(w, c, v) : `${vRef(w, c, v)}–${run[run.length - 1].v}`;
                return `<div class="bv${w.unit ? " prose" : ""}"${one ? ` id="${v.id}"` : ""}><p class="bv-n"><a href="#${v.id}">${esc(n)}</a></p><div class="bv-body"><div class="bv-sa">${one ? both(v) : run.map((x) => `<div class="bv-part" id="${x.id}" data-n="${esc(vRef(w, c, x))}">${both(x)}</div>`).join("")}</div>${en ? `<div class="bv-en" data-show="en"><p>${esc(en).replace(/\n/g, "<br>")}</p></div>` : ""}</div>${anvaya ? run.filter((x) => anvaya[x.id]).map((x) => `<div class="bv-anvaya" data-show="anvaya"><p class="bh-h">Anvaya</p>${anvayaHtml(anvaya[x.id], esc)}</div>`).join("") : ""}</div>`;
            }).join("\n");
            const title = w.single ? w.en : `${w.en} ${chRef(w, c)}`;
            const what = w.single ? "" : `${chLabel(w, c)}: `;
            const numeric = /^[\d.]+$/.test(c.ref);
            const body = `<main class="page reader tx-chapter">
${readerBar({
                up: [["../index.html", "All Texts"], ...(w.single ? [] : [["index.html", esc(w.en)]])],
                key: "vamsha-texts-show",
                groups: show(w, c.en, anvaya),
                jump: "",
                label: esc((w.unit || "verse").replace(/^./, (x) => x.toUpperCase())),
            })}
<article class="reader-main">
<h1>${w.single ? esc(w.en) : `${esc(w.en)} <span class="ref">${esc(chRef(w, c))}</span>`} <span class="ref-sa" lang="sa">${w.single ? w.sa : numeric ? devNum(c.ref) : ""}</span></h1>
${w.single ? `<p class="lede">${about(w)}</p>\n` : ""}<p class="ch-sub">${c.title ? `<i lang="sa-Latn">${esc(c.title)}</i>. ` : ""}${esc(what)}${unit(w, c.verses.length)}.${c.en ? "" : " The English translation has not been made yet."}</p>
${c.notes ? `<p class="ch-notes">${esc(c.notes.join(" "))}</p>\n` : ""}<div class="bverses${c.en ? "" : " no-en"}">
${verses}
</div>
${prev || next ? `<nav class="pager" aria-label="Before and after">${prev ? `<a class="prev" rel="prev" href="${prev.id}.html">← ${esc(chRef(w, prev))}</a>` : `<span></span>`}${next ? `<a class="next" rel="next" href="${next.id}.html">${esc(chRef(w, next))} →</a>` : `<span></span>`}</nav>
` : ""}<footer class="bhp-credits">
<p class="lic">${saCredit(w)}</p>
${c.en ? `<p class="lic">${enCredit(w)}</p>\n` : ""}${anvaya ? `<p class="lic">${ANVAYA_CREDIT("../../")}</p>\n` : ""}${w.noAnvaya?.[c.id] ? `<p class="lic">${esc(without(w, c, anvaya))}</p>\n` : ""}</footer>
</article>
</main>`;
            pages[file] = page(file, {
                title: `${title} · Hindu Library`,
                description: w.single
                    ? `${w.en}: ${unit(w, c.verses.length)} in Sanskrit and transliteration${withs(anvaya, c.en)}. ${w.about}`
                    : `${w.en}, ${chLabel(w, c)}: ${unit(w, c.verses.length)} in Sanskrit and transliteration${withs(anvaya, c.en)}. It begins: ${short(c.verses[0].l[0], 80)}.`,
                body,
                bodyClass: "reader-page",
            });
        });
        if (w.single) continue;

        /* ---- a work's contents, a list for each of its parts ---- */
        const parts = [];
        for (const c of w.chapters) {
            const l = letter(w, c.ref), id = l ? l[1] : partOf(c);
            let p = parts.find((x) => x.id === id);
            if (!p) parts.push(p = { id, name: !id || l ? "" : partName(w, id), list: [] });
            p.list.push(c);
        }
        const item = (c) => `<li><a href="${c.id}.html"><span class="n">${esc(chRef(w, c))}</span> <span class="first" lang="sa">${esc(deva(c.title || c.verses[0].l[0]))}</span> <span class="count">${c.title ? `<i lang="sa-Latn">${esc(c.title)}</i>, ` : ""}${unit(w, c.verses.length)}${c.en && w.done < w.chapters.length ? ", in English" : ""}</span></a></li>`;
        const headed = parts.filter((p) => p.name).length > 1;
        const lists = parts.map((p) => `${headed ? `<h2 class="tx-part" id="p${p.id.replace(/\W+/g, "-")}">${esc(p.name)} <span class="count">${plural(w.ch, p.list.length)}</span></h2>\n` : ""}<ol class="verse-list">
${p.list.map(item).join("\n")}
</ol>`).join("\n");
        const toc = headed && parts.length > 2 ? `<nav class="tx-parts" aria-label="Parts"><ul>${parts.map((p) => `<li><a href="#p${p.id.replace(/\W+/g, "-")}">${esc(p.name)}</a></li>`).join("")}</ul></nav>\n` : "";
        const file = `texts/${w.key}/index.html`;
        pages[file] = page(file, {
            title: `${w.en} · Hindu Library`,
            description: `${w.en}, ${plural(w.ch, w.chapters.length)}, ${unit(w, w.count)}, in Sanskrit and transliteration${some ? withs(some, w.done) : w.done ? " with an English translation" : ""}. ${w.about}`,
            body: `<main class="page chapter-page tx-contents">
${crumbs([["../index.html", "All Texts"]])}
<header>
<h1>${esc(w.en)} <span class="name-sa" lang="sa">${w.sa}</span></h1>
<p class="lede">${about(w)}</p>
<p class="up-facts">${plural(w.ch, w.chapters.length)}, ${unit(w, w.count)}, in Sanskrit and transliteration${some ? `, with an anvaya (the words in prose order, each with its meaning)${made < w.count ? ` for ${num(made)} of them` : ""}` : ""}${w.done === w.chapters.length ? (some ? ", and all in English" : ", all in English") : w.done ? `; ${w.done} in English so far` : ". The English translation has not been made yet"}.</p>
</header>
${toc}${lists}
<footer class="bhp-credits">
<p class="lic">${saCredit(w)}</p>
</footer>
</main>`,
        });
    }

    /* ---- what was put right in a work's file ---- */
    for (const w of works.filter((x) => x.fixes)) {
        const file = `texts/${w.key}/corrections.html`, { lines, numbers = {}, twice = [], from } = w.fixes;
        const now = (r) => numbers[r] || r;
        const verse = (r) => { // a link to the verse where it now stands
            for (const c of w.chapters) { const v = c.verses.find((x) => `${c.ref}.${x.v}` === now(r)); if (v) return { c, a: `<a href="${c.id}.html#${v.id}">${esc(now(r))}</a>` }; }
            throw new Error(`data/texts/fixes/${w.key}.json: there is no verse ${r}`);
        };
        const rows = Object.entries(lines).map(([r, ch]) => ({ ...verse(r), ch }));
        const other = [
            ...Object.entries(numbers).map(([was, is]) => `The verse numbered ${was} in the file is ${is} here.`),
            ...twice.map((r) => `The file gives ${r} twice; it stands here once.`),
        ];
        pages[file] = page(file, {
            title: `Corrections to the ${w.en} · Hindu Library`,
            description: `Every place where the Sanskrit of the ${w.en} here differs from GRETIL’s file, with what the file has.`,
            body: `<main class="page tx-contents">
${crumbs([["../index.html", "All Texts"], ["index.html", w.en]])}
<header>
<h1>Corrections</h1>
<p class="lede">GRETIL’s file of the ${esc(w.en)} has many mistakes of typing. ${num(rows.length)} verses were corrected for this site from ${esc(from)}: some lines had been replaced by a line of a neighbouring verse, and the rest were misprints. Readings on which the editions truly differ were left as the file has them.</p>
<p>Each line gives what the file has, then what stands here now.${other.length ? ` ${esc(other.join(" "))}` : ""}</p>
</header>
${w.chapters.filter((c) => rows.some((r) => r.c === c)).map((c) => `<h2 class="tx-part">${esc(chLabel(w, c))}</h2>
<ul class="fixes" lang="sa-Latn">
${rows.filter((r) => r.c === c).map((r) => `<li>${r.a} ${r.ch.map(([a, b]) => changed(a, b)).map(([a, b]) => `<del>${esc(a)}</del> <ins>${esc(b)}</ins>`).join("; ")}</li>`).join("\n")}
</ul>`).join("\n")}
</main>`,
        });
    }

    /* ---- All Texts ---- */
    {
        const card = (href, x, count, eng) => `<li><a href="${href}"><span class="n">${esc(x.en)}</span> <span class="name-sa" lang="${x.lang || "sa"}">${x.sa}</span> <span class="about">${esc(x.about)}</span> <span class="count">${count}${eng ? ` · <b>${eng}</b>` : ""}</span></a></li>`;
        const blocks = shelves.map((s) => {
            const items = [
                ...OWN.filter((o) => o.shelf === s.id).map((o) => card(`../${o.href}`, o, o.count, o.eng ? "in English" : "")),
                ...works.filter((w) => w.shelf === s.id).map((w) => card(`${w.key}/index.html`, w, `${w.single ? "" : `${plural(w.ch, w.chapters.length)}, `}${unit(w, w.count)}`, w.done === w.chapters.length ? "in English" : w.done ? "partly in English" : "")),
            ];
            return `<section class="tx-shelf" aria-labelledby="t-${s.id}">
<h2 id="t-${s.id}">${esc(s.en)} <span class="count">${items.length}</span></h2>
<ol class="chapter-list">
${items.join("\n")}
</ol>
</section>`;
        }).join("\n");
        const total = works.length + OWN.length;
        pages["texts/index.html"] = page("texts/index.html", {
            title: "All Texts · Hindu Library",
            description: `Every text that can be read in the Hindu Library, ${total} of them: the Vedas, epics, Purāṇas, law-books, sūtras of the six schools, Tantras, hymns, poems and the Arthaśāstra and Kāma Sūtra, in Sanskrit and transliteration.`,
            body: `<main class="page gita-index tx-index">
<h1>All Texts <span class="name-sa" lang="sa">सर्वे ग्रन्थाः</span></h1>
<p class="lede">Every text that can be read here, ${total} in all, each in its own script with a transliteration. Those marked “in English” have a translation too; the others are still to come.</p>
<nav class="tx-parts" aria-label="Kinds of text"><ul>${shelves.map((s) => `<li><a href="#t-${s.id}">${esc(s.en)}</a></li>`).join("")}</ul></nav>
${blocks}
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About these texts</h2>
<p>Unless a page says otherwise, the Sanskrit is from <a href="https://gretil.sub.uni-goettingen.de/">GRETIL</a>, the Göttingen Register of Electronic Texts in Indian Languages, under <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>, and these pages are shared under the same licence. The numbering is each file’s own; where it skips or repeats a number, the page says so. A number with a star or a second number (12*, 53.1) is an extra verse or line that the file numbers that way. The files were typed by many hands and most were never proofread against print: for anything that matters, check a printed edition. <a href="../attributions.html#texts">Attributions</a> lists every file, who typed it, and what was changed.</p>
</section>
</main>`,
        });
    }
    return pages;
}

/** The list of the files used, for attributions.html. */
export function textsCredits({ esc }) {
    const { shelves, works } = loadTexts();
    return shelves.filter((s) => works.some((w) => w.shelf === s.id)).flatMap((s) => [
        `<h4>${esc(s.en)}</h4>`,
        `<ul>`,
        ...works.filter((w) => w.shelf === s.id).map((w) => `    <li id="text-${w.key}"><b><a href="texts/${w.key}/index.html">${esc(w.en)}</a></b>: <a href="${GRETIL}${w.file}.xml">${esc(w.file)}</a>${w.input ? `, data entry by ${esc(w.input)}` : ""}${w.edition ? `, from ${esc(w.edition)}` : ""}.${fixedCredit(w, "texts/", esc)} ${[w.partial, w.terms, ...(w.mends || [])].filter(Boolean).map(esc).join(" ")}${w.english ? ` ${[englishCredit(w, esc), esc(w.english.notes || "")].filter(Boolean).join(" ")}` : ""}</li>`),
        `</ul>`,
    ]);
}

/** Rows for the site search: one per text with a reader of its own ("w"), and for the
 *  others one per work and one per chapter ("x"). A work on one
 *  page is marked "one", so that "yoga 5" can find its verse. */
export function textsSearchRows() {
    return [...OWN.map((w) => ["w", w.en, w.sa, "", w.about, w.href, ""]), ...loadTexts().works.flatMap((w) => [
        ["x", w.en, w.sa, "", w.about, `texts/${w.key}/index.html`, w.single ? "one" : ""],
        ...(w.single ? [] : w.chapters.map((c) => ["x", `${w.en} ${chRef(w, c)}`, "", "", short(c.title ? `${c.title}: ${c.verses[0].l[0]}` : c.verses[0].l[0], 90), fileOf(w, c), ""])),
    ])];
}
