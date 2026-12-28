/* The texts that have an anvaya, or are getting one, as [{part, verses: [{id, l, en}]}]:
 * `part` names the file (anvayaFile() below), `id` the verse's anchor, `l`
 * its lines in IAST as the page shows them (a speaker's line first, where there is
 * one), and `en` the site's English, for whoever writes the anvaya. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toIAST } from "./translit.mjs";

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = (...f) => JSON.parse(fs.readFileSync(path.join(data, ...f), "utf8"));

export const gitaLines = (vs) => [...(vs.speaker ? [vs.speaker] : []), ...vs.sa].map(toIAST);

export const TEXTS = {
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
};

/* The works of the shared reader (scripts/texts.mjs), by their key in the catalogue: a part per chapter. */
const catalogue = read("texts", "catalogue.json").works;
const works = catalogue.map((w) => w.key);
/** A chapter's verses for the anvaya. `without` marks those that by choice have none: `noAnvaya`
 *  in the catalogue, {chapter id: [[first verse id, last], …]}. */
export const workVerses = (w, c) => {
    const ids = c.verses.map((v) => v.id);
    const out = new Set((w.noAnvaya?.[c.id] || []).flatMap(([a, b]) => {
        const from = ids.indexOf(a), to = ids.indexOf(b);
        if (from < 0 || to < from) throw new Error(`data/texts/catalogue.json: ${w.key}: noAnvaya: ${c.id} has no ${a} to ${b}`);
        return ids.slice(from, to + 1);
    }));
    return c.verses.map((v) => ({ id: v.id, l: [...(v.sp ? [v.sp] : []), ...v.l], ...(out.has(v.id) ? { without: true } : {}) }));
};
/** The English of each verse; a passage over several verses stands at its first, with their ids. */
const byVerse = (en = {}) => (Array.isArray(en) ? Object.fromEntries(en.map((p) => [p.v[0], p.v[0] === p.v[1] ? p.en : `(${p.v.join(" to ")}) ${p.en}`])) : en);
for (const w of catalogue) TEXTS[w.key] = () => {
    const enFile = path.join(data, "texts", "en", `${w.key}.json`);
    const en = fs.existsSync(enFile) ? JSON.parse(fs.readFileSync(enFile, "utf8")).chapters : {};
    return read("texts", `${w.key}.json`).chapters.map((c) => { const e = byVerse(en[c.id]); return { part: c.id, verses: workVerses(w, c).map((v) => ({ ...v, en: e[v.id] })) }; });
};

export const anvayaFile = (text, part) => path.join(data, ...(works.includes(text) ? ["texts", "anvaya", text] : [text, "anvaya"]), `${part}.txt`);
