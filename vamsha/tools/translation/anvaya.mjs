/* For writing an anvaya (STYLE-anvaya.md). From the repository root:
 *
 *   node vamsha/tools/translation/anvaya.mjs show gita 2 [from] [to]    the verses, in IAST, with the site's English
 *   node vamsha/tools/translation/anvaya.mjs check gita 2 [FILE]        checks data/gita/anvaya/2.txt, or FILE
 *   node vamsha/tools/translation/anvaya.mjs status                     what is made and what is not
 *
 * texts: bhagavata (book.chapter: 1.8), gita (chapter), upanisad (key-part: katha-1, isa-1), and every
 * work in data/texts/catalogue.json by its key (chapter: yoga-sutra 1). */
import fs from "node:fs";
import { checkPart, parseAnvaya } from "../../scripts/anvaya.mjs";
import { TEXTS, anvayaFile } from "../../scripts/anvaya-texts.mjs";

const [cmd, text, part, a, b] = process.argv.slice(2);
const words = (vs) => vs.reduce((n, v) => n + v.l.join(" ").split(/\s+/).length, 0);

if (cmd === "status") {
    for (const [t, get] of Object.entries(TEXTS)) {
        const parts = get();
        const done = parts.filter((p) => fs.existsSync(anvayaFile(t, p.part)));
        const count = (ps) => `${ps.length} parts, ${ps.reduce((n, p) => n + p.verses.length, 0)} verses, ${ps.reduce((n, p) => n + words(p.verses), 0)} words`;
        console.log(`${t}: ${count(done)} of ${count(parts)}`);
        if (part || text === t) for (const p of parts) console.log(`  ${p.part}: ${p.verses.length} verses, ${words(p.verses)} words${done.includes(p) ? "" : " (not made)"}`);
    }
} else {
    const found = TEXTS[text] && TEXTS[text]().find((p) => p.part === part);
    if (!found || !["show", "check"].includes(cmd)) { console.error("usage: anvaya.mjs show|check TEXT PART …; see the comment at its top"); process.exit(2); }
    if (cmd === "show") {
        const ids = found.verses.map((v) => v.id);
        const from = a ? ids.indexOf(a) : 0, to = b ? ids.indexOf(b) : ids.length - 1;
        for (const v of found.verses.slice(from, to + 1)) console.log(v.without ? `[${v.id}] has no anvaya, by choice: leave it out\n` : `[${v.id}]\n${v.l.join("\n")}\n   ${v.en || ""}\n${(v.doubts || []).map((d) => `   note: ${d.sa || "the verse"}${d.read ? `, read ${d.read}` : ""}${d.en ? `: ${d.en}` : ""}${d.note ? `. ${d.note}` : ""}\n`).join("")}`);
    } else {
        const file = a || anvayaFile(text, part);
        let wrong;
        try { wrong = checkPart(parseAnvaya(fs.readFileSync(file, "utf8"), file), found.verses); } catch (e) { wrong = [e.message]; }
        for (const w of wrong) console.log(w);
        console.log(wrong.length ? `${wrong.length} to mend` : `all ${found.verses.filter((v) => !v.without).length} verses are in order`);
        process.exitCode = wrong.length ? 1 : 0;
    }
}
