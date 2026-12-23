/* The visual library: the home page's bookcase, and the fourteen texts on it laid out as
 * books. It is a layer over pages that are whole without it: the readers' scripts write
 * plain HTML, and this adds book.css, book.js, leaf.js and a class to it. book.js then sets
 * the page's text on facing pages, and leaf.js turns them.
 *
 * To go back to the plain site, set LIBRARY to false and run the build. The site as it was
 * before the library is commit a366d4700 (22 December 2026). */
import { readFileSync } from "node:fs";
import { posix } from "node:path";

export const LIBRARY = true;

/** Where everything is in the pictures of the bookcase, in fractions of each: written by
 *  tools/library/ when it makes them. `desk`, `tablet` and `phone` are three bookcases. */
const SCENE = JSON.parse(readFileSync(new URL("../data/library.json", import.meta.url), "utf8"));
const CASES = [["phone", "(max-width: 600px)"], ["tablet", "(max-width: 1080px)"], ["desk"]];
const pc = (n) => +(n * 100).toFixed(2);
/** A box as custom properties: --desk: top right bottom left, as an inset. */
const inset = ([x0, y0, x1, y1]) => `${pc(y0)}% ${pc(1 - x1)}% ${pc(1 - y1)}% ${pc(x0)}%`;
const places = (box) => CASES.map(([c]) => `--${c}:${inset(box(SCENE[c]))}`).join(";");
// (a phone's screen is finer than the eye, so it is sent three fifths of what it could show)
const srcset = (c) => SCENE[c].widths.map((w) => `library/${c}-${w}.webp ${w}w`).join(", ");

/** The books, in the groups they stand in and in their order there. `at` is the folder a
 *  book's pages are in; `w` and `h` how thick (by the length of the text) and how tall it is;
 *  `cloth` its colour; `spine` its titles where they need two lines. The pictures of them are
 *  made from these (tools/library/). `about` is what the brass plate says of it: one line. */
export const GROUPS = [
    { key: "veda", en: "Veda and Upaniṣads", books: [
        { at: "rigveda", en: "Ṛgveda", sa: "ऋग्वेदः", w: 88, h: 97, cloth: "#6f2418", about: "The hymns of the oldest Veda, with their Vedic accents." },
        { at: "upanisad/isa", en: "Īśa Upaniṣad", sa: "ईशोपनिषद्", w: 36, h: 78, cloth: "#9a5a17", about: "The Lord in all that moves, with Śaṅkara’s commentary." },
        { at: "upanisad/katha", en: "Kaṭha Upaniṣad", sa: "कठोपनिषद्", w: 42, h: 80, cloth: "#8a4a14", about: "Death teaches the boy Naciketas what lies beyond it." },
        { at: "upanisad/prasna", en: "Praśna Upaniṣad", sa: "प्रश्नोपनिषद्", w: 40, h: 78, cloth: "#9a5a17", about: "Six questions put to the sage Pippalāda." },
        { at: "upanisad/mandukya", en: "Māṇḍūkya Upaniṣad", sa: "माण्डूक्योपनिषद्", w: 36, h: 80, cloth: "#8a4a14", about: "Twelve passages on Om and the four states of the self." },
        { at: "upanisad/taittiriya", en: "Taittirīya Upaniṣad", sa: "तैत्तिरीयोपनिषद्", w: 42, h: 78, cloth: "#9a5a17", about: "From food to bliss: the sheaths of the self." },
        { at: "upanisad/aitareya", en: "Aitareya Upaniṣad", sa: "ऐतरेयोपनिषद्", w: 38, h: 80, cloth: "#8a4a14", about: "How the self made the worlds and entered them." },
        { at: "upanisad/chandogya", en: "Chāndogya Upaniṣad", sa: "छान्दोग्योपनिषद्", w: 64, h: 82, cloth: "#9a5a17", about: "“You are that”: Uddālaka teaches his son Śvetaketu." },
        { at: "upanisad/brhadaranyaka", en: "Bṛhadāraṇyaka Upaniṣad", sa: "बृहदारण्यकोपनिषद्", w: 72, h: 84, cloth: "#8a4a14", about: "The great forest book of Yājñavalkya." },
        { at: "upanisad/svetasvatara", en: "Śvetāśvatara Upaniṣad", sa: "श्वेताश्वतरोपनिषद्", w: 42, h: 78, cloth: "#9a5a17", about: "The one God, Rudra, who rules the worlds with his powers." },
        { at: "texts/kaivalya-upanishad", en: "Kaivalya Upaniṣad", sa: "कैवल्योपनिषद्", w: 36, h: 76, cloth: "#7d4a18", about: "Brahmā teaches the way to the aloneness of the self." },
        { at: "texts/brahmabindu-upanishad", en: "Brahmabindu Upaniṣad", sa: "ब्रह्मबिन्दूपनिषद्", w: 36, h: 78, cloth: "#94591f", about: "The mind binds when it clings, and frees when it lets go." },
        { at: "texts/nadabindu-upanishad", en: "Nādabindu Upaniṣad", sa: "नादबिन्दूपनिषद्", w: 36, h: 76, cloth: "#7d4a18", about: "The syllable Om as a bird, and the worlds it leads to." },
        { at: "texts/kaushitaki-brahmana", en: "Kauṣītaki Brāhmaṇa", sa: "कौषीतकिब्राह्मणम्", w: 60, h: 90, cloth: "#58241a", about: "The fire offerings and the Soma sacrifice, explained." },
    ] },
    { key: "epics", en: "Epics and Purāṇas", books: [
        { at: "ramayana", en: "Rāmāyaṇa", sa: "रामायणम्", w: 104, h: 99, cloth: "#1f4634", about: "Vālmīki’s story of Rāma, in seven kāṇḍas." },
        { at: "gita", en: "Bhagavad Gītā", sa: "श्रीमद्भगवद्गीता", w: 62, h: 88, cloth: "#1f2f56", about: "Kṛṣṇa and Arjuna on the field, with six commentaries." },
        { at: "harivamsha", en: "Harivaṃśa", sa: "हरिवंशः", w: 74, h: 92, cloth: "#4a2347", about: "The supplement to the Mahābhārata: Kṛṣṇa’s family and life." },
        { at: "bhagavata", en: "Bhāgavata Purāṇa", sa: "श्रीमद्भागवतपुराणम्", w: 98, h: 95, cloth: "#7a1f2b", spine: ["श्रीमद्भागवत<br>पुराणम्", "Bhāgavata<br>Purāṇa"], about: "From the creation to the Kali Yuga, in twelve books." },
        { at: "texts/vishnu-purana", en: "Viṣṇu Purāṇa", sa: "विष्णुपुराणम्", w: 78, h: 94, cloth: "#22425f", spine: ["विष्णु<br>पुराणम्", "Viṣṇu<br>Purāṇa"], about: "Creation, the lines of the kings and Kṛṣṇa’s life, in six books." },
        { at: "texts/markandeya-purana", en: "Mārkaṇḍeya Purāṇa", sa: "मार्कण्डेयपुराणम्", w: 74, h: 91, cloth: "#1d4a47", spine: ["मार्कण्डेय<br>पुराणम्", "Mārkaṇḍeya<br>Purāṇa"], about: "Hariścandra, Madālasā, and the goddess’s victories." },
        { at: "texts/devi-gita", en: "Devī Gītā", sa: "देवीगीता", w: 44, h: 82, cloth: "#8c2a1c", about: "The goddess teaches her father, the mountain Himālaya." },
        { at: "texts/narada-pancharatra", en: "Nāradapañcarātra", sa: "नारदपञ्चरात्रम्", w: 50, h: 85, cloth: "#4d4a1f", about: "A Vaiṣṇava Saṃhitā of devotion to Kṛṣṇa." },
    ] },
    { key: "poetry", en: "Poetry and the arts", books: [
        { at: "texts/raghuvamsha", en: "Raghuvaṃśa", sa: "रघुवंशम्", w: 56, h: 88, cloth: "#2f4a2a", about: "Kālidāsa’s kings of Rāma’s line." },
        { at: "texts/meghaduta", en: "Meghadūta", sa: "मेघदूतम्", w: 40, h: 80, cloth: "#3b4c5c", about: "An exile asks a cloud to carry his message." },
        { at: "texts/ritusamhara", en: "Ṛtusaṃhāra", sa: "ऋतुसंहारम्", w: 40, h: 78, cloth: "#6a3a52", about: "The six seasons, in six cantos." },
        { at: "texts/kama-sutra", en: "Kāma Sūtra", sa: "कामसूत्रम्", w: 54, h: 86, cloth: "#7d2440", about: "Vātsyāyana on love, courtship and marriage." },
        { at: "texts/surya-siddhanta", en: "Sūrya Siddhānta", sa: "सूर्यसिद्धान्तः", w: 46, h: 83, cloth: "#20344a", about: "The Sun teaches astronomy to the asura Maya." },
    ] },
    { key: "philosophy", en: "Philosophy and yoga", books: [
        { at: "texts/samkhya-karika", en: "Sāṃkhya Kārikā", sa: "सांख्यकारिका", w: 38, h: 79, cloth: "#2b4753", about: "Matter, and the person who watches it, told apart." },
        { at: "texts/samkhya-sutra", en: "Sāṃkhya Sūtra", sa: "सांख्यसूत्रम्", w: 40, h: 81, cloth: "#31505a", about: "Sūtras ascribed to Kapila, the founder of Sāṃkhya." },
        { at: "texts/nyaya-sutra", en: "Nyāya Sūtra", sa: "न्यायसूत्रम्", w: 42, h: 82, cloth: "#2b4753", about: "Gautama on proof, doubt, debate and fallacy." },
        { at: "texts/vaisheshika-sutra", en: "Vaiśeṣika Sūtra", sa: "वैशेषिकसूत्रम्", w: 40, h: 80, cloth: "#31505a", about: "Kaṇāda on what there is, with matter made of atoms." },
        { at: "texts/brahma-sutra", en: "Brahma Sūtra", sa: "ब्रह्मसूत्रम्", w: 42, h: 84, cloth: "#6a2f22", about: "Bādarāyaṇa’s threads through the Upaniṣads." },
        { at: "texts/gaudapada-karika", en: "Gauḍapāda Kārikā", sa: "गौडपादकारिका", w: 40, h: 79, cloth: "#7a3a1e", about: "Waking and dream are alike unreal; nothing is ever born." },
        { at: "texts/vivekachudamani", en: "Vivekacūḍāmaṇi", sa: "विवेकचूडामणिः", w: 46, h: 83, cloth: "#6a2f22", about: "The crest-jewel of discernment, ascribed to Śaṅkara." },
        { at: "texts/ashtavakra-gita", en: "Aṣṭāvakra Gītā", sa: "अष्टावक्रगीता", w: 40, h: 78, cloth: "#7a3a1e", about: "The sage Aṣṭāvakra on the self that is already free." },
        { at: "texts/yoga-sutra", en: "Yoga Sūtra", sa: "योगसूत्रम्", w: 40, h: 81, cloth: "#46502b", about: "Patañjali on the stilling of the mind." },
        { at: "texts/gheranda-samhita", en: "Gheraṇḍa Saṃhitā", sa: "घेरण्डसंहिता", w: 42, h: 80, cloth: "#46502b", about: "A yoga of seven means, from the cleansings to samādhi." },
    ] },
    { key: "law", en: "Law and statecraft", books: [
        { at: "texts/manusmriti", en: "Manusmṛti", sa: "मनुस्मृतिः", w: 62, h: 90, cloth: "#3f2015", about: "Manu on the creation, the stages of life, kings and law." },
        { at: "texts/yajnavalkya-smriti", en: "Yājñavalkya Smṛti", sa: "याज्ञवल्क्यस्मृतिः", w: 48, h: 86, cloth: "#5e1f1f", about: "Conduct, legal procedure and penance, in three books." },
        { at: "texts/parashara-smriti", en: "Parāśara Smṛti", sa: "पराशरस्मृतिः", w: 44, h: 83, cloth: "#5a4420", about: "The law-book that names itself the one for the Kali age." },
        { at: "texts/narada-smriti", en: "Nārada Smṛti", sa: "नारदस्मृतिः", w: 46, h: 85, cloth: "#3f2a3c", about: "Courts, evidence, and the eighteen titles of dispute." },
        { at: "texts/vishnu-smriti", en: "Viṣṇu Smṛti", sa: "विष्णुस्मृतिः", w: 54, h: 86, cloth: "#1f3a52", about: "A hundred chapters of law, spoken by Viṣṇu to the Earth." },
        { at: "texts/gautama-dharmasutra", en: "Gautama Dharmasūtra", sa: "गौतमधर्मसूत्रम्", w: 44, h: 82, cloth: "#4f3a1f", about: "Rules of conduct, usually held to be the oldest of their kind." },
        { at: "texts/baudhayana-dharmasutra", en: "Baudhāyana Dharmasūtra", sa: "बौधायनधर्मसूत्रम्", w: 48, h: 84, cloth: "#3d3a26", about: "The law of a school of the Black Yajurveda." },
        { at: "texts/arthashastra", en: "Arthaśāstra", sa: "अर्थशास्त्रम्", w: 74, h: 92, cloth: "#1d3b2c", about: "Kauṭilya on kings, revenue, spies, policy and war." },
    ] },
];
export const BOOKS = GROUPS.flatMap((g) => g.books.map((b) => ({ ...b, id: b.at.replace("/", "-"), group: g.key })));

/** The picture each book opens on, in frontispieces/: all of them CC0, from museums. */
const FRONTS = JSON.parse(readFileSync(new URL("../data/frontispieces.json", import.meta.url), "utf8"));

const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
function frontispiece(book, up) {
    const p = FRONTS[book.at];
    if (!p) throw new Error(`data/frontispieces.json has no picture for ${book.en}`);
    const [[w, h], [W, H]] = p.sizes;
    const src = (a, b) => `${up}frontispieces/${p.file}-${Math.max(a, b)}.webp`;
    // (as with the bookcase, a phone is sent less than its screen could show)
    return `<figure class="frontis" style="--r:${(w / h).toFixed(3)}"><img src="${src(w, h)}" srcset="${src(w, h)} ${w}w, ${src(W, H)} ${W}w" sizes="(max-width: 859px) 38vw, 32vw" width="${w}" height="${h}" alt="${attr(p.alt)}" fetchpriority="high"><figcaption><i>${p.title}</i>, ${p.origin}. <a href="${p.source}">${p.museum}</a>, public domain.</figcaption></figure>\n`;
}

/** The order a book is read in, to be turned through from its first page to its last: the
 *  contents, then each chapter, and where the chapters are in parts, the contents of each
 *  part before them. It is what the lists of contents say. */
function order(pages, index) {
    if (/class="[^"]*\breader-main\b/.test(pages[index])) return [index]; // a chapter, or a book that is all on one page
    const list = pages[index].match(/<ol class="(?:chapter|verse)-list[^>]*>([\s\S]*?)<\/ol>/);
    if (!list) throw new Error(`${index}: a page of contents with no list`);
    return [index, ...[...list[1].matchAll(/<li><a href="([^"#]+)"/g)].flatMap(([, href]) => order(pages, posix.join(posix.dirname(index), href)))];
}

const bookOf = (file) => BOOKS.find((b) => file.startsWith(`${b.at}/`));

/** Where the page before or after is not one that turns there is nothing to animate; the
 *  browser counts that as an error unless it is told that it does not matter. */
const QUIET = `['pageswap','pagereveal'].forEach(function(t){addEventListener(t,function(e){var v=e.viewTransition;if(v)[v.ready,v.finished,v.updateCallbackDone].forEach(function(p){p.catch(function(){})})})})`;

/** Run before the page is painted: marks it as a book, and says which way it was turned to,
 *  so that it opens at its last page when you come back from the one after. If book.js
 *  cannot be loaded the class goes, and the plain page is there. */
const HEAD = `<script>(function(h){h.classList.add('book');try{h.dataset.turn=sessionStorage.turn||'';sessionStorage.removeItem('turn')}catch(e){}})(document.documentElement);${QUIET}</script>`;

/** A reader's page as a page of its book; `prev` and `next` are the pages it is turned to. */
function asBook(file, html, book, prev, next) {
    const up = "../".repeat(file.split("/").length - 1), index = `${book.at}/index.html`;
    const to = (rel, page) => page ? `<link rel="${rel}" href="${posix.relative(posix.dirname(file), page)}">` : "";
    html = html
        .replace(`<html lang="en">`, `<html lang="en" style="--cloth:${book.cloth}">`)
        // the book is set in the reader's own serif, which has every letter of the transliteration
        .replace(/ *<link rel="preload"[^>]*Bagnard[^>]*>\n/, "")
        .replace(/( *)(<link rel="stylesheet" href="[^"]*site\.css">\n)/, (m, sp, link) => `${m}${sp}<link rel="stylesheet" href="${up}book.css">\n${sp}${HEAD}\n`)
        // last of the scripts; the page is painted once it is set, not before
        .replace("</head>", `${[to("prev", prev), to("next", next)].filter(Boolean).map((l) => `    ${l}\n`).join("")}    <script src="${up}leaf.js" defer blocking="render"></script>\n    <script src="${up}book.js" defer blocking="render" onerror="document.documentElement.classList.remove('book')"></script>\n</head>`);
    if (file === index) return html
        .replace("<h1", () => `${frontispiece(book, up)}<h1`)
        .replace(/<ol class="(?:chapter|verse)-list/, (m) => `<h2 class="contents-h" id="contents">Contents</h2>\n${m}`);
    // the way back from a chapter is to the contents, not to the picture
    return html.replace(/<nav class="crumbs"[\s\S]*?<\/nav>/, (nav) => nav.replace(/href="([^"#]+)"/g, (m, href) => posix.join(posix.dirname(file), href) === index ? `href="${href}#contents"` : m));
}

/** All a reader's pages, each as a page of its book, or as it was if it is not in one. */
export function asBooks(pages) {
    if (!LIBRARY) return pages;
    const turns = {};
    for (const book of BOOKS) {
        if (!pages[`${book.at}/index.html`]) continue;
        const pp = order(pages, `${book.at}/index.html`);
        pp.forEach((file, i) => { turns[file] = [pp[i - 1], pp[i + 1]]; });
        // a verse of the Gītā by itself is turned to the next verse, as its own links say
        const lost = Object.keys(pages).filter((f) => f.startsWith(`${book.at}/`) && !turns[f] && !(book.at === "gita" && /\/\d+\/\d+\.html$/.test(f)));
        if (lost.length) throw new Error(`not in the order of ${book.en}: ${lost.slice(0, 5).join(", ")}`);
    }
    return Object.fromEntries(Object.entries(pages).map(([file, html]) => {
        const book = bookOf(file);
        return [file, book ? asBook(file, html, book, ...(turns[file] || [])) : html];
    }));
}

/** What the bookcase needs in the home page's head. */
export const SHELF = [`<link rel="stylesheet" href="book.css">`, `<script>${QUIET}</script>`, `<script src="shelf.js" defer></script>`];

/** The bookcase, for the home page. */
export const shelves = (esc) => [
    `<div class="case">`,
    `<picture>`,
    ...CASES.filter(([, media]) => media).map(([c, media]) => `<source media="${media}" srcset="${srcset(c)}" sizes="${c === "phone" ? "60vw" : "100vw"}" width="${SCENE[c].w}" height="${SCENE[c].h}">`),
    `<img class="scene" src="library/desk-${SCENE.desk.widths[0]}.webp" srcset="${srcset("desk")}" sizes="100vw" width="${SCENE.desk.w}" height="${SCENE.desk.h}" alt="" fetchpriority="high">`,
    `</picture>`,
    `<span class="flame" style="${places((s) => [...s.flame, ...s.flame])}" aria-hidden="true"></span>`,
    `<ul class="shelf" aria-label="The books">`,
    ...BOOKS.map((b) => {
        const id = b.at.replace("/", "-");
        if (!CASES.every(([c]) => SCENE[c].books[id])) throw new Error(`${b.en} is not in the pictures of the bookcase: see tools/library/README.md`);
        return `<li style="${places((s) => s.books[id])}"><a class="spine" href="${b.at}/index.html" style="--cloth:${b.cloth};--ar:${(59.4 / b.h).toFixed(3)}" data-id="${id}" data-out="${inset(SCENE.desk.out[id])}" data-about="${esc(b.about)}"><span class="sa" lang="sa">${b.sa}</span> <span class="en">${esc(b.en)}</span></a></li>`;
    }),
    `</ul>`,
    `<p class="label" style="${places((s) => s.plate)}" aria-hidden="true">Choose a book to open it.</p>`,
    `</div>`,
];

/** The home page without the library: a card for each of the six readers. */
export const DOORS = `<div class="doors">
    <a class="door" href="rigveda/index.html">
        <h2>Ṛgveda <span lang="sa">ऋग्वेदः</span></h2>
        <p>The hymns of the oldest Veda: 10,552 verses with their Vedic accents. In Sanskrit and English.</p>
    </a>
    <a class="door" href="upanisad/index.html">
        <h2>Upaniṣads <span lang="sa">उपनिषदः</span></h2>
        <p>Nine of the principal Upaniṣads, seven of them with Śaṅkara's commentary. In Sanskrit and English.</p>
    </a>
    <a class="door" href="gita/index.html">
        <h2>Bhagavad Gītā <span lang="sa">श्रीमद्भगवद्गीता</span></h2>
        <p>Kṛṣṇa and Arjuna on the field of Kurukṣetra, verse by verse, with six commentaries. In Sanskrit and English.</p>
    </a>
    <a class="door" href="ramayana/index.html">
        <h2>Rāmāyaṇa <span lang="sa">रामायणम्</span></h2>
        <p>Vālmīki's story of Rāma in seven kāṇḍas. In Sanskrit and English.</p>
    </a>
    <a class="door" href="harivamsha/index.html">
        <h2>Harivaṃśa <span lang="sa">हरिवंशः</span></h2>
        <p>The supplement to the Mahābhārata: Kṛṣṇa's family and his life. In Sanskrit and English.</p>
    </a>
    <a class="door" href="bhagavata/index.html">
        <h2>Bhāgavata Purāṇa <span lang="sa">श्रीमद्भागवतपुराणम्</span></h2>
        <p>From the creation to the coming of the Kali Yuga, in twelve books. In Sanskrit and English.</p>
    </a>
</div>`.split("\n");
