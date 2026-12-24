/* Vālmīki's Rāmāyaṇa, from data/ramayana/: text-N.json (GRETIL's Sanskrit of the Baroda
 * critical edition, made by scripts/import-ramayana.mjs) and en-N.json (SanskritSahitya.org's
 * English with our corrections, ours.json, put in by scripts/import-ramayana-en.mjs:
 * {"sargas": {"<sarga>": [{"v": [first, last], "en"}]}}, a passage for each verse).
 * scripts/reader.mjs makes its pages: ramayana/<kāṇḍa>/<sarga>.html. */
import fs from "node:fs";
import { inRuns, num, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/ramayana/${f}`, import.meta.url), "utf8"));
const KANDAS = [
    ["Bāla Kāṇḍa", "बालकाण्डम्", "Rāma’s birth and boyhood in Ayodhyā, the sage Viśvāmitra, Śiva’s bow at Mithilā, and the wedding of Rāma and Sītā."],
    ["Ayodhyā Kāṇḍa", "अयोध्याकाण्डम्", "Daśaratha’s promise to Kaikeyī, Rāma’s exile with Sītā and Lakṣmaṇa, and Bharata’s refusal of the throne."],
    ["Araṇya Kāṇḍa", "अरण्यकाण्डम्", "The years in the forest, the rākṣasas of Daṇḍaka, and the abduction of Sītā by Rāvaṇa."],
    ["Kiṣkindhā Kāṇḍa", "किष्किन्धाकाण्डम्", "Rāma’s alliance with Sugrīva, the death of Vālin, and the search for Sītā."],
    ["Sundara Kāṇḍa", "सुन्दरकाण्डम्", "Hanumān’s leap to Laṅkā, and his meeting with Sītā in the aśoka grove."],
    ["Yuddha Kāṇḍa", "युद्धकाण्डम्", "The bridge across the sea, the war for Laṅkā, the death of Rāvaṇa, and the return to Ayodhyā."],
    ["Uttara Kāṇḍa", "उत्तरकाण्डम्", "Rāvaṇa’s history, Rāma’s reign, Sītā’s second exile, her sons Kuśa and Lava, and the end."],
];

const OURS = "https://github.com/vimal7890/vimal/blob/main/vamsha/data/ramayana/ours.json";

export const ramayana = () => ({
    at: "ramayana", key: "vamsha-ramayana-show", source: "ramayana",
    layers: ["sa", "iast", "en"],
    division: ["book", "Kāṇḍa"], chapter: ["chapter", "Sarga"],
    credit: { sa: "the Baroda critical edition, from GRETIL", en: "Gemini for SanskritSahitya.org, corrected by Claude, both AI models; not checked by a scholar" },
    from: {
        file: "sa_rAmAyaNa", edition: "the critical edition (Baroda, 1960–75)", input: "Muneo Tokunaga, revised by John Smith and proofread by ten others",
        mends: ["In 6.53.32 the file has half a line twice, and what should stand there is taken from the southern edition."],
        translation: `one line for each verse, made for <a href="https://www.sanskritsahitya.org/ramayanam">SanskritSahitya.org</a> by Gemini 2.5 Pro, an AI model, and shared by that site for free use. <a href="#claude">Claude</a> read it through against the Sanskrit for this one, wrote <a href="${OURS}">${num(Object.keys(read("ours.json")).length)} of the 18,761 verses</a> anew, and made its names and spelling the same as elsewhere here. No scholar has checked it.`,
    },
    divisions: KANDAS.map(([title, sa, about], i) => {
        const k = i + 1, en = read(`en-${k}.json`).sargas, { sargas } = read(`text-${k}.json`);
        const extra = Object.keys(en).filter((n) => !sargas.some((s) => String(s.n) === n));
        if (extra.length) throw new Error(`data/ramayana/en-${k}.json: there is no sarga ${extra.join(", ")}`);
        return {
            n: k, dir: String(k), title, sa, about,
            chapters: sargas.map((s) => ({
                n: s.n, ref: `${k}.${s.n}`, file: `ramayana/${k}/${s.n}.html`, title: titleOf(`ramayana/${k}/${s.n}`),
                items: inRuns(s.verses.map((v) => ({ id: v.id, n: String(v.v), l: v.l })), en[s.n] || [], `Rāmāyaṇa ${k}.${s.n}`),
            })),
        };
    }),
});
