/* The texts that have an anvaya, or are getting one, as [{part, verses: [{id, l, en}]}]:
 * `part` names the file (data/<text>/anvaya/<part>.txt), `id` the verse's anchor, `l`
 * its lines in IAST as the page shows them (a speaker's line first, where there is
 * one), `en` the site's English, for whoever writes the anvaya. */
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
    dhammapada: () => {
        const en = read("dhammapada", "en.json").verses;
        return read("dhammapada", "text.json").vaggas.map((g) => ({ part: String(g.n), verses: g.verses.map((v) => ({ id: v.id, l: v.l, en: en[v.v].join(" ") })) }));
    },
    upanisad: () => ["isa", "katha", "prasna", "mandukya", "taittiriya", "aitareya", "chandogya", "brhadaranyaka", "svetasvatara"].flatMap((key) => {
        const en = read("upanisad", `${key}-en.json`).parts;
        return read("upanisad", `${key}.json`).parts.map((p) => ({ part: `${key}-${p.n}`, verses: p.verses.map((v) => ({ id: v.id, l: v.l, en: (en[p.n] || {})[v.id] })) }));
    }),
};
