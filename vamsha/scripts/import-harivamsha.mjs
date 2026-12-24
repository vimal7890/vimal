/* Builds data/harivamsha/text-N.json from GRETIL's sa_harivaMza.xml.
 *
 *   node vamsha/scripts/import-harivamsha.mjs SOURCE_DIR
 *
 * The source is the constituted text with star passages, based on Parashuram
 * Lakshman Vaidya's Poona critical edition (1969). GRETIL's legacy header
 * credits the Zürich data-entry team and Peter Scharf's corrections. Its
 * TEI licence is CC BY-NC-SA 4.0; GRETIL also says the file was supplied in
 * good faith and will be removed pending resolution of a copyright claim.
 *
 * Seven unmistakable reference slips are mended, without changing the Sanskrit:
 * HV_58 after 58.57 -> 58.58; HV_24 after 64.23 -> 64.24;
 * HV_70-18 / HV_70,18 -> 70.18; *HV_197.85*1201 between 107.85 and
 * 107.86 -> *HV_107.85*1201; the second HV_105.6 after 106.5 -> 106.6;
 * HV_108.4 between 109.3 and 109.5 -> 109.4; HV_09.29 between 109.28 and
 * 109.30 -> 109.29. Duplicate IDs are corrected only in their checked context.
 *
 * Chapter 65 has no main verse 65.28; the source places star passage
 * *HV_65.28*742 inside 65.29, so that numbering gap is retained and checked.
 * The unusual chapter-108 IDs xHV_108x1205.3x1205A and
 * xHV_108x1259.3x1259A are retained verbatim. The source splits
 * *HV_113.44cd*1512 around other star passages; its unsuffixed lead and its
 * :1 and :2 continuation are kept in source order. Single-line prose
 * delimiters are removed for display; editorial notes are not imported.
 * Slips of typing in the verses are put right from data/slips.json.
 * All other chapter, verse, star-passage and line counts are checked against
 * this source version. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mend, unused } from "./mend.mjs";
import { count, left, level, right } from "./slips.mjs";

const sourceDir = process.argv[2];
if (!sourceDir) {
    console.error("usage: node vamsha/scripts/import-harivamsha.mjs SOURCE_DIR");
    process.exit(1);
}

const sourceFile = path.join(sourceDir, "sa_harivaMza.xml");
const xml = fs.readFileSync(sourceFile, "utf8");
const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/.exec(xml);
if (!bodyMatch) throw new Error(`${sourceFile}: no TEI body`);

const EXPECTED_VERSES = [
    40, 56, 112, 26, 53, 49, 56, 48, 100, 80, 41, 41, 75, 13, 68, 37, 11, 32, 35, 48,
    37, 45, 168, 35, 17, 28, 31, 45, 40, 57, 153, 39, 32, 51, 74, 60, 59, 80, 29, 47,
    32, 53, 77, 83, 49, 31, 57, 51, 30, 29, 37, 36, 35, 42, 57, 46, 26, 58, 61, 35,
    64, 99, 35, 24, 100, 40, 68, 39, 31, 39, 54, 25, 38, 39, 45, 46, 59, 47, 40, 17,
    104, 30, 57, 35, 67, 80, 77, 44, 53, 19, 59, 70, 68, 28, 18, 72, 44, 27, 49, 87,
    18, 23, 31, 26, 22, 63, 87, 98, 91, 73, 12, 129, 84, 18, 45, 40, 51, 51,
];
const EXPECTED_STAR_PASSAGES = [
    36, 11, 47, 9, 11, 11, 20, 18, 34, 40, 6, 4, 39, 2, 14, 6, 0, 6, 4, 7,
    10, 20, 59, 12, 7, 7, 4, 13, 5, 6, 32, 5, 2, 13, 7, 3, 8, 8, 2, 7,
    3, 5, 5, 11, 9, 8, 16, 25, 10, 11, 9, 12, 3, 5, 8, 7, 2, 7, 8, 6,
    13, 15, 4, 3, 18, 7, 13, 6, 3, 9, 24, 2, 5, 11, 7, 12, 9, 10, 18, 11,
    28, 17, 15, 4, 14, 12, 19, 11, 10, 3, 37, 8, 7, 3, 3, 8, 8, 6, 8, 9,
    2, 2, 2, 12, 2, 18, 43, 64, 34, 40, 22, 131, 66, 7, 4, 16, 8, 5,
];
const EXPECTED_STAR_LINES = [
    76, 16, 93, 21, 30, 19, 69, 49, 94, 83, 8, 6, 53, 19, 32, 15, 0, 10, 9, 15,
    33, 34, 241, 25, 22, 14, 5, 51, 18, 18, 99, 15, 2, 22, 24, 4, 58, 24, 5, 13,
    6, 20, 5, 27, 18, 13, 25, 82, 18, 65, 12, 27, 4, 6, 16, 16, 3, 8, 13, 8,
    26, 50, 27, 4, 45, 21, 30, 21, 3, 16, 63, 12, 14, 67, 18, 43, 10, 48, 56, 21,
    93, 64, 22, 4, 59, 29, 120, 32, 16, 4, 196, 15, 12, 4, 5, 16, 11, 11, 49, 44,
    3, 17, 3, 24, 2, 82, 108, 237, 61, 114, 128, 387, 197, 8, 4, 21, 12, 5,
];

const MAIN_MENDS = {
    HV_58: { chapter: 58, verse: 58, prev: "58.57", next: "59.1" },
    HV_24: { chapter: 64, verse: 24, prev: "64.23", next: "65.1" },
    "HV_70-18": { chapter: 70, verse: 18, prev: "70.17", next: "70.19", n: "HV_70,18" },
    "HV_105.6": { chapter: 106, verse: 6, prev: "106.5", next: "106.7" },
    "HV_108.4": { chapter: 109, verse: 4, prev: "109.3", next: "109.5" },
    "HV_09.29": { chapter: 109, verse: 29, prev: "109.28", next: "109.30" },
};
const SOURCE_MAIN_GAPS = {
    "65.28": { starKey: "65|28|742" },
};
const STAR_MEND = {
    id: "xHV_197.85x1201",
    n: "*HV_197.85*1201",
    chapter: 107,
    base: "85",
    serial: "1201",
    prev: "107.85",
    next: "107.86",
};
const RAW_STAR_IDS = {
    "xHV_108x1205.3x1205A": "*HV_108*1205.3*1205A",
    "xHV_108x1259.3x1259A": "*HV_108*1259.3*1259A",
};
const UNNUMBERED_STAR_LINES = {
    "113|44cd|1512": [null, 1, 2],
};
const SPLIT_STAR_SEGMENTS = {
    "113|44cd|1512": 2,
};

const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, entity) => {
    if (entity[0] === "#") {
        const hex = entity[1].toLowerCase() === "x";
        const point = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
        return String.fromCodePoint(point);
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity.toLowerCase()];
});
const attr = (attrs, name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*(["'])(.*?)\\1`).exec(attrs);
    return m ? decode(m[2]) : "";
};
// compounds that the file breaks at a verse's joints ("+ +"), and a few misprints, are mended (mend.mjs)
const plainText = (text) => mend("harivamsha", decode(
    text.replace(/<note\b[^>]*>[\s\S]*?<\/note\s*>/g, "").replace(/<[^>]*>/g, ""),
).replace(/\s+/g, " ").trim());
const events = [];
const eventPattern = /<(lg|l|milestone|p)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1\s*>)/gs;
let eventMatch;
while ((eventMatch = eventPattern.exec(bodyMatch[1]))) {
    events.push({
        tag: eventMatch[1],
        attrs: eventMatch[2],
        inner: eventMatch[3] || "",
        index: eventMatch.index,
    });
}

const neighborRefs = (index) => {
    let prev = "", next = "";
    for (let i = index - 1; i >= 0 && !prev; i--) {
        if (events[i].tag === "lg") prev = rawMainRef(attr(events[i].attrs, "xml:id"))?.ref || "";
    }
    for (let i = index + 1; i < events.length && !next; i++) {
        if (events[i].tag === "lg") next = rawMainRef(attr(events[i].attrs, "xml:id"))?.ref || "";
    }
    return { prev, next };
};
const rawMainRef = (id) => {
    const m = /^HV_(\d+)\.(\d+)$/.exec(id);
    return m ? { chapter: Number(m[1]), verse: Number(m[2]), ref: `${Number(m[1])}.${Number(m[2])}` } : null;
};
const matchesMainMend = (event, index, mend) => {
    const { prev, next } = neighborRefs(index);
    return prev === mend.prev && next === mend.next && (!mend.n || attr(event.attrs, "n") === mend.n);
};
const correctedMainRef = (id, index) => {
    const mend = MAIN_MENDS[id];
    if (mend && matchesMainMend(events[index], index, mend)) {
        return { chapter: mend.chapter, verse: mend.verse, ref: `${mend.chapter}.${mend.verse}` };
    }
    return rawMainRef(id);
};
const mendOccurrences = new Set();
for (let i = 0; i < events.length; i++) {
    const event = events[i];
    if (event.tag === "lg") {
        const id = attr(event.attrs, "xml:id");
        const mend = MAIN_MENDS[id];
        if (mend && matchesMainMend(event, i, mend)) {
            mendOccurrences.add(id);
        }
    } else if (event.tag === "l" && attr(event.attrs, "xml:id") === STAR_MEND.id) {
        const { prev, next } = neighborRefs(i);
        if (attr(event.attrs, "n") !== STAR_MEND.n || prev !== STAR_MEND.prev || next !== STAR_MEND.next) {
            throw new Error(`${STAR_MEND.id}: mend context changed; found ${prev || "start"} before and ${next || "end"} after`);
        }
        mendOccurrences.add(STAR_MEND.id);
    }
}
for (const id of [...Object.keys(MAIN_MENDS), STAR_MEND.id]) {
    if (!mendOccurrences.has(id)) throw new Error(`expected source slip ${id} was not found`);
}
const chapters = Array.from({ length: 118 }, (_, i) => ({
    chapter: i + 1,
    prelude: [],
    items: [],
}));
const verseCounts = Array(118).fill(0);
const lastVerseNumbers = Array(118).fill(0);
const starPassageCounts = Array(118).fill(0);
const starLineCounts = Array(118).fill(0);
const stars = [];
const starGroups = new Map();
const seenMainGaps = new Set();
const errors = [];
let lastChapter = 0;
let invocationCount = 0;
let pendingPrologues = [];
let pendingSpeakers = [];
const fail = (message) => errors.push(message);

function parseStar(attrs) {
    const id = attr(attrs, "xml:id");
    const sourceN = attr(attrs, "n");
    const rawRef = RAW_STAR_IDS[id];
    if (rawRef) {
        if (sourceN !== rawRef) throw new Error(`${id}: unexpected n="${sourceN}"`);
        return {
            key: id,
            id: `s-${id.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`,
            chapter: 108,
            ref: sourceN,
            sourceN,
            line: null,
        };
    }
    if (id === STAR_MEND.id) {
        return {
            key: "107|85|1201",
            id: "s-107-85-1201",
            chapter: STAR_MEND.chapter,
            ref: `*HV_${STAR_MEND.chapter}.${STAR_MEND.base}*${STAR_MEND.serial}`,
            sourceN,
            line: null,
        };
    }
    const m = /^x?HV_(\d+)\.([0-9]+[a-z]*)x(\d+[A-Z]?)(?:-(\d+))?$/.exec(id);
    if (!m) throw new Error(`unrecognized star-passage id "${id}"`);
    const chapter = Number(m[1]);
    const base = m[2];
    const serial = m[3];
    const line = m[4] ? Number(m[4]) : null;
    const expectedN = `*HV_${chapter}.${base}*${serial}${line ? `:${line}` : ""}`;
    if (sourceN !== expectedN) throw new Error(`${id}: n="${sourceN}", expected "${expectedN}"`);
    return {
        key: `${chapter}|${base}|${serial}`,
        id: `s-${chapter}-${base.replace(/[^0-9a-z]+/gi, "-")}-${serial.toLowerCase()}`,
        chapter,
        ref: `*HV ${chapter}.${base}*${serial}`,
        sourceN,
        line,
    };
}

function addStar(parts, parsed, text, speakers = []) {
    if (parsed.chapter < 1 || parsed.chapter > 118) {
        throw new Error(`${parsed.sourceN}: unexpected chapter ${parsed.chapter}`);
    }
    if (!text) throw new Error(`${parsed.sourceN}: empty star-passage line`);
    let item = parts[parts.length - 1];
    if (!item || item.type !== "star" || item.key !== parsed.key) {
        let group = starGroups.get(parsed.key);
        if (group) {
            const expectedSegments = SPLIT_STAR_SEGMENTS[parsed.key];
            if (!expectedSegments || group.segments >= expectedSegments) {
                throw new Error(`${parsed.sourceN}: star passage is split or duplicated`);
            }
            group.segments++;
        } else {
            group = { key: parsed.key, lineNumbers: [], segments: 1 };
            starGroups.set(parsed.key, group);
            stars.push(group);
            starPassageCounts[parsed.chapter - 1]++;
        }
        item = {
            type: "star",
            key: parsed.key,
            id: group.segments === 1 ? parsed.id : `${parsed.id}-part-${group.segments}`,
            ref: parsed.ref,
            sourceN: parsed.sourceN,
            chapter: parsed.chapter,
            lines: [],
            lineNumbers: [],
            parts: [],
        };
        parts.push(item);
    }
    for (const speaker of speakers) item.parts.push({ type: "speaker", text: speaker });
    item.lines.push(text);
    item.lineNumbers.push(parsed.line);
    item.parts.push({ type: "line", text });
    starGroups.get(parsed.key).lineNumbers.push(parsed.line);
    starLineCounts[parsed.chapter - 1]++;
}

function parseVerse(event, id, ref, outsideSpeakers) {
    const parts = outsideSpeakers.map((text) => ({ type: "speaker", text }));
    let pendingSpeakers = [];
    const innerPattern = /<(milestone|l)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1\s*>)/gs;
    let m;
    while ((m = innerPattern.exec(event.inner))) {
        const tag = m[1];
        const attrs = m[2];
        if (tag === "milestone") {
            if (attr(attrs, "unit") === "speaker" && attr(attrs, "n")) {
                pendingSpeakers.push(attr(attrs, "n"));
            }
            continue;
        }
        const lineId = attr(attrs, "xml:id");
        const line = plainText(m[3] || "");
        if (lineId.startsWith("xHV_") && /x\d/.test(lineId)) {
            addStar(parts, parseStar(attrs), line, pendingSpeakers);
            pendingSpeakers = [];
        } else {
            if (!line) throw new Error(`${id}: empty Sanskrit line`);
            parts.push(...pendingSpeakers.map((text) => ({ type: "speaker", text })));
            pendingSpeakers = [];
            parts.push({ type: "line", text: line });
        }
    }
    parts.push(...pendingSpeakers.map((text) => ({ type: "speaker", text })));
    if (!parts.some((part) => part.type === "line")) throw new Error(`${id}: no main Sanskrit lines`);
    return {
        type: "verse",
        v: String(ref.verse),
        id: `v${ref.verse}`,
        ref: ref.ref,
        sourceId: id,
        opening: ref.chapter === 0,
        parts,
    };
}

for (let i = 0; i < events.length; i++) {
    const event = events[i];
    if (event.tag === "milestone") {
        if (attr(event.attrs, "unit") === "speaker" && attr(event.attrs, "n")) {
            pendingSpeakers.push(attr(event.attrs, "n"));
        } else {
            pendingSpeakers = [];
        }
        continue;
    }
    if (event.tag === "p") {
        const text = plainText(event.inner).replace(/^\|\|\*\s*/, "").replace(/\s*\*\|\|$/, "").trim();
        if (text) pendingPrologues.push(text);
        pendingSpeakers = [];
        continue;
    }
    if (event.tag === "lg") {
        const id = attr(event.attrs, "xml:id");
        const ref = correctedMainRef(id, i);
        if (!ref) throw new Error(`unrecognized verse-group id "${id}"`);
        if (ref.chapter === 0) {
            if (id !== "HV_0.0") throw new Error(`${id}: unexpected prelude reference`);
            invocationCount++;
        } else {
            const chapter = ref.chapter;
            if (chapter < lastChapter || chapter > lastChapter + 1) {
                throw new Error(`${id}: unexpected chapter order after ${lastChapter}`);
            }
            lastChapter = chapter;
            let expected = lastVerseNumbers[chapter - 1] + 1;
            if (ref.verse !== expected) {
                const gap = SOURCE_MAIN_GAPS[`${chapter}.${expected}`];
                if (!gap || ref.verse !== expected + 1) {
                    throw new Error(`${id}: expected ${chapter}.${expected}`);
                }
                seenMainGaps.add(`${chapter}.${expected}`);
                expected++;
            }
            if (ref.verse !== expected) throw new Error(`${id}: expected ${chapter}.${expected}`);
            lastVerseNumbers[chapter - 1] = ref.verse;
            verseCounts[chapter - 1]++;
        }
        const targetChapter = ref.chapter === 0 ? 1 : ref.chapter;
        const chapter = chapters[targetChapter - 1];
        if (pendingPrologues.length) {
            chapter.prelude.push(...pendingPrologues);
            pendingPrologues = [];
        }
        const item = parseVerse(event, id, ref, pendingSpeakers);
        pendingSpeakers = [];
        chapter.items.push(item);
        continue;
    }
    if (event.tag === "l") {
        const parsed = parseStar(event.attrs);
        const text = plainText(event.inner);
        if (!text) throw new Error(`${parsed.sourceN}: empty star-passage line`);
        const chapter = chapters[parsed.chapter - 1];
        addStar(chapter.items, parsed, text, pendingSpeakers);
        pendingSpeakers = [];
        continue;
    }
}

if (pendingPrologues.length) throw new Error("source prologues were not followed by a chapter");
if (pendingSpeakers.length) throw new Error("source speaker markers were not followed by text");
const idle = unused("harivamsha");
if (idle.length) throw new Error(`scripts/mend.mjs has slips that are no longer in the file: ${idle.join("; ")}`);
if (invocationCount !== 1) throw new Error(`${invocationCount} opening mantras, expected one`);
if (chapters[45].prelude.length !== 3) throw new Error(`chapter 46 has ${chapters[45].prelude.length} source prologues, expected three`);
for (const [ref, gap] of Object.entries(SOURCE_MAIN_GAPS)) {
    if (!seenMainGaps.has(ref)) throw new Error(`expected source numbering gap ${ref} was not found`);
    if (!stars.some((star) => star.key === gap.starKey)) {
        throw new Error(`${ref}: expected the named star passage in the source gap`);
    }
}
for (let i = 0; i < 118; i++) {
    if (verseCounts[i] !== EXPECTED_VERSES[i]) {
        fail(`chapter ${i + 1}: ${verseCounts[i]} verses, expected ${EXPECTED_VERSES[i]}`);
    }
    if (starPassageCounts[i] !== EXPECTED_STAR_PASSAGES[i]) {
        fail(`chapter ${i + 1}: ${starPassageCounts[i]} star passages, expected ${EXPECTED_STAR_PASSAGES[i]}`);
    }
    if (starLineCounts[i] !== EXPECTED_STAR_LINES[i]) {
        fail(`chapter ${i + 1}: ${starLineCounts[i]} star lines, expected ${EXPECTED_STAR_LINES[i]}`);
    }
}
if (verseCounts.reduce((sum, n) => sum + n, 0) !== 6072) fail("unexpected total verse count");
if (stars.length !== 1633) fail(`${stars.length} star passages, expected 1633`);
if (starLineCounts.reduce((sum, n) => sum + n, 0) !== 4650) fail("unexpected total star-line count");

for (const star of stars) {
    const key = star.key;
    const expected = UNNUMBERED_STAR_LINES[key];
    if (star.segments !== (SPLIT_STAR_SEGMENTS[key] || 1)) {
        fail(`${key}: source passage has ${star.segments} segments, expected ${SPLIT_STAR_SEGMENTS[key] || 1}`);
    }
    if (expected) {
        if (JSON.stringify(star.lineNumbers) !== JSON.stringify(expected)) {
            fail(`${star.ref}: source line-number pattern changed`);
        }
    } else {
        const numbered = star.lineNumbers.filter((n) => n !== null);
        if (star.lineNumbers.some((n) => n === null) && star.lineNumbers.length !== 1) {
            fail(`${key}: unexpected unsuffixed line among numbered lines`);
        }
        if (numbered.some((n, i) => n !== i + 1)) fail(`${key}: line numbering has a gap, repeat or change of order`);
    }
}

if (errors.length) {
    console.error(`${errors.length} problem(s) in ${sourceFile}:\n  ${errors.join("\n  ")}`);
    process.exit(1);
}

for (const chapter of chapters) {
    for (const item of chapter.items) {
        delete item.key;
        for (const part of (item.parts ?? []).flatMap((p) => [p, ...(p.parts ?? [])])) { // speakers spelt another way in eleven places
            if (part.text) part.text = part.text.replace(/vaiśa(?:mpāyan|ṃpāyaṇ)(?=a)/g, "vaiśaṃpāyan").replace("yudhiśṭhira", "yudhiṣṭhira");
        }
        if (item.type === "verse") {
            const lines = item.parts.filter((part) => part.type === "line"); // its slips of typing (data/slips.json)
            level(right("harivamsha", chapter.chapter, item.id, lines.map((part) => part.text))).forEach((text, i) => { lines[i].text = text; });
            for (const part of item.parts) if (part.type === "star") {
                delete part.key;
                delete part.lineNumbers;
            }
        } else if (item.type === "star") {
            delete item.lineNumbers;
        }
    }
}

if (left("harivamsha").length) throw new Error(`data/slips.json has verses that are not in the file: ${left("harivamsha").join("; ")}`);

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "harivamsha");
fs.mkdirSync(out, { recursive: true });
for (const chapter of chapters) {
    const about = `Harivaṃśa, chapter ${chapter.chapter}: GRETIL's IAST text, based on Parashuram Lakshman Vaidya's Poona critical edition (1969); data entry by the contributors named in the legacy header, with corrections by Peter Scharf. CC BY-NC-SA 4.0. Imported by scripts/import-harivamsha.mjs; see attributions.html#harivamsha.`;
    fs.writeFileSync(path.join(out, `text-${chapter.chapter}.json`), JSON.stringify({
        _about: about,
        chapter: chapter.chapter,
        prelude: chapter.prelude,
        items: chapter.items,
    }, null, 1) + "\n");
}
console.log(`118 chapters, 6,072 verses, 1,633 star passages, 4,650 star lines; 7 reference mends, ${count("harivamsha")} slips of typing put right.`);
