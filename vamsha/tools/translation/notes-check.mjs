/* The "Notes on the text" (scripts/notes.mjs says what a note is), without a build:
 *
 *   node vamsha/tools/translation/notes-check.mjs FILE…                       # check drafts, in the format of data/gita/notes.json
 *   node vamsha/tools/translation/notes-check.mjs --show sankara 2.16-16 3    # a passage, or one paragraph of it, Sanskrit and English */
import fs from "node:fs";
import { checkNotes, passage } from "../../scripts/notes.mjs";

const args = process.argv.slice(2);
if (args[0] === "--show") {
    const [, text, key, last] = args, got = passage(text, key);
    if (!got) { console.error("no such passage in English"); process.exit(1); }
    got.sa.forEach((s, i) => { if (!last || +last === i + 1) console.log(`[${i + 1}] ${s}\n    ${got.en[i]}\n`); });
} else {
    let bad = 0, n = 0;
    for (const f of args) {
        const { commentaries } = JSON.parse(fs.readFileSync(f, "utf8")), problems = checkNotes(commentaries);
        problems.forEach((m) => console.log(`${f}: ${m}`));
        bad += problems.length;
        n += Object.values(commentaries).flatMap((x) => Object.values(x)).flat().length;
    }
    console.log(bad ? `${bad} problem(s) in ${n} notes` : `OK: ${n} notes, each found in the text`);
    process.exit(bad ? 1 : 0);
}
