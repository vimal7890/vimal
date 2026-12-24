/* The slips of typing in GRETIL's files of the Sanskrit which data/slips.json puts right, one
 * word in one verse at a time (kālalsya → kālasya). The importers of the Rāmāyaṇa, the
 * Harivaṃśa, the Bhāgavata, the Upaniṣads and the works of the catalogue pass each finished
 * verse through right(), and ask left() at the end whether anything on the list was not met. */
import fs from "node:fs";

const SLIPS = JSON.parse(fs.readFileSync(new URL("../data/slips.json", import.meta.url), "utf8"));
const met = new Set();

/** The lines of a verse with its slips put right. Throws if a word is not there exactly once. */
export function right(work, chapter, verse, lines) {
    met.add(`${work} ${chapter} ${verse}`);
    for (const [wrong, word] of SLIPS[work]?.[chapter]?.[verse] || []) {
        const times = lines.reduce((n, l) => n + l.split(wrong).length - 1, 0);
        if (times !== 1) throw new Error(`data/slips.json: "${wrong}" stands ${times} times in ${work} ${chapter} ${verse}`);
        lines = lines.map((l) => l.replace(wrong, () => word));
    }
    return lines;
}

/** The verses on a work's list that right() never saw. */
export const left = (work) => Object.entries(SLIPS[work] || {}).flatMap(([c, verses]) =>
    Object.keys(verses).filter((v) => !met.has(`${work} ${c} ${v}`)).map((v) => `${c} ${v}`));

/** How many slips are put right in a work. */
export const count = (work) => Object.values(SLIPS[work] || {}).flatMap((c) => Object.values(c)).flat().length;
