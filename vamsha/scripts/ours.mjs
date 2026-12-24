/* The verses that Claude translated because the English a book is read in has none for them: data/ours.json,
 * {work: {chapter: {verse id: text}}}. They stand among the others as passages of their own, marked
 * `own`; a chapter that has some says so in its line of credit, and the attributions list them. */
import fs from "node:fs";
import { BOOKS } from "./book.mjs";

const { _about, ...OURS } = JSON.parse(fs.readFileSync(new URL("../data/ours.json", import.meta.url), "utf8"));
const unknown = Object.keys(OURS).filter((at) => !BOOKS.some((b) => b.at === at));
if (unknown.length) throw new Error(`data/ours.json: there is no book ${unknown.join(", ")}`);

/** A work's passages of English, chapter by chapter, with ours among them: `chapters` is
 *  [{ id, ids, passages }], `ids` a chapter's verses in order. */
export function withOurs(at, chapters) {
    const ours = OURS[at] || {}, stray = Object.keys(ours).filter((id) => !chapters.some((c) => c.id === id));
    if (stray.length) throw new Error(`data/ours.json: ${at} has no chapter ${stray.join(", ")}`);
    return chapters.map(({ id, ids, passages }) => {
        if (!ours[id]) return passages;
        const place = (v) => ids.indexOf(v), taken = (v) => passages.some((p) => place(p.v[0]) <= place(v) && place(v) <= place(p.v[1]));
        const wrong = Object.keys(ours[id]).filter((v) => place(v) < 0 || taken(v));
        if (wrong.length) throw new Error(`data/ours.json: ${at} ${id}: ${wrong.join(", ")} is not a verse of it, or has English already`);
        return [...passages, ...Object.entries(ours[id]).map(([v, en]) => ({ v: [v, v], en, own: true }))].sort((a, b) => place(a.v[0]) - place(b.v[0]));
    });
}

/** The numbers of those of `verses` that `is` picks: three or more in a row as "12 to 40" (`to` says how). */
export function runs(verses, is, to = " to ") {
    const out = [];
    verses.forEach((v, i) => {
        if (!is(v)) return;
        const run = out[out.length - 1];
        if (run && run.at === i - 1) Object.assign(run, { last: v.n, at: i, n: run.n + 1 });
        else out.push({ first: v.n, last: v.n, at: i, n: 1 });
    });
    return out.flatMap(({ first, last, n }) => (n === 1 || first === last ? [first] : n === 2 && to === " to " ? [first, last] : [`${first}${to}${last}`]));
}
export const list = (words) => words.join(", ").replace(/, ([^,]+)$/, " and $1");
/** A chapter's own line of credit, where some of its verses are ours: "M. R. Kale, 1922; verses 7, 8
 *  and 12 to 40 by Claude, an AI model". */
export function creditOf(translator, items, unit = "verse") {
    const verses = items.flatMap((x) => (x.h ? [] : x.verses || [x])), ours = verses.filter((v) => v.own).length;
    if (!ours) return {};
    // (a verse before the first has a name, not a number)
    const [first] = verses, opening = first.own && first.n === "Opening" ? [`the opening ${unit}`] : [], rest = ours - opening.length;
    const numbered = rest ? [`${unit}${rest === 1 ? "" : "s"} ${list(runs(verses, (v) => v.own && (v !== first || !opening.length)))}`] : [];
    return { credit: { en: `${translator}; ${[...opening, ...numbered].join(" and ")} by Claude, an AI model` } };
}
