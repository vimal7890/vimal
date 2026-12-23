/* Attributions: an entry for each book of the bookcase, saying whose its Sanskrit and its
 * English are, and one for the picture it opens on. The build writes both into
 * attributions.html, from what each reader says of its text (`from`):
 *
 *   file      GRETIL's name for the e-text
 *   edition   the edition it was made from, if it says
 *   input     who typed it, if that is known
 *   mends     sentences on what was changed in it
 *   english   { by, from, url, terms, notes }, or { own: true } for one made for the site
 *
 * or, where that does not fit, `sanskrit` and `translation`, a sentence of HTML each. */
import { readFileSync } from "node:fs";
import { BOOKS, GROUPS } from "./book.mjs";
import { list, runs } from "./ours.mjs";
import { curly, esc, num } from "./reader.mjs";

export const GRETIL = "https://gretil.sub.uni-goettingen.de/gretil/corpustei/";
export const LICENCE = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const link = (href, text) => `<a href="${esc(href)}">${text}</a>`;
const say = (s) => esc(curly(s));

const sanskrit = ({ file, edition, input, mends = [] }) =>
    `${[edition && esc(edition), link(`${GRETIL}${file}.xml`, "GRETIL’s file"), input && `typed by ${esc(input)}`].filter(Boolean).join(", ")}.${mends.map((m) => ` ${say(m)}`).join("")}`;

/** "Georg Bühler, The Laws of Manu (Sacred Books of the East 25, Oxford, 1886)", its name a link to the source. */
function translation({ english: e }) {
    if (e.own) return `made for this site by ${link("#claude", "Claude")}.`;
    const [, title, rest = ""] = /^([^(]+?)(\s*\(.*)?$/.exec(e.from);
    return `${esc(e.by)}, ${link(e.url, `<i>${esc(title)}</i>`)}${esc(rest)}${e.terms === "in the public domain" ? "" : `; ${esc(e.terms)}`}.${e.notes ? ` ${say(e.notes)}` : ""}`;
}

/** Those verses of a work that `is` picks, by their numbers: "10.19, 11.7–8, 11.12–40". */
function which(w, is) {
    const parts = w.divisions.some((d) => d.over);
    return w.divisions.flatMap((d) => d.chapters.filter((c) => !c.extra).flatMap((c) => {
        const verses = c.items.flatMap((x) => (x.h ? [] : (x.verses || [x]).map((v) => ({ n: v.n, en: x.en, own: x.own }))));
        const part = parts && !c.ref.startsWith(d.over.toLowerCase()) && d !== w.divisions[1] ? `${d.over.toLowerCase()} ` : "";
        return runs(verses, is, "–").map((n) => (n === "Opening" ? `the opening of ${c.ref}` : c.ref && !c.file.endsWith("/index.html") ? `${part}${c.ref}.${n}` : n));
    }));
}
/** What the translator has not: the verses that Claude put into English for this site, and those left without. */
function besides(w) {
    const verses = w.divisions.flatMap((d) => d.chapters).filter((c) => !c.extra).flatMap((c) => c.items).flatMap((x) => (x.h ? [] : x.verses ? x.verses.map(() => x) : [x]));
    const ours = which(w, (v) => v.own), none = which(w, (v) => !v.en), units = `${w.unit || "verse"}s`, claude = `translated for this site by ${link("#claude", "Claude")}`;
    return (!ours.length ? "" : ours.length > 24 ? ` What has no English there, ${num(verses.filter((x) => x.own).length)} of the ${num(verses.length)} ${units}, was ${claude}; each chapter says which.` : ` What has no English there was ${claude}: ${list(ours)}.`)
        + (!none.length ? "" : none.length > 24 ? ` ${num(verses.filter((x) => !x.en).length)} of its ${num(verses.length)} ${units} have no English of their own.` : ` No English for ${none.join(", ").replace(/, ([^,]+)$/, " or $1")}.`);
}

/** The lines of attributions.html between its `books` markers. */
export const booksCredits = (works) => GROUPS.flatMap((g) => [
    `<h3>${esc(g.en)}</h3>`,
    `<dl class="sources">`,
    ...g.books.map((b) => {
        const w = works.find((x) => x.at === b.at), f = w.from;
        return `<dt id="${w.source}">${link(`${b.at}/index.html`, esc(b.en))}</dt>\n<dd>Sanskrit: ${f.sanskrit || sanskrit(f)}<br>English: ${f.translation || translation(f)}${besides(w)}</dd>`;
    }),
    `</dl>`,
]);

const FRONTS = JSON.parse(readFileSync(new URL("../data/frontispieces.json", import.meta.url), "utf8"));
/** The lines between its `pictures` markers: what each book opens on. */
export const picturesCredits = () => [
    `<ul>`,
    ...BOOKS.map((b) => { const p = FRONTS[b.at]; return `<li>${esc(b.en)}: ${link(p.source, `<i>${esc(p.title)}</i>`)}, ${esc(p.origin)}. ${esc(p.museum)}.</li>`; }),
    `</ul>`,
];
