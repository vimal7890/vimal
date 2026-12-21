/* The "Notes on the text" (scripts/notes.mjs says what a note is), without a build:
 *
 *   node vamsha/tools/translation/notes-check.mjs FILE…                        # check drafts, in the format of either notes.json
 *   node vamsha/tools/translation/notes-check.mjs --show bhagavata 1.2 v14     # a verse, Sanskrit and English
 *   node vamsha/tools/translation/notes-check.mjs --show sankara 2.16-16 3     # a passage, or one paragraph of it */
import fs from "node:fs";
import { checkNotes, passage } from "../../scripts/notes.mjs";

const args = process.argv.slice(2);
if (args[0] === "--show") {
    const [, text, key, last] = args, bhp = text === "bhagavata";
    const got = passage(text, key, bhp ? last : undefined);
    if (!got) { console.error("no such passage in English"); process.exit(1); }
    if (bhp) console.log(`${got.sa.join(" / ")}\n${got.en.join(" ")}`);
    else got.sa.forEach((s, i) => { if (!last || +last === i + 1) console.log(`[${i + 1}] ${s}\n    ${got.en[i]}\n`); });
} else {
    let bad = 0, n = 0;
    for (const f of args) {
        const d = JSON.parse(fs.readFileSync(f, "utf8"));
        const problems = checkNotes(d);
        problems.forEach((m) => console.log(`${f}: ${m}`));
        bad += problems.length;
        n += Object.values({ ...d.chapters, ...d.commentaries }).flatMap((x) => Object.values(x)).flat().length;
    }
    console.log(bad ? `${bad} problem(s) in ${n} notes` : `OK: ${n} notes, each found in the text`);
    process.exit(bad ? 1 : 0);
}
