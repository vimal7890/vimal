/* The Harivaṃśa, from data/harivamsha/: text-N.json (GRETIL's Sanskrit of the Poona critical
 * edition, made by scripts/import-harivamsha.mjs) and en.json (M. N. Dutt's English,
 * {"chapters": {"<n>": [{"v": [first, last], "en"}]}}: where a sentence of his covers several
 * verses they stand together). The star passages, which the edition sets apart from its text
 * and which have no English, are in the data but not on the page. scripts/reader.mjs makes
 * its pages: harivamsha/<chapter>.html. */
import fs from "node:fs";
import { devNum, inRuns, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/harivamsha/${f}`, import.meta.url), "utf8"));
/* Its three books, and the chapter each begins with; the chapters are numbered straight on. */
const PARVANS = [[1, "Harivaṃśa Parvan", "हरिवंशपर्व"], [46, "Viṣṇu Parvan", "विष्णुपर्व"], [114, "Bhaviṣya Parvan", "भविष्यपर्व"]];

export function harivamsha() {
    const en = read("en.json").chapters, last = 118;
    const extra = Object.keys(en).filter((n) => !(+n >= 1 && +n <= last));
    if (extra.length) throw new Error(`data/harivamsha/en.json: there is no chapter ${extra.join(", ")}`);
    const chapter = (n, sa) => {
        const verses = read(`text-${n}.json`).items.filter((x) => x.type === "verse");
        return {
            n, ref: String(n), file: `harivamsha/${n}.html`, title: titleOf(`harivamsha/${n}`), over: `Chapter ${n}`, sa: `${sa}, अध्यायः ${devNum(n)}`,
            items: inRuns(verses.map((v) => ({
                id: v.id, at: v.v, n: v.opening ? "Opening" : v.v,
                sp: v.parts.find((x) => x.type === "speaker")?.text, l: v.parts.filter((x) => x.type === "line").map((x) => x.text),
            })), en[n] || [], `Harivaṃśa ${n}`),
        };
    };
    return {
        at: "harivamsha", key: "vamsha-harivamsha-show", source: "harivamsha",
        layers: ["sa", "iast", "en"],
        division: ["book", "Parvan"], chapter: ["chapter", "Adhyāya"],
        credit: { sa: "the Poona critical edition, from GRETIL", en: "Manmatha Nath Dutt, 1897" },
        from: {
            file: "sa_harivaMza", edition: "P. L. Vaidya’s critical edition (Poona, 1969)", input: "a team of twenty-one, corrected by Peter Scharf",
            mends: ["The passages that the edition sets outside its text are left out, and seven slips in the numbering are put right."],
            english: {
                by: "Manmatha Nath Dutt", from: "A Prose English Translation of Harivamsha (Calcutta, 1897)", url: "https://archive.org/details/a-prose-english-translation-of-harivamsha", terms: "in the public domain",
                notes: "He translated a text more than twice as long, so what stands only there is left out, and […] marks where.",
            },
        },
        divisions: PARVANS.map(([from, title, sa], i) => ({
            n: i + 1, title, sa, chapters: Array.from({ length: (PARVANS[i + 1]?.[0] || last + 1) - from }, (_, j) => chapter(from + j, sa)),
        })),
    };
}
