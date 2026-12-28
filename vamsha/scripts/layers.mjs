/* The register of the readers' layers, data/layers.json, checked against the pages.
 *
 * Vimal's rule (21 December 2026): every text he adds comes with all of them, wherever
 * it can be done: ADDING-A-TEXT.md. The build calls checkLayers() and stops when a text is
 * not in the register, a layer is left out without a reason, or a page does not have
 * what the register says it has.
 *
 *   node vamsha/scripts/layers.mjs           what each reader has, and what is still to do */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TEXTS, anvayaFile } from "./anvaya-texts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LAYERS = {
    original: "the text in its own script",
    translit: "transliteration",
    anvaya: "anvaya (word by word)",
    english: "English translation",
    commentary: "commentary in the original",
    commentaryEn: "commentary in English",
};
// here before the rule: only these may have a layer that is simply not made yet
const OLDER = ["gita", "harivamsha", "rigveda"];
const OLDER_WORKS = 30; // in older_works: a work leaves that list for an entry of its own, none joins it

const load = () => {
    const { _about, older_works, anvaya_to_write, ...texts } = JSON.parse(fs.readFileSync(path.join(root, "data", "layers.json"), "utf8"));
    return { texts, older: older_works, unwritten: anvaya_to_write || [] };
};
/** The parts of a text that have no anvaya yet. */
const without = (key) => TEXTS[key]().filter((p) => !fs.existsSync(anvayaFile(key, p.part))).map((p) => p.part);
const catalogue = () => JSON.parse(fs.readFileSync(path.join(root, "data", "texts", "catalogue.json"), "utf8")).works;

/** Everything wrong with the register, given the readers' pages as {file: html}. */
export function checkLayers(pages, { texts, older, unwritten } = load(), folders = null, works = catalogue().map((w) => w.key)) {
    const wrong = [];
    // data/texts/ holds the works of the shared reader, each counted for itself
    folders ||= fs.readdirSync(path.join(root, "data"), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "texts").map((d) => d.name);
    if (older.length > OLDER_WORKS) wrong.push(`data/layers.json: older_works has ${older.length} works; no work may be added to it (see ADDING-A-TEXT.md)`);
    for (const k of older) if (!works.includes(k)) wrong.push(`data/layers.json: older_works: ${k} is not in data/texts/catalogue.json`);
    for (const k of unwritten) if (!older.includes(k)) wrong.push(`data/layers.json: anvaya_to_write: ${k} is not in older_works`);
    // of the older works, all have an anvaya but those said to be without
    for (const k of older) if (works.includes(k)) {
        const left = without(k);
        if (left.length && !unwritten.includes(k)) wrong.push(`${k}: no anvaya for ${left.length > 5 ? `${left.length} chapters` : left.join(", ")}`);
        if (!left.length && unwritten.includes(k)) wrong.push(`data/layers.json: anvaya_to_write: ${k} has its anvaya now: take it out of the list`);
    }
    for (const k of works) if (!texts[k] && !older.includes(k)) wrong.push(`${k}, in data/texts/catalogue.json, is not in data/layers.json (see ADDING-A-TEXT.md)`);
    for (const f of folders) if (!texts[f]) wrong.push(`data/${f}/ is not in data/layers.json (see ADDING-A-TEXT.md)`);
    for (const [key, t] of Object.entries(texts)) {
        const say = (m) => wrong.push(`data/layers.json: ${key}: ${m}`);
        if (!folders.includes(key) && !works.includes(key)) say("there is no such folder in data/, and no such work in the catalogue");
        if (t.older && !OLDER.includes(key)) say("only the texts that were here before the rule may be marked older");
        for (const k of Object.keys(t)) if (!LAYERS[k] && !["name", "lang", "older"].includes(k)) say(`unknown layer “${k}”`);
        for (const [layer, what] of Object.entries(LAYERS)) {
            const l = t[layer];
            if (!l) { say(`nothing is said of the layer “${layer}” (${what})`); continue; }
            if ("todo" in l) {
                if (!t.older) say(`“${layer}” is still to do: a text is added with every layer, or with the reason it cannot have one`);
                continue;
            }
            if ("none" in l) {
                if (String(l.none).trim().length < 40) say(`“${layer}”: say why there is none, and where it was looked for`);
                continue;
            }
            const html = pages[l.page];
            if (!html) { say(`“${layer}”: the reader makes no page ${l.page}`); continue; }
            // `mark`: words that are on the page, where the layer is not a data-show of its own
            const mark = l.mark ? l.mark : `data-show="${l.show}"`;
            if (!html.includes(mark)) say(`“${layer}”: ${mark} is not on ${l.page}`);
            // an anvaya said to be whole has a file for every part
            if (layer === "anvaya" && !l.part) {
                if (!TEXTS[key]) say("“anvaya”: the text is not in scripts/anvaya-texts.mjs");
                else for (const p of without(key)) say(`“anvaya”: no file for part ${p}`);
            }
        }
    }
    return wrong;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { texts, older, unwritten } = load();
    for (const t of Object.values(texts)) {
        console.log(`\n${t.name} (${t.lang})`);
        for (const [layer, what] of Object.entries(LAYERS)) {
            const l = t[layer] || {};
            console.log(`  ${l.todo ? "to do" : l.none ? "none " : l.part ? "part " : "yes  "}  ${what}${l.todo || l.none || l.part ? `: ${l.todo || l.none || l.part}` : ""}`);
        }
    }
    const has = (f) => older.filter((k) => fs.existsSync(path.join(root, "data", "texts", f(k)))).length;
    console.log(`\nThe ${older.length} works of the shared reader that were here before the rule`);
    console.log(`  the text and its transliteration in all; English in ${has((k) => `en/${k}.json`)}; an anvaya in ${older.length - unwritten.length}${unwritten.length ? ` (not in ${unwritten.join(", ")})` : ""}; the other layers still to do`);
}
