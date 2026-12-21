/* Builds data/rigveda/text-N.json from GRETIL's Ṛgveda-Saṃhitā e-text.
 *
 *   node vamsha/scripts/import-rigveda.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold sa_Rgveda-edAufrecht.xml from GRETIL's corpustei
 * directory. The source is the Ṛgveda-Saṃhitā, with data entry by Barend A.
 * Van Nooten and Gary B. Holland, revised by Detlef Eichler, CC BY-NC-SA 4.0.
 * The TEI has no legacyheader note. Accents are embedded as <orig> combining
 * marks; stripping the tags preserves them in IAST. There are ten maṇḍalas,
 * 1,028 sūktas and 10,552 verses. No mends are needed; fail on a gap, repeat,
 * unexpected order, or changed count. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sourceDir = process.argv[2];
if (!sourceDir) {
    console.error("usage: node vamsha/scripts/import-rigveda.mjs SOURCE_DIR");
    process.exit(1);
}

const sourceFile = path.join(sourceDir, "sa_Rgveda-edAufrecht.xml");
const xml = fs.readFileSync(sourceFile, "utf8");
const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/.exec(xml);
if (!bodyMatch) throw new Error(`${sourceFile}: no TEI body`);

const HYMNS = [191, 43, 62, 58, 87, 75, 104, 103, 114, 191];
const VERSES = [2006, 429, 617, 589, 727, 765, 841, 1716, 1108, 1754];
const TOTAL_HYMNS = HYMNS.reduce((a, n) => a + n, 0);
const TOTAL_VERSES = VERSES.reduce((a, n) => a + n, 0);
const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, entity) => {
    if (entity[0] === "#") {
        const hex = entity[1].toLowerCase() === "x";
        const point = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
        return String.fromCodePoint(point);
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity.toLowerCase()];
});
const plainText = (text) => decode(text.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
const mandalas = HYMNS.map((suktas, i) => ({ mandala: i + 1, suktas: [] }));
const lg = /<lg\b([^>]*)>([\s\S]*?)<\/lg>/g;
let total = 0, match, previousMandala = 0, previousSukta = 0;

while ((match = lg.exec(bodyMatch[1]))) {
    const id = /xml:id="RV_(\d+)\.(\d+)\.(\d+)"/.exec(match[1]);
    if (!id) throw new Error(`verse without an RV_m.s.v id: ${match[1].slice(0, 100)}`);
    const [mandala, sukta, verse] = id.slice(1).map(Number);
    const book = mandalas[mandala - 1];
    if (!book) throw new Error(`unexpected maṇḍala ${mandala}`);

    let hymn = book.suktas[book.suktas.length - 1];
    if (!hymn || hymn.n !== sukta) {
        const expected = hymn ? previousSukta + 1 : 1;
        if (mandala < previousMandala || (mandala === previousMandala && sukta <= previousSukta)) {
            throw new Error(`${mandala}.${sukta}.${verse}: duplicate or out-of-order hymn`);
        }
        if (sukta !== expected) throw new Error(`maṇḍala ${mandala}: hymn ${sukta}, expected ${expected}`);
        if (verse !== 1) throw new Error(`${mandala}.${sukta} begins at verse ${verse}`);
        hymn = { n: sukta, verses: [] };
        book.suktas.push(hymn);
        previousMandala = mandala;
        previousSukta = sukta;
    }

    const expectedVerse = hymn.verses.length + 1;
    if (verse !== expectedVerse) throw new Error(`${mandala}.${sukta}.${verse}: expected verse ${expectedVerse}`);
    const lines = [];
    const line = /<l\b[^>]*>([\s\S]*?)<\/l>/g;
    let lineMatch;
    while ((lineMatch = line.exec(match[2]))) {
        const value = plainText(lineMatch[1]);
        if (!value) throw new Error(`${mandala}.${sukta}.${verse}: empty line`);
        lines.push(value);
    }
    if (!lines.length) throw new Error(`${mandala}.${sukta}.${verse}: no lines`);
    hymn.verses.push({ v: String(verse), id: `v${verse}`, l: lines });
    total++;
}

for (const book of mandalas) {
    const expectedHymns = HYMNS[book.mandala - 1];
    const actualVerses = book.suktas.reduce((sum, hymn) => sum + hymn.verses.length, 0);
    if (book.suktas.length !== expectedHymns) {
        throw new Error(`maṇḍala ${book.mandala}: ${book.suktas.length} hymns, expected ${expectedHymns}`);
    }
    if (actualVerses !== VERSES[book.mandala - 1]) {
        throw new Error(`maṇḍala ${book.mandala}: ${actualVerses} verses, expected ${VERSES[book.mandala - 1]}`);
    }
}
if (mandalas.reduce((sum, book) => sum + book.suktas.length, 0) !== TOTAL_HYMNS) {
    throw new Error(`unexpected hymn count; expected ${TOTAL_HYMNS}`);
}
if (total !== TOTAL_VERSES) throw new Error(`${total} verses, expected ${TOTAL_VERSES}`);

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "rigveda");
fs.mkdirSync(out, { recursive: true });
for (const book of mandalas) {
    fs.writeFileSync(path.join(out, `text-${book.mandala}.json`), JSON.stringify({
        _about: `Ṛgveda-Saṃhitā, maṇḍala ${book.mandala}: IAST with GRETIL's Vedic accent marks retained. Data entry by Barend A. Van Nooten and Gary B. Holland, revised by Detlef Eichler; CC BY-NC-SA 4.0. Written by scripts/import-rigveda.mjs; no mends.`,
        mandala: book.mandala,
        suktas: book.suktas,
    }, null, 1) + "\n");
}
console.log(`10 maṇḍalas, ${TOTAL_HYMNS} sūktas, ${total} verses; no mends needed.`);
