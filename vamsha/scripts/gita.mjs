/* The Bhagavad Gītā reader: gita/index.html, a page per chapter (gita/<c>/index.html)
 * and a page per verse (gita/<c>/<v>.html), all generated from data/gita/*.json
 * (made by scripts/import-gita.mjs and import-gita-aruna.mjs). scripts/build.mjs calls gitaPages() and writes
 * or checks what it returns, as it does for the other generated blocks. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { anvayaHtml, loadAnvaya } from "./anvaya.mjs";
import { gitaLines } from "./anvaya-texts.mjs";
import { gitaNotes, noteHtml } from "./notes.mjs";
import { toDevanagari, toIAST } from "./translit.mjs";
import { crumbs, readerBar } from "./reader.mjs";
import { LIBRARY } from "./book.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", "gita", f), "utf8"));

/* The commentaries, in the order the options panel lists them. The Sanskrit texts are
 * GRETIL's (CC BY-NC-SA 4.0); see attributions.html. */
export const COMMENTARIES = [
    { key: "sankara", name: "Śaṅkara", work: "Gītābhāṣya", school: "Advaita", gretil: "sa_bhagavadgItA-comm.xml", input: "Gaudiya Grantha Mandira", note: "the commentary ascribed to Śaṅkara; GRETIL's text covers chapters 1–17, and chapter 18 is transcribed from the 1910 Srirangam edition" },
    { key: "ramanuja", name: "Rāmānuja", work: "Gītābhāṣya", school: "Viśiṣṭādvaita", gretil: "sa_rAmAnuja-bhagavadgItAbhASya.xml", input: "Sadanori Ishitobi" },
    { key: "sridhara", name: "Śrīdhara Svāmī", work: "Subodhinī", school: "", gretil: "sa_bhagavadgItA-4comm.xml", input: "Gaudiya Grantha Mandira" },
    { key: "madhusudana", name: "Madhusūdana Sarasvatī", work: "Gūḍhārthadīpikā", school: "Advaita", gretil: "sa_bhagavadgItA-4comm.xml", input: "Gaudiya Grantha Mandira", note: "missing from GRETIL's text for most of chapters 1 and 18, and for 2.11–2.17" },
    { key: "visvanatha", name: "Viśvanātha Cakravartī", work: "Sārārthavarṣiṇī", school: "Gauḍīya", gretil: "sa_bhagavadgItA-4comm.xml", input: "Gaudiya Grantha Mandira" },
    { key: "baladeva", name: "Baladeva Vidyābhūṣaṇa", work: "Gītābhūṣaṇa", school: "Gauḍīya", gretil: "sa_bhagavadgItA-4comm.xml", input: "Gaudiya Grantha Mandira" },
];
/* The commentaries in English, translated for the site by Claude (an AI model),
 * passage by passage: data/gita/<key>-en.json, keyed "chapter.from-to" as in <key>.json,
 * plus "intro". Added by scripts/merge-commentary-en.mjs; a commentary without the file
 * has no English yet. */
const EN = Object.fromEntries(COMMENTARIES.map((c) => {
    const file = path.join(root, "data", "gita", `${c.key}-en.json`);
    return [c.key, fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).passages : {}];
}));
const IN_ENGLISH = COMMENTARIES.filter((c) => Object.keys(EN[c.key]).length > 0);

export const SHOW = [
    { key: "sa", label: "Sanskrit verse", group: "The verse", on: true },
    { key: "iast", label: "Transliteration", group: "The verse", on: true },
    { key: "anvaya", label: "Anvaya (word by word)", group: "The verse", on: true },
    { key: "besant", label: "Annie Besant, 1922", group: "English translations", on: true },
    { key: "aruna", label: "A. K. Aruna, 2019", group: "English translations", on: false },
    // as a book, the verse's page is where its commentaries are read, so one is there to begin with
    ...IN_ENGLISH.map((c) => ({ key: `${c.key}-en`, label: c.name, group: "English commentaries", on: LIBRARY && c.key === "sankara" })),
    ...COMMENTARIES.map((c) => ({ key: c.key, label: c.name, group: "Sanskrit commentaries", on: LIBRARY && c.key === "sankara" })),
];
const SHOW_KEY = LIBRARY ? "vamsha-gita-show-v3" : "vamsha-gita-show-v2";

/* The chapter names as Besant's colophons print them. */
const NAMES = [
    ["अर्जुनविषादयोगः", "Arjunaviṣādayoga"], ["साङ्ख्ययोगः", "Sāṅkhyayoga"], ["कर्मयोगः", "Karmayoga"],
    ["ज्ञानविभागयोगः", "Jñānavibhāgayoga"], ["संन्यासयोगः", "Saṃnyāsayoga"], ["अध्यात्मयोगः", "Adhyātmayoga"],
    ["ज्ञानयोगः", "Jñānayoga"], ["अक्षरब्रह्मयोगः", "Akṣarabrahmayoga"], ["राजविद्याराजगुह्ययोगः", "Rājavidyārājaguhyayoga"],
    ["विभूतियोगः", "Vibhūtiyoga"], ["विश्वरूपदर्शनयोगः", "Viśvarūpadarśanayoga"], ["भक्तियोगः", "Bhaktiyoga"],
    ["क्षेत्रक्षेत्रज्ञविभागयोगः", "Kṣetrakṣetrajñavibhāgayoga"], ["गुणत्रयविभागयोगः", "Guṇatrayavibhāgayoga"],
    ["पुरुषोत्तमयोगः", "Puruṣottamayoga"], ["दैवासुरसम्पद्विभागयोगः", "Daivāsurasampadvibhāgayoga"],
    ["श्रद्धात्रयविभागयोगः", "Śraddhātrayavibhāgayoga"], ["संन्यासयोगः", "Saṃnyāsayoga"],
];
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);

export function gitaPages({ esc, seoLines, headerLines, siteUrl }) {
    const chapters = read("verses.json").chapters;
    const besant = read("besant.json");
    // Aruna's passages, each under every verse it covers
    const aruna = {};
    for (const [id, p] of Object.entries(read("aruna.json").passages)) {
        const [c, from] = id.split(".").map(Number);
        for (let v = from; v <= p.to; v++) aruna[`${c}.${v}`] = { from, ...p };
    }
    const audio = read("audio.json");
    const chant = read("chant.json");
    const chantFile = (f) => `https://archive.org/download/${chant.item}/${encodeURIComponent(f)}`;
    const comm = Object.fromEntries(COMMENTARIES.map((c) => [c.key, read(`${c.key}.json`)]));
    // Śaṅkara on chapter 18, which GRETIL lacks: transcribed from the 1910 Srirangam edition (see sankara-18.json)
    for (const [id, rec] of Object.entries(read("sankara-18.json").passages)) comm.sankara[id] = rec;
    const counts = chapters.map((c) => c.verses.length);
    const pages = {};

    const order = [];
    for (const c of chapters) for (const v of c.verses) order.push([c.n, v.v]);
    const at = new Map(order.map(([c, v], i) => [`${c}.${v}`, i]));

    const page = (file, { title, description, current, body, bodyClass = "" }) => {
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
            ind(headerLines(file, current), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    /* ---- pieces ---- */
    const paras = (iast) => iast.split(/\n\n+/).map((p) => {
        const lines = p.split("\n").map((l) => esc(toDevanagari(l.trim()))).filter(Boolean);
        return lines.length > 1 ? `<p class="q">${lines.join("<br>")}</p>` : `<p>${lines[0] || ""}</p>`;
    }).join("\n");
    const besantText = (rec, id) => {
        const body = rec.text.split(/\n\n+/).map((p) => `<p>${esc(p).replace(/\[(\d+)\]/g, (m, n) => `<sup><a href="#${id}-n${n}" id="${id}-r${n}">${n}</a></sup>`)}</p>`).join("\n");
        const notes = rec.notes.length
            ? `\n<ol class="notes">${rec.notes.map((n, i) => `<li id="${id}-n${i + 1}">${esc(n)}</li>`).join("")}</ol>`
            : "";
        return body + notes;
    };
    const arunaText = (p) => p.en.map((t) => `    <p${/ said:$/.test(t) ? ' class="speaker"' : ""}>${esc(t).replace(/&lt;(\/?)i&gt;/g, "<$1i>")}</p>`).join("\n");
    // where the Sanskrit is doubtful, and what the English did about it (data/gita/notes.json)
    const allNotes = gitaNotes();
    const textNotes = (key, passage, up, h) => {
        const list = (allNotes[key] || {})[passage];
        return list ? `\n<div class="tnotes" id="notes-${key}">\n<${h}>Notes on the text</${h}>\n<ul>\n${list.map((n) => `<li>${noteHtml(n, esc)}</li>`).join("\n")}\n</ul>\n<p class="tnotes-about"><a href="${up}attributions.html#notes">About these notes</a></p>\n</div>` : "";
    };
    const verseLink = (c, v, label) => `<a href="${c === this_c ? "" : `../${c}/`}${v}.html">${label}</a>`;
    let this_c = 0;

    // what this page can show, by group; a commentary with nothing on the verse is there, greyed out
    const showGroups = (avail) => [...new Set(SHOW.map((s) => s.group))]
        .map((g) => [g, SHOW.filter((s) => s.group === g).map((s) => ({ ...s, label: esc(s.label), na: !avail.has(s.key) }))]);

    /* ---- verse pages ---- */
    for (const ch of chapters) {
        this_c = ch.n;
        const anvaya = loadAnvaya("gita", ch.n, ch.verses.map((vs) => ({ id: `v${vs.v}`, l: gitaLines(vs) })));
        for (const vs of ch.verses) {
            const c = ch.n, v = vs.v, id = `${c}.${v}`;
            const i = at.get(id);
            const prev = order[i - 1], next = order[i + 1];
            const link = (cv, rel) => cv
                ? `<a class="${rel}" rel="${rel}" href="${cv[0] === c ? "" : `../${cv[0]}/`}${cv[1]}.html">${rel === "prev" ? "← " : ""}${cv[0]}.${cv[1]}${rel === "next" ? " →" : ""}</a>`
                : `<span class="${rel}"></span>`;
            const b = besant[id];
            const avail = new Set(["sa", "iast", "besant", "aruna"]);
            const blocks = [];
            if (anvaya) {
                avail.add("anvaya");
                blocks.push([
                    `<section class="text" data-show="anvaya" aria-labelledby="h-anvaya">`,
                    `    <h2 id="h-anvaya">Anvaya <span class="by">word by word, in prose order</span></h2>`,
                    `    ${anvayaHtml(anvaya[`v${v}`], esc)}`,
                    `    <p class="lic">Made for this site by Claude, an AI model made by Anthropic; not checked by a scholar. <a href="../../attributions.html#anvaya">About the anvaya</a>.</p>`,
                    `</section>`,
                ].join("\n"));
            }
            blocks.push([
                `<section class="text" data-show="besant" aria-labelledby="h-besant">`,
                `    <h2 id="h-besant">English translation <span class="by">Annie Besant, 1922</span></h2>`,
                b.from !== b.to ? `    <p class="range">Verses ${c}.${b.from}–${b.to}, translated together</p>` : "",
                b.speaker ? `    <p class="speaker">${esc(b.speaker)}</p>` : "",
                besantText(b, "besant"),
                `    <p class="lic">Public domain. Text from <a href="https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)/Discourse_${c}">Wikisource</a>.</p>`,
                `</section>`,
            ].filter(Boolean).join("\n"));
            const ar = aruna[id];
            blocks.push([
                `<section class="text" data-show="aruna" aria-labelledby="h-aruna">`,
                `    <h2 id="h-aruna">English translation <span class="by">A. K. Aruna, 2019</span></h2>`,
                ar.from !== ar.to ? `    <p class="range">Verses ${c}.${ar.from}–${ar.to}, translated together</p>` : "",
                arunaText(ar),
                `    <p class="lic">From <a href="https://upasanayoga.org/BhG-T.htm">UpasanaYoga</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. The words in brackets are the translator's own. <a href="../../attributions.html#gita-aruna">About this translation</a>.</p>`,
                `</section>`,
            ].filter(Boolean).join("\n"));
            for (const cm of COMMENTARIES) {
                const rec = comm[cm.key][id];
                if (rec) avail.add(cm.key);
                let inner;
                if (!rec) {
                    const why = "No comment on this verse in GRETIL's text.";
                    inner = `<p class="none">${why}</p>`;
                } else if (rec.to - rec.from + 1 > 8 && v !== rec.to) {
                    inner = `<p class="none">${cm.name} comments on verses ${c}.${rec.from}–${rec.to} together, after the last of them: <a href="${rec.to}.html">see ${c}.${rec.to}</a>.</p>`;
                } else {
                    inner = (rec.from !== rec.to ? `<p class="range">On verses ${c}.${rec.from}–${rec.to}</p>\n` : "")
                        + `<div class="comm" lang="sa">\n${rec.deva ? rec.deva.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n") : paras(rec.text)}\n</div>`;
                }
                blocks.push([
                    `<section class="text" data-show="${cm.key}" aria-labelledby="h-${cm.key}">`,
                    `    <h2 id="h-${cm.key}">${esc(cm.name)} <span class="by">${esc(cm.work)}</span></h2>`,
                    inner,
                    rec && rec.src
                        ? `    <p class="lic">Sanskrit transcribed for this site by Claude, an AI model, from the page images of <i>The Works of Sri Sankaracharya</i>, vol. 12 (Srirangam, 1910), public domain${rec.src.includes("poona1929") ? "; part of this passage, missing from that copy, is from the Poona edition of 1929" : ""}. Not checked by a scholar. Shown in Devanagari. <a href="../../attributions.html#sankara-18">About this text</a>.</p>`
                        : `    <p class="lic">Sanskrit e-text from <a href="https://gretil.sub.uni-goettingen.de/gretil/corpustei/${cm.gretil}">GRETIL</a>, input by ${esc(cm.input)}; <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. Shown in Devanagari.</p>`,
                    `</section>`,
                ].join("\n"));
                // the commentary in English, right after its Sanskrit, by the same rules for long passages
                const en = rec && EN[cm.key][`${c}.${rec.from}-${rec.to}`];
                if (en) {
                    avail.add(`${cm.key}-en`);
                    const body = rec.to - rec.from + 1 > 8 && v !== rec.to
                        ? `<p class="none">${esc(cm.name)} comments on verses ${c}.${rec.from}–${rec.to} together, after the last of them: <a href="${rec.to}.html">see ${c}.${rec.to}</a>.</p>`
                        : (rec.from !== rec.to ? `<p class="range">On verses ${c}.${rec.from}–${rec.to}</p>\n` : "") + `<div class="comm comm-en">\n${en.map((p) => `<p>${esc(p)}</p>`).join("\n")}\n</div>${textNotes(cm.key, `${c}.${rec.from}-${rec.to}`, "../../", "h3")}`;
                    blocks.push([
                        `<section class="text" data-show="${cm.key}-en" aria-labelledby="h-${cm.key}-en">`,
                        `    <h2 id="h-${cm.key}-en">${esc(cm.name)}, in English <span class="by">${esc(cm.work)}, translated by Claude</span></h2>`,
                        body,
                        `    <p class="lic">Translated for this site from ${rec.src ? "the Sanskrit above" : "GRETIL's Sanskrit"} by Claude, an AI model made by Anthropic; not checked by a scholar, so read it with the Sanskrit. <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>, like the Sanskrit. <a href="../../attributions.html#commentaries-en">About the translation</a>.</p>`,
                        `</section>`,
                    ].join("\n"));
                }
            }
            const sa = [
                vs.speaker ? `<p class="speaker" lang="sa">${esc(vs.speaker)}</p>` : "",
                `<p class="sloka" lang="sa">${vs.sa.map(esc).join("<br>")}</p>`,
            ].filter(Boolean).join("\n");
            const iast = [
                vs.speaker ? `<p class="speaker">${esc(toIAST(vs.speaker))}</p>` : "",
                `<p class="sloka">${vs.sa.map((l) => esc(toIAST(l))).join("<br>")}</p>`,
            ].filter(Boolean).join("\n");
            const snippet = b.text.replace(/\[\d+\]/g, "").replace(/\s+/g, " ").slice(0, 150).replace(/\s\S*$/, "") + "…";
            const body = `<main class="page reader">
${readerBar({
                up: [["../index.html", "Bhagavad Gītā"], ["index.html", `Chapter ${c}`]],
                key: SHOW_KEY,
                groups: showGroups(avail),
                jump: `data-count="${counts[c - 1]}" data-verse="${v}"`,
            })}
<article class="reader-main">
<header class="verse-head">
${link(prev, "prev")}
<h1>Bhagavad Gītā <span class="ref">${c}.${v}</span> <span class="ref-sa" lang="sa">${devNum(c)}.${devNum(v)}</span></h1>
${link(next, "next")}
</header>
<section class="verse" data-show="sa" aria-label="The verse in Sanskrit">
${sa}
</section>
<section class="verse verse-iast" data-show="iast" lang="sa-Latn" aria-label="The verse in transliteration">
${iast}
</section>
<div class="texts">
${blocks.join("\n")}
</div>
</article>
</main>`;
            pages[`gita/${c}/${v}.html`] = page(`gita/${c}/${v}.html`, {
                title: `Bhagavad Gītā ${id} · Hindu Library`,
                description: `Bhagavad Gītā ${id} in Sanskrit, ${anvaya ? "word by word, " : ""}with Annie Besant's and A. K. Aruna's translations and six Sanskrit commentaries: “${snippet}”`,
                current: "gita/index.html",
                body,
                bodyClass: "reader-page",
            });
        }
    }

    /* ---- chapter pages ---- */
    for (const ch of chapters) {
        const c = ch.n, a = audio.chapters[String(c)];
        const items = ch.verses.map((vs) => {
            const b = besant[`${c}.${vs.v}`];
            const en = b.text.replace(/\[\d+\]/g, "").replace(/\s+/g, " ");
            return `<li><a href="${vs.v}.html"><span class="n">${c}.${vs.v}</span> <span class="first" lang="sa">${esc(vs.sa[0])}</span> <span class="en">${esc(en.length > 110 ? en.slice(0, 110).replace(/\s\S*$/, "") + "…" : en)}</span></a></li>`;
        }).join("\n");
        const listen = `<details class="listen">
<summary>Listen <span class="by">in Sanskrit, or in Arnold's English</span></summary>
<p>The chapter chanted in Sanskrit by ${esc(chant.reader)} (${esc(chant.chapters[String(c)].length)}).</p>
<audio controls preload="none" src="${chantFile(chant.chapters[String(c)].file)}"></audio>
<p class="lic">Recording from the <a href="https://archive.org/details/${chant.item}">Internet Archive</a>, <a href="${chant.licenseurl}">${esc(chant.licence)}</a>, played as published.</p>
<p>Chapter ${c} of Sir Edwin Arnold's verse translation, <i>The Song Celestial</i> (1885), read for LibriVox by ${esc(a.reader)} (${esc(a.length)}). It follows Arnold's English, not the Sanskrit verse by verse.</p>
<audio controls preload="none" src="https://archive.org/download/${audio.item}/${a.file}"></audio>
<p class="lic">Public domain recording by <a href="${esc(audio.catalog)}">LibriVox</a>, from the <a href="https://archive.org/details/${audio.item}">Internet Archive</a>.</p>
</details>`;
        const colophon = ch.colophon ? `<section class="colophon" aria-label="Colophon"><p lang="sa">${esc(ch.colophon.sa)}</p><p>${esc(ch.colophon.en)} ${esc(ch.title)}.</p></section>` : "";
        // as a book, the chapter is read here, several verses to a page; a verse's number opens
        // the page where it stands with its commentaries
        const whole = () => {
            const words = loadAnvaya("gita", c, ch.verses.map((vs) => ({ id: `v${vs.v}`, l: gitaLines(vs) })));
            return ch.verses.map((vs) => {
                const id = `${c}.${vs.v}`, b = besant[id], ar = aruna[id];
                const speaker = vs.speaker ? `<p class="speaker" lang="sa" data-show="sa">${esc(vs.speaker)}</p>\n<p class="speaker" lang="sa-Latn" data-show="iast">${esc(toIAST(vs.speaker))}</p>\n` : "";
                return `<div class="bv" id="v${vs.v}">
<p class="bv-n"><a href="${vs.v}.html" aria-label="Verse ${id}, with its commentaries">${id}</a></p>
<div class="bv-body">
<div class="bv-sa">
${speaker}<p class="sloka" lang="sa" data-show="sa">${vs.sa.map(esc).join("<br>")}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${vs.sa.map((l) => esc(toIAST(l))).join("<br>")}</p>
</div>
<div class="bv-en" data-show="besant">
${b.speaker ? `<p class="speaker">${esc(b.speaker)}</p>\n` : ""}<p>${esc(b.text.replace(/\[\d+\]/g, "").replace(/\s+/g, " "))}</p>
</div>${ar.from === vs.v ? `
<div class="bv-en aruna" data-show="aruna">
${ar.from !== ar.to ? `<p class="range">${c}.${ar.from}–${ar.to}, together</p>\n` : ""}${arunaText(ar)}
</div>` : ""}
</div>
<div class="bv-anvaya" data-show="anvaya">
<p class="bh-h">Anvaya</p>
${anvayaHtml(words[`v${vs.v}`], esc)}
</div>
</div>`;
            }).join("\n");
        };
        const prevC = c > 1 ? `<a class="prev" rel="prev" href="../${c - 1}/index.html">← Chapter ${c - 1}</a>` : `<span class="prev"></span>`;
        const nextC = c < 18 ? `<a class="next" rel="next" href="../${c + 1}/index.html">Chapter ${c + 1} →</a>` : `<span class="next"></span>`;
        const pager = `<nav class="pager" aria-label="Chapters">${prevC}${nextC}</nav>`;
        const body = LIBRARY ? `<main class="page reader">
${readerBar({
            up: [["../index.html", "Bhagavad Gītā"]],
            key: SHOW_KEY,
            groups: showGroups(new Set(["sa", "iast", "anvaya", "besant", "aruna"])).slice(0, 2),
            jump: `data-verses="${ch.verses.map((vs) => `v${vs.v}:${vs.v}`).join(" ")}"`,
        })}
<article class="reader-main">
<h1>Bhagavad Gītā <span class="ref">${c}</span> <span class="name-sa" lang="sa">${esc(NAMES[c - 1][0])}</span></h1>
<p class="ch-sub">${esc(NAMES[c - 1][1])}: ${esc(ch.title)}. ${ch.verses.length} verses. Press a verse’s number to read it with its commentaries.</p>
${listen}
<div class="bverses">
${whole()}
${colophon}
</div>
${pager}
<footer class="bhp-credits">
<p class="lic">The Sanskrit and Annie Besant's English (1922) are in the public domain, from <a href="https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)/Discourse_${c}">Wikisource</a>. A. K. Aruna's English is from <a href="https://upasanayoga.org/BhG-T.htm">UpasanaYoga</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</p>
<p class="lic">The anvaya was made for this site by Claude, an AI model made by Anthropic; not checked by a scholar. <a href="../../attributions.html#gita">Attributions</a>.</p>
</footer>
</article>
</main>` : `<main class="page chapter-page">
${crumbs([["../index.html", "Bhagavad Gītā"]])}
<h1>Chapter ${c} <span class="name-sa" lang="sa">${esc(NAMES[c - 1][0])}</span></h1>
<p class="lede">${esc(NAMES[c - 1][1])}: ${esc(ch.title)}. ${ch.verses.length} verses.</p>
${listen}
<ol class="verse-list">
${items}
</ol>
${colophon}
<nav class="pager" aria-label="Chapters">${prevC}${nextC}</nav>
</main>`;
        pages[`gita/${c}/index.html`] = page(`gita/${c}/index.html`, {
            title: `Bhagavad Gītā, chapter ${c}: ${NAMES[c - 1][1]} · Hindu Library`,
            description: `Chapter ${c} of the Bhagavad Gītā, ${NAMES[c - 1][1]} (“${ch.title}”): all ${ch.verses.length} verses in Sanskrit with Annie Besant's and A. K. Aruna's translations and six Sanskrit commentaries, the chapter chanted in Sanskrit, and Arnold's translation read aloud.`,
            current: "gita/index.html",
            body,
            bodyClass: LIBRARY ? "reader-page" : "",
        });
    }

    /* ---- the index ---- */
    {
        const cards = chapters.map((ch) => `<li><a href="${ch.n}/index.html"><span class="n">${ch.n}</span> <span class="name-sa" lang="sa">${esc(NAMES[ch.n - 1][0])}</span> <span class="name">${esc(NAMES[ch.n - 1][1])}</span> <span class="en">${esc(ch.title)}</span> <span class="count">${ch.verses.length} verses</span></a></li>`).join("\n");
        const total = counts.reduce((a, b) => a + b, 0);
        const a0 = audio.chapters["0"];
        const intros = read("intros.json");
        const introBlock = (key) => {
            const cm = COMMENTARIES.find((c) => c.key === key);
            return `<details class="text intro" lang="en">
<summary><h3>${esc(cm.name)} <span class="by">the introduction to his ${esc(cm.work)}</span></h3></summary>
<div class="comm" lang="sa">
${paras(intros[key])}
</div>
<p class="lic">Sanskrit e-text from <a href="https://gretil.sub.uni-goettingen.de/gretil/corpustei/${cm.gretil}">GRETIL</a>, input by ${esc(cm.input)}; <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. Shown in Devanagari.</p>${EN[key].intro ? `
<h4 class="intro-en-h">In English</h4>
<div class="comm comm-en">
${EN[key].intro.map((p) => `<p>${esc(p)}</p>`).join("\n")}
</div>${textNotes(key, "intro", "../", "h4")}
<p class="lic">Translated for this site from GRETIL's Sanskrit by Claude, an AI model made by Anthropic; not checked by a scholar. <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</p>` : ""}
</details>`;
        };
        const body = `<main class="page gita-index">
<h1>Bhagavad Gītā <span class="name-sa" lang="sa">श्रीमद्भगवद्गीता</span></h1>
<p class="lede">The dialogue of Kṛṣṇa and Arjuna on the field of Kurukṣetra, from the Bhīṣmaparvan of the Mahābhārata: ${total} verses in eighteen chapters.</p>
<ol class="chapter-list">
${cards}
</ol>
<section class="intros" aria-labelledby="h-intros">
<h2 id="h-intros">The commentators' introductions</h2>
<p>Before the first verse, Śaṅkara and Rāmānuja each set out what the Gītā is for. Open either to read it in Sanskrit.</p>
${introBlock("sankara")}
${introBlock("ramanuja")}
</section>
<section class="listen" aria-labelledby="h-listen">
<h2 id="h-listen">Listen</h2>
<p>Sir Edwin Arnold's verse translation, <i>The Song Celestial</i> (1885), read in full for LibriVox; each chapter page has its own part. The introductory note is read by ${esc(a0.reader)} (${esc(a0.length)}).</p>
<audio controls preload="none" src="https://archive.org/download/${audio.item}/${a0.file}"></audio>
<p class="lic">Public domain recording by <a href="${esc(audio.catalog)}">LibriVox</a>. Each chapter page also has the chapter chanted in Sanskrit by ${esc(chant.reader)}; see <a href="../attributions.html#gita">Attributions</a>.</p>
</section>
</main>`;
        pages["gita/index.html"] = page("gita/index.html", {
            title: "Bhagavad Gītā · Hindu Library",
            description: `The Bhagavad Gītā verse by verse: Sanskrit, transliteration, a word-by-word anvaya, Annie Besant's and A. K. Aruna's translations and six classical Sanskrit commentaries, all ${total} verses.`,
            current: "gita/index.html",
            body,
        });
    }
    return pages;
}

/** Rows for the site search: [kind, name, Devanagari, other names, description, url, more words].
 *  Chapters ("c") and verses ("v"); the verse's IAST goes in "more words" so a
 *  Sanskrit word finds it in Roman letters. */
export function gitaSearchRows() {
    const chapters = read("verses.json").chapters;
    const besant = read("besant.json");
    const rows = [];
    for (const ch of chapters) {
        rows.push(["c", `Bhagavad Gītā, chapter ${ch.n}: ${NAMES[ch.n - 1][1]}`, NAMES[ch.n - 1][0], "", `${ch.title}. ${ch.verses.length} verses.`, `gita/${ch.n}/index.html`, ""]);
        for (const vs of ch.verses) {
            const b = besant[`${ch.n}.${vs.v}`];
            const en = b.text.replace(/\[\d+\]/g, "").replace(/\s+/g, " ");
            rows.push(["v", `Bhagavad Gītā ${ch.n}.${vs.v}`, vs.sa[0], "", en.length > 240 ? en.slice(0, 240).replace(/\s\S*$/, "") + "…" : en, `gita/${ch.n}/${vs.v}.html`, vs.sa.map((l) => toIAST(l)).join(" ")]);
        }
    }
    return rows;
}
