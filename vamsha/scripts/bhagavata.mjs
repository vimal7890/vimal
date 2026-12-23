/* The Bhāgavata Purāṇa, from data/bhagavata/: text-NN.json (GRETIL's Sanskrit, made by
 * scripts/import-bhagavata.mjs), en-NN.json (the English, made for the site) and anvaya/.
 * scripts/reader.mjs makes its pages: bhagavata/<book>/<chapter>.html. */
import fs from "node:fs";
import { loadAnvaya } from "./anvaya.mjs";
import { bhagavataVerses } from "./anvaya-texts.mjs";
import { bhagavataNotes, mended, noteHtml } from "./notes.mjs";
import { curly, esc, titleOf } from "./reader.mjs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/bhagavata/${f}`, import.meta.url), "utf8"));
const BOOKS_SA = ["प्रथमः", "द्वितीयः", "तृतीयः", "चतुर्थः", "पञ्चमः", "षष्ठः", "सप्तमः", "अष्टमः", "नवमः", "दशमः", "एकादशः", "द्वादशः"].map((o) => `${o} स्कन्धः`);

export function bhagavata() {
    const noted = bhagavataNotes();
    return {
        at: "bhagavata", key: "vamsha-bhagavata-show", source: "bhagavata",
        layers: ["sa", "iast", "anvaya", "en"],
        division: ["book", "Skandha"], chapter: ["chapter", "Adhyāya"],
        credit: { sa: "GRETIL’s text; anvaya by Claude, an AI model", en: "Claude, an AI model; not checked by a scholar" },
        from: {
            file: "sa_bhAgavatapurANa", input: "Ulrich Stiehl", english: { own: true },
            mends: ["Verses given a wrong chapter number, or split in two, are put right; half-lines typed twice are given once; a long ṝ that had dropped out of 17 words is put back; and 327 slips of typing are corrected.", "Books 1, 2 and 6 to 9 run their words together in the file, as Devanagari does; in the transliteration they are set apart here by the anvaya."],
        },
        divisions: BOOKS_SA.map((sa, i) => {
            const b = i + 1, file = `${String(b).padStart(2, "0")}.json`, en = read(`en-${file}`).chapters;
            return {
                n: b, dir: String(b), sa, title: titleOf(`bhagavata/${b}`),
                chapters: read(`text-${file}`).chapters.map((ch) => {
                    const ref = `${b}.${ch.n}`, notes = noted[ref] || {}, words = loadAnvaya("bhagavata", ref, bhagavataVerses(ch, notes));
                    const text = new Map(ch.verses.map((v) => [v.id, mended(v.l, notes[v.id])]));
                    const note = (v) => (text.get(v.id).notes.length ? ` <a class="nref" href="#note-${v.id}" aria-label="Note on the text of verse ${esc(v.v)}">note</a>` : "");
                    return {
                        n: ch.n, ref, file: `bhagavata/${b}/${ch.n}.html`, title: titleOf(`bhagavata/${b}/${ch.n}`),
                        items: ch.verses.map((v) => {
                            const t = en[ch.n]?.[v.id];
                            return { id: v.id, n: String(v.v), l: text.get(v.id).list, sp: v.sp, prose: v.prose, words: words[v.id], enSp: t?.sp, en: t && esc(curly(t.en)) + note(v) };
                        }),
                        doubts: [...(ch.notes || []), ...ch.verses.filter((v) => text.get(v.id).notes.length).map((v) => ({ id: v.id, n: v.v, html: text.get(v.id).notes.map((n) => noteHtml(n, esc)).join(" ") }))],
                    };
                }),
            };
        }),
    };
}
