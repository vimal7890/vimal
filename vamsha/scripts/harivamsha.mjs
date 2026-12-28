/* The Harivaṃśa, from data/harivamsha/: text-N.json (GRETIL's Sanskrit of the Poona critical
 * edition, made by scripts/import-harivamsha.mjs) and en.json (M. N. Dutt's English,
 * {"chapters": {"<n>": [{"v": [first, last], "en"}]}}: where a sentence of his covers several
 * verses they stand together; ours.mjs adds the few verses he has not) and anvaya/<chapter>.txt. The star
 * passages, which the edition sets apart from its text and which have no English, are in the data but not
 * on the page. scripts/reader.mjs makes its pages: harivamsha/<chapter>.html. */
import fs from "node:fs";
import { MADE, loadAnvaya } from "./anvaya.mjs";
import { hariLines } from "./anvaya-texts.mjs";
import { creditOf, withOurs } from "./ours.mjs";
import { devNum, inRuns, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/harivamsha/${f}`, import.meta.url), "utf8"));
/* Its three books, and the chapter each begins with; the chapters are numbered straight on. */
const DUTT = "Manmatha Nath Dutt, 1897", PARVANS = [[1, "Harivaṃśa Parvan", "हरिवंशपर्व"], [46, "Viṣṇu Parvan", "विष्णुपर्व"], [114, "Bhaviṣya Parvan", "भविष्यपर्व"]];

export function harivamsha() {
    const en = read("en.json").chapters, last = 118;
    const extra = Object.keys(en).filter((n) => !(+n >= 1 && +n <= last));
    if (extra.length) throw new Error(`data/harivamsha/en.json: there is no chapter ${extra.join(", ")}`);
    const text = Array.from({ length: last }, (_, i) => read(`text-${i + 1}.json`).items.filter((x) => x.type === "verse"));
    const at = (n) => new Map(text[n - 1].map((v) => [v.v, v.id]));     // his passages go by the verses' numbers, ours by their ids
    const english = withOurs("harivamsha", text.map((verses, i) => ({ id: String(i + 1), ids: verses.map((v) => v.id), passages: (en[i + 1] || []).map((p) => ({ ...p, v: p.v.map((v) => at(i + 1).get(v) ?? v) })) })));
    const sanskrit = (words) => `the Poona critical edition, from GRETIL${words ? MADE : ""}`;
    const chapter = (n, sa) => {
        const words = loadAnvaya("harivamsha", String(n), text[n - 1].map((v) => ({ id: v.id, l: hariLines(v) })));
        const items = inRuns(text[n - 1].map((v) => ({
            id: v.id, at: v.id, n: v.opening ? "Opening" : v.v,
            sp: v.parts.find((x) => x.type === "speaker")?.text, l: v.parts.filter((x) => x.type === "line").map((x) => x.text), words: words?.[v.id],
        })), english[n - 1], `Harivaṃśa ${n}`);
        return { n, ref: String(n), file: `harivamsha/${n}.html`, title: titleOf(`harivamsha/${n}`), over: `Chapter ${n}`, sa: `${sa}, अध्यायः ${devNum(n)}`, items, glossed: !!words, credit: { sa: sanskrit(words), ...creditOf(DUTT, items).credit } };
    };
    const divisions = PARVANS.map(([from, title, sa], i) => ({
        n: i + 1, title, sa, chapters: Array.from({ length: (PARVANS[i + 1]?.[0] || last + 1) - from }, (_, j) => chapter(from + j, sa)),
    }));
    return {
        at: "harivamsha", key: "vamsha-harivamsha-show", source: "harivamsha",
        layers: ["sa", "iast", "anvaya", "en"],
        division: ["book", "Parvan"], chapter: ["chapter", "Adhyāya"],
        credit: { sa: sanskrit(divisions.some((d) => d.chapters.some((c) => c.glossed))), en: DUTT },
        from: {
            file: "sa_harivaMza", edition: "P. L. Vaidya’s critical edition (Poona, 1969)", input: "a team of twenty-one, corrected by Peter Scharf",
            mends: ["The passages that the edition sets outside its text are left out, and seven slips in the numbering are put right."],
            english: {
                by: "Manmatha Nath Dutt", from: "A Prose English Translation of Harivamsha (Calcutta, 1897)", url: "https://archive.org/details/a-prose-english-translation-of-harivamsha", terms: "in the public domain",
                notes: "He translated a text more than twice as long, so what stands only there is left out, and […] marks where.",
            },
        },
        divisions,
    };
}
