/* The texts that have an anvaya, or are getting one, as [{part, verses: [{id, l, en}]}]:
 * `part` names the file (anvayaFile() below), `id` the verse's anchor, `l`
 * its lines in IAST as the page shows them (a speaker's line first, where there is
 * one), `en` the site's English, and `doubts`
 * its notes on doubtful places, for whoever writes the anvaya. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toIAST } from "./translit.mjs";

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = (...f) => JSON.parse(fs.readFileSync(path.join(data, ...f), "utf8"));

export const gitaLines = (vs) => [...(vs.speaker ? [vs.speaker] : []), ...vs.sa].map(toIAST);

/* The Bhāgavata's verses with who speaks before them; its parts are book.chapter (1.8).
 * `noted` is the chapter's notes on the text: where they read a corrupt word another way,
 * `alt` has the verse so mended, and the anvaya may give that. */
export const bhagavataVerses = (chapter, noted = {}) => chapter.verses.map((v) => {
    const l = [...(v.sp ? [v.sp] : []), ...v.l];
    const reads = (noted[v.id] || []).filter((d) => d.read);
    return { id: v.id, l, ...(reads.length ? { alt: l.map((x) => reads.reduce((s, d) => s.replace(d.sa, d.read), x)) } : {}) };
});

export const TEXTS = {
    bhagavata: () => {
        const doubts = read("bhagavata", "notes.json").chapters;
        return Array.from({ length: 12 }, (_, i) => i + 1).flatMap((b) => {
            const nn = String(b).padStart(2, "0");
            const en = read("bhagavata", `en-${nn}.json`).chapters;
            return read("bhagavata", `text-${nn}.json`).chapters.map((c) => {
                const part = `${b}.${c.n}`, inEn = en[c.n] || {}, noted = doubts[part] || {};
                return { part, verses: bhagavataVerses(c, noted).map((v) => ({ ...v, en: [inEn[v.id]?.sp, inEn[v.id]?.en].filter(Boolean).join(" "), doubts: noted[v.id] })) };
            });
        });
    },
    gita: () => {
        const besant = read("gita", "besant.json");
        return read("gita", "verses.json").chapters.map((c) => ({
            part: String(c.n),
            verses: c.verses.map((v) => {
                const b = besant[`${c.n}.${v.v}`];
                return { id: `v${v.v}`, l: gitaLines(v), en: [b.speaker, b.text].filter(Boolean).join(" ") };
            }),
        }));
    },
    dhammapada: () => {
        const en = read("dhammapada", "en.json").verses;
        return read("dhammapada", "text.json").vaggas.map((g) => ({ part: String(g.n), verses: g.verses.map((v) => ({ id: v.id, l: v.l, en: en[v.v].join(" ") })) }));
    },
    upanisad: () => ["isa", "katha", "prasna", "mandukya", "taittiriya", "aitareya", "chandogya", "brhadaranyaka", "svetasvatara"].flatMap((key) => {
        const en = read("upanisad", `${key}-en.json`).parts;
        return read("upanisad", `${key}.json`).parts.map((p) => ({ part: `${key}-${p.n}`, verses: p.verses.map((v) => ({ id: v.id, l: v.l, en: (en[p.n] || {})[v.id] })) }));
    }),
};

/* The works of the shared reader (scripts/texts.mjs), by their key in the catalogue: a part per chapter. */
const works = read("texts", "catalogue.json").works.map((w) => w.key);
export const workLines = (v) => [...(v.sp ? [v.sp] : []), ...v.l];
for (const key of works) TEXTS[key] = () => {
    const enFile = path.join(data, "texts", "en", `${key}.json`);
    const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).chapters : {};
    return read("texts", `${key}.json`).chapters.map((c) => ({ part: c.id, verses: c.verses.map((v) => ({ id: v.id, l: workLines(v), en: (en[c.id] || {})[v.id] })) }));
};

export const anvayaFile = (text, part) => path.join(data, ...(works.includes(text) ? ["texts", "anvaya", text] : [text, "anvaya"]), `${part}.txt`);
