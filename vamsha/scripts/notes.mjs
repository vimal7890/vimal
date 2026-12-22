/* "Notes on the text": where the Sanskrit is doubtful and what the site's English does about
 * it. gita.mjs and bhagavata.mjs show them under the English; the build checks them here.
 *
 *   data/bhagavata/notes.json   {"chapters": {"1.2": {"v14": [note, …]}}}
 *   data/gita/notes.json        {"commentaries": {"sankara": {"2.16-16": [note, …]}}}   (keys as in <key>-en.json)
 *
 * A note is {kind, sa, read?, en?, p?, note?}:
 *   kind  slip     a typing slip in the e-text; the English follows "read"
 *         read     a doubtful word; the English follows "read", and "note" says why
 *         written  a doubtful word, translated as it is written; "note" says what is odd
 *         unclear  sound Sanskrit that is obscure or can be taken two ways; "note" says how it was taken
 *         gap      something missing, repeated or out of place; "note" says what
 *   sa    the words in question, exactly as they stand in the site's Sanskrit, in IAST (a gap may do without)
 *   en    the English for them, exactly as it stands in the site's translation
 *   p     (Gītā) the paragraph they are in, counted from 1
 * The build stops if "sa" is not in that passage's Sanskrit or "en" not in its English, so a
 * note can always be checked against the page, and goes stale loudly when a text is mended. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toDevanagari } from "./translit.mjs";

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = (...f) => (fs.existsSync(path.join(data, ...f)) ? JSON.parse(fs.readFileSync(path.join(data, ...f), "utf8")) : {});
export const bhagavataNotes = () => load("bhagavata", "notes.json").chapters || {};
export const gitaNotes = () => load("gita", "notes.json").commentaries || {};

const KINDS = ["slip", "read", "written", "unclear", "gap"];
const flat = (s) => s.replace(/\s+/g, " ");

/** What is wrong with one note, given its passage's Sanskrit and English (lists of paragraphs). */
export function noteProblems(n, sa, en, paragraphs) {
    const bad = [];
    const extra = Object.keys(n).filter((k) => !["kind", "sa", "read", "en", "p", "note"].includes(k));
    if (extra.length) bad.push(`unknown field ${extra.join(", ")}`);
    if (!KINDS.includes(n.kind)) bad.push(`kind is ${n.kind}`);
    if (!n.sa && n.kind !== "gap") bad.push("no sa");
    if (["slip", "read"].includes(n.kind) !== !!n.read) bad.push(n.read ? `a "${n.kind}" note has a reading` : "no read");
    if (n.kind !== "slip" && !n.note) bad.push("no note");
    if (n.note && !/^[^a-z].*[.?!”)]$/s.test(n.note)) bad.push("the note is not a sentence");
    if (paragraphs && !(n.p >= 1 && n.p <= sa.length)) bad.push(`p is ${n.p}, of ${sa.length}`);
    if (!paragraphs && n.p) bad.push("p is for the commentaries only");
    if (bad.length) return bad;
    const at = (t) => flat(paragraphs ? t[n.p - 1] || "" : t.join(" "));
    if (n.sa && !at(sa).includes(n.sa)) bad.push(`“${n.sa}” is not in the Sanskrit`);
    if (n.read && n.read === n.sa) bad.push("read is the same as sa");
    if (n.en && !at(en).includes(n.en)) bad.push(`“${n.en}” is not in the English`);
    return bad;
}

const cache = {};
const cached = (...f) => (cache[f.join("/")] ||= load(...f));
const split = (s) => s.split(/\n\n+/).filter((p) => p.trim());

/** A passage's Sanskrit and English: ("bhagavata", "1.2", "v14") or ("sankara", "2.16-16"); null if there is none. */
export function passage(text, key, id) {
    if (text === "bhagavata") {
        const [b, c] = key.split("."), nn = b.padStart(2, "0");
        const ch = (cached("bhagavata", `text-${nn}.json`).chapters || []).find((x) => x.n === +c);
        const v = ch && ch.verses.find((x) => x.id === id), e = v && cached("bhagavata", `en-${nn}.json`).chapters[c]?.[id];
        return v && e ? { sa: [v.sp || "", ...v.l].filter(Boolean), en: [e.sp || "", e.en].filter(Boolean) } : null;
    }
    const en = (cached("gita", `${text}-en.json`).passages || {})[key];
    if (!en) return null;
    if (key === "intro") return { sa: split(cached("gita", "intros.json")[text]), en };
    const [c, r] = key.split("."), id0 = `${c}.${r.split("-")[0]}`;
    const rec = (text === "sankara" && cached("gita", "sankara-18.json").passages[id0]) || cached("gita", `${text}.json`)[id0];
    return rec && `${rec.from}-${rec.to}` === r ? { sa: split(rec.text), en } : null;
}

/** Everything wrong with a set of notes, one line each; {chapters} or {commentaries} as in the notes.json files. */
export function checkNotes({ chapters = {}, commentaries = {} }) {
    const out = [];
    const check = (where, list, got, paragraphs) => {
        if (!got) return out.push(`${where}: no such passage in English`);
        list.forEach((n, i) => noteProblems(n, got.sa, got.en, paragraphs).forEach((m) => out.push(`${where}, note ${i + 1}: ${m}`)));
    };
    for (const [ch, vs] of Object.entries(chapters)) for (const [id, list] of Object.entries(vs)) check(`bhagavata ${ch} ${id}`, list, passage("bhagavata", ch, id), false);
    for (const [k, ps] of Object.entries(commentaries)) for (const [key, list] of Object.entries(ps)) check(`${k} ${key}`, list, passage(k, key), true);
    return out;
}

/** One note as HTML (without its <li>). */
export function noteHtml(n, esc) {
    const word = n.sa ? `<span class="w"><span lang="sa">${esc(toDevanagari(n.sa))}</span> (<i lang="sa-Latn">${esc(n.sa)}</i>)</span>` : "";
    const read = n.read ? `<i lang="sa-Latn">${esc(n.read)}</i>` : "";
    // its own quotation marks become single ones inside ours
    const en = n.en ? ` (“${esc(n.en.replace(/[“"]([^“”"]*)[”"]/g, "‘$1’"))}”)` : "";
    const say = n.note ? ` ${esc(n.note.replace(/"([^"]*)"/g, "“$1”"))}` : "";
    if (n.kind === "slip") return `${word}: a slip of typing; the English follows ${read}${en}.${say}`;
    if (n.kind === "read") return `${word}: the English follows ${read} instead${en}.${say}`;
    if (n.kind === "written") return `${word}: translated as it is written${en}, though doubtful.${say}`;
    return word ? `${word}${en}:${say}` : say.trim();
}

/** Where the notes are, for attributions.html: a fold per text, with a link to each page that has some. */
export function notesIndex(esc, commentaries) {
    const fold = (title, n, links) => `<details class="notes-index"><summary>${title}: ${n} note${n === 1 ? "" : "s"}</summary><p>${links.join(", ")}</p></details>`;
    const out = [];
    const bhp = Object.entries(bhagavataNotes());
    if (bhp.length) out.push(fold("Bhāgavata Purāṇa", bhp.flatMap(([, vs]) => Object.values(vs)).flat().length,
        bhp.map(([ch]) => `<a href="bhagavata/${ch.replace(".", "/")}.html#notes">${ch}</a>`)));
    const gita = gitaNotes();
    for (const { key, name } of commentaries) {
        const ps = Object.entries(gita[key] || {});
        if (ps.length) out.push(fold(`${esc(name)} on the Gītā`, ps.flatMap(([, l]) => l).length, ps.map(([k]) => {
            if (k === "intro") return `<a href="gita/index.html#notes-${key}">introduction</a>`;
            const [c, r] = k.split("."), [a, z] = r.split("-");
            return `<a href="gita/${c}/${z}.html#notes-${key}">${c}.${a === z ? a : `${a}–${z}`}</a>`;
        })));
    }
    return out;
}
