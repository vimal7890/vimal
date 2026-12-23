/* The Ṛgveda, from data/rigveda/: text-N.json (GRETIL's Sanskrit, with its Vedic accents, made
 * by scripts/import-rigveda.mjs) and en.json (Griffith's English, made by
 * scripts/import-rigveda-en.mjs; `own` lists the verses he gives in Latin or leaves out,
 * which are translated for the site). scripts/reader.mjs makes its pages:
 * rigveda/<maṇḍala>/<sūkta>.html. */
import fs from "node:fs";
import { creditOf } from "./ours.mjs";
import { curly, esc, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/rigveda/${f}`, import.meta.url), "utf8"));
const GRIFFITH = "Ralph T. H. Griffith, 1896";

export function rigveda() {
    const { mandalas: en, own } = read("en.json");
    /* a hymn where some verses are not Griffith's says whose they are */
    const hymn = (m, { n, verses }) => {
        const items = verses.map((v, i) => ({ id: v.id, n: String(v.v), l: v.l, en: esc(curly(en[m][n][i])), own: own.includes(`${m}.${n}.${v.v}`) }));
        const credit = m === 10 && n === 106 ? { credit: { en: `${GRIFFITH}; verses 5 to 8 probably H. H. Wilson` } } : creditOf(GRIFFITH, items);
        return { n, ref: `${m}.${n}`, file: `rigveda/${m}/${n}.html`, title: titleOf(`rigveda/${m}/${n}`), items, ...credit };
    };
    return {
        at: "rigveda", key: "vamsha-rigveda-show", source: "rigveda",
        layers: ["sa", "iast", "en"],
        division: ["book", "Maṇḍala"], chapter: ["hymn", "Sūkta"],
        credit: { sa: "GRETIL’s text, with the Vedic accents", en: GRIFFITH },
        from: {
            file: "sa_Rgveda-edAufrecht", edition: "Theodor Aufrecht’s edition (1877)", input: "Barend A. Van Nooten and Gary B. Holland, revised by Detlef Eichler",
            english: {
                by: "Ralph T. H. Griffith", from: "The Hymns of the Rigveda (second edition, Benares, 1896–97)", url: "https://github.com/VedaWebProject/vedaweb-data", terms: "in the public domain",
                notes: "The transcription is VedaWeb’s, from the University of Cologne (CC BY-NC-SA 4.0); some 2,300 of its slips were corrected here against scans of the book. The words for 10.106.5 to 8, which he would not attempt, are VedaWeb’s, and seem to be H. H. Wilson’s. The titles of the hymns follow his headings. Eleven verses he gives in Latin, or leaves out, for their plain speaking about sex.",
            },
        },
        divisions: Array.from({ length: 10 }, (_, i) => i + 1).map((m) => ({
            n: m, dir: String(m), title: titleOf(`rigveda/${m}`),
            chapters: read(`text-${m}.json`).suktas.map((x) => hymn(m, x)),
        })),
    };
}
