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

/** The verses that have no English: by their numbers where they are few, otherwise how many. */
function without(w) {
    const unit = w.unit || "verse", parts = w.divisions.some((d) => d.over), lost = [];
    let all = 0;
    for (const d of w.divisions) for (const c of d.chapters) {
        for (const x of c.extra ? [] : c.items) {
            const verses = x.h ? [] : x.verses || [x];
            all += verses.length;
            if (!x.en) lost.push(...verses.map((v) => (c.ref && !c.file.endsWith("/index.html") ? `${parts && !c.ref.startsWith(d.over.toLowerCase()) && d !== w.divisions[1] ? `${d.over.toLowerCase()} ` : ""}${c.ref}.${v.n}` : v.n)));
        }
    }
    if (!lost.length) return "";
    if (lost.length > 24) return ` ${num(lost.length)} of its ${num(all)} ${unit}s have no English of their own.`;
    return ` No English for ${lost.join(", ").replace(/, ([^,]+)$/, " or $1")}.`;
}

/** The lines of attributions.html between its `books` markers. */
export const booksCredits = (works) => GROUPS.flatMap((g) => [
    `<h3>${esc(g.en)}</h3>`,
    `<dl class="sources">`,
    ...g.books.map((b) => {
        const w = works.find((x) => x.at === b.at), f = w.from;
        return `<dt id="${w.source}">${link(`${b.at}/index.html`, esc(b.en))}</dt>\n<dd>Sanskrit: ${f.sanskrit || sanskrit(f)}<br>English: ${f.translation || translation(f)}${without(w)}</dd>`;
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
