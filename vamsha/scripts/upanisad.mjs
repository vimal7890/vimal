/* The Upaniṣads reader: upanisad/index.html, and for each Upaniṣad
 * upanisad/<key>/index.html. An Upaniṣad in one part (Īśa, Māṇḍūkya) is read on
 * that page; the others have a contents page there and a page per part
 * (upanisad/<key>/<n>.html: a vallī, a praśna, an adhyāya). Generated from
 * data/upanisad/: <key>.json (GRETIL's Sanskrit, with Śaṅkara's commentary
 * where GRETIL has it, made by scripts/import-upanisad.mjs) and <key>-en.json
 * (the English translation, where it has been made; see attributions.html).
 * scripts/build.mjs calls upanisadPages() and writes or checks what it returns. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ANVAYA_CREDIT, ANVAYA_SHOW, anvayaHtml, loadAnvaya } from "./anvaya.mjs";
import { toDevanagari } from "./translit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data", "upanisad");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
const num = (n) => n.toLocaleString("en-GB");
const DEV = "०१२३४५६७८९";
const devNum = (n) => String(n).replace(/\d/g, (d) => DEV[+d]);
const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/";
const CCNCSA = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const SANSKNET = "members of the SANSKNET project";

/* The Upaniṣads in the order of the corpus page. `part` names a page's
 * division, `sec` the division within it (null when a page has none);
 * `parts` gives each part's own name where it has one. */
export const UPANISADS = [
    { key: "isa", en: "Īśa", sa: "ईशोपनिषद्", veda: "White Yajurveda", recension: "Kāṇva recension", input: SANSKNET, comm: true, part: null, sec: null,
      about: "Eighteen verses that open, ‘All this is to be dwelt in by the Lord’: on renunciation and action, knowledge and ignorance, and the self that is one in all beings." },
    { key: "katha", en: "Kaṭha", sa: "कठोपनिषद्", veda: "Black Yajurveda", input: "the Vienna University Student Team", edition: "the text of Patrick Olivelle’s The Early Upaniṣads (1998)", comm: false, part: "Vallī", sec: null,
      partName: (n) => `Adhyāya ${n <= 3 ? 1 : 2}, vallī ${n <= 3 ? n : n - 3}`, partRef: (n) => `${n <= 3 ? 1 : 2}.${n <= 3 ? n : n - 3}`,
      about: "The boy Naciketas, given to Death by his father, waits three nights at Yama’s door and is granted three wishes; the third is to know what becomes of a man when he dies." },
    { key: "prasna", en: "Praśna", sa: "प्रश्नोपनिषद्", veda: "Atharvaveda", input: SANSKNET, comm: true, part: "Question", sec: null,
      about: "Six seekers come to the sage Pippalāda, and after a year with him each asks a question (praśna): where creatures come from, what holds the body together, the breath, sleep, the syllable Om, and the person of sixteen parts." },
    { key: "mandukya", en: "Māṇḍūkya", sa: "माण्डूक्योपनिषद्", veda: "Atharvaveda", input: SANSKNET, comm: true, part: null, sec: null,
      about: "Twelve passages on the syllable Om and the four states of the self: waking, dream, deep sleep and the fourth (turīya)." },
    { key: "taittiriya", en: "Taittirīya", sa: "तैत्तिरीयोपनिषद्", veda: "Black Yajurveda", input: "Ivan Andrijanić", edition: "Ten Principal Upaniṣads with Śaṅkarabhāṣya (Motilal Banarsidass, 1964)", comm: true, part: "Vallī", sec: "Anuvāka",
      names: ["Śikṣā Vallī", "Brahmānanda Vallī", "Bhṛgu Vallī"], namesSa: ["शिक्षावल्ली", "ब्रह्मानन्दवल्ली", "भृगुवल्ली"],
      about: "Three chapters: on recitation and the conduct of a student, with the teacher’s parting words; on the self in five sheaths, from food to bliss; and on Bhṛgu, who learns from his father Varuṇa that Brahman is bliss." },
    { key: "aitareya", en: "Aitareya", sa: "ऐतरेयोपनिषद्", veda: "Ṛgveda", input: SANSKNET, comm: true, part: "Adhyāya", sec: "Khaṇḍa",
      about: "How the self made the worlds and the person and entered him; the three births of a man; and that consciousness is Brahman." },
    { key: "chandogya", en: "Chāndogya", sa: "छान्दोग्योपनिषद्", veda: "Sāmaveda", input: SANSKNET, comm: true, part: "Prapāṭhaka", sec: "Khaṇḍa",
      about: "Eight chapters, from the chant (udgītha) and the syllable Om to the teaching of Uddālaka to his son Śvetaketu, ‘you are that’, and Prajāpati’s teaching of the self to Indra and Virocana." },
    { key: "brhadaranyaka", en: "Bṛhadāraṇyaka", sa: "बृहदारण्यकोपनिषद्", veda: "White Yajurveda", recension: "Kāṇva recension", input: SANSKNET, comm: true, part: "Adhyāya", sec: "Brāhmaṇa",
      about: "The longest and perhaps the oldest: the horse of the sacrifice, the self that was alone in the beginning, and the debates of Yājñavalkya at the court of King Janaka and with his wife Maitreyī." },
    { key: "svetasvatara", en: "Śvetāśvatara", sa: "श्वेताश्वतरोपनिषद्", veda: "Black Yajurveda", input: "S. H., proofread by John Manetta", comm: false, part: "Adhyāya", sec: null,
      about: "Six chapters in verse that praise Rudra-Śiva as the one God behind the world, and teach the way to him by meditation (dhyāna-yoga)." },
];
// in the corpus but not here, and why
export const UPANISADS_MISSING = ["Kena", "Muṇḍaka", "Kauṣītaki", "Maitrī"];

export const UP_SHOW = [
    { key: "sa", label: "Sanskrit", on: true },
    { key: "iast", label: "Transliteration", on: true },
    ANVAYA_SHOW,
    { key: "en", label: "English translation", on: true },
    { key: "bh", label: "Śaṅkara’s commentary (Sanskrit)", on: false },
];

const partLabel = (u, n) => (u.names ? u.names[n - 1] : u.partName ? u.partName(n) : `${u.part} ${n}`);
const partRef = (u, n) => (u.partRef ? u.partRef(n) : String(n));
const sectionOf = (v) => v.ref.split(".")[1];

/** Every Upaniṣad with its parts and, where made, the English. */
export function loadUpanisads() {
    return UPANISADS.map((u) => {
        const t = read(`${u.key}.json`);
        const enFile = path.join(dataDir, `${u.key}-en.json`);
        const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).parts : {};
        return { ...u, source: t.source, parts: t.parts.map((p) => ({ ...p, en: en[String(p.n)] || null })) };
    });
}
const fileOf = (u, n) => (u.parts.length === 1 ? `upanisad/${u.key}/index.html` : `upanisad/${u.key}/${n}.html`);
const verseCount = (u) => u.parts.reduce((a, p) => a + p.verses.length, 0);
const short = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s);

/* A unit's lines with their daṇḍas, in Devanagari or in IAST. */
const sanskrit = (v) => v.l.map((l, i) => toDevanagari(l) + (i < v.l.length - 1 ? " ।" : ` ॥ ${devNum(v.ref.replace(/ \((\d+)\)$/, ".$1"))} ॥`));
const roman = (v) => v.l.map((l, i) => l + (i < v.l.length - 1 ? " |" : " ||"));

export function upanisadPages({ esc, seoLines, headerLines }) {
    const ups = loadUpanisads();
    const audio = read("audio.json");
    const pages = {};
    const total = ups.reduce((a, u) => a + verseCount(u), 0);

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
            `    <script src="${up}upanisad.js" defer></script>`,
            `</head>`,
            `<body${bodyClass ? ` class="${bodyClass}"` : ""}>`,
            ind(headerLines(file, "upanisad/index.html"), 4),
            body,
            `</body>`,
            `</html>`,
            ``,
        ].join("\n");
    };

    const saCredit = (u) => `Sanskrit e-text from <a href="${GRETIL}${u.source}.xml">GRETIL</a>, data entry by ${esc(u.input)}${u.edition ? `, from ${esc(u.edition)}` : ""}${u.comm ? ", with the commentary ascribed to Śaṅkara" : ""}; <a href="${CCNCSA}">CC BY-NC-SA 4.0</a>. Shown in Devanagari and transliterated.`;
    const enCredit = (up) => `English translated from GRETIL’s Sanskrit by Claude, an AI model made by Anthropic, for this site; not checked by a scholar, and to be read with the Sanskrit. <a href="${up}attributions.html#upanisad">About the translation</a>.`;
    const showPanel = (u) => [
        `<details class="show">`,
        `    <summary>Choose what to show</summary>`,
        `    <div class="show-form" role="group" aria-label="What to show">`,
        `        <fieldset>`,
        `            <legend>Each passage</legend>`,
        ...UP_SHOW.filter((s) => s.key !== "bh" || u.comm).map((s) => `            <label><input type="checkbox" id="show-${s.key}"${s.on ? " checked" : ""}> ${esc(s.label)}</label>`),
        `        </fieldset>`,
        `    </div>`,
        `</details>`,
    ].join("\n");
    /* Max Müller's translation read for LibriVox: public domain, so the file
       could be cut verse by verse; for now each part's file is played whole. */
    const listen = (u, n, up) => {
        const book = audio.books[u.key];
        const a = book && book.parts[String(n)];
        if (!a) return "";
        return `<section class="listen" aria-labelledby="h-listen">
<h2 id="h-listen">Listen</h2>
<p>${u.parts.length === 1 ? "The Upaniṣad" : "This part"} in F. Max Müller’s English translation (1879–84), read for LibriVox by ${esc(book.reader)} (${esc(a.length)}). It is an older translation than the one on this page, and words and numbering differ in places.</p>
<audio controls preload="none" src="https://archive.org/download/${book.item}/${a.file}"></audio>
<p class="lic">Recording from <a href="${book.page}">LibriVox</a>, in the public domain, streamed from the Internet Archive. <a href="${up}attributions.html#upanisad">Attributions</a>.</p>
</section>`;
    };
    const bh = (paras) => `<div class="bv-bh comm" data-show="bh">
<p class="bh-h">Śaṅkara</p>
${paras.map((p) => `<p lang="sa">${esc(toDevanagari(p))}</p>`).join("\n")}
</div>`;

    /* ---- the reading pages ---- */
    const all = ups.flatMap((u) => u.parts.map((p) => ({ u, p })));
    all.forEach(({ u, p }, i) => {
        const file = fileOf(u, p.n), up = "../../";
        const prev = all[i - 1], next = all[i + 1];
        const href = (x) => (x.u === u ? `${x.p.n}.html` : `../${x.u.key}/${x.u.parts.length === 1 ? "index" : x.p.n}.html`);
        const lab = (x) => (x.u.parts.length === 1 ? x.u.en : x.u === u ? partLabel(x.u, x.p.n) : `${x.u.en} ${partRef(x.u, x.p.n)}`);
        const single = u.parts.length === 1;
        const prevA = prev ? `<a class="prev" rel="prev" href="${href(prev)}">← ${esc(lab(prev))}</a>` : `<span class="prev"></span>`;
        const nextA = next ? `<a class="next" rel="next" href="${href(next)}">${esc(lab(next))} →</a>` : `<span class="next"></span>`;
        const en = p.en;
        const anvaya = loadAnvaya("upanisad", `${u.key}-${p.n}`, p.verses);
        let lastSec = null;
        const verses = p.verses.map((v) => {
            const t = en && en[v.id];
            let head = "";
            if (u.sec && sectionOf(v) !== lastSec) {
                lastSec = sectionOf(v);
                head = `<h2 class="up-sec" id="s${lastSec}">${u.sec} ${lastSec}</h2>\n`;
            }
            return `${head}<div class="bv" id="${v.id}">
<p class="bv-n"><a href="#${v.id}">${esc(v.ref)}</a></p>
<div class="bv-body">
<div class="bv-sa">
<p class="sloka" lang="sa" data-show="sa">${sanskrit(v).map(esc).join("<br>")}</p>
<p class="iast" lang="sa-Latn" data-show="iast">${roman(v).map(esc).join("<br>")}</p>
</div>${t ? `
<div class="bv-en" data-show="en">
<p>${esc(t)}</p>
</div>` : ""}
</div>${anvaya ? `
<div class="bv-anvaya" data-show="anvaya">
<p class="bh-h">Anvaya</p>
${anvayaHtml(anvaya[v.id], esc)}
</div>` : ""}${v.bh ? `\n${bh(v.bh)}` : ""}
</div>`;
        }).join("\n");
        const intro = p.intro && p.intro.length
            ? `<div class="up-intro comm" data-show="bh">\n<p class="bh-h">Śaṅkara’s introduction</p>\n${p.intro.map((x) => `<p lang="sa">${esc(toDevanagari(x))}</p>`).join("\n")}\n</div>`
            : "";
        const title = single ? `${u.en} Upaniṣad` : `${u.en} Upaniṣad ${partRef(u, p.n)}`;
        const nameSa = u.namesSa ? u.namesSa[p.n - 1] : u.sa;
        const body = `<main class="page reader up-part">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Upaniṣads</a> › ${single ? esc(u.en) : `<a href="index.html">${esc(u.en)}</a> › ${esc(partLabel(u, p.n))}`}</nav>
<div class="reader-grid">
<aside class="reader-side" aria-label="Reading options">
${showPanel(u)}
<div class="jump" role="group" data-ups="${ups.map((x) => `${x.key}:${x.parts.length}:${esc(x.en)}`).join(",")}" data-up="${u.key}" data-part="${p.n}" data-verses="${esc(p.verses.map((v) => `${v.id}:${v.ref}`).join(" "))}" aria-label="Go to an Upaniṣad, part or passage" hidden>
    <label>Upaniṣad <select name="u"></select></label>
    ${single ? "" : `<label>${esc(u.part)} <select name="p"></select></label>\n    `}<label>Passage <select name="v"></select></label>
</div>
</aside>
<article class="reader-main">
<header class="verse-head">
${prevA}
<h1>${esc(title)}${single ? ` <span class="ref-sa" lang="sa">${nameSa}</span>` : ` <span class="ref-sa" lang="sa">${esc(nameSa)}</span>`}</h1>
${nextA}
</header>
<p class="ch-sub">${single ? "" : `${esc(partLabel(u, p.n))}: `}${p.verses.length} ${p.verses.length === 1 ? "passage" : "passages"}.${en ? "" : " The English translation of this part has not been made yet."}${u.comm ? " Śaṅkara’s commentary can be shown under each passage." : ""}</p>
${listen(u, p.n, up)}
${intro}
<div class="bverses${en ? "" : " no-en"}">
${verses}
</div>
<footer class="bhp-credits">
<p class="lic">${saCredit(u)}</p>
${en ? `<p class="lic">${enCredit(up)}</p>` : ""}
${anvaya ? `<p class="lic">${ANVAYA_CREDIT(up)}</p>` : ""}
</footer>
</article>
</div>
</main>`;
        const firstEn = en && en[p.verses[0].id];
        pages[file] = page(file, {
            title: `${title} · Indology 101`,
            description: `The ${u.en} Upaniṣad${single ? "" : `, ${partLabel(u, p.n)}`}: ${p.verses.length} passages in Sanskrit and transliteration${en ? ", with an English translation" : ""}${u.comm ? " and Śaṅkara’s commentary" : ""}.${firstEn ? ` “${short(firstEn, 120)}”` : ""}`,
            body,
            bodyClass: "reader-page",
        });
    });

    /* ---- contents pages ---- */
    for (const u of ups) {
        if (u.parts.length === 1) continue;
        const file = `upanisad/${u.key}/index.html`;
        const items = u.parts.map((p) => {
            const first = p.verses[0];
            const t = p.en && p.en[first.id];
            return `<li><a href="${p.n}.html"><span class="n">${esc(partLabel(u, p.n))}</span> <span class="first" lang="sa">${esc(toDevanagari(first.l[0]))}</span>${t ? ` <span class="en">${esc(short(t, 110))}</span>` : ""} <span class="count">${p.verses.length} passages</span></a></li>`;
        }).join("\n");
        const done = u.parts.filter((p) => p.en).length;
        const body = `<main class="page chapter-page up-contents">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Upaniṣads</a> › ${esc(u.en)}</nav>
<h1>${esc(u.en)} Upaniṣad <span class="name-sa" lang="sa">${u.sa}</span></h1>
<p class="lede">${esc(u.about)}</p>
<p class="up-facts">${esc(u.veda)}${u.recension ? `, ${esc(u.recension)}` : ""}. ${u.parts.length} ${esc(u.part.toLowerCase())}s, ${num(verseCount(u))} passages${done === u.parts.length ? ", all in English" : done ? `, ${done} ${esc(u.part.toLowerCase())}s in English so far` : ""}${u.comm ? ", with Śaṅkara’s commentary" : ""}.</p>
<ol class="verse-list">
${items}
</ol>
</main>`;
        pages[file] = page(file, {
            title: `${u.en} Upaniṣad · Indology 101`,
            description: `The ${u.en} Upaniṣad of the ${u.veda}, ${u.part.toLowerCase()} by ${u.part.toLowerCase()}: Sanskrit, transliteration${done ? ", an English translation" : ""}${u.comm ? " and Śaṅkara’s commentary" : ""}. ${u.about}`,
            body,
        });
    }

    /* ---- the index ---- */
    {
        const cards = ups.map((u) => {
            const done = u.parts.filter((p) => p.en).length;
            return `<li><a href="${u.key}/index.html"><span class="n">${esc(u.en)}</span> <span class="name-sa" lang="sa">${u.sa}</span> <span class="veda">${esc(u.veda)}</span> <span class="count">${u.parts.length > 1 ? `${u.parts.length} ${esc(u.part.toLowerCase())}s, ` : ""}${num(verseCount(u))} passages${done ? (done === u.parts.length ? ", in English" : `, partly in English`) : ""}${u.comm ? ", with Śaṅkara" : ""}</span></a></li>`;
        }).join("\n");
        const body = `<main class="page gita-index up-index">
<h1>Upaniṣads <span class="name-sa" lang="sa">उपनिषदः</span></h1>
<p class="lede">The end of the Veda (Vedānta): the teachings on Brahman and the self that close each of the four Vedas. Nine of the principal Upaniṣads, in Sanskrit with a transliteration and an English translation, and with Śaṅkara’s commentary on the seven that GRETIL gives with it.</p>
<ol class="chapter-list up-list">
${cards}
</ol>
<section class="intros" aria-labelledby="h-about">
<h2 id="h-about">About this reader</h2>
<p>The Sanskrit is GRETIL’s, from the files listed on each page; the numbering is theirs, in the form the Upaniṣads are usually cited (Kaṭha 1.2.3, Chāndogya 6.8.7). The English is a new translation made for this site by Claude, an AI model, passage by passage from that Sanskrit; it has not been checked by a scholar. The anvaya under each passage, also by Claude, sets its words in prose order with the sandhi undone, each with its meaning. The commentary is the one ascribed to Śaṅkara, in Sanskrit. Seven of the Upaniṣads can also be heard, part by part, in F. Max Müller’s older English translation, read for LibriVox. The ${UPANISADS_MISSING.slice(0, -1).join(", ")} and ${UPANISADS_MISSING.slice(-1)} Upaniṣads are not here yet: no Sanskrit text of them with a licence that allows it here has been found. See <a href="../attributions.html#upanisad">Attributions</a>.</p>
</section>
</main>`;
        pages["upanisad/index.html"] = page("upanisad/index.html", {
            title: "Upaniṣads · Indology 101",
            description: `Nine of the principal Upaniṣads, passage by passage: ${num(total)} passages in Sanskrit and transliteration, with an English translation and Śaṅkara’s commentary.`,
            body,
        });
    }
    return pages;
}

/** Rows for the site search: one per Upaniṣad and one per part ("u"). */
export function upanisadSearchRows() {
    const rows = [];
    for (const u of loadUpanisads()) {
        rows.push(["u", `${u.en} Upaniṣad`, u.sa, "", `${u.about} ${u.veda}.`, `upanisad/${u.key}/index.html`, ""]);
        if (u.parts.length === 1) continue;
        for (const p of u.parts) {
            const first = p.verses[0];
            const t = p.en && p.en[first.id];
            rows.push(["u", `${u.en} Upaniṣad ${partRef(u, p.n)}`, toDevanagari(first.l[0]), "", `${t ? short(t, 200) + " " : ""}${partLabel(u, p.n)}: ${p.verses.length} passages.`, fileOf(u, p.n), first.l.join(" ")]);
        }
    }
    return rows;
}
