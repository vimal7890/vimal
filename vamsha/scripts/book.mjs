/* The visual library: the home page's bookcase, and the fourteen texts on it laid out as
 * books. It is a layer over pages that are whole without it: the readers' scripts write
 * plain HTML, and this adds book.css, book.js and a class to it. book.js then sets the
 * page's text on facing pages.
 *
 * To go back to the plain site, set LIBRARY to false and run the build. The site as it was
 * before the library is commit a366d4700 (22 December 2026). */
export const LIBRARY = true;

/** The books, in the order they stand. `at` is the folder a book's pages are in; `w` and
 *  `h` how thick (by the length of the text) and how tall the spine is; `cloth` its colour. */
export const BOOKS = [
    { at: "rigveda", en: "Ṛgveda", sa: "ऋग्वेदः", w: 88, h: 97, cloth: "#6f2418", about: "The hymns of the oldest Veda: 10,552 verses with their Vedic accents." },
    { at: "upanisad/isa", en: "Īśa Upaniṣad", sa: "ईशोपनिषद्", w: 36, h: 78, cloth: "#9a5a17", about: "Eighteen verses on the Lord in all that moves, with Śaṅkara’s commentary." },
    { at: "upanisad/katha", en: "Kaṭha Upaniṣad", sa: "कठोपनिषद्", w: 42, h: 80, cloth: "#8a4a14", about: "Death teaches the boy Naciketas what lies beyond it." },
    { at: "upanisad/prasna", en: "Praśna Upaniṣad", sa: "प्रश्नोपनिषद्", w: 40, h: 78, cloth: "#9a5a17", about: "Six questions put to the sage Pippalāda, with Śaṅkara’s commentary." },
    { at: "upanisad/mandukya", en: "Māṇḍūkya Upaniṣad", sa: "माण्डूक्योपनिषद्", w: 36, h: 80, cloth: "#8a4a14", about: "Twelve passages on Om and the four states of the self, with Śaṅkara’s commentary." },
    { at: "upanisad/taittiriya", en: "Taittirīya Upaniṣad", sa: "तैत्तिरीयोपनिषद्", w: 42, h: 78, cloth: "#9a5a17", about: "From food to bliss: the sheaths of the self, with Śaṅkara’s commentary." },
    { at: "upanisad/aitareya", en: "Aitareya Upaniṣad", sa: "ऐतरेयोपनिषद्", w: 38, h: 80, cloth: "#8a4a14", about: "How the self made the worlds and entered them, with Śaṅkara’s commentary." },
    { at: "upanisad/chandogya", en: "Chāndogya Upaniṣad", sa: "छान्दोग्योपनिषद्", w: 64, h: 82, cloth: "#9a5a17", about: "“You are that”: Uddālaka and Śvetaketu, with Śaṅkara’s commentary." },
    { at: "upanisad/brhadaranyaka", en: "Bṛhadāraṇyaka Upaniṣad", sa: "बृहदारण्यकोपनिषद्", w: 72, h: 84, cloth: "#8a4a14", about: "The great forest book of Yājñavalkya, with Śaṅkara’s commentary." },
    { at: "upanisad/svetasvatara", en: "Śvetāśvatara Upaniṣad", sa: "श्वेताश्वतरोपनिषद्", w: 42, h: 78, cloth: "#9a5a17", about: "The one God, Rudra, who rules the worlds with his powers." },
    { at: "gita", en: "Bhagavad Gītā", sa: "श्रीमद्भगवद्गीता", w: 62, h: 88, cloth: "#1f2f56", about: "Kṛṣṇa and Arjuna on the field of Kurukṣetra, with six commentaries." },
    { at: "ramayana", en: "Rāmāyaṇa", sa: "रामायणम्", w: 104, h: 99, cloth: "#1f4634", about: "Vālmīki’s story of Rāma, in seven kāṇḍas." },
    { at: "harivamsha", en: "Harivaṃśa", sa: "हरिवंशः", w: 74, h: 92, cloth: "#4a2347", about: "The supplement to the Mahābhārata: Kṛṣṇa’s family and his life." },
    { at: "bhagavata", en: "Bhāgavata Purāṇa", sa: "श्रीमद्भागवतपुराणम्", w: 98, h: 95, cloth: "#7a1f2b", about: "From the creation to the Kali Yuga, in twelve books, every chapter chanted." },
];

const bookOf = (file) => BOOKS.find((b) => file.startsWith(`${b.at}/`));

/** Where the page before or after is not one that turns there is nothing to animate; the
 *  browser counts that as an error unless it is told that it does not matter. */
const QUIET = `['pageswap','pagereveal'].forEach(function(t){addEventListener(t,function(e){var v=e.viewTransition;if(v)[v.ready,v.finished,v.updateCallbackDone].forEach(function(p){p.catch(function(){})})})})`;

/** Run before the page is painted: marks it as a book, and says which way it was turned to,
 *  so that it opens at its last page when you come back from the one after. If book.js
 *  cannot be loaded the class goes, and the plain page is there. */
const HEAD = `<script>(function(h){h.classList.add('book');try{h.dataset.turn=sessionStorage.turn||'';sessionStorage.removeItem('turn')}catch(e){}})(document.documentElement);${QUIET}</script>`;

/** A reader's page as a page of a book, or the page as it was if it is not in one. */
export function asBook(file, html) {
    const book = LIBRARY && bookOf(file);
    if (!book) return html;
    const up = "../".repeat(file.split("/").length - 1);
    return html
        .replace(`<html lang="en">`, `<html lang="en" style="--cloth:${book.cloth}">`)
        // the book is set in the reader's own serif, which has every letter of the transliteration
        .replace(/ *<link rel="preload"[^>]*Bagnard[^>]*>\n/, "")
        .replace(/( *)(<link rel="stylesheet" href="[^"]*site\.css">\n)/, (m, sp, link) => `${m}${sp}<link rel="stylesheet" href="${up}book.css">\n${sp}${HEAD}\n`)
        // last of the scripts; the page is painted once it is set, not before
        .replace("</head>", `    <script src="${up}book.js" defer blocking="render" onerror="document.documentElement.classList.remove('book')"></script>\n</head>`);
}

/** All a reader's pages, each as a page of its book. */
export const asBooks = (pages) => Object.fromEntries(Object.entries(pages).map(([file, html]) => [file, asBook(file, html)]));

/** What the bookcase needs in the home page's head. */
export const SHELF = [`<link rel="stylesheet" href="book.css">`, `<script>${QUIET}</script>`, `<script src="shelf.js" defer></script>`];

/** The bookcase, for the home page. */
export const shelves = (esc) => [
    `<div class="case">`,
    `<ul class="shelf" aria-label="The books">`,
    ...BOOKS.map((b) => `<li><a class="spine" href="${b.at}/index.html" style="--w:${b.w};--h:${b.h};--n:${b.en.normalize("NFC").length};--cloth:${b.cloth}" data-about="${esc(b.about)}"><span class="back"><span class="sa" lang="sa">${b.sa}</span><span class="en">${esc(b.en)}</span></span><span class="front" aria-hidden="true"></span></a></li>`),
    `</ul>`,
    `</div>`,
    `<p class="label" aria-hidden="true">Choose a book to open it.</p>`,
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
        <p>From the creation to the coming of the Kali Yuga, in twelve books, with every chapter chanted. In Sanskrit and English.</p>
    </a>
</div>`.split("\n");
