/* Every text without a script of its own: those of data/texts/catalogue.json, from the
 * Mārkaṇḍeya Purāṇa to the Sūrya Siddhānta. data/texts/<key>.json holds each one's Sanskrit
 * (GRETIL's, made by scripts/import-texts.mjs), data/texts/en/<key>.json its English
 * ({chapters: {chapter: {verse id: text}}}, or a chapter as passages [{v: [first id, last id],
 * en}] where the translator runs verses together), and data/texts/anvaya/<key>/<chapter>.txt
 * its anvaya. scripts/reader.mjs makes their pages, texts/<key>/index.html and
 * texts/<key>/<chapter>.html; allTexts() makes texts/index.html, the list of everything. */
import fs from "node:fs";
import { loadAnvaya } from "./anvaya.mjs";
import { workVerses } from "./anvaya-texts.mjs";
import { GROUPS } from "./book.mjs";
import { cap, contents, curly, devNum, esc, englishRuns, num, page, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/texts/${f}`, import.meta.url), "utf8"));

/** Whose the English is, and of what year: "Georg Bühler, 1886". */
const translator = (e) => `${e.short || e.by}, ${/(\d{4}(?:–\d{2,4})?)(?!.*\d{4})/.exec(e.from)[1]}`;

function chapters(w) {
    const en = read(`en/${w.key}.json`).chapters, all = read(`${w.key}.json`).chapters, single = all.length === 1;
    const stray = Object.keys(en).filter((id) => !all.some((c) => c.id === id));
    if (stray.length) throw new Error(`data/texts/en/${w.key}.json: there is no chapter ${stray.join(", ")}`);
    return all.map((c) => {
        const where = `data/texts/en/${w.key}.json: ${c.id}`, own = en[c.id] || {}, ids = c.verses.map((v) => v.id);
        if (!Array.isArray(own)) { const lost = Object.keys(own).filter((id) => !ids.includes(id)); if (lost.length) throw new Error(`${where}: there is no verse ${lost.join(", ")}`); }
        const passages = Array.isArray(own) ? own : ids.filter((id) => own[id]).map((id) => ({ v: [id, id], en: own[id] }));
        const words = loadAnvaya("texts", `${w.key}/${c.id}`, workVerses(w, c));
        const verses = c.verses.map((v) => ({ id: v.id, n: !v.v ? "–" : /^0(\.|$)/.test(v.v) ? "Opening" : v.v, l: v.l, sp: v.sp, words: words?.[v.id] }));
        const html = (t) => t && esc(curly(t)).replace(/\n/g, "<br>");
        return {
            n: c.ref.split(".").pop(), ref: c.ref, id: c.id, file: `texts/${w.key}/${single ? "index" : c.id}.html`,
            title: single ? "" : titleOf(`texts/${w.key}/${c.id}`), doubts: c.notes,
            items: englishRuns(ids, passages, where).map(({ from, to, en }) => (from === to ? { ...verses[from], en: html(en) } : { verses: verses.slice(from, to + 1), en: html(en) })),
        };
    });
}

/** The chapters under the parts they are in: by the first number of 2.4, or, where the parts are
 *  not numbered (`chs` in the catalogue: the Nārada Smṛti), by the letter before the number. */
function divisions(w, list) {
    if (w.chs) return Object.entries(w.chs).map(([letter, { en, sa, one }]) => ({
        over: en, title: "", sa,
        chapters: list.filter((c) => c.ref.startsWith(letter)).map((c) => {
            const n = c.ref.slice(letter.length).replace("-", "–");
            return { ...c, n, ref: letter === "m" ? `${en.toLowerCase()} ${n}` : n, over: cap(one ? `${one} ${n}` : `${en}, ${n}`), sa: `${sa} ${devNum(n)}` };
        }),
    }));
    if (!w.part) return [{ chapters: list }];
    const parts = [...new Set(list.map((c) => c.ref.split(".")[0]))];
    return parts.map((n) => ({ n, title: parts.length > 1 ? titleOf(`texts/${w.key}/${n}`) : "", chapters: list.filter((c) => c.ref.split(".")[0] === n) }));
}

let made = null;
export const texts = () => (made ||= read("catalogue.json").works.map((w) => ({
    at: `texts/${w.key}`, key: "vamsha-texts-show", source: `text-${w.key}`, unit: w.unit, prose: !!w.unit, note: w.partial,
    layers: ["sa", "iast", "anvaya", "en"],
    division: w.part && ["book", w.part], chapter: w.ch && [w.ch === "Sarga" ? "canto" : "chapter", w.ch],
    credit: { sa: w.edition ? `${w.edition.replace(/ \([^)]*\)/g, "")}, from GRETIL` : "GRETIL’s text", en: translator(w.english) },
    divisions: divisions(w, chapters(w)),
    from: w,
}))));

/** All Texts: every book of the bookcase, in its groups and in its order there. */
export function allTexts(site) {
    const total = GROUPS.reduce((n, g) => n + g.books.length, 0);
    return {
        "texts/index.html": page(site, "texts/index.html", {
            title: "All Texts",
            description: `The ${total} books of the Indic Library: the Ṛgveda and the Upaniṣads, the epics and Purāṇas, poetry, philosophy, yoga and law, each in Sanskrit and transliteration with an English translation beside it.`,
            script: "",
            body: `<main class="page front all">
<h1>All Texts</h1>
<p class="lede">${num(total)} books, each in Sanskrit with an English translation beside it.</p>
${GROUPS.map((g) => `<h2 class="toc-part">${esc(g.en)}</h2>
${contents("texts/index.html", g.books.map((b) => ({ n: "", file: `${b.at}/index.html`, title: b.en, sa: b.sa, about: b.about })))}`).join("\n")}
</main>`,
        }),
    };
}
