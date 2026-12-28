/* For writing an anvaya (STYLE-anvaya.md). From the repository root:
 *
 *   node vamsha/tools/translation/anvaya.mjs show gita 2 [from] [to]    the verses, in IAST, with the site's English
 *   node vamsha/tools/translation/anvaya.mjs check gita 2 [FILE]        checks data/gita/anvaya/2.txt, or FILE: every word by
 *                                                                       its sound, and the usual slips of form
 *   node vamsha/tools/translation/anvaya.mjs read gita 2 [from] [to]    the verses with their English and their anvaya
 *   node vamsha/tools/translation/anvaya.mjs mend gita 2 < FIXES        puts lines right (see below), and checks again
 *   node vamsha/tools/translation/anvaya.mjs pada FILE [1/32]           the Ṛgveda's anvaya against its padapāṭha (pada.mjs)
 *   node vamsha/tools/translation/anvaya.mjs status [TEXT]              what is made and what is not
 *
 * texts: gita (chapter: 2), harivamsha (chapter: 1), rigveda (maṇḍala and sūkta: 1/32), and every work in
 * data/texts/catalogue.json by its key (chapter: yoga-sutra 1). */
import fs from "node:fs";
import { checkPart, parseAnvaya } from "../../scripts/anvaya.mjs";
import { TEXTS, anvayaFile } from "../../scripts/anvaya-texts.mjs";
import { against, readPada } from "./pada.mjs";

/* The forms that a word has only before another, which the check by sound lets pass. */
const IN_O = new Set("atho aho āho no bho o uto mo kho ho upo pro cano tatro eṣo kvo".split(" "));
function slips(words) {
    const out = [];
    for (const [w, m] of words) {
        for (const t of w.replace(/[()]/g, "").split(/\s+/)) {
            if (/ṃ$/.test(t)) out.push(`“${t}”: a final m is written m`);
            else if (/[^aeiouāīūṛṝḷḥmtnkpṭṅl]$/.test(t) && t.length > 2) out.push(`“${t}”: not a form that stands alone (sandhi left in it?)`);
            else if (/o$/.test(t) && !IN_O.has(t) && !/\bO\b/.test(m) && !/(?:^|-)(?:go|dyo)$/.test(t)) out.push(`“${t}”: is it -aḥ?`);
            if (/['’]/.test(t)) out.push(`“${t}”: an apostrophe: write the vowel that was lost`);
            if (/\p{Lu}/u.test(t)) out.push(`“${t}”: a capital letter`);
            if (/-$|^-|--/.test(t)) out.push(`“${t}”: a hyphen at its edge`);
        }
        if (w.replace(/\([^)]*\)/g, "").trim().split(/\s+/).length > 4 && !/uvāca|ūcuḥ|āha/.test(w)) out.push(`“${w}”: more than three words on one line`);
        if (/\.$/.test(m)) out.push(`“${w} = ${m}”: a full stop at the end`);
        if (m.split(/\s+/).length > 10 + 3 * w.split(/[-\s]/).length) out.push(`“${w} = ${m}”: too long for a meaning`);
    }
    return out;
}

const [cmd, text, part, a, b] = process.argv.slice(2);
const words = (vs) => vs.reduce((n, v) => n + v.l.join(" ").split(/\s+/).length, 0);
const block = (ws) => ws.map(([w, m]) => `${w} = ${m}`).join("\n");

/** Checks a part, says what is wrong with it, and how much that is. */
function check(found, file) {
    let wrong, form = [];
    try {
        const data = parseAnvaya(fs.readFileSync(file, "utf8"), file);
        wrong = checkPart(data, found.verses);
        form = Object.entries(data).flatMap(([id, ws]) => slips(ws).map((x) => `[${id}]: ${x}`));
    } catch (e) { wrong = [e.message]; }
    for (const w of [...wrong, ...form]) console.log(w);
    const n = wrong.length + form.length;
    console.log(n ? `${n} to mend` : `all ${found.verses.filter((v) => !v.without).length} verses are in order`);
    process.exitCode = n ? 1 : 0;
}

/* FIXES, on the standard input:
 *     [v12]            the verse
 *     - word = old     a line to take out, as it stands
 *     + word = new     a line to put in its place, or after the last one named
 *     @ word = line    only finds the place for a + that follows
 *     *                the lines after it, up to the next verse, take the place of the whole block */
function mend(found, file) {
    const data = parseAnvaya(fs.readFileSync(file, "utf8"), file), ids = found.verses.map((v) => v.id);
    let ls = null, at = 0, whole = false, done = 0;
    for (const l of fs.readFileSync(0, "utf8").normalize("NFC").split("\n").map((x) => x.trim()).filter(Boolean)) {
        const head = /^\[(\S+)\]$/.exec(l), [, sign, rest] = /^([-+@*])\s*(.*)$/.exec(l) || [];
        const line = (x) => { const m = /^([^=]+?) = ([^=]+)$/.exec(x); if (!m) console.log(`not “word = meaning”: ${x}`); return m && [m[1], m[2]]; };
        const find = () => { const i = ls.findIndex(([w, m]) => `${w} = ${m}` === rest); if (i < 0) console.log(`there is no line “${rest}”`); return i; };
        if (head) { if (!ids.includes(head[1])) console.log(`no such verse: ${l}`); ls = ids.includes(head[1]) ? (data[head[1]] ||= []) : null; at = ls?.length || 0; whole = false; continue; }
        if (!ls) { console.log(`not under a verse: ${l}`); continue; }
        if (whole) { const x = line(l); if (x) { ls.push(x); done++; } continue; }
        if (sign === "*") { ls.length = 0; whole = true; }
        else if (sign === "-") { const i = find(); if (i >= 0) { ls.splice(i, 1); at = i; done++; } }
        else if (sign === "@") { const i = find(); if (i >= 0) at = i + 1; }
        else if (sign === "+") { const x = line(rest); if (x) { ls.splice(at++, 0, x); done++; } }
        else console.log(`cannot read: ${l}`);
    }
    fs.writeFileSync(file, ids.filter((id) => data[id]).map((id) => `[${id}]\n${block(data[id])}\n`).join("\n"));
    console.log(`${done} lines changed`);
}

if (cmd === "status") {
    for (const [t, get] of Object.entries(TEXTS)) {
        const parts = get();
        const done = parts.filter((p) => fs.existsSync(anvayaFile(t, p.part)));
        const count = (ps) => `${ps.length} parts, ${ps.reduce((n, p) => n + p.verses.length, 0)} verses, ${ps.reduce((n, p) => n + words(p.verses), 0)} words`;
        console.log(`${t}: ${count(done)} of ${count(parts)}`);
        if (text === t) for (const p of parts) console.log(`  ${p.part}: ${p.verses.length} verses, ${words(p.verses)} words${done.includes(p) ? "" : " (not made)"}`);
    }
} else if (cmd === "pada" && text) {
    const said = readPada(text);
    let n = 0, verses = 0;
    for (const p of TEXTS.rigveda()) {
        const file = anvayaFile("rigveda", p.part);
        if ((part && part !== p.part) || !fs.existsSync(file)) continue;
        for (const [id, ws] of Object.entries(parseAnvaya(fs.readFileSync(file, "utf8"), file))) { verses++; for (const x of against(ws, said[p.part]?.[id])) { n++; console.log(`${p.part} [${id}]: ${x}`); } }
    }
    console.log(`${verses} verses held against the padapāṭha; ${n} places to look at`);
} else {
    const found = TEXTS[text]?.().find((p) => p.part === part);
    if (!found || !["show", "read", "check", "mend"].includes(cmd)) { console.error("usage: anvaya.mjs show|read|check|mend TEXT PART …; see the comment at its top"); process.exit(2); }
    const file = (cmd === "check" && a) || anvayaFile(text, part);
    if (cmd === "check") check(found, file);
    else if (cmd === "mend") { mend(found, file); check(found, file); }
    else {
        const ids = found.verses.map((v) => v.id), made = cmd === "read" ? parseAnvaya(fs.readFileSync(file, "utf8"), file) : {};
        for (const v of found.verses.slice(a ? ids.indexOf(a) : 0, (b ? ids.indexOf(b) : ids.length - 1) + 1)) console.log(v.without ? `[${v.id}] has no anvaya, by choice: leave it out\n` : `[${v.id}]\n${v.l.join("\n")}\n   EN: ${v.en || "none"}\n${made[v.id] ? `${block(made[v.id])}\n` : ""}`);
    }
}
