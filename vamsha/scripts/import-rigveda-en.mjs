/* Builds data/rigveda/en.json, the Ṛgveda's English, from VedaWeb's transcription.
 *
 *   node vamsha/scripts/import-rigveda-en.mjs SOURCE_DIR
 *
 * SOURCE_DIR holds griffith.csv from VedaWebProject/vedaweb-data on GitHub
 * (rigveda/translations/eng/), CC BY-NC-SA 4.0: Ralph T. H. Griffith's translation
 * (second edition, Benares 1896-97), one line per verse, "MM.SSS.VV<tab>text", with the
 * same 10,552 verses as our Sanskrit. It was read by machine, keeps many slips, and runs
 * Griffith's lines together. The whole of it was compared, word by word and mark by mark,
 * with scans of the printed volumes. data/rigveda/en-mends.json holds what came of that:
 *
 *   mends {"m.s.v": [[as it stands there, as it should be], …]}, applied in order, each
 *         of which must be found exactly once
 *   own   {"m.s.v": English}: the verses Griffith left in Latin or out, translated for this
 *         site by Claude and shown as such
 *
 * and data/rigveda/en-lines.json the places where his lines begin: for each verse, the numbers
 * of the gaps between its words (a space, or the place after a dash) at which one does. In
 * en.json a line ends with "\n".
 *
 * Changed throughout: long vowels are written ā ī ū (he prints a circumflex), ṛ for r̥,
 * and his Ṣ/ṣ (for श) is the usual Ś/ś; the capitals that open each hymn are lowered. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const src = process.argv[2];
if (!src) {
    console.error("usage: node vamsha/scripts/import-rigveda-en.mjs SOURCE_DIR");
    process.exit(1);
}
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "rigveda");
const read = (f) => JSON.parse(fs.readFileSync(path.join(data, f), "utf8"));
const { mends, own } = read("en-mends.json");
const { lines } = read("en-lines.json");

const LETTERS = { "â": "ā", "î": "ī", "û": "ū", "Â": "Ā", "Î": "Ī", "Û": "Ū", "ṣ": "ś", "Ṣ": "Ś" };
const NAMES = new Set("AGNI INDRA SOMA BRAHMAṆASPATI MARUTS KING THUNDERER HEROES HEAVENLY SOMA-DRINKER MUCH-INVOKED I".split(" "));
const letters = (s) => s.replace(/r̥/g, "ṛ").replace(/R̥/g, "Ṛ").replace(/[âîûÂÎÛṣṢ]/g, (c) => LETTERS[c]);
/** "BEAUTIFUL Vāyu, come" → "Beautiful Vāyu, come" */
function opening(s) {
    const words = s.split(" ");
    for (let i = 0; i < words.length; i++) {
        const w = words[i].replace(/[^\p{L}\p{N}\p{M}-]/gu, "");
        if (!w || w !== w.toUpperCase()) break;
        if (w.length > 1) words[i] = i === 0 || NAMES.has(w) ? words[i][0] + words[i].slice(1).toLowerCase() : words[i].toLowerCase();
    }
    return words.join(" ");
}
/** The text of a verse with a new line at each of the gaps `starts`. */
function set(t, starts) {
    let n = 0;
    return t.replace(/ |(?<=—)(?=[^ ])/g, (gap) => starts.includes(++n) ? "\n" : gap);
}

const source = {};
for (const line of fs.readFileSync(path.join(src, "griffith.csv"), "utf8").split("\n")) {
    const m = /^(\d\d)\.(\d{3})\.(\d\d)\t(.*)$/.exec(line);
    if (m) source[`${+m[1]}.${+m[2]}.${+m[3]}`] = m[3] === "01" ? opening(letters(m[4].trim())) : letters(m[4].trim());
}

const wrong = [];
let mended = 0;
const out = {};
for (let b = 1; b <= 10; b++) {
    const book = read(`text-${b}.json`);
    out[b] = {};
    for (const s of book.suktas) {
        out[b][s.n] = s.verses.map((v, i) => {
            const key = `${b}.${s.n}.${v.v}`;
            if (own[key]) return own[key];
            let t = source[key];
            if (!t) { wrong.push(`${key}: not in the source`); return ""; }
            for (const [from, to] of mends[key] || []) {
                if (t.split(from).length !== 2) wrong.push(`${key}: “${from}” is there ${t.split(from).length - 1} times`);
                t = t.replace(from, () => to);
                mended++;
            }
            return set(t.replace(/\s+/g, " ").trim(), lines[b][s.n][i]);
        });
    }
}
if (Object.keys(source).length !== 10552) wrong.push(`${Object.keys(source).length} verses in the source, not 10,552`);
for (const key of [...Object.keys(mends), ...Object.keys(own)]) if (!source[key]) wrong.push(`en-mends.json: there is no verse ${key}`);
if (wrong.length) {
    console.error(wrong.slice(0, 40).join("\n"));
    process.exit(1);
}
fs.writeFileSync(path.join(data, "en.json"), JSON.stringify({
    _about: "Ralph T. H. Griffith's English for the Ṛgveda (second edition, 1896-97), after VedaWeb's transcription, CC BY-NC-SA 4.0, proofread for this site against scans of the book, with his lines. Written by scripts/import-rigveda-en.mjs; mend en-mends.json and en-lines.json, not this file. own: the verses translated for this site by Claude, because Griffith gives them in Latin or not at all.",
    own: Object.keys(own),
    mandalas: out,
}, null, 0).replace(/("\d+":\[)/g, "\n$1") + "\n");
console.log(`Ṛgveda English: 10,552 verses, ${mended} mends in ${Object.keys(mends).length} verses, ${Object.keys(own).length} the site's own.`);
