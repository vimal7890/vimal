/* The Ṛgveda, from data/rigveda/: text-N.json (GRETIL's Sanskrit, with its Vedic accents, made
 * by scripts/import-rigveda.mjs) and en.json (Griffith's English, made by
 * scripts/import-rigveda-en.mjs; `own` lists the verses he gives in Latin or leaves out,
 * which are translated for the site) and anvaya/<maṇḍala>/<sūkta>.txt. scripts/reader.mjs makes its
 * pages: rigveda/<maṇḍala>/<sūkta>.html. */
import fs from "node:fs";
import { MADE, loadAnvaya } from "./anvaya.mjs";
import { creditOf } from "./ours.mjs";
import { curly, esc, num, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/rigveda/${f}`, import.meta.url), "utf8"));
const GRIFFITH = "Ralph T. H. Griffith, 1896";
/** A verse in its lines, each of which hangs when it runs over. */
const inLines = (t) => { const lines = t.split("\n"); return lines.length === 1 ? t : lines.map((l) => `<span class="ln">${l}</span>`).join(" "); };

export function rigveda() {
    const mended = Object.values(read("en-mends.json").mends).flat().length;
    const { mandalas: en, own } = read("en.json");
    /* a hymn where some verses are not Griffith's says whose they are */
    const sanskrit = (words) => `GRETIL’s text, with the Vedic accents${words ? MADE : ""}`;
    const hymn = (m, { n, verses }) => {
        const words = loadAnvaya("rigveda", `${m}/${n}`, verses);
        const items = verses.map((v, i) => ({ id: v.id, n: String(v.v), l: v.l, en: inLines(esc(curly(en[m][n][i]))), own: own.includes(`${m}.${n}.${v.v}`), words: words?.[v.id] }));
        const credit = m === 10 && n === 106 ? { en: `${GRIFFITH}; verses 5 to 8 probably H. H. Wilson` } : creditOf(GRIFFITH, items).credit;
        return { n, ref: `${m}.${n}`, file: `rigveda/${m}/${n}.html`, title: titleOf(`rigveda/${m}/${n}`), items, glossed: !!words, credit: { sa: sanskrit(words), ...credit } };
    };
    const divisions = Array.from({ length: 10 }, (_, i) => i + 1).map((m) => ({
        n: m, dir: String(m), title: titleOf(`rigveda/${m}`), chapters: read(`text-${m}.json`).suktas.map((x) => hymn(m, x)),
    }));
    return {
        at: "rigveda", key: "vamsha-rigveda-show", source: "rigveda",
        layers: ["sa", "iast", "anvaya", "en"],
        division: ["book", "Maṇḍala"], chapter: ["hymn", "Sūkta"],
        credit: { sa: sanskrit(divisions.some((d) => d.chapters.some((c) => c.glossed))), en: GRIFFITH },
        from: {
            file: "sa_Rgveda-edAufrecht", edition: "Theodor Aufrecht’s edition (1877)", input: "Barend A. Van Nooten and Gary B. Holland, revised by Detlef Eichler",
            english: {
                by: "Ralph T. H. Griffith", from: "The Hymns of the Rigveda (second edition, Benares, 1896–97)", url: "https://github.com/VedaWebProject/vedaweb-data", terms: "in the public domain",
                notes: `The transcription is VedaWeb’s, from the University of Cologne (CC BY-NC-SA 4.0); it was compared here with scans of the book, which corrected some ${num(Math.floor(mended / 100) * 100)} of its slips and gave back the lines of his verse. The words for 10.106.5 to 8, which he would not attempt, are VedaWeb’s, and seem to be H. H. Wilson’s. The titles of the hymns follow his headings. Eleven verses he gives in Latin, or leaves out, for their plain speaking about sex.`,
            },
        },
        divisions,
    };
}
