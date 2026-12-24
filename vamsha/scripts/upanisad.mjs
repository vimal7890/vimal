/* Nine of the principal Upaniṣads, each a book of its own, from data/upanisad/: <key>.json
 * (GRETIL's Sanskrit, with Śaṅkara's commentary where GRETIL has it, made by
 * scripts/import-upanisad.mjs), <key>-en.json (the English, made for the site) and anvaya/.
 * scripts/reader.mjs makes their pages: upanisad/<key>/index.html for one that is all on a
 * page (Īśa, Māṇḍūkya), and upanisad/<key>/<n>.html for the parts of the others. */
import fs from "node:fs";
import { loadAnvaya } from "./anvaya.mjs";
import { curly, devNum, esc, namedSa, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/upanisad/${f}`, import.meta.url), "utf8"));
/* `chapter` is what a page's part is called, `section` the parts within it where there are any, and
 * `file`, `input` and `mends` what attributions.html says of GRETIL's text. */
const SANSKNET = "members of the SANSKNET project";
const UPANISADS = [
    { key: "isa", comm: true, file: "sa_IzopaniSad-or-IzAvAsyopaniSadkANva-recension-comm", input: SANSKNET },
    { key: "katha", chapter: ["chapter", "Vallī"], edition: "Patrick Olivelle’s text", file: "sa_kathopaniSad", input: "the Vienna University Student Team",
      ref: (n) => `${n <= 3 ? 1 : 2}.${n <= 3 ? n : n - 3}`, over: (n) => `Chapter ${n <= 3 ? 1 : 2}, part ${n <= 3 ? n : n - 3}`, sa: (n) => `अध्यायः ${n <= 3 ? "१" : "२"}, वल्ली ${devNum(n <= 3 ? n : n - 3)}` },
    { key: "prasna", comm: true, chapter: ["question", "Praśna"], file: "sa_praznopaniSad-comm", input: SANSKNET,
      mends: ["Words of the commentary that had got into 2.9 are taken out."] },
    { key: "mandukya", comm: true, file: "sa_mANDUkyopaniSad-comm", input: SANSKNET },
    { key: "taittiriya", comm: true, chapter: ["chapter", "Vallī"], section: ["section", "Anuvāka"], edition: "the Motilal Banarsidass edition of 1964", file: "sa_taittirIyopaniSad-zaMkarabhASya", input: "Ivan Andrijanić",
      mends: ["The file runs its words together, as Devanagari does; in the transliteration they are set apart here by the anvaya. The last line of 1.4.2, which it gives twice, stands once."],
      names: ["शिक्षावल्ली", "ब्रह्मानन्दवल्ली", "भृगुवल्ली"] },
    { key: "aitareya", comm: true, chapter: ["chapter", "Adhyāya"], section: ["section", "Khaṇḍa"], file: "sa_aitareyopaniSad-comm", input: SANSKNET },
    { key: "chandogya", comm: true, chapter: ["chapter", "Prapāṭhaka"], section: ["section", "Khaṇḍa"], file: "sa_chAndogyopaniSad-comm", input: SANSKNET,
      mends: ["Five passages (3.15.5, 4.7.1, 4.7.2, 6.2.4 and 8.3.5) stand only in a second typing at the end of the file, and are taken from it. In 1.8.4 a lost word is put back."] },
    { key: "brhadaranyaka", comm: true, chapter: ["chapter", "Adhyāya"], section: ["section", "Brāhmaṇa"], file: "sa_bRhadAraNyakopaniSadkANva-recension-comm", input: SANSKNET,
      mends: ["The second half of 4.4.22, the question in 3.4.1 and some words in 2.6.3 and 3.7.14, which the file had lost, are put back; the last verse of 3.9.28, which it gives twice, stands once."] },
    { key: "svetasvatara", chapter: ["chapter", "Adhyāya"], file: "sa_zvetAzvataropaniSad", input: "S. H., proofread by John Manetta" },
];

export const upanisads = () => UPANISADS.map((u) => {
    const { parts } = read(`${u.key}.json`), en = read(`${u.key}-en.json`).parts, single = parts.length === 1;
    return {
        at: `upanisad/${u.key}`, key: "vamsha-upanisad-show-v2", source: `upanisad-${u.key}`, unit: "passage",
        layers: ["sa", "iast", "anvaya", "bh", "en"],
        chapter: u.chapter,
        credit: {
            sa: `${u.edition ? `${u.edition}, from GRETIL` : "GRETIL’s text"}${u.comm ? ", with Śaṅkara’s commentary" : ""}; anvaya by Claude, an AI model`,
            en: "Claude, an AI model; not checked by a scholar",
        },
        from: { edition: u.edition, file: u.file, input: u.input, mends: u.mends, english: { own: true } },
        divisions: [{
            chapters: parts.map((p) => {
                const ref = u.ref ? u.ref(p.n) : String(p.n), words = loadAnvaya("upanisad", `${u.key}-${p.n}`, p.verses);
                let section = null;
                return {
                    n: ref, ref, file: single ? `upanisad/${u.key}/index.html` : `upanisad/${u.key}/${p.n}.html`,
                    title: single ? "" : titleOf(`upanisad/${u.key}/${p.n}`), over: u.over?.(p.n), name: u.names?.[p.n - 1], sa: u.names?.[p.n - 1] || u.sa?.(p.n), intro: p.intro,
                    items: p.verses.flatMap((v) => {
                        // cited by the whole of it (6.8.7), and numbered on its page by what comes after the page's own number
                        const n = single ? v.ref : v.ref.slice(ref.length + 1), s = u.section && n.split(".")[0], out = [];
                        if (s && s !== section) { out.push({ h: `Section ${s}`, sa: namedSa(u.section, s), id: `s${s}` }); section = s; }
                        out.push({ id: v.id, n, l: v.l, words: words?.[v.id], en: esc(curly(en[p.n][v.id])), gloss: v.bh });
                        return out;
                    }),
                };
            }),
        }],
    };
});
