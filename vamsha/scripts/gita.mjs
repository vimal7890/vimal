/* The Bhagavad Gītā, from data/gita/ (made by scripts/import-gita.mjs and
 * scripts/import-gita-aruna.mjs). gita/<c>/index.html is a chapter, read from its first verse to
 * its last, and scripts/reader.mjs makes it like any other; gita/<c>/<v>.html, which the verse's
 * number leads to, is the verse with its six commentaries, and gita/introductions.html what
 * Śaṅkara and Rāmānuja say before the first of them. */
import fs from "node:fs";
import { loadAnvaya } from "./anvaya.mjs";
import { gitaLines } from "./anvaya-texts.mjs";
import { speaks } from "./divide.mjs";
import { gitaNotes, mended, noteHtml } from "./notes.mjs";
import { GRETIL, LICENCE } from "./credits.mjs";
import { anvaya, chapterHead, curly, devNum, esc, LAYERS, nagari, num, page, pager, quoted, readerBar, scripts, short, titleOf } from "./reader.mjs";

const file = (f) => new URL(`../data/gita/${f}`, import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(file(f), "utf8"));

/* The commentaries, in the order they are listed. The Sanskrit is GRETIL's; the English, passage by
 * passage in data/gita/<key>-en.json, was made for the site (scripts/merge-commentary-en.mjs). */
export const COMMENTARIES = [
    { key: "sankara", name: "Śaṅkara", work: "Gītābhāṣya", sa: "शाङ्करभाष्यम्" },
    { key: "ramanuja", name: "Rāmānuja", work: "Gītābhāṣya", sa: "रामानुजभाष्यम्" },
    { key: "sridhara", name: "Śrīdhara Svāmī", work: "Subodhinī", sa: "श्रीधरस्वामिकृता सुबोधिनी" },
    { key: "madhusudana", name: "Madhusūdana Sarasvatī", work: "Gūḍhārthadīpikā", sa: "मधुसूदनसरस्वतीकृता गूढार्थदीपिका" },
    { key: "visvanatha", name: "Viśvanātha Cakravartī", work: "Sārārthavarṣiṇī", sa: "विश्वनाथचक्रवर्तिकृता सारार्थवर्षिणी" },
    { key: "baladeva", name: "Baladeva Vidyābhūṣaṇa", work: "Gītābhūṣaṇa", sa: "बलदेवविद्याभूषणकृतं गीताभूषणम्" },
];
const EN = Object.fromEntries(COMMENTARIES.map(({ key }) => [key, fs.existsSync(file(`${key}-en.json`)) ? read(`${key}-en.json`).passages : {}]));

const BESANT = { key: "besant", label: "Annie Besant, 1922", on: true }, ARUNA = { key: "aruna", label: "A. K. Aruna, 2019", on: false };
/* On a verse's own page one of the commentaries is there to begin with. */
const GROUPS = [
    ["The verse", [LAYERS.sa, LAYERS.iast, LAYERS.anvaya]],
    ["In English", [BESANT, ARUNA]],
    ["Commentaries in English", COMMENTARIES.filter(({ key }) => Object.keys(EN[key]).length).map((c) => ({ key: `${c.key}-en`, label: c.name, on: c.key === "sankara" }))],
    ["Commentaries in Sanskrit", COMMENTARIES.map((c) => ({ key: c.key, label: c.name, on: c.key === "sankara" }))],
];
const KEY = "vamsha-gita-show-v3", NAME = "Bhagavad Gītā", SA = "श्रीमद्भगवद्गीता", BY = "Claude, an AI model; not checked by a scholar";

const NAMES = ["अर्जुनविषादयोगः", "साङ्ख्ययोगः", "कर्मयोगः", "ज्ञानविभागयोगः", "संन्यासयोगः", "अध्यात्मयोगः", "ज्ञानयोगः", "अक्षरब्रह्मयोगः", "राजविद्याराजगुह्ययोगः",
    "विभूतियोगः", "विश्वरूपदर्शनयोगः", "भक्तियोगः", "क्षेत्रक्षेत्रज्ञविभागयोगः", "गुणत्रयविभागयोगः", "पुरुषोत्तमयोगः", "दैवासुरसम्पद्विभागयोगः", "श्रद्धात्रयविभागयोगः", "संन्यासयोगः"];

let data = null;
function load() {
    if (data) return data;
    const besant = read("besant.json"), aruna = {}, comm = Object.fromEntries(COMMENTARIES.map(({ key }) => [key, read(`${key}.json`)]));
    // Aruna's passages, each under every verse it covers
    for (const [id, p] of Object.entries(read("aruna.json").passages)) {
        const [c, from] = id.split(".").map(Number);
        for (let v = from; v <= p.to; v++) aruna[`${c}.${v}`] = { from, ...p };
    }
    // Śaṅkara on chapter 18, which GRETIL lacks: transcribed from the 1910 Srirangam edition (see sankara-18.json)
    Object.assign(comm.sankara, read("sankara-18.json").passages);
    const divided = fs.existsSync(file("iast.json")) ? read("iast.json") : {};
    const chapters = read("verses.json").chapters.map((ch) => {
        const words = loadAnvaya("gita", ch.n, ch.verses.map((v) => ({ id: `v${v.v}`, l: gitaLines(v) })));
        return { ...ch, title: titleOf(`gita/${ch.n}`), verses: ch.verses.map((v) => ({ id: `v${v.v}`, n: String(v.v), l: v.sa, iast: divided[`${ch.n}.${v.v}`], sp: v.speaker, words: words[`v${v.v}`] })) };
    });
    return (data = { besant, aruna, comm, chapters });
}

const sentence = (t) => esc(curly(t));
const plainBesant = (b) => b.text.replace(/\[\d+\]/g, "").replace(/\s+/g, " ");
const arunaText = (p) => p.en.map((t) => `<p${/ said:$/.test(t) ? ` class="speaker"` : ""}>${sentence(t).replace(/&lt;(\/?)i&gt;/g, "<$1i>")}</p>`).join("\n");
const together = (c, p) => (p.from !== p.to ? `<p class="range">${c}.${p.from}–${p.to}, together</p>\n` : "");

export function gita() {
    const { besant, aruna, comm, chapters } = load();
    const slips = [...Object.values(read("../slips-gita.json")).filter(Array.isArray).flat(), ...Object.values(gitaNotes()).flatMap((c) => Object.values(c)).flat().filter((n) => n.kind === "slip")].length;
    return {
        at: "gita", key: KEY, source: "gita",
        layers: ["sa", "iast", "anvaya", BESANT, ARUNA],
        chapter: ["chapter", "Adhyāya"],
        credit: { sa: "Annie Besant’s text; anvaya by Claude, an AI model", en: "Annie Besant, 1922; A. K. Aruna, 2019" },
        from: {
            sanskrit: `the verses as Annie Besant prints them, <a href="https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)">from Wikisource</a>, with a misprint corrected in fourteen; their transliteration parts the words as GRETIL’s files do. The commentaries are GRETIL’s: <a href="${GRETIL}sa_rAmAnuja-bhagavadgItAbhASya.xml">Rāmānuja’s</a> was typed by Sadanori Ishitobi, and <a href="${GRETIL}sa_bhagavadgItA-comm.xml">Śaṅkara’s</a> and <a href="${GRETIL}sa_bhagavadgItA-4comm.xml">the other four</a> by the Gaudiya Grantha Mandira; some ${num(Math.floor(slips / 100) * 100)} slips of typing in them are put right. Śaṅkara’s on chapter 18, which GRETIL lacks, was transcribed for this site by <a href="#claude">Claude</a> from <a href="https://archive.org/details/BhagavadGitaBhashyaAdiSankara2">the Srirangam edition of 1910</a>.`,
            translation: `Annie Besant, <a href="https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)"><i>The Bhagavad-Gita</i></a> (fourth edition, 1922); and A. K. Aruna, <a href="https://upasanayoga.org/BhG-T.htm"><i>Bhagavad Gītā</i></a> (2019), under <a href="${LICENCE}">CC BY-NC-SA 4.0</a>, whose explanations in brackets are his. To match the rest, his numbers in chapter 13 are raised by one, the hyphens within his Sanskrit words are taken out, some twenty misprints are put right, and where he takes several verses in one sentence, his words stand beside the verse they translate. The commentaries: made for this site by <a href="#claude">Claude</a>.`,
        },
        href: (v) => (v.c ? `${v.n}.html` : ""),
        english: ({ c, n, en, besant: b, aruna: a }) => (!c ? `<div class="bv-en"><p>${en}</p></div>` : `<div class="bv-en" data-show="besant">${b.speaker ? `<p class="speaker">${sentence(b.speaker)}</p>` : ""}<p>${sentence(plainBesant(b))}</p></div>
<div class="bv-en aruna" data-show="aruna">
${a.from === +n ? together(c, a) + arunaText(a) : `<p class="range">With ${c}.${a.from}</p>`}
</div>`),
        divisions: [{
            chapters: [
                ...chapters.map((ch) => ({
                    n: ch.n, ref: String(ch.n), file: `gita/${ch.n}/index.html`, title: ch.title, name: NAMES[ch.n - 1], sa: `अध्यायः ${devNum(ch.n)}, ${NAMES[ch.n - 1]}`,
                    items: ch.verses.map((v) => ({ ...v, c: ch.n, besant: besant[`${ch.n}.${v.n}`], aruna: aruna[`${ch.n}.${v.n}`], en: sentence(plainBesant(besant[`${ch.n}.${v.n}`])) })),
                })),
                introductions(),
            ],
        }],
    };
}

/** What two of the commentators say before the first verse, paragraph by paragraph. */
function introductions() {
    const sa = read("intros.json"), doubts = gitaNotes();
    const by = COMMENTARIES.filter(({ key }) => sa[key]);
    return {
        extra: true, n: "", ref: "introductions", file: "gita/introductions.html", over: "The commentaries", sa: "भाष्योपोद्घातौ", name: "भाष्योपोद्घातौ",
        title: "Śaṅkara’s and Rāmānuja’s introductions", layers: ["sa", "iast"],
        credit: { sa: "GRETIL’s text", en: "Claude, an AI model; not checked by a scholar" },
        items: by.flatMap(({ key, name, sa: work }) => {
            const paras = mended(sa[key].split(/\n\n+/), doubts[key]?.intro).list, en = EN[key].intro;
            if (paras.length !== en.length) throw new Error(`data/gita/${key}-en.json: the introduction has ${en.length} paragraphs, not ${paras.length}`);
            return [{ h: `${name}’s introduction`, sa: work, id: key }, ...paras.map((p, i) => ({ id: `${key}-${i + 1}`, n: String(i + 1), l: p.split("\n"), prose: true, en: sentence(en[i]) }))];
        }),
        doubts: by.map(({ key, name }) => ({ id: key, n: name, left: mended([], doubts[key]?.intro).notes })).filter((d) => d.left.length).map(({ left, ...d }) => ({ ...d, html: left.map((n) => noteHtml(n)).join(" ") })),
    };
}

/** A page for each verse, with its commentaries: {file: html}. */
export function gitaVerses(site) {
    const { besant, aruna, comm, chapters } = load(), pages = {}, notes = gitaNotes(), up = "../../attributions.html";
    const all = chapters.flatMap((ch) => ch.verses.map((v) => ({ ch, v, file: `gita/${ch.n}/${v.n}.html`, name: `${ch.n}.${v.n}` })));
    const paras = (list) => quoted(list).map((p) => {
        const lines = p.split("\n").map((l) => esc(nagari(l.trim()))).filter(Boolean);
        return `<p${lines.length > 1 ? ` class="q"` : ""}>${lines.join("<br>")}</p>`;
    }).join("\n");
    const block = (key, title, by, body) => `<section class="text" data-show="${key}" aria-labelledby="h-${key}">
<h2 id="h-${key}">${title}${by ? ` <a class="by" href="${up}#${by[0]}">${by[1]}</a>` : ""}</h2>
${body}
</section>`;
    all.forEach(({ ch, v, file, name }, i) => {
        const c = ch.n, b = besant[name], a = aruna[name], t = scripts({ ...v, n: name }), avail = new Set(["sa", "iast", "anvaya", "besant", "aruna"]), blocks = [];
        const footnotes = (s) => s.replace(/\[(\d+)\]/g, (m, n) => `<sup><a href="#n${n}" id="r${n}">${n}</a></sup>`);
        blocks.push(block("besant", BESANT.label, null, `${b.speaker ? `<p class="speaker">${sentence(b.speaker)}</p>\n` : ""}${b.text.split(/\n\n+/).map((p) => `<p>${footnotes(sentence(p))}</p>`).join("\n")}${b.notes.length ? `\n<ol class="notes">${b.notes.map((n, k) => `<li id="n${k + 1}">${sentence(n)}</li>`).join("")}</ol>` : ""}`));
        blocks.push(block("aruna", ARUNA.label, null, together(c, a) + arunaText(a)));
        for (const cm of COMMENTARIES) {
            const rec = comm[cm.key][name], key = rec && `${c}.${rec.from}-${rec.to}`, en = rec && EN[cm.key][key];
            if (!rec) continue;
            const { list, notes: said } = mended((rec.deva || rec.text).split(/\n\n+/), (notes[cm.key] || {})[key]);
            // what is said of many verses at once is given at the last of them
            const later = rec.to - rec.from + 1 > 8 && +v.n !== rec.to && `<p class="none">On verses ${c}.${rec.from} to ${c}.${rec.to} together: see <a href="${rec.to}.html">${c}.${rec.to}</a>.</p>`;
            const on = rec.from !== rec.to ? `<p class="range">On verses ${c}.${rec.from}–${rec.to}</p>\n` : "";
            avail.add(cm.key);
            blocks.push(block(cm.key, `<span lang="sa">${cm.sa}</span>`, null, later || `${on}<div class="comm" lang="sa">\n${rec.deva ? list.map((p) => `<p>${esc(p)}</p>`).join("\n") : paras(list)}\n</div>`));
            if (!en) continue;
            avail.add(`${cm.key}-en`);
            const doubts = said.length ? `\n<p class="tnote" id="notes-${cm.key}">On the text: ${said.map((n) => noteHtml(n)).join(" ")}</p>` : "";
            blocks.push(block(`${cm.key}-en`, cm.name, ["claude", "in English by Claude, an AI model"], later || `${on}<div class="comm comm-en">\n${en.map((p) => `<p>${sentence(p)}</p>`).join("\n")}\n</div>${doubts}`));
        }
        pages[file] = page(site, file, {
            title: `${NAME} ${name}`,
            description: `${NAME} ${name} in Sanskrit, word by word and in English, with six commentaries. “${short(curly(plainBesant(b)).replace(/“/g, "‘").replace(/”/g, "’"), 150)}”`,
            bar: readerBar({
                up: [["../index.html", NAME], [`index.html#v${v.n}`, `Chapter ${c}`]], key: KEY,
                groups: GROUPS.map(([legend, items]) => [legend, items.map((s) => ({ ...s, na: !avail.has(s.key) }))]),
                jump: `data-count="${ch.verses.length}" data-verse="${v.n}"`,
            }),
            body: `<main class="page reader">
<article class="reader-main verse-page" data-book="${NAME}" data-sa="${SA}" data-ref="${name}">
${chapterHead({ sa: `अध्यायः ${devNum(c)}, श्लोकः ${devNum(v.n)}`, over: `Chapter ${c}: ${ch.title}`, title: `Verse ${v.n}`, by: "" })}
<div class="texts">
<section class="verse" data-show="sa" lang="sa" aria-label="The verse">
${v.sp ? `<p class="speaker">${esc(v.sp)}</p>\n` : ""}<p class="sloka">${t.sa.map(esc).join("<br>")}</p>
</section>
<section class="verse verse-iast" data-show="iast" lang="sa-Latn" aria-label="Transliteration">
${v.sp ? `<p class="speaker">${esc(speaks(scripts({ l: [v.sp], n: "" }).iast[0].replace(/\s*\|+$/, "")))}</p>\n` : ""}<p class="iast">${t.iast.map(esc).join("<br>")}</p>
</section>
<section class="verse verse-anvaya" data-show="anvaya" aria-label="Anvaya, word by word">
${anvaya(v.words)}
<p class="by">Anvaya by <a href="${up}#claude">${BY}</a></p>
</section>
${blocks.join("\n")}
</div>
${pager(file, all[i - 1], all[i + 1])}</article>
</main>`,
        });
    });
    return pages;
}

/** The search's rows for the verses: the number, the Sanskrit and Besant's English. */
export function gitaRows() {
    const { besant, chapters } = load();
    return chapters.flatMap((ch) => ch.verses.map((v) => [`${ch.n}.${v.n}`, scripts({ ...v, n: "" }).iast.map((l) => l.replace(/\s*\|+\s*$/, "")).join(" "), short(curly(plainBesant(besant[`${ch.n}.${v.n}`])), 200)]));
}
