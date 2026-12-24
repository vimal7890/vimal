/* Builds data/ramayana/text-N.json, one file per book (kāṇḍa), from GRETIL's
 * e-text of the Rāmāyaṇa. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-ramayana.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold sa_rAmAyaNa.xml, from
 * gretil.sub.uni-goettingen.de/gretil/corpustei/: the constituted text of the
 * Baroda critical edition (1960–75), data entry by Muneo Tokunaga, revised by
 * John Smith, CC BY-NC-SA 4.0. Each verse is an <lg xml:id="R_k.sss.vvv"> of
 * one to four <l> lines; some lines wrap their pādas in <seg type="pāda">,
 * whose tags are stripped. The line ids are not kept (two lines in 5.15
 * repeat one id in the file). The numbering is clean: 7 kāṇḍas, with 76, 111,
 * 71, 66, 66, 116 and 100 sargas, 18,761 verses, without a gap or repeat. The
 * words are not quite: data/slips.json puts right what was mistyped. The
 * import stops if any of that does not hold. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { count, left, level, right } from "./slips.mjs";

const src = process.argv[2];
if (!src) { console.error("usage: node vamsha/scripts/import-ramayana.mjs SOURCE_DIR"); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "ramayana");
fs.mkdirSync(out, { recursive: true });

// sargas in each kāṇḍa of the critical edition
const SARGAS = [76, 111, 71, 66, 66, 116, 100];
const TOTAL = 18761;

const xml = fs.readFileSync(path.join(src, "sa_rAmAyaNa.xml"), "utf8");
const body = xml.slice(xml.indexOf("<body"), xml.indexOf("</body>"));
const decode = (s) => {
    for (let prev = ""; prev !== s;) { prev = s; s = s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"); }
    return s;
};
const clean = (s) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const books = SARGAS.map((n, i) => ({ kanda: i + 1, sargas: [] }));
const lgRe = /<lg\b([^>]*)>([\s\S]*?)<\/lg>/g;
const lRe = /<l\b[^>]*>([\s\S]*?)<\/l>/g;
let verses = 0, m;
while ((m = lgRe.exec(body))) {
    const id = /xml:id="R_(\d+)\.(\d+)\.(\d+)"/.exec(m[1]);
    if (!id) throw new Error(`verse without an R_k.sss.vvv id: ${m[1].slice(0, 80)}`);
    const [k, s, v] = [+id[1], +id[2], +id[3]];
    const book = books[k - 1];
    if (!book) throw new Error(`no book ${k}`);
    let sarga = book.sargas[book.sargas.length - 1];
    if (!sarga || sarga.n !== s) {
        if (v !== 1) throw new Error(`${k}.${s} begins at verse ${v}`);
        if (s !== book.sargas.length + 1) throw new Error(`book ${k}: sarga ${s} where ${book.sargas.length + 1} was expected`);
        sarga = { n: s, verses: [] };
        book.sargas.push(sarga);
    }
    const want = sarga.verses.length + 1;
    if (v !== want) throw new Error(`${k}.${s}.${v}: expected verse ${want}`);
    const l = [];
    let lm;
    lRe.lastIndex = 0;
    while ((lm = lRe.exec(m[2]))) {
        const line = clean(lm[1]);
        if (!line) throw new Error(`${k}.${s}.${v}: empty line`);
        l.push(line);
    }
    if (!l.length) throw new Error(`${k}.${s}.${v}: no lines`);
    sarga.verses.push({ v: String(v), id: `v${v}`, l: level(right("ramayana", `${k}.${s}`, `v${v}`, l)) });
    verses++;
}
for (const book of books) {
    const expected = SARGAS[book.kanda - 1];
    if (book.sargas.length !== expected) throw new Error(`book ${book.kanda}: ${book.sargas.length} sargas, expected ${expected}`);
    book.sargas.forEach((sarga, i) => {
        if (sarga.n !== i + 1) throw new Error(`book ${book.kanda}: sarga ${sarga.n} where ${i + 1} was expected`);
    });
}
if (verses !== TOTAL) throw new Error(`${verses} verses, expected ${TOTAL}`);
if (left("ramayana").length) throw new Error(`data/slips.json has verses that are not in the file: ${left("ramayana").join("; ")}`);

for (const book of books) {
    const file = path.join(out, `text-${book.kanda}.json`);
    fs.writeFileSync(file, JSON.stringify({
        _about: `Rāmāyaṇa, book ${book.kanda}: the Sanskrit in IAST from GRETIL (critical edition, data entry Muneo Tokunaga, revised by John Smith), CC BY-NC-SA 4.0. Written by scripts/import-ramayana.mjs; do not edit by hand. Each verse: v (its number in the sarga), id (its anchor), l (its lines).`,
        kanda: book.kanda,
        sargas: book.sargas,
    }, null, 1) + "\n");
}
console.log(`${books.length} books, ${books.reduce((a, b) => a + b.sargas.length, 0)} sargas, ${verses} verses; ${count("ramayana")} slips of typing put right.`);
