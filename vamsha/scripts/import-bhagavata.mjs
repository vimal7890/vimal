/* Builds data/bhagavata/text-NN.json, one file per book (skandha), from GRETIL's
 * e-text of the Bhāgavata Purāṇa. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-bhagavata.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold sa_bhAgavatapurANa.xml, from
 * gretil.sub.uni-goettingen.de/gretil/corpustei/: all twelve books, data entry
 * by Ulrich Stiehl, CC BY-NC-SA 4.0. GRETIL marks it "under revision", and its
 * verse numbers have slips. The import mends only what cannot be meant:
 *
 *   - a verse tagged with the wrong chapter in the middle of another chapter
 *     (8.7.3 is tagged 8.8.3, and 3.31.22–48 are tagged 3.32) goes with the
 *     chapter it stands in;
 *   - a verse split in two (5.17.17_1 and _2) is joined;
 *   - a half-line typed twice in a row is kept once;
 *   - a long ṝ lost from a noun like pitṛ, leaving a hyphen (pit-n, n-ṇāṃ,
 *     bhrāt-ṃs: 17 words in Books 3, 4, 5 and 9), is put back;
 *   - seven slips in the lines that say who speaks (SPEAKERS below) are put right, and
 *     slips of typing in the verses from data/slips.json;
 *   - four passages that the file lacks (LOST below) are put in from other copies.
 *
 * Six of the books have their words run together, as Devanagari does
 * (manurāsīditi); divide.mjs sets them apart by the words of the anvaya, so
 * that the transliteration reads alike in all twelve. No letter changes.
 *
 * Otherwise the numbers are GRETIL's: where it skips a number, so does the
 * reader, and where it gives two verses one number, both are kept, the second
 * with its own anchor. Each chapter lists what was mended or is missing, and
 * the page says so. The text stays in IAST, as GRETIL has it; the build shows
 * it in Devanagari too. The import stops if a book does not come to its known
 * number of chapters or a chapter does not begin at verse 1. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseAnvaya } from "./anvaya.mjs";
import { divide } from "./divide.mjs";
import { avagraha } from "./mend.mjs";
import { count, left, level, right } from "./slips.mjs";

const src = process.argv[2];
if (!src) { console.error("usage: node vamsha/scripts/import-bhagavata.mjs SOURCE_DIR"); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "bhagavata");
fs.mkdirSync(out, { recursive: true });

// chapters in each book, as every edition divides them (335 in all)
const CHAPTERS = [19, 10, 33, 31, 26, 19, 15, 24, 24, 90, 31, 13];

const xml = fs.readFileSync(path.join(src, "sa_bhAgavatapurANa.xml"), "utf8");
const body = xml.slice(xml.indexOf("<body"), xml.indexOf("</body>"));
// GRETIL encodes some of its marks twice (&amp;amp;), so decode until nothing changes
const decode = (s) => {
    for (let prev = ""; prev !== s;) { prev = s; s = s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"); }
    return s;
};
const plain = decode(body.replace(/<\/?(?:body|lg|p|l)\b[^>]*>/g, "\n"));

const SPEAKER = /^BhP_(\d\d)\.(\d\d)\.(\d\d\d)\/0\s+(.+)$/;
const BARE_SPEAKER = /^BhP_\d\d\.\d\d\.\d\d\d\/0$/; // the speaker's tag alone, the name on the next line (5.15.1)
// the tag ends a verse: "… // BhP_01.01.004 //", once with an extra "//" after it (1.2.13)
const TAG = /\s*(?:\/\/|\/\d\/)\s*BhP_(\d\d)\.(\d\d)\.(\d\d\d)(?:_(\d))?\*?\s*\/\/(?:_\*)?(?:\s*\/\/)*\s*$/;

/* A line as it will be shown: the metre's marks ($ % # between quarters, & and
   \ at the end of a half) and the daṇḍas go, since the page sets its own. */
/* pit-n -> pitṝn: GRETIL lost the ṝ of these ṛ-stems in places, leaving a hyphen before the ending. */
const LOST_RR = /(?:(?<![a-zāīūṛḷṃḥṅñṭḍṇśṣ])n|pit|bhrāt|duhit|napt|svas)-(?=ṇā|ṃs|ḥ|[nr](?![a-zāīūṛḷṝṃḥṅñṭḍṇśṣ]))/g;
const clean = (s) => avagraha(s)
    .replace(/[$%#]/g, " ")
    .replace(/[&\\]\s*$/, "")
    .replace(/\s*\/+\s*$/, "")
    .replace(/-\s+/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const RUN_ON = [1, 2, 6, 7, 8, 9]; // the books whose words are run together
const SPEAKERS = [["śṛī-", "śrī-"], ["śrī-bhagavan uvāca", "śrī-bhagavān uvāca"], ["śrī-gopa ūcuḥ", "śrī-gopā ūcuḥ"], [/^śrī ?(?=[^\s-])/, "śrī-"], [/-{2,}$/, "—"]];
const whose = (s) => SPEAKERS.reduce((x, [a, b]) => x.replace(a, b), clean(s));
/* A speaker typed into the line of the verse (10.59.1, 11.19.28), or on to the end of the verse before (11.19.32). */
const IN_LINE = /^(śrī-(?:rājovāca|uddhava uvāca)) (?=\S)/, AT_END = / (śrī-bhagavān uvāca)$/;

/* What GRETIL's file has lost, as the other copies of the text have it: [chapter, the verse it
 * follows, its number here, its lines]. The three passages of book 5 are 5.1.33, 5.3.20 and
 * 5.21.19 elsewhere; where 10.89.56 should be, the file has verse 55 a second time. */
const LOST = [
    ["5.1", "32", "32", ["kṣārodekṣu-rasoda-suroda-ghṛtoda-kṣīroda-dadhi-maṇḍoda-śuddhodāḥ sapta jaladhayaḥ sapta dvīpa-parikhā ivābhyantara-dvīpa-samānā ekaikaśyena yathānupūrvaṃ saptasv api bahir dvīpeṣu pṛthak parita upakalpitās teṣu jambv-ādiṣu barhiṣmatī-patir anuvratān ātmajān āgnīdhredhmajihva-yajñabāhu-hiraṇyareto-ghṛtapṛṣṭha-medhātithi-vītihotra-saṃjñān yathā-saṅkhyenaikaikasminn ekam evādhipatiṃ vidadhe"]],
    ["5.3", "18", "19", ["barhiṣi tasminn eva viṣṇudatta bhagavān paramarṣibhiḥ prasādito nābheḥ priya-cikīrṣayā tad-avarodhāyane merudevyāṃ dharmān darśayitu-kāmo vāta-raśanānāṃ śramaṇānām ṛṣīṇām ūrdhva-manthināṃ śuklayā tanuvāvatatāra"]],
    ["5.21", "18", "19", ["lakṣottaraṃ sārdha-nava-koṭi-yojana-parimaṇḍalaṃ bhū-valayasya kṣaṇena sagavyūty-uttaraṃ dvi-sahasra-yojanāni sa bhuṅkte"]],
    ["10.89", "55", "56", ["sunanda-nanda-pramukhaiḥ sva-pārṣadaiś cakrādibhir mūrti-dharair nijāyudhaiḥ", "puṣṭyā śriyā kīrty-ajayākhilardhibhir niṣevyamāṇaṃ parameṣṭhināṃ patim"]],
];

const books = CHAPTERS.map((n, i) => ({ n: i + 1, chapters: [] }));
let speaker = "", next = "", lines = [], chapter = null, mended = 0, nextIsSpeaker = false;
const log = [];

for (const raw of plain.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (nextIsSpeaker) { speaker = whose(line); nextIsSpeaker = false; continue; }
    if (BARE_SPEAKER.test(line)) { nextIsSpeaker = true; continue; }
    let m = SPEAKER.exec(line);
    if (m) { speaker = whose(m[4]); continue; }
    m = TAG.exec(line);
    if (!m) { lines.push(clean(line)); continue; }
    const head = clean(line.slice(0, m.index));
    if (head) lines.push(head);
    let [s, c, v] = [+m[1], +m[2], +m[3]];
    const part = m[4] ? +m[4] : 0;
    // a new chapter begins only at its verse 1; any other tag belongs where it stands
    if (!chapter || chapter.s !== s || chapter.c !== c) {
        if (v === 1 && part <= 1) {
            chapter = { s, c, n: c, verses: [], notes: [] };
            if (!books[s - 1]) throw new Error(`no book ${s}`);
            books[s - 1].chapters.push(chapter);
        } else {
            const was = `${s}.${c}.${v}`;
            s = chapter.s; c = chapter.c;
            (chapter.moved ||= []).push([was, v]);
            log.push(`relabelled ${was} -> ${s}.${c}.${v}`);
            mended++;
        }
    }
    // drop a half-line typed twice in a row
    const kept = lines.filter((l, i) => l && l !== lines[i - 1]);
    if (kept.length < lines.filter(Boolean).length) { log.push(`dropped a repeated half-line in ${s}.${c}.${v}`); mended++; }
    kept.forEach((l, i) => {
        const fixed = l.replace(LOST_RR, (m) => m.slice(0, -1) + "ṝ");
        if (fixed !== l) { kept[i] = fixed; log.push(`restored ṝ in ${s}.${c}.${v}`); mended++; }
    });
    const prev = chapter.verses[chapter.verses.length - 1];
    if (part === 2 && prev && prev.v === String(v)) {
        prev.l.push(...kept);
        chapter.notes.push(`GRETIL splits verse ${v} in two; it is shown whole.`);
        log.push(`joined ${s}.${c}.${v}`);
        mended++;
    } else {
        const verse = { v: String(v), l: kept };
        const inLine = IN_LINE.exec(kept[0]), atEnd = AT_END.exec(kept.at(-1));
        if (inLine) { speaker = inLine[1]; kept[0] = kept[0].slice(inLine[0].length); }
        if (atEnd) kept.push(kept.pop().slice(0, atEnd.index));
        if (inLine || atEnd) { log.push(`took the speaker out of the line in ${s}.${c}.${v}`); mended++; }
        if (speaker) verse.sp = speaker;
        next = atEnd?.[1] || "";
        if (kept.length === 1 && kept[0].length > 120) verse.prose = true;
        chapter.verses.push(verse);
    }
    speaker = next; next = ""; lines = [];
}
if (lines.filter(Boolean).length) throw new Error(`text after the last verse: ${lines.join(" | ").slice(0, 200)}`);

/* Anchors, repeated numbers and gaps. */
let verses = 0;
for (const book of books) {
    if (book.chapters.length !== CHAPTERS[book.n - 1]) throw new Error(`book ${book.n}: ${book.chapters.length} chapters, expected ${CHAPTERS[book.n - 1]}`);
    book.chapters.forEach((ch, i) => {
        if (ch.n !== i + 1) throw new Error(`book ${book.n}: chapter ${ch.n} where ${i + 1} was expected`);
        if (ch.verses[0].v !== "1") throw new Error(`${book.n}.${ch.n} begins at verse ${ch.verses[0].v}`);
        for (const [, after, v, l] of LOST.filter(([c]) => c === `${book.n}.${ch.n}`)) {
            const at = ch.verses.findIndex((x) => x.v === after) + 1, instead = ch.verses[at]?.v === v;
            if (!at || (instead && ch.verses[at].l.join("|") !== ch.verses[at - 1].l.join("|"))) throw new Error(`${book.n}.${ch.n}.${v} is not lost after all`);
            ch.verses.splice(at, instead ? 1 : 0, { v, l, ...(l.length === 1 && l[0].length > 120 && { prose: true }), lost: true });
            ch.notes.push(`GRETIL's file ${instead ? `repeats verse ${after} in place of` : "lacks"} ${v === after ? `the second passage numbered ${v}` : `verse ${v}`}; it is given here as other copies of the text have it.`);
        }
        const seen = new Map();
        for (const vs of ch.verses) {
            const k = (seen.get(vs.v) || 0) + 1;
            seen.set(vs.v, k);
            vs.id = k === 1 ? `v${vs.v}` : `v${vs.v}-${k}`;
            if (k === 2 && !vs.lost) ch.notes.push(`GRETIL numbers two verses ${vs.v}; both are shown, in its order.`);
            delete vs.lost;
            if (!vs.l.length) throw new Error(`${book.n}.${ch.n}.${vs.v} is empty`);
        }
        if (ch.moved) {
            // one note for a run of verses tagged with another chapter's number
            const vs = ch.moved.map((m) => m[1]);
            const range = vs.length > 1 ? `verses ${vs[0]}–${vs[vs.length - 1]}` : `verse ${vs[0]}`;
            const tag = ch.moved[0][0].split(".").slice(0, 2).join(".");
            ch.notes.unshift(`GRETIL numbers ${range} as if in ${tag}; ${vs.length > 1 ? "they stand" : "it stands"} in this chapter and ${vs.length > 1 ? "are" : "is"} shown here.`);
            delete ch.moved;
        }
        ch.verses.forEach((vs, k) => {
            if (k && vs.l.join("|") === ch.verses[k - 1].l.join("|")) throw new Error(`${book.n}.${ch.n}.${vs.v} only repeats the verse before it: see LOST`);
        });
        const nums = ch.verses.map((x) => +x.v);
        const top = Math.max(...nums);
        const missing = [];
        for (let n = 1; n <= top; n++) if (!seen.has(String(n))) missing.push(n);
        if (missing.length) ch.notes.push(`GRETIL's text has no verse numbered ${missing.join(", ")} here.`);
        const file = path.join(out, "anvaya", `${book.n}.${ch.n}.txt`), words = RUN_ON.includes(book.n) && fs.existsSync(file) ? parseAnvaya(fs.readFileSync(file, "utf8")) : {};
        for (const vs of ch.verses) if (words[vs.id]) {
            vs.l = vs.l.map((l) => divide(l, words[vs.id]));
            if (vs.sp) vs.sp = divide(vs.sp, words[vs.id]);
        }
        for (const vs of ch.verses) vs.l = level(right("bhagavata", `${book.n}.${ch.n}`, vs.id, vs.l));
        verses += ch.verses.length;
        delete ch.s; delete ch.c;
        if (!ch.notes.length) delete ch.notes;
    });
}

if (left("bhagavata").length) throw new Error(`data/slips.json has verses that the file does not: ${left("bhagavata").join("; ")}`);

for (const book of books) {
    const file = path.join(out, `text-${String(book.n).padStart(2, "0")}.json`);
    fs.writeFileSync(file, JSON.stringify({
        _about: `Bhāgavata Purāṇa, book ${book.n}: the Sanskrit in IAST from GRETIL (data entry Ulrich Stiehl), CC BY-NC-SA 4.0. Written by scripts/import-bhagavata.mjs; do not edit by hand. Each verse: v (GRETIL's number), id (its anchor), sp (who speaks, when the text names a speaker before it), l (its half-lines), prose (a prose passage).`,
        book: book.n,
        chapters: book.chapters,
    }, null, 1) + "\n");
}
console.log(`${books.reduce((a, b) => a + b.chapters.length, 0)} chapters, ${verses} verses; ${count("bhagavata")} slips of typing put right; ${mended} mended:`);
for (const l of log) console.log("  " + l);
