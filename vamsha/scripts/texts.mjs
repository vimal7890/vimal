/* The register of the readers' layers, data/texts.json, checked against the pages.
 *
 * Vimal's rule (21 December 2026): every text he adds comes with all of them, wherever
 * it can be done: ADDING-A-TEXT.md. The build calls checkTexts() and stops when a text is
 * not in the register, a layer is left out without a reason, or a page does not have
 * what the register says it has.
 *
 *   node vamsha/scripts/texts.mjs            what each reader has, and what is still to do */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TEXTS } from "./anvaya-texts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LAYERS = {
    original: "the text in its own script",
    translit: "transliteration",
    anvaya: "anvaya (word by word)",
    english: "English translation",
    audio: "recording",
    sync: "words or verses followed as the recording plays",
    commentary: "commentary in the original",
    commentaryEn: "commentary in English",
};
// here before the rule: only these may have a layer that is simply not made yet
const OLDER = ["gita", "bhagavata", "ramayana", "harivamsha", "rigveda", "upanisad", "dhammapada"];

const load = () => {
    const { _about, ...texts } = JSON.parse(fs.readFileSync(path.join(root, "data", "texts.json"), "utf8"));
    return texts;
};

/** Everything wrong with the register, given the readers' pages as {file: html}. */
export function checkTexts(pages, texts = load(), folders = null) {
    const wrong = [];
    folders ||= fs.readdirSync(path.join(root, "data"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    for (const f of folders) if (!texts[f]) wrong.push(`data/${f}/ is not in data/texts.json (see ADDING-A-TEXT.md)`);
    for (const [key, t] of Object.entries(texts)) {
        const say = (m) => wrong.push(`data/texts.json: ${key}: ${m}`);
        if (!folders.includes(key)) say("there is no such folder in data/");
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
            const mark = layer === "audio" ? "<audio" : layer === "sync" ? "data-sync=" : `data-show="${l.show}"`;
            if (!html.includes(mark)) say(`“${layer}”: ${mark} is not on ${l.page}`);
            // an anvaya said to be whole has a file for every part
            if (layer === "anvaya" && !l.part) {
                if (!TEXTS[key]) say("“anvaya”: the text is not in scripts/anvaya-texts.mjs");
                else for (const p of TEXTS[key]()) if (!fs.existsSync(path.join(root, "data", key, "anvaya", `${p.part}.txt`))) say(`“anvaya”: no file for part ${p.part}`);
            }
        }
    }
    return wrong;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    for (const [, t] of Object.entries(load())) {
        console.log(`\n${t.name} (${t.lang})`);
        for (const [layer, what] of Object.entries(LAYERS)) {
            const l = t[layer] || {};
            console.log(`  ${l.todo ? "to do" : l.none ? "none " : l.part ? "part " : "yes  "}  ${what}${l.todo || l.none || l.part ? `: ${l.todo || l.none || l.part}` : ""}`);
        }
    }
}
