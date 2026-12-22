/* Adds checked English translations to data/bhagavata/en-NN.json. Run by hand:
 *
 *   node vamsha/scripts/merge-bhagavata-en.mjs DIR
 *
 * DIR holds one file per chapter, B.C.json: {"ref": "B.C", "verses": {"v1":
 * {"sp"?: "Śuka said:", "en": "…"}, …}}, as the translation was written (see the
 * Bhāgavata section of attributions.html). A chapter is taken only if it has
 * exactly the verses of data/bhagavata/text-NN.json, each with its English, and a
 * speaker line where the Sanskrit has one; anything else stops the merge. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2];
if (!dir) { console.error("usage: node vamsha/scripts/merge-bhagavata-en.mjs DIR"); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "bhagavata");
const pad = (n) => String(n).padStart(2, "0");
const byBook = {};
for (const f of fs.readdirSync(dir).filter((f) => /^\d+\.\d+\.json$/.test(f))) {
    const [b, c] = f.replace(/\.json$/, "").split(".").map(Number);
    (byBook[b] ||= []).push(c);
}
let chapters = 0, verses = 0;
for (const [b, cs] of Object.entries(byBook)) {
    const text = JSON.parse(fs.readFileSync(path.join(data, `text-${pad(b)}.json`), "utf8"));
    const file = path.join(data, `en-${pad(b)}.json`);
    const en = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { chapters: {} };
    for (const c of cs.sort((x, y) => x - y)) {
        const got = JSON.parse(fs.readFileSync(path.join(dir, `${b}.${c}.json`), "utf8"));
        const ch = text.chapters[c - 1];
        if (!ch || got.ref !== `${b}.${c}`) throw new Error(`${b}.${c}: no such chapter, or the file's ref is ${got.ref}`);
        const want = ch.verses.map((v) => v.id), have = Object.keys(got.verses);
        if (want.join() !== [...have].sort((x, y) => want.indexOf(x) - want.indexOf(y)).join() || want.length !== have.length) throw new Error(`${b}.${c}: the verses do not match the Sanskrit`);
        const out = {};
        for (const v of ch.verses) {
            const t = got.verses[v.id];
            if (!t.en || typeof t.en !== "string" || /\n/.test(t.en)) throw new Error(`${b}.${c} ${v.id}: no English, or line breaks in it`);
            if (!!v.sp !== !!t.sp) throw new Error(`${b}.${c} ${v.id}: speaker line does not match the Sanskrit`);
            out[v.id] = t.sp ? { sp: t.sp.trim(), en: t.en.trim() } : { en: t.en.trim() };
            verses++;
        }
        en.chapters[String(c)] = out;
        chapters++;
    }
    const sorted = Object.fromEntries(Object.entries(en.chapters).sort((x, y) => x[0] - y[0]));
    fs.writeFileSync(file, JSON.stringify({
        _about: `Bhāgavata Purāṇa, book ${b}: an English translation made for the Hindu Library by Claude, an AI model made by Anthropic, verse by verse from GRETIL's Sanskrit (text-${pad(b)}.json), not checked by a scholar. As a translation of GRETIL's CC BY-NC-SA 4.0 text it is shared under the same licence. Keyed by chapter, then by the verse's anchor; sp is the speaker line. Written by scripts/merge-bhagavata-en.mjs.`,
        book: +b,
        chapters: sorted,
    }, null, 1) + "\n");
}
console.log(`merged ${chapters} chapter(s), ${verses} verse(s)`);
